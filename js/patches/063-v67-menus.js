/* =============================================================================
   V67 — Nouveaux menus dans la colonne de boutons de droite
   • 📱 QR code : en salle, le QR pour rejoindre (aussi dans « 🏠 Ma salle ») ; sur l'accueil, le QR du jeu pour le faire découvrir.
     Copier le lien, partager, afficher en plein écran pour le projeter.
   • 🧰 Menu « Plus » : 📅 Défi du jour · 🏅 Mon carnet · 🌙 Classement de la soirée · 📚 Thèmes (recherche + entraînement solo) ·
     🖥️ Plein écran · 🆕 Nouveautés.
   La partie « logique » est pure et testable avec Node (tests/v67.test.js) ; l'interface est branchée à la fin du fichier.
   ============================================================================= */
var QV67 = (function () {
  "use strict";
  var NEW_THEMES = ["🦈 Wireshark et analyse réseau", "📊 Excel et tableurs", "📽️ PowerPoint et présentations", "🎨 Canva et design graphique", "▶️ YouTube et vidéo en ligne", "📝 Word et traitement de texte",
    "💾 Logiciels et applications célèbres", "🎬 Photo, vidéo et audio numériques", "🛠️ Outils et réflexes de cybersécurité", "🪟 Windows, macOS et Linux", "☁️ Gmail, Google et Microsoft 365"];
  var RANK = { facile: 0, moyen: 1, difficile: 2, impossible: 3 };
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  function norm(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}\s]/gu, " ").toLowerCase().replace(/\s+/g, " ").trim(); }
  function labelOf(name) { return String(name).replace(/^[^\p{L}\p{N}]+/u, "").trim(); }

  /* liste des thèmes : nom, libellé sans émoji, nombre total de questions, nombre jouables en entraînement, nouveauté */
  function themes(all, eligible) {
    var by = Object.create(null), keys = [];
    (all || []).forEach(function (q) {
      if (!q || typeof q.category !== "string" || !q.category) return;
      var t = by[q.category]; if (!t) { t = by[q.category] = { name: q.category, total: 0, playable: 0 }; keys.push(q.category); }
      t.total++; if (eligible(q)) t.playable++;
    });
    return keys.map(function (k) { var t = by[k]; t.label = labelOf(t.name); t.isNew = NEW_THEMES.indexOf(t.name) >= 0; return t; })
      .sort(function (a, b) { return cmp(norm(a.label), norm(b.label)) || cmp(a.name, b.name); });
  }
  /* recherche : tous les mots saisis doivent apparaître dans le nom (accents et majuscules ignorés) */
  function search(list, query) {
    var w = norm(query).split(" ").filter(Boolean); if (!w.length) return list.slice();
    return list.filter(function (t) { var n = norm(t.name); return w.every(function (x) { return n.indexOf(x) >= 0; }); });
  }
  /* entraînement : n questions du thème, tirées au hasard (rnd), réponses mélangées, de la plus facile à la plus difficile */
  function practiceSet(all, cat, eligible, rnd, n) {
    var pool = (all || []).filter(function (q) { return q && q.category === cat && eligible(q); }), i, j, t;
    if (pool.length < 3) return [];
    pool = pool.slice().sort(function (a, b) { return cmp(a.question, b.question); });
    for (i = pool.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    return pool.slice(0, Math.max(3, n || 10)).map(function (q, idx) { return { q: q, idx: idx }; })
      .sort(function (a, b) { return (RANK[a.q.difficulty] || 0) - (RANK[b.q.difficulty] || 0) || a.idx - b.idx; })
      .map(function (o) {
        var q = o.q, order = [0, 1, 2, 3], k;
        for (k = 3; k > 0; k--) { var m = Math.floor(rnd() * (k + 1)), x = order[k]; order[k] = order[m]; order[m] = x; }
        return { question: q.question, category: q.category, difficulty: q.difficulty, answers: order.map(function (z) { return q.answers[z]; }), correct: order.indexOf(q.correct), correction: typeof q.correction === "string" ? q.correction : "" };
      });
  }
  /* classement de la soirée (même salle seulement) à partir de l'objet mémorisé par la V66 */
  function nightRows(night, room, ranking) {
    if (!night || typeof night !== "object" || String(night.room) !== String(room || "") || !(night.games >= 1)) return null;
    return { games: night.games, rows: ranking(night) };
  }
  function shareLink(loc) { var o = loc || {}; if (!/^https?:$/.test(o.protocol || "")) return ""; return String(o.origin || "") + String(o.pathname || ""); }
  var NEWS = [
    { v: "V71", t: "Entraînement sur mesure", l: ["🔢 Entraîne-toi sur 5, 10, 15… 50 questions ou sur toutes celles du thème", "🎓 Certification calculée en % : valable pour toutes les longueurs et tous les thèmes", "🏁 Fin de partie : ta certification de la partie + 📥 mini certificat à télécharger", "🎖️ Les thèmes joués 5 fois ou plus dans une partie comptent aussi pour tes niveaux"] },
    { v: "V70", t: "Certifications", l: ["🎓 5 niveaux par thème : 2/10 Initié, 4/10 Apprenti, 6/10 Confirmé, 8/10 Expert, 10/10 Grand Maître", "🎖️ Grade global de Débutant à Légende vivante, selon tes certifications", "📜 Certificat (ou diplôme dès 8/10) à télécharger ou partager", "🏋️ Mode entraînement : niveau de chaque thème visible dans le catalogue"] },
    { v: "V69", t: "Nouveaux modes", l: ["⚡ Sprint Vrai/Faux de 60 secondes avec combos et record", "⚔️ Défier un ami par lien ou QR : mêmes 10 questions, score à battre", "🧠 Révision espacée : tes erreurs reviennent après 1, 3, 7 puis 21 jours", "🃏 Fiches de révision, 🥇 médailles par thème et 🎓 diplôme à partager"] },
    { v: "V68", t: "Menus lisibles", l: ["🧰 Menu en gros boutons nommés : QR, réglages, chat, stats, thème au hasard, copier le code…", "📱 QR code visible directement dans la salle d’attente", "🏷️ Étiquettes sur les boutons de la colonne de droite", "🖥️ Colonne de droite adaptée aux écrans courts"] },
    { v: "V67", t: "Menus de droite", l: ["📱 QR code pour rejoindre la salle (menu 📱 et dans « Ma salle »)", "🧰 Menu « Plus » : défi du jour, carnet, soirée, thèmes, plein écran", "📚 Catalogue des thèmes avec recherche et entraînement solo", "🆕 11 thèmes de questions sur les logiciels : Wireshark, Excel, PowerPoint, Canva, YouTube, Word, Photoshop & co, cybersécurité, Windows/Mac/Linux, Google & Microsoft 365"] },
    { v: "V66", t: "Défi du jour et carnet", l: ["📅 10 questions identiques pour tous chaque jour, série de jours", "🏅 XP, niveaux et 15 badges", "🌙 Classement de la soirée sur plusieurs parties", "📸 Carte de score à partager"] },
    { v: "V65", t: "Profil", l: ["🖼️ Photo depuis la galerie, un selfie ou un fichier, avec recadrage", "📱 QR code d'invitation", "💡 Écran maintenu allumé pendant la partie"] }
  ];
  var api = { NEW_THEMES: NEW_THEMES, norm: norm, labelOf: labelOf, themes: themes, search: search, practiceSet: practiceSet, nightRows: nightRows, shareLink: shareLink, NEWS: NEWS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined") return api;
  window.QV67 = api;

  /* ================================================================== interface ================================= */
  var $ = function (id) { return document.getElementById(id); };
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, cls, fn, label) { var b = mk("button", cls || "", text); b.type = "button"; if (fn) b.addEventListener("click", fn); if (label) { b.setAttribute("aria-label", label); b.title = label; } return b; }
  function activeScreen() { var a = document.querySelector(".screen.active"); return a ? a.id : ""; }
  function inRoom() { try { return !!roomCode && activeScreen() !== "homeScreen"; } catch (e) { return false; } }
  function toast(t) { try { if (window.V66 && window.V66.toast) window.V66.toast(t); else showBanner(t); } catch (e) {} }
  function eligible(q) { return window.QV66 ? window.QV66.eligible(q) : false; }
  function allQuestions() { try { return typeof QUESTIONS !== "undefined" ? QUESTIONS : []; } catch (e) { return []; } }
  function copy(text, ok) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(ok); }, function () { try { window.prompt("Copie ceci :", text); } catch (e) {} });
    else { try { window.prompt("Copie ceci :", text); } catch (e) {} }
  }
  function share(title, text, url) { if (navigator.share) { navigator.share({ title: title, text: text, url: url }).catch(function () {}); return true; } return false; }

  var S = { mode: "", query: "" };
  /* ---- liens ---- */
  function joinUrl() { var c = ""; try { c = roomCode; } catch (e) {} return window.QInvite && c ? window.QInvite.buildUrl(location.href, c) : ""; }
  function siteUrl() { return shareLink(location); }
  function qrTarget() {
    if (inRoom()) { var u = joinUrl(); return { url: u, room: true, code: String(roomCode), title: "📱 Rejoindre la salle", hint: "Les autres joueurs scannent ce code avec l’appareil photo de leur téléphone : la salle s’ouvre, il ne reste qu’à entrer un prénom." }; }
    var s = siteUrl(); return { url: s, room: false, code: "", title: "📱 Faire découvrir le jeu", hint: "Scanne ce code avec l’appareil photo d’un téléphone pour ouvrir le jeu." };
  }
  function qrSvg(url, label) { try { return url && window.QQr ? window.QQr.toSVG(url, { label: label || "QR code" }) : ""; } catch (e) { return ""; } }

  /* ---- panneau (même apparence que les menus 🏠 et ⚙️) ---- */
  function panel() {
    var p = $("v67Panel"); if (p) return p;
    p = mk("div", "v55-panel v67-panel"); p.id = "v67Panel"; p.setAttribute("role", "dialog");
    var head = mk("div", "v55-head"), t = mk("span", "", ""); t.id = "v67Title";
    head.appendChild(t); head.appendChild(btn("✕", "v55-x", function () { close(); }, "Fermer"));
    var body = mk("div", "v55-body"); body.id = "v67Body";
    p.appendChild(head); p.appendChild(body); document.body.appendChild(p); return p;
  }
  function closeOthers() { try { if (window.V55UI) window.V55UI.close(); } catch (e) {} }
  function open(mode) {
    var p = panel();
    if (S.mode === mode && p.classList.contains("open") && mode !== "more") { close(); return; }
    if (!(p.classList.contains("open"))) closeOthers();
    S.mode = mode; p.classList.add("open"); paint(); mark();
  }
  function close() { var p = $("v67Panel"); if (p) p.classList.remove("open"); S.mode = ""; mark(); }
  function mark() {
    var open = $("v67Panel") && $("v67Panel").classList.contains("open");
    var q = $("dockQr"), m = $("dockMore");
    if (q) q.classList.toggle("on", !!open && S.mode === "qr");
    if (m) m.classList.toggle("on", !!open && S.mode !== "qr" && !!S.mode);
  }
  function back() { return btn("← Menu", "v55-b v67-back", function () { open("more"); }); }
  function paint() {
    var body = $("v67Body"); if (!body) return; body.textContent = "";
    ({ more: paintMore, qr: paintQr, night: paintNight, themes: paintThemes, news: paintNews }[S.mode] || paintMore)(body);
  }

  /* ---- 🧰 menu « Plus » : grosses tuiles nommées (reprend tous les boutons de la colonne de droite) ---- */
  function tile(icon, label, fn) {
    var b = mk("button", "v67-tile"); b.type = "button"; b.appendChild(mk("span", "v67-ic", icon)); b.appendChild(mk("b", "", label)); b.addEventListener("click", fn); return b;
  }
  function shown(id) { var b = $(id); if (!b) return false; try { return getComputedStyle(b).display !== "none"; } catch (e) { return false; } }
  /* une tuile qui déclenche un bouton existant de la colonne de droite (rien n'est dupliqué : le même code s'exécute) */
  function viaDock(icon, label, id) { return shown(id) ? tile(icon, label, function () { var d = $(id); close(); setTimeout(function () { if (d) d.click(); }, 40); }) : null; }
  function section(body, title, tiles) {
    var t = tiles.filter(Boolean); if (!t.length) return;
    body.appendChild(mk("div", "v67-h", title)); var g = mk("div", "v67-grid"); t.forEach(function (x) { g.appendChild(x); }); body.appendChild(g);
  }
  function stepText(dir) { try { if (window.V55UI && window.V55State && typeof V55 !== "undefined") { window.V55UI.setPref("scale", V55.stepScale(window.V55State.prefs.scale, dir)); toast(dir > 0 ? "🔠 Texte plus grand" : "🔡 Texte plus petit"); } } catch (e) {} }
  function randomTheme() {
    var ok = themeList().filter(function (t) { return t.playable >= 10; }); if (!ok.length) return;
    var t = ok[Math.floor(Math.random() * ok.length)]; toast("🎲 " + t.label); train(t);
  }
  function paintMore(body) {
    $("v67Title").textContent = "🧰 Menu";
    var room = inRoom(), V = window.V69;
    if (V) {
      var due = V.counts().due;
      section(body, "🔥 Nouveaux modes", [
        tile("⚡", "Sprint Vrai / Faux", function () { close(); V.openSprint(); }),
        tile("⚔️", "Défier un ami", function () { close(); V.openDefi(null); }),
        tile("🧠", due ? "Réviser (" + due + ")" : "Révision espacée", function () { close(); V.openReview(); }),
        tile("🃏", "Fiches de révision", function () { close(); V.randomCards(); }),
        tile("🏋️", "Mode entraînement", function () { S.query = ""; open("themes"); }),
        tile("🎓", "Certifications", function () { close(); V.openCerts(); }),
        tile("🗺️", "Mes médailles", function () { close(); V.openMedals(); })
      ]);
    }
    section(body, "🎮 Jouer", [
      tile("📅", "Défi du jour", function () { close(); if (window.V66) window.V66.dailyIntro(); }),
      tile("📚", "Thèmes et entraînement", function () { S.query = ""; open("themes"); }),
      tile("🎲", "Thème au hasard", function () { close(); randomTheme(); }),
      tile("🏅", "Mon carnet", function () { close(); if (window.V66) window.V66.openCarnet(); }),
      room ? tile("🌙", "Classement de la soirée", function () { open("night"); }) : null,
      viaDock("🏆", "Meilleures parties", "dockHof")
    ]);
    section(body, "📱 Salle et amis", [
      tile("📱", room ? "QR code de la salle" : "QR code du jeu", function () { open("qr"); }),
      room ? tile("📋", "Copier le code", function () { close(); copy(String(roomCode), "✅ Code copié : " + roomCode); }) : null,
      room ? tile("🔗", "Copier le lien", function () { close(); copy(joinUrl(), "✅ Lien copié"); }) : null,
      viaDock("🏠", "Ma salle", "dockRoom"),
      viaDock("💬", "Chat", "dockChat"),
      viaDock("🎙️", "Chat vocal", "dockVoice"),
      viaDock("👥", "Équipes", "dockTeam"),
      viaDock("📢", "Classement à tous", "dockRank"),
      viaDock("🗳️", "Sondage éclair", "dockPoll")
    ]);
    section(body, "⚙️ Réglages et outils", [
      viaDock("⚙️", "Réglages et aide", "dockSet"),
      viaDock("📊", "Statistiques", "dockStats"),
      viaDock("🗣️", "Voix off", "dockRead"),
      tile("🔠", "Texte plus grand", function () { stepText(1); }),
      tile("🔡", "Texte plus petit", function () { stepText(-1); }),
      tile($("dock") && $("dock").classList.contains("v67-lab") ? "🙈" : "🏷️", $("dock") && $("dock").classList.contains("v67-lab") ? "Masquer les étiquettes" : "Nommer les boutons", function () { close(); setLegend(!($("dock") && $("dock").classList.contains("v67-lab"))); }),
      tile("🖥️", document.fullscreenElement ? "Quitter le plein écran" : "Plein écran", function () { toggleFullscreen(); close(); }),
      tile("🔄", "Recharger le jeu", function () { close(); reloadGame(); }),
      tile("🆕", "Nouveautés", function () { open("news"); })
    ]);
  }
  function reloadGame() { try { if (inRoom() && !window.confirm("Recharger la page ? Si une partie est en cours, tu la quittes.")) return; location.reload(); } catch (e) {} }

  /* ---- 🏷️ étiquettes sur les boutons de droite ---- */
  var LABELS = { dockRead: "Voix off", dockStats: "Statistiques", dockMore: "Menu", dockQr: "QR code", dockSet: "Réglages et aide", dockRoom: "Ma salle", dockRank: "Classement", dockTeam: "Équipes", dockChat: "Chat", dockVoice: "Chat vocal", dockHof: "Meilleures parties", dockPoll: "Sondage" };
  var legendTimer = 0;
  function paintLegend() {
    var d = $("dock"); if (!d) return; var on = d.classList.contains("v67-lab");
    [].forEach.call(d.querySelectorAll("button"), function (b) {
      var l = b.querySelector(".v67-lb");
      if (!on) { if (l) l.remove(); return; }
      if (!l) { l = mk("span", "v67-lb"); l.setAttribute("aria-hidden", "true"); b.appendChild(l); }
      var t = LABELS[b.id] || (b.title || "").split(/[:,]/)[0]; if (l.textContent !== t) l.textContent = t;
    });
  }
  function setLegend(on, auto) {
    var d = $("dock"); if (!d) return; d.classList.toggle("v67-lab", !!on); paintLegend(); clearTimeout(legendTimer);
    if (on && auto) legendTimer = setTimeout(function () { setLegend(false); }, 9000);
  }
  function toggleFullscreen() {
    try {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      var el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(function () { toast("Le plein écran n’est pas disponible ici."); }); else toast("Le plein écran n’est pas disponible ici.");
    } catch (e) {}
  }

  /* ---- 📱 QR ---- */
  function qrBlock(url, size) {
    var box = mk("div", "v67-qr"); if (size) box.style.width = size; var svg = qrSvg(url, "QR code"); box.innerHTML = svg; return svg ? box : null;
  }
  function paintQr(body) {
    var T = qrTarget(); $("v67Title").textContent = T.title; S.sig = inRoom() ? "r" + roomCode : "h";
    if (!T.url) { body.appendChild(mk("p", "v67-p", T.room ? "Le lien de la salle n’est pas disponible pour l’instant." : "Le lien du jeu n’est disponible que sur le site en ligne.")); body.appendChild(back()); return; }
    var q = qrBlock(T.url);
    if (q) body.appendChild(q); else body.appendChild(mk("p", "v67-p", "Le lien est trop long pour un QR code : utilise « Copier le lien »."));
    if (T.room) { body.appendChild(mk("div", "v67-code", "Code : " + T.code)); }
    body.appendChild(mk("p", "v67-p v67-hint", T.hint));
    var acts = mk("div", "v55-acts");
    acts.appendChild(btn("📋 Copier le lien", "v55-b", function () { copy(T.url, "✅ Lien copié"); }));
    if (navigator.share) acts.appendChild(btn("📤 Partager", "v55-b", function () { share("Qui suis-je ?", T.room ? "Rejoins ma salle sur Qui suis-je ? — code " + T.code : "Viens jouer à Qui suis-je ?", T.url); }));
    if (q) acts.appendChild(btn("🖥️ Grand écran", "v55-b", function () { showFull(T); }));
    body.appendChild(acts); body.appendChild(back());
  }
  function showFull(T) {
    var o = $("v67QrFull"); if (o) o.remove();
    o = mk("div", ""); o.id = "v67QrFull"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", T.title);
    o.appendChild(mk("h2", "", T.room ? "Scanne pour rejoindre" : "Scanne pour jouer"));
    var q = qrBlock(T.url); if (q) o.appendChild(q);
    if (T.room) o.appendChild(mk("div", "v67-code v67-big", "Code : " + T.code));
    var x = btn("✕ Fermer", "v55-b", function () { o.remove(); }); o.appendChild(x);
    o.addEventListener("click", function (e) { if (e.target === o) o.remove(); });
    document.body.appendChild(o); try { x.focus(); } catch (e) {}
  }
  /* petit QR dans « 🏠 Ma salle » */
  function addMini() {
    var title = $("v55Title"), body = $("v55Body");
    if (!title || !body || !/Ma salle/.test(title.textContent) || $("v67Mini") || !inRoom()) return;
    var url = joinUrl(), svg = qrSvg(url, "QR code pour rejoindre la salle"); if (!svg) return;
    var sec = mk("div", "v55-sec v67-mini"); sec.id = "v67Mini";
    var q = mk("div", "v67-qr"); q.innerHTML = svg;
    var side = mk("div", "v67-side"); side.appendChild(mk("b", "", "📱 Scanner pour rejoindre")); side.appendChild(mk("small", "", "Montre ce code aux joueurs : ils n’ont plus à taper le code."));
    side.appendChild(btn("Agrandir", "v55-b", function () { if (window.V55UI) window.V55UI.close(); open("qr"); }));
    sec.appendChild(q); sec.appendChild(side); body.appendChild(sec);
  }
  var watching = null;
  function watchRoomPanel() {
    var body = $("v55Body"); if (!body || watching === body) return; watching = body;
    new MutationObserver(function () { addMini(); }).observe(body, { childList: true });
    addMini();
  }

  /* ---- 🌙 classement de la soirée ---- */
  function paintNight(body) {
    $("v67Title").textContent = "🌙 Classement de la soirée";
    var night = null; try { night = JSON.parse(sessionStorage.getItem("quizV66Night")); } catch (e) {}
    var r = nightRows(night, (function () { try { return roomCode; } catch (e) { return ""; } })(), window.QV66 ? window.QV66.nightRanking : function () { return []; });
    if (!r || !r.rows.length) body.appendChild(mk("p", "v67-p", "Pas encore de classement : jouez une partie, puis une deuxième dans la même salle. Les points de chaque partie s’additionnent ici."));
    else {
      body.appendChild(mk("p", "v67-p", r.games + " partie" + (r.games > 1 ? "s" : "") + " jouée" + (r.games > 1 ? "s" : "") + " dans cette salle"));
      var ol = mk("ol", "v67-night");
      r.rows.slice(0, 12).forEach(function (row, i) {
        var li = mk("li", ""); li.appendChild(mk("span", "", i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "#" + (i + 1))); li.appendChild(mk("b", "", row.name)); li.appendChild(mk("em", "", row.pts + " pts" + (row.wins ? " · 🏆 " + row.wins : "")));
        ol.appendChild(li);
      });
      body.appendChild(ol);
    }
    body.appendChild(back());
  }

  /* ---- 📚 thèmes et entraînement ---- */
  var themeCache = null;
  function themeList() { if (!themeCache || themeCache.n !== allQuestions().length) themeCache = { n: allQuestions().length, list: themes(allQuestions(), eligible) }; return themeCache.list; }
  function paintThemes(body) {
    $("v67Title").textContent = "📚 Thèmes";
    var list = themeList(), certOf = window.V69 && window.V69.certLookup ? window.V69.certLookup() : null, CI = ["", "🌱", "📗", "🎯", "🎓", "👑"], CN = ["", "Initié", "Apprenti", "Confirmé", "Expert", "Grand Maître"];
    var inp = mk("input", "v67-search"); inp.type = "search"; inp.placeholder = "Chercher un thème (excel, réseau, cuisine…)"; inp.value = S.query; inp.setAttribute("aria-label", "Chercher un thème");
    var info = mk("p", "v67-p v67-hint", ""), box = mk("div", "v67-themes");
    function render() {
      S.query = inp.value; box.textContent = "";
      var res = search(list, inp.value);
      if (!inp.value.trim()) res = res.filter(function (t) { return t.isNew; }).concat(res.filter(function (t) { return !t.isNew; }));
      info.textContent = inp.value.trim() ? res.length + " thème" + (res.length > 1 ? "s" : "") + " trouvé" + (res.length > 1 ? "s" : "") : list.length + " thèmes · " + allQuestions().length.toLocaleString("fr-FR") + " questions · 🆕 en premier";
      res.slice(0, 40).forEach(function (t) {
        var row = mk("div", "v67-theme"), nm = mk("div", "v67-tn"); nm.appendChild(mk("b", "", t.name)); var sub = mk("small", "", t.total + " questions"); if (t.isNew) { var n = mk("span", "v67-new", "NOUVEAU"); nm.appendChild(n); } var lv = certOf ? certOf(t.name) : 0; if (lv > 0) { var lb = mk("span", "v67-lv", CI[lv] + " " + CN[lv]); lb.title = "Certification : " + CN[lv]; nm.appendChild(lb); } nm.appendChild(sub);
        row.appendChild(nm);
        if (t.playable >= 3) row.appendChild(btn("▶️", "v55-s", function () { train(t); }, "S’entraîner sur " + t.label));
        if (t.playable >= 5 && window.V69) row.appendChild(btn("🃏", "v55-s", function () { window.V69.cards(t); }, "Fiches de révision : " + t.label));
        box.appendChild(row);
      });
      if (res.length > 40) box.appendChild(mk("p", "v67-p v67-hint", "… et " + (res.length - 40) + " autres : précise ta recherche."));
      if (!res.length) box.appendChild(mk("p", "v67-p", "Aucun thème ne correspond."));
    }
    inp.addEventListener("input", render);
    body.appendChild(inp); if (window.V69 && window.V69.lenPicker) body.appendChild(window.V69.lenPicker()); body.appendChild(info); body.appendChild(box); render(); body.appendChild(back());
    setTimeout(function () { try { if (!S.query) inp.focus(); } catch (e) {} }, 40);
  }
  function train(t) {
    var set = practiceSet(allQuestions(), t.name, eligible, Math.random, window.V69 && window.V69.trainCount ? window.V69.trainCount(t) : 10);
    if (set.length < 3 || !window.V66 || !window.V66.startSet) { toast("Pas assez de questions pour s’entraîner sur ce thème."); return; }
    close(); window.V66.startSet(set, t.label, window.V69 && window.V69.themeOpts ? window.V69.themeOpts(t) : null);
  }

  /* ---- 🆕 nouveautés ---- */
  function paintNews(body) {
    $("v67Title").textContent = "🆕 Nouveautés";
    NEWS.forEach(function (n) {
      var sec = mk("div", "v55-sec"); sec.appendChild(mk("div", "v55-h", n.v + " · " + n.t));
      var ul = mk("ul", "v67-news"); n.l.forEach(function (l) { ul.appendChild(mk("li", "", l)); }); sec.appendChild(ul); body.appendChild(sec);
    });
    body.appendChild(back());
  }

  /* ---- QR visible directement dans la salle d'attente et bouton « Menu » sur l'accueil ---- */
  function mountLobbyQr() {
    var lob = $("lobbyScreen"), card = $("v67LobbyQr");
    if (!lob || !lob.classList.contains("active") || !inRoom()) { if (card && !(lob && lob.classList.contains("active"))) card.remove(); return; }
    var url = joinUrl(); if (!url) return;
    if (card && card.getAttribute("data-url") === url) return;
    if (card) card.remove();
    var anchor = $("v65QrBtn") || $("inviteBtn"); if (!anchor || !anchor.parentNode) return;
    var svg = qrSvg(url, "QR code pour rejoindre la salle"); if (!svg) return;
    card = mk("div", "v67-lobbyqr"); card.id = "v67LobbyQr"; card.setAttribute("data-url", url);
    var q = mk("div", "v67-qr"); q.innerHTML = svg;
    var side = mk("div", "v67-side"); side.appendChild(mk("b", "", "📱 Scanne pour rejoindre")); side.appendChild(mk("small", "", "Code : " + roomCode + " · plus besoin de le taper."));
    var row = mk("div", "v67-row");
    row.appendChild(btn("🖥️ Grand écran", "v55-b", function () { showFull(qrTarget()); }));
    row.appendChild(btn("📋 Lien", "v55-b", function () { copy(url, "✅ Lien copié"); }));
    side.appendChild(row); card.appendChild(q); card.appendChild(side);
    anchor.parentNode.insertBefore(card, anchor.nextSibling);
  }
  function mountHomeMenu() {
    var home = $("homeScreen"); if (!home || !home.classList.contains("active") || $("v67HomeMenu")) return;
    var row = $("v66HomeRow") || document.querySelector("#homeScreen .home-grid"); if (!row || !row.parentNode) return;
    var b = mk("button", "btn btn-secondary v67-homemenu", "🧰 Menu : QR code, thèmes, réglages…"); b.id = "v67HomeMenu"; b.type = "button";
    b.addEventListener("click", function () { open("more"); });
    row.parentNode.insertBefore(b, row.nextSibling);
  }

  /* ---- boutons du dock ---- */
  function dockButton(id, label, title, fn) {
    var dock = $("dock"); if (!dock) return null; var b = $(id); if (b) return b;
    b = mk("button", "", label); b.id = id; b.type = "button"; b.title = title; b.setAttribute("aria-label", title); b.addEventListener("click", fn);
    dock.insertBefore(b, dock.firstChild); return b;
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("#dock button") : null;
    if (b && !/^dock(Qr|More)$/.test(b.id) && $("v67Panel") && $("v67Panel").classList.contains("open")) close();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var big = $("v67QrFull"); if (big) { big.remove(); return; }
    if (S.mode) close();
  });
  document.addEventListener("fullscreenchange", function () { if (S.mode === "more") paint(); });
  var legendSeen = false;
  function tick() {
    try {
      dockButton("dockQr", "📱", "QR code à scanner", function () { open("qr"); });
      dockButton("dockMore", "🧰", "Plus : défi du jour, carnet, thèmes…", function () { var p = $("v67Panel"); if (p && p.classList.contains("open") && S.mode !== "qr") close(); else open("more"); });
      watchRoomPanel();
      mountLobbyQr(); mountHomeMenu();
      if ($("dock") && $("dock").classList.contains("v67-lab")) paintLegend();
      if (!legendSeen && $("dockQr") && $("dockMore")) { legendSeen = true; try { if (localStorage.getItem("quizV67Legend") !== "1") { localStorage.setItem("quizV67Legend", "1"); setLegend(true, true); } } catch (e) {} }
      if (S.mode === "qr" && $("v67Panel").classList.contains("open")) { var sig = (inRoom() ? "r" + roomCode : "h"); if (S.sig !== sig) { S.sig = sig; paint(); } }
    } catch (e) {}
  }
  setInterval(tick, 800); document.addEventListener("DOMContentLoaded", tick); tick();
  try { var baseShowScreen = showScreen; showScreen = function (id) { var r = baseShowScreen.apply(this, arguments); setTimeout(function () { mountLobbyQr(); mountHomeMenu(); }, 60); return r; }; } catch (e) {}
  window.V67 = { open: open, close: close, showFull: showFull, train: train, setLegend: setLegend };
  return api;
})();
