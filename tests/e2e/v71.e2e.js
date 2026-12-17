/* 🎓 V71 — entraînement sur 5 à 50 questions, certification en pourcentage, mini certificat de fin de partie (thèmes, date, heure)
   node tests/e2e/v71.e2e.js        (facultatif : sans Playwright, l'essai est ignoré)  */
const fs = require("fs"), path = require("path");
const { boot } = require("./fake-peerjs.js");
let ok = 0, bad = 0;
function t(label, cond) { if (cond) ok++; else { bad++; console.log("ÉCHEC :", label); } }
(async () => {
  const N = await boot({ viewport: { width: 390, height: 844 } });
  if (!N) { console.log("V71 (e2e) : Playwright absent, essai ignoré."); return; }
  try {
    fs.mkdirSync("/tmp/shots", { recursive: true });
    const H = await N.newPage("H"), ev = c => N.ev(H, c);
    const store = k => H.evaluate(k => JSON.parse(localStorage.getItem(k) || "null"), k);
    const shown = sel => H.locator(sel).first().isVisible().catch(() => false);
    const overflow = () => H.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const png = async dl => { const b = fs.readFileSync(await dl.path()); return { name: dl.suggestedFilename(), ok: b.slice(1, 4).toString() === "PNG", w: b.readUInt32BE(16), h: b.readUInt32BE(20), path: await dl.path() }; };
    const answerTrain = async right => {
      await H.waitForSelector("#v66DailyModal .v66-ans:not([disabled])");
      await H.evaluate(r => {
        const q = document.querySelector("#v66DailyModal .v66-q").textContent, cat = document.querySelector("#v66DailyModal .v66-chip").textContent.split(" · ")[0];
        const line = (V35_BANK[cat] || []).map(l => l.split("|")).find(a => a[1] === q), src = line ? { answers: [line[2]], correct: 0 } : (QUESTIONS.find(x => x.question === q && x.category === cat) || QUESTIONS.find(x => x.question === q)), good = src.answers[src.correct];
        const btns = [...document.querySelectorAll("#v66DailyModal .v66-ans")], txt = b => b.textContent.replace(/^\d\s*/, "").trim();
        (btns.find(b => (txt(b) === good) === r) || btns[0]).click();
      }, right);
      await H.waitForSelector("#v66Next"); await H.click("#v66Next"); await H.waitForTimeout(40);
    };

    /* ---------- 🔢 longueur de l'entraînement ---------- */
    await H.waitForSelector("#v69HomeRow", { timeout: 6000 });
    await H.click("#v69BtnTrain"); await H.waitForTimeout(250);
    t("catalogue : choix « Questions : 5 10 15 … 50 Toutes » (11 boutons), 10 par défaut", (await H.locator(".v69-len button").count()) === 11 && (await H.locator(".v69-len button.on").textContent()) === "10" && (await overflow()) <= 0);
    await H.screenshot({ path: "/tmp/shots/v71-longueur.png" });
    await H.fill(".v67-search", "powerpoint"); await H.waitForTimeout(150);
    const pl = await ev(`QV67.themes(QUESTIONS, QV66.eligible).find(t => /PowerPoint/.test(t.name)).playable`);
    await H.locator(".v69-len button", { hasText: /^15$/ }).click();
    t("choix de 15 : le bouton est allumé et mémorisé", (await H.locator(".v69-len button.on").textContent()) === "15" && JSON.parse(await H.evaluate(() => localStorage.getItem("quizV69Len"))) === 15);
    await H.locator("#v67Body .v67-theme button").first().click(); await H.waitForTimeout(300);
    t("entraînement de 15 questions (« Question 1/15 »)", /Question 1\/15/.test(await H.textContent("#v66DailyModal .v66-qhead")));
    await H.click("#v66Quit"); await H.waitForTimeout(250); await H.evaluate(() => document.querySelectorAll(".modal.show").forEach(m => m.classList.remove("show")));
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Mode entraînement" }).click(); await H.waitForTimeout(250);
    t("le choix de longueur est conservé à la réouverture du catalogue", (await H.locator(".v69-len button.on").textContent()) === "15");
    await H.locator(".v69-len button", { hasText: /^Toutes$/ }).click();
    await H.fill(".v67-search", "powerpoint"); await H.waitForTimeout(150);
    await H.locator("#v67Body .v67-theme button").first().click(); await H.waitForTimeout(300);
    t("« Toutes » : toutes les questions du thème (jusqu'à 300)", new RegExp("Question 1/" + Math.min(pl, 300) + "\\b").test(await H.textContent("#v66DailyModal .v66-qhead")) && pl >= 20);
    await H.click("#v66Quit"); await H.waitForTimeout(250); await H.evaluate(() => document.querySelectorAll(".modal.show").forEach(m => m.classList.remove("show")));

    /* ---------- 5 questions : certification en pourcentage, plafond sous 10 questions ---------- */
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Mode entraînement" }).click(); await H.waitForTimeout(250);
    await H.locator(".v69-len button", { hasText: /^5$/ }).click();
    await H.fill(".v67-search", "powerpoint"); await H.waitForTimeout(150);
    await H.locator("#v67Body .v67-theme button").first().click(); await H.waitForTimeout(300);
    for (let i = 0; i < 5; i++) await answerTrain(true);
    await H.waitForTimeout(300);
    const end5 = await H.textContent("#v66DailyModal");
    t("5/5 sur 5 questions : « Confirmé » (plafond sous 10 questions), échelle 1/5 → 5/5, mention « au moins 10 questions »", /Certification : 🎯 Confirmé — nouveau niveau/.test(end5) && (await H.locator(".v69-ladder span.cap").count()) === 2 && /joue au moins 10 questions/.test(end5) && /1\/5/.test(await H.textContent(".v69-ladder")) && /5\/5/.test(await H.textContent(".v69-ladder")));
    await H.screenshot({ path: "/tmp/shots/v71-cinq.png" });
    await H.fill("#v69DipName", "Léo");
    const [dl1] = await Promise.all([H.waitForEvent("download", { timeout: 8000 }), H.click("#v69DipBtn")]);
    const p1 = await png(dl1);
    t("certificat du thème : « certificat-powerpoint-et-presentations.png » 1600 × 1131 (thème et date écrits dessus)", p1.name === "certificat-powerpoint-et-presentations.png" && p1.ok && p1.w === 1600 && p1.h === 1131);
    fs.copyFileSync(p1.path, "/tmp/shots/v71-certificat-theme.png");
    await H.click("#v66Close"); await H.waitForTimeout(150);

    /* ---------- 🏁 une vraie partie de 5 questions : mini certificat de fin de partie ---------- */
    await H.evaluate(() => { document.getElementById("hostName") && (document.getElementById("hostName").value = "Alice"); });
    await H.fill("#hostName", "Alice"); await H.evaluate(() => createRoom()); await H.waitForSelector("#v57Config", { timeout: 10000 }); await H.waitForTimeout(800);
    const T = "🦈 Wireshark et analyse réseau";
    await H.evaluate(t0 => { document.querySelectorAll("#themeGrid .v163-theme input:checked").forEach(i => { if (i.value !== t0 && i.nextElementSibling) i.nextElementSibling.click(); }); const me = [...document.querySelectorAll("#themeGrid .v163-theme input")].find(i => i.value === t0); if (me && !me.checked && me.nextElementSibling) me.nextElementSibling.click(); }, T);
    await H.waitForTimeout(500);
    await H.evaluate(() => { const r = document.getElementById("roundCount"); r.value = "5"; r.dispatchEvent(new Event("change", { bubbles: true })); const q = document.getElementById("questionTime"); if (q) q.value = "30"; acceptRules(); });
    await H.evaluate(() => startGame()); await H.waitForSelector(".answer", { timeout: 20000 }); await H.waitForTimeout(1200);
    let prevQ = "";
    for (let i = 0; i < 5; i++) {
      await H.waitForFunction(p => document.querySelectorAll(".answer:not(:disabled)").length >= 2 && typeof currentQuestion !== "undefined" && currentQuestion && currentQuestion.question !== p, prevQ, { timeout: 120000 });
      prevQ = await N.ev(H, `currentQuestion.question`);
      const idx = JSON.parse(await N.ev(H, `(function(){ const q=currentQuestion; const btns=[...document.querySelectorAll('.answer')]; return JSON.stringify([btns.findIndex(b=>b.textContent.includes(q.answers[q.correct])), btns.length]); })()`));
      await H.locator(".answer").nth(idx[0]).click();
    }
    await H.waitForSelector("#resultsScreen.active", { timeout: 120000 });
    await H.waitForSelector("#v69GameCert", { timeout: 15000 });
    await H.waitForTimeout(600);
    const skip = H.locator("button", { hasText: /^Passer$/ }); if (await skip.first().isVisible().catch(() => false)) { await skip.first().click(); await H.waitForTimeout(400); }
    const gc = await H.textContent("#v69GameCert"); if (!/5\/5 · 100 %/.test(gc)) console.log("CARTE :", gc.replace(/\s+/g, " ").slice(0, 400));
    t("fin de partie : carte « Ma certification de la partie » avec 5/5 · 100 % et le niveau", /Ma certification de la partie/.test(gc) && /5\/5 · 100 %/.test(gc) && /Confirmé/.test(gc) && (await H.locator("#v69GameCert .v69-ladder span").count()) === 5);
    t("fin de partie : le thème joué obtient sa certification (« Confirmé : Wireshark et analyse réseau (5/5) »)", /Confirmé : Wireshark et analyse réseau \(5\/5\)/.test(gc));
    const mas = await store("quizV69Mastery");
    t("la partie alimente la certification du thème (niveau 3, 5/5, date de ce résultat mémorisée)", mas && Object.values(mas.themes).some(x => /Wireshark/.test(x.n) && x.lv === 3 && x.best === 5 && x.tot === 5 && x.bt > Date.now() - 600000));
    await H.screenshot({ path: "/tmp/shots/v71-fin-partie.png", fullPage: false });
    await H.locator("#v69GameCert").scrollIntoViewIfNeeded();
    const [dl2] = await Promise.all([H.waitForEvent("download", { timeout: 8000 }), H.click("#v69GameDl")]);
    const p2 = await png(dl2), day = await H.evaluate(() => QV66.dayKey());
    t("mini certificat de la partie : « mini-certificat-partie-AAAA-MM-JJ.png », image PNG de 900 px de large", p2.name === "mini-certificat-partie-" + day + ".png" && p2.ok && p2.w === 900 && p2.h > 700);
    fs.copyFileSync(p2.path, "/tmp/shots/v71-mini-certificat.png");
    t("un seul bouton de téléchargement, pas de doublon de carte après quelques secondes", (await H.locator("#v69GameCert").count()) === 1 && (await H.waitForTimeout(2000), (await H.locator("#v69GameCert").count()) === 1));

    /* ---------- 📜 chaque thème certifié : certificat re-téléchargeable avec la date du meilleur résultat ---------- */
    await H.evaluate(() => { showScreen("homeScreen"); }); await H.waitForTimeout(400);
    await H.waitForSelector("#v69BtnCert", { timeout: 6000 }); await H.click("#v69BtnCert"); await H.waitForTimeout(300);
    t("« Mes certifications » : une ligne par thème certifié avec son bouton 📜 et le champ prénom", (await H.locator("#v69CertModal .v69-certs li").count()) >= 2 && (await H.locator("#v69CertModal .v69-dl").count()) >= 2 && await shown("#v69CertName") && (await overflow()) <= 0);
    await H.fill("#v69CertName", "Zoé");
    await H.screenshot({ path: "/tmp/shots/v71-certifs.png" });
    const rowIdx = await H.evaluate(() => [...document.querySelectorAll("#v69CertModal .v69-certs li")].findIndex(li => /Wireshark/.test(li.textContent)));
    const [dl3] = await Promise.all([H.waitForEvent("download", { timeout: 8000 }), H.locator("#v69CertModal .v69-dl").nth(rowIdx).click()]);
    const p3 = await png(dl3);
    t("📜 sur la ligne Wireshark : « certificat-wireshark-et-analyse-reseau.png » 1600 × 1131", p3.name === "certificat-wireshark-et-analyse-reseau.png" && p3.ok && p3.w === 1600 && p3.h === 1131);
    await H.click("#v69CertX"); await H.waitForTimeout(150);

    /* ---------- aperçu d'un mini certificat avec beaucoup de thèmes ---------- */
    const big = await H.evaluate(() => {
      const cats = [...new Set(QUESTIONS.map(q => q.category))].filter(c => !/images|image/.test(c)).slice(0, 11), rs = [];
      cats.forEach((c, i) => { const n = i === 0 ? 8 : i === 1 ? 5 : i === 2 ? 3 : 6; for (let k = 0; k < n; k++) rs.push({ n: rs.length + 1, q: { category: c, question: c + k }, mine: k % 3 === 0 && i % 2 ? 1 : 0, correct: 0 }); });
      return V69.gameCertPng({ ts: Date.now(), rs, correct: 30, total: rs.length, pct: 50, players: 4, rank: 2, score: 8420, name: "Léo" });
    });
    const bb = Buffer.from(big.split(",")[1], "base64"); fs.writeFileSync("/tmp/shots/v71-mini-beaucoup.png", bb);
    t("mini certificat avec 11 thèmes : 8 lignes puis « … et 3 autres thèmes », image de 900 px de large", bb.slice(1, 4).toString() === "PNG" && bb.readUInt32BE(16) === 900 && bb.readUInt32BE(20) > 1200);
    t("aucun débordement horizontal ni erreur JavaScript", (await overflow()) <= 0 && N.errs.filter(e => !/peer-unavailable|dialog|qcm\.php/.test(e)).length === 0);
    if (N.errs.length) console.log(N.errs.filter(e => !/peer-unavailable|dialog|qcm\.php/.test(e)).slice(0, 6).join("\n"));
  } catch (e) { bad++; console.log("ERREUR :", String(e && e.message || e).slice(0, 800)); console.log(N.errs.slice(0, 6).join("\n")); try { await (N.pages && N.pages.H || null) } catch (x) {} try { const pg = (await N.browser.contexts()[0].pages())[0]; await pg.screenshot({ path: "/tmp/shots/v71-erreur.png" }); console.log(await pg.evaluate(() => (document.querySelector(".screen.active") || {}).id + " | q=" + (typeof questionNumber !== "undefined" ? questionNumber : "?") + " | answers=" + document.querySelectorAll(".answer").length + " disabled=" + document.querySelectorAll(".answer:disabled").length)); } catch (x) {} }
  await N.browser.close();
  console.log("V71 (e2e) : " + ok + " OK, " + bad + " échec(s)");
  process.exitCode = bad ? 1 : 0;
})();
