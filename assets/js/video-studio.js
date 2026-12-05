/* PIXORA AI Video Studio — secure Agnes Video 2.5 Flash integration.
   Browser calls only the authenticated Supabase Edge Function. Provider secrets never enter this file. */
(()=>{
 const $=id=>document.getElementById(id);
 const mode=$("aiVideoMode");if(!mode)return;
 const config=window.PIXORA_CONFIG;
 let selectedFile=null,working=false,videoUrl=null;
 const show=(el,on)=>el.classList.toggle("hidden",!on);
 const status=t=>{$("aiVideoStatus").textContent="● "+t;};
 const message=t=>{$("videoProgressText").textContent=t;};
 const fail=t=>{show($("videoProgress"),false);status("NEEDS ATTENTION");$("videoPlaceholder").querySelector("b").textContent=t;show($("videoPlaceholder"),true);};
 const client=config&&window.supabase?window.supabase.createClient(config.SUPABASE_URL,config.SUPABASE_PUBLISHABLE_KEY):null;
 mode.addEventListener("change",()=>{
  $("aiImageWrap").style.display=mode.value==="image"?"flex":"none";
  if(mode.value==="video"){mode.value="text";alert("Video-to-video is not supported by the current free Agnes video model. Text-to-video and image-to-video are available.");}
 });
 $("videoPhoto").addEventListener("change",e=>{
  const f=e.target.files&&e.target.files[0];if(!f)return;
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)){alert("Choose a JPG, PNG or WEBP image.");e.target.value="";return;}
  if(f.size>5*1024*1024){alert("Please choose an image smaller than 5 MB.");e.target.value="";return;}
  selectedFile=f;$("videoPhotoName").textContent=f.name+" · "+(f.size/1048576).toFixed(1)+" MB";
 });
 document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>{$("aiVideoPrompt").value=b.dataset.prompt;}));
 function imageData(file){
  return new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onerror=()=>reject(Error("Could not read your image."));
   reader.onload=()=>{
    const img=new Image();
    img.onerror=()=>reject(Error("Could not open your image."));
    img.onload=()=>{
     const max=1280,scale=Math.min(1,max/Math.max(img.width,img.height));
     const canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
     canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
     resolve(canvas.toDataURL("image/jpeg",0.78));
    };
    img.src=reader.result;
   };
   reader.readAsDataURL(file);
  });
 }
 async function invoke(body){
  const {data,error}=await client.functions.invoke("pixora-video",{body});
  if(error){
   let detail=error.message||"Could not contact PIXORA video service.";
   try{const j=await error.context.json();if(j.error)detail=j.error;}catch(_){}
   throw Error(detail);
  }
  if(data&&data.error)throw Error(data.error);
  return data;
 }
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function history(){
  if(!client)return;
  const box=$("aiVideoHistory");
  try{
   const {data,error}=await client.from("px_video_jobs").select("id,prompt,status,result_url,created_at").order("created_at",{ascending:false}).limit(5);
   if(error||!data||!data.length){box.innerHTML="";return;}
   box.innerHTML="<b>Recent AI videos</b>"+data.map(j=>'<div class="ai-history-row"><span>'+new Date(j.created_at).toLocaleString()+' · '+j.status+'</span>'+(j.result_url?'<a href="'+j.result_url+'" target="_blank" rel="noopener">Open video ↗</a>':'')+'</div>').join("");
  }catch(_){}
 }
 async function generate(){
  if(working)return;
  if(!client){alert("PIXORA configuration is not ready. Refresh and sign in again.");return;}
  const {data:{session}}=await client.auth.getSession();
  if(!session){alert("Please sign in to PIXORA before generating a video.");return;}
  const selectedMode=mode.value;
  const prompt=$("aiVideoPrompt").value.trim();
  if(prompt.length<8){alert("Please describe the video in at least 8 characters.");$("aiVideoPrompt").focus();return;}
  if(selectedMode==="image"&&!selectedFile){alert("Choose a starting image for Image to Video.");return;}
  working=true;const btn=$("makeVideo");btn.disabled=true;btn.textContent="Submitting to AI…";
  show($("videoPlaceholder"),false);show($("videoPreview"),false);show($("downloadVideo"),false);show($("videoProgress"),true);
  $("videoProgressBar").style.width="5%";message("Submitting your request to Agnes AI…");status("SUBMITTING");
  try{
   const payload={action:"start",mode:selectedMode,prompt,seconds:Number($("aiVideoSeconds").value),aspect_ratio:$("aiVideoRatio").value};
   if(selectedMode==="image")payload.first_frame=await imageData(selectedFile);
   const started=await invoke(payload);
   if(!started.job_id)throw Error("PIXORA did not receive a video task ID.");
   status("GENERATING");message("Your video is in the AI generation queue. This may take several minutes.");
   let completed=null;
   for(let i=0;i<60;i++){
    await wait(10000);
    const state=await invoke({action:"status",job_id:started.job_id});
    const pct=Math.min(94,10+Math.round((i+1)/60*84));
    $("videoProgressBar").style.width=pct+"%";
    if(state.status==="completed"&&state.video_url){completed=state;break;}
    if(state.status==="failed")throw Error(state.error||"The AI video could not be generated.");
    message("AI is creating your video… still working. Check back in a moment ("+Math.floor((i+1)*10/60)+" min).");
   }
   if(!completed)throw Error("This video is taking longer than expected. Your generation may still be processing; refresh the page and check recent video history shortly.");
   videoUrl=completed.video_url;
   $("videoPreview").src=videoUrl;show($("videoPreview"),true);
   $("downloadVideo").href=videoUrl;$("downloadVideo").textContent="↓ Open / download AI video";show($("downloadVideo"),true);
   show($("videoPlaceholder"),false);show($("videoProgress"),false);$("videoProgressBar").style.width="100%";
   status("VIDEO READY");message("Your AI video is ready.");history();
   $("videoPreview").scrollIntoView({behavior:"smooth",block:"center"});
  }catch(err){fail(err.message||"Video generation failed.");status("FAILED");}
  finally{working=false;btn.disabled=false;btn.textContent="✦ Generate another AI video";}
 }
 btnSafe();
 function btnSafe(){const b=$("makeVideo");b.addEventListener("click",generate);}
 history();
})();