import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MODEL = "agnes-video-2.5-flash";
const API = "https://apihub.agnes-ai.com";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
function findString(value: any, keys: string[]): string | null {
  if (!value || typeof value !== "object") return null;
  for (const key of keys) if (typeof value[key] === "string" && value[key]) return value[key];
  for (const child of Object.values(value)) {
    if (child && typeof child === "object") {
      const found = findString(child, keys);
      if (found) return found;
    }
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const agnesKey = Deno.env.get("AGNES_API_KEY");
  if (!agnesKey) return json({ error: "PIXORA video provider is not configured. Add AGNES_API_KEY to Edge Function secrets." }, 503);

  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return json({ error: "Please sign in to generate a video." }, 401);
  const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userError } = await authClient.auth.getUser();
  if (userError || !userData.user) return json({ error: "Your session has expired. Sign in again." }, 401);
  const user = userData.user;
  const admin = createClient(supabaseUrl, serviceKey);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }

  if (body.action === "start") {
    const prompt = String(body.prompt || "").trim();
    const mode = body.mode === "image" ? "image" : "text";
    const seconds = Math.max(4, Math.min(8, Number(body.seconds) || 5));
    const aspect = ["9:16", "16:9", "1:1", "3:4", "4:3"].includes(body.aspect_ratio) ? body.aspect_ratio : "9:16";
    if (prompt.length < 8 || prompt.length > 1600) return json({ error: "Describe the video in at least 8 characters (maximum 1,600)." }, 400);
    let firstFrame: string | undefined;
    if (mode === "image") {
      firstFrame = String(body.first_frame || "");
      if (!firstFrame.startsWith("data:image/") || firstFrame.length > 8_000_000) {
        return json({ error: "Choose a JPG, PNG or WEBP image smaller than about 5 MB." }, 400);
      }
    }
    const { data: reservation, error: reserveError } = await admin.rpc("px_reserve_video_generation", { p_user_id: user.id });
    if (reserveError) return json({ error: "Free-generation limit could not be checked. Please try again shortly." }, 500);
    if (!reservation?.allowed) return json({ error: reservation?.reason || "Daily free limit reached." }, 429);

    const { data: job, error: jobError } = await admin.from("px_video_jobs").insert({
      user_id: user.id, provider: "agnes-ai", provider_model: MODEL, mode, prompt,
      aspect_ratio: aspect, duration_seconds: seconds, status: "queued",
    }).select("id").single();
    if (jobError) { await admin.rpc("px_release_video_generation", { p_user_id: user.id }); return json({ error: "Could not create your video record." }, 500); }

    const payload: Record<string, unknown> = {
      model: MODEL, prompt, mode: mode === "image" ? "img2video" : "text",
      seconds, size: "720P", aspect_ratio: aspect,
    };
    if (firstFrame) payload.first_frame = firstFrame;
    let upstream: Response;
    try {
      upstream = await fetch(API + "/v1/videos", {
        method: "POST",
        headers: { Authorization: "Bearer " + agnesKey, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      await admin.from("px_video_jobs").update({ status: "failed", error_message: "Could not reach video provider." }).eq("id", job.id);
      await admin.rpc("px_release_video_generation", { p_user_id: user.id });
      return json({ error: "Could not reach the video provider. Your daily attempt has been used; contact support if this persists." }, 502);
    }
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const reason = findString(result, ["message", "error", "detail"]) || "Video provider rejected the request.";
      await admin.from("px_video_jobs").update({ status: "failed", error_message: reason }).eq("id", job.id);
      await admin.rpc("px_release_video_generation", { p_user_id: user.id });
      return json({ error: reason, provider_status: upstream.status }, upstream.status >= 500 ? 502 : 400);
    }
    const videoId = findString(result, ["video_id", "id", "task_id"]);
    if (!videoId) {
      await admin.from("px_video_jobs").update({ status: "failed", error_message: "Provider did not return a video ID." }).eq("id", job.id);
      await admin.rpc("px_release_video_generation", { p_user_id: user.id });
      return json({ error: "The video provider did not return a task ID. Please try again later." }, 502);
    }
    await admin.from("px_video_jobs").update({ provider_video_id: videoId, status: "processing" }).eq("id", job.id);
    return json({ job_id: job.id, video_id: videoId, status: "processing", model: MODEL, daily_free_limit: "1 video per account per UTC day; 5 videos shared across PIXORA per UTC day" });
  }

  if (body.action === "status") {
    const jobId = String(body.job_id || "");
    const { data: job, error } = await admin.from("px_video_jobs").select("*").eq("id", jobId).eq("user_id", user.id).maybeSingle();
    if (error || !job) return json({ error: "Video job not found." }, 404);
    if (job.status === "completed" && job.result_url) return json({ status: "completed", video_url: job.result_url, job_id: job.id });
    if (job.status === "failed") return json({ status: "failed", error: job.error_message || "Video generation failed.", job_id: job.id });
    if (!job.provider_video_id) return json({ status: job.status, job_id: job.id });

    const pollUrl = API + "/agnesapi?video_id=" + encodeURIComponent(job.provider_video_id) + "&model_name=" + encodeURIComponent(MODEL);
    const upstream = await fetch(pollUrl, { headers: { Authorization: "Bearer " + agnesKey } });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return json({ status: "processing", detail: "Waiting for provider", job_id: job.id });
    const videoUrl = findString(result, ["video_url", "url", "download_url"]);
    const rawStatus = (findString(result, ["status", "state"]) || "").toLowerCase();
    const failed = ["failed", "error", "cancelled"].includes(rawStatus);
    const complete = !!videoUrl || ["completed", "complete", "succeeded", "success", "done"].includes(rawStatus);
    if (failed) {
      const reason = findString(result, ["error", "message", "fail_reason"]) || "The video provider could not complete this generation.";
      await admin.from("px_video_jobs").update({ status: "failed", error_message: reason, updated_at: new Date().toISOString() }).eq("id", job.id);
      return json({ status: "failed", error: reason, job_id: job.id });
    }
    if (complete && videoUrl) {
      await admin.from("px_video_jobs").update({ status: "completed", result_url: videoUrl, updated_at: new Date().toISOString() }).eq("id", job.id);
      return json({ status: "completed", video_url: videoUrl, job_id: job.id });
    }
    await admin.from("px_video_jobs").update({ status: "processing", updated_at: new Date().toISOString() }).eq("id", job.id);
    return json({ status: "processing", progress: result.progress ?? null, job_id: job.id });
  }

  return json({ error: "Unknown action." }, 400);
});
