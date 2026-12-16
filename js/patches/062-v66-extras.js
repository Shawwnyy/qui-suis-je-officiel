/* =============================================================================
   V66 — Défi du jour, carnet (XP, niveaux, badges), classement de la soirée, carte de score à partager
   • 📅 Défi du jour : mêmes 10 questions pour tout le monde chaque jour (tirées d'après la date), jouable seul, sans serveur ;
     série de jours, meilleur score, partage façon Wordle.
   • 🏅 Carnet : XP, niveaux, titres et badges gagnés en jouant (stockés uniquement sur l'appareil).
   • 🌙 Classement de la soirée : les points de plusieurs parties d'affilée dans la même salle sont cumulés.
   • 📸 Carte de score : image à partager (podium avec les photos de profil), via le partage du téléphone ou en téléchargement.
   La partie « logique » est pure et testable avec Node (tests/v66.test.js) ; l'interface est branchée à la fin du fichier.
   Rien d'existant n'est retiré : tout se greffe sur l'écran d'accueil et l'écran final.
   ============================================================================= */
var QV66 = (function () {
  "use strict";

  /* ------------------------------------------------------------------ dates ---------------------------------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseKey(k) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(k || "")); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null; }
  function shiftKey(k, days) { var d = parseKey(k); if (!d) return ""; d.setDate(d.getDate() + days); return dayKey(d); }
  var DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function longDate(k) { var d = parseKey(k); return d ? DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear() : String(k || ""); }
  function shortDate(k) { var d = parseKey(k); return d ? pad(d.getDate()) + "/" + pad(d.getMonth() + 1) : ""; }

  /* ------------------------------------------------------------------ hasard déterministe ---------------------- */
  function xmur3(str) { var h = 1779033703 ^ str.length, i; for (i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return function () { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }; }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rngFor(seed) { return mulberry32(xmur3(String(seed))()); }

  /* ------------------------------------------------------------------ défi du jour ------------------------------ */
  /* questions « de base » : texte seul, officielles, ni variantes ni questions en langue étrangère, 4 réponses distinctes */
  function eligible(q) {
    if (!q || typeof q.question !== "string" || !Array.isArray(q.answers) || q.answers.length !== 4) return false;
    if (q.media || q.kind || q.variant || q.v64 || q.v21Language || q.v42Deco || q.v40Visual || q.v41Road || q.v41Img || q.v42Mix || q.v47More || q.v50Img || q.vDiff) return false;
    if (q.source && q.source !== "officiel") return false;
    if (q.question.length < 12 || q.question.length > 150) return false;
    var seen = {}, i;
    for (i = 0; i < 4; i++) { var a = q.answers[i]; if (typeof a !== "string" || !a.trim() || a.length > 70) return false; if (seen[a]) return false; seen[a] = 1; }
    return typeof q.correct === "number" && q.correct >= 0 && q.correct < 4 && !!q.category;
  }
  var PLAN = ["facile", "facile", "facile", "moyen", "moyen", "moyen", "difficile", "difficile", "impossible", "impossible"];
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  function dailySet(all, key) {
    var pool = (all || []).filter(eligible).sort(function (a, b) { return cmp(a.category + "|" + a.question, b.category + "|" + b.question); });
    var by = { facile: [], moyen: [], difficile: [], impossible: [] };
    pool.forEach(function (q) { if (by[q.difficulty]) by[q.difficulty].push(q); });
    var rnd = rngFor("quiz-du-jour-" + key), usedCat = {}, usedQ = {}, out = [];
    PLAN.forEach(function (d) {
      var g = by[d]; if (!g || !g.length) return;
      var pick = null, tries = 0;
      while (tries < 60) { var c = g[Math.floor(rnd() * g.length)]; tries++; if (usedQ[c.question]) continue; if (usedCat[c.category] && tries < 50) continue; pick = c; break; }
      if (!pick) return;
      usedQ[pick.question] = 1; usedCat[pick.category] = 1;
      var order = [0, 1, 2, 3], i;
      for (i = 3; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      out.push({ question: pick.question, category: pick.category, difficulty: pick.difficulty, answers: order.map(function (k) { return pick.answers[k]; }), correct: order.indexOf(pick.correct), correction: typeof pick.correction === "string" ? pick.correction : "" });
    });
    return out;
  }
  /* banque fixe : les questions « de base » lues directement dans V35_BANK, identiques sur tous les appareils
     (QUESTIONS, lui, contient des questions tirées au hasard à chaque chargement : calcul mental, images, variantes) */
  function bankPool(bank) {
    var L = { f: "facile", m: "moyen", d: "difficile", i: "impossible" }, out = [];
    if (!bank || typeof bank !== "object") return out;
    Object.keys(bank).forEach(function (cat) {
      (Array.isArray(bank[cat]) ? bank[cat] : []).forEach(function (line) {
        var p = String(line).split("|"); if (p.length !== 6 && p.length !== 7) return;
        var q = { category: cat, difficulty: L[p[0]] || "moyen", question: p[1], answers: [p[2], p[3], p[4], p[5]], correct: 0, source: "officiel", v35: true };
        if (p[6] && p[6].trim()) q.correction = p[6].trim(); out.push(q);
      });
    });
    return out;
  }
  var QTIME = 20;
  function pointsFor(correct, remaining) { return correct ? 500 + Math.round(500 * Math.max(0, Math.min(QTIME, remaining)) / QTIME / 10) * 10 : 0; }
  /* série de jours d'affilée : jusqu'à aujourd'hui si fait, sinon jusqu'à hier (la série reste « en vie » toute la journée) */
  function streakFor(days, today) {
    days = days || {}; var k = days[today] ? today : shiftKey(today, -1), n = 0;
    while (days[k]) { n++; k = shiftKey(k, -1); if (n > 4000) break; }
    return n;
  }
  function gridOf(results) { return results.map(function (r) { return r === "ok" ? "🟩" : r === "ko" ? "🟥" : "🟨"; }).join(""); }
  function shareDaily(key, r, streak, url) {
    return "🕵️ Qui suis-je ? — Défi du jour " + shortDate(key) + "\n🎯 " + r.correct + "/10 · " + r.score + " pts" + (streak > 1 ? " · 🔥 série " + streak : "") + "\n" + r.grid + (url ? "\n" + url : "");
  }

  /* ------------------------------------------------------------------ carnet : XP, niveaux, badges -------------- */
  function xpFor(level) { return 50 * (level - 1) * level; }
  function levelFor(xp) { xp = Math.max(0, xp || 0); var l = Math.max(1, Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2)); while (xpFor(l + 1) <= xp) l++; while (l > 1 && xpFor(l) > xp) l--; return l; }
  var TITLES = [[1, "Curieux"], [3, "Quizzeur"], [5, "Expert"], [8, "Maître"], [12, "Légende"], [20, "Mythique"]];
  function titleFor(level) { var t = TITLES[0][1]; TITLES.forEach(function (x) { if (level >= x[0]) t = x[1]; }); return t; }
  function levelInfo(xp) { var l = levelFor(xp), a = xpFor(l), b = xpFor(l + 1); return { level: l, title: titleFor(l), into: xp - a, span: b - a, next: b, pct: Math.max(0, Math.min(100, Math.round((xp - a) * 100 / (b - a)))) }; }
  function newStats() { return { xp: 0, games: 0, wins: 0, podiums: 0, hosted: 0, correct: 0, wrong: 0, bestCombo: 0, bestScore: 0, perfect: 0, daily: 0, dailyBest: 0, dailyStreak: 0, dailyPerfect: 0, nightMax: 0, photo: 0, badges: {} }; }
  var BADGES = [
    { id: "first", icon: "🎮", name: "Première partie", desc: "Terminer une partie", ok: function (s) { return s.games >= 1; } },
    { id: "win", icon: "🏆", name: "Première victoire", desc: "Gagner une partie à plusieurs", ok: function (s) { return s.wins >= 1; } },
    { id: "podium", icon: "🥉", name: "Sur le podium", desc: "Finir dans les 3 premiers (à plusieurs)", ok: function (s) { return s.podiums >= 1; } },
    { id: "games10", icon: "🔟", name: "Habitué", desc: "Terminer 10 parties", ok: function (s) { return s.games >= 10; } },
    { id: "games50", icon: "🎖️", name: "Pilier de salle", desc: "Terminer 50 parties", ok: function (s) { return s.games >= 50; } },
    { id: "combo5", icon: "🔥", name: "Série de 5", desc: "5 bonnes réponses d'affilée", ok: function (s) { return s.bestCombo >= 5; } },
    { id: "combo10", icon: "⚡", name: "Imparable", desc: "10 bonnes réponses d'affilée", ok: function (s) { return s.bestCombo >= 10; } },
    { id: "perfect", icon: "💯", name: "Sans faute", desc: "Une partie de 5 questions ou plus sans erreur", ok: function (s) { return s.perfect >= 1; } },
    { id: "host5", icon: "👑", name: "Hôte en or", desc: "Organiser 5 parties", ok: function (s) { return s.hosted >= 5; } },
    { id: "night3", icon: "🌙", name: "Soirée de folie", desc: "3 parties d'affilée dans la même salle", ok: function (s) { return s.nightMax >= 3; } },
    { id: "photo", icon: "📸", name: "Visage connu", desc: "Jouer avec une photo de profil", ok: function (s) { return s.photo >= 1; } },
    { id: "daily1", icon: "📅", name: "Premier défi", desc: "Terminer un Défi du jour", ok: function (s) { return s.daily >= 1; } },
    { id: "daily7", icon: "🗓️", name: "Une semaine d'affilée", desc: "7 jours de suite au Défi du jour", ok: function (s) { return s.dailyStreak >= 7; } },
    { id: "daily10", icon: "🎯", name: "Défi parfait", desc: "10/10 au Défi du jour", ok: function (s) { return s.dailyPerfect >= 1; } },
    { id: "score5k", icon: "💎", name: "Cinq mille", desc: "Atteindre 5 000 points dans une partie", ok: function (s) { return s.bestScore >= 5000; } }
  ];
  function unlock(stats) {
    var fresh = [];
    BADGES.forEach(function (b) { if (!stats.badges[b.id] && b.ok(stats)) { stats.badges[b.id] = 1; fresh.push(b); } });
    return fresh;
  }
  /* partie à plusieurs : prend la liste triée (score décroissant) et « ma » fiche → met le carnet à jour, renvoie ce qui a changé */
  function xpForGame(me, rank, count) {
    var xp = 40 + Math.min(40, me.correct || 0) * 15 + 5 * Math.min(20, me.bestCombo || 0);
    if (count >= 2) xp += rank === 1 ? 100 : rank === 2 ? 60 : rank === 3 ? 40 : 10;
    return xp;
  }
  function recordGame(stats, me, rank, count, o) {
    o = o || {};
    var before = levelFor(stats.xp), gain = xpForGame(me, rank, count);
    stats.xp += gain; stats.games++; stats.correct += me.correct || 0; stats.wrong += me.wrong || 0;
    stats.bestCombo = Math.max(stats.bestCombo, me.bestCombo || 0); stats.bestScore = Math.max(stats.bestScore, me.score || 0);
    if (count >= 2) { if (rank === 1) stats.wins++; if (rank <= 3) stats.podiums++; }
    if ((me.wrong || 0) === 0 && (me.correct || 0) >= 5) stats.perfect++;
    if (o.host) stats.hosted++;
    if (o.photo) stats.photo++;
    stats.nightMax = Math.max(stats.nightMax, o.nightGames || 0);
    var fresh = unlock(stats), after = levelFor(stats.xp);
    return { gain: gain, fresh: fresh, levelUp: after > before ? after : 0, info: levelInfo(stats.xp) };
  }
  function recordDaily(stats, r, streak) {
    var before = levelFor(stats.xp), gain = 50 + 30 * r.correct + (r.correct === 10 ? 100 : 0) + 10 * Math.min(streak, 7);
    stats.xp += gain; stats.daily++; stats.dailyBest = Math.max(stats.dailyBest, r.score); stats.dailyStreak = Math.max(stats.dailyStreak, streak);
    if (r.correct === 10) stats.dailyPerfect++;
    stats.correct += r.correct; stats.wrong += 10 - r.correct;
    var fresh = unlock(stats), after = levelFor(stats.xp);
    return { gain: gain, fresh: fresh, levelUp: after > before ? after : 0, info: levelInfo(stats.xp) };
  }

  /* ------------------------------------------------------------------ classement de la soirée ----------------- */
  /* les noms sont stockés avec le préfixe « ~ » : un joueur qui s'appellerait « __proto__ » ne peut rien casser */
  function newNight(room) { return { room: String(room || ""), games: 0, rows: {} }; }
  /* même salle = même soirée ; salle différente = nouvelle soirée */
  function addToNight(night, room, list) {
    if (!night || night.room !== String(room || "")) night = newNight(room);
    night.games++;
    var best = -1; list.forEach(function (p) { if ((p.score || 0) > best) best = p.score || 0; });
    list.forEach(function (p) {
      var key = "~" + String(p.name || "Joueur").slice(0, 24), r = Object.prototype.hasOwnProperty.call(night.rows, key) ? night.rows[key] : (night.rows[key] = { pts: 0, wins: 0, games: 0 });
      r.pts += p.score || 0; r.games++; if (list.length >= 2 && (p.score || 0) === best && best > 0) r.wins++;
    });
    return night;
  }
  function nightRanking(night) {
    return Object.keys((night && night.rows) || {}).filter(function (n) { return n.charAt(0) === "~"; }).map(function (n) { var r = night.rows[n]; return { name: n.slice(1), pts: r.pts, wins: r.wins, games: r.games }; })
      .sort(function (a, b) { return b.pts - a.pts || b.wins - a.wins || cmp(a.name, b.name); });
  }

  var api = {
    dayKey: dayKey, shiftKey: shiftKey, longDate: longDate, shortDate: shortDate, rngFor: rngFor, eligible: eligible, dailySet: dailySet, bankPool: bankPool, pointsFor: pointsFor, QTIME: QTIME,
    streakFor: streakFor, gridOf: gridOf, shareDaily: shareDaily, xpFor: xpFor, levelFor: levelFor, titleFor: titleFor, levelInfo: levelInfo, newStats: newStats, BADGES: BADGES,
    unlock: unlock, xpForGame: xpForGame, recordGame: recordGame, recordDaily: recordDaily, newNight: newNight, addToNight: addToNight, nightRanking: nightRanking
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined") return api;
  window.QV66 = api;

  /* ================================================================== interface ================================= */
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : def; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function sload(k) { try { var v = JSON.parse(sessionStorage.getItem(k)); return v && typeof v === "object" ? v : null; } catch (e) { return null; } }
  function ssave(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var K_STATS = "quizV66Carnet", K_DAILY = "quizV66Daily", K_NIGHT = "quizV66Night";
  function stats() { var s = Object.assign(newStats(), load(K_STATS, {})); if (!s.badges || typeof s.badges !== "object") s.badges = {}; return s; }
  function toast(text) {
    var t = $("v66Toast"); if (!t) { t = document.createElement("div"); t.id = "v66Toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = text; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 3800);
  }
  function announce(res) {
    if (!res) return;
    var lines = [];
    if (res.levelUp) lines.push("⬆️ Niveau " + res.levelUp + " « " + titleFor(res.levelUp) + " » !");
    res.fresh.forEach(function (b) { lines.push("🏅 Badge : " + b.name); });
    if (lines.length) toast(lines.join("  ·  "));
  }
  function modal(id, label) {
    var m = $(id); if (m) return m;
    m = document.createElement("div"); m.className = "modal"; m.id = id; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", label);
    document.body.appendChild(m); return m;
  }
  function me() { try { return players && players[myId] ? players[myId] : null; } catch (e) { return null; } }
  function photoOf(p) { return window.V18Photo && p ? window.V18Photo.photoOf(p) : ""; }
  function appUrl() { return /^https?:/.test(location.protocol) ? location.origin + location.pathname : ""; }

  /* ---------------------------------------------------------------- carnet ----------------------------------- */
  function levelBar(info) { return '<div class="v66-xp"><div class="v66-xp-bar"><i style="width:' + info.pct + '%"></i></div><small>' + info.into + " / " + info.span + " XP pour le niveau " + (info.level + 1) + "</small></div>"; }
  function openCarnet() {
    var s = stats(), info = levelInfo(s.xp), m = modal("v66CarnetModal", "Mon carnet"), prof = window.V18Photo ? window.V18Photo.loadProfile() : {};
    var photo = prof && window.V18Photo && window.V18Photo.valid(prof.photo) ? prof.photo : "";
    var av = photo ? '<img class="v66-av" alt="" src="' + photo + '">' : '<span class="v66-av v66-av-emoji" aria-hidden="true">' + esc(prof.avatar || "🕵️") + "</span>";
    var tiles = [["🎮", s.games, "Parties"], ["🏆", s.wins, "Victoires"], ["🥇", s.podiums, "Podiums"], ["✅", s.correct, "Bonnes réponses"], ["🔥", s.bestCombo, "Meilleur combo"], ["💎", s.bestScore, "Meilleur score"], ["📅", s.daily, "Défis du jour"], ["🗓️", s.dailyStreak, "Série record (jours)"]];
    m.innerHTML = '<div class="modal-box v66-box"><div class="v66-head">' + av + '<div><h2>' + esc(prof.name || "Mon carnet") + '</h2><div class="v66-level">Niveau ' + info.level + " · « " + esc(info.title) + " »</div></div></div>" + levelBar(info)
      + '<div class="v66-tiles">' + tiles.map(function (t) { return '<div class="v66-tile"><span>' + t[0] + "</span><b>" + t[1] + "</b><small>" + t[2] + "</small></div>"; }).join("") + "</div>"
      + "<h3>🏅 Badges (" + Object.keys(s.badges).length + "/" + BADGES.length + ")</h3><div class=\"v66-badges\">"
      + BADGES.map(function (b) { var got = !!s.badges[b.id]; return '<div class="v66-badge' + (got ? " got" : "") + '" title="' + esc(b.desc) + '"><span aria-hidden="true">' + (got ? b.icon : "🔒") + "</span><b>" + esc(b.name) + "</b><small>" + esc(b.desc) + "</small></div>"; }).join("")
      + '</div><div class="v66-actions"><button class="btn btn-secondary" type="button" id="v66CarnetReset">Remettre mon carnet à zéro</button><button class="btn btn-primary" type="button" id="v66CarnetClose">Fermer</button></div></div>';
    m.classList.add("show");
    $("v66CarnetClose").addEventListener("click", function () { m.classList.remove("show"); });
    m.addEventListener("click", function (e) { if (e.target === m) m.classList.remove("show"); });
    m.onkeydown = function (e) { if (e.key === "Escape") m.classList.remove("show"); };
    $("v66CarnetReset").addEventListener("click", function () {
      var go = function () { try { localStorage.removeItem(K_STATS); } catch (e) {} m.classList.remove("show"); refreshHome(); };
      if (typeof openConfirm === "function") openConfirm("Remettre le carnet à zéro ?", "Ton niveau, tes XP et tes badges seront effacés de cet appareil. Les Défis du jour déjà joués sont conservés.", go, "🗑️"); else go();
    });
    setTimeout(function () { try { $("v66CarnetClose").focus(); } catch (e) {} }, 30);
  }

  /* ---------------------------------------------------------------- défi du jour ----------------------------- */
  var D = null;
  function dailyData() { var d = load(K_DAILY, { days: {} }); if (!d.days || typeof d.days !== "object") d.days = {}; return d; }
  function closeDaily() { if (D && D.timer) clearInterval(D.timer); D = null; var m = $("v66DailyModal"); if (m) m.classList.remove("show"); document.removeEventListener("keydown", dailyKey); refreshHome(); }
  function dailyShell(inner) { var m = modal("v66DailyModal", "Défi du jour"); m.innerHTML = '<div class="modal-box v66-box v66-daily">' + inner + "</div>"; m.classList.add("show"); m.onclick = function (e) { if (e.target === m && (!D || !D.running)) closeDaily(); }; return m; }
  function dailyIntro() {
    var key = dayKey(), data = dailyData(), done = data.days[key], streak = streakFor(data.days, key);
    var head = "<h2>📅 Défi du jour</h2><p class=\"subtitle\">" + esc(longDate(key)) + "<br>Les mêmes 10 questions pour tout le monde, aujourd’hui seulement.</p>"
      + '<div class="v66-tiles v66-tiles3"><div class="v66-tile"><span>🔥</span><b>' + streak + "</b><small>jour(s) d’affilée</small></div><div class=\"v66-tile\"><span>🏆</span><b>" + (data.best || 0) + "</b><small>meilleur score</small></div><div class=\"v66-tile\"><span>📅</span><b>" + Object.keys(data.days).length + "</b><small>défis joués</small></div></div>";
    if (done) {
      dailyShell(head + '<div class="v66-done"><div class="v66-grid">' + esc(done.grid) + "</div><b>" + done.correct + "/10 · " + done.score + " pts</b><p class=\"subtitle\">Tu as déjà relevé le défi du jour. Reviens demain pour de nouvelles questions !</p></div>"
        + '<div class="v66-actions"><button class="btn btn-primary" type="button" id="v66Share">📤 Partager mon score</button><button class="btn btn-secondary" type="button" id="v66Practice">🔁 Rejouer pour m’entraîner (ne compte pas)</button><button class="btn btn-secondary" type="button" id="v66Close">Fermer</button></div>');
      $("v66Share").addEventListener("click", function () { shareText(shareDaily(key, done, streak, appUrl())); });
      $("v66Practice").addEventListener("click", function () { startDaily(true); });
    } else {
      dailyShell(head + '<div class="v66-actions"><button class="btn btn-primary" type="button" id="v66Start">▶️ Commencer (10 questions, 20 s chacune)</button><button class="btn btn-secondary" type="button" id="v66Close">Fermer</button></div>');
      $("v66Start").addEventListener("click", function () { startDaily(false); });
    }
    $("v66Close").addEventListener("click", closeDaily);
  }
  /* réserve commune au Défi du jour et au défi à un ami : la banque fixe si elle est là, sinon toutes les questions */
  function sharedPool() {
    try { if (typeof V35_BANK !== "undefined" && V35_BANK) { var p = bankPool(V35_BANK); if (p.length >= 500) return p; } } catch (e) {}
    return typeof QUESTIONS !== "undefined" ? QUESTIONS : [];
  }
  function startDaily(practice) {
    var key = dayKey(), set = dailySet(sharedPool(), key);
    if (set.length < 10) { dailyShell("<h2>📅 Défi du jour</h2><p class=\"subtitle\">Impossible de préparer les questions pour l’instant. Réessaie dans un instant.</p><div class=\"v66-actions\"><button class=\"btn btn-secondary\" type=\"button\" id=\"v66Close\">Fermer</button></div>"); $("v66Close").addEventListener("click", closeDaily); return; }
    D = { key: key, set: set, i: 0, score: 0, results: [], practice: !!practice, running: true, timer: null, answered: false, left: QTIME };
    document.addEventListener("keydown", dailyKey);
    showQuestion();
  }
  /* entraînement libre sur un jeu de questions fourni (menu « Thèmes » de la V67) : ne compte ni pour la série ni pour les XP */
  function startSet(set, label, opts) {
    if (!set || set.length < (opts && opts.min >= 1 ? opts.min : 3)) return;
    D = { key: dayKey(), set: set, i: 0, score: 0, results: [], practice: true, custom: String(label || "Entraînement"), opts: opts && typeof opts === "object" ? opts : null, running: true, timer: null, answered: false, left: QTIME };
    document.addEventListener("keydown", dailyKey);
    showQuestion();
  }
  function dailyKey(e) {
    if (!D || !D.running) return;
    if (e.key === "Escape") { e.preventDefault(); return; }
    var n = parseInt(e.key, 10);
    if (!D.answered && n >= 1 && n <= 4) { e.preventDefault(); answerDaily(n - 1); }
    else if (D.answered && (e.key === "Enter" || e.key === " ") && $("v66Next") && document.activeElement && document.activeElement.id !== "v66Next") { e.preventDefault(); nextDaily(); }
  }
  function showQuestion() {
    var q = D.set[D.i]; D.answered = false; D.left = QTIME; D.deadline = Date.now() + QTIME * 1000;
    dailyShell('<div class="v66-qhead"><span>Question ' + (D.i + 1) + "/" + D.set.length + (D.practice ? " · entraînement" : "") + '</span><span id="v66Time" aria-live="off">⏱️ ' + QTIME + ' s</span><button type="button" class="v66-quit" id="v66Quit" aria-label="Quitter le défi">✕</button></div><div class="v66-tbar"><i id="v66TBar" style="width:100%"></i></div>'
      + '<div class="v66-chip">' + esc(q.category) + " · " + esc(q.difficulty) + "</div><h3 class=\"v66-q\">" + esc(q.question) + "</h3>"
      + '<div class="v66-answers">' + q.answers.map(function (a, i) { return '<button type="button" class="btn btn-secondary v66-ans" data-i="' + i + '"><kbd>' + (i + 1) + "</kbd> " + esc(a) + "</button>"; }).join("") + '</div><div id="v66Fb" class="v66-fb" role="status"></div>');
    Array.prototype.forEach.call(document.querySelectorAll("#v66DailyModal .v66-ans"), function (b) { b.addEventListener("click", function () { answerDaily(+b.getAttribute("data-i")); }); });
    $("v66Quit").addEventListener("click", function () { var go = function () { closeDaily(); }; if (typeof openConfirm === "function") openConfirm("Quitter le défi ?", D && D.practice ? "Ton entraînement s’arrête ici." : "Ton défi du jour ne sera pas enregistré, tu pourras le recommencer.", go, "🚪"); else go(); });
    clearInterval(D.timer);
    D.timer = setInterval(function () {
      if (!D || D.answered) return;
      var left = Math.max(0, (D.deadline - Date.now()) / 1000); D.left = left;
      var t = $("v66Time"), bar = $("v66TBar"); if (t) t.textContent = "⏱️ " + Math.ceil(left) + " s"; if (bar) bar.style.width = (left * 100 / QTIME) + "%";
      if (left <= 0) answerDaily(-1);
    }, 200);
  }
  function answerDaily(i) {
    if (!D || D.answered) return; D.answered = true; clearInterval(D.timer);
    var q = D.set[D.i], ok = i === q.correct, res = i < 0 ? "to" : ok ? "ok" : "ko";
    D.results.push(res); D.score += pointsFor(ok, D.left);
    try { document.dispatchEvent(new CustomEvent("quizV66Answer", { detail: { q: q, res: res, kind: D.opts && D.opts.kind ? D.opts.kind : (D.practice ? "practice" : "daily") } })); } catch (e) {}
    try { if (typeof soundEnabled === "undefined" || soundEnabled) { if (ok && typeof soundCorrect === "function") soundCorrect(); else if (!ok && typeof soundWrong === "function") soundWrong(); } } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll("#v66DailyModal .v66-ans"), function (b) {
      var k = +b.getAttribute("data-i"); b.disabled = true; if (k === q.correct) b.classList.add("good"); else if (k === i) b.classList.add("bad");
    });
    var fb = $("v66Fb");
    fb.innerHTML = '<b>' + (res === "ok" ? "✅ Bonne réponse ! +" + pointsFor(true, D.left) + " pts" : res === "to" ? "⏱️ Temps écoulé" : "❌ Raté") + "</b>" + (q.correction ? "<p>💡 " + esc(q.correction) + "</p>" : "") + '<button class="btn btn-primary" type="button" id="v66Next">' + (D.i >= D.set.length - 1 ? "🏁 Voir mon résultat" : "Suivant ▶️") + "</button>";
    $("v66Next").addEventListener("click", nextDaily); try { $("v66Next").focus(); } catch (e) {}
  }
  function nextDaily() { if (!D || !D.answered) return; if (D.i >= D.set.length - 1) finishDaily(); else { D.i++; showQuestion(); } }
  function finishDaily() {
    var key = D.key, N = D.set.length, custom = D.custom || "", correct = D.results.filter(function (r) { return r === "ok"; }).length, r = { score: D.score, correct: correct, grid: gridOf(D.results) }, practice = D.practice, o = D.opts, fin = null;
    if (o && typeof o.finish === "function") { try { fin = o.finish(r, { correct: correct, total: N, label: custom, results: D.results.slice() }) || null; } catch (e) { fin = null; } }
    clearInterval(D.timer); D.running = false; document.removeEventListener("keydown", dailyKey);
    var data = dailyData(), res = null, streak = streakFor(data.days, key);
    if (!practice) {
      data.days[key] = r; data.best = Math.max(data.best || 0, r.score);
      var ks = Object.keys(data.days).sort(); while (ks.length > 150) delete data.days[ks.shift()];
      save(K_DAILY, data); streak = streakFor(data.days, key);
      var s = stats(); res = recordDaily(s, r, streak); save(K_STATS, s);
    }
    dailyShell("<h2>" + (fin && fin.title ? esc(fin.title) : custom ? "🏁 Entraînement terminé !" : "🏁 Défi terminé !") + "</h2>" + (fin && fin.subtitle != null ? (fin.subtitle ? '<p class="subtitle">' + esc(fin.subtitle) + "</p>" : "") : custom ? '<p class="subtitle">' + esc(custom) + "</p>" : "") + '<div class="v66-done"><div class="v66-grid">' + esc(r.grid) + "</div><b>" + correct + "/" + N + " · " + r.score + " pts</b>"
      + (fin && fin.note != null ? (fin.note ? '<p class="subtitle">' + esc(fin.note) + "</p>" : "") : practice ? '<p class="subtitle">Entraînement : ce résultat ne compte pas.</p>' : '<p class="subtitle">🔥 Série : ' + streak + " jour" + (streak > 1 ? "s" : "") + " d’affilée" + (res ? " · +" + res.gain + " XP" : "") + "</p>") + "</div>" + (fin && fin.html ? '<div class="v66-extra">' + fin.html + "</div>" : "")
      + '<div class="v66-actions"><button class="btn btn-primary" type="button" id="v66Share">' + (fin && fin.shareLabel ? esc(fin.shareLabel) : "📤 Partager mon score") + '</button><button class="btn btn-secondary" type="button" id="v66Close">Fermer</button></div>');
    if (fin && fin.bind) { try { fin.bind($("v66DailyModal")); } catch (e) {} }
    $("v66Share").addEventListener("click", function () { shareText(fin && fin.share ? fin.share : custom ? "🕵️ Qui suis-je ? — Entraînement « " + custom + " »\n🎯 " + correct + "/" + N + " · " + r.score + " pts\n" + r.grid + (appUrl() ? "\n" + appUrl() : "") : shareDaily(key, r, streak, appUrl())); });
    $("v66Close").addEventListener("click", closeDaily);
    D = null; if (res) announce(res);
  }
  function shareText(text) {
    if (navigator.share && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "")) { navigator.share({ text: text }).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast("✅ Score copié, colle-le où tu veux !"); }, function () { try { window.prompt("Copie ton score :", text); } catch (e) {} });
    else { try { window.prompt("Copie ton score :", text); } catch (e) {} }
  }

  /* ---------------------------------------------------------------- accueil ---------------------------------- */
  function refreshHome() {
    var row = $("v66HomeRow"); if (!row) return;
    var key = dayKey(), data = dailyData(), streak = streakFor(data.days, key), info = levelInfo(stats().xp);
    var d = $("v66DailyBtn"), c = $("v66CarnetBtn");
    if (d) d.innerHTML = "📅 Défi du jour" + (data.days[key] ? " ✅" : "") + (streak ? ' <small>🔥 ' + streak + "</small>" : "");
    if (c) c.innerHTML = "🏅 Mon carnet <small>niv. " + info.level + "</small>";
  }
  function mountHome() {
    var home = $("homeScreen"); if (!home || $("v66HomeRow")) { refreshHome(); return; }
    var grid = home.querySelector(".home-grid"); if (!grid) return;
    var row = document.createElement("div"); row.id = "v66HomeRow"; row.className = "v66-home-row";
    row.innerHTML = '<button type="button" class="btn btn-secondary" id="v66DailyBtn"></button><button type="button" class="btn btn-secondary" id="v66CarnetBtn"></button>';
    grid.parentNode.insertBefore(row, grid);
    $("v66DailyBtn").addEventListener("click", dailyIntro); $("v66CarnetBtn").addEventListener("click", openCarnet);
    refreshHome();
  }

  /* ---------------------------------------------------------------- écran final ------------------------------ */
  var lastSig = "", lastGain = null, lastNight = null;
  function sortedPlayers() { return Object.values(players || {}).sort(function (a, b) { return (b.score || 0) - (a.score || 0); }); }
  function onResults() {
    var list = sortedPlayers(), mine = me(); if (!list.length || !mine) return;
    var sig = String(typeof roomCode !== "undefined" ? roomCode : "") + "|" + list.map(function (p) { return p.id + ":" + (p.score || 0); }).join(",");
    if (sig !== lastSig) {
      lastSig = sig;
      var rank = list.indexOf(mine) + 1, night = addToNight(sload(K_NIGHT), typeof roomCode !== "undefined" ? roomCode : "", list);
      ssave(K_NIGHT, night); lastNight = night;
      var s = stats(); lastGain = recordGame(s, mine, rank, list.length, { host: !!isHost, photo: !!photoOf(mine), nightGames: night.games }); save(K_STATS, s);
      announce(lastGain);
    }
    renderSouvenirs(list, mine);
  }
  function renderSouvenirs(list, mine) {
    var old = $("v66Souvenirs"); if (old) old.remove();
    var anchor = $("finalScores"); if (!anchor) return;
    var g = lastGain, info = g ? g.info : levelInfo(stats().xp), rank = list.indexOf(mine) + 1;
    var html = '<div class="v66-card" id="v66Souvenirs"><h3>✨ Souvenirs de la partie</h3>';
    if (g) html += '<div class="v66-gain"><b>🏅 +' + g.gain + " XP</b> · Niveau " + info.level + " « " + esc(info.title) + " »" + (g.levelUp ? " ⬆️" : "") + levelBar(info) + (g.fresh.length ? '<div class="v66-fresh">' + g.fresh.map(function (b) { return "<span>" + b.icon + " " + esc(b.name) + "</span>"; }).join("") + "</div>" : "") + "</div>";
    if (lastNight && lastNight.games >= 2) {
      var rk = nightRanking(lastNight).slice(0, 8);
      html += '<h4>🌙 Classement de la soirée · ' + lastNight.games + " parties</h4><ol class=\"v66-night\">" + rk.map(function (r, i) { return "<li" + (r.name === mine.name ? ' class="me"' : "") + "><span>" + (i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "#" + (i + 1)) + "</span><b>" + esc(r.name) + "</b><em>" + r.pts + " pts" + (r.wins ? " · 🏆 " + r.wins : "") + "</em></li>"; }).join("") + "</ol>";
    }
    html += '<div class="v66-actions"><button class="btn btn-primary" type="button" id="v66CardBtn">📸 Carte de score à partager</button>' + (lastNight && lastNight.games >= 2 ? '<button class="btn btn-secondary" type="button" id="v66NightReset">Nouvelle soirée (remettre à zéro)</button>' : "") + "</div></div>";
    anchor.insertAdjacentHTML("afterend", html);
    $("v66CardBtn").addEventListener("click", function () { scoreCard(list, mine, rank); });
    var nr = $("v66NightReset"); if (nr) nr.addEventListener("click", function () { try { sessionStorage.removeItem(K_NIGHT); } catch (e) {} lastNight = null; renderSouvenirs(list, mine); });
  }

  /* ---------------------------------------------------------------- carte de score (image) -------------------- */
  function loadImg(src) { return new Promise(function (res) { if (!src) return res(null); var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function fit(ctx, text, max) { text = String(text); while (ctx.measureText(text).width > max && text.length > 3) text = text.slice(0, -2) + "…"; return text; }
  async function scoreCard(list, mine, rank) {
    var W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d");
    var EM = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif', TX = "Arial,Helvetica,sans-serif";
    var bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#1b1040"); bg.addColorStop(.55, "#2a1250"); bg.addColorStop(1, "#4a1546"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    var g1 = x.createRadialGradient(180, 160, 10, 180, 160, 520); g1.addColorStop(0, "rgba(168,85,247,.55)"); g1.addColorStop(1, "rgba(168,85,247,0)"); x.fillStyle = g1; x.fillRect(0, 0, W, H);
    var g2 = x.createRadialGradient(920, 1200, 10, 920, 1200, 520); g2.addColorStop(0, "rgba(236,72,153,.45)"); g2.addColorStop(1, "rgba(236,72,153,0)"); x.fillStyle = g2; x.fillRect(0, 0, W, H);
    x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "900 76px " + TX; x.fillText("Qui suis-je ?", W / 2 + 40, 130);
    var tw = x.measureText("Qui suis-je ?").width; x.font = "64px " + EM; x.fillText("🕵️", W / 2 + 40 - tw / 2 - 56, 126);
    x.fillStyle = "rgba(255,255,255,.72)"; x.font = "34px " + TX;
    x.fillText(longDate(dayKey()) + " · " + list.length + " joueur" + (list.length > 1 ? "s" : ""), W / 2, 196);
    var top = list.slice(0, 3), n = top.length;
    var A = { cx: n === 1 ? 540 : n === 2 ? 370 : 540, y: 550, h: 310 }, B = { cx: n === 2 ? 710 : 220, y: 620, h: 240 }, C = { cx: 860, y: 670, h: 190 };
    var slots = [Object.assign({ p: top[1], k: 1 }, B), Object.assign({ p: top[0], k: 0 }, A), Object.assign({ p: top[2], k: 2 }, C)];
    var imgs = await Promise.all(slots.map(function (s) { return s.p ? loadImg(photoOf(s.p)) : Promise.resolve(null); }));
    slots.forEach(function (s, i) {
      if (!s.p) return;
      var R = s.k === 0 ? 120 : 96, cy = s.y - R - 24;
      x.save(); x.beginPath(); x.arc(s.cx, cy, R, 0, Math.PI * 2); x.closePath(); x.fillStyle = "#24253f"; x.fill(); x.clip();
      if (imgs[i]) x.drawImage(imgs[i], s.cx - R, cy - R, R * 2, R * 2); else { x.fillStyle = "#fff"; x.font = (R * 1.1) + "px " + EM; x.textBaseline = "middle"; x.fillText(s.p.avatar || "🙂", s.cx, cy + 6); x.textBaseline = "alphabetic"; }
      x.restore(); x.lineWidth = 8; x.strokeStyle = s.k === 0 ? "#facc15" : s.k === 1 ? "#cbd5e1" : "#d97706"; x.beginPath(); x.arc(s.cx, cy, R, 0, Math.PI * 2); x.stroke();
      if (s.k === 0) { x.font = "84px " + EM; x.fillStyle = "#fff"; x.fillText("👑", s.cx, cy - R - 6); }
      var col = s.k === 0 ? ["#fde047", "#f59e0b"] : s.k === 1 ? ["#e2e8f0", "#94a3b8"] : ["#fbbf24", "#b45309"], gr = x.createLinearGradient(0, s.y, 0, s.y + s.h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
      x.fillStyle = gr; rr(x, s.cx - 150, s.y, 300, s.h, 26); x.fill();
      x.fillStyle = "#1b1040"; x.font = "900 66px " + TX; x.fillText(String(s.k + 1), s.cx, s.y + 76);
      x.font = "bold 34px " + TX; x.fillText(fit(x, s.p.name || "Joueur", 270), s.cx, s.y + 124);
      x.font = "900 38px " + TX; x.fillText((s.p.score || 0) + " pts", s.cx, s.y + 168);
    });
    var by = 920; x.fillStyle = "rgba(255,255,255,.1)"; rr(x, 70, by, W - 140, 250, 34); x.fill(); x.strokeStyle = "rgba(255,255,255,.22)"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#fff"; x.font = "900 56px " + TX; x.fillText(list.length < 2 ? "🏁 " + (mine.score || 0) + " pts" : (rank === 1 ? "🥇 " : rank === 2 ? "🥈 " : rank === 3 ? "🥉 " : "") + rank + (rank === 1 ? "er" : "e") + " sur " + list.length + " · " + (mine.score || 0) + " pts", W / 2, by + 90);
    x.font = "40px " + TX; x.fillStyle = "rgba(255,255,255,.88)"; x.fillText("✅ " + (mine.correct || 0) + "   ❌ " + (mine.wrong || 0) + "   🔥 combo max " + (mine.bestCombo || 0), W / 2, by + 160);
    x.font = "34px " + TX; x.fillStyle = "rgba(255,255,255,.7)"; x.fillText(fit(x, mine.name || "", 700), W / 2, by + 214);
    if (lastNight && lastNight.games >= 2) { x.font = "34px " + TX; x.fillStyle = "#c4b5fd"; x.fillText("🌙 Soirée : " + lastNight.games + " parties", W / 2, 1250); }
    x.fillStyle = "rgba(255,255,255,.55)"; x.font = "30px " + TX; x.fillText(appUrl().replace(/^https?:\/\//, "") || "Qui suis-je ? — quiz multijoueur", W / 2, 1310);
    c.toBlob(async function (blob) {
      if (!blob) { toast("Impossible de créer l’image."); return; }
      var file; try { file = new File([blob], "qui-suis-je-score.png", { type: "image/png" }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "Qui suis-je ?", text: "Mon score sur Qui suis-je ?" }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "qui-suis-je-score.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); toast("📸 Carte enregistrée dans tes téléchargements.");
    }, "image/png");
  }

  /* ---------------------------------------------------------------- branchements ----------------------------- */
  var baseResults = showResults;
  showResults = function () { var r = baseResults.apply(this, arguments); setTimeout(onResults, 700); return r; };
  var baseScreen = showScreen;
  showScreen = function (id) { var r = baseScreen(id); if (id !== "resultsScreen") lastSig = ""; if (id === "homeScreen") setTimeout(mountHome, 20); return r; };
  mountHome();
  window.V66 = { openCarnet: openCarnet, dailyIntro: dailyIntro, startSet: startSet, shareText: shareText, scoreCard: scoreCard, onResults: onResults, stats: stats, toast: toast, pool: sharedPool };
  return api;
})();
