/* 📅🏅🌙 V66 — Défi du jour, carnet (XP / niveaux / badges), classement de la soirée   node tests/v66.test.js
   Vraie banque de questions ; tout est déterministe (aucune horloge, aucun hasard non maîtrisé). */
const fs = require("fs"), vm = require("vm"), path = require("path");
const V = require("../js/patches/062-v66-extras.js");
let ok = 0, ko = 0;
function t(label, cond) { if (cond) ok++; else { ko++; console.log("ÉCHEC :", label); } }

/* vraie banque, comme au chargement de la page */
global.V35_BANK = {}; const dir = path.join(__dirname, "../js/data/bank");
fs.readdirSync(dir).filter(f => /^\d+-.*\.js$/.test(f) && !f.startsWith("999")).sort().forEach(f => vm.runInThisContext(fs.readFileSync(path.join(dir, f), "utf8")));
const L = { f: "facile", m: "moyen", d: "difficile", i: "impossible" }, Q = [];
Object.keys(V35_BANK).forEach(c => V35_BANK[c].forEach(s => { const p = s.split("|"); const q = { category: c, difficulty: L[p[0]] || "moyen", question: p[1], answers: [p[2], p[3], p[4], p[5]], correct: 0, source: "officiel", v35: true }; if (p[6]) q.correction = p[6]; Q.push(q); }));
t("(préparation) banque chargée : plus de 10 000 questions", Q.length > 10000);

/* ---------- dates ---------- */
t("dayKey : AAAA-MM-JJ", V.dayKey(new Date(2026, 11, 16, 23, 59)) === "2026-12-16" && V.dayKey(new Date(2027, 0, 5, 0, 1)) === "2027-01-05");
t("shiftKey : passe les fins de mois et d'année", V.shiftKey("2026-12-31", 1) === "2027-01-01" && V.shiftKey("2027-03-01", -1) === "2027-02-28" && V.shiftKey("2028-03-01", -1) === "2028-02-29");
t("shiftKey : changement d'heure (30 octobre → 1er novembre 2026)", V.shiftKey("2026-10-25", 1) === "2026-10-26" && V.shiftKey("2026-03-29", 1) === "2026-03-30");
t("longDate en français", V.longDate("2026-12-16") === "mercredi 16 décembre 2026" && V.shortDate("2026-12-16") === "16/12");

/* ---------- défi du jour ---------- */
const S1 = V.dailySet(Q, "2026-12-16"), S1b = V.dailySet(Q.slice().reverse(), "2026-12-16"), S2 = V.dailySet(Q, "2026-12-17");
t("10 questions", S1.length === 10 && S2.length === 10);
t("déterministe : deux appels identiques", JSON.stringify(S1) === JSON.stringify(V.dailySet(Q, "2026-12-16")));
t("indépendant de l'ordre de chargement de la banque (même défi pour tout le monde)", JSON.stringify(S1) === JSON.stringify(S1b));
t("deux jours différents = défis différents", JSON.stringify(S1) !== JSON.stringify(S2) && S1.filter(q => S2.some(r => r.question === q.question)).length <= 2);
t("difficulté croissante : 3 faciles, 3 moyennes, 2 difficiles, 2 impossibles", S1.map(q => q.difficulty).join() === "facile,facile,facile,moyen,moyen,moyen,difficile,difficile,impossible,impossible");
t("thèmes tous différents dans un même défi", new Set(S1.map(q => q.category)).size === 10);
t("aucune question en double", new Set(S1.map(q => q.question)).size === 10);
const byQ = {}; Q.forEach(q => { byQ[q.question] = q; });
t("la bonne réponse reste la bonne après mélange (vérifié contre la banque)", S1.concat(S2).every(q => { const src = byQ[q.question]; return src && q.answers[q.correct] === src.answers[0] && new Set(q.answers).size === 4 && q.answers.slice().sort().join("|") === src.answers.slice().sort().join("|"); }));
t("la bonne réponse n'est pas toujours à la même place sur 60 jours", (function () { const pos = [0, 0, 0, 0]; for (let d = 1; d <= 60; d++) V.dailySet(Q, V.shiftKey("2027-01-01", d)).forEach(q => pos[q.correct]++); return pos.every(n => n > 80); })());
t("jamais de question dérivée, d'image ou de langue étrangère", (function () { const bad = Q.concat([{ category: "x", difficulty: "facile", question: "Question dérivée numéro un ?", answers: ["a", "b", "c", "d"], correct: 0, source: "officiel", variant: "reverse" }, { category: "y", difficulty: "facile", question: "Question avec une image ici ?", answers: ["a", "b", "c", "d"], correct: 0, source: "officiel", media: { type: "img" } }, { category: "z", difficulty: "facile", question: "Question créée par un joueur ?", answers: ["a", "b", "c", "d"], correct: 0, source: "perso" }]); return [S1.length].concat(Array.from({ length: 80 }, (_, d) => V.dailySet(bad, V.shiftKey("2027-02-01", d)))).slice(1).every(s => s.every(q => !/dérivée|image ici|créée par un joueur/.test(q.question))); })());
t("une banque trop petite donne moins de 10 questions (l'interface le détecte)", V.dailySet(Q.slice(0, 5), "2026-12-16").length < 10);
t("eligible : refuse réponses en double, trop longues, 3 réponses, mauvaise bonne réponse", !V.eligible({ category: "c", difficulty: "facile", question: "Une question assez longue ?", answers: ["a", "a", "b", "c"], correct: 0 }) && !V.eligible({ category: "c", difficulty: "facile", question: "Une question assez longue ?", answers: ["a", "b", "c"], correct: 0 }) && !V.eligible({ category: "c", difficulty: "facile", question: "Une question assez longue ?", answers: ["a", "b", "c", "d"], correct: 4 }) && !V.eligible({ category: "c", difficulty: "facile", question: "Une question assez longue ?", answers: ["a", "b", "c", "x".repeat(80)], correct: 0 }) && V.eligible({ category: "c", difficulty: "facile", question: "Une question assez longue ?", answers: ["a", "b", "c", "d"], correct: 2 }));
t("points : 1000 max (réponse immédiate), 500 au dernier moment, 0 si faux", V.pointsFor(true, 20) === 1000 && V.pointsFor(true, 0) === 500 && V.pointsFor(true, 10) === 750 && V.pointsFor(false, 20) === 0 && V.pointsFor(true, 99) === 1000 && V.pointsFor(true, -3) === 500);

/* ---------- série de jours ---------- */
const days = { "2026-12-14": {}, "2026-12-15": {}, "2026-12-16": {} };
t("série : 3 jours d'affilée jusqu'à aujourd'hui", V.streakFor(days, "2026-12-16") === 3);
t("série : reste en vie toute la journée (pas encore joué aujourd'hui)", V.streakFor({ "2026-12-14": {}, "2026-12-15": {} }, "2026-12-16") === 2);
t("série : cassée après un jour sans jouer", V.streakFor({ "2026-12-13": {}, "2026-12-14": {} }, "2026-12-16") === 0 && V.streakFor({ "2026-12-12": {}, "2026-12-14": {}, "2026-12-15": {}, "2026-12-16": {} }, "2026-12-16") === 3);
t("grille et texte de partage", V.gridOf(["ok", "ko", "to", "ok"]) === "🟩🟥🟨🟩" && /^🕵️ Qui suis-je \? — Défi du jour 16\/12\n🎯 7\/10 · 6230 pts · 🔥 série 3\n🟩/.test(V.shareDaily("2026-12-16", { correct: 7, score: 6230, grid: "🟩🟩🟥🟩🟨🟩🟩🟥🟩🟩" }, 3, "")) && !/série/.test(V.shareDaily("2026-12-16", { correct: 1, score: 10, grid: "🟩" }, 1, "")) && /\nhttps:\/\/x\.fr\/$/.test(V.shareDaily("2026-12-16", { correct: 1, score: 10, grid: "🟩" }, 1, "https://x.fr/")));

/* ---------- niveaux ---------- */
t("niveaux : 0 XP = niveau 1, 100 XP = niveau 2, 300 = 3, 600 = 4, 4500 = 10", V.levelFor(0) === 1 && V.levelFor(99) === 1 && V.levelFor(100) === 2 && V.levelFor(299) === 2 && V.levelFor(300) === 3 && V.levelFor(600) === 4 && V.levelFor(4500) === 10 && V.levelFor(4499) === 9);
t("niveaux : cohérent avec xpFor sur 1 à 40 (aucun trou, jamais en arrière)", (function () { let prev = 1; for (let xp = 0; xp < 80000; xp += 7) { const l = V.levelFor(xp); if (l < prev || V.xpFor(l) > xp || V.xpFor(l + 1) <= xp) return false; prev = l; } return true; })());
t("titres par niveau", V.titleFor(1) === "Curieux" && V.titleFor(3) === "Quizzeur" && V.titleFor(5) === "Expert" && V.titleFor(8) === "Maître" && V.titleFor(12) === "Légende" && V.titleFor(25) === "Mythique");
const li = V.levelInfo(450);
t("barre de progression : niveau 3, 150 XP sur 300, 50 %", li.level === 3 && li.into === 150 && li.span === 300 && li.pct === 50 && li.next === 600);
t("XP négatifs ou absents : niveau 1", V.levelFor(-50) === 1 && V.levelFor(undefined) === 1);

/* ---------- carnet : parties ---------- */
const me1 = { correct: 8, wrong: 0, bestCombo: 8, score: 6200 };
let st = V.newStats();
const r1 = V.recordGame(st, me1, 1, 4, { host: true, photo: true, nightGames: 1 });
t("1re partie gagnée à 4 : XP = 40 + 8×15 + 5×8 + 100 = 300 → niveau 3", r1.gain === 300 && st.xp === 300 && st.games === 1 && st.wins === 1 && st.podiums === 1 && r1.levelUp === 3 && r1.info.level === 3);
t("badges de la 1re partie : première, victoire, podium, série de 5, sans faute, hôte pas encore, photo, 5 000 points", ["first", "win", "podium", "combo5", "perfect", "photo", "score5k"].every(id => st.badges[id]) && !st.badges.host5 && !st.badges.combo10 && r1.fresh.length === 7);
t("un badge ne se gagne qu'une fois", V.recordGame(st, me1, 1, 4, { host: true, photo: true, nightGames: 2 }).fresh.length === 0);
const solo = V.newStats(); V.recordGame(solo, { correct: 3, wrong: 2, bestCombo: 2, score: 1500 }, 1, 1, {});
t("seul dans la salle : pas de victoire ni de podium, pas de bonus de place", solo.wins === 0 && solo.podiums === 0 && solo.xp === 40 + 45 + 10 && !solo.badges.win && !solo.badges.podium && !!solo.badges.first);
t("4e place : +10 XP seulement, pas de podium", (function () { const s = V.newStats(); const r = V.recordGame(s, { correct: 0, wrong: 5, bestCombo: 0, score: 0 }, 4, 6, {}); return r.gain === 50 && s.podiums === 0 && s.wins === 0; })());
t("XP d'une partie plafonnés (40 bonnes réponses, combo 20 max)", V.xpForGame({ correct: 500, bestCombo: 500 }, 5, 2) === 40 + 600 + 100 + 10);
const h = V.newStats(); for (let i = 0; i < 5; i++) V.recordGame(h, { correct: 1, wrong: 1, bestCombo: 1, score: 100 }, 2, 2, { host: true, nightGames: i + 1 });
t("5 parties hôte = badge « Hôte en or » ; 3 dans la soirée = « Soirée de folie » ; pas « Habitué » avant 10", !!h.badges.host5 && !!h.badges.night3 && !h.badges.games10 && h.hosted === 5 && h.nightMax === 5);
const g50 = V.newStats(); for (let i = 0; i < 50; i++) V.recordGame(g50, { correct: 1, wrong: 1, bestCombo: 1, score: 100 }, 3, 3, {});
t("10 parties = Habitué, 50 = Pilier de salle", !!g50.badges.games10 && !!g50.badges.games50);
t("« Sans faute » exige au moins 5 bonnes réponses", (function () { const s = V.newStats(); V.recordGame(s, { correct: 4, wrong: 0, bestCombo: 4, score: 100 }, 1, 2, {}); return !s.badges.perfect; })());

/* ---------- carnet : défi du jour ---------- */
const d = V.newStats(), dr = V.recordDaily(d, { correct: 10, score: 9100, grid: "" }, 7);
t("défi parfait en série de 7 : XP = 50 + 300 + 100 + 70 = 520", dr.gain === 520 && d.daily === 1 && d.dailyBest === 9100 && d.dailyStreak === 7 && d.dailyPerfect === 1);
t("badges du défi : premier, semaine d'affilée, défi parfait", !!d.badges.daily1 && !!d.badges.daily7 && !!d.badges.daily10);
const d2 = V.newStats(); V.recordDaily(d2, { correct: 4, score: 2800, grid: "" }, 1);
t("défi à 4/10 sans série : pas de badge semaine ni parfait ; série record conservée au max", !d2.badges.daily7 && !d2.badges.daily10 && (V.recordDaily(d2, { correct: 4, score: 100, grid: "" }, 0), d2.dailyStreak === 1 && d2.dailyBest === 2800));
t("badges : identifiants uniques, nom, icône et description présents", new Set(V.BADGES.map(b => b.id)).size === V.BADGES.length && V.BADGES.every(b => b.id && b.icon && b.name && b.desc && typeof b.ok === "function"));

/* ---------- classement de la soirée ---------- */
const P = [{ name: "Alice", score: 1300 }, { name: "Bobby", score: 1850 }, { name: "Carla", score: 0 }];
let n = V.addToNight(null, "123456", P);
t("1re partie : 1 partie, victoire de Bobby", n.games === 1 && n.rows["~Bobby"].wins === 1 && n.rows["~Alice"].wins === 0 && n.rows["~Carla"].pts === 0);
n = V.addToNight(n, "123456", [{ name: "Alice", score: 2000 }, { name: "Bobby", score: 500 }, { name: "Carla", score: 100 }]);
const rk = V.nightRanking(n);
t("cumul sur 2 parties (même salle) : Alice 3300 devant Bobby 2350, 1 victoire chacun", n.games === 2 && rk[0].name === "Alice" && rk[0].pts === 3300 && rk[1].name === "Bobby" && rk[1].pts === 2350 && rk[0].wins === 1 && rk[1].wins === 1 && rk[2].name === "Carla" && rk[2].games === 2);
const n2 = V.addToNight(n, "654321", P);
t("autre salle = nouvelle soirée (remise à zéro)", n2.games === 1 && n2.room === "654321" && n2.rows["~Alice"].pts === 1300);
t("égalité de points : départage par victoires puis par ordre alphabétique", (function () { const x = V.addToNight(null, "1", [{ name: "Zoé", score: 100 }, { name: "Ana", score: 100 }]); const r = V.nightRanking(x); return r[0].name === "Ana" && r[1].name === "Zoé"; })());
t("tout le monde à 0 : aucune victoire attribuée ; un joueur seul n'a pas de victoire", (function () { const a = V.addToNight(null, "1", [{ name: "A", score: 0 }, { name: "B", score: 0 }]); const b = V.addToNight(null, "1", [{ name: "A", score: 500 }]); return a.rows["~A"].wins === 0 && b.rows["~A"].wins === 0; })());
t("noms hostiles : tronqués et sans effet de bord (__proto__)", (function () { const x = V.addToNight(null, "1", [{ name: "__proto__", score: 5 }, { name: "x".repeat(80), score: 1 }]); const rj = JSON.parse(JSON.stringify(V.addToNight(x, "1", [{ name: "__proto__", score: 7 }])));
    return Object.keys(x.rows).length === 2 && ({}).pts === undefined && ({}).wins === undefined && V.nightRanking(x).every(r => r.name.length <= 24) && V.nightRanking(rj).find(r => r.name === "__proto__").pts === 12 && ({}).pts === undefined && V.nightRanking(V.addToNight(null, "1", [{ name: "constructor", score: 3 }, { name: "toString", score: 4 }])).length === 2; })());

console.log("V66 : " + ok + " OK, " + ko + " échec(s)");
process.exitCode = ko ? 1 : 0;
