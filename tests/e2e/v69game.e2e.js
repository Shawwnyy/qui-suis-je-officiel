/* 🏁 V71 — certification de la partie et mini certificat à télécharger (Chromium via Playwright, réseau PeerJS simulé)
   node tests/e2e/v69game.e2e.js
   Une partie de 5 questions (4 justes, 1 fausse) : à la fin, la carte « Ma certification de la partie » et le mini certificat PNG (900 px). */
const fs = require("fs");
const { boot } = require("./fake-peerjs.js");
let ok = 0, bad = 0;
function t(label, cond) { if (cond) ok++; else { bad++; console.log("ÉCHEC :", label); } }
(async () => {
  const N = await boot({ viewport: { width: 420, height: 900 } });
  if (!N) { console.log("V71 partie (e2e) : Playwright absent, essai ignoré."); return; }
  try {
    fs.mkdirSync("/tmp/shots", { recursive: true });
    const H = await N.newPage("H");
    await H.fill("#hostName", "Léo"); await H.evaluate(() => createRoom()); await H.waitForSelector("#v57Config", { timeout: 10000 }); await H.waitForTimeout(800);
    await H.evaluate(() => { const r = document.getElementById("roundCount"); r.value = "5"; r.dispatchEvent(new Event("change", { bubbles: true })); const q = document.getElementById("questionTime"); if (q) q.value = "30"; acceptRules(); });
    await H.waitForTimeout(500);
    await H.evaluate(() => startGame()); await H.waitForSelector(".answer", { timeout: 20000 }); await H.waitForTimeout(1200);
    const answer = async wantWrong => {
      await H.waitForFunction(() => document.querySelectorAll(".answer:not(:disabled)").length >= 2 && typeof currentQuestion !== "undefined" && currentQuestion, { timeout: 30000 });
      const info = JSON.parse(await N.ev(H, `(function(){ const q=currentQuestion; const btns=[...document.querySelectorAll('.answer')]; return JSON.stringify([btns.findIndex(b=>b.textContent===q.answers[q.correct]), btns.length, !!q.media]); })()`));
      const [right, n, media] = info, wrong = wantWrong && !media && right >= 0;
      await H.locator(".answer").nth(wrong ? (right + 1) % n : Math.max(0, right)).click();
      await H.waitForFunction(() => { const b = document.getElementById("v26Correction"); return b && b.classList.contains("show") && /La bonne réponse/.test(b.innerText); }, { timeout: 40000 }).catch(() => {});
      await H.waitForFunction(() => { const b = document.getElementById("v26Correction"); return !b || !b.classList.contains("show") || !/La bonne réponse/.test(b.innerText); }, { timeout: 40000 }).catch(() => {});
      return wrong;
    };
    let wrongs = 0; for (let i = 0; i < 5; i++) { if (await answer(i === 1 && wrongs === 0)) wrongs++; }
    await H.waitForSelector("#resultsScreen.active", { timeout: 90000 });
    await H.evaluate(() => { setInterval(() => document.querySelectorAll(".modal.show").forEach(m => m.classList.remove("show")), 120); });
    await H.waitForSelector("#v69GameCert", { timeout: 20000 });
    const card = await H.evaluate(() => { const c = document.getElementById("v69GameCert"); return { txt: c.innerText, on: c.querySelectorAll(".v69-ladder span.on").length, cap: c.querySelectorAll(".v69-ladder span.cap").length, spans: [...c.querySelectorAll(".v69-ladder b")].map(b => b.textContent).join(), prev: c.previousElementSibling && c.previousElementSibling.id, dl: !!c.querySelector("#v69GameDl") }; });
    const good = 5 - wrongs, lv = Math.min(3, Math.floor(good / 5 * 5 + 1e-9));
    t("la carte « Ma certification de la partie » suit le carnet de souvenirs de la partie", /Ma certification de la partie/.test(card.txt) && card.prev === "v66Souvenirs");
    t("le score de la partie (" + good + "/5) et le pourcentage sont annoncés", card.txt.includes(good + "/5") && card.txt.includes(Math.round(good * 20) + " %"));
    t("niveau sur 5 questions : plafonné à Confirmé (Expert et Grand Maître demandent 10 questions), échelle 1/5 … 5/5", (lv === 3 ? /Confirmé/.test(card.txt) : lv >= 1) && card.spans === "1/5,2/5,3/5,4/5,5/5" && card.cap === 2 && card.on === lv && /au moins 10 questions/.test(card.txt));
    t("bouton « Télécharger mon mini certificat »", card.dl && /Télécharger mon mini certificat/.test(card.txt));
    await H.screenshot({ path: "/tmp/shots/v69-partie.png", fullPage: true });
    const [dl] = await Promise.all([H.waitForEvent("download", { timeout: 10000 }), H.click("#v69GameDl")]);
    const buf = fs.readFileSync(await dl.path()), key = await N.ev(H, `QV66.dayKey()`);
    t("mini certificat : PNG de 900 pixels de large « mini-certificat-partie-AAAA-MM-JJ.png »", dl.suggestedFilename() === "mini-certificat-partie-" + key + ".png" && buf.slice(1, 4).toString() === "PNG" && buf.readUInt32BE(16) === 900 && buf.readUInt32BE(20) >= 700 && buf.length < 1500000);
    fs.copyFileSync(await dl.path(), "/tmp/shots/v69-mini-certificat.png");
    /* thèmes : la partie compte aussi pour chaque thème joué au moins 5 fois */
    const mk = (cat, good, n) => Array.from({ length: n }, (_, i) => ({ n: i + 1, q: { category: cat, question: "Q" + i }, mine: i < good ? 0 : (i % 2 ? null : 1), correct: 0 }));
    const rec = await H.evaluate(([a, b, c]) => { const r1 = V69.gameRecord(a.concat(b, c)); const st = JSON.parse(localStorage.getItem("quizV69Mastery")).themes; return { fresh: r1.map(f => f.cat + ":" + f.lv + ":" + f.correct + "/" + f.total).join("|"), A: st["~🧪 Test A"], B: st["~🧪 Test B"], C: st["~🧪 Test C"], proto: ({}).lv }; },
      [mk("🧪 Test A", 8, 10), mk("🧪 Test B", 3, 4), mk("🧪 Test C", 2, 5)]);
    t("partie multi-thèmes : un thème à 8/10 → Expert, un thème à 2/5 (40 %) → Apprenti, un thème joué 4 fois est ignoré", rec.fresh === "🧪 Test A:4:8/10|🧪 Test C:2:2/5" && rec.A.lv === 4 && rec.C.lv === 2 && !rec.B && rec.proto === undefined);
    const rec2 = await H.evaluate(([a]) => V69.gameRecord(a).length, [mk("🧪 Test A", 5, 10)]);
    t("un moins bon résultat plus tard ne crée pas de nouvelle certification", rec2 === 0);
    t("aucune erreur JavaScript pendant la partie", N.errs.length === 0);
    if (N.errs.length) console.log(N.errs.slice(0, 6).join("\n"));
  } catch (e) { bad++; console.log("ERREUR :", String(e.message).slice(0, 700)); console.log(N.errs.slice(0, 6).join("\n")); }
  await N.browser.close();
  console.log("V71 partie (e2e) : " + ok + " OK, " + bad + " échec(s)");
  process.exitCode = bad ? 1 : 0;
})();
