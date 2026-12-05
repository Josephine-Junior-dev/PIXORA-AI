/* PIXORA Smart Resizer — local browser processing for images and videos. */
(()=> {
 const $=id=>document.getElementById(id);
 const input=$("resizeFile"); if(!input)return;
 let file=null,kind="",image=null,sourceUrl="",outputUrl="",busy=false;
 const show=(id,on)=>$(id).classList.toggle("hidden",!on);
 const setStatus=t=>$("resizeStatus").textContent=t;
 function dims(){const w=Math.round(Number($("resizeWidth").value)),h=Math.round(Number($("resizeHeight").value));if(!Number.isFinite(w)||!Number.isFinite(h)||w<16||h<16||w>3840||h>3840)throw Error("Enter a width and height between 16 and 3840 pixels.");return [w,h];}
 function draw(ctx,source,sw,sh,w,h){const fit=$("resizeFit").value,bg=$("resizeBg").value;ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);if(fit==="stretch"){ctx.drawImage(source,0,0,w,h);return;}const scale=fit==="cover"?Math.max(w/sw,h/sh):Math.min(w/sw,h/sh);const dw=sw*scale,dh=sh*scale;ctx.drawImage(source,(w-dw)/2,(h-dh)/2,dw,dh);}
 function resetOutput(){if(outputUrl)URL.revokeObjectURL(outputUrl);outputUrl="";show("resizeImagePreview",false);show("resizeVideoPreview",false);show("resizeDownload",false);show("resizeProgress",false);show("resizePlaceholder",true);}
 input.addEventListener("change",()=>{
  const f=input.files&&input.files[0];if(!f)return;
  if(!f.type.startsWith("image/")&&!f.type.startsWith("video/")){alert("Choose an image or video file.");input.value="";return;}
  if(f.size>250*1024*1024){alert("Please choose a file smaller than 250 MB.");input.value="";return;}
  file=f;kind=f.type.startsWith("image/")?"image":"video";if(sourceUrl)URL.revokeObjectURL(sourceUrl);sourceUrl=URL.createObjectURL(f);resetOutput();
  $("resizeFileName").textContent=f.name+" · "+(f.size/1048576).toFixed(1)+" MB";
  $("resizeStart").disabled=false;setStatus(kind.toUpperCase()+" READY");
  if(kind==="image"){const im=new Image();im.onload=()=>{image=im;};im.onerror=()=>alert("Could not read this image.");im.src=sourceUrl;show("resizeImageOptions",true);}
  else{image=null;show("resizeImageOptions",false);}
 });
 $("resizePreset").addEventListener("change",()=>{if($("resizePreset").value==="custom")return;const [w,h]=$("resizePreset").value.split("x").map(Number);$("resizeWidth").value=w;$("resizeHeight").value=h;});
 $("resizeStart").addEventListener("click",async()=>{
  if(busy||!file)return;
  let w,h;try{[w,h]=dims();}catch(e){alert(e.message);return;}
  busy=true;const btn=$("resizeStart");btn.disabled=true;btn.textContent="Resizing…";resetOutput();show("resizeProgress",true);$("resizeProgressBar").style.width="5%";$("resizeProgressText").textContent="Preparing your media…";
  try{if(kind==="image")await resizeImage(w,h);else await resizeVideo(w,h);}
  catch(e){alert(e.message||"Could not resize this media. Try another file or a smaller output size.");show("resizeProgress",false);setStatus("RESIZE FAILED");}
  finally{busy=false;btn.disabled=false;btn.textContent="⤢ Resize media";}
 });
 async function resizeImage(w,h){
  if(!image)await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{image=im;resolve();};im.onerror=()=>reject(Error("Could not load this image."));im.src=sourceUrl;});
  const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");draw(ctx,image,image.naturalWidth,image.naturalHeight,w,h);
  $("resizeProgressBar").style.width="75%";$("resizeProgressText").textContent="Creating your resized image…";
  const type=$("resizeImageType").value,q=Number($("resizeQuality").value);
  const blob=await new Promise(resolve=>c.toBlob(resolve,type,q));if(!blob)throw Error("This browser could not export that image format.");
  outputUrl=URL.createObjectURL(blob);$("resizeImagePreview").src=outputUrl;show("resizeImagePreview",true);
  const ext=type==="image/png"?"png":type==="image/webp"?"webp":"jpg";$("resizeDownload").href=outputUrl;$("resizeDownload").download="pixora-resized-"+w+"x"+h+"."+ext;
  $("resizeProgressBar").style.width="100%";$("resizeProgressText").textContent="Complete";show("resizeProgress",false);show("resizeDownload",true);show("resizePlaceholder",false);setStatus(w+" × "+h+" READY");
 }
 async function resizeVideo(w,h){
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error("Video export is not supported in this browser. Try the latest Chrome.");
  const v=document.createElement("video");v.src=sourceUrl;v.muted=false;v.playsInline=true;v.preload="auto";
  await new Promise((resolve,reject)=>{v.onloadedmetadata=resolve;v.onerror=()=>reject(Error("Could not open this video format."));});
  if(!Number.isFinite(v.duration)||v.duration<=0)throw Error("This video has no readable duration.");
  if(v.duration>180)throw Error("For this browser-based tool, videos must be 3 minutes or shorter.");
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d");
  const canvasStream=canvas.captureStream(30);let tracks=[...canvasStream.getVideoTracks()];
  try{if(v.captureStream){const media=v.captureStream();tracks=tracks.concat(media.getAudioTracks());}}catch(e){}
  const stream=new MediaStream(tracks);
  const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm;codecs=vp9","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
  if(!mime)throw Error("This browser cannot export WebM video. Try the latest Chrome.");
  const chunks=[];const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000});
  const done=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};recorder.onerror=()=>reject(Error("Video recording failed. Try a shorter video."));recorder.onstop=()=>resolve();});
  function paint(){if(v.readyState>=2)draw(ctx,v,v.videoWidth,v.videoHeight,w,h);}
  paint();recorder.start(250);
  await v.play();
  const started=performance.now(),duration=v.duration;
  await new Promise((resolve,reject)=>{
   function frame(){if(recorder.state!=="recording"){resolve();return;}paint();const p=Math.min(1,v.currentTime/duration);$("resizeProgressBar").style.width=Math.round(p*95)+"%";$("resizeProgressText").textContent="Resizing video… "+Math.round(p*100)+"%";
    if(v.ended||v.currentTime>=duration){paint();recorder.stop();resolve();return;}requestAnimationFrame(frame);}
   v.onended=()=>{if(recorder.state==="recording")recorder.stop();resolve();};requestAnimationFrame(frame);
   setTimeout(()=>{if(recorder.state==="recording"){recorder.stop();reject(Error("Video processing took too long. Try a shorter clip."));}},Math.max(60000,duration*3000));
  });
  await done;v.pause();stream.getTracks().forEach(t=>t.stop());
  const blob=new Blob(chunks,{type:"video/webm"});if(!blob.size)throw Error("The exported video is empty. Try another source video.");
  outputUrl=URL.createObjectURL(blob);$("resizeVideoPreview").src=outputUrl;show("resizeVideoPreview",true);
  $("resizeDownload").href=outputUrl;$("resizeDownload").download="pixora-resized-"+w+"x"+h+".webm";
  $("resizeProgressBar").style.width="100%";show("resizeProgress",false);show("resizeDownload",true);show("resizePlaceholder",false);setStatus(w+" × "+h+" WEBM READY");
 }
})();
