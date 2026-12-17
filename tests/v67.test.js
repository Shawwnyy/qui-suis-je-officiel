/* 🧰📱 V67 — thèmes (catalogue, recherche, entraînement) et liens de partage      node tests/v67.test.js
   Vraie banque de questions ; hasard maîtrisé (aucune dépendance à l'horloge). */
const fs = require("fs"), vm = require("vm"), path = require("path");
const V = require("../js/patches/063-v67-menus.js"), D = require("../js/patches/062-v66-extras.js");
let ok = 0, ko = 0;
function t(label, cond) { if (cond) ok++; else { ko++; console.log("ÉCHEC :", label); } }

global.V35_BANK = {}; const dir = path.join(__dirname, "../js/data/bank");
fs.readdirSync(dir).filter(f => /^\d+-.*\.js$/.test(f) && !f.startsWith("999")).sort().forEach(f => vm.runInThisContext(fs.readFileSync(path.join(dir, f), "utf8")));
const L = { f: "facile", m: "moyen", d: "difficile", i: "impossible" }, Q = [];
Object.keys(V35_BANK).forEach(c => V35_BANK[c].forEach(s => { const p = s.split("|"); const q = { category: c, difficulty: L[p[0]] || "moyen", question: p[1], answers: [p[2], p[3], p[4], p[5]], correct: 0, source: "officiel", v35: true }; if (p[6]) q.correction = p[6]; Q.push(q); }));

/* ---------- les 11 nouveaux thèmes « logiciels » ---------- */
t("11 nouveaux thèmes déclarés, tous présents dans la banque", V.NEW_THEMES.length === 11 && V.NEW_THEMES.every(n => Array.isArray(V35_BANK[n])));
t("chaque nouveau thème compte au moins 28 questions", V.NEW_THEMES.every(n => V35_BANK[n].length >= 28));
t("au moins 380 questions ajoutées au total", V.NEW_THEMES.reduce((a, n) => a + V35_BANK[n].length, 0) >= 380);
t("les 4 niveaux de difficulté sont présents dans chaque nouveau thème (facile, moyen, difficile, impossible)", V.NEW_THEMES.every(n => { const d = new Set(V35_BANK[n].map(s => s.split("|")[0])); return ["f", "m", "d", "i"].every(k => d.has(k)); }));
t("les sujets demandés sont couverts : Wireshark, Excel, PowerPoint, Canva, YouTube", ["Wireshark", "Excel", "PowerPoint", "Canva", "YouTube"].every(w => V.NEW_THEMES.some(n => n.indexOf(w) >= 0)));
t("aucune question n'a deux fois la même bonne réponse parmi ses propositions, et les 4 propositions sont différentes", V.NEW_THEMES.every(n => V35_BANK[n].every(s => { const p = s.split("|"); return new Set(p.slice(2, 6).map(x => x.trim().toLowerCase())).size === 4; })));
t("les bonnes réponses ne sont pas toujours les plus longues (pas de biais évident)", (function () { let longest = 0, tot = 0; V.NEW_THEMES.forEach(n => V35_BANK[n].forEach(s => { const a = s.split("|").slice(2, 6); tot++; if (a[0].length > Math.max(a[1].length, a[2].length, a[3].length)) longest++; })); return longest / tot < 0.5; })());

/* ---------- catalogue ---------- */
const TH = V.themes(Q, D.eligible);
t("catalogue : un thème par catégorie, nombres cohérents", TH.length === Object.keys(V35_BANK).length && TH.reduce((a, x) => a + x.total, 0) === Q.length && TH.every(x => x.playable <= x.total));
t("catalogue : trié sans tenir compte des émojis ni des accents", (function () { for (let i = 1; i < TH.length; i++) if (V.norm(TH[i - 1].label) > V.norm(TH[i].label)) return false; return true; })());
t("catalogue : les 11 nouveaux thèmes sont marqués « nouveau » et jouables en entraînement", TH.filter(x => x.isNew).length === 11 && TH.filter(x => x.isNew).every(x => x.playable >= 20));
t("libellé sans émoji", V.labelOf("🦈 Wireshark et analyse réseau") === "Wireshark et analyse réseau" && V.labelOf("📽️ PowerPoint et présentations") === "PowerPoint et présentations" && V.labelOf("Sans émoji") === "Sans émoji");
t("norm : accents, majuscules, ponctuation, espaces", V.norm("  Écriture ÉLÉGANTE ! ") === "ecriture elegante" && V.norm(null) === "" && V.norm("Excel/Tableurs") === "excel tableurs");
t("recherche : « excel » trouve le thème Excel", V.search(TH, "excel").some(x => x.name === "📊 Excel et tableurs"));
t("recherche : accents et majuscules ignorés (« RESEAU »)", V.search(TH, "RESEAU").some(x => x.name === "🦈 Wireshark et analyse réseau"));
t("recherche : tous les mots doivent correspondre (« google microsoft »)", V.search(TH, "google microsoft").length === 1 && V.search(TH, "google microsoft")[0].name === "☁️ Gmail, Google et Microsoft 365");
t("recherche vide = tout le catalogue ; recherche absurde = rien", V.search(TH, "  ").length === TH.length && V.search(TH, "zzzqqqxxx").length === 0);
t("recherche : une expression régulière ou du HTML saisi n'a aucun effet de bord", V.search(TH, ".*").length === TH.length && V.search(TH, "<script>").every(x => /script/i.test(x.name)) && V.search(TH, "(((").length === TH.length && V.search(TH, "[a-").length > 0);
t("catalogue : un nom de catégorie « __proto__ » ne casse rien", (function () { const l = V.themes([{ category: "__proto__", question: "Une question assez longue ?", answers: ["a", "b", "c", "d"], correct: 0, difficulty: "facile", source: "officiel" }, { category: "constructor", question: "Une autre question assez longue ?", answers: ["a", "b", "c", "d"], correct: 0, difficulty: "facile" }], D.eligible); return l.length === 2 && l.every(x => x.total === 1) && ({}).total === undefined; })());

/* ---------- entraînement ---------- */
function rnd(seed) { return D.rngFor(seed); }
const XL = "📊 Excel et tableurs", S1 = V.practiceSet(Q, XL, D.eligible, rnd("a"), 10), S2 = V.practiceSet(Q, XL, D.eligible, rnd("b"), 10);
t("entraînement : 10 questions du thème demandé, toutes différentes", S1.length === 10 && S1.every(q => q.category === XL) && new Set(S1.map(q => q.question)).size === 10);
t("entraînement : mêmes graines = mêmes questions ; graines différentes = tirages différents", JSON.stringify(S1) === JSON.stringify(V.practiceSet(Q, XL, D.eligible, rnd("a"), 10)) && JSON.stringify(S1) !== JSON.stringify(S2));
const byQ = {}; Q.forEach(q => { byQ[q.question] = q; });
t("entraînement : la bonne réponse suit le mélange (vérifié contre la banque)", S1.concat(S2).every(q => { const src = byQ[q.question]; return q.answers[q.correct] === src.answers[0] && q.answers.slice().sort().join("|") === src.answers.slice().sort().join("|"); }));
t("entraînement : du plus facile au plus difficile", (function () { const r = { facile: 0, moyen: 1, difficile: 2, impossible: 3 }; for (let i = 1; i < S1.length; i++) if (r[S1[i].difficulty] < r[S1[i - 1].difficulty]) return false; return true; })());
t("entraînement : nombre demandé respecté, minimum 3", V.practiceSet(Q, XL, D.eligible, rnd("c"), 5).length === 5 && V.practiceSet(Q, XL, D.eligible, rnd("c"), 1).length === 3 && V.practiceSet(Q, XL, D.eligible, rnd("c"), 500).length === V.themes(Q, D.eligible).find(x => x.name === XL).playable);
t("entraînement : thème inconnu ou trop petit = jeu vide", V.practiceSet(Q, "Inconnu", D.eligible, rnd("a"), 10).length === 0 && V.practiceSet([Q[0], Q[1]], Q[0].category, D.eligible, rnd("a"), 10).length === 0);
t("entraînement : jamais de question dérivée ou avec image", (function () { const bad = [{ category: "T", question: "Question dérivée numéro un ?", answers: ["a", "b", "c", "d"], correct: 0, difficulty: "facile", source: "officiel", variant: "x" }, { category: "T", question: "Question avec une image ici ?", answers: ["a", "b", "c", "d"], correct: 0, difficulty: "facile", source: "officiel", media: { t: 1 } }, { category: "T", question: "Question normale numéro un ?", answers: ["a", "b", "c", "d"], correct: 0, difficulty: "facile", source: "officiel" }, { category: "T", question: "Question normale numéro deux ?", answers: ["a", "b", "c", "d"], correct: 1, difficulty: "moyen", source: "officiel" }, { category: "T", question: "Question normale numéro trois ?", answers: ["a", "b", "c", "d"], correct: 2, difficulty: "d", source: "officiel" }]; const s = V.practiceSet(bad, "T", D.eligible, rnd("z"), 10); return s.length === 3 && s.every(q => /normale/.test(q.question)); })());
t("tout thème « logiciels » permet l'entraînement complet de 10 questions, sans rien de vide", V.NEW_THEMES.every(n => { const s = V.practiceSet(Q, n, D.eligible, rnd(n), 10); return s.length === 10 && s.every(q => q.question && q.answers.length === 4 && q.answers.every(a => a) && q.correct >= 0 && q.correct < 4); }));

/* ---------- soirée, liens, nouveautés ---------- */
const night = D.addToNight(null, "123456", [{ name: "Ana", score: 100 }, { name: "Bob", score: 300 }]);
t("soirée : visible seulement dans la salle concernée", V.nightRows(night, "123456", D.nightRanking).rows[0].name === "Bob" && V.nightRows(night, "999999", D.nightRanking) === null && V.nightRows(null, "1", D.nightRanking) === null && V.nightRows("x", "1", D.nightRanking) === null && V.nightRows({ room: "1", games: 0, rows: {} }, "1", D.nightRanking) === null);
t("lien de partage : seulement en http(s), sans paramètre", V.shareLink({ protocol: "https:", origin: "https://shawwnyy.github.io", pathname: "/qui-suis-je-officiel/" }) === "https://shawwnyy.github.io/qui-suis-je-officiel/" && V.shareLink({ protocol: "file:", origin: "null", pathname: "/x/index.html" }) === "" && V.shareLink(null) === "");
t("nouveautés : V71, V70, V69, V68, V67, V66 et V65 décrites", V.NEWS.map(n => n.v).join() === "V71,V70,V69,V68,V67,V66,V65" && V.NEWS.every(n => n.l.length >= 3));
console.log("V67 : " + ok + " OK, " + ko + " échec(s)");
process.exitCode = ko ? 1 : 0;
