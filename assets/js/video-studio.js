/* PIXORA Motion Studio — client-side photo-to-video exporter.
   This creates a real downloadable WebM advert without exposing API keys.
   AI scene generation, voice-over and music require a configured provider and are not claimed here. */
(()=>{
 const $=id=>document.getElementById(id);
 const photoInput=$("videoPhoto"); if(!photoInput)return;
 let sourceImage=null,sourceUrl=null,outputUrl=null,working=false;
 const show=(el,on)=>el.classList.toggle("hidden",!on);
 photoInput.addEventListener("change",()=>{
  const f=photoInput.files&&photoInput.files[0]; if(!f)return;
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)){alert("Please choose a JPG, PNG or WEBP image.");photoInput.value="";return;}
  if(f.size>12*1024*1024){alert("Please choose an image smaller than 12 MB.");photoInput.value="";return;}
  const reader=new FileReader();
  reader.onload=()=>{const img=new Image();img.onload=()=>{sourceImage=img;$("videoPhotoName").textContent=f.name+" · "+(f.size/1048576).toFixed(1)+" MB";};img.onerror=()=>alert("Could not read this photo.");img.src=reader.result;};
  reader.readAsDataURL(f);
 });
 function roundedRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
 function wrap(ctx,text,maxWidth,maxLines){const words=String(text||"").split(/\s+/);let lines=[],line="";for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;}if(line)lines.push(line);return lines.slice(0,maxLines);}
 function drawFrame(ctx,w,h,t,duration,img,title,hook,details){
  const p=t/duration,seg=Math.min(2,Math.floor(p*3)),local=(p*3)%1;
  const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#17172d");bg.addColorStop(1,seg===1?"#493b78":"#282342");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const pad=w*.075,top=h*.075;
  // Animated product image: slow zoom and gentle horizontal drift.
  const areaY=h*.17,areaH=h*.48,areaW=w*.84,areaX=w*.08;
  const scale=Math.max(areaW/img.width,areaH/img.height)*(1+.10*p);
  const iw=img.width*scale,ih=img.height*scale;
  const drift=Math.sin(p*Math.PI*2)*w*.025;
  ctx.save();roundedRect(ctx,areaX,areaY,areaW,areaH,w*.025);ctx.clip();
  ctx.fillStyle="#f2eee9";ctx.fillRect(areaX,areaY,areaW,areaH);
  ctx.drawImage(img,areaX+(areaW-iw)/2+drift,areaY+(areaH-ih)/2,iw,ih);ctx.restore();
  ctx.fillStyle="#c9bbff";ctx.font="700 "+Math.round(w*.027)+"px Arial";ctx.fillText("✦ PIXORA CREATIVE",pad,top);
  ctx.textAlign="right";ctx.fillStyle="#ffffffaa";ctx.font="600 "+Math.round(w*.022)+"px Arial";ctx.fillText("PRODUCT SPOTLIGHT",w-pad,top);ctx.textAlign="left";
  const base=h*.73;
  ctx.fillStyle="#b9a9ff";ctx.font="700 "+Math.round(w*.027)+"px Arial";ctx.fillText(seg===0?"INTRODUCING":seg===1?"MADE FOR YOU":"GET YOURS TODAY",pad,base);
  ctx.fillStyle="#fff";ctx.font="800 "+Math.round(w*.075)+"px Arial";
  const lines=wrap(ctx,seg===1?(hook||title):(seg===2?"ORDER TODAY":title),w*.84,2);
  lines.forEach((line,i)=>ctx.fillText(line,pad,base+h*.085+i*h*.09));
  ctx.fillStyle="#e5e1f5";ctx.font="400 "+Math.round(w*.027)+"px Arial";
  const support=wrap(ctx,details||hook||"Discover something special.",w*.84,2);
  support.forEach((line,i)=>ctx.fillText(line,pad,h*.91+i*h*.035));
  ctx.fillStyle="#a99aff";roundedRect(ctx,pad,h*.94,w*.34,h*.035,w*.015);ctx.fill();
  ctx.fillStyle="#fff";ctx.font="700 "+Math.round(w*.019)+"px Arial";ctx.fillText("MADE WITH PIXORA",pad+w*.38,h*.965);
 }
 async function make(){
  if(working)return;
  if(!sourceImage){alert("Choose a product photo first.");return;}
  const title=$("videoProduct").value.trim()||"Your next favourite";
  const hook=$("videoHook").value.trim()||"Discover something special";
  const details=$("videoDetails").value.trim();
  const duration=Number($("videoDuration").value)||12;
  const format=$("videoFormat").value;
  const dims=format==="landscape"?[1280,720]:format==="square"?[900,900]:[720,1280];
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){alert("Video export is not supported in this browser. Please use the latest Chrome browser.");return;}
  const canvas=document.createElement("canvas");canvas.width=dims[0];canvas.height=dims[1];
  const ctx=canvas.getContext("2d");
  const stream=canvas.captureStream(30);
  const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(x=>MediaRecorder.isTypeSupported(x));
  if(!mime){alert("This browser cannot export WebM video. Try the latest Chrome.");return;}
  const chunks=[];let recorder;
  try{recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000});}
  catch(e){alert("Could not start video export: "+e.message);return;}
  working=true;$("makeVideo").disabled=true;$("makeVideo").textContent="Creating video…";
  show($("videoPlaceholder"),false);show($("videoPreview"),false);show($("downloadVideo"),false);show($("videoProgress"),true);
  $("videoProgressBar").style.width="0%";$("videoProgressText").textContent="Animating your product photo…";
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
  recorder.onerror=e=>{working=false;alert("Video export failed. Please try again.");};
  recorder.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop());
   const blob=new Blob(chunks,{type:"video/webm"});
   if(outputUrl)URL.revokeObjectURL(outputUrl);outputUrl=URL.createObjectURL(blob);
   $("videoPreview").src=outputUrl;show($("videoPreview"),true);
   $("downloadVideo").href=outputUrl;$("downloadVideo").download=(title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"pixora")+".webm";
   show($("downloadVideo"),true);show($("videoProgress"),false);
   $("videoPreview").play().catch(()=>{});
   $("makeVideo").disabled=false;$("makeVideo").textContent="✦ Create another video";working=false;
  };
  const started=performance.now();recorder.start(250);
  function frame(now){
   const elapsed=(now-started)/1000;
   const t=Math.min(duration,elapsed);
   drawFrame(ctx,dims[0],dims[1],t,duration,sourceImage,title,hook,details);
   $("videoProgressBar").style.width=Math.min(100,t/duration*100)+"%";
   $("videoProgressText").textContent="Creating your video… "+Math.min(100,Math.round(t/duration*100))+"%";
   if(t<duration&&recorder.state==="recording")requestAnimationFrame(frame);
   else if(recorder.state==="recording"){drawFrame(ctx,dims[0],dims[1],duration,duration,sourceImage,title,hook,details);recorder.stop();}
  }
  requestAnimationFrame(frame);
 }
 $("makeVideo").addEventListener("click",make);
})();
