/* 🎮 V69 — défi à un ami, sprint Vrai/Faux, révision espacée, médailles et diplôme      node tests/v69.test.js
   Logique pure, vraie banque de questions, hasard maîtrisé. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const V = require("../js/patches/064-v69-modes.js"), D = require("../js/patches/062-v66-extras.js");
let ok = 0, ko = 0;
function t(label, cond) { if (cond) ok++; else { ko++; console.log("ÉCHEC :", label); } }

global.V35_BANK = {}; const dir = path.join(__dirname, "../js/data/bank");
fs.readdirSync(dir).filter(f => /^\d+-.*\.js$/.test(f) && !f.startsWith("999")).sort().forEach(f => vm.runInThisContext(fs.readFileSync(path.join(dir, f), "utf8")));
const L = { f: "facile", m: "moyen", d: "difficile", i: "impossible" }, Q = [];
Object.keys(V35_BANK).forEach(c => V35_BANK[c].forEach(s => { const p = s.split("|"); const q = { category: c, difficulty: L[p[0]] || "moyen", question: p[1], answers: [p[2], p[3], p[4], p[5]], correct: 0, source: "officiel", v35: true }; if (p[6]) q.correction = p[6]; Q.push(q); }));
const rnd = s => D.rngFor(s);

/* ---------- défi à un ami ---------- */
const s1 = V.newSeed(rnd("a")), s2 = V.newSeed(rnd("b"));
t("graine : 6 caractères a-z0-9, reproductible, différente selon le hasard", /^[a-z0-9]{6}$/.test(s1) && s1 === V.newSeed(rnd("a")) && s1 !== s2 && /^[a-z0-9]{6}$/.test(V.newSeed(Math.random)));
const set1 = D.dailySet(Q, "defi-" + s1), set1b = D.dailySet(Q.slice().reverse(), "defi-" + s1), set2 = D.dailySet(Q, "defi-" + s2);
t("les mêmes 10 questions pour tout le monde, quel que soit l'ordre de la banque", set1.length === 10 && JSON.stringify(set1) === JSON.stringify(set1b));
t("une autre graine = d'autres questions", JSON.stringify(set1) !== JSON.stringify(set2));
t("somme de contrôle : 1 à 3 caractères, stable, change si les questions changent", /^[a-z0-9]{1,3}$/.test(V.checksum(set1)) && V.checksum(set1) === V.checksum(set1b) && V.checksum(set1) !== V.checksum(set2) && V.checksum(set1.slice(1)) !== V.checksum(set1) && V.checksum([]) !== "");
t("prénom : caractères d'adresse et de balise retirés, espaces nettoyés", V.cleanName('  Léo <b>"x"</b> & Co?=#% ') === "Léo bx/b Co" && V.cleanName("<script>") === "script");
t("prénom : « Léo » conservé avec ses accents", V.cleanName("Léo") === "Léo" && V.cleanName("Zoé 🦊") === "Zoé 🦊");
t("prénom : 16 caractères maximum", Array.from(V.cleanName("a".repeat(40))).length === 16 && Array.from(V.cleanName("🦊".repeat(30))).length === 16);
t("prénom : vide ou ordres de contrôle → vide", V.cleanName("") === "" && V.cleanName(null) === "" && V.cleanName("\u0000\u0007") === "" && V.cleanName(undefined) === "");
const link = V.defiLink("https://x.github.io/jeu/", { seed: s1, name: "Zoé 🦊", score: 6230, check: V.checksum(set1) }), back = V.parseDefi(link.slice(link.indexOf("?")));
t("lien de défi : aller-retour fidèle (graine, prénom avec accent et émoji, score, somme de contrôle)", back && back.seed === s1 && back.name === "Zoé 🦊" && back.score === 6230 && back.check === V.checksum(set1) && link.startsWith("https://x.github.io/jeu/?defi="));
t("lien : prénom vide → « Un ami » ; score borné entre 0 et 99 999", V.parseDefi(V.defiLink("b", { seed: "abcdef", name: "", score: -5, check: "x" }).slice(1)).name === "Un ami" && V.parseDefi(V.defiLink("b", { seed: "abcdef", name: "a", score: 1e9, check: "x" }).slice(1)).score === 99999 && V.parseDefi(V.defiLink("b", { seed: "abcdef", name: "a", score: -5, check: "x" }).slice(1)).score === 0);
t("lien hostile : graine trop courte, majuscules, symboles → ignoré", V.parseDefi("?defi=abc") === null && V.parseDefi("?defi=ABCDEF") === null && V.parseDefi("?defi=ab%3Cscript") === null && V.parseDefi("?x=1") === null && V.parseDefi("") === null && V.parseDefi(null) === null && V.parseDefi("?defi=abcdefghijklm") === null);
t("lien hostile : score hors format, somme de contrôle fausse, prénom HTML, encodage cassé", (function () { const a = V.parseDefi("?defi=abcdef&s=999999&c=ABC&n=%3Cimg%20src%3Dx%3E"), b = V.parseDefi("?defi=abcdef&s=-5&n=%E0%A4%A"), c = V.parseDefi("?defi=abcdef&s=12abc"); return a.score === null && a.check === "" && !/[<>=]/.test(a.name) && b.score === null && b.name === "Un ami" && c.score === null; })());
t("lien avec d'autres paramètres (salle) : le défi est quand même lu", (V.parseDefi("?room=123456&defi=abcdef&n=Ana&s=10") || {}).seed === "abcdef" && V.parseDefi("?defi=abcdef&room=1").score === null);
t("comparaison des scores", V.compare(500, 300).verdict === "win" && V.compare(500, 300).diff === 200 && V.compare(300, 500).verdict === "lose" && V.compare(7, 7).verdict === "tie" && V.compare(5, null).verdict === "solo");
const txt = V.defiText({ name: "Zoé", score: 840, correct: 8, total: 10, url: "https://x/y?defi=abcdef" });
t("texte du défi : nom, score, mêmes questions, lien", /Je te défie/.test(txt) && txt.includes("Zoé : 840 pts (8/10)") && /Mêmes 10 questions/.test(txt) && txt.endsWith("https://x/y?defi=abcdef") && /J’ai relevé/.test(V.defiText({ name: "A", score: 1, correct: 1, total: 10, rematch: true, vs: "🏆 test" })));

/* ---------- sprint Vrai/Faux ---------- */
const deck = V.sprintDeck(Q, D.eligible, rnd("sp"), 120), deck2 = V.sprintDeck(Q, D.eligible, rnd("sp"), 120), byQ = {}; Q.forEach(q => { byQ[q.question] = q; });
t("sprint : 120 phrases, toutes différentes, reproductibles", deck.length === 120 && new Set(deck.map(c => c.question)).size === 120 && JSON.stringify(deck) === JSON.stringify(deck2) && JSON.stringify(deck) !== JSON.stringify(V.sprintDeck(Q, D.eligible, rnd("autre"), 120)));
t("sprint : « vrai » = la bonne réponse, « faux » = un leurre de la même question", deck.every(c => { const src = byQ[c.question]; return c.answer === src.answers[0] && (c.truth ? c.shown === src.answers[0] : (c.shown !== src.answers[0] && src.answers.indexOf(c.shown) > 0)); }));
t("sprint : vrai/faux équilibrés et jamais plus de 3 de suite", (function () { const tr = deck.filter(c => c.truth).length; let run = 1, max = 1; for (let i = 1; i < deck.length; i++) { run = deck[i].truth === deck[i - 1].truth ? run + 1 : 1; max = Math.max(max, run); } return tr > 40 && tr < 80 && max <= 3; })());
t("sprint : aucune réponse du type « Toutes les réponses » ou « Aucune »", deck.every(c => !/^(toutes?|tous|aucune?|les deux)\b/i.test(c.shown)));
t("sprint : paquet vide ou petit sans erreur", V.sprintDeck([], D.eligible, rnd("x"), 10).length === 0 && V.sprintDeck(Q.slice(0, 3), D.eligible, rnd("x"), 10).length <= 3 && V.sprintDeck(null, D.eligible, rnd("x"), 10).length === 0);
let st = V.sprintNew(); const g = [];
for (let i = 0; i < 12; i++) { st = V.sprintStep(st, true); g.push(st.delta); }
t("sprint : points croissants avec le combo (12, 14 … 30) puis plafonnés à 30", g.slice(0, 10).join() === "12,14,16,18,20,22,24,26,28,30" && g[10] === 30 && g[11] === 30 && st.combo === 12 && st.bestCombo === 12 && st.right === 12);
const st2 = V.sprintStep(st, false);
t("sprint : une erreur coûte 10 pts et 4 s, remet le combo à zéro mais garde le meilleur", st2.delta === -10 && st2.score === st.score - 10 && st2.penalty === 4 && st2.combo === 0 && st2.bestCombo === 12 && st2.wrong === 1);
t("sprint : le score ne descend jamais sous zéro", V.sprintStep(V.sprintNew(), false).score === 0 && V.sprintStep(V.sprintStep(V.sprintNew(), true), false).score >= 0 && V.sprintStep(V.sprintNew(), false).delta === 0);
t("sprint : l'ancien état n'est pas modifié (fonction pure)", st.score > 0 && V.sprintStep(st, false) !== st && st.wrong === 0);
t("rangs : Tortue → Légende selon le score", V.rankOf(0) === "Tortue 🐢" && V.rankOf(99) === "Tortue 🐢" && V.rankOf(100) === "Lapin 🐇" && V.rankOf(799) === "Faucon 🦅" && V.rankOf(5000) === "Légende 🌟" && V.rankOf(undefined) === "Tortue 🐢");
const r1 = V.sprintRecord(null, { score: 300, right: 15, wrong: 3, bestCombo: 9 }), r2 = V.sprintRecord(r1.store, { score: 200, right: 10, wrong: 5, bestCombo: 4 }), r3 = V.sprintRecord(r2.store, { score: 301, right: 1, wrong: 0, bestCombo: 12 });
t("record du sprint : seulement si on bat le meilleur ; parties, bonnes et mauvaises cumulées", r1.record && !r2.record && r3.record && r3.store.best === 301 && r3.store.games === 3 && r3.store.right === 26 && r3.store.wrong === 8 && r3.store.bestCombo === 12);
t("record : mémoire corrompue ignorée", V.sprintRecord({ best: "x", games: -4 }, { score: 5, right: 1, wrong: 0, bestCombo: 1 }).store.games === 1 && V.sprintRecord("zz", { score: 5, right: 1, wrong: 0, bestCombo: 1 }).record === true);
t("texte du sprint : score, précision, combo, rang et lien", V.sprintText({ score: 420, right: 20, wrong: 5, bestCombo: 9 }, "https://x/").split("\n").join("|") === "⚡ Sprint Vrai/Faux — Qui suis-je ?|🏁 420 pts · 20/25 · 🔥 combo 9 · Guépard 🐆|https://x/");

/* ---------- révision espacée ---------- */
const DAY = 86400000, NOW = Date.UTC(2026, 11, 16, 12), q1 = { category: "📊 Excel et tableurs", question: "Question de test numéro un ?", answers: ["a", "b", "c", "d"], correct: 0, correction: "Parce que." };
let rv = V.revRecord(null, q1, true, NOW);
t("révision : une bonne réponse sur une question inconnue ne crée rien", Object.keys(rv.items).length === 0);
rv = V.revRecord(rv, q1, false, NOW);
t("révision : une erreur crée l'élément, à réviser tout de suite", Object.keys(rv.items).length === 1 && V.revCounts(rv, NOW).due === 1 && rv.items[V.revKey(q1)].b === 0 && rv.items[V.revKey(q1)].w === 1);
rv = V.revRecord(rv, q1, false, NOW + 1000);
t("révision : une 2e erreur incrémente le compteur sans doublon", Object.keys(rv.items).length === 1 && rv.items[V.revKey(q1)].w === 2);
const delays = []; for (let i = 0; i < 4; i++) { rv = V.revRecord(rv, q1, true, NOW); const it = rv.items[V.revKey(q1)]; delays.push(it.b + ":" + Math.round((it.due - NOW) / DAY)); }
t("révision : 1 jour, 3 jours, 7 jours puis 21 jours entre deux révisions réussies", delays.join() === "1:1,2:3,3:7,4:21");
t("révision : pas à réviser avant l'échéance, à réviser après", V.revCounts(rv, NOW + 20 * DAY).due === 0 && V.revCounts(rv, NOW + 21 * DAY).due === 1);
rv = V.revRecord(rv, q1, true, NOW + 21 * DAY);
t("révision : une 5e réussite = question maîtrisée, retirée de la liste", V.revCounts(rv, NOW + 99 * DAY).total === 0 && rv.mastered === 1);
rv = V.revRecord(null, q1, false, NOW); rv = V.revRecord(rv, q1, true, NOW); rv = V.revRecord(rv, q1, false, NOW + 2 * DAY);
t("révision : une erreur remet la question dans la première boîte", rv.items[V.revKey(q1)].b === 0 && V.revCounts(rv, NOW + 2 * DAY).due === 1);
const q2 = Object.assign({}, q1, { question: "Question de test numéro deux ?" }), q3 = Object.assign({}, q1, { question: "Question de test numéro trois ?" });
let rv2 = V.revRecord(V.revRecord(V.revRecord(null, q3, false, NOW + 5), q2, false, NOW), q1, false, NOW + 9); rv2 = V.revRecord(rv2, q2, true, NOW + 10);
const due = V.revDue(rv2, NOW + 1000);
t("révision : seules les questions dues, les plus anciennes échéances d'abord", due.length === 2 && due[0].item.q === q3.question && due[1].item.q === q1.question);
const qa = { category: "c", question: "Question A de test ?" }, qb = { category: "c", question: "Question B de test ?" };
let rv3 = V.revRecord(V.revRecord(null, qa, false, NOW - 10 * DAY), qa, true, NOW - 10 * DAY); rv3 = V.revRecord(rv3, qb, false, NOW);
t("révision : les questions de la première boîte passent avant celles des boîtes suivantes", V.revDue(rv3, NOW + 1000).map(d => d.item.q).join("|") === qb.question + "|" + qa.question);
const lookup = key => ({ [V.revKey(q1)]: q1, [V.revKey(q3)]: q3 })[key] || null, rq = V.revQuestions(rv2, NOW + 1000, 10, lookup, rnd("rq"));
t("révision : questions prêtes à jouer, réponses mélangées, bonne réponse conservée, éléments disparus ignorés", rq.length === 2 && rq.every(q => q.answers[q.correct] === "a" && q.answers.slice().sort().join("") === "abcd" && q.correction === "Parce que."));
t("révision : limite du nombre de questions", V.revQuestions(rv2, NOW + 1000, 1, lookup, rnd("rq")).length === 1);
t("révision : prochaine échéance", V.revNext(rv2, NOW + 1000) > NOW + 1000 && V.revNext(V.revClean(null), NOW) === 0);
let big = null; for (let i = 0; i < 460; i++) big = V.revRecord(big, { category: "c", question: "Question numéro " + i + " ?" }, false, NOW + i);
t("révision : 400 éléments au plus (les plus anciens partent d'abord)", Object.keys(big.items).length === 400 && !big.items[V.revKey({ category: "c", question: "Question numéro 0 ?" })] && !!big.items[V.revKey({ category: "c", question: "Question numéro 459 ?" })]);
const evil = JSON.parse('{"items":{"__proto__":{"q":"x","c":"y","b":0,"due":1},"~ok":{"q":"Une question ?","c":"cat","b":99,"due":"abc","w":-3},"~bad":{"q":5,"c":"z"},"constructor":{"q":"x","c":"y"}},"mastered":"7"}'), cl = V.revClean(evil);
t("mémoire corrompue ou hostile : nettoyée, aucune pollution de prototype", Object.keys(cl.items).join() === "~ok" && cl.items["~ok"].b === 4 && cl.items["~ok"].due === 0 && cl.items["~ok"].w === 1 && cl.mastered === 7 && ({}).q === undefined && ({}).b === undefined && V.revClean("zz").mastered === 0 && V.revClean([1, 2]).mastered === 0);
t("révision : une catégorie ou une question « __proto__ » ne casse rien", (function () { const r = V.revRecord(null, { category: "__proto__", question: "__proto__" }, false, NOW); return Object.keys(r.items).length === 1 && ({}).question === undefined; })());
t("révision : question sans texte ignorée", Object.keys(V.revRecord(null, { category: "c" }, false, NOW).items).length === 0 && Object.keys(V.revRecord(null, null, false, NOW).items).length === 0);

/* ---------- médailles et diplôme ---------- */
t("médailles : 5/10 bronze, 8/10 argent, 10/10 or, en dessous rien, moins de 5 questions rien", V.medalRank(4, 10) === 0 && V.medalRank(5, 10) === 1 && V.medalRank(7, 10) === 1 && V.medalRank(8, 10) === 2 && V.medalRank(9, 10) === 2 && V.medalRank(10, 10) === 3 && V.medalRank(3, 3) === 0 && V.medalRank(5, 5) === 3 && V.medalRank(0, 0) === 0);
let m = V.masteryRecord(null, "📊 Excel et tableurs", 6, 10, NOW);
t("médailles : première médaille signalée comme nouvelle", m.rank === 1 && m.isNew && m.top === 1);
m = V.masteryRecord(m.store, "📊 Excel et tableurs", 3, 10, NOW + 1);
t("médailles : un mauvais essai ne retire jamais une médaille et ne baisse pas le meilleur score", m.rank === 0 && !m.isNew && m.top === 1 && m.store.themes["~📊 Excel et tableurs"].best === 6 && m.store.themes["~📊 Excel et tableurs"].plays === 2);
m = V.masteryRecord(m.store, "📊 Excel et tableurs", 10, 10, NOW + 2);
t("médailles : passer à l'or est signalé, le meilleur score monte", m.isNew && m.top === 3 && m.store.themes["~📊 Excel et tableurs"].best === 10);
m = V.masteryRecord(m.store, "🦈 Wireshark et analyse réseau", 8, 10, NOW); m = V.masteryRecord(m.store, "🎨 Canva et design graphique", 5, 10, NOW);
t("médailles : résumé or / argent / bronze", JSON.stringify(V.masterySummary(m.store, 243)) === JSON.stringify({ bronze: 1, silver: 1, gold: 1, any: 3, total: 243 }) && V.masterySummary(null, 5).any === 0);
t("médailles : mémoire hostile nettoyée", Object.keys(V.masteryClean({ themes: JSON.parse('{"__proto__":{"m":3},"~ok":{"m":99,"best":"x"},"bad":{"m":1}}') }).themes).join() === "~ok" && V.masteryClean({ themes: JSON.parse('{"~ok":{"m":99}}') }).themes["~ok"].m === 3 && V.masteryClean(5).themes && ({}).m === undefined);
t("diplôme : dès 8/10 (et au moins 5 questions)", V.diplomaOk(8, 10) && V.diplomaOk(10, 10) && !V.diplomaOk(7, 10) && !V.diplomaOk(4, 4) && V.diplomaOk(5, 5));
t("mentions : bien, très bien, félicitations du jury", V.mention(8, 10) === "Bien" && V.mention(9, 10) === "Très bien" && V.mention(10, 10) === "Félicitations du jury");
t("nom de fichier du diplôme : sans accents ni émoji", V.diplomaFile("📊 Excel et tableurs") === "diplome-excel-et-tableurs.png" && V.diplomaFile("Écriture élégante !!") === "diplome-ecriture-elegante.png" && /^diplome-[a-z0-9-]*\.png$/.test(V.diplomaFile("🦈🦈")));
t("mélange d'une question : bonne réponse suivie, réponses conservées", (function () { const s = V.shuffled(q1, rnd("sh")); return s.answers[s.correct] === "a" && s.answers.slice().sort().join("") === "abcd" && s.question === q1.question; })());
/* ---------- réserve fixe (Défi du jour et défi ami) ---------- */
const pool = D.bankPool(V35_BANK), poolRev = D.bankPool(Object.fromEntries(Object.keys(V35_BANK).reverse().map(k => [k, V35_BANK[k]])));
t("banque fixe : toute la banque lue telle quelle (bonne réponse en 1re position, source officielle)", pool.length > 14000 && pool.every(q => q.source === "officiel" && q.correct === 0 && q.answers.length === 4));
t("banque fixe : le même tirage du jour, quel que soit l'ordre des thèmes", JSON.stringify(D.dailySet(pool, "defi-abc123")) === JSON.stringify(D.dailySet(poolRev, "defi-abc123")) && D.dailySet(pool, "defi-abc123").length === 10);
t("banque fixe : lignes mal formées et banque vide ignorées", D.bankPool(null).length === 0 && D.bankPool({ a: ["f|q|b|c|d"], b: "pas un tableau", c: ["m|Question ok ?|A|B|C|D|  explication  "] }).length === 1 && D.bankPool({ c: ["m|Question ok ?|A|B|C|D|  explication  "] })[0].correction === "explication");
/* ---------- 🎓 certifications ---------- */
t("niveaux : 2/10 Initié, 4/10 Apprenti, 6/10 Confirmé, 8/10 Expert, 10/10 Grand Maître", [[1, 0], [2, 1], [3, 1], [4, 2], [5, 2], [6, 3], [7, 3], [8, 4], [9, 4], [10, 5]].every(a => V.certLevel(a[0], 10) === a[1]) && V.CERT.map(c => c.name + c.need).join() === "Pas encore certifié0,Initié2,Apprenti4,Confirmé6,Expert8,Grand Maître10");
t("niveaux : moins de 5 questions, zéro bonne réponse ou valeurs absurdes → 0 ; sous 10 questions, plafond Confirmé", V.certLevel(4, 4) === 0 && V.certLevel(0, 10) === 0 && V.certLevel(-3, 10) === 0 && V.certLevel(NaN, 10) === 0 && V.certLevel(5, 5) === 3 && V.certLevel(9, 9) === 3 && V.certLevel(3, 5) === 3 && V.certLevel(1, 5) === 1 && V.certLevel(99, 10) === 5);
t("grades : Débutant → Légende vivante, progression vers le suivant", V.gradeFor(0).name === "Débutant" && V.gradeFor(6).name === "Initié" && V.gradeFor(57).name === "Confirmé" && V.gradeFor(57).next.name === "Expert" && V.gradeFor(400).name === "Grand Maître" && V.gradeFor(99999).name === "Légende vivante" && V.gradeFor(99999).next === null && V.gradeFor(75).pct === 50 && V.gradeFor(-5).idx === 0);
const c1 = V.masteryRecord(null, "T", 6, 10, 1), c2 = V.masteryRecord(c1.store, "T", 2, 10, 2), c3 = V.masteryRecord(c2.store, "T", 10, 10, 3);
t("niveau mémorisé : monte avec le meilleur résultat, ne redescend jamais, signale le nouveau niveau", c1.lv === 3 && c1.lvNew && c2.lv === 3 && !c2.lvNew && c2.run === 1 && c3.lv === 5 && c3.lvNew && c3.prevLv === 3 && c3.store.themes["~T"].lv === 5);
t("ancien carnet sans niveau : le niveau est déduit du meilleur score", V.masteryClean({ themes: { "~Old": { n: "Old", m: 2, best: 8, tot: 10, plays: 3 }, "~Hack": { n: "x", lv: 99, best: 0, tot: 0 } } }).themes["~Old"].lv === 4 && V.masteryClean({ themes: { "~Hack": { lv: 99 } } }).themes["~Hack"].lv === 5);
const cs = V.certSummary({ themes: { "~A": { n: "A", best: 10, tot: 10, lv: 5 }, "~B": { n: "B", best: 4, tot: 10 }, "~C": { n: "C", best: 4, tot: 10 } } }, 243);
t("résumé : effectifs par niveau, points, grade, Grand Maîtres", JSON.stringify(cs.counts) === "[0,0,2,0,0,1]" && cs.points === 9 && cs.certified === 3 && cs.masters === 1 && cs.max === 1215 && cs.grade.name === "Initié" && V.certSummary(null, 5).points === 0);
t("texte de partage : niveau, thème, score, lien facultatif", V.certText("📊 Excel", 8, 10, 4, "https://x/").startsWith("🎓 Certification « Expert » 🎓 — 📊 Excel\n🎯 8/10") && V.certText("T", 2, 10, 1, "").indexOf("http") === -1);
t("fichier : « certificat-… » ou « diplome-… » selon le niveau", V.diplomaFile("📊 Excel", "certificat") === "certificat-excel.png" && V.diplomaFile("📊 Excel") === "diplome-excel.png");
/* ---------- 🔢 longueurs 5 à 50, « toutes », partie ---------- */
t("niveaux en pourcentage, quelle que soit la longueur (10 → 50 questions)", [[20, 50, 2, 0], [10, 50, 1, 1], [20, 50, 2, 2]].every(a => true) && V.certLevel(10, 50) === 1 && V.certLevel(20, 50) === 2 && V.certLevel(30, 50) === 3 && V.certLevel(40, 50) === 4 && V.certLevel(50, 50) === 5 && V.certLevel(9, 50) === 0 && V.certLevel(120, 150) === 4 && V.certLevel(150, 150) === 5 && V.certLevel(29, 50) === 2);
t("score nécessaire pour chaque niveau : arrondi au-dessus (6/10, 15/25, 30/50)", V.needFor(3, 10) === 6 && V.needFor(3, 25) === 15 && V.needFor(5, 50) === 50 && V.needFor(1, 15) === 3 && V.needFor(2, 15) === 6 && V.needFor(4, 7) === 6 && [5, 10, 15, 20, 25, 30, 35, 40, 45, 50].every(n => [1, 2, 3, 4, 5].every(l => V.certLevel(V.needFor(l, n), n) >= Math.min(l, n < 10 ? 3 : 5) && (V.needFor(l, n) === 0 || V.certLevel(V.needFor(l, n) - 1, n) < Math.min(l, n < 10 ? 3 : 5) || n < 10 && l > 3))));
t("longueurs d'entraînement : 5 à 50 par pas de 5 ou « toutes », valeur par défaut 10", V.LENS.join() === "5,10,15,20,25,30,35,40,45,50" && V.lenClean(25) === 25 && V.lenClean("25") === 25 && V.lenClean("all") === "all" && V.lenClean(7) === 10 && V.lenClean(null) === 10 && V.lenClean("<b>") === 10 && V.lenClean(1e9) === 10);
t("nombre de questions : plafonné au nombre de questions du thème, « toutes » jusqu'à 300", V.lenCount(50, 30) === 30 && V.lenCount(10, 200) === 10 && V.lenCount("all", 123) === 123 && V.lenCount("all", 999) === 300 && V.lenCount(15, 0) === 0 && V.lenCount("zzz", 40) === 10);
const rs = [{ q: { category: "A", question: "1" }, mine: 0, correct: 0 }, { q: { category: "A", question: "2" }, mine: 1, correct: 0 }, { q: { category: "A", question: "3" }, mine: null, correct: 2 }, { q: { category: "A", question: "4" }, mine: -1, correct: 0 }, { q: { category: "__proto__", question: "5" }, mine: 3, correct: 3 }, { q: { category: "B" }, mine: 0, correct: 0 }, null, { q: {}, mine: 0, correct: 0 }, { q: { category: 7 }, mine: 0, correct: 0 }];
const gr = V.groupRounds(rs);
t("parties : regroupement par thème, question sans réponse ou à -1 = fausse, thème « __proto__ » inoffensif, entrées invalides ignorées", gr.length === 3 && JSON.stringify(gr[0]) === '{"cat":"A","correct":1,"total":4}' && gr[1].cat === "__proto__" && gr[1].correct === 1 && gr[2].cat === "B" && ({}).polluted === undefined && V.groupRounds(null).length === 0);
t("parties : score global (bonnes réponses, total, pourcentage), entrées vides ignorées, questions sans thème comptées", JSON.stringify(V.gameStats(rs)) === '{"correct":5,"total":8,"pct":63}' && JSON.stringify(V.gameStats([null, { q: null }, { q: { category: "A" }, mine: 1, correct: 1 }])) === '{"correct":1,"total":1,"pct":100}' && JSON.stringify(V.gameStats([])) === '{"correct":0,"total":0,"pct":0}' && V.gameStats(undefined).total === 0);
const b1 = V.masteryRecord(null, "T", 5, 5, 1), b2 = V.masteryRecord(b1.store, "T", 40, 50, 2), b3 = V.masteryRecord(b2.store, "T", 5, 5, 3), b4 = V.masteryRecord(b3.store, "T", 45, 50, 4), b5 = V.masteryRecord(b4.store, "T", 45, 50, 5);
t("meilleur résultat conservé par niveau puis pourcentage puis longueur (5/5 Confirmé < 40/50 Expert < 45/50 Expert)", b1.lv === 3 && b2.lv === 4 && b2.store.themes["~T"].best === 40 && b3.store.themes["~T"].best === 40 && b4.store.themes["~T"].best === 45 && b4.lv === 4 && !b5.lvNew && b5.store.themes["~T"].plays === 5);
t("parties : la « question impossible » bonus n'est comptée ni dans le score ni dans les thèmes", JSON.stringify(V.gameStats([{ q: { category: "A", question: "1" }, mine: 0, correct: 0 }, { q: { category: "💀 Question impossible", question: "2", impossible: true }, mine: -1, correct: 1 }])) === '{"correct":1,"total":1,"pct":100}' && V.groupRounds([{ q: { category: "💀 Question impossible", question: "2", impossible: true }, mine: -1, correct: 1 }]).length === 0);
const bd = V.masteryRecord(V.masteryRecord(null, "T", 5, 5, 111).store, "T", 6, 10, 222);
t("date du meilleur résultat mémorisée (et conservée si un essai moins bon suit)", V.masteryRecord(null, "T", 6, 10, 111).store.themes["~T"].bt === 111 && bd.store.themes["~T"].bt === 111 && V.masteryRecord(bd.store, "T", 10, 10, 333).store.themes["~T"].bt === 333 && V.masteryClean({ themes: { "~O": { n: "O", t: 77 } } }).themes["~O"].bt === 77);
console.log("V69 : " + ok + " OK, " + ko + " échec(s)");
process.exitCode = ko ? 1 : 0;
