/* PIXORA Scripture Video Editor — local browser processing; source video stays on device. */
(()=>{
 const $=id=>document.getElementById(id);
 const fileInput=$("editVideoFile"); if(!fileInput)return;
 const video=$("editSourceVideo"),canvas=$("editCanvas"),ctx=canvas.getContext("2d");
 const status=$("editStatus"),download=$("editDownload"),start=$("editExport");
 let source=null,raf=0,recording=false;
 const say=t=>status.textContent="● "+t;
 const text=()=>($("editScripture").value||"").trim();
 const ref=()=>($("editReference").value||"").trim();
 function draw(){
  if(!source||video.readyState<2)return;
  const w=canvas.width,h=canvas.height;
  ctx.fillStyle="#111";ctx.fillRect(0,0,w,h);
  const scale=Math.max(w/video.videoWidth,h/video.videoHeight);
  const dw=video.videoWidth*scale,dh=video.videoHeight*scale;
  ctx.drawImage(video,(w-dw)/2,(h-dh)/2,dw,dh);
  const words=text(),reference=ref();
  if(words||reference){
   const fontSize=Math.max(27,Math.min(52,Math.round(w/20)));
   ctx.font="600 "+fontSize+"px Georgia";
   const lines=words.split("\n").flatMap(line=>{const out=[];let row="";line.split(/\s+/).forEach(word=>{const next=row?row+" "+word:word;if(ctx.measureText(next).width>w-100&&row){out.push(row);row=word;}else row=next;});if(row)out.push(row);return out;});
   const fontSize=Math.max(27,Math.min(52,Math.round(w/20)));
   ctx.font="600 "+fontSize+"px Georgia";const lineH=fontSize*1.35;
   const total=lines.length*lineH+(reference?lineH:0);
   const boxH=total+70,y=h-boxH-70;
   ctx.fillStyle="rgba(12,10,20,.72)";ctx.fillRect(35,y,w-70,boxH);
   ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff";
   lines.forEach((line,i)=>ctx.fillText(line,w/2,y+35+fontSize/2+i*lineH,w-110));
   if(reference){ctx.font="700 "+Math.round(fontSize*.62)+"px Arial";ctx.fillStyle="#f5d88b";ctx.fillText(reference,w/2,y+35+lines.length*lineH+fontSize*.35,w-110);}
  }
 }
 function loop(){draw();raf=requestAnimationFrame(loop);}
 fileInput.addEventListener("change",()=>{
  const f=fileInput.files&&fileInput.files[0];if(!f)return;
  if(!f.type.startsWith("video/")){alert("Please choose a video file.");fileInput.value="";return;}
  if(f.size>250*1024*1024){alert("Please choose a video smaller than 250 MB.");fileInput.value="";return;}
  if(source)URL.revokeObjectURL(source);
  source=URL.createObjectURL(f);video.src=source;video.load();
  $("editFileName").textContent=f.name+" · "+(f.size/1048576).toFixed(1)+" MB";
  download.classList.add("hidden");say("LOADING VIDEO");
 });
 video.addEventListener("loadedmetadata",()=>{
  const ratio=video.videoWidth/video.videoHeight;
  canvas.width=ratio>=1?1280:720;canvas.height=Math.round(canvas.width/ratio);
  if(canvas.height>1280){canvas.height=1280;canvas.width=Math.round(canvas.height*ratio);}
  video.currentTime=0;video.pause();cancelAnimationFrame(raf);loop();$("editCanvasWrap").classList.remove("hidden");say("VIDEO READY");
 });
 ["editScripture","editReference"].forEach(id=>$(id).addEventListener("input",draw));
 $("editPlay").addEventListener("click",async()=>{
  if(!source){alert("Upload a video first.");return;}
  if(video.paused){await video.play();$("editPlay").textContent="Pause preview";}else{video.pause();$("editPlay").textContent="Play preview";}
 });
 video.addEventListener("play",()=>{cancelAnimationFrame(raf);loop();});
 video.addEventListener("pause",()=>{cancelAnimationFrame(raf);draw();$("editPlay").textContent="Play preview";});
 video.addEventListener("seeked",draw);
 start.addEventListener("click",async()=>{
  if(!source||recording)return;
  if(!window.MediaRecorder||!canvas.captureStream){alert("Video export is not supported by this browser. Try Chrome on Android or a desktop browser.");return;}
  const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
  if(!mime){alert("This browser cannot export WebM video. Try Chrome.");return;}
  try{
   video.pause();video.currentTime=0;await video.play();
   const stream=canvas.captureStream(30);
   if(video.captureStream){const original=video.captureStream();original.getAudioTracks().forEach(t=>stream.addTrack(t));}
   const chunks=[];const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000});
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   recorder.onerror=()=>{recording=false;say("EXPORT FAILED");start.disabled=false;};
   recorder.onstop=()=>{
    recording=false;stream.getTracks().forEach(t=>t.stop());
    const blob=new Blob(chunks,{type:mime}),url=URL.createObjectURL(blob);
    download.href=url;download.download="pixora-scripture-video.webm";download.classList.remove("hidden");
    say("EXPORT COMPLETE · READY TO DOWNLOAD");start.disabled=false;video.pause();draw();
   };
   recording=true;start.disabled=true;say("EXPORTING VIDEO");recorder.start(250);
   const stop=()=>{if(recorder.state!=="inactive")recorder.stop();};
   video.addEventListener("ended",stop,{once:true});
   video.addEventListener("error",stop,{once:true});
  }catch(e){recording=false;start.disabled=false;say("EXPORT FAILED");alert("Could not export this video: "+e.message);}
 });
 $("editReset").addEventListener("click",()=>{video.pause();fileInput.value="";if(source)URL.revokeObjectURL(source);source=null;video.removeAttribute("src");video.load();$("editCanvasWrap").classList.add("hidden");$("editFileName").textContent="No video selected";download.classList.add("hidden");say("READY");});
})();