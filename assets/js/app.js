const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
let photo=null,photoURL=null,styleName="Modern minimal",credits=3;
let campaigns=JSON.parse(localStorage.getItem("pixora_campaigns")||"[]");
let brand=JSON.parse(localStorage.getItem("pixora_brand")||'{"name":"PIXORA STUDIO","tagline":"","color":"#a58bff"}');
function toast(t){let e=$("#toast");e.textContent=t;e.classList.add("show");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>e.classList.remove("show"),2600)}
function go(p){$$(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+p));$$(".nav").forEach(x=>x.classList.toggle("active",x.dataset.page===p));$("#crumb").textContent=({home:"Overview",create:"Create content",campaigns:"My campaigns",brand:"Brand kit"})[p]||p;$("#sidebar").classList.remove("open");if(p==="campaigns")renderCampaigns();window.scrollTo(0,0)}
$$("[data-page]").forEach(b=>b.onclick=()=>go(b.dataset.page));
$$("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
$("#menu").onclick=()=>$("#sidebar").classList.toggle("open");
$$("[data-tool]").forEach(b=>b.onclick=()=>{go("create");if(b.dataset.tool==="video")toast("Video creation is planned for the next release.");else if(b.dataset.tool==="copy")setTimeout(()=>$("#name").focus(),100);else setTimeout(()=>$("#drop").scrollIntoView({behavior:"smooth"}),100)});
function esc(v){return String(v||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setPhoto(f){if(!f)return;if(!/^image\/(jpeg|png|webp)$/.test(f.type)){toast("Choose a JPG, PNG or WEBP image.");return}if(f.size>12*1024*1024){toast("Please use an image smaller than 12 MB.");return}if(photoURL)URL.revokeObjectURL(photoURL);photo=f;photoURL=URL.createObjectURL(f);$("#thumb").src=photoURL;$("#filename").textContent=f.name;$("#filesize").textContent=(f.size/1048576).toFixed(2)+" MB · Ready";$("#drop").classList.add("hidden");$("#filebox").classList.remove("hidden");updatePreview()}
$("#file").onchange=e=>setPhoto(e.target.files[0]);
$("#remove").onclick=()=>{photo=null;if(photoURL)URL.revokeObjectURL(photoURL);photoURL=null;$("#file").value="";$("#drop").classList.remove("hidden");$("#filebox").classList.add("hidden");updatePreview()};
["dragover","dragenter"].forEach(n=>$("#drop").addEventListener(n,e=>{e.preventDefault();$("#drop").style.borderColor="#8064ed"}));
$("#drop").ondragleave=()=>$("#drop").style.borderColor="";
$("#drop").ondrop=e=>{e.preventDefault();$("#drop").style.borderColor="";setPhoto(e.dataTransfer.files[0])};
$$(".style").forEach(b=>b.onclick=()=>{$$(".style").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");styleName=b.dataset.style;updatePreview()});
["name","details","price","currency"].forEach(id=>$("#"+id).addEventListener("input",updatePreview));
function updatePreview(){let n=$("#name").value.trim()||"Your product";$("#previewName").innerHTML=esc(n).replace(/\s+/g,"<br>")+"<br><i>goes here.</i>";$("#previewDetails").textContent=$("#details").value.trim()||"A little preview of your next best seller.";let p=$("#price").value;$("#previewPrice").textContent=p?"SHOP NOW · "+$("#currency").value+" "+Number(p).toLocaleString():"SHOP THE EDIT　 →";$("#posterBrand").textContent=brand.name||"PIXORA STUDIO";$("#posterPhoto").innerHTML=photoURL?'<img src="'+photoURL+'" alt="Product preview">':'<span>✧</span><small>Your product photo<br>will appear here</small>';$("#poster").style.background=styleName==="Bold sale"?"#f6c45f":styleName==="Soft lifestyle"?"#dce8d9":"#e9ded1"}
function makeCopy(n,d,p,c){let price=p?" "+c+" "+Number(p).toLocaleString():"";return {caption:"Meet your new "+n.toLowerCase()+" favourite. "+(d||"A little something worth discovering.")+" Make it yours"+(price?" for"+price:"")+". Send us a message to order.\n\n#NewArrival #ShopSmall #ShopOnline",marketplace:n+"\n\n"+(d||"A lovely product you'll want to own.")+"\n"+(p?"Price: "+c+" "+Number(p).toLocaleString()+"\n":"")+"Message us to order or ask a question.",hashtags:"#NewArrival #ShopOnline #SmallBusiness #ProductLove"}}
function blobData(blob){return new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(blob)})}
function makePoster(){return new Promise((resolve,reject)=>{let cv=document.createElement("canvas");cv.width=1080;cv.height=1350;let c=cv.getContext("2d"),bg=styleName==="Bold sale"?"#f6c45f":styleName==="Soft lifestyle"?"#dce8d9":"#e9ded1";c.fillStyle=bg;c.fillRect(0,0,1080,1350);c.fillStyle="#423a35";c.font="bold 25px Arial";c.fillText("THE NEW EDIT",70,80);c.textAlign="right";c.fillText("✦",1010,80);c.textAlign="left";function finish(){c.fillStyle="#423a35";c.font="bold 23px Arial";c.fillText("DISCOVER SOMETHING GOOD",70,920);let n=$("#name").value.trim()||"Your product";c.font="bold 75px Arial";let words=n.split(" "),lines=[""];words.forEach(w=>{let k=lines.length-1;if((lines[k]+" "+w).trim().length>18)lines.push(w);else lines[k]=(lines[k]+" "+w).trim()});lines.slice(0,2).forEach((s,i)=>c.fillText(s,70,1010+i*80));c.fillStyle=styleName==="Bold sale"?"#e15f43":"#8e675b";c.font="italic bold 69px Georgia";c.fillText("goes here.",70,1170);c.fillStyle="#423a35";c.font="bold 24px Arial";let p=$("#price").value;c.fillText(p?"SHOP NOW · "+$("#currency").value+" "+Number(p).toLocaleString():"SHOP THE EDIT →",70,1230);cv.toBlob(b=>b?resolve(b):reject(Error("Could not create poster")),"image/png")}if(photoURL){let im=new Image();im.onload=()=>{let scale=Math.min(800/im.width,650/im.height),w=im.width*scale,h=im.height*scale;c.save();c.shadowColor="#6d574833";c.shadowBlur=30;c.drawImage(im,(1080-w)/2,175+(620-h)/2,w,h);c.restore();finish()};im.onerror=()=>reject(Error("Could not load image"));im.src=photoURL}else finish()})}
$("#generate").onclick=async()=>{if(!photo){toast("Upload a product photo first.");$("#drop").scrollIntoView({behavior:"smooth"});return}let n=$("#name").value.trim();if(!n){toast("Add a product name first.");$("#name").focus();return}let btn=$("#generate");btn.disabled=true;btn.textContent="Preparing campaign…";try{let blob=await makePoster(),data=await blobData(blob),copy=makeCopy(n,$("#details").value.trim(),$("#price").value,$("#currency").value);let item={id:Date.now(),name:n,style:styleName,created:new Date().toISOString(),poster:data,copy:copy};campaigns.unshift(item);campaigns=campaigns.slice(0,12);localStorage.setItem("pixora_campaigns",JSON.stringify(campaigns));credits=Math.max(0,credits-1);$("#credits").textContent=credits+" / 3";renderRecent();renderCampaigns();showResult(item)}catch(e){toast(e.message||"Could not build campaign")}finally{btn.disabled=false;btn.textContent="✦ Build my campaign　→"}};
function download(data,name){let a=document.createElement("a");a.href=data;a.download=name;a.click()}
function slug(s){return s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"pixora-campaign"}
async function copy(s){try{await navigator.clipboard.writeText(s);toast("Copied to clipboard")}catch(e){toast("Clipboard not available in this browser")}}
function showResult(item){let o=document.createElement("div");o.className="overlay";o.innerHTML='<div class="modal"><div class="modal-head"><div><small class="eyebrow">YOUR CAMPAIGN IS READY</small><h2>'+esc(item.name)+'</h2><p>Your poster and sales copy are ready to review.</p></div><button class="modal-close">×</button></div><div class="modal-body"><img src="'+item.poster+'" alt="Campaign poster"><div><b>Social caption</b><p>'+esc(item.copy.caption)+'</p><button class="outline copy-caption">Copy caption</button><br><br><b>Marketplace description</b><p>'+esc(item.copy.marketplace)+'</p><button class="outline copy-market">Copy description</button></div></div><div class="modal-actions"><button class="outline dl">↓ Download poster</button><button class="primary close">Done</button></div><p class="note">This is a browser-built poster preview. AI image editing and video generation are not connected yet.</p></div>';document.body.appendChild(o);function close(){o.remove()}$(".modal-close",o).onclick=close;$(".close",o).onclick=close;$(".dl",o).onclick=()=>download(item.poster,slug(item.name)+"-pixora.png");$(".copy-caption",o).onclick=()=>copy(item.copy.caption);$(".copy-market",o).onclick=()=>copy(item.copy.marketplace)}
function renderCampaigns(){let el=$("#campaignList");if(!campaigns.length){el.innerHTML='<div class="empty"><i>✧</i><div><b>No campaigns saved yet</b><p>Your generated campaigns will show here.</p></div><button class="outline" id="emptyCreate">Create campaign</button></div>';$("#emptyCreate").onclick=()=>go("create");return}el.innerHTML=campaigns.map(x=>'<article class="campaign-item"><img src="'+x.poster+'" alt=""><b>'+esc(x.name)+'</b><small>'+new Date(x.created).toLocaleDateString()+' · '+esc(x.style)+'</small><button data-dl="'+x.id+'">↓ Download</button><button data-copy="'+x.id+'">Copy caption</button></article>').join("");$$("[data-dl]").forEach(b=>b.onclick=()=>{let x=campaigns.find(c=>c.id==b.dataset.dl);download(x.poster,slug(x.name)+"-pixora.png")});$$("[data-copy]").forEach(b=>b.onclick=()=>{let x=campaigns.find(c=>c.id==b.dataset.copy);copy(x.copy.caption)})}
function renderRecent(){let el=$("#recent");if(!campaigns.length)return;el.className="campaigns";el.innerHTML=campaigns.slice(0,3).map(x=>'<article class="campaign-item"><img src="'+x.poster+'" alt=""><b>'+esc(x.name)+'</b><small>'+new Date(x.created).toLocaleDateString()+'</small></article>').join("")}
function loadBrand(){$("#brandName").value=brand.name||"";$("#tagline").value=brand.tagline||"";$("#brandColor").value=brand.color||"#a58bff";$("#colorText").textContent=(brand.color||"#a58bff").toUpperCase();updatePreview()}
$("#brandColor").oninput=()=>$("#colorText").textContent=$("#brandColor").value.toUpperCase();
$("#saveBrand").onclick=()=>{brand={name:$("#brandName").value.trim()||"PIXORA STUDIO",tagline:$("#tagline").value.trim(),color:$("#brandColor").value};localStorage.setItem("pixora_brand",JSON.stringify(brand));updatePreview();toast("Brand kit saved on this device")};
renderCampaigns();renderRecent();loadBrand();

// PIXORA authenticated cloud workspace (Garage Supabase project; isolated px_ tables).
(function(){
  const cfg=window.PIXORA_CONFIG;
  if(!cfg || !window.supabase){console.error("PIXORA Supabase client is unavailable.");return;}
  const client=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
  let currentUser=null, busy=false;
  const gate=document.createElement("div");
  gate.id="authGate";
  gate.innerHTML='<div class="auth-box"><div class="auth-logo">✦ pixora<span>.ai</span></div><small class="eyebrow">YOUR GLOBAL AI CREATIVE STUDIO</small><h1 id="authTitle">Welcome back</h1><p id="authIntro">Sign in to access your private campaigns and brand kit.</p><form id="authForm"><label>Email address<input id="authEmail" type="email" autocomplete="email" required placeholder="you@example.com"></label><label>Password<input id="authPassword" type="password" autocomplete="current-password" minlength="8" required placeholder="At least 8 characters"></label><button class="primary wide" id="authSubmit">Sign in →</button></form><button id="authSwitch" class="auth-switch">New to PIXORA? Create an account</button><button type="button" id="forgotPassword" class="auth-switch">Forgot your password?</button><p id="authMessage" class="auth-message">Your campaigns are private to your account.</p><small class="auth-foot">By continuing, you agree to use PIXORA responsibly.</small></div>';
  document.body.appendChild(gate);
  const headerRight=document.querySelector(".right");
  if(headerRight){const signout=document.createElement("button");signout.id="signOut";signout.textContent="Sign out";signout.className="signout";headerRight.appendChild(signout);signout.onclick=async()=>{await client.auth.signOut();};}
  let signup=false;
  const forgot=document.getElementById("forgotPassword");
  forgot.onclick=async()=>{
    const email=document.getElementById("authEmail").value.trim();
    if(!email){message("Enter your Gmail address first, then tap Forgot your password.",true);document.getElementById("authEmail").focus();return;}
    forgot.disabled=true;forgot.textContent="Sending recovery email…";
    try{
      const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});
      if(error)throw error;
      message("Password reset email sent. Check your Gmail inbox and spam folder, then open the reset link on this device.");
    }catch(err){message(err.message||"Could not send password reset email.",true);}
    finally{forgot.disabled=false;forgot.textContent="Forgot your password?";}
  };
  function message(t,error=false){const e=document.getElementById("authMessage");e.textContent=t;e.style.color=error?"#c45b69":"#7b67cf";}
  document.getElementById("authSwitch").onclick=()=>{signup=!signup;document.getElementById("authTitle").textContent=signup?"Create your account":"Welcome back";document.getElementById("authIntro").textContent=signup?"Create a private workspace for your creative campaigns.":"Sign in to access your private campaigns and brand kit.";document.getElementById("authSubmit").textContent=signup?"Create account →":"Sign in →";document.getElementById("authSwitch").textContent=signup?"Already have an account? Sign in":"New to PIXORA? Create an account";document.getElementById("authPassword").autocomplete=signup?"new-password":"current-password";message("Use an email address you can access.");};
  document.getElementById("authForm").onsubmit=async e=>{
    e.preventDefault();const btn=document.getElementById("authSubmit");btn.disabled=true;btn.textContent="Please wait…";
    const email=document.getElementById("authEmail").value.trim(),password=document.getElementById("authPassword").value;
    try{
      const result=signup?await client.auth.signUp({email,password}):await client.auth.signInWithPassword({email,password});
      if(result.error)throw result.error;
      if(signup && !result.data.session){message("Account created. Check your email to confirm it, then sign in.");return;}
      message("Account ready.");
    }catch(err){message(err.message||"Authentication failed.",true);}
    finally{btn.disabled=false;btn.textContent=signup?"Create account →":"Sign in →";}
  };
  function mediaPath(userId,name){return userId+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"-"+name;}
  async function upload(path,file,contentType){const {error}=await client.storage.from(cfg.STORAGE_BUCKET).upload(path,file,{contentType,upsert:false});if(error)throw error;return path;}
  async function signed(path){if(!path)return "";const {data,error}=await client.storage.from(cfg.STORAGE_BUCKET).createSignedUrl(path,3600);if(error)throw error;return data.signedUrl;}
  async function refreshCloud(){
    const {data:rows,error}=await client.from("px_campaigns").select("*").order("created_at",{ascending:false}).limit(50);
    if(error)throw error;
    campaigns=await Promise.all((rows||[]).map(async r=>({id:r.id,name:r.product_name,style:r.style,created:r.created_at,poster:await signed(r.poster_path),copy:{caption:r.caption||"",marketplace:r.marketplace_description||""}})));
    localStorage.setItem("pixora_campaigns_"+currentUser.id,JSON.stringify(campaigns));
    renderCampaigns();renderRecent();
    const {data:kit,error:kitErr}=await client.from("px_brand_kits").select("*").maybeSingle();
    if(kitErr)throw kitErr;
    if(kit){brand={name:kit.brand_name,tagline:kit.tagline||"",color:kit.brand_color||"#a58bff"};localStorage.setItem("pixora_brand_"+currentUser.id,JSON.stringify(brand));loadBrand();}
    const profileName=currentUser.email||"My workspace";
    const profile=document.querySelector(".profile span b");if(profile)profile.textContent=profileName;
  }
  async function saveCloudCampaign(){
    if(busy)return;busy=true;const btn=document.getElementById("generate");btn.disabled=true;btn.textContent="Saving to your private workspace…";
    try{
      if(!photo)throw Error("Upload a product photo first.");
      const n=document.getElementById("name").value.trim();if(!n)throw Error("Add a product name first.");
      const posterBlob=await makePoster(),copyText=makeCopy(n,document.getElementById("details").value.trim(),document.getElementById("price").value,document.getElementById("currency").value);
      const base=slug(n),sourcePath=mediaPath(currentUser.id,base+"-source."+((photo.type.split("/")[1])||"jpg")),posterPath=mediaPath(currentUser.id,base+"-poster.png");
      await upload(sourcePath,photo,photo.type);await upload(posterPath,posterBlob,"image/png");
      const channels=Array.from(document.querySelectorAll(".channels input:checked")).map(x=>x.value);
      const payload={user_id:currentUser.id,product_name:n,product_description:document.getElementById("details").value.trim(),category:document.getElementById("category").value,price:document.getElementById("price").value?Number(document.getElementById("price").value):null,currency:document.getElementById("currency").value,style:styleName,channels,source_image_path:sourcePath,poster_path:posterPath,caption:copyText.caption,marketplace_description:copyText.marketplace,status:"ready"};
      const {data:row,error}=await client.from("px_campaigns").insert(payload).select().single();if(error)throw error;
      const posterUrl=await signed(row.poster_path);const item={id:row.id,name:n,style:styleName,created:row.created_at,poster:posterUrl,copy:copyText};campaigns.unshift(item);renderCampaigns();renderRecent();showResult(item);message("Campaign saved securely to your account.");
    }catch(err){toast(err.message||"Could not save campaign.");}
    finally{busy=false;btn.disabled=false;btn.textContent="✦ Build my campaign　→";}
  }
  document.getElementById("generate").addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();saveCloudCampaign();},true);
  document.getElementById("saveBrand").addEventListener("click",async e=>{
    e.preventDefault();e.stopImmediatePropagation();
    if(!currentUser)return;
    const kit={user_id:currentUser.id,brand_name:document.getElementById("brandName").value.trim()||"My Brand",tagline:document.getElementById("tagline").value.trim(),brand_color:document.getElementById("brandColor").value,updated_at:new Date().toISOString()};
    const {error}=await client.from("px_brand_kits").upsert(kit,{onConflict:"user_id"});if(error){toast(error.message);return;}
    brand={name:kit.brand_name,tagline:kit.tagline,color:kit.brand_color};localStorage.setItem("pixora_brand_"+currentUser.id,JSON.stringify(brand));updatePreview();toast("Brand kit saved to your account.");
  },true);
  async function onSession(session){
    currentUser=session?.user||null;
    if(!currentUser){gate.style.display="grid";document.querySelector(".shell").style.visibility="hidden";return;}
    gate.style.display="none";document.querySelector(".shell").style.visibility="visible";
    try{await client.from("px_profiles").upsert({id:currentUser.id},{onConflict:"id"});await refreshCloud();}
    catch(err){toast("Workspace setup: "+(err.message||"Please run the PIXORA database setup SQL."));}
  }
  client.auth.onAuthStateChange((event,session)=>{
    if(event==="PASSWORD_RECOVERY"){
      setTimeout(async()=>{
        const next=prompt("Enter a new PIXORA password (at least 8 characters):");
        if(!next)return;
        if(next.length<8){message("Password must be at least 8 characters.",true);return;}
        const {error}=await client.auth.updateUser({password:next});
        if(error){message(error.message,true);return;}
        message("Password updated. You are now signed in.");
      },300);
    }
    setTimeout(()=>onSession(session),0);
  });
  client.auth.getSession().then(({data})=>onSession(data.session));
})();
