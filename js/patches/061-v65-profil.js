/* =============================================================================
   V65 — Profil (photo, émoji, prénom), recadrage, écran toujours allumé, messages d'erreur clairs
   S'appuie sur window.V18Photo (js/patches/017-v18-profile-photo-patch.js). Rien d'existant n'est retiré.
   • Recadrage de la photo : déplacer (doigt / souris), zoomer (curseur, molette, pincement), pivoter.
   • Carte « Mon profil » dans la salle d'attente (hôte) et l'écran d'attente (invités) : changer / retirer sa photo sans quitter la salle.
   • Prénom, photo et émoji mémorisés sur l'appareil (« Oublier mon profil » les efface).
   • Écran de téléphone maintenu allumé pendant la salle et la partie (sinon la connexion saute à la mise en veille).
   • Code de salle introuvable, collision de code (« unavailable-id ») et panne réseau : messages clairs / nouvel essai automatique.
   ============================================================================= */
(function V65Profil(){
"use strict";
const P=window.V18Photo;
if(!P){console.warn("V65 : V18Photo absent, patch ignoré.");return;}
const $=id=>document.getElementById(id);
const EMOJIS=P.avatars;

/* ------------------------------------------------------------------ recadrage ---------------------------------- */
const VIEW=280;
const crop={open:null};
(function buildCropper(){
let modal=null,cv,ctx,zoom,rot=null,z=1,cx=0,cy=0,onDone=null,onCancel=null;
const pointers=new Map();let lastDist=0;
function ensure(){
if(modal)return;
modal=document.createElement("div");modal.className="modal";modal.id="v65CropModal";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","Recadrer la photo de profil");
modal.innerHTML='<div class="modal-box v65-crop-box"><h2>✂️ Ajuste ta photo</h2>'
+'<p class="subtitle">Déplace l’image, zoome avec le curseur (ou pince avec deux doigts).</p>'
+'<div class="v65-crop-stage"><canvas id="v65CropCanvas" width="'+VIEW+'" height="'+VIEW+'" aria-label="Aperçu du recadrage"></canvas></div>'
+'<label class="v65-zoom">🔍 <input type="range" id="v65Zoom" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></label>'
+'<div class="v65-crop-actions"><button class="btn btn-secondary" type="button" id="v65Rot">⟳ Pivoter</button><button class="btn btn-secondary" type="button" id="v65Cancel">Annuler</button><button class="btn btn-primary" type="button" id="v65Ok">✅ Valider</button></div></div>';
document.body.appendChild(modal);
cv=$("v65CropCanvas");ctx=cv.getContext("2d");zoom=$("v65Zoom");
zoom.addEventListener("input",()=>{setZoom(parseFloat(zoom.value));});
$("v65Rot").addEventListener("click",rotate);
$("v65Cancel").addEventListener("click",()=>close(true));
$("v65Ok").addEventListener("click",validate);
modal.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();close(true);}if(e.key==="Enter"&&e.target&&e.target.tagName!=="BUTTON"){e.preventDefault();validate();}});
cv.addEventListener("pointerdown",e=>{try{cv.setPointerCapture(e.pointerId);}catch(_){}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});lastDist=pinchDist();});
cv.addEventListener("pointermove",e=>{
const old=pointers.get(e.pointerId);if(!old)return;
const nx=e.clientX,ny=e.clientY;
if(pointers.size>=2){pointers.set(e.pointerId,{x:nx,y:ny});const d=pinchDist();if(lastDist>0&&d>0)setZoom(z*d/lastDist);lastDist=d;return;}
const r=cv.getBoundingClientRect(),k=side()/r.width;
cx-=(nx-old.x)*k;cy-=(ny-old.y)*k;pointers.set(e.pointerId,{x:nx,y:ny});clamp();draw();
});
["pointerup","pointercancel","pointerleave"].forEach(t=>cv.addEventListener(t,e=>{pointers.delete(e.pointerId);lastDist=pinchDist();}));
cv.addEventListener("wheel",e=>{e.preventDefault();setZoom(z*Math.exp(-e.deltaY*.0015));},{passive:false});
}
function pinchDist(){if(pointers.size<2)return 0;const a=[...pointers.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}
function side(){return Math.min(rot.width,rot.height)/z;}
function clamp(){const s=side();cx=Math.min(Math.max(cx,s/2),Math.max(s/2,rot.width-s/2));cy=Math.min(Math.max(cy,s/2),Math.max(s/2,rot.height-s/2));}
function setZoom(v){z=Math.min(4,Math.max(1,v||1));zoom.value=String(z);clamp();draw();}
function draw(){
const s=side();ctx.fillStyle="#20213a";ctx.fillRect(0,0,VIEW,VIEW);ctx.imageSmoothingQuality="high";
ctx.drawImage(rot,cx-s/2,cy-s/2,s,s,0,0,VIEW,VIEW);
}
function rotate(){
const o=rot,c=document.createElement("canvas");c.width=o.height;c.height=o.width;
const x=c.getContext("2d");x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(o,0,0);
const ncx=o.height-cy,ncy=cx;rot=c;cx=ncx;cy=ncy;clamp();draw();
}
function close(cancelled){
if(modal)modal.classList.remove("show");
pointers.clear();
const cb=cancelled?onCancel:null;onDone=null;onCancel=null;rot=null;
if(cb)try{cb();}catch(e){}
}
function validate(){
if(!rot)return;
const s=side(),done=onDone;let data="";
try{data=P.encodeSquare(rot,cx-s/2,cy-s/2,s);}catch(e){data="";}
onDone=null;onCancel=null;
if(modal)modal.classList.remove("show");
pointers.clear();rot=null;
if(done&&data)done(data);
}
crop.open=function(work,done,cancel){
ensure();rot=work;onDone=done;onCancel=cancel||null;
z=1;cx=rot.width/2;cy=rot.height/2;zoom.value="1";clamp();draw();
modal.classList.add("show");setTimeout(()=>{try{$("v65Ok").focus();}catch(e){}},30);
};
})();
window.V65Crop=crop;

/* ------------------------------------------------------------------ carte « Mon profil » dans la salle ---------- */
function myPlayer(){try{return players&&players[myId]?players[myId]:null;}catch(e){return null;}}
function applyMine(data){
/* data = "" pour retirer */
P.set(data);
const me=myPlayer();
if(me)me.photo=data||"";
if(typeof isHost!=="undefined"&&isHost){try{broadcastPlayers();}catch(e){}}
else{try{broadcast({type:"v18PhotoUpdate",playerId:myId,photo:data||""});}catch(e){}try{updatePlayers();if(activeId()==="waitingScreen")showWaitingScreen();}catch(e){}}
refreshMeCards();
}
function meAvatarHTML(){
const me=myPlayer(),src=P.valid(P.get())?P.get():(me&&P.photoOf(me));
if(src)return '<img class="v65-me-img" alt="Ma photo de profil" src="'+src+'">';
const em=(me&&me.avatar)||P.getAvatar()||"🙂";
return '<span class="v65-me-emoji" aria-hidden="true">'+String(em).replace(/[<>&"]/g,"")+'</span>';
}
function meCardHTML(key){
return '<div class="v65-me" id="v65Me'+key+'"><div class="v65-me-av" data-av></div>'
+'<div class="v65-me-info"><b>Mon profil</b><small>Ta photo est visible par les joueurs de la salle.</small><span class="v18-photo-error" data-err role="alert"></span></div>'
+'<div class="v65-me-btns"><label class="btn btn-secondary" for="v65MeFile'+key+'">🖼️ <span class="v65-t-long">Changer ma photo</span><span class="v65-t-short">Galerie</span><input id="v65MeFile'+key+'" type="file" accept="image/*" hidden></label>'
+'<label class="btn btn-secondary v65-cam" for="v65MeCam'+key+'">📷 Selfie<input id="v65MeCam'+key+'" type="file" accept="image/*" capture="user" hidden></label>'
+'<button class="btn btn-secondary" type="button" data-remove>Retirer</button></div></div>';
}
function installMeCards(){
[["Lobby","lobbyScreen","h3"],["Wait","waitingScreen","#waitingPlayers"]].forEach(([key,screenId,anchorSel])=>{
const scr=$(screenId);if(!scr||$("v65Me"+key))return;
const anchor=scr.querySelector(anchorSel);if(!anchor)return;
anchor.insertAdjacentHTML("beforebegin",meCardHTML(key));
const card=$("v65Me"+key);
const err=t=>{const e=card.querySelector("[data-err]");if(e)e.textContent=t||"";};
["v65MeFile"+key,"v65MeCam"+key].forEach(id=>{
const f=$(id);f.addEventListener("change",()=>{const file=f.files&&f.files[0];f.value="";err("");P.resize(file,applyMine,err);});
});
card.querySelector("[data-remove]").addEventListener("click",()=>{err("");applyMine("");});
});
refreshMeCards();
}
function refreshMeCards(){
["Lobby","Wait"].forEach(key=>{
const card=$("v65Me"+key);if(!card)return;
const av=card.querySelector("[data-av]");if(av)av.innerHTML=meAvatarHTML();
const rm=card.querySelector("[data-remove]");if(rm)rm.style.display=(P.valid(P.get())||(myPlayer()&&P.photoOf(myPlayer())))?"":"none";
});
}

/* ------------------------------------------------------------------ accueil : émoji, prénom, « oublier » ------ */
function enhanceHome(){
const prof=P.loadProfile();
[["hostName","host"],["joinName","join"]].forEach(([id,kind])=>{
const input=$(id),box=$(kind+"PhotoBox");
if(input&&!input.value&&typeof prof.name==="string"&&prof.name)input.value=prof.name.slice(0,12);
if(box&&!$(kind+"Emoji")){
const row=document.createElement("label");row.className="v65-emoji-row";row.setAttribute("for",kind+"Emoji");
row.innerHTML='<span>Mon émoji (sans photo)</span><select class="input v65-emoji" id="'+kind+'Emoji" aria-label="Mon émoji"><option value="">🎲 Au hasard</option>'+EMOJIS.map(e=>'<option value="'+e+'">'+e+'</option>').join("")+'</select>';
const help=box.querySelector(".v18-photo-help");box.insertBefore(row,help);
const sel=row.querySelector("select");sel.value=P.getAvatar();
sel.addEventListener("change",()=>{P.setAvatar(sel.value);["host","join"].forEach(k=>{const s=$(k+"Emoji");if(s)s.value=sel.value;});});
}
});
const home=$("homeScreen");
if(home&&!$("v65Forget")){
const card=home.querySelector(".card");
if(card){const b=document.createElement("button");b.type="button";b.id="v65Forget";b.className="v65-forget";b.textContent="🗑️ Oublier mon profil sur cet appareil";card.appendChild(b);
b.addEventListener("click",()=>{
const go=()=>{P.set("");P.setAvatar("");P.forget();["hostName","joinName"].forEach(i=>{const e=$(i);if(e)e.value="";});["host","join"].forEach(k=>{const s=$(k+"Emoji");if(s)s.value="";});updateForget();refreshMeCards();};
if(typeof openConfirm==="function")openConfirm("Oublier ton profil ?","Ton prénom, ta photo et ton émoji enregistrés sur cet appareil seront effacés.",go,"🗑️");else go();
});}
}
updateForget();
}
function updateForget(){const b=$("v65Forget");if(!b)return;const p=P.loadProfile();b.style.display=(p.name||p.photo||p.avatar)?"":"none";}
/* le prénom n'est mémorisé que s'il a été accepté (validatePlayerName), sous sa forme validée */
function remember(inputId){
try{const e=$(inputId),c=e&&validatePlayerName(e.value);if(c&&c.ok)P.saveProfile({name:c.name});}catch(e){}
setTimeout(updateForget,0);
}
const baseCreate=createRoom;
let hostTries=0;
createRoom=function(){
const before=peer;
const r=baseCreate.apply(this,arguments);
remember("hostName");
/* collision de code (deux salles au même code, très rare) : on retente tout seul avec un autre code */
try{
const mine=peer;
if(mine&&mine!==before&&typeof mine.on==="function"&&isHost){
mine.on("error",e=>{
if(!e||peer!==mine)return;
if(e.type==="unavailable-id"&&hostTries<4){hostTries++;try{mine.destroy();}catch(_){}setTimeout(()=>{try{createRoom();}catch(_){}} ,60);}
else if(/^(network|server-error|socket-error|socket-closed)$/.test(e.type||""))showMessage("homeMessage","Connexion au service de jeu impossible. Vérifie ta connexion Internet puis réessaie.");
});
mine.on("open",()=>{hostTries=0;});
}
}catch(e){}
return r;
};
const baseJoin=joinRoom;
joinRoom=function(){
const before=peer;
const r=baseJoin.apply(this,arguments);
remember("joinName");
try{
const mine=peer;
if(mine&&mine!==before&&typeof mine.on==="function"&&!isHost){
mine.on("error",e=>{
if(!e||peer!==mine)return;
if(e.type==="peer-unavailable")showMessage("homeMessage","Aucune partie trouvée avec le code "+roomCode+". Vérifie les 6 chiffres, ou demande le code à l'hôte (la salle est peut-être fermée).");
else if(/^(network|server-error|socket-error|socket-closed)$/.test(e.type||""))showMessage("homeMessage","Connexion au service de jeu impossible. Vérifie ta connexion Internet puis réessaie.");
});
}
}catch(e){}
return r;
};

/* ------------------------------------------------------------------ écran allumé ------------------------------ */
let lock=null;
const KEEP_AWAKE=["lobbyScreen","waitingScreen","gameScreen"];
function activeId(){const a=document.querySelector(".screen.active");return a?a.id:"";}
async function acquire(){
try{
if(!navigator.wakeLock||document.visibilityState!=="visible"||lock)return;
lock=await navigator.wakeLock.request("screen");
lock.addEventListener("release",()=>{lock=null;});
}catch(e){lock=null;}
}
function release(){try{if(lock)lock.release();}catch(e){}lock=null;}
function syncLock(){if(KEEP_AWAKE.indexOf(activeId())>=0)acquire();else release();}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")syncLock();});

/* ------------------------------------------------------------------ branchements ------------------------------ */
const baseScreen=showScreen;
showScreen=function(id){
const r=baseScreen(id);
setTimeout(()=>{enhanceHome();installMeCards();refreshMeCards();syncLock();labelFlags();},10);
return r;
};
const baseUpdate=updatePlayers;
updatePlayers=function(){const r=baseUpdate();setTimeout(refreshMeCards,10);return r;};
function labelFlags(){
const names={fr:"Français",en:"English",es:"Español"};
document.querySelectorAll("#rulesLangs [data-lang]").forEach(b=>{if(!b.getAttribute("aria-label"))b.setAttribute("aria-label",names[b.getAttribute("data-lang")]||b.getAttribute("data-lang"));});
}
enhanceHome();installMeCards();labelFlags();
window.V65={enhanceHome:enhanceHome,installMeCards:installMeCards,applyMine:applyMine,syncLock:syncLock,emojis:EMOJIS};
console.log("V65 : recadrage de la photo, profil mémorisé, écran allumé, messages d'erreur clairs.");
})();
