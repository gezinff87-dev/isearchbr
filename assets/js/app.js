(function(){"use strict";
var API="https://api-search-iptv.vercel.app/api/web-search",KEY={p:"iserch.nk.profiles",d:"iserch.nk.data",m:"iserch.nk.muted"};
var $=function(s){return document.querySelector(s)},$$=function(s){return Array.from(document.querySelectorAll(s))};
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function read(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var COLORS={blue:"#2b7bd6",red:"#e50914",yellow:"#f5c518",green:"#46d369",purple:"#8b5cf6",pink:"#ff3d81",teal:"#14b8a6",orange:"#ff7a1a"};
var CATS={netflix:{label:"Netflix",tag:"Streaming gerais",c:"#e50914",c2:"#ff6a3d",desc:"Filmes e séries de todos os serviços, encontrados em fontes abertas.",syn:"Filmes e séries de todos os gêneros. Descubra serviços de streaming autorizados."},anime:{label:"Anime",tag:"Animação japonesa",c:"#3ba7ff",c2:"#7c5cff",desc:"Episódios, temporadas e filmes de anime em fontes abertas.",syn:"Episódios, temporadas completas e filmes de anime — do clássico ao lançamento da temporada."},dorama:{label:"Dorama",tag:"Dramas asiáticos",c:"#ff3d81",c2:"#ffb020",desc:"K-dramas, C-dramas e novelas asiáticas em fontes abertas.",syn:"K-dramas, C-dramas e novelas asiáticas para maratonar."}};
var ORDER=Object.keys(CATS),DEF=[{id:"p1",name:"Lucas",color:"blue"},{id:"p2",name:"Marina",color:"red"},{id:"p3",name:"Theo",color:"yellow"},{id:"p4",name:"Bia",color:"green"}];
var profiles=read(KEY.p,DEF),data=read(KEY.d,{}),muted=read(KEY.m,false),pid=null,featured="netflix",managing=false,busy=false,seq=0,rot=null,err=null,editing=null,expanded={src:false,list:false},modalItem=null,toastTimer;
if(!Array.isArray(profiles)||profiles.length!==4)profiles=DEF;
function prof(){return profiles.find(function(p){return p.id===pid})}
function lib(){if(!data[pid])data[pid]={items:[],list:[],runs:[],seen:0};return data[pid]}
function today(t){return new Date(t).toDateString()===new Date().toDateString()}
function time(t){return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}
function safe(u){try{var v=new URL(u);return v.protocol==="https:"&&!v.username&&!v.password?v.href:null}catch(e){return null}}
function icon(n){var p={play:'<path fill="currentColor" stroke="none" d="M8 5v14l12-7z"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m5 12 4 5 10-10"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4"/>',sound:'<path d="M11 5 6 9H2v6h4l5 4zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',mute:'<path d="M11 5 6 9H2v6h4l5 4zM16 9l6 6m0-6-6 6"/>'};return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p[n]+'</svg>'}
var gi=0;function face(k){var c=COLORS[k]||COLORS.blue,id="f"+(++gi);return '<svg viewBox="0 0 200 200"><defs><linearGradient id="'+id+'" x2="1" y2="1"><stop stop-color="'+c+'"/><stop offset="1" stop-color="#101019"/></linearGradient></defs><rect width="200" height="200" fill="url(#'+id+')"/><ellipse cx="70" cy="82" rx="14" ry="24" fill="#fff"/><ellipse cx="130" cy="82" rx="14" ry="24" fill="#fff"/><path d="M54 128Q100 168 146 128" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/></svg>'}
var CATEGORY_PHOTOS={netflix:"./assets/images/categories/netflix.jpg",anime:"./assets/images/categories/anime.jpg",dorama:"./assets/images/categories/dorama.jpg"};
var BANNER_PHOTOS={netflix:"./assets/images/banners/netflix.jpg",anime:"./assets/images/banners/anime.jpg",dorama:"./assets/images/banners/dorama.jpg"};
function art(k){return '<img class="stream-photo" src="'+(CATEGORY_PHOTOS[k]||CATEGORY_PHOTOS.netflix)+'" alt="" decoding="async">';}

var AC=null,openingPlayed=false;
function audioContext(){try{var A=window.AudioContext||window.webkitAudioContext;if(!A)return null;if(!AC||AC.state==="closed")AC=new A();return AC}catch(e){return null}}
// The intro soundtrack is independent of the site's short UI sound effects.
var openingPlaying=false,introActive=false;
function openingAudio(){return document.getElementById("opening-track")}
// The supplied MP3 has about 3.3 seconds of silent frames, then the opening impact.
var INTRO_AUDIO_START=3.40,INTRO_AUDIO_END=7.30;
function seekOpeningAudio(){
 var audio=openingAudio();if(!audio)return;
 try{if(audio.readyState>=1&&Math.abs(audio.currentTime-INTRO_AUDIO_START)>.03)audio.currentTime=INTRO_AUDIO_START;}catch(e){console.info("Intro seek",e.name);}
}
function tryOpeningSound(){
 if(!introActive||openingPlayed)return Promise.resolve(false);
 var audio=openingAudio();if(!audio)return Promise.reject(new Error("Áudio indisponível"));
 audio.muted=false;audio.volume=1;
 // Set the start point synchronously before play, within the permission click.
 try{audio.currentTime=INTRO_AUDIO_START;return Promise.resolve(audio.play()).then(function(){return true})}catch(error){return Promise.reject(error)}
}
function tone(good){if(muted)return;var ctx=audioContext();if(!ctx)return;function start(){if(ctx.state!=="running")return;try{var t=ctx.currentTime;[good?440:135,good?660:85].forEach(function(f,i){var o=ctx.createOscillator(),g=ctx.createGain(),s=t+i*.09;o.type="sine";o.frequency.setValueAtTime(f,s);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.085,s+.015);g.gain.exponentialRampToValueAtTime(.0001,s+.18);o.connect(g).connect(ctx.destination);o.start(s);o.stop(s+.2)})}catch(e){}}if(ctx.state==="running")start();else ctx.resume().then(start,function(){})}
function paintSound(){$$("[data-sound]").forEach(function(b){b.innerHTML=icon(muted?"mute":"sound");b.setAttribute("aria-pressed",String(!muted))})}
var activeToasts=[];
function toast(msg,kind,opts){
 opts=opts||{};kind=kind===true?"success":kind===false?"error":kind||"info";
 var stack=$("#toast-stack"),node=document.createElement("div"),duration=opts.duration===undefined?4500:opts.duration;
 var headings={success:"Concluído",error:"Não foi possível",warning:"Atenção",info:"ISearch",loading:"Processando"};
 var glyph=kind==="success"?icon("check"):kind==="error"?icon("x"):kind==="loading"?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3a9 9 0 1 1-9 9"/></svg>':icon("info");
 node.className="cinema-toast relative flex items-start gap-3 rounded-cinema border border-white/10 bg-cinema-surface shadow-2xl backdrop-blur-xl pointer-events-auto";
 node.dataset.kind=kind;node.setAttribute("role",kind==="error"?"alert":"status");
 node.innerHTML='<span class="toast-symbol shrink-0" aria-hidden="true">'+glyph+'</span><div class="toast-body min-w-0 flex-1"><div class="toast-title"></div><div class="toast-message"></div></div><button type="button" class="toast-close shrink-0" aria-label="Fechar notificação">'+icon("x")+'</button>';
 node.querySelector(".toast-title").textContent=opts.title||headings[kind]||"ISearch";
 node.querySelector(".toast-message").textContent=String(msg);
 if(opts.action&&typeof opts.onAction==="function"){var action=document.createElement("button");action.type="button";action.className="toast-action";action.textContent=opts.action;node.querySelector(".toast-body").appendChild(action);action.addEventListener("click",function(e){e.stopPropagation();try{opts.onAction()}finally{dismiss()}})}
 var timer=null,left=duration,started=0,closed=false,entry={dismiss:dismiss,kind:kind};
 function dismiss(){if(closed)return;closed=true;clearTimeout(timer);activeToasts=activeToasts.filter(function(x){return x!==entry});node.classList.add("toast-exit");setTimeout(function(){node.remove()},230)}
 function resume(){if(!duration||closed||timer!==null)return;started=Date.now();timer=setTimeout(dismiss,Math.max(0,left));node.classList.remove("toast-paused")}
 function pause(){if(timer!==null){clearTimeout(timer);timer=null;left=Math.max(0,left-(Date.now()-started));node.classList.add("toast-paused")}}
 node.querySelector(".toast-close").addEventListener("click",function(e){e.stopPropagation();dismiss()});
 node.addEventListener("mouseenter",pause);node.addEventListener("mouseleave",function(){if(!node.contains(document.activeElement))resume()});node.addEventListener("focusin",pause);node.addEventListener("focusout",function(e){if(!node.contains(e.relatedTarget)&&!node.matches(":hover"))resume()});
 if(duration){var bar=document.createElement("i");bar.className="toast-life";bar.setAttribute("aria-hidden","true");node.style.setProperty("--toast-duration",duration+"ms");node.appendChild(bar)}
 while(activeToasts.length>=4)activeToasts[0].dismiss();
 activeToasts.push(entry);stack.appendChild(node);resume();return dismiss;
}
function notifyUndo(message,restore){toast(message,"info",{title:"Alteração salva",duration:6500,action:"Desfazer",onAction:restore})}
function removeSavedLink(id,onlyFavorite){
 var owner=pid,d=lib(),item=d.items.find(function(x){return x.id===id}),position=d.items.findIndex(function(x){return x.id===id}),favPosition=d.list.indexOf(id);
 if(!item||(onlyFavorite&&favPosition<0))return;
 if(!onlyFavorite)d.items=d.items.filter(function(x){return x.id!==id});
 d.list=d.list.filter(function(x){return x!==id});save(KEY.d,data);closeModal();rows();
 notifyUndo(onlyFavorite?"Link removido dos favoritos.":"Link excluído.",function(){
   var target=data[owner];if(!target)return;
   if(!onlyFavorite&&!target.items.some(function(x){return x.id===id})){target.items.splice(Math.min(position,target.items.length),0,item)}
   if(favPosition>=0&&!target.list.includes(id)&&target.items.some(function(x){return x.id===id}))target.list.splice(Math.min(favPosition,target.list.length),0,id);
   save(KEY.d,data);if(pid===owner)rows();toast("Link restaurado.","success");
 });
}
function renderGate(){$("#profiles").innerHTML=profiles.map(function(p,i){var n=(data[p.id]&&data[p.id].items||[]).filter(function(r){return today(r.ts)}).length;return '<button class="ptile" data-pid="'+esc(p.id)+'" style="--d:'+(.2+i*.09)+'s;--ag:'+(COLORS[p.color]||COLORS.blue)+'"><span class="avbox">'+face(p.color)+'<span class="profile-edit-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/></svg></span></span><span class="pname">'+esc(p.name)+'</span><span class="pstat">'+(n?n+' fonte(s) hoje':"&nbsp;")+'</span></button>'}).join("");$("#gmanage").textContent=managing?"Concluído":"Gerenciar perfis";$("#gmanage").classList.toggle("on",managing);$("#profiles").classList.toggle("managing",managing)}
function openModal(html){$("#modal").innerHTML='<div class="mbox" role="dialog" aria-modal="true"><button class="circ mclose" data-close aria-label="Fechar">'+icon("x")+'</button>'+html+'</div>';$("#modal").hidden=false;document.body.style.overflow="hidden";$(".mclose").focus()}
function closeModal(){$("#modal").hidden=true;$("#modal").innerHTML="";document.body.style.overflow="";modalItem=null}
function edit(id){var p=profiles.find(function(x){return x.id===id});editing={id:id,color:p.color};openModal('<div class="edit"><h2>Editar perfil</h2><p class="sub">Personalize o nome e a cor de quem vai assistir.</p><span class="nav-av" id="edit-av">'+face(p.color)+'</span><input id="edit-name" maxlength="16" value="'+esc(p.name)+'" aria-label="Nome"><div class="themes">'+Object.keys(COLORS).map(function(k){return '<button data-color="'+k+'" class="'+(k===p.color?"sel":"")+'">'+face(k)+'</button>'}).join("")+'</div><button class="btn red" data-save-profile>Salvar</button></div>')}

var profileMoving=false;
function enter(id){
 if(profileMoving)return;var p=profiles.find(function(x){return x.id===id});if(!p)return;
 var veil=$("#veil"),gate=$("#gate"),home=$("#home"),nav=$("#nav"),av=$("#load-av"),reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 var from=null,sourceTile;
 if(!gate.hidden){sourceTile=$$(".ptile").find(function(b){return b.dataset.pid===id});if(sourceTile)sourceTile=sourceTile.querySelector(".avbox");}
 else{sourceTile=$$("#menus [data-switch]").find(function(b){return b.dataset.switch===id});if(sourceTile)sourceTile=sourceTile.querySelector(".nav-av");}
 if(sourceTile)from=sourceTile.getBoundingClientRect();
 profileMoving=true;seq++;busy=false;err=null;pid=id;lib();bannerDeadline=0;clearLibraryFilter("src");clearLibraryFilter("list");
 if(!muted&&!openingPlaying)tone(true);
 veil.classList.remove("profile-out");av.innerHTML=face(p.color);$("#load-name").textContent=p.name;
 gate.inert=true;home.inert=true;nav.inert=true;veil.hidden=false;document.body.classList.add("profile-blurring");
 var target=av.getBoundingClientRect();
 // The frame's layout rectangle does not include the avatar's animated transform.
 target=veil.querySelector(".profile-frame").getBoundingClientRect();
 var valid=from&&from.width>0&&target.width>0&&!reduced;
 veil.style.setProperty("--avatar-dx",valid?(from.left+from.width/2-target.left-target.width/2)+"px":"0px");
 veil.style.setProperty("--avatar-dy",valid?(from.top+from.height/2-target.top-target.height/2)+"px":"0px");
 veil.style.setProperty("--avatar-scale",valid?String(from.width/target.width):".92");
 if(sourceTile&&!reduced){sourceTile.style.visibility="hidden";}
 // Restart the animation after setting the origin; works on every profile switch.
 av.style.animation="none";void av.offsetWidth;av.style.animation="";
 setTimeout(function(){
   try{
     if(sourceTile)sourceTile.style.visibility="";
     gate.hidden=true;home.hidden=false;nav.hidden=false;startRot();
     $("#user").innerHTML=face(p.color)+'<svg class="nav-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>';
     closeNavMenus();render();window.scrollTo(0,0);updateNav();
   }finally{document.body.classList.remove("profile-blurring");veil.classList.add("profile-out");}
 },reduced?180:1220);
 setTimeout(function(){if(sourceTile)sourceTile.style.visibility="";veil.hidden=true;veil.classList.remove("profile-out");document.body.classList.remove("profile-blurring");gate.inert=false;home.inert=false;nav.inert=false;profileMoving=false;},reduced?250:1630);
}
function leave(manage){seq++;busy=false;pid=null;bannerDeadline=0;closeModal();$("#menus").innerHTML="";$("#home").hidden=true;$("#nav").hidden=true;$("#gate").hidden=false;managing=manage;renderGate();window.scrollTo(0,0)}
var bannerImages={},bannerActive=null;
function prepareBanners(){
 var stage=$("#hero-art");
 ORDER.forEach(function(k){
   if(bannerImages[k])return;
   var im=document.createElement("img");im.className="stream-photo banner-slide";im.alt="";im.decoding="async";im.loading="eager";im.dataset.banner=k;
   bannerImages[k]=im;stage.appendChild(im);
   im.addEventListener("load",function(){if(featured===k)showBanner(k)});
   im.src=BANNER_PHOTOS[k];
 });
}
function showBanner(k){
 var im=bannerImages[k];if(!im||!im.complete||!im.naturalWidth)return;
 if(bannerActive===im)return;
 var previous=bannerActive;bannerActive=im;
 // Incoming image is above the outgoing image during the crossfade.
 if(previous){previous.classList.remove("banner-current");previous.classList.add("banner-previous");}
 im.classList.remove("banner-previous");im.classList.add("banner-current");
 ORDER.forEach(function(key){var other=bannerImages[key];if(other!==im&&other!==previous)other.classList.remove("banner-current","banner-previous")});
 if(previous)setTimeout(function(){if(bannerActive!==previous)previous.classList.remove("banner-previous")},850);
}
var bannerDeadline=0, BANNER_INTERVAL=9000;
function startRot(){bannerDeadline=Date.now()+BANNER_INTERVAL;}
function tickBanner(){
 // The home being visible is the only requirement for autoplay.
 // Do not depend on a click, focus, profile flags, or document visibility.
 if($("#home").hidden){bannerDeadline=0;return;}
 if(!bannerDeadline){startRot();return;}
 if(Date.now()<bannerDeadline)return;
 bannerDeadline=Date.now()+BANNER_INTERVAL;
 var index=ORDER.indexOf(featured);
 setFeatured(ORDER[(index+1+ORDER.length)%ORDER.length]);
}
function setFeatured(k){
 if(!CATS[k])return;featured=k;var c=CATS[k];
 prepareBanners();showBanner(k);
 $("#bbsyn").textContent=c.syn;$("#bbcat").textContent="Em destaque: "+c.label;
 $("#bbpills").innerHTML=ORDER.map(function(x){return '<button class="bpill '+(x===k?"on":"")+'" data-feat="'+x+'" aria-pressed="'+String(x===k)+'" style="--c:'+CATS[x].c+'"><i></i>'+CATS[x].label+'</button>'}).join("");
}
// Observe the actual home screen becoming visible, including the initial profile entry.
function syncBannerVisibility(){
 if($("#home").hidden){bannerDeadline=0;return;}
 if(!bannerDeadline)startRot();
}
if(typeof MutationObserver==="function"){
 var bannerObserver=new MutationObserver(syncBannerVisibility);
 bannerObserver.observe($("#home"),{attributes:true,attributeFilter:["hidden"]});
}
document.addEventListener("visibilitychange",tickBanner);
window.addEventListener("pageshow",tickBanner);
rot=setInterval(tickBanner,250);
syncBannerVisibility();
function renderCats(){
var d=lib(),t=$("#posters"),left=t.scrollLeft;
var kicks={netflix:icon("play"),anime:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5 14.2 9l6.8.3-5.3 4.2 1.9 6.5L12 16.4 6.4 20l1.9-6.5L3 9.3 9.8 9Z"/></svg>',dorama:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.6 5.2 5.2 0 0 1 21.3 12c-1.8 4.3-9.3 9-9.3 9Z"/></svg>'};
var photos=CATEGORY_PHOTOS;
var glows={netflix:"rgba(229,9,20,.8)",anime:"rgba(59,167,255,.8)",dorama:"rgba(255,61,129,.8)"};
t.innerHTML=ORDER.map(function(k,i){var c=CATS[k],last=d.items.find(function(r){return r.category===k;});
return '<button class="poster '+(busy===k?"loading":busy?"dim":"")+'" style="--c:'+c.c+';--c2:'+c.c2+';--cg:'+glows[k]+'" data-cat="'+k+'" aria-label="Buscar fontes em '+esc(c.label)+'" aria-busy="'+String(busy===k)+'"><div class="p-art"><img class="category-photo" src="'+photos[k]+'" alt="" decoding="async"></div><div class="p-scrim"></div><div class="p-shine"></div><div class="p-top"><span class="p-num">0'+(i+1)+'</span>'+(last?'<span class="p-badge">'+icon("check")+time(last.ts)+'</span>':"")+'</div><div class="p-body"><h3 class="p-title">'+esc(c.label)+'</h3><span class="p-kicker"><i></i>'+esc(c.tag)+'</span></div><span class="category-open" aria-hidden="true">'+icon("arrow")+'</span>'+(busy===k?'<div class="p-scan"></div><div class="p-load"><span class="ring"></span>Buscando</div>':'')+'</button>'}).join("");
t.querySelectorAll(".category-photo").forEach(function(img){function ready(){if(img.naturalWidth)img.classList.add("loaded");}img.addEventListener("load",ready);img.addEventListener("error",function(){img.remove();});if(img.complete)ready();});
t.scrollLeft=left;$("#bbplay").disabled=!!busy;$("#bbplay").innerHTML=busy?"Buscando…":icon("play")+"Assistir";$("#bbinfo").innerHTML=icon("info")+"Mais informações";
}
function card(r,where){
var c=CATS[r.category]||CATS.netflix,url=safe(r.url);if(!url)return "";
var starIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.3.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.5l6.3-.9z"/></svg>';
var on=lib().list.includes(r.id),categoryIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+({netflix:'<path fill="currentColor" stroke="none" d="m5.398 0l8.348 23.602c2.346.059 4.856.398 4.856.398L10.113 0zm8.489 0v9.172l4.715 13.33V0zM5.398 1.5V24c1.873-.225 2.81-.312 4.715-.398V14.83z"/>',anime:'<path fill="currentColor" stroke="none" d="M2.909 13.436C2.914 7.61 7.642 2.893 13.468 2.898c5.576.005 10.137 4.339 10.51 9.819q.021-.351.022-.706C24.007 5.385 18.64.006 12.012 0S.007 5.36 0 11.988S5.36 23.994 11.988 24q.412 0 .815-.027c-5.526-.338-9.9-4.928-9.894-10.538Zm16.284.155a4.1 4.1 0 0 1-4.095-4.103a4.1 4.1 0 0 1 2.712-3.855a8.95 8.95 0 0 0-4.187-1.037a9.007 9.007 0 1 0 8.997 9.016q-.001-.847-.15-1.651a4.1 4.1 0 0 1-3.278 1.63Z"/>',dorama:'<path d="M12 5.1C10.2 1.3 5.1 2.2 5.4 7.5 1 6.7-.1 12.2 4.8 14.1 1.9 17.9 5.8 21.9 10.2 19 12 23.2 17.4 21.5 17.1 16.8 21.9 17.4 23.2 12 18.6 9.8 20.4 5.5 15.9 2 12 5.1Z"/><circle cx="12" cy="12" r="2.1"/>'}[r.category]||'<path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 2 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/>')+'</svg>',id=esc(r.id),u=esc(url),name=esc(r.name);
var copyIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>';
var shareIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4M8.7 13.5l6.6 4"/></svg>';
var visitIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 5h6v6m0-6-9 9m7-1v6H5V7h6"/></svg>';
var delIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M5 6l1 14h12l1-14M9 6V3h6v3M10 10v6m4-6v6"/></svg>';
return '<article class="link-row group transition-colors duration-200" style="--lc:'+c.c+'"><span class="link-icon" aria-hidden="true">'+categoryIcon+'</span><div class="link-details min-w-0 flex-1"><button type="button" class="link-name" data-item="'+id+'" title="Ver detalhes">'+name+'</button><div class="link-meta"><span class="link-category"><i></i>'+esc(c.label)+'</span><a class="link-url" href="'+u+'" target="_blank" rel="noopener noreferrer" title="'+u+'">'+u+'</a></div></div><span class="link-time">'+esc(time(r.ts))+'</span><div class="link-actions flex items-center gap-1.5"><button class="link-action" data-copy="'+u+'" title="Copiar" aria-label="Copiar link">'+copyIcon+'<span>Copiar</span></button><button class="link-action" data-share="'+u+'" data-share-name="'+name+'" title="Compartilhar" aria-label="Compartilhar link">'+shareIcon+'<span>Compartilhar</span></button><a class="link-action visit" href="'+u+'" target="_blank" rel="noopener noreferrer" title="Acessar" aria-label="Acessar link">'+visitIcon+'<span>Acessar</span></a>'+(where==="list"?"":'<button class="link-action favorite '+(on?"on":"")+'" data-fav="'+id+'" title="'+(on?"Remover dos favoritos":"Adicionar aos favoritos")+'" aria-label="'+(on?"Remover dos favoritos":"Adicionar aos favoritos")+'">'+starIcon+'</button>')+'<button class="link-action remove" '+(where==="list"?'data-unfavorite':'data-del')+'="'+id+'" title="'+(where==="list"?"Remover dos favoritos":"Excluir link")+'" aria-label="'+(where==="list"?"Excluir dos favoritos":"Excluir link")+'">'+delIcon+'<span>Excluir</span></button></div></article>';
}
function copyLink(url){
 if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(url);
 return new Promise(function(resolve,reject){var ta=document.createElement("textarea");ta.value=url;ta.style.cssText="position:fixed;opacity:0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy")?resolve():reject(Error("copy"));}catch(e){reject(e);}finally{ta.remove();}});
}
var libraryView={src:{query:"",category:""},list:{query:"",category:""}};
function filteredLinks(items,k){var f=libraryView[k],q=f.query.trim().toLocaleLowerCase("pt-BR");return items.filter(function(r){return (!f.category||r.category===f.category)&&(!q||(String(r.name)+" "+String(r.url)).toLocaleLowerCase("pt-BR").includes(q))})}
function libraryEmpty(k,filtered){var symbol=k==="src"?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="m8 2 4 5 4-5"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.3.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.5l6.3-.9z"/></svg>';
return '<div class="notice"><span class="notice-symbol" aria-hidden="true">'+symbol+'</span><div><h3>'+(filtered?"Nenhum resultado":k==="src"?"Nenhum link encontrado":"Seus favoritos estão vazios")+'</h3><p>'+(filtered?"Tente outro nome ou categoria.":k==="src"?"Escolha uma categoria para começar.":"Toque na estrela de um link para salvá-lo aqui.")+'</p></div>'+(filtered?'<button class="btn line" data-clear-filter="'+k+'">Limpar filtros</button>':'<a class="btn line" href="#categorias">Buscar links</a>')+'</div>'}
function librarySection(items,k,prefix){
 var f=libraryView[k],filtered=filteredLinks(items,k),active=!!(f.query||f.category),shown=expanded[k]?filtered:filtered.slice(0,3);
 $("#tools-"+k).hidden=!items.length&&!active;
 var toggle=$('[data-expand="'+k+'"]');toggle.hidden=true;
 var html=(prefix||"")+shown.map(function(r){return card(r,k)}).join("");
 if(!filtered.length&&(!prefix||active))html+=libraryEmpty(k,active);
 if(filtered.length>3)html+='<button type="button" class="library-more" data-expand="'+k+'" aria-expanded="'+String(expanded[k])+'" aria-controls="row-'+k+'">'+(expanded[k]?"Mostrar menos":"Mostrar tudo")+'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="'+(expanded[k]?"m6 15 6-6 6 6":"m6 9 6 6 6-6")+'"/></svg></button>';
 $("#row-"+k).innerHTML=html;
 return filtered.length;
}
function rows(){
 var d=lib(),list=d.list.map(function(id){return d.items.find(function(r){return r.id===id})}).filter(Boolean);
 $("#src-title").textContent="Links encontrados";
 $("#src-sub").textContent=busy?"Buscando em "+CATS[busy].label+"…":d.items.length+(d.items.length===1?" link salvo":" links salvos");
 $("#list-sub").textContent=list.length+(list.length===1?" favorito":" favoritos");
 var prefix=busy?'<div class="notice"><span class="ring"></span><div><h3>Buscando links…</h3><p>'+esc(CATS[busy].label)+'</p></div></div>':err?'<div class="notice"><div><h3>Não deu dessa vez</h3><p>'+esc(err.msg)+'</p></div><button class="btn red" data-cat="'+err.cat+'">Tentar de novo</button></div>':"";
 var srcCount=librarySection(d.items,"src",prefix),listCount=librarySection(list,"list","");
 if(libraryView.src.query||libraryView.src.category)$("#src-sub").textContent=srcCount+" de "+d.items.length+" links";
 if(libraryView.list.query||libraryView.list.category)$("#list-sub").textContent=listCount+" de "+list.length+" favoritos";
 $("#wipe").hidden=!list.length;
 var n=d.items.filter(function(r){return r.ts>(d.seen||0)}).length;$("#bell").innerHTML=icon("bell")+(n?'<span class="bdg">'+Math.min(n,9)+'</span>':"");
}
function clearLibraryFilter(k){libraryView[k]={query:"",category:""};$("#query-"+k).value="";$("#filter-"+k).value="";expanded[k]=false}
["src","list"].forEach(function(k){$("#query-"+k).addEventListener("input",function(){libraryView[k].query=this.value;expanded[k]=false;if(pid)rows()});$("#filter-"+k).addEventListener("change",function(){libraryView[k].category=this.value;expanded[k]=false;if(pid)rows()})});
function render(){setFeatured(featured);renderCats();rows();revealSections()}
function source(id){var r=lib().items.find(function(x){return x.id===id}),url=r&&safe(r.url);if(!url)return;modalItem=id;openModal('<div class="mhero"><div class="art">'+art(r.category)+'</div><div class="scrim"></div><div class="mhb"><div class="mhname">'+esc(r.name)+'</div><div><a class="btn white" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+icon("play")+'Assistir</a> <button class="btn line" data-fav="'+esc(id)+'">'+icon(lib().list.includes(id)?"check":"plus")+'Minha lista</button></div></div></div><div class="mbody"><span class="match">'+esc(CATS[r.category].label)+'</span><p>Endereço encontrado pela categoria selecionada. O play abre o serviço em uma nova aba.</p><div class="murl"><span>'+esc(url)+'</span><button data-copy="'+esc(url)+'">Copiar</button></div><div><button class="btn line" data-cat="'+r.category+'">Buscar de novo</button> <button class="btn line" data-del="'+esc(id)+'">Remover</button></div></div>')}
function info(){var c=CATS[featured];openModal('<div class="mhero"><div class="art">'+art(featured)+'</div><div class="scrim"></div><div class="mhb"><div class="mhname">'+c.label+'</div><button class="btn white" data-cat="'+featured+'">'+icon("play")+'Buscar fontes agora</button></div></div><div class="mbody"><span class="match">100% grátis</span><p>'+esc(c.syn)+'</p><button class="btn line" data-close>Fechar</button></div>')}
async function search(k){if(!pid||busy||!CATS[k])return;closeModal();var id=++seq,profile=pid;busy=k;err=null;clearLibraryFilter("src");setFeatured(k);startRot();renderCats();rows();$("#fontes").scrollIntoView({behavior:"smooth"});var closeSearching=toast("Buscando em "+CATS[k].label+"…","loading",{title:"Buscando links",duration:0});try{var res=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category:k==="dorama"?"drama":k}),signal:AbortSignal.timeout(15000)}),j=await res.json();if(!res.ok||!j.ok||!j.link)throw Error(j.error||"API indisponível");var url=safe(j.link.url);if(!url)throw Error("Endereço inválido.");if(id!==seq||profile!==pid)return;var d=lib(),r=d.items.find(function(x){return x.url===url&&x.category===k});if(r){d.items=d.items.filter(function(x){return x.id!==r.id});r.ts=Date.now()}else r={id:crypto.randomUUID?crypto.randomUUID():Date.now().toString(36),name:String(j.link.name||"Streaming"),url:url,category:k,ts:Date.now()};d.items.unshift(r);d.items=d.items.slice(0,40);d.list=d.list.filter(function(x){return d.items.some(function(y){return y.id===x})});d.runs.unshift(Date.now());d.runs=d.runs.slice(0,80);save(KEY.d,data);tone(true);toast("Fonte encontrada em "+CATS[k].label+"!",true);busy=false;renderCats();rows();$("#fontes").scrollIntoView({behavior:"smooth",block:"start"})}catch(e){if(id!==seq)return;busy=false;err={cat:k,msg:e.name==="TimeoutError"?"A busca demorou demais. Tente novamente.":String(e.message||"Não foi possível consultar a API.")};renderCats();rows();toast("A busca falhou.",false)}finally{closeSearching()}}
function menu(which){var m=$("#menus");if(m.dataset.which===which&&m.innerHTML){m.innerHTML="";return}m.dataset.which=which;if(which==="user")m.innerHTML='<div class="menu"><h4>PERFIS</h4>'+profiles.map(function(p){return '<button class="mi" data-switch="'+esc(p.id)+'"><span class="nav-av">'+face(p.color)+'</span>'+esc(p.name)+(p.id===pid?'<span class="profile-active-icon" aria-label="Perfil ativo">'+icon("check")+'</span>':"")+'</button>'}).join("")+'<button class="mi" data-leave="manage">Gerenciar perfis</button><button class="mi" data-leave="exit">Sair da ISearch</button></div>';else{var d=lib();m.innerHTML='<div class="menu"><h4>NOTIFICAÇÕES</h4>'+(d.items.slice(0,8).map(function(r){return '<button class="mi" data-item="'+esc(r.id)+'">Nova fonte · '+esc(r.name)+'</button>'}).join("")||'<p class="mi sub">Nada novo por aqui.</p>')+'</div>';d.seen=Date.now();save(KEY.d,data);rows()}}
document.addEventListener("click",function(e){var b=e.target.closest("button,a,article");if(e.target===$("#modal")){closeModal();return}if(!b)return;var d=b.dataset;
if(b.hasAttribute("data-sound")){muted=!muted;save(KEY.m,muted);paintSound();var track=openingAudio();if(muted&&track){track.pause();openingPlaying=false;}else tone(true);toast(muted?"Efeitos sonoros desativados.":"Efeitos sonoros ativados.","info",{title:"Som"});return}if(d.pid){managing?edit(d.pid):enter(d.pid);return}if(b.id==="gmanage"){managing=!managing;renderGate();return}if(b.hasAttribute("data-close")){closeModal();return}if(d.color){editing.color=d.color;$("#edit-av").innerHTML=face(d.color);$$("[data-color]").forEach(function(x){x.classList.toggle("sel",x===b)});return}if(b.hasAttribute("data-save-profile")){var n=$("#edit-name").value.trim();if(!n)return toast("Dê um nome ao perfil.","warning");var p=profiles.find(function(x){return x.id===editing.id});p.name=n;p.color=editing.color;save(KEY.p,profiles);closeModal();renderGate();toast("Perfil salvo.",true);return}if(d.switch){enter(d.switch);return}if(d.leave){leave(d.leave==="manage");return}if(b.id==="user"||b.id==="bell"){menu(b.id);return}if(d.feat){setFeatured(d.feat);startRot();return}if(d.cat){search(d.cat);return}if(b.id==="bbplay"){search(featured);return}if(b.id==="bbinfo"){info();return}if(d.fav){var l=lib().list,i=l.indexOf(d.fav);i<0?l.unshift(d.fav):l.splice(i,1);save(KEY.d,data);rows();toast(i<0?"Adicionado aos favoritos.":"Removido dos favoritos.",true);if(modalItem)source(modalItem);return}if(d.copy){copyLink(d.copy).then(function(){toast("Link copiado.",true)},function(){toast("Não foi possível copiar.")});return}if(d.share){var shareUrl=safe(d.share);if(!shareUrl)return;if(navigator.share){navigator.share({title:d.shareName||"ISearch",url:shareUrl}).then(function(){toast("Link compartilhado.","success")}).catch(function(e){if(e.name!=="AbortError")copyLink(shareUrl).then(function(){toast("Link copiado para compartilhar.",true)},function(){toast("Não foi possível compartilhar.")})});}else copyLink(shareUrl).then(function(){toast("Link copiado para compartilhar.",true)},function(){toast("Não foi possível compartilhar.")});return}if(d.unfavorite){removeSavedLink(d.unfavorite,true);return}if(d.del){removeSavedLink(d.del,false);return}if(d.clearFilter){clearLibraryFilter(d.clearFilter);rows();return}if(d.expand){expanded[d.expand]=!expanded[d.expand];rows();return}if(b.id==="wipe"){if(confirm("Remover todos os links dos favoritos?")){var owner=pid,previous=lib().list.slice();lib().list=[];save(KEY.d,data);rows();notifyUndo("Favoritos removidos.",function(){var t=data[owner];if(!t)return;t.list=Array.from(new Set(previous.concat(t.list))).filter(function(id){return t.items.some(function(r){return r.id===id})});save(KEY.d,data);if(pid===owner)rows();toast("Favoritos restaurados.","success")})}return}if(d.item){$("#menus").innerHTML="";source(d.item)}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){closeModal();$("#menus").innerHTML="";return}if(profileMoving||/INPUT|TEXTAREA/.test(e.target.tagName)||!$("#modal").hidden)return;var n=Number(e.key);if($("#gate").hidden&&n>=1&&n<=3)search(ORDER[n-1]);else if(!$("#gate").hidden&&!managing&&n>=1&&n<=4)enter(profiles[n-1].id);else if(e.key==="Enter"&&e.target.dataset.item)source(e.target.dataset.item)});

/* Play on every full page entrance, never on profile switches. */

function runStreamIntro(){
 var el=$("#stream-intro"),gate=$("#gate"),root=document.documentElement,audio=openingAudio();if(!el)return;
 var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,closed=false,started=false,requested=false,timeout,loadTimer,skip=$("#intro-skip"),allow=$("#intro-allow"),deny=$("#intro-deny"),status=el.querySelector(".intro-consent-status");
 introActive=true;el.dataset.initialized="true";el.classList.add("intro-consent-open");
 root.classList.add("intro-playing");gate.inert=true;
 var rays=el.querySelector(".intro-rays"),colors=["#df091c","#a60526","#ec3b2c","#d51c54","#7c143e","#f57038","#3c46ad","#25a0d8"];
 var frag=document.createDocumentFragment();
 for(var i=0;i<84;i++){var line=document.createElement("i"),p=(i*97%84)/83;line.className="intro-ray";line.style.cssText="--x:"+(p*100).toFixed(2)+"%;--w:"+(1+(i*11%12))+"px;--color:"+colors[(i*7)%colors.length]+";--blur:"+(i%3*.6)+"px;--alpha:"+(0.22+(i%7)*.10).toFixed(2)+";--delay:"+(1.9+(i%13)*.055).toFixed(2)+"s;--drift:"+((p-.5)*200).toFixed(1)+"px";frag.appendChild(line)}
 rays.appendChild(frag);
 function finish(){
   if(closed)return;closed=true;introActive=false;clearTimeout(timeout);clearTimeout(loadTimer);
   document.removeEventListener("keydown",key,true);
   if(audio){audio.pause();audio.removeEventListener("playing",onPlaying);audio.removeEventListener("error",onError);audio.removeEventListener("seeked",onProgress);audio.removeEventListener("timeupdate",onProgress);audio.removeEventListener("loadedmetadata",seekOpeningAudio);}
   openingPlaying=false;gate.inert=false;root.classList.remove("intro-playing");el.classList.remove("intro-waiting","intro-consent-open");el.classList.add("intro-exit");setTimeout(function(){el.remove()},reduced?50:560);
 }
 function begin(withAudio){
   if(closed||started)return;started=true;clearTimeout(loadTimer);
   if(!withAudio&&audio)audio.pause();
   el.classList.remove("intro-waiting","intro-consent-open");
   var duration=withAudio&&audio?Math.ceil((INTRO_AUDIO_END-INTRO_AUDIO_START)*1000)+100:0;
   timeout=setTimeout(finish,Math.max(reduced?1400:4300,duration));
 }
 function failed(){
   if(closed||started||!requested)return;
   requested=false;clearTimeout(loadTimer);if(audio)audio.pause();allow.disabled=false;
   allow.querySelector("span").textContent="Permitir";
   status.textContent="Não foi possível iniciar o áudio. Tente novamente ou continue sem áudio.";
 }
 function onPlaying(){if(!requested||closed){if(audio)audio.pause();return;}if(audio.currentTime<INTRO_AUDIO_START-.10){try{audio.currentTime=INTRO_AUDIO_START;}catch(e){}return;}openingPlayed=true;openingPlaying=true;begin(true);}
 function onProgress(){if(!requested||closed)return;if(!started&&!audio.paused&&!audio.seeking&&audio.currentTime>=INTRO_AUDIO_START-.10)onPlaying();if(started&&audio.currentTime>=INTRO_AUDIO_END){audio.pause();openingPlaying=false;}}
 function onError(){console.error("ISearch opening media error",audio&&audio.error);failed();}
 allow.addEventListener("click",function(){
   if(closed||started||requested)return;
   requested=true;allow.disabled=true;allow.querySelector("span").textContent="Carregando...";status.textContent="";
   muted=false;save(KEY.m,false);paintSound();
   if(!audio){failed();return;}
   // Playback starts directly in the click event; the playing event starts the animation in sync.
   tryOpeningSound().catch(failed);
   loadTimer=setTimeout(failed,10000);
 });
 deny.addEventListener("click",function(){if(closed||started)return;requested=false;muted=true;save(KEY.m,true);paintSound();begin(false);});
 skip.addEventListener("click",finish);
 function key(e){
   if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();if(!started){deny.click();}else finish();return}
   if(e.key==="Tab"){var controls=started?[skip]:[allow,deny].filter(function(b){return !b.disabled});if(!controls.length)return;var idx=controls.indexOf(document.activeElement);e.preventDefault();controls[(idx+(e.shiftKey?-1:1)+controls.length)%controls.length].focus();return;}
   if(![allow,deny,skip].includes(e.target))e.stopImmediatePropagation();
 }
 document.addEventListener("keydown",key,true);
 if(audio){audio.addEventListener("playing",onPlaying);audio.addEventListener("error",onError);audio.addEventListener("seeked",onProgress);audio.addEventListener("timeupdate",onProgress);audio.addEventListener("loadedmetadata",seekOpeningAudio,{once:true});seekOpeningAudio();audio.addEventListener("ended",function(){openingPlaying=false},{once:true});}
}

var sectionObserver=null;
function revealSections(){
 if(matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in window))return;
 if(sectionObserver)sectionObserver.disconnect();
 sectionObserver=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting){entry.target.classList.add("reveal-visible");sectionObserver.unobserve(entry.target)}})},{threshold:.04});
 $$(".rows .sec").forEach(function(el){el.classList.add("reveal-ready");if(!el.classList.contains("reveal-visible"))sectionObserver.observe(el)});
}

function closeNavMenus(){var m=$("#menus");m.innerHTML="";m.dataset.which="";["#user","#bell","#mobile-nav"].forEach(function(k){$(k).setAttribute("aria-expanded","false")})}
$("#mobile-nav").addEventListener("click",function(e){
 e.stopPropagation();var m=$("#menus");if(m.dataset.which==="navigation"&&m.innerHTML){closeNavMenus();return}
 closeNavMenus();m.dataset.which="navigation";this.setAttribute("aria-expanded","true");
 m.innerHTML='<div class="menu"><h4>NAVEGAR</h4><a class="mi" href="#inicio">Início</a>'+ORDER.map(function(k){return '<a class="mi" href="#categorias" data-feat="'+k+'"><span style="width:7px;height:7px;border-radius:50%;background:'+CATS[k].c+'"></span>'+CATS[k].label+'</a>'}).join("")+'<a class="mi" href="#fontes">Links encontrados</a><a class="mi" href="#lista">Favoritos</a></div>';
});
document.addEventListener("click",function(e){
 var m=$("#menus"),b=e.target.closest("#user,#bell");
 if(b){["#user","#bell","#mobile-nav"].forEach(function(k){$(k).setAttribute("aria-expanded",String($(k)===b&&!!m.innerHTML))});return}
 if(e.target.closest("#mobile-nav"))return;
 if(m.innerHTML&&(!e.target.closest("#menus")||e.target.closest("#menus a")))closeNavMenus();
});
function updateNav(){
 var nav=$("#nav"),y=scrollY,max=document.documentElement.scrollHeight-innerHeight;
 nav.classList.toggle("solid",y>40);
 var active="#inicio";["categorias","fontes","lista"].forEach(function(id){if($("#"+id).getBoundingClientRect().top<innerHeight*.35)active="#"+id});
 $$(".nlinks a").forEach(function(a){a.classList.toggle("active",a.getAttribute("href")===active&&(!a.dataset.feat||a.dataset.feat===featured))});
}

addEventListener("scroll",updateNav,{passive:true});runStreamIntro();paintSound();renderGate();
})();
