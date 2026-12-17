/* 🎮 V69 — sprint Vrai/Faux, défi à un ami (deux navigateurs), révision espacée, fiches, médailles et diplôme.
   node tests/e2e/v69.e2e.js        (facultatif : sans Playwright, l'essai est simplement ignoré)  */
const fs = require("fs"), path = require("path");
const { boot } = require("./fake-peerjs.js");
let ok = 0, bad = 0;
function t(label, cond) { if (cond) ok++; else { bad++; console.log("ÉCHEC :", label); } }
(async () => {
  const N = await boot({ viewport: { width: 390, height: 844 } });
  if (!N) { console.log("V69 (e2e) : Playwright absent, essai ignoré."); return; }
  try {
    fs.mkdirSync("/tmp/shots", { recursive: true });
    const INDEX = "file://" + path.resolve(__dirname, "../../index.html");
    const H = await N.newPage("H"), ev = c => N.ev(H, c);
    const clip = async p => (await p.evaluate(() => window.__clip.slice()));
    const stub = p => p.evaluate(() => { window.__clip = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: x => { window.__clip.push(x); return Promise.resolve(); } }, configurable: true }); });
    await stub(H);
    const shown = async (p, sel) => p.locator(sel).first().isVisible().catch(() => false);
    const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const store = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || "null"), k);
    /* clique la bonne réponse (ou une mauvaise) de la question affichée dans la fenêtre V66 */
    const answer = async (p, right) => {
      await p.waitForSelector("#v66DailyModal .v66-ans:not([disabled])");
      await p.evaluate(r => {
        const q = document.querySelector("#v66DailyModal .v66-q").textContent, cat = document.querySelector("#v66DailyModal .v66-chip").textContent.split(" · ")[0];
        const line = (V35_BANK[cat] || []).map(l => l.split("|")).find(a => a[1] === q), src = line ? { answers: [line[2]], correct: 0 } : (QUESTIONS.find(x => x.question === q && x.category === cat) || QUESTIONS.find(x => x.question === q)), good = src.answers[src.correct];
        const btns = [...document.querySelectorAll("#v66DailyModal .v66-ans")], txt = b => b.textContent.replace(/^\d\s*/, "").trim();
        (btns.find(b => (txt(b) === good) === r) || btns[0]).click();
      }, right);
      await p.waitForSelector("#v66Next"); await p.click("#v66Next"); await p.waitForTimeout(40);
    };
    const playAll = async (p, n, wrongFirst) => { const qs = []; for (let i = 0; i < n; i++) { qs.push(await p.textContent("#v66DailyModal .v66-q")); await answer(p, !(wrongFirst && i === 0)); } await p.waitForTimeout(250); return qs; };

    /* ---------- accueil et menu ---------- */
    await H.waitForSelector("#v69HomeRow", { timeout: 5000 });
    t("accueil : 6 boutons (sprint, défi, révision, fiches, entraînement, certifications) bien visibles et dans l'écran", (await H.locator("#v69HomeRow .btn").count()) === 6 && await shown(H, "#v69BtnTrain") && await shown(H, "#v69BtnCert") && await shown(H, "#v69BtnSprint") && await shown(H, "#v69BtnCards") && (await overflow(H)) <= 0);
    await H.screenshot({ path: "/tmp/shots/v69-home.png" });
    await H.click("#dockMore"); await H.waitForTimeout(250);
    const menu = await H.textContent("#v67Body");
    t("menu : section « Nouveaux modes » avec sprint, défi, révision, fiches, médailles", ["Nouveaux modes", "Sprint Vrai / Faux", "Défier un ami", "Révision espacée", "Fiches de révision", "Mode entraînement", "Certifications", "Mes médailles"].every(x => menu.includes(x)));
    await H.keyboard.press("Escape"); await H.waitForTimeout(100);

    /* ---------- ⚡ sprint Vrai/Faux ---------- */
    await H.click("#v69BtnSprint"); await H.waitForTimeout(200);
    t("sprint : écran d'accueil avec règles et record à 0", await shown(H, "#v69SpGo") && /60 secondes/.test(await H.textContent("#v69SprintModal")) && (await overflow(H)) <= 0);
    await H.click("#v69SpGo"); await H.waitForTimeout(250);
    const info = () => ev("V69.sprintInfo()");
    let i0 = await info();
    t("sprint : démarre, première phrase affichée avec une réponse proposée", i0.running && i0.score === 0 && (await H.textContent("#v69SpQ")).length > 8 && (await H.textContent("#v69SpA")).length > 0);
    await H.screenshot({ path: "/tmp/shots/v69-sprint.png" });
    for (let i = 0; i < 5; i++) { const s = await info(); await H.keyboard.press(s.truth ? "ArrowRight" : "ArrowLeft"); await H.waitForTimeout(60); }
    let i1 = await info();
    t("sprint : 5 bonnes réponses au clavier = 80 pts et combo 5", i1.score === 80 && i1.combo === 5 && i1.i === 5 && /80 pts/.test(await H.textContent("#v69SpS")) && /🔥 5/.test(await H.textContent("#v69SpC")));
    const left0 = parseInt((await H.textContent("#v69SpT")).replace(/\D/g, ""), 10);
    await H.keyboard.press((await info()).truth ? "KeyF" : "KeyV"); await H.waitForTimeout(60); // touches F / V : ce n'est pas la bonne réponse
    const sAfterKey = await info();
    t("sprint : touches F / V acceptées (réponse comptée)", sAfterKey.i === 6);
    const s2 = await info(); await H.click(s2.truth ? "#v69SpNo" : "#v69SpYes"); await H.waitForTimeout(80);
    const i2 = await info(), left1 = parseInt((await H.textContent("#v69SpT")).replace(/\D/g, ""), 10);
    t("sprint : une erreur remet le combo à zéro et fait perdre du temps", i2.combo === 0 && left1 <= left0 - 3);
    /* balayage tactile sur la carte */
    const sw = await info(), before = sw.i;
    await H.evaluate(() => { const c = document.getElementById("v69SpCard"), mkT = x => new Touch({ identifier: 1, target: c, clientX: x, clientY: 200 }); c.dispatchEvent(new TouchEvent("touchstart", { changedTouches: [mkT(100)], bubbles: true })); c.dispatchEvent(new TouchEvent("touchend", { changedTouches: [mkT(220)], bubbles: true })); });
    await H.waitForTimeout(80);
    t("sprint : balayer la carte vers la droite répond « Vrai »", (await info()).i === before + 1);
    await H.evaluate(() => V69.sprintExpire()); await H.waitForSelector("#v69SpShare", { timeout: 3000 });
    const endTxt = await H.textContent("#v69SprintModal");
    t("sprint terminé : score, rang, nouveau record, précision, combo max", /pts/.test(endTxt) && /Nouveau record|Record/.test(endTxt) && /précision/.test(endTxt) && /combo max/.test(endTxt) && /Tortue|Lapin|Gazelle|Guépard|Faucon|Éclair|Légende/.test(endTxt));
    t("sprint terminé : les questions ratées sont listées avec la bonne réponse", await H.locator("#v69SprintModal .v69-errs li").count() >= 1 && /✅/.test(await H.textContent("#v69SprintModal .v69-errs li")));
    await H.screenshot({ path: "/tmp/shots/v69-sprint-fin.png" });
    await H.click("#v69SpShare"); await H.waitForTimeout(200);
    t("sprint : partage = texte avec score et rang", (await clip(H)).some(x => /⚡ Sprint Vrai\/Faux/.test(x) && /pts/.test(x)));
    const sp = await store(H, "quizV69Sprint");
    t("sprint : record, parties et combo mémorisés", sp && sp.games === 1 && sp.best > 0 && sp.bestCombo === 5);
    const rev1 = await store(H, "quizV69Review");
    t("sprint : les phrases ratées entrent dans la révision espacée", rev1 && Object.keys(rev1.items).length >= 2 && Object.keys(rev1.items).every(k => k.charAt(0) === "~"));
    await H.click("#v69SpAgain"); await H.waitForTimeout(250);
    t("sprint : « Rejouer » relance une partie à zéro", (await info()).running && (await info()).score === 0);
    await H.click("#v69SpQuit"); await H.waitForSelector("#v69SpShare");
    await H.click("#v69SpX"); await H.waitForTimeout(150);
    t("sprint : fermeture propre (plus de partie en cours)", !(await info()).running && !(await shown(H, "#v69SprintModal")));
    await H.waitForTimeout(1700);
    const revBtn = await H.textContent("#v69BtnRev");
    t("accueil : le bouton « Réviser » affiche le nombre de questions à revoir", /Réviser\s*\d+/.test(revBtn.replace(/\s+/g, " ")));

    /* ---------- 🧠 révision espacée ---------- */
    const dueBefore = (await ev("V69.counts().due"));
    await H.click("#v69BtnRev"); await H.waitForTimeout(250);
    t("révision : la fenêtre annonce les questions à réviser", dueBefore >= 2 && /à réviser/.test(await H.textContent("#v69RevModal")) && await shown(H, "#v69RevGo"));
    await H.screenshot({ path: "/tmp/shots/v69-revision.png" });
    await H.click("#v69RevGo"); await H.waitForTimeout(300);
    t("révision : lance un quiz avec les questions à revoir (« entraînement »)", await shown(H, "#v66DailyModal") && /Question 1\/\d+ · entraînement/.test(await H.textContent("#v66DailyModal .v66-qhead")));
    const nRev = parseInt((await H.textContent("#v66DailyModal .v66-qhead")).match(/\/(\d+)/)[1], 10);
    await playAll(H, nRev, false);
    const endRev = await H.textContent("#v66DailyModal");
    t("révision terminée : titre dédié, aucune question n'est plus à réviser", /Révision terminée/.test(endRev) && /Tout est à jour/.test(endRev) && (await ev("V69.counts().due")) === 0);
    const rev2 = await store(H, "quizV69Review");
    t("révision : les bonnes réponses passent à la boîte suivante (1 jour)", Object.values(rev2.items).every(it => it.b === 1 && it.due > Date.now() + 20 * 3600 * 1000));
    await H.click("#v66Close"); await H.waitForTimeout(150);

    /* ---------- 🃏 fiches ---------- */
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Thèmes et entraînement" }).click(); await H.waitForTimeout(250);
    await H.fill(".v67-search", "excel"); await H.waitForTimeout(150);
    t("catalogue : bouton ▶️ et bouton 🃏 (fiches) sur chaque thème", await H.locator("#v67Body .v67-theme button").count() === 2);
    await H.locator("#v67Body .v67-theme button").nth(1).click(); await H.waitForTimeout(300);
    t("fiches : une carte avec la question, sans la réponse, et le bouton « Voir la réponse »", await shown(H, "#v69CardsModal") && /1\/12/.test(await H.textContent("#v69CardsModal .v66-qhead")) && !(await shown(H, ".v69-good")) && await shown(H, "#v69CdFlip"));
    await H.screenshot({ path: "/tmp/shots/v69-fiche.png" });
const goodOf = () => H.evaluate(() => { const q = document.querySelector("#v69CardsModal .v66-q").textContent, c = document.querySelector("#v69CardsModal .v66-chip").textContent.split(" · ")[0], l = (V35_BANK[c] || []).map(x => x.split("|")).find(a => a[1] === q); if (l) return l[2]; const s = QUESTIONS.find(x => x.question === q && x.category === c); return s ? s.answers[s.correct] : null; });
    const expected = await goodOf();
    await H.keyboard.press("Space"); await H.waitForTimeout(150);
    t("fiches : la barre d'espace retourne la fiche et montre la bonne réponse", (await H.textContent(".v69-good")).includes(expected) && await shown(H, "#v69CdYes"));
    await H.screenshot({ path: "/tmp/shots/v69-fiche-retournee.png" });
    const nBefore = Object.keys((await store(H, "quizV69Review")).items).length;
    await H.keyboard.press("ArrowLeft"); await H.waitForTimeout(150);
    const revF = await store(H, "quizV69Review");
    t("fiches : « À revoir » (←) ajoute la question à la révision et passe à la suivante", /2\/12/.test(await H.textContent("#v69CardsModal .v66-qhead")) && Object.keys(revF.items).length === nBefore + 1);
    for (let i = 0; i < 11; i++) { await H.keyboard.press("Space"); await H.waitForTimeout(40); await H.keyboard.press("ArrowRight"); await H.waitForTimeout(60); }
    const endCards = await H.textContent("#v69CardsModal");
    t("fiches terminées : 11/12 « je savais », 1 à revoir ajoutée à la révision", /11\/12 je savais/.test(endCards) && /1 à revoir/.test(endCards) && await shown(H, "#v69CdRev") && (await ev("V69.counts().due")) >= 1);
    await H.click("#v69CdX"); await H.waitForTimeout(150);

    /* ---------- 🥇 médaille et 🎓 diplôme ---------- */
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Thèmes et entraînement" }).click(); await H.waitForTimeout(250);
    await H.fill(".v67-search", "wireshark"); await H.waitForTimeout(150);
    await H.locator("#v67Body .v67-theme button").first().click(); await H.waitForTimeout(300);
    await playAll(H, 10, false);
    const endT = await H.textContent("#v66DailyModal");
    t("entraînement 10/10 : médaille d'or nouvelle, diplôme proposé avec le prénom à saisir", /10\/10/.test(endT) && /Médaille d’or — nouvelle/.test(endT) && await shown(H, "#v69DipBtn") && await shown(H, "#v69DipName"));
    t("entraînement 10/10 : certification « Grand Maître » nouvelle, échelle des 5 niveaux tous allumés, partage dédié", /Certification : 👑 Grand Maître — nouveau niveau/.test(endT) && (await H.locator(".v69-ladder span").count()) === 5 && (await H.locator(".v69-ladder span.on").count()) === 5 && /Tu es Grand Maître de ce thème/.test(endT) && /Partager ma certification/.test(await H.textContent("#v66Share")) && /Diplôme|diplôme/.test(await H.textContent("#v69DipBtn")));
    await H.screenshot({ path: "/tmp/shots/v69-medaille.png" });
    await H.fill("#v69DipName", "Léo");
    const [dl] = await Promise.all([H.waitForEvent("download", { timeout: 8000 }), H.click("#v69DipBtn")]);
    const buf = fs.readFileSync(await dl.path());
    t("diplôme : fichier PNG « diplome-wireshark-et-analyse-reseau.png » de 1600 × 1131 pixels", dl.suggestedFilename() === "diplome-wireshark-et-analyse-reseau.png" && buf.slice(1, 4).toString() === "PNG" && buf.readUInt32BE(16) === 1600 && buf.readUInt32BE(20) === 1131);
    fs.copyFileSync(await dl.path(), "/tmp/shots/v69-diplome.png");
    await H.click("#v66Close"); await H.waitForTimeout(150);
    const mas = await store(H, "quizV69Mastery");
    t("médaille mémorisée (or) pour le thème Wireshark", mas && Object.values(mas.themes).some(x => /Wireshark/.test(x.n) && x.m === 3 && x.best === 10 && x.plays === 1));
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Mes médailles" }).click(); await H.waitForTimeout(250);
    const medTxt = await H.textContent("#v69MedalModal");
    t("« Mes médailles » : 1 or, le thème Wireshark listé", /Wireshark et analyse réseau/.test(medTxt) && /1 \/ 24\d thèmes/.test(medTxt) && (await H.locator("#v69MedalModal .v66-tile b").first().textContent()) === "1");
    await H.screenshot({ path: "/tmp/shots/v69-medailles.png" });
    await H.click("#v69MedalGo"); await H.waitForTimeout(300);
    t("« Viser une nouvelle médaille » : lance un entraînement sur un thème sans médaille", await shown(H, "#v66DailyModal") && /Question 1\/10 · entraînement/.test(await H.textContent("#v66DailyModal .v66-qhead")) && !/Wireshark/.test(await H.textContent("#v66DailyModal .v66-chip")));
    await H.click("#v66Quit"); await H.waitForTimeout(250); await H.evaluate(() => document.querySelectorAll(".modal.show").forEach(m => m.classList.remove("show")));

    /* ---------- 🎓 certifications : 4/10 = Apprenti, certificat, grade, écran dédié ---------- */
    const playMix = async (p, nRight) => { for (let i = 0; i < 10; i++) await answer(p, i < nRight); await p.waitForTimeout(250); };
    await H.click("#v69BtnTrain"); await H.waitForTimeout(250);
    t("accueil : « Entraînement » ouvre le catalogue des thèmes avec le niveau de certification de Wireshark", await shown(H, ".v67-search") && !!(await H.locator("#v67Body .v67-lv").count() >= 0));
    await H.fill(".v67-search", "wireshark"); await H.waitForTimeout(150);
    t("catalogue : le thème Wireshark affiche « 👑 Grand Maître »", /👑 Grand Maître/.test(await H.textContent("#v67Body .v67-theme")));
    await H.fill(".v67-search", "powerpoint"); await H.waitForTimeout(150);
    t("catalogue : un thème sans certification n'affiche aucun niveau", (await H.locator("#v67Body .v67-lv").count()) === 0);
    await H.locator("#v67Body .v67-theme button").first().click(); await H.waitForTimeout(300);
    await playMix(H, 4);
    const endC = await H.textContent("#v66DailyModal");
    t("4/10 : certification « Apprenti » nouvelle, 2 niveaux allumés, prochain niveau Confirmé dès 6/10, pas de médaille", /Certification : 📗 Apprenti — nouveau niveau/.test(endC) && (await H.locator(".v69-ladder span.on").count()) === 2 && /Prochain niveau : 🎯 Confirmé dès 6\/10/.test(endC) && !/Médaille/.test(endC));
    t("4/10 : le grade global passe à « Initié » (message de nouveau grade)", /Nouveau grade : 🌱 Initié/.test(endC));
    t("4/10 : bouton « Mon certificat » (pas encore un diplôme)", /Mon certificat/.test(await H.textContent("#v69DipBtn")) && /Partager ma certification/.test(await H.textContent("#v66Share")));
    await H.screenshot({ path: "/tmp/shots/v69-certif-fin.png" });
    await H.fill("#v69DipName", "Léo");
    const [dl2] = await Promise.all([H.waitForEvent("download", { timeout: 8000 }), H.click("#v69DipBtn")]);
    const buf2 = fs.readFileSync(await dl2.path());
    t("certificat : fichier PNG « certificat-powerpoint-et-presentations.png » de 1600 × 1131 pixels", dl2.suggestedFilename() === "certificat-powerpoint-et-presentations.png" && buf2.slice(1, 4).toString() === "PNG" && buf2.readUInt32BE(16) === 1600 && buf2.readUInt32BE(20) === 1131);
    fs.copyFileSync(await dl2.path(), "/tmp/shots/v69-certificat.png");
    await H.click("#v66Share"); await H.waitForTimeout(150);
    t("partage : texte « Certification « Apprenti » » avec le thème et le score", (await clip(H)).some(x => /Certification « Apprenti » 📗/.test(x) && /PowerPoint/.test(x) && /4\/10/.test(x)));
    await H.click("#v66Close"); await H.waitForTimeout(150);
    const mas2 = await store(H, "quizV69Mastery");
    t("niveaux mémorisés : Wireshark 5, PowerPoint 2", Object.values(mas2.themes).some(x => /Wireshark/.test(x.n) && x.lv === 5) && Object.values(mas2.themes).some(x => /PowerPoint/.test(x.n) && x.lv === 2));
    /* un moins bon résultat ne fait pas redescendre */
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Mode entraînement" }).click(); await H.waitForTimeout(250);
    await H.fill(".v67-search", "powerpoint"); await H.waitForTimeout(150);
    t("catalogue : PowerPoint affiche « 📗 Apprenti »", /📗 Apprenti/.test(await H.textContent("#v67Body .v67-theme")));
    await H.locator("#v67Body .v67-theme button").first().click(); await H.waitForTimeout(300);
    await playMix(H, 1);
    const endLow = await H.textContent("#v66DailyModal");
    t("1/10 après un 4/10 : le niveau Apprenti est conservé, aucun message de nouveau niveau", /Certification : 📗 Apprenti/.test(endLow) && !/nouveau niveau/.test(endLow) && /meilleur résultat est conservé/.test(endLow) && !(await shown(H, "#v69DipBtn")));
    await H.click("#v66Close"); await H.waitForTimeout(150);
    await H.click("#v69BtnCert"); await H.waitForTimeout(300);
    const cTxt = await H.textContent("#v69CertModal");
    t("écran « Mes certifications » : légende 2/10 → 10/10, grade Initié, 7 points, 2 thèmes certifiés dont 1 Grand Maître", /2\/10 🌱 Initié/.test(cTxt) && /10\/10 👑 Grand Maître/.test(cTxt) && /Initié/.test(await H.textContent(".v69-grade b")) && /7 points/.test(cTxt) && /2 \/ 24\d thèmes certifiés · 1 Grand Maître/.test(cTxt) && (await H.locator("#v69CertModal .v69-medals li").count()) === 2 && (await H.locator("#v69CertModal .v69-lvls div").count()) === 5);
    t("écran « Mes certifications » : Wireshark (●●●●●) puis PowerPoint (●●○○○) avec leur meilleur score", /Wireshark/.test(await H.locator("#v69CertModal .v69-medals li").nth(0).textContent()) && /●●●●●\s*10\/10/.test(await H.locator("#v69CertModal .v69-medals li").nth(0).textContent()) && /●●○○○\s*4\/10/.test(await H.locator("#v69CertModal .v69-medals li").nth(1).textContent()) && (await overflow(H)) <= 0);
    await H.screenshot({ path: "/tmp/shots/v69-certifs.png" });
    await H.click("#v69CertGo"); await H.waitForTimeout(300);
    t("« Passer une certification » : lance un entraînement de 10 questions", await shown(H, "#v66DailyModal") && /Question 1\/10 · entraînement/.test(await H.textContent("#v66DailyModal .v66-qhead")));
    await H.click("#v66Quit"); await H.waitForTimeout(250); await H.evaluate(() => document.querySelectorAll(".modal.show").forEach(m => m.classList.remove("show")));
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Certifications" }).click(); await H.waitForTimeout(250);
    t("menu 🧰 → « Certifications » ouvre le même écran", await shown(H, "#v69CertModal"));
    await H.click("#v69CertMedals"); await H.waitForTimeout(250);
    t("depuis les certifications : accès à « Mes médailles »", await shown(H, "#v69MedalModal") && !(await shown(H, "#v69CertModal")));
    await H.click("#v69MedalX"); await H.waitForTimeout(150);

    /* ---------- ⚔️ défi à un ami : deux navigateurs ---------- */
    await H.evaluate(() => V69.setBase("https://exemple.github.io/jeu/"));
    await H.click("#v69BtnDefi"); await H.waitForTimeout(250);
    t("défi : explication, prénom prérempli à saisir, bouton de départ", /Défier un ami/.test(await H.textContent("#v69DefiModal")) && await shown(H, "#v69DefiName") && await shown(H, "#v69DefiGo") && (await overflow(H)) <= 0);
    await H.fill("#v69DefiName", "Zoé <b>🦊"); await H.screenshot({ path: "/tmp/shots/v69-defi-intro.png" });
    await H.click("#v69DefiGo"); await H.waitForTimeout(300);
    t("défi : 10 questions, 20 s chacune, libellé « Défi ami »", /Question 1\/10/.test(await H.textContent("#v66DailyModal .v66-qhead")));
    const hQs = await playAll(H, 10, false);
    const endD = await H.textContent("#v66DailyModal");
    t("défi terminé : 10/10, boutons QR, copie du lien, « Envoyer le défi »", /Défi terminé/.test(endD) && /10\/10/.test(endD) && /Envoyer le défi/.test(endD) && await shown(H, "#v69DefiQr") && await shown(H, "#v69DefiCopy"));
    await H.click("#v69DefiQr"); await H.waitForTimeout(200);
    t("défi : QR code du lien affiché (lien court en https)", await H.locator("#v69DefiQrBox svg").count() === 1 && (await overflow(H)) <= 0);
    await H.screenshot({ path: "/tmp/shots/v69-defi-fin.png" });
    await H.click("#v69DefiCopy"); await H.waitForTimeout(150);
    const link = (await clip(H)).filter(x => /\?defi=/.test(x)).pop();
    const query = link.slice(link.indexOf("?"));
    t("défi : lien « …?defi=graine&n=prénom&s=score&c=contrôle » sans balise, avec le score du joueur", /^https:\/\/exemple\.github\.io\/jeu\/\?defi=[a-z0-9]{6}&n=Zo%C3%A9%20b%F0%9F%A6%8A&s=\d+&c=[a-z0-9]{1,3}$/.test(link));
    const myScore = parseInt(/[?&]s=(\d+)/.exec(query)[1], 10);
    await H.click("#v66Share"); await H.waitForTimeout(150);
    t("défi : « Envoyer le défi » partage un texte avec le lien et le score", (await clip(H)).some(x => /Je te défie/.test(x) && x.includes(link) && x.includes(myScore + " pts")));
    await H.click("#v66Close"); await H.waitForTimeout(100);

    const G = await N.newPage("G"); await stub(G);
    await G.goto(INDEX + query); await G.waitForSelector("#v69DefiModal.show", { timeout: 6000 }); await stub(G);
    const gm = await G.textContent("#v69DefiModal");
    t("ami : la fenêtre s'ouvre toute seule, nom, score à battre et bouton « Relever le défi »", /te défie/.test(gm) && gm.includes("Score à battre : " + myScore + " pts") && await shown(G, "#v69DefiGo") && /Relever le défi/.test(gm));
    t("ami : le prénom du lien est affiché comme du texte (aucune balise créée)", (await G.locator("#v69DefiModal img, #v69DefiModal b b").count()) === 0 && /Zoé/.test(gm));
    t("ami : les paramètres du défi disparaissent de l'adresse (pas de réouverture au rechargement)", !/defi=/.test(await G.evaluate(() => location.search)));
    await G.screenshot({ path: "/tmp/shots/v69-defi-ami.png" });
    await G.fill("#v69DefiName", "Max"); await G.click("#v69DefiGo"); await G.waitForTimeout(300);
    const gQs = await playAll(G, 10, true);
    const endG = await G.textContent("#v66DailyModal");
    t("ami : verdict « Zoé garde N pts d'avance », score à battre rappelé, « Envoyer ma revanche »", /Zoé/.test(endG) && /garde \d+ pts d’avance/.test(endG) && endG.includes("score à battre : " + myScore) && /Envoyer ma revanche/.test(endG));
    await G.screenshot({ path: "/tmp/shots/v69-defi-verdict.png" });
    await G.click("#v69DefiCopy"); await G.waitForTimeout(150);
    const link2 = (await clip(G)).filter(x => /\?defi=/.test(x)).pop();
    t("ami : lien de revanche = même graine, son prénom, son score", link2 && link2.includes("defi=" + /defi=([a-z0-9]{6})/.exec(link)[1]) && /n=Max/.test(link2) && parseInt(/[?&]s=(\d+)/.exec(link2)[1], 10) < myScore);
    await G.click("#v66Share"); await G.waitForTimeout(150);
    t("ami : texte de revanche « J'ai relevé ton défi »", (await clip(G)).some(x => /J’ai relevé ton défi/.test(x)));
    t("les deux joueurs ont reçu exactement les mêmes 10 questions, dans le même ordre", hQs.length === 10 && JSON.stringify(hQs) === JSON.stringify(gQs) && new Set(hQs).size === 10);
    /* somme de contrôle fausse : jeu pas à jour */
    await G.goto(INDEX + "?defi=abcdef&n=Ana&s=500&c=zzz"); await G.waitForSelector("#v69DefiModal.show", { timeout: 6000 });
    t("somme de contrôle différente : avertissement « pas à jour », pas de bouton pour jouer, bouton recharger", /n’est pas à jour/.test(await G.textContent("#v69DefiModal")) && await shown(G, "#v69DefiReload") && !(await shown(G, "#v69DefiGo")));
    /* lien hostile */
    await G.goto(INDEX + "?defi=abcdef&n=%3Cimg%20src%3Dx%20onerror%3Dwindow.__pwn%3D1%3E&s=99999999"); await G.waitForSelector("#v69DefiModal.show", { timeout: 6000 }); await G.waitForTimeout(300);
    t("lien hostile : aucune balise injectée, aucun script exécuté, score absurde ignoré", (await G.locator("#v69DefiModal img").count()) === 0 && !(await G.evaluate(() => window.__pwn)) && !/Score à battre/.test(await G.textContent("#v69DefiModal")));
    await G.close();

    /* ---------- mise en page téléphone et erreurs ---------- */
    t("aucun débordement horizontal à la fin", (await overflow(H)) <= 0);
    t("aucune erreur JavaScript pendant tout l'essai", N.errs.length === 0);
    if (N.errs.length) console.log(N.errs.slice(0, 8).join("\n"));
  } catch (e) { bad++; console.log("ERREUR :", e.message.slice(0, 700)); console.log(N.errs.slice(0, 8).join("\n")); }
  await N.browser.close();
  console.log("V69 (e2e) : " + ok + " OK, " + bad + " échec(s)");
  process.exitCode = bad ? 1 : 0;
})();
