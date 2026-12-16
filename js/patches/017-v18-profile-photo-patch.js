/* Photos de profil (V18) — corrigées et complétées en V65.
   V65 : • plus de limite à 3 Mo (une photo de téléphone fait 3 à 12 Mo) : l'image est réduite sur l'appareil (160 px, ≈ 8 ko) ;
         • « Choisir une photo » (galerie / fichiers, téléphone ou ordinateur) SANS forcer l'appareil photo, et « Selfie » à part ;
         • glisser-déposer et Ctrl+V sur ordinateur ;
         • photo (et émoji) mémorisés sur l'appareil, aperçu identique dans « Créer » et « Rejoindre » ;
         • la photo n'est plus tronquée ni acceptée sans contrôle côté hôte (type, taille, nombre de joueurs) ;
         • photo visible aussi sur le classement final, et sur le podium d'un joueur seul ;
         • CORRECTIF IMPORTANT : l'hôte reconstruisait la fiche de chaque invité (V54) avec SA propre photo, donc tous les invités
           s'affichaient avec la photo de l'hôte et leur propre photo était perdue. La photo (et l'émoji) envoyés par l'invité sont
           maintenant lus avant la reconstruction, contrôlés, puis remis sur sa fiche.
   Le recadrage (zoom / déplacement / rotation) et le changement de photo depuis la salle sont dans js/patches/061-v65-profil.js. */
(function V18ProfilePhotos(){
"use strict";
const MAX_BYTES=40*1024*1024, OUT=160, MAX_CHARS=20000, MAX_PHOTO_PLAYERS=40, STORE="quizV65Profile";
/* JPEG (/9j/), PNG (iVBOR) ou WebP (UklGR) uniquement, en base64 pur */
const PHOTO_RX=/^data:image\/(?:jpeg;base64,\/9j\/|png;base64,iVBOR|webp;base64,UklGR)[A-Za-z0-9+\/]*={0,2}$/;
const AVATARS=["😎","🤓","😈","👽","🤠","🥳","🦊","🐸","🐼","🐯","🦁","🐵","👻","🤖","🥷","🧙"];
let pendingPhoto="", pendingAvatar="";

/* ---------- mémoire locale (uniquement sur cet appareil) ---------- */
function loadProfile(){try{const o=JSON.parse(localStorage.getItem(STORE)||"null");return o&&typeof o==="object"?o:{};}catch(e){return{};}}
function saveProfile(patch){try{localStorage.setItem(STORE,JSON.stringify(Object.assign(loadProfile(),patch)));}catch(e){}}
function forgetProfile(){try{localStorage.removeItem(STORE);}catch(e){}}

/* ---------- validation ---------- */
function validPhoto(s){return typeof s==="string"&&s.length>40&&s.length<=MAX_CHARS&&PHOTO_RX.test(s);}
function photoOf(p){return p&&validPhoto(p.photo)?p.photo:"";}
const escAttr=s=>String(s||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function avatarHTML(p,cls="v18-avatar-img"){const src=photoOf(p);return src?'<img class="'+cls+'" src="'+escAttr(src)+'" alt="Photo de profil de '+escAttr(p.name||"joueur")+'">':escapeHTML(p?.avatar||"🙂");}
function setPhotoError(id,text){const e=document.getElementById(id);if(e)e.textContent=text||"";}

/* ---------- lecture et réduction d'une image ---------- */
const IMG_EXT=/\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
function checkFile(file){
if(!file)return"Aucun fichier choisi.";
const t=String(file.type||"").toLowerCase();
if(t){if(!/^image\//.test(t)||/svg/.test(t))return"Ce fichier n'est pas une photo. Choisis une image JPG, PNG ou WebP.";}
else if(!IMG_EXT.test(file.name||""))return"Ce fichier n'est pas une photo. Choisis une image JPG, PNG ou WebP.";
if(file.size>MAX_BYTES)return"Image vraiment trop lourde (40 Mo maximum). Choisis-en une autre.";
if(file.size===0)return"Ce fichier est vide.";
return"";
}
function decodeFile(file,ok,fail){
const url=URL.createObjectURL(file),img=new Image();
img.onload=()=>{URL.revokeObjectURL(url);if(!img.naturalWidth||!img.naturalHeight){fail("Cette image est invalide ou endommagée.");return;}ok(img);};
img.onerror=()=>{URL.revokeObjectURL(url);fail(/hei[cf]/i.test((file.type||"")+(file.name||""))?"Les photos HEIC/HEIF ne sont pas lisibles ici. Choisis une photo JPG, PNG ou WebP (iPhone : Réglages > Appareil photo > Formats > Le plus compatible).":"Cette image est invalide ou endommagée.");};
img.src=url;
}
/* image de travail ≤ 1024 px (l'orientation EXIF est appliquée par le navigateur) */
function toWork(img){
const w=img.naturalWidth,h=img.naturalHeight,k=Math.min(1,1024/Math.max(w,h)),c=document.createElement("canvas");
c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(img,0,0,c.width,c.height);return c;
}
/* carré (sx,sy,côté) de la source → JPEG 160 px, qualité baissée si besoin pour rester ≤ MAX_CHARS */
function encodeSquare(src,sx,sy,side){
let size=OUT,q=.84,url="";
for(let i=0;i<10;i++){
const c=document.createElement("canvas");c.width=c.height=size;
const x=c.getContext("2d");x.fillStyle="#20213a";x.fillRect(0,0,size,size);x.imageSmoothingQuality="high";
x.drawImage(src,sx,sy,side,side,0,0,size,size);
url=c.toDataURL("image/jpeg",q);
if(url.length<=MAX_CHARS-1500)break;
if(q>.55)q-=.1;else size=Math.max(96,Math.round(size*.85));
}
return url;
}
function centerCrop(work){const side=Math.min(work.width,work.height);return encodeSquare(work,(work.width-side)/2,(work.height-side)/2,side);}
function resizePhoto(file,done,fail){
const bad=checkFile(file);if(bad){fail(bad);return;}
decodeFile(file,img=>{
let work;try{work=toWork(img);}catch(e){fail("Cette image est trop grande pour ce navigateur. Essaie une photo plus petite.");return;}
/* recadrage interactif si disponible (js/patches/061-v65-profil.js), sinon centré automatiquement */
if(window.V65Crop&&typeof window.V65Crop.open==="function"){window.V65Crop.open(work,data=>done(data),()=>{});return;}
try{done(centerCrop(work));}catch(e){fail("Impossible de traiter cette image.");}
},fail);
}

/* ---------- état de la photo en attente ---------- */
function showPreview(kind,data){
["host","join"].forEach(k=>{/* même aperçu dans « Créer » et « Rejoindre » : la photo est la même pour les deux */
const img=document.getElementById(k+"PhotoPreview"),fb=document.getElementById(k+"PhotoFallback");
if(img){img.src=data||"";img.style.display=data?"block":"none";}
if(fb)fb.style.display=data?"none":"grid";
});
}
function setPending(data,persist){
pendingPhoto=validPhoto(data)?data:"";
showPreview("host",pendingPhoto);
if(persist!==false)saveProfile({photo:pendingPhoto});
}
function handleFile(kind,file){
if(!file)return;
setPhotoError(kind+"PhotoError","");
resizePhoto(file,data=>{setPending(data);setPhotoError("hostPhotoError","");setPhotoError("joinPhotoError","");},err=>setPhotoError(kind+"PhotoError",err));
}
function photoBox(kind){
const p=kind==="host"?"host":"join";
return '<div class="v18-photo-box" id="'+p+'PhotoBox"><div class="v18-photo-row">'
+'<img id="'+p+'PhotoPreview" class="v18-photo-preview" alt="Aperçu de la photo de profil" src="" style="display:none">'
+'<div id="'+p+'PhotoFallback" class="v18-photo-preview" style="display:grid;place-items:center;font-size:31px" aria-hidden="true">📷</div>'
+'<div class="v18-photo-actions">'
+'<label class="btn btn-secondary" for="'+p+'PhotoInput">🖼️ <span class="v65-t-long">Choisir une photo</span><span class="v65-t-short">Galerie</span><input id="'+p+'PhotoInput" type="file" accept="image/*" hidden></label>'
+'<label class="btn btn-secondary v65-cam" for="'+p+'CamInput">📷 Selfie<input id="'+p+'CamInput" type="file" accept="image/*" capture="user" hidden></label>'
+'<button class="btn btn-secondary v65-remove" type="button" onclick="removeProfilePhotoV18(\''+p+'\')">Retirer</button>'
+'</div></div>'
+'<div class="v18-photo-help">Facultatif. Galerie ou fichiers de ton téléphone / ordinateur (tu peux aussi glisser une image ici ou la coller avec Ctrl+V). Réduite et gardée uniquement sur cet appareil.</div>'
+'<div id="'+p+'PhotoError" class="v18-photo-error" role="alert"></div></div>';
}
function installHomePickers(){
[["hostName","host"],["joinName","join"]].forEach(([id,kind])=>{
const input=document.getElementById(id);if(!input||document.getElementById(kind+"PhotoInput"))return;
input.insertAdjacentHTML("afterend",photoBox(kind));
[kind+"PhotoInput",kind+"CamInput"].forEach(fid=>{
const f=document.getElementById(fid);
f.addEventListener("change",()=>{const file=f.files&&f.files[0];f.value="";/* permet de rechoisir le même fichier */handleFile(kind,file);});
});
const box=document.getElementById(kind+"PhotoBox");
["dragenter","dragover"].forEach(ev=>box.addEventListener(ev,e=>{e.preventDefault();box.classList.add("v65-drop");}));
["dragleave","drop"].forEach(ev=>box.addEventListener(ev,e=>{e.preventDefault();box.classList.remove("v65-drop");}));
box.addEventListener("drop",e=>{const file=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];handleFile(kind,file);});
});
showPreview("host",pendingPhoto);
}
/* Ctrl+V d'une image sur l'accueil */
document.addEventListener("paste",e=>{
const home=document.getElementById("homeScreen");if(!home||!home.classList.contains("active"))return;
const t=e.target&&e.target.tagName;if(t==="INPUT"||t==="TEXTAREA"){const items0=e.clipboardData&&e.clipboardData.files;if(!items0||!items0.length)return;}
const file=e.clipboardData&&e.clipboardData.files&&e.clipboardData.files[0];
if(file&&/^image\//.test(file.type||"")){e.preventDefault();handleFile("host",file);}
});
window.removeProfilePhotoV18=function(kind){
pendingPhoto="";showPreview(kind,"");saveProfile({photo:""});
["host","join"].forEach(k=>{const f=document.getElementById(k+"PhotoInput");if(f)f.value="";setPhotoError(k+"PhotoError","");});
};

/* ---------- joueurs ---------- */
const createP=createPlayer;
createPlayer=function(id,name,host=false){
const p=createP(id,name,host);
/* seule MA fiche reçoit MA photo : l'hôte appelle aussi createPlayer pour reconstruire la fiche de chaque invité (V54) */
if(id===myId){p.photo=pendingPhoto||"";if(pendingAvatar)p.avatar=pendingAvatar;}
else p.photo="";
return p;
};
const cleanP=cleanPlayers;
cleanPlayers=function(){const out=cleanP();Object.keys(out).forEach(id=>{out[id].photo=photoOf(players[id]);});return out;};
function repaintPlayers(){
document.querySelectorAll("#playersList .player").forEach((el,i)=>{
const p=Object.values(players)[i],a=el.querySelector(".player-avatar");
if(p&&a)a.innerHTML=avatarHTML(p);
if(isHost&&p&&!p.host&&photoOf(p)&&!el.querySelector(".v18-photo-admin")){
const b=document.createElement("button");b.className="v18-photo-admin";b.textContent="Retirer la photo";
b.onclick=e=>{e.stopPropagation();removePlayerPhotoV18(p.id);};el.appendChild(b);
}
});
}
window.removePlayerPhotoV18=function(id){
if(!isHost||!players[id])return;
openConfirm("Retirer cette photo ?","La photo de profil sera remplacée par l’avatar du joueur.",()=>{players[id].photo="";broadcastPlayers();updatePlayers();},"🖼️");
};
const upp=updatePlayers;updatePlayers=function(){const r=upp();setTimeout(repaintPlayers,0);return r;};
const sw=showWaitingScreen;
showWaitingScreen=function(){
const r=sw();
setTimeout(()=>{
const c=document.getElementById("waitingPlayers");
if(c)c.innerHTML=Object.values(players).map(p=>'<span style="display:inline-flex;align-items:center;gap:6px">'+(photoOf(p)?'<img src="'+escAttr(p.photo)+'" alt="" style="width:25px;height:25px;border-radius:8px;object-fit:cover">':escapeHTML(p.avatar||"🙂"))+' '+escapeHTML(p.name)+'</span>').join("");
},0);
return r;
};
const podium=buildPodium;
buildPodium=function(sorted){
const r=podium(sorted);
setTimeout(()=>{
/* mêmes places que buildPodium : les cases vides sont sautées (podium d'un ou deux joueurs) */
const order=[sorted[1],sorted[0],sorted[2]].filter(Boolean);
document.querySelectorAll("#podium .podium-item").forEach((el,i)=>{const p=order[i],a=el.querySelector(".podium-avatar");if(p&&a)a.innerHTML=avatarHTML(p);});
},0);
return r;
};
const scoreboard=buildScoreboard;
buildScoreboard=function(sorted){
const r=scoreboard(sorted);
setTimeout(()=>{
document.querySelectorAll("#finalScores .score-row").forEach(row=>{
/* le joueur est retrouvé par son « émoji + prénom » (jamais par sa place), pour ne jamais mettre la photo sur la mauvaise ligne */
const n=row.querySelector(".score-name"),label=n&&n.firstChild?String(n.firstChild.textContent||"").replace(/\s+/g," ").trim():"";
const p=sorted.find(q=>q&&label===(String(q.avatar||"")+" "+String(q.name||"")).replace(/\s+/g," ").trim());
if(p&&n&&photoOf(p)&&!n.querySelector(".v65-score-img")){
const img=document.createElement("img");img.className="v65-score-img";img.alt="";img.src=p.photo;
n.insertBefore(img,n.firstChild);
}
});
},0);
return r;
};
const profile=openProfileV9;
openProfileV9=function(id){
const r=profile(id);
setTimeout(()=>{const p=players[id],a=document.querySelector("#profileModal .profile-avatar");if(p&&a)a.innerHTML=avatarHTML(p);},0);
return r;
};

/* ---------- réseau : toujours contrôlé côté hôte ---------- */
/* Écouteur posé AVANT celui du jeu : il lit la photo / l'émoji annoncés par l'invité avant que V54 ne reconstruise sa fiche. */
const baseSetup=setupConnection;
setupConnection=function(connection){
try{connection.on("data",d=>{if(isHost&&d&&typeof d==="object"&&d.type==="join"&&d.player&&typeof d.player==="object")d.__v65profile={photo:d.player.photo,avatar:d.player.avatar};});}catch(e){}
return baseSetup.apply(this,arguments);
};
const handle=handleData;
handleData=function(data){
if(isHost&&data&&data.type==="join"&&data.player&&typeof data.player==="object"){
const s=data.__v65profile||{};
data.player.photo=validPhoto(s.photo)&&Object.keys(players).length<=MAX_PHOTO_PLAYERS?s.photo:"";
if(AVATARS.indexOf(s.avatar)>=0)data.player.avatar=s.avatar;
delete data.__v65profile;
}
if(data?.type==="v18PhotoUpdate"){
/* playerId est déjà remplacé par l'identité de la connexion (V54) : un invité ne peut changer que SA photo */
if(isHost&&players[data.playerId]&&!players[data.playerId].host){
if(data.photo===""){players[data.playerId].photo="";broadcastPlayers();updatePlayers();}
else if(validPhoto(data.photo)&&Object.keys(players).length<=MAX_PHOTO_PLAYERS){players[data.playerId].photo=data.photo;broadcastPlayers();updatePlayers();}
}
return;
}
return handle(data);
};

/* ---------- règles ---------- */
function appendRules(){
const fr='<br><div class="v18-rule-alert"><b>📷 Photos de profil :</b> elles doivent être appropriées à tous les publics. Sont strictement interdites : nudité ou contenu sexuel, cadavres ou corps sans vie, sang, blessures ou scènes choquantes, personnes ou personnages connus pour des atrocités, criminels de masse ou propagande extrémiste, symboles haineux, harcèlement, humiliation, données personnelles visibles et images utilisées sans autorisation. L’hôte peut retirer une photo, expulser un joueur et conserver une trace de modération. Chaque joueur reste responsable de l’image envoyée.</div>';
const en='<br><div class="v18-rule-alert"><b>📷 Profile photos:</b> they must be suitable for all audiences. Strictly forbidden: nudity or sexual content, corpses or lifeless bodies, blood, injuries or disturbing scenes, people or characters known for atrocities, mass criminals or extremist propaganda, hateful symbols, harassment, humiliation, visible personal data, and images used without permission. The host may remove a photo, remove a player, and keep a moderation record. Each player is responsible for the uploaded image.</div>';
const es='<br><div class="v18-rule-alert"><b>📷 Fotos de perfil:</b> deben ser aptas para todos los públicos. Se prohíben estrictamente: desnudos o contenido sexual, cadáveres o cuerpos sin vida, sangre, heridas o escenas impactantes, personas o personajes conocidos por atrocidades, criminales de masas o propaganda extremista, símbolos de odio, acoso, humillación, datos personales visibles e imágenes usadas sin permiso. El anfitrión puede retirar una foto, expulsar a un jugador y conservar un registro de moderación. Cada jugador es responsable de la imagen subida.</div>';
if(!RULES_TEXT.fr.includes("Photos de profil")){RULES_TEXT.fr+=fr;RULES_TEXT.en+=en;RULES_TEXT.es+=es;}setRulesLang("fr");
}
const screen=showScreen;
showScreen=function(id){const r=screen(id);setTimeout(()=>{installHomePickers();repaintPlayers();},0);return r;};
const reset=resetConnection;
/* on quitte la salle : la photo mémorisée reste (c'est la même au prochain essai), seul le message d'erreur est effacé */
resetConnection=function(){["host","join"].forEach(k=>setPhotoError(k+"PhotoError",""));return reset();};

/* ---------- API pour le recadrage / la salle (061-v65-profil.js) ---------- */
window.V18Photo={
valid:validPhoto, photoOf:photoOf, encodeSquare:encodeSquare, centerCrop:centerCrop, resize:resizePhoto, toWork:toWork,
get:()=>pendingPhoto, set:setPending, getAvatar:()=>pendingAvatar,
setAvatar:a=>{pendingAvatar=String(a||"").slice(0,8);saveProfile({avatar:pendingAvatar});},
loadProfile:loadProfile, saveProfile:saveProfile, forget:forgetProfile, avatarHTML:avatarHTML,
avatars:AVATARS, limits:{MAX_BYTES,OUT,MAX_CHARS,MAX_PHOTO_PLAYERS}
};

/* ---------- démarrage : on reprend le profil mémorisé ---------- */
(function restore(){
const prof=loadProfile();
if(validPhoto(prof.photo))pendingPhoto=prof.photo;
if(typeof prof.avatar==="string"&&prof.avatar&&prof.avatar.length<=8)pendingAvatar=prof.avatar;
})();
appendRules();installHomePickers();document.title="Qui suis-je ? 🎮 — V18";
console.log("V18/V65 : photos de profil (galerie, selfie, glisser-déposer, mémorisées, contrôlées côté hôte).");
})();
