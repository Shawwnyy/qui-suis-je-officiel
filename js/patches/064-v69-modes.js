/* =============================================================================
   V69 — Nouveaux modes de jeu (tous solo ou par lien, sans serveur, sans IA payante)
   • ⚔️ Défi à un ami : mêmes 10 questions (graine dans le lien), score à battre, revanche, QR du défi ;
   • ⚡ Sprint Vrai/Faux : 60 secondes, combos, record, partage ;
   • 🧠 Révision espacée : les questions ratées reviennent après 1, 3, 7 puis 21 jours (boîtes de Leitner) ;
   • 🃏 Fiches de révision : retourner la carte, « je savais » / « à revoir » ;
   • 🥇 Médailles par thème et 🎓 diplôme à imprimer.
   La partie « logique » est pure et testée avec Node (tests/v69.test.js) ; l'interface est branchée plus bas.
   ============================================================================= */
var QV69 = (function () {
  "use strict";
  var DAY = 86400000;
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  function hash32(str) { var h = 2166136261, i; str = String(str); for (i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function int(v, lo, hi) { v = parseInt(v, 10); if (!(v >= lo)) return lo; return v > hi ? hi : v; }
  function shuffle(arr, rnd) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* copie d'une question avec ses réponses mélangées (la bonne réponse suit) */
  function shuffled(q, rnd) {
    var order = shuffle([0, 1, 2, 3].slice(0, (q.answers || []).length), rnd);
    return { question: q.question, category: q.category, difficulty: q.difficulty, answers: order.map(function (k) { return q.answers[k]; }), correct: order.indexOf(q.correct), correction: typeof q.correction === "string" ? q.correction : "" };
  }

  /* ------------------------------------------------------------------ ⚔️ défi à un ami ----------------------- */
  var B36 = "abcdefghijklmnopqrstuvwxyz0123456789";
  function newSeed(rnd) { var s = "", i; for (i = 0; i < 6; i++) s += B36.charAt(Math.floor(rnd() * 36) % 36); return s; }
  function checksum(set) { return hash32((set || []).map(function (q) { return q.question; }).join("\n")).toString(36).slice(-3); }
  /* prénom : sans caractère de contrôle ni de syntaxe d'adresse, 16 caractères au plus (émojis comptés pour un) */
  function cleanName(s) { s = String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>"'&\\|#%?=;]/g, "").replace(/\s+/g, " ").trim(); return Array.from(s).slice(0, 16).join(""); }
  function defiLink(base, d) {
    return String(base) + "?defi=" + d.seed + "&n=" + encodeURIComponent(cleanName(d.name) || "Un ami") + "&s=" + int(d.score, 0, 99999) + "&c=" + String(d.check || "").replace(/[^a-z0-9]/g, "").slice(0, 3);
  }
  function parseDefi(search) {
    search = String(search || ""); var m = /[?&]defi=([a-z0-9]{4,12})(?=&|#|$)/.exec(search); if (!m) return null;
    function get(k) { var r = new RegExp("[?&]" + k + "=([^&#]*)").exec(search); if (!r) return ""; try { return decodeURIComponent(r[1].replace(/\+/g, " ")); } catch (e) { return ""; } }
    var sc = get("s"), c = get("c");
    return { seed: m[1], name: cleanName(get("n")) || "Un ami", score: /^\d{1,5}$/.test(sc) ? parseInt(sc, 10) : null, check: /^[a-z0-9]{1,3}$/.test(c) ? c : "" };
  }
  function compare(mine, theirs) { if (theirs == null) return { verdict: "solo", diff: 0 }; var d = (mine || 0) - theirs; return { verdict: d > 0 ? "win" : d < 0 ? "lose" : "tie", diff: Math.abs(d) }; }
  function defiText(o) {
    var head = o.rematch ? "⚔️ J’ai relevé ton défi sur « Qui suis-je ? » !" : "⚔️ Je te défie sur « Qui suis-je ? » !";
    return head + "\n🎯 " + o.name + " : " + o.score + " pts (" + o.correct + "/" + o.total + ")" + (o.vs ? "\n" + o.vs : "") + "\nMêmes 10 questions pour toi : bats mon score !" + (o.url ? "\n" + o.url : "");
  }

  /* ------------------------------------------------------------------ ⚡ sprint Vrai/Faux ------------------------ */
  var SPRINT = { time: 60, penalty: 4, wrongPts: 10 };
  var BAD_ANS = /^(toutes?\b|tous\b|aucune?\b|aucun\b|les deux\b|ni\b|tout\b|rien\b|a et b|b et c|les trois)/i;
  function sprintUsable(q) { return (q.answers || []).every(function (a) { return typeof a === "string" && !BAD_ANS.test(a.trim()); }); }
  function sprintDeck(all, ok, rnd, n) {
    var pool = (all || []).filter(function (q) { return ok(q) && sprintUsable(q); }).sort(function (a, b) { return cmp(a.category + "|" + a.question, b.category + "|" + b.question); });
    pool = shuffle(pool, rnd).slice(0, Math.max(1, n || 120));
    var run = 0, last = null;
    return pool.map(function (q) {
      var t = rnd() < 0.5; if (run >= 3 && t === last) t = !t;
      run = t === last ? run + 1 : 1; last = t;
      var right = q.answers[q.correct], wrong = shuffle(q.answers.filter(function (a, i) { return i !== q.correct; }), rnd)[0];
      return { question: q.question, category: q.category, difficulty: q.difficulty, truth: t, shown: t ? right : wrong, answer: right, correction: typeof q.correction === "string" ? q.correction : "", ref: { category: q.category, question: q.question } };
    });
  }
  function sprintNew() { return { score: 0, combo: 0, bestCombo: 0, right: 0, wrong: 0, delta: 0, penalty: 0 }; }
  function sprintStep(st, ok) {
    var s = Object.assign({}, st);
    if (ok) { s.combo++; s.right++; s.bestCombo = Math.max(s.bestCombo, s.combo); s.delta = 10 + 2 * Math.min(s.combo, 10); s.score += s.delta; s.penalty = 0; }
    else { s.combo = 0; s.wrong++; s.delta = -Math.min(s.score, SPRINT.wrongPts); s.score += s.delta; s.penalty = SPRINT.penalty; }
    return s;
  }
  var RANKS = [[0, "Tortue 🐢"], [100, "Lapin 🐇"], [250, "Gazelle 🦌"], [400, "Guépard 🐆"], [600, "Faucon 🦅"], [800, "Éclair ⚡"], [1000, "Légende 🌟"]];
  function rankOf(score) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if ((score || 0) >= x[0]) r = x[1]; }); return r; }
  function sprintRecord(store, st) {
    store = store && typeof store === "object" ? store : {};
    var best = int(store.best, 0, 1e6), rec = st.score > best;
    return { record: rec, store: { best: Math.max(best, st.score), games: int(store.games, 0, 1e6) + 1, bestCombo: Math.max(int(store.bestCombo, 0, 1e6), st.bestCombo), right: int(store.right, 0, 1e9) + st.right, wrong: int(store.wrong, 0, 1e9) + st.wrong } };
  }
  function sprintText(st, url) {
    var n = st.right + st.wrong;
    return "⚡ Sprint Vrai/Faux — Qui suis-je ?\n🏁 " + st.score + " pts · " + st.right + "/" + n + " · 🔥 combo " + st.bestCombo + " · " + rankOf(st.score) + (url ? "\n" + url : "");
  }

  /* ------------------------------------------------------------------ 🧠 révision espacée (Leitner) ------------ */
  var BOX = [0, 1, 3, 7, 21], MAXI = 400;
  function revKey(q) { return "~" + String(q.category || "") + "§" + String(q.question || ""); }
  function revClean(store) {
    var out = { items: {}, mastered: 0 }; if (!store || typeof store !== "object") return out;
    out.mastered = int(store.mastered, 0, 1e9);
    var src = store.items && typeof store.items === "object" ? store.items : {};
    Object.keys(src).forEach(function (k) {
      var it = src[k]; if (k.charAt(0) !== "~" || !it || typeof it !== "object" || typeof it.q !== "string" || typeof it.c !== "string") return;
      out.items[k] = { c: it.c.slice(0, 120), q: it.q.slice(0, 220), b: int(it.b, 0, BOX.length - 1), due: Number(it.due) > 0 ? Number(it.due) : 0, w: int(it.w, 1, 999), t: Number(it.t) > 0 ? Number(it.t) : 0 };
    });
    return out;
  }
  function revCap(store) {
    var ks = Object.keys(store.items); if (ks.length <= MAXI) return;
    ks.sort(function (a, b) { var x = store.items[a], y = store.items[b]; return (y.b - x.b) || (x.t - y.t); });
    ks.slice(0, ks.length - MAXI).forEach(function (k) { delete store.items[k]; });
  }
  function revRecord(store, q, ok, now) {
    store = revClean(store); if (!q || typeof q.question !== "string" || !q.question) return store;
    var k = revKey(q), it = store.items[k];
    if (!ok) { store.items[k] = { c: String(q.category || "").slice(0, 120), q: q.question.slice(0, 220), b: 0, due: now, w: Math.min(999, ((it && it.w) || 0) + 1), t: now }; revCap(store); return store; }
    if (!it) return store;
    var nb = it.b + 1;
    if (nb >= BOX.length) { delete store.items[k]; store.mastered++; } else { it.b = nb; it.due = now + BOX[nb] * DAY; it.t = now; }
    return store;
  }
  function revDue(store, now, n) {
    store = revClean(store); var out = [];
    Object.keys(store.items).forEach(function (k) { var it = store.items[k]; if (it.due <= now) out.push({ key: k, item: it }); });
    out.sort(function (a, b) { return (a.item.b - b.item.b) || (a.item.due - b.item.due) || cmp(a.key, b.key); });
    return n ? out.slice(0, n) : out;
  }
  function revCounts(store, now) { store = revClean(store); return { total: Object.keys(store.items).length, due: revDue(store, now).length, mastered: store.mastered }; }
  /* questions prêtes à jouer pour les éléments dus ; lookup(key) renvoie la question d'origine ou null */
  function revQuestions(store, now, n, lookup, rnd) {
    var out = [];
    revDue(store, now).forEach(function (d) { if (out.length >= (n || 10)) return; var q = lookup(d.key); if (q) out.push(shuffled(q, rnd)); });
    return out;
  }
  function revNext(store, now) { // prochaine échéance (pour dire « reviens demain »)
    var t = 0; Object.keys(revClean(store).items).forEach(function (k) { var d = store.items[k].due; if (d > now && (!t || d < t)) t = d; }); return t;
  }

  /* ------------------------------------------------------------------ 🥇 médailles et 🎓 diplôme --------------- */
  var MEDAL_ICON = ["", "🥉", "🥈", "🥇"], MEDAL_NAME = ["", "bronze", "argent", "or"];
  function medalRank(correct, total) { if (!(total >= 5)) return 0; var r = correct / total; return r >= 1 ? 3 : r >= 0.8 ? 2 : r >= 0.5 ? 1 : 0; }
  /* 🎓 certifications : 5 niveaux par thème, à 2, 4, 6, 8 et 10 bonnes réponses sur 10 (au moins 5 questions jouées) */
  var CERT = [
    { lv: 0, icon: "⬜", name: "Pas encore certifié", need: 0 }, { lv: 1, icon: "🌱", name: "Initié", need: 2 }, { lv: 2, icon: "📗", name: "Apprenti", need: 4 },
    { lv: 3, icon: "🎯", name: "Confirmé", need: 6 }, { lv: 4, icon: "🎓", name: "Expert", need: 8 }, { lv: 5, icon: "👑", name: "Grand Maître", need: 10 }
  ];
  /* le niveau suit le pourcentage de bonnes réponses (20 %, 40 %, 60 %, 80 %, 100 %) ; Expert et Grand Maître demandent au moins 10 questions */
  function certLevel(correct, total) {
    total = Number(total) || 0; correct = Number(correct) || 0; if (total < 5 || correct <= 0) return 0;
    var lv = Math.max(0, Math.min(5, Math.floor(Math.min(1, correct / total) * 5 + 1e-9))); return total < 10 ? Math.min(lv, 3) : lv;
  }
  function needFor(lv, total) { return Math.ceil((Number(total) || 0) * lv / 5 - 1e-9); }
  /* nombre de questions d'un entraînement : 5, 10, … 50 ou « toutes » les questions du thème (300 au plus) */
  var LENS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
  function lenClean(v) { if (v === "all") return "all"; v = parseInt(v, 10); return LENS.indexOf(v) >= 0 ? v : 10; }
  function lenCount(len, playable) { playable = Math.max(0, parseInt(playable, 10) || 0); len = lenClean(len); return len === "all" ? Math.min(playable, 300) : Math.min(len, playable); }
  /* résultats d'une partie, regroupés par thème (clés préfixées : un nom de thème ne peut pas viser __proto__) */
  /* la « question impossible » de fin de partie est un bonus : elle ne compte ni dans le pourcentage ni dans les thèmes */
  function counted(r) { return !!(r && r.q && !r.q.impossible); }
  function groupRounds(rs) {
    var by = {}, out = [];
    (rs || []).forEach(function (r) {
      var c = counted(r) && typeof r.q.category === "string" ? r.q.category : ""; if (!c) return;
      var g = by["~" + c] || (by["~" + c] = { cat: c, correct: 0, total: 0 }); g.total++;
      if (typeof r.mine === "number" && r.mine >= 0 && r.mine === r.correct) g.correct++;
    });
    Object.keys(by).forEach(function (k) { out.push(by[k]); });
    return out;
  }
  function gameStats(rs) {
    var good = 0, total = 0;
    (rs || []).forEach(function (r) { if (!counted(r)) return; total++; if (typeof r.mine === "number" && r.mine >= 0 && r.mine === r.correct) good++; });
    return { correct: good, total: total, pct: total ? Math.round(100 * good / total) : 0 };
  }
  /* grade global : 1 point par niveau de thème (au plus 5 par thème) */
  var GRADES = [[0, "🔰", "Débutant"], [6, "🌱", "Initié"], [20, "📗", "Apprenti"], [50, "🎯", "Confirmé"], [100, "🎓", "Expert"], [200, "🏅", "Maître"], [400, "👑", "Grand Maître"], [800, "🌟", "Légende vivante"]];
  function gradeFor(points) {
    points = Math.max(0, Number(points) || 0); var i = 0; while (i + 1 < GRADES.length && points >= GRADES[i + 1][0]) i++;
    var g = GRADES[i], n = GRADES[i + 1] || null;
    return { idx: i, icon: g[1], name: g[2], min: g[0], next: n ? { icon: n[1], name: n[2], min: n[0] } : null, pct: n ? Math.round(100 * (points - g[0]) / (n[0] - g[0])) : 100 };
  }
  function masteryClean(store) {
    var out = { themes: {} }; if (!store || typeof store !== "object" || !store.themes || typeof store.themes !== "object") return out;
    Object.keys(store.themes).forEach(function (k) {
      var t = store.themes[k]; if (k.charAt(0) !== "~" || !t || typeof t !== "object") return;
      var best = int(t.best, 0, 999), tot = int(t.tot, 0, 999);
      out.themes[k] = { n: String(t.n || k.slice(1)).slice(0, 120), m: int(t.m, 0, 3), best: best, tot: tot, plays: int(t.plays, 0, 99999), t: Number(t.t) || 0, lv: Math.max(int(t.lv, 0, 5), certLevel(best, tot)), bt: Number(t.bt) || Number(t.t) || 0 };
    });
    return out;
  }
  function masteryRecord(store, theme, correct, total, now) {
    store = masteryClean(store); var k = "~" + theme, prev = store.themes[k] || { n: theme, m: 0, best: 0, tot: 0, plays: 0, t: 0, lv: 0, bt: 0 }, rank = medalRank(correct, total), run = certLevel(correct, total);
    var ratio = total ? correct / total : 0, pr = prev.tot ? prev.best / prev.tot : -1, pl = certLevel(prev.best, prev.tot);
    var better = run > pl || (run === pl && (ratio > pr || (ratio === pr && total > prev.tot)));
    store.themes[k] = { n: theme, m: Math.max(prev.m, rank), best: better ? correct : prev.best, tot: better ? total : prev.tot, plays: prev.plays + 1, t: now, lv: Math.max(prev.lv, run), bt: better ? now : prev.bt };
    return { store: store, rank: rank, isNew: rank > prev.m, top: store.themes[k].m, lv: store.themes[k].lv, run: run, prevLv: prev.lv, lvNew: run > prev.lv };
  }
  function certSummary(store, totalThemes) {
    store = masteryClean(store); var c = [0, 0, 0, 0, 0, 0], pts = 0;
    Object.keys(store.themes).forEach(function (k) { var l = store.themes[k].lv; c[l]++; pts += l; });
    return { counts: c, points: pts, certified: c[1] + c[2] + c[3] + c[4] + c[5], masters: c[5], total: totalThemes || 0, max: 5 * (totalThemes || 0), grade: gradeFor(pts) };
  }
  function certText(label, correct, total, lv, url) {
    return "🎓 Certification « " + CERT[lv].name + " » " + CERT[lv].icon + " — " + label + "\n🎯 " + correct + "/" + total + " sur « Qui suis-je ? » 🕵️\nEt toi, quel niveau ?" + (url ? "\n" + url : "");
  }
  function masterySummary(store, totalThemes) {
    store = masteryClean(store); var c = [0, 0, 0, 0];
    Object.keys(store.themes).forEach(function (k) { c[store.themes[k].m]++; });
    return { bronze: c[1], silver: c[2], gold: c[3], any: c[1] + c[2] + c[3], total: totalThemes || 0 };
  }
  function diplomaOk(correct, total) { return total >= 5 && correct / total >= 0.8; }
  function mention(correct, total) { var r = total ? correct / total : 0; return r >= 1 ? "Félicitations du jury" : r >= 0.9 ? "Très bien" : "Bien"; }
  function diplomaFile(theme, kind) { return (kind === "certificat" ? "certificat-" : "diplome-") + String(theme).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) + ".png"; }

  var api = {
    hash32: hash32, shuffled: shuffled, newSeed: newSeed, checksum: checksum, cleanName: cleanName, defiLink: defiLink, parseDefi: parseDefi, compare: compare, defiText: defiText,
    SPRINT: SPRINT, sprintDeck: sprintDeck, sprintNew: sprintNew, sprintStep: sprintStep, sprintRecord: sprintRecord, sprintText: sprintText, rankOf: rankOf, RANKS: RANKS,
    BOX: BOX, MAXI: MAXI, revKey: revKey, revClean: revClean, revRecord: revRecord, revDue: revDue, revCounts: revCounts, revQuestions: revQuestions, revNext: revNext,
    MEDAL_ICON: MEDAL_ICON, MEDAL_NAME: MEDAL_NAME, medalRank: medalRank, masteryClean: masteryClean, masteryRecord: masteryRecord, masterySummary: masterySummary,
    diplomaOk: diplomaOk, mention: mention, diplomaFile: diplomaFile,
    CERT: CERT, GRADES: GRADES, certLevel: certLevel, gradeFor: gradeFor, certSummary: certSummary, certText: certText,
    needFor: needFor, LENS: LENS, lenClean: lenClean, lenCount: lenCount, groupRounds: groupRounds, gameStats: gameStats
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined") return api;
  window.QV69 = api;

  /* ================================================================== interface ================================= */
  var $ = function (id) { return document.getElementById(id); };
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : def; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var K_REV = "quizV69Review", K_MAS = "quizV69Mastery", K_SPR = "quizV69Sprint", rnd = Math.random;
  function toast(t) { try { if (window.V66 && window.V66.toast) window.V66.toast(t); } catch (e) {} }
  function ok(q) { return window.QV66 ? window.QV66.eligible(q) : false; }
  function allQ() { try { return typeof QUESTIONS !== "undefined" ? QUESTIONS : []; } catch (e) { return []; } }
  function base() { return window.__v69Base || location.href.split(/[?#]/)[0]; }
  function closeMenu() { try { if (window.V67) window.V67.close(); } catch (e) {} }
  function profileName() {
    try { var p = JSON.parse(localStorage.getItem("quizV65Profile") || "null"); if (p && typeof p.name === "string" && p.name) return cleanName(p.name); } catch (e) {}
    return cleanName(($("hostName") && $("hostName").value) || ($("joinName") && $("joinName").value) || "");
  }
  function copy(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { try { window.prompt("Copie ceci :", text); } catch (e) {} });
    else { try { window.prompt("Copie ceci :", text); } catch (e) {} }
  }
  function share(text) { if (window.V66 && window.V66.shareText) window.V66.shareText(text); else copy(text, "✅ Copié"); }
  function sound(good) { try { if (typeof soundEnabled === "undefined" || soundEnabled) { if (good && typeof soundCorrect === "function") soundCorrect(); else if (!good && typeof soundWrong === "function") soundWrong(); } } catch (e) {} }
  function modal(id, label) { var m = $(id); if (m) return m; m = mk("div", "modal"); m.id = id; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", label); document.body.appendChild(m); return m; }
  function shell(id, label, inner, dismiss) { var m = modal(id, label); m.innerHTML = '<div class="modal-box v66-box v66-daily v69-box">' + inner + "</div>"; m.classList.add("show"); m.onclick = function (e) { if (e.target === m && dismiss !== false) closeModal(id); }; return m; }
  function closeModal(id) { var m = $(id); if (m) m.classList.remove("show"); }
  function onClick(id, fn) { var e = $(id); if (e) e.addEventListener("click", fn); }
  function actions(list) { return '<div class="v66-actions">' + list.map(function (a) { return '<button type="button" class="btn ' + (a[2] || "btn-secondary") + '" id="' + a[0] + '">' + a[1] + "</button>"; }).join("") + "</div>"; }
  function tiles(arr) { return '<div class="v66-tiles v66-tiles3">' + arr.map(function (t) { return '<div class="v66-tile"><span>' + t[0] + "</span><b>" + esc(t[1]) + "</b><small>" + esc(t[2]) + "</small></div>"; }).join("") + "</div>"; }
  function labelOf(n) { return window.QV67 ? window.QV67.labelOf(n) : String(n); }

  /* ---------------------------------------------------------------- 🧠 stockage de la révision ---------------- */
  function revLoad() { return revClean(load(K_REV, null)); }
  function revSave(s) { save(K_REV, s); }
  var lookupCache = null;
  function lookup(key) {
    var n = allQ().length;
    if (!lookupCache || lookupCache.n !== n) { var m = Object.create(null); allQ().forEach(function (q) { if (ok(q)) m[revKey(q)] = q; }); lookupCache = { n: n, m: m }; }
    return lookupCache.m[key] || null;
  }
  function counts() { return revCounts(revLoad(), Date.now()); }
  /* chaque réponse donnée dans le moteur V66 (défi du jour, entraînement, défi ami, révision) nourrit la révision espacée */
  document.addEventListener("quizV66Answer", function (e) {
    try { var d = e.detail; if (!d || !d.q) return; revSave(revRecord(revLoad(), d.q, d.res === "ok", Date.now())); refreshHome(); } catch (err) {}
  });
  /* parties à plusieurs : les questions ratées de la partie entrent aussi dans la révision */
  var lastRounds = "";
  function onResults() {
    try {
      var L = window.V62Learn; if (!L || !L.rounds) return; var rs = L.rounds(); if (!rs.length) return;
      var sig = String(typeof roomCode !== "undefined" ? roomCode : "") + "|" + rs.map(function (r) { return r.n + ":" + r.q.question; }).join("§"); if (sig === lastRounds) return; lastRounds = sig; gameTs = Date.now();
      var s = revLoad(), added = 0, now = Date.now();
      rs.forEach(function (r) {
        if (!r.q) return; var ref = { category: r.q.category, question: r.q.question }; if (!lookup(revKey(ref))) return;
        var good = r.mine === r.correct; s = revRecord(s, ref, good, now); if (!good) added++;
      });
      revSave(s); if (added) toast("🧠 " + added + " question" + (added > 1 ? "s" : "") + " à revoir ajoutée" + (added > 1 ? "s" : "") + " à ta révision espacée"); refreshHome();
      GAMECERTS = recordGameThemes(rs);
      if (GAMECERTS.length) setTimeout(function () { toast("🎓 " + GAMECERTS.length + " nouvelle" + (GAMECERTS.length > 1 ? "s" : "") + " certification" + (GAMECERTS.length > 1 ? "s" : "") + " : " + CERT[GAMECERTS[0].lv].icon + " " + labelOf(GAMECERTS[0].cat)); }, 600);
      renderGameCert();
    } catch (e) {}
  }
  var baseResults = showResults;
  showResults = function () { var r = baseResults.apply(this, arguments); setTimeout(onResults, 1100); return r; };

  /* ---------------------------------------------------------------- ⚔️ défi à un ami -------------------------- */
  var DF = null;
  function defiSet(seed) { return window.QV66 ? window.QV66.dailySet(window.V66 && window.V66.pool ? window.V66.pool() : allQ(), "defi-" + seed) : []; }
  function openDefi(link) {
    closeMenu(); DF = { seed: link ? link.seed : "", from: link || null };
    var stale = false;
    if (link && link.check) { var set = defiSet(link.seed); stale = set.length < 10 || checksum(set) !== link.check; }
    var head = link
      ? "<h2>⚔️ " + esc(link.name) + " te défie !</h2><p class=\"subtitle\">" + (link.score != null ? "Score à battre : <b>" + link.score + " pts</b><br>" : "") + "Les mêmes 10 questions que lui, 20 secondes chacune.</p>"
      : "<h2>⚔️ Défier un ami</h2><p class=\"subtitle\">Joue 10 questions, puis envoie ton score par <b>lien ou QR code</b> : ton ami reçoit les <b>mêmes questions</b> et doit te battre. Sans serveur, sans compte.</p>";
    if (stale) {
      shell("v69DefiModal", "Défi à un ami", head + '<p class="v69-warn">⚠️ Ton jeu n’est pas à jour : tes questions ne seraient pas les mêmes. Recharge la page pour récupérer la dernière version.</p>' + actions([["v69DefiReload", "🔄 Recharger le jeu", "btn-primary"], ["v69DefiX", "Plus tard"]]));
      onClick("v69DefiReload", function () { try { location.reload(); } catch (e) {} }); onClick("v69DefiX", function () { closeModal("v69DefiModal"); }); return;
    }
    shell("v69DefiModal", "Défi à un ami", head + '<label class="v69-lbl">Ton prénom<input id="v69DefiName" type="text" maxlength="16" autocomplete="nickname" value="' + esc(profileName()) + '" placeholder="Ton prénom"></label>'
      + actions([["v69DefiGo", link ? "🔥 Relever le défi" : "▶️ Jouer et défier", "btn-primary"], ["v69DefiX", link ? "Plus tard" : "Fermer"]]));
    onClick("v69DefiGo", startDefi); onClick("v69DefiX", function () { closeModal("v69DefiModal"); });
    setTimeout(function () { try { $("v69DefiGo").focus(); } catch (e) {} }, 40);
  }
  function startDefi() {
    var name = cleanName($("v69DefiName") ? $("v69DefiName").value : "") || "Un ami", seed = DF.seed || newSeed(rnd), set = defiSet(seed);
    if (set.length < 10 || !window.V66) { toast("Impossible de préparer le défi pour l’instant."); return; }
    var check = checksum(set); if (DF.from && DF.from.check && DF.from.check !== check) { openDefi(DF.from); return; }
    closeModal("v69DefiModal");
    var from = DF.from;
    window.V66.startSet(set, "Défi " + (from ? from.name : "ami"), { kind: "defi", finish: function (r, info) { return defiFinish(r, info, seed, check, name, from); } });
  }
  function defiFinish(r, info, seed, check, name, from) {
    var link = defiLink(base(), { seed: seed, name: name, score: r.score, check: check }), vs = "", html = "";
    if (from && from.score != null) {
      var c = compare(r.score, from.score);
      vs = c.verdict === "win" ? "🏆 J’ai battu " + from.name + " de " + c.diff + " pts" : c.verdict === "lose" ? "😅 " + from.name + " garde " + c.diff + " pts d’avance" : "🤝 Égalité parfaite avec " + from.name;
      html += '<p class="v69-verdict ' + c.verdict + '">' + esc(vs) + " <small>(score à battre : " + from.score + ")</small></p>";
    }
    html += '<div class="v69-row"><button type="button" class="btn btn-secondary" id="v69DefiQr">📱 QR du défi</button><button type="button" class="btn btn-secondary" id="v69DefiCopy">📋 Copier le lien</button></div><div id="v69DefiQrBox" class="v69-qrbox" hidden></div>';
    return {
      title: "⚔️ Défi terminé !", subtitle: from ? "Contre " + from.name : "Défi prêt à envoyer", note: "Ton ami joue exactement les mêmes 10 questions.", html: html,
      share: defiText({ name: name, score: r.score, correct: info.correct, total: info.total, url: link, rematch: !!from, vs: vs }), shareLabel: from ? "⚔️ Envoyer ma revanche" : "⚔️ Envoyer le défi",
      bind: function (m) {
        m.querySelector("#v69DefiCopy").addEventListener("click", function () { copy(link, "✅ Lien du défi copié"); });
        m.querySelector("#v69DefiQr").addEventListener("click", function () {
          var box = m.querySelector("#v69DefiQrBox"); if (!box.hidden) { box.hidden = true; return; }
          var svg = ""; try { svg = window.QQr ? window.QQr.toSVG(link, { label: "QR code du défi" }) : ""; } catch (e) {}
          box.innerHTML = svg ? '<div class="v67-qr">' + svg + "</div><small>Ton ami scanne ce code avec l’appareil photo.</small>" : "<small>Le lien est trop long pour un QR code : utilise « Copier le lien ».</small>"; box.hidden = false;
        });
      }
    };
  }
  function bootDefiLink() {
    var d = parseDefi(location.search); if (!d) return;
    setTimeout(function () {
      openDefi(d);
      try { var u = new URLSearchParams(location.search); ["defi", "n", "s", "c"].forEach(function (k) { u.delete(k); }); var qs = u.toString(); history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash); } catch (e) {}
    }, 900);
  }

  /* ---------------------------------------------------------------- ⚡ sprint Vrai/Faux ----------------------- */
  var SP = null;
  function sprintStore() { return load(K_SPR, {}); }
  function openSprint() {
    closeMenu(); var s = sprintStore();
    shell("v69SprintModal", "Sprint Vrai ou Faux", '<h2>⚡ Sprint Vrai / Faux</h2><p class="subtitle">60 secondes. Une réponse est proposée : est-ce <b>Vrai</b> ou <b>Faux</b> ? Bonne réponse = points + combo. Erreur = −10 pts et −4 secondes.</p>'
      + tiles([["🏆", String(s.best || 0), "record"], ["🎮", String(s.games || 0), "parties"], ["🔥", String(s.bestCombo || 0), "meilleur combo"]])
      + '<p class="v69-hint">⌨️ ← Faux · → Vrai (ou F / V). Sur téléphone : les boutons ou balayer la carte.</p>' + actions([["v69SpGo", "▶️ C’est parti !", "btn-primary"], ["v69SpX", "Fermer"]]));
    onClick("v69SpGo", startSprint); onClick("v69SpX", function () { closeModal("v69SprintModal"); });
    setTimeout(function () { try { $("v69SpGo").focus(); } catch (e) {} }, 40);
  }
  function startSprint() {
    var deck = sprintDeck(allQ(), ok, rnd, 150); if (deck.length < 20) { toast("Pas assez de questions pour le sprint."); return; }
    SP = { deck: deck, i: 0, st: sprintNew(), deadline: Date.now() + SPRINT.time * 1000, wrong: [], running: true, timer: 0 };
    shell("v69SprintModal", "Sprint Vrai ou Faux", '<div class="v66-qhead"><span id="v69SpT">⏱️ 60</span><span id="v69SpS">0 pts</span><span id="v69SpC">🔥 0</span><button type="button" class="v66-quit" id="v69SpQuit" aria-label="Arrêter le sprint">✕</button></div><div class="v66-tbar"><i id="v69SpBar" style="width:100%"></i></div>'
      + '<div class="v69-card" id="v69SpCard"><div class="v66-chip" id="v69SpChip"></div><h3 class="v66-q" id="v69SpQ"></h3><div class="v69-prop"><small>Réponse proposée</small><b id="v69SpA"></b></div><span class="v69-float" id="v69SpFloat" aria-hidden="true"></span></div>'
      + '<div class="v69-vf"><button type="button" class="btn v69-no" id="v69SpNo">❌ Faux <kbd>←</kbd></button><button type="button" class="btn v69-yes" id="v69SpYes">✅ Vrai <kbd>→</kbd></button></div>', false);
    onClick("v69SpNo", function () { sprintAnswer(false); }); onClick("v69SpYes", function () { sprintAnswer(true); });
    onClick("v69SpQuit", function () { if (SP && SP.running) endSprint(true); });
    var card = $("v69SpCard"), x0 = null; card.addEventListener("touchstart", function (e) { x0 = e.changedTouches[0].clientX; }, { passive: true });
    card.addEventListener("touchend", function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 55) sprintAnswer(dx > 0); }, { passive: true });
    document.addEventListener("keydown", sprintKey); showStatement(); SP.timer = setInterval(sprintTick, 100);
  }
  function sprintKey(e) {
    if (!SP || !SP.running) return; var k = e.key;
    if (k === "ArrowLeft" || k === "f" || k === "F") { e.preventDefault(); sprintAnswer(false); }
    else if (k === "ArrowRight" || k === "v" || k === "V" || k === "t" || k === "T") { e.preventDefault(); sprintAnswer(true); }
    else if (k === "Escape") e.preventDefault();
  }
  function showStatement() {
    var c = SP.deck[SP.i]; $("v69SpChip").textContent = c.category + " · " + c.difficulty; $("v69SpQ").textContent = c.question; $("v69SpA").textContent = c.shown;
  }
  function hud() {
    var left = Math.max(0, (SP.deadline - Date.now()) / 1000);
    $("v69SpT").textContent = "⏱️ " + Math.ceil(left); $("v69SpBar").style.width = Math.min(100, left * 100 / SPRINT.time) + "%"; $("v69SpS").textContent = SP.st.score + " pts"; $("v69SpC").textContent = "🔥 " + SP.st.combo;
    return left;
  }
  function sprintTick() { if (!SP || !SP.running) return; if (hud() <= 0) endSprint(false); }
  function sprintAnswer(v) {
    if (!SP || !SP.running) return; var c = SP.deck[SP.i], good = v === c.truth;
    SP.st = sprintStep(SP.st, good); if (!good) { SP.deadline -= SP.st.penalty * 1000; SP.wrong.push(c); }
    revSave(revRecord(revLoad(), c.ref, good, Date.now())); sound(good);
    var card = $("v69SpCard"), fl = $("v69SpFloat");
    card.classList.remove("ok", "ko"); void card.offsetWidth; card.classList.add(good ? "ok" : "ko");
    fl.textContent = good ? "+" + SP.st.delta : (SP.st.delta ? SP.st.delta + " · " : "") + "−" + SPRINT.penalty + " s"; fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go");
    SP.i++; if (SP.i >= SP.deck.length || hud() <= 0) { endSprint(false); return; } showStatement(); hud();
  }
  function endSprint() {
    if (!SP || !SP.running) return; SP.running = false; clearInterval(SP.timer); document.removeEventListener("keydown", sprintKey);
    var st = SP.st, rec = sprintRecord(sprintStore(), st), wrong = SP.wrong.slice(0, 6), n = st.right + st.wrong; save(K_SPR, rec.store); refreshHome();
    var text = sprintText(st, base().indexOf("http") === 0 ? base() : "");
    shell("v69SprintModal", "Sprint terminé", "<h2>⚡ Sprint terminé !</h2>" + '<div class="v66-done"><div class="v69-big">' + st.score + " pts</div><b>" + esc(rankOf(st.score)) + "</b>" + (rec.record ? '<p class="v69-record">🏆 Nouveau record !</p>' : '<p class="subtitle">Record : ' + rec.store.best + " pts</p>") + "</div>"
      + tiles([["✅", st.right + "/" + n, "bonnes réponses"], ["🔥", String(st.bestCombo), "combo max"], ["🎯", n ? Math.round(100 * st.right / n) + " %" : "—", "précision"]])
      + (wrong.length ? '<div class="v69-errs"><h3>À retenir</h3><ul>' + wrong.map(function (c) { return "<li><span>" + esc(c.question) + "</span><b>✅ " + esc(c.answer) + "</b></li>"; }).join("") + '</ul><p class="v69-hint">Ces questions sont ajoutées à ta révision espacée 🧠</p></div>' : "")
      + actions([["v69SpShare", "📤 Partager mon score", "btn-primary"], ["v69SpAgain", "🔁 Rejouer"], ["v69SpX", "Fermer"]]));
    onClick("v69SpShare", function () { share(text); }); onClick("v69SpAgain", startSprint); onClick("v69SpX", function () { closeModal("v69SprintModal"); });
  }

  /* ---------------------------------------------------------------- 🧠 révision espacée ----------------------- */
  function whenText(t) { var d = Math.ceil((t - Date.now()) / DAY); return d <= 1 ? "demain" : "dans " + d + " jours"; }
  function openReview() {
    closeMenu(); var s = revLoad(), c = revCounts(s, Date.now()), next = revNext(s, Date.now());
    var body = "<h2>🧠 Révision espacée</h2><p class=\"subtitle\">Tes erreurs reviennent après <b>1, 3, 7 puis 21 jours</b> : c’est la méthode qui fait vraiment retenir.</p>"
      + tiles([["📌", String(c.due), "à réviser"], ["📚", String(c.total), "en cours"], ["🎓", String(c.mastered), "maîtrisées"]]);
    if (c.due) body += actions([["v69RevGo", "▶️ Réviser (" + Math.min(c.due, 10) + " question" + (c.due > 1 ? "s" : "") + ")", "btn-primary"], ["v69RevCards", "🃏 En fiches"], ["v69RevX", "Fermer"]]);
    else body += '<p class="subtitle">' + (c.total ? "Rien à réviser maintenant. Prochaine révision " + whenText(next) + "." : "Rien à réviser pour l’instant : tes erreurs (parties, défis, sprint, fiches) apparaîtront ici toutes seules.") + "</p>" + actions([["v69RevRand", "🃏 Fiches d’un thème au hasard", "btn-primary"], ["v69RevX", "Fermer"]]);
    shell("v69RevModal", "Révision espacée", body);
    onClick("v69RevX", function () { closeModal("v69RevModal"); });
    onClick("v69RevGo", function () { closeModal("v69RevModal"); startReview(); });
    onClick("v69RevCards", function () { closeModal("v69RevModal"); openCards(null, "review"); });
    onClick("v69RevRand", function () { closeModal("v69RevModal"); randomCards(); });
  }
  function startReview() {
    var qs = revQuestions(revLoad(), Date.now(), 10, lookup, rnd);
    if (!qs.length) { openReview(); return; }
    window.V66.startSet(qs, "Révision espacée", { kind: "review", min: 1, finish: function (r, info) {
      var c = counts(); return { title: "🧠 Révision terminée !", subtitle: "", note: c.due ? "Il reste " + c.due + " question" + (c.due > 1 ? "s" : "") + " à réviser." : "Tout est à jour ! Les questions réussies reviennent plus tard, les ratées demain.",
        share: "🧠 Révision espacée — Qui suis-je ?\n🎯 " + info.correct + "/" + info.total + (base().indexOf("http") === 0 ? "\n" + base() : "") };
    } });
  }

  /* ---------------------------------------------------------------- 🃏 fiches de révision -------------------- */
  var CD = null;
  function randomTheme(minPlay) {
    if (!window.QV67) return null; var l = window.QV67.themes(allQ(), ok).filter(function (t) { return t.playable >= (minPlay || 10); }); return l.length ? l[Math.floor(rnd() * l.length)] : null;
  }
  function randomCards() { var t = randomTheme(10); if (t) openCards(t); else toast("Pas assez de questions pour des fiches."); }
  function openCards(t, mode) {
    closeMenu(); var deck, label;
    if (mode === "review") { deck = revQuestions(revLoad(), Date.now(), 15, lookup, rnd); label = "À revoir"; }
    else if (t && window.QV67) { deck = window.QV67.practiceSet(allQ(), t.name, ok, rnd, 12); label = t.label; }
    else { deck = []; label = ""; }
    if (deck.length < 3) { toast(mode === "review" ? "Pas assez de fiches à revoir." : "Pas assez de fiches pour ce thème."); return; }
    CD = { deck: deck, i: 0, known: 0, flip: false, label: label, theme: t || null, mode: mode || "" };
    document.addEventListener("keydown", cardsKey); renderCard();
  }
  function renderCard() {
    var q = CD.deck[CD.i], n = CD.deck.length;
    var back = CD.flip ? '<div class="v69-cardback"><div class="v69-good">✅ ' + esc(q.answers[q.correct]) + "</div>" + (q.correction ? "<p>💡 " + esc(q.correction) + "</p>" : "") + "</div>" : '<p class="v69-hint">Réfléchis, puis retourne la fiche.</p>';
    shell("v69CardsModal", "Fiches de révision", '<div class="v66-qhead"><span>🃏 ' + esc(CD.label) + " · " + (CD.i + 1) + "/" + n + '</span><button type="button" class="v66-quit" id="v69CdQuit" aria-label="Fermer les fiches">✕</button></div><div class="v66-tbar"><i style="width:' + Math.round(CD.i * 100 / n) + '%"></i></div>'
      + '<div class="v69-card v69-flash' + (CD.flip ? " flipped" : "") + '"><div class="v66-chip">' + esc(q.category) + " · " + esc(q.difficulty) + '</div><h3 class="v66-q">' + esc(q.question) + "</h3>" + back + "</div>"
      + (CD.flip ? '<div class="v69-vf"><button type="button" class="btn v69-no" id="v69CdNo">🔁 À revoir <kbd>←</kbd></button><button type="button" class="btn v69-yes" id="v69CdYes">✅ Je savais <kbd>→</kbd></button></div>' : actions([["v69CdFlip", "👀 Voir la réponse", "btn-primary"]])), false);
    onClick("v69CdQuit", closeCards); onClick("v69CdFlip", function () { CD.flip = true; renderCard(); });
    onClick("v69CdNo", function () { cardAnswer(false); }); onClick("v69CdYes", function () { cardAnswer(true); });
    setTimeout(function () { var b = $("v69CdFlip") || $("v69CdYes"); try { if (b) b.focus(); } catch (e) {} }, 30);
  }
  function cardsKey(e) {
    if (!CD) return; var k = e.key;
    if (!CD.flip && (k === " " || k === "Enter" || k === "ArrowDown")) { e.preventDefault(); CD.flip = true; renderCard(); }
    else if (CD.flip && k === "ArrowLeft") { e.preventDefault(); cardAnswer(false); }
    else if (CD.flip && k === "ArrowRight") { e.preventDefault(); cardAnswer(true); }
    else if (k === "Escape") { e.preventDefault(); closeCards(); }
  }
  function closeCards() { document.removeEventListener("keydown", cardsKey); CD = null; closeModal("v69CardsModal"); refreshHome(); }
  function cardAnswer(known) {
    var q = CD.deck[CD.i]; revSave(revRecord(revLoad(), q, known, Date.now())); if (known) CD.known++;
    CD.i++; CD.flip = false;
    if (CD.i >= CD.deck.length) return finishCards(); renderCard();
  }
  function finishCards() {
    var n = CD.deck.length, known = CD.known, c = counts(), theme = CD.theme, label = CD.label, mode = CD.mode;
    document.removeEventListener("keydown", cardsKey); CD = null;
    shell("v69CardsModal", "Fiches terminées", "<h2>🃏 Fiches terminées !</h2>" + '<div class="v66-done"><b>' + known + "/" + n + " je savais</b><p class=\"subtitle\">" + esc(label) + (n - known ? " · " + (n - known) + " à revoir ajoutée" + (n - known > 1 ? "s" : "") + " à ta révision 🧠" : " · sans faute !") + "</p></div>"
      + actions([["v69CdAgain", "🃏 Nouvelles fiches", "btn-primary"]].concat(c.due ? [["v69CdRev", "🧠 Réviser (" + c.due + ")"]] : [], [["v69CdX", "Fermer"]])), true);
    onClick("v69CdAgain", function () { closeModal("v69CardsModal"); if (mode === "review") openCards(null, "review"); else openCards(theme || randomTheme(10)); }); onClick("v69CdRev", function () { closeModal("v69CardsModal"); startReview(); }); onClick("v69CdX", function () { closeModal("v69CardsModal"); refreshHome(); });
  }

  /* ---------------------------------------------------------------- 🥇 médailles et 🎓 diplôme ---------------- */
  function medalWord(r) { return ["", "de bronze", "d’argent", "d’or"][r] || ""; }
  function ladder(lv, isNew, total) {
    total = total || 10;
    return '<div class="v69-ladder" role="list" aria-label="Niveaux de certification">' + CERT.slice(1).map(function (c) {
      return '<span role="listitem" class="' + (lv >= c.lv ? "on" : "") + (isNew && lv === c.lv ? " new" : "") + (total < 10 && c.lv >= 4 ? " cap" : "") + '"><i>' + c.icon + "</i><b>" + needFor(c.lv, total) + "/" + total + "</b><small>" + c.name + "</small></span>";
    }).join("") + "</div>";
  }
  function nextHint(lv, run, total) {
    var nx = CERT[lv + 1], t = total || 10;
    if (!nx) return "👑 Tu es Grand Maître de ce thème !";
    if (t < 10 && nx.lv >= 4) return "Pour " + nx.icon + " " + nx.name + ", joue au moins 10 questions.";
    return "Prochain niveau : " + nx.icon + " " + nx.name + " dès " + needFor(nx.lv, t) + "/" + t + "." + (t < 10 ? " (Expert et Grand Maître : au moins 10 questions.)" : "") + (run < lv ? " (Ton meilleur résultat est conservé.)" : "");
  }
  function themeOpts(t) {
    return { kind: "theme", theme: t.name, finish: function (r, info) {
      var g0 = gradeFor(certSummary(load(K_MAS, null), 0).points);
      var res = masteryRecord(load(K_MAS, null), t.name, info.correct, info.total, Date.now()); save(K_MAS, res.store);
      var g1 = gradeFor(certSummary(res.store, 0).points), html = "";
      if (res.rank) html += '<p class="v69-medal">' + MEDAL_ICON[res.rank] + " Médaille " + medalWord(res.rank) + (res.isNew ? " — nouvelle !" : "") + "</p>";
      if (res.isNew) toast(MEDAL_ICON[res.rank] + " Médaille " + medalWord(res.rank) + " : " + t.label);
      if (info.total >= 5) {
        var c = CERT[res.lv];
        html += '<div class="v69-cert"><p class="v69-certline">' + (res.lv ? "🎓 Certification : " + c.icon + " <b>" + c.name + "</b>" + (res.lvNew ? " — nouveau niveau !" : "") : "🎓 Pas encore certifié : il faut au moins 20 % de bonnes réponses") + "</p>" + ladder(res.lv, res.lvNew, info.total)
          + '<p class="v69-hint">' + nextHint(res.lv, res.run, info.total) + "</p></div>";
        if (res.lvNew) toast(c.icon + " Certification « " + c.name + " » : " + t.label);
        if (g1.idx > g0.idx) { html += '<p class="v69-medal">🎖️ Nouveau grade : ' + g1.icon + " " + g1.name + " !</p>"; setTimeout(function () { toast("🎖️ Nouveau grade : " + g1.icon + " " + g1.name); }, 1800); }
      }
      var cur = res.run;
      if (cur >= 1) html += '<div class="v69-dip"><input id="v69DipName" type="text" maxlength="20" placeholder="Ton prénom" value="' + esc(profileName()) + '" aria-label="Ton prénom pour le ' + (cur >= 4 ? "diplôme" : "certificat") + '"><button type="button" class="btn btn-secondary" id="v69DipBtn">' + (cur >= 4 ? "🎓 Mon diplôme" : "📜 Mon certificat") + "</button></div>"
        + (navigator.share ? '<div class="v69-dip v69-dip1"><button type="button" class="btn btn-secondary" id="v69DipShare">📤 Partager l’image</button></div>' : "");
      var url = /^https?:/.test(base()) ? base() : "";
      return { html: html, share: cur >= 1 ? certText(t.label, info.correct, info.total, cur, url) : undefined, shareLabel: cur >= 1 ? "🎓 Partager ma certification" : undefined,
        bind: function (m) {
          var nm = function () { return cleanName(m.querySelector("#v69DipName").value) || "Élève"; }, b = m.querySelector("#v69DipBtn"), sh = m.querySelector("#v69DipShare");
          if (b) b.addEventListener("click", function () { diploma(nm(), t.label, info.correct, info.total, false); });
          if (sh) sh.addEventListener("click", function () { diploma(nm(), t.label, info.correct, info.total, true); });
        } };
    } };
  }
  var FONT = "system-ui,'Segoe UI',Roboto,Arial,sans-serif", SERIF = "Georgia,'Times New Roman',serif", EM = "'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji'";
  function fit(x, text, maxW, size, weight, family) { var s = size; do { x.font = weight + " " + s + "px " + family; s -= 4; } while (x.measureText(text).width > maxW && s > 20); }
  function drawDiploma(c, o) {
    var W = 1600, H = 1131, x = c.getContext("2d"); c.width = W; c.height = H;
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#fffbeb"); g.addColorStop(1, "#f6e3b0"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = "#b8860b"; x.lineWidth = 14; x.strokeRect(38, 38, W - 76, H - 76); x.lineWidth = 3; x.strokeRect(64, 64, W - 128, H - 128);
    x.textAlign = "center"; x.fillStyle = "#b8860b"; x.font = "64px " + EM; ["🌟", "🌟"].forEach(function (s, i) { x.fillText(s, i ? W - 130 : 130, 150); });
    var lv = certLevel(o.correct, o.total), C = lv ? CERT[lv] : { icon: "🏁", name: "Participation" }, dip = lv >= 4;
    x.fillStyle = "#5b3a06"; x.font = "bold 130px " + SERIF; x.fillText(lv === 0 ? "ATTESTATION" : dip ? "DIPLÔME" : "CERTIFICAT", W / 2, 270);
    x.font = "40px " + FONT; x.fillStyle = "#7c3aed"; x.fillText("Qui suis-je ? — le quiz qui apprend", W / 2, 335);
    x.fillStyle = "#6b4a14"; x.font = "italic 44px " + SERIF; x.fillText("décerné à", W / 2, 440);
    x.fillStyle = "#1b1040"; fit(x, o.name, 1200, 120, "bold", SERIF); x.fillText(o.name, W / 2, 560);
    x.strokeStyle = "#b8860b"; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2 - 480, 590); x.lineTo(W / 2 + 480, 590); x.stroke();
    x.fillStyle = "#6b4a14"; x.font = "italic 44px " + SERIF; x.fillText(o.what || (dip ? "pour avoir réussi le thème" : "pour sa certification sur le thème"), W / 2, 655);
    x.fillStyle = "#5b3a06"; fit(x, o.theme, 1300, 76, "bold", FONT); x.fillText(o.theme, W / 2, 748);
    x.font = "100px " + EM; x.fillStyle = "#000"; x.fillText(C.icon, W / 2, 868);
    x.fillStyle = "#1b1040"; fit(x, (lv ? "Certification : " : "") + C.name, 1300, 54, "bold", FONT); x.fillText((lv ? "Certification : " : "") + C.name, W / 2, 946);
    x.font = "bold 36px " + FONT; x.fillStyle = "#4a3a6a"; var res = o.correct + " / " + o.total + (o.total ? " (" + Math.round(100 * o.correct / o.total) + " %)" : "") + (dip ? " — " + mention(o.correct, o.total) : "") + (o.extra ? " · " + o.extra : ""); fit(x, res, 1300, 36, "bold", FONT); x.fillText(res, W / 2, 1001);
    x.fillStyle = "#6b4a14"; x.font = "28px " + FONT; x.fillText("Fait le " + o.date + (o.site ? " · " + o.site : ""), W / 2, 1044);
  }
  /* enregistre l'image (téléchargement direct) ; partage par la feuille du téléphone seulement si on le demande */
  function pngOut(c, fname, okMsg, wantShare, shareTitle, shareText) {
    c.toBlob(async function (blob) {
      if (!blob) { toast("Impossible de créer l’image."); return; }
      if (wantShare) {
        var file; try { file = new File([blob], fname, { type: "image/png" }); } catch (e) { file = null; }
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: shareTitle, text: shareText }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
      }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); toast(okMsg);
    }, "image/png");
  }
  function miniOf(c, w) { var m = document.createElement("canvas"); m.width = w; m.height = Math.round(c.height * w / c.width); var x = m.getContext("2d"); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, m.width, m.height); return m; }
  function siteOf() { return /^https?:/.test(base()) ? base().replace(/^https?:\/\//, "") : ""; }
  function dateText(ts) { var d = ts ? new Date(ts) : new Date(); return window.QV66 ? window.QV66.longDate(window.QV66.dayKey(d)) : ""; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function timeText(ts) { var d = ts ? new Date(ts) : new Date(); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }
  function diploma(name, theme, correct, total, wantShare, ts) {
    var c = document.createElement("canvas"), lv = certLevel(correct, total), kind = lv >= 4 ? "diplome" : "certificat";
    drawDiploma(c, { name: name, theme: theme, correct: correct, total: total, date: dateText(ts), site: siteOf() });
    pngOut(c, diplomaFile(theme, kind), kind === "diplome" ? "🎓 Diplôme enregistré dans tes téléchargements." : "📜 Certificat enregistré dans tes téléchargements.", wantShare, "Mon " + kind + " Qui suis-je ?", (kind === "diplome" ? "Diplôme : " : "Certificat : ") + theme);
  }

  /* ---------------------------------------------------------------- 🏁 certification de la partie ------------- */
  var GAMECERTS = [];
  function gameInfo() {
    var L = window.V62Learn; if (!L || !L.rounds) return null; var rs = L.rounds(); if (!rs.length) return null;
    var st = gameStats(rs), list = [], mine = null, ts = Date.now();
    try { list = Object.keys(players || {}).map(function (k) { return players[k]; }).sort(function (a, b) { return (b.score || 0) - (a.score || 0); }); mine = players && players[myId] ? players[myId] : null; } catch (e) {}
    return { ts: ts, rs: rs, correct: st.correct, total: st.total, pct: st.pct, players: list.length, rank: mine ? list.indexOf(mine) + 1 : 0, score: mine ? Number(mine.score) || 0 : 0, name: cleanName(mine && mine.name) || profileName() || "Joueur" };
  }
  /* chaque thème joué au moins 5 fois dans la partie compte pour sa certification */
  function recordGameThemes(rs) {
    var fresh = [], store = load(K_MAS, null), now = Date.now();
    groupRounds(rs).forEach(function (g) {
      if (g.total < 5) return; var res = masteryRecord(store, g.cat, g.correct, g.total, now); store = res.store;
      if (res.lvNew) fresh.push({ cat: g.cat, lv: res.run, correct: g.correct, total: g.total });
    });
    save(K_MAS, store); return fresh;
  }
  /* mini certificat de la partie : nom, nombre de questions, date et heure, résultat global, puis CHAQUE thème joué avec son score et son niveau */
  function drawGameCert(c, o) {
    var rows = (o.themes || []).slice(0, 8), more = (o.themes || []).length - rows.length, W = 1200, H = 930 + (rows.length ? 90 + rows.length * 86 + (more > 0 ? 50 : 0) : 0) + 130;
    c.width = W; c.height = H; var x = c.getContext("2d"), lv = certLevel(o.correct, o.total), C = lv ? CERT[lv] : { icon: "🏁", name: "Participation" };
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#fffbeb"); g.addColorStop(1, "#f6e3b0"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = "#b8860b"; x.lineWidth = 12; x.strokeRect(30, 30, W - 60, H - 60); x.lineWidth = 3; x.strokeRect(54, 54, W - 108, H - 108);
    x.textAlign = "center"; x.fillStyle = "#5b3a06"; x.font = "bold 104px " + SERIF; x.fillText(lv ? "MINI CERTIFICAT" : "ATTESTATION", W / 2, 200);
    x.font = "36px " + FONT; x.fillStyle = "#7c3aed"; x.fillText("Qui suis-je ? — le quiz qui apprend", W / 2, 258);
    x.fillStyle = "#6b4a14"; x.font = "italic 40px " + SERIF; x.fillText("décerné à", W / 2, 336);
    x.fillStyle = "#1b1040"; fit(x, o.name, 1000, 100, "bold", SERIF); x.fillText(o.name, W / 2, 440);
    x.strokeStyle = "#b8860b"; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2 - 400, 468); x.lineTo(W / 2 + 400, 468); x.stroke();
    x.fillStyle = "#6b4a14"; x.font = "italic 40px " + SERIF; x.fillText("pour sa partie de " + o.total + " question" + (o.total > 1 ? "s" : ""), W / 2, 540);
    x.fillStyle = "#5b3a06"; x.font = "bold 42px " + FONT; fit(x, "le " + o.date + " à " + o.time, 1050, 42, "bold", FONT); x.fillText("le " + o.date + " à " + o.time, W / 2, 604);
    x.font = "96px " + EM; x.fillStyle = "#000"; x.fillText(C.icon, W / 2, 735);
    x.fillStyle = "#1b1040"; var t1 = lv ? "Certification : " + C.name : C.name; fit(x, t1, 1050, 56, "bold", FONT); x.fillText(t1, W / 2, 812);
    x.font = "bold 38px " + FONT; x.fillStyle = "#4a3a6a"; var t2 = o.correct + " / " + o.total + " (" + (o.total ? Math.round(100 * o.correct / o.total) : 0) + " %)" + (o.extra ? " · " + o.extra : ""); fit(x, t2, 1050, 38, "bold", FONT); x.fillText(t2, W / 2, 868);
    var y = 930;
    if (rows.length) {
      x.fillStyle = "#6b4a14"; x.font = "italic 38px " + SERIF; x.fillText(rows.length + more > 1 ? "Thèmes de la partie" : "Thème de la partie", W / 2, y + 30); y += 70;
      rows.forEach(function (r, i) {
        var l = r.total >= 5 ? certLevel(r.correct, r.total) : 0, cc = l ? CERT[l] : null;
        x.fillStyle = i % 2 ? "rgba(184,134,11,.08)" : "rgba(184,134,11,.16)"; x.fillRect(96, y, W - 192, 78);
        x.textAlign = "left"; x.fillStyle = "#000"; x.font = "40px " + EM; x.fillText(cc ? cc.icon : "▫️", 118, y + 54);
        x.fillStyle = "#1b1040"; fit(x, r.label, 560, 36, "bold", FONT); x.fillText(r.label, 178, y + 52);
        x.textAlign = "right"; x.fillStyle = "#4a3a6a"; x.font = "bold 34px " + FONT; x.fillText(r.correct + "/" + r.total, W - 440, y + 52);
        x.fillStyle = cc ? "#5b3a06" : "#8a7a5a"; x.font = (cc ? "bold " : "") + "30px " + FONT; x.fillText(cc ? cc.name : "moins de 5 questions", W - 120, y + 52);
        x.textAlign = "center"; y += 86;
      });
      if (more > 0) { x.fillStyle = "#6b4a14"; x.font = "italic 30px " + SERIF; x.fillText("… et " + more + " autre" + (more > 1 ? "s" : "") + " thème" + (more > 1 ? "s" : ""), W / 2, y + 30); y += 50; }
    }
    x.fillStyle = "#6b4a14"; x.font = "26px " + FONT; x.fillText("Certificat de partie" + (o.site ? " · " + o.site : ""), W / 2, H - 92);
  }
  function gameCertCanvas(g) {
    var c = document.createElement("canvas");
    drawGameCert(c, { name: g.name, correct: g.correct, total: g.total, date: dateText(g.ts), time: timeText(g.ts), site: siteOf(),
      extra: (g.rank && g.players > 1 ? (g.rank === 1 ? "1er" : g.rank + "e") + " sur " + g.players : "") + (g.score ? (g.rank && g.players > 1 ? " · " : "") + g.score + " pts" : ""),
      themes: groupRounds(g.rs).sort(function (a, b) { return b.total - a.total || cmp(a.cat, b.cat); }).map(function (r) { return { label: labelOf(r.cat), correct: r.correct, total: r.total }; }) });
    return miniOf(c, 900);
  }
  function gameFile() { return "mini-certificat-partie-" + (window.QV66 ? window.QV66.dayKey() : "jeu") + ".png"; }
  function renderGameCert() {
    var anchor = $("v66Souvenirs") || $("finalScores"); if (!anchor) return; var g = gameInfo(); if (!g) return;
    var old = $("v69GameCert"); if (old) old.remove();
    g.ts = gameTs || Date.now();
    var lv = certLevel(g.correct, g.total), c = lv ? CERT[lv] : null, html = '<div class="v66-card" id="v69GameCert"><h3>🎓 Ma certification de la partie</h3><p class="v69-certline">' + (c ? c.icon + " <b>" + c.name + "</b> — " : "🏁 ") + g.correct + "/" + g.total + " · " + g.pct + " %</p>";
    html += g.total >= 5 ? ladder(lv, false, g.total) + '<p class="v69-hint">' + nextHint(lv, lv, g.total) + "</p>" : '<p class="v69-hint">À partir de 5 questions, la partie donne une certification (de 🌱 Initié à 👑 Grand Maître).</p>';
    if (GAMECERTS.length) html += '<p class="v69-hint v69-fresh">🆕 ' + GAMECERTS.slice(0, 4).map(function (f) { return CERT[f.lv].icon + " " + CERT[f.lv].name + " : " + esc(labelOf(f.cat)) + " (" + f.correct + "/" + f.total + ")"; }).join(" · ") + (GAMECERTS.length > 4 ? " · …" : "") + "</p>";
    html += '<div class="v66-actions"><button class="btn btn-primary" type="button" id="v69GameDl">📥 Télécharger mon mini certificat</button>' + (navigator.share ? '<button class="btn btn-secondary" type="button" id="v69GameShare">📤 Partager l’image</button>' : "") + "</div></div>";
    anchor.insertAdjacentHTML("afterend", html);
    onClick("v69GameDl", function () { pngOut(gameCertCanvas(g), gameFile(), "📥 Mini certificat enregistré dans tes téléchargements.", false); });
    onClick("v69GameShare", function () { pngOut(gameCertCanvas(g), gameFile(), "📥 Mini certificat enregistré dans tes téléchargements.", true, "Mon certificat de partie — Qui suis-je ?", "Ma partie : " + g.correct + "/" + g.total); });
  }
  function mountGameCert() {
    var r = $("resultsScreen"); if (!r || !r.classList.contains("active") || $("v69GameCert") || !$("finalScores")) return;
    if (lastRounds) renderGameCert();
  }
  /* la date de la partie reste celle de la fin de partie (et non celle du téléchargement) */
  var gameTs = 0;

  function openMedals() {
    closeMenu(); var themes = window.QV67 ? window.QV67.themes(allQ(), ok) : [], st = masteryClean(load(K_MAS, null)), sum = masterySummary(st, themes.length);
    var rows = Object.keys(st.themes).map(function (k) { return st.themes[k]; }).filter(function (t) { return t.m > 0; }).sort(function (a, b) { return b.m - a.m || b.plays - a.plays || cmp(a.n, b.n); }).slice(0, 40);
    var pct = themes.length ? Math.round(100 * sum.any / themes.length) : 0;
    shell("v69MedalModal", "Mes médailles", "<h2>🗺️ Mes médailles</h2><p class=\"subtitle\">Entraîne-toi sur un thème : 5/10 = 🥉, 8/10 = 🥈, 10/10 = 🥇 (et un 🎓 diplôme dès 8/10).</p>"
      + tiles([["🥇", String(sum.gold), "or"], ["🥈", String(sum.silver), "argent"], ["🥉", String(sum.bronze), "bronze"]])
      + '<div class="v66-xp"><div class="v66-xp-bar"><i style="width:' + pct + '%"></i></div><small>' + sum.any + " / " + themes.length + " thèmes avec une médaille</small></div>"
      + (rows.length ? '<ul class="v69-medals">' + rows.map(function (t) { return "<li><span>" + MEDAL_ICON[t.m] + "</span><b>" + esc(labelOf(t.n)) + "</b><em>" + t.best + "/" + t.tot + " · " + t.plays + " essai" + (t.plays > 1 ? "s" : "") + "</em></li>"; }).join("") + "</ul>" : '<p class="subtitle">Pas encore de médaille : lance un entraînement sur un thème !</p>')
      + actions([["v69MedalGo", "🎲 Viser une nouvelle médaille", "btn-primary"], ["v69MedalX", "Fermer"]]));
    onClick("v69MedalX", function () { closeModal("v69MedalModal"); });
    onClick("v69MedalGo", function () {
      var free = themes.filter(function (t) { return t.playable >= 10 && !(st.themes["~" + t.name] && st.themes["~" + t.name].m); }), pool = free.length ? free : themes.filter(function (t) { return t.playable >= 10; });
      if (!pool.length || !window.V67) return; closeModal("v69MedalModal"); window.V67.train(pool[Math.floor(rnd() * pool.length)]);
    });
  }

  /* ---------------------------------------------------------------- 🔢 longueur de l'entraînement ----------------- */
  var K_LEN = "quizV69Len";
  function getLen() { try { return lenClean(JSON.parse(localStorage.getItem(K_LEN))); } catch (e) { return 10; } }
  function setLen(v) { try { localStorage.setItem(K_LEN, JSON.stringify(lenClean(v))); } catch (e) {} }
  function trainCount(t) { return lenCount(getLen(), t && t.playable); }
  function lenPicker(cb) {
    var d = mk("div", "v69-len"); d.setAttribute("role", "group"); d.setAttribute("aria-label", "Nombre de questions de l’entraînement");
    d.innerHTML = "<span>Questions :</span>" + LENS.concat(["all"]).map(function (v) { return '<button type="button" data-len="' + v + '"' + (getLen() === v ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + ">" + (v === "all" ? "Toutes" : v) + "</button>"; }).join("");
    d.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("button[data-len]") : null; if (!b) return; setLen(b.getAttribute("data-len"));
      [].forEach.call(d.querySelectorAll("button"), function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      if (cb) cb(getLen());
    });
    return d;
  }

  /* ---------------------------------------------------------------- 🎓 mes certifications ------------------------ */
  function certLookup() { var st = masteryClean(load(K_MAS, null)); return function (name) { var t = st.themes["~" + name]; return t ? t.lv : 0; }; }
  function pips(lv) { var o = ""; for (var i = 1; i <= 5; i++) o += i <= lv ? "●" : "○"; return o; }
  function pickCertTheme(themes, st) {
    var lvOf = function (t) { var x = st.themes["~" + t.name]; return x ? x.lv : 0; }, can = themes.filter(function (t) { return t.playable >= 10; });
    var fresh = can.filter(function (t) { return lvOf(t) === 0; }), going = can.filter(function (t) { var l = lvOf(t); return l >= 1 && l < 5; });
    var pool = going.length && (!fresh.length || rnd() < 0.6) ? going : fresh.length ? fresh : going.length ? going : can;
    return pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
  }
  function openCerts() {
    closeMenu(); var themes = window.QV67 ? window.QV67.themes(allQ(), ok) : [], st = masteryClean(load(K_MAS, null)), sum = certSummary(st, themes.length), g = sum.grade;
    var rows = Object.keys(st.themes).map(function (k) { return st.themes[k]; }).filter(function (t) { return t.lv > 0; }).sort(function (a, b) { return b.lv - a.lv || b.plays - a.plays || cmp(a.n, b.n); }).slice(0, 40);
    var legend = CERT.slice(1).map(function (c) { return c.need * 10 + " % " + c.icon + " " + c.name; }).join(" · ");
    shell("v69CertModal", "Mes certifications", "<h2>🎓 Mes certifications</h2><p class=\"subtitle\">Chaque thème a 5 niveaux, selon ton % de bonnes réponses sur 5 à 50 questions ou sur toutes celles du thème (2/10, 4/10… sur 10) : <b>" + legend + "</b>. Expert et Grand Maître : au moins 10 questions. Les parties à plusieurs comptent aussi.</p>"
      + '<div class="v69-grade"><span class="v69-gi">' + g.icon + '</span><div><b>' + g.name + "</b><small>" + sum.points + " point" + (sum.points > 1 ? "s" : "") + (g.next ? " · prochain grade : " + g.next.icon + " " + g.next.name + " à " + g.next.min + " points" : " · grade maximum !") + '</small></div></div><div class="v66-xp"><div class="v66-xp-bar"><i style="width:' + g.pct + '%"></i></div></div>'
      + '<div class="v69-lvls">' + CERT.slice(1).map(function (c) { return "<div><span>" + c.icon + "</span><b>" + sum.counts[c.lv] + "</b><small>" + c.name + "</small></div>"; }).join("") + "</div>"
      + '<p class="v69-hint">' + sum.certified + " / " + themes.length + " thèmes certifiés · " + sum.masters + " Grand Maître" + (sum.masters > 1 ? "s" : "") + "</p>"
      + (rows.length ? '<label class="v69-lbl v69-lbl1">Ton prénom pour les certificats<input id="v69CertName" type="text" maxlength="16" autocomplete="nickname" value="' + esc(profileName()) + '" placeholder="Ton prénom"></label><ul class="v69-medals v69-certs">' + rows.map(function (t, i) { return "<li><span>" + CERT[t.lv].icon + "</span><b>" + esc(labelOf(t.n)) + '</b><em class="v69-pips" title="' + CERT[t.lv].name + '">' + pips(t.lv) + " " + t.best + "/" + t.tot + '</em><button type="button" class="v55-s v69-dl" data-i="' + i + '" aria-label="Télécharger le ' + (t.lv >= 4 ? "diplôme" : "certificat") + " : " + esc(labelOf(t.n)) + '">📜</button></li>'; }).join("") + "</ul>" : '<p class="subtitle">Aucune certification pour l’instant : choisis un thème et réussis au moins 2 questions sur 10.</p>')
      + '<div id="v69CertLen"></div>' + actions([["v69CertGo", "🎯 Passer une certification", "btn-primary"], ["v69CertTrain", "🏋️ Choisir un thème"], ["v69CertMedals", "🗺️ Mes médailles"], ["v69CertX", "Fermer"]]));
    var slot = $("v69CertLen"); if (slot) slot.appendChild(lenPicker());
    var ul = document.querySelector("#v69CertModal .v69-certs");
    if (ul) ul.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("button[data-i]") : null; if (!b) return; var t = rows[parseInt(b.getAttribute("data-i"), 10)]; if (!t) return;
      diploma(cleanName($("v69CertName").value) || "Élève", labelOf(t.n), t.best, t.tot, false, t.bt || t.t);
    });
    onClick("v69CertX", function () { closeModal("v69CertModal"); });
    onClick("v69CertMedals", function () { closeModal("v69CertModal"); openMedals(); });
    onClick("v69CertTrain", function () { closeModal("v69CertModal"); if (window.V67) window.V67.open("themes"); });
    onClick("v69CertGo", function () { var t = pickCertTheme(themes, st); if (!t || !window.V67) return; closeModal("v69CertModal"); window.V67.train(t); });
  }

  /* ---------------------------------------------------------------- accueil, clavier, branchements ------------- */
  function refreshHome() {
    var r = $("v69BtnRev"); if (!r) return; var c = counts();
    r.innerHTML = "🧠 Réviser" + (c.due ? " <small>" + c.due + "</small>" : "");
  }
  function mountHome() {
    var home = $("homeScreen"); if (!home || !home.classList.contains("active")) return; if ($("v69HomeRow")) { refreshHome(); return; }
    var anchor = $("v67HomeMenu") || $("v66HomeRow") || home.querySelector(".home-grid"); if (!anchor || !anchor.parentNode) return;
    var row = mk("div", "v66-home-row v69-home-row"); row.id = "v69HomeRow";
    row.innerHTML = '<button type="button" class="btn btn-secondary" id="v69BtnSprint">⚡ Sprint Vrai/Faux</button><button type="button" class="btn btn-secondary" id="v69BtnDefi">⚔️ Défier un ami</button><button type="button" class="btn btn-secondary" id="v69BtnRev"></button><button type="button" class="btn btn-secondary" id="v69BtnCards">🃏 Fiches</button><button type="button" class="btn btn-secondary" id="v69BtnTrain">🏋️ Entraînement</button><button type="button" class="btn btn-secondary" id="v69BtnCert">🎓 Certifications</button>';
    anchor.parentNode.insertBefore(row, anchor.nextSibling);
    onClick("v69BtnSprint", openSprint); onClick("v69BtnDefi", function () { openDefi(null); }); onClick("v69BtnRev", openReview); onClick("v69BtnCards", randomCards);
    onClick("v69BtnTrain", function () { if (window.V67) window.V67.open("themes"); }); onClick("v69BtnCert", openCerts);
    refreshHome();
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (SP && SP.running) return;
    ["v69DefiModal", "v69SprintModal", "v69RevModal", "v69MedalModal", "v69CertModal"].forEach(closeModal);
  });
  try { var baseScreen = showScreen; showScreen = function (id) { var r = baseScreen.apply(this, arguments); if (id === "homeScreen") setTimeout(mountHome, 80); return r; }; } catch (e) {}
  setInterval(function () { try { mountHome(); mountGameCert(); } catch (e) {} }, 1500);
  mountHome(); bootDefiLink();

  window.V69 = {
    openDefi: openDefi, openSprint: openSprint, openReview: openReview, cards: function (t) { openCards(t); }, randomCards: randomCards, openMedals: openMedals, openCerts: openCerts, certLookup: certLookup, lenPicker: lenPicker, trainCount: trainCount, getLen: getLen, setLen: setLen, gameRecord: function (rs) { GAMECERTS = recordGameThemes(rs); return GAMECERTS; }, gameCertPng: function (g) { return gameCertCanvas(g).toDataURL("image/png"); }, themeOpts: themeOpts, counts: counts,
    setBase: function (b) { window.__v69Base = b; },
    sprintInfo: function () { return SP ? { running: SP.running, truth: SP.deck[SP.i] ? SP.deck[SP.i].truth : null, score: SP.st.score, combo: SP.st.combo, i: SP.i } : null; },
    sprintExpire: function () { if (SP && SP.running) SP.deadline = Date.now() - 1; }
  };
  return api;
})();
