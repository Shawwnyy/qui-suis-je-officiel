/* 📅🏅🌙📸 V66 — Défi du jour, carnet (XP / niveaux / badges), classement de la soirée, carte de score.
   node tests/e2e/v66.e2e.js        (facultatif : sans Playwright, l'essai est simplement ignoré)
   Joue sur un écran de téléphone : boutons d'accueil, carnet vide, défi du jour complet (questions identiques à la formule, clavier,
   bonne/mauvaise réponse, temps écoulé, quitter), un seul défi compté par jour, entraînement qui ne compte pas, série de jours,
   partage du score, puis une vraie partie à 2 → souvenirs (XP, badge), classement de la soirée sur plusieurs parties, « nouvelle soirée »,
   carte de score (image PNG 1080×1350). Aucune erreur JavaScript attendue. */
const fs = require("fs");
const { boot } = require("./fake-peerjs.js");
let ok = 0, bad = 0;
function t(label, cond) { if (cond) ok++; else { bad++; console.log("ÉCHEC :", label); } }
(async () => {
  const N = await boot({ viewport: { width: 390, height: 844 } });
  if (!N) { console.log("V66 (e2e) : Playwright absent, essai ignoré."); return; }
  try {
    fs.mkdirSync("/tmp/shots", { recursive: true });
    const H = await N.newPage("H");
    const ev = c => N.ev(H, c);
    const skipRating = async () => { const skip = H.getByRole("button", { name: "Passer", exact: true }); try { await skip.waitFor({ state: "visible", timeout: 3000 }); await skip.click(); await H.waitForTimeout(300); } catch (e) {} };
    const active = P => P.evaluate(() => document.querySelector(".screen.active").id);
    const overflow = P => P.evaluate(() => { const w = innerWidth; return [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 2 && getComputedStyle(e).position !== "fixed" && e.offsetParent !== null; }).length; });
    const shown = sel => H.locator(sel).isVisible();
    await H.evaluate(() => { window.__clip = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } }, configurable: true }); });

    /* ---------- accueil ---------- */
    t("accueil : boutons « Défi du jour » et « Mon carnet » visibles, une seule rangée", await shown("#v66DailyBtn") && await shown("#v66CarnetBtn") && await H.locator("#v66HomeRow").count() === 1);
    t("accueil : niveau 1 affiché, pas de série, pas de coche", /Défi du jour/.test(await H.textContent("#v66DailyBtn")) && !/✅|🔥/.test(await H.textContent("#v66DailyBtn")) && /niv\. 1/.test(await H.textContent("#v66CarnetBtn")));
    t("accueil : rien ne dépasse de l'écran (390 px)", await overflow(H) === 0);
    await H.screenshot({ path: "/tmp/shots/v66-home.png" });
    t("les anciens boutons de l'accueil sont toujours là", await H.locator("#hostName").count() === 1 && await H.locator("#roomInput").count() === 1 && await H.locator("#v65QrBtn, #inviteBtn").count() >= 0);

    /* ---------- carnet vide ---------- */
    await H.click("#v66CarnetBtn"); await H.waitForTimeout(200);
    t("carnet : ouvert, niveau 1 « Curieux », 15 badges verrouillés, 0 obtenu", await H.locator("#v66CarnetModal.show").count() === 1 && /Niveau 1 · « Curieux »/.test(await H.textContent("#v66CarnetModal")) && await H.locator("#v66CarnetModal .v66-badge").count() === 15 && await H.locator("#v66CarnetModal .v66-badge.got").count() === 0);
    await H.screenshot({ path: "/tmp/shots/v66-carnet-vide.png" });
    await H.keyboard.press("Escape"); await H.waitForTimeout(150);
    t("carnet : se ferme avec Échap", await H.locator("#v66CarnetModal.show").count() === 0);

    /* ---------- défi du jour ---------- */
    await H.click("#v66DailyBtn"); await H.waitForTimeout(200);
    t("défi : la fenêtre s'ouvre avec la date du jour en français et le bouton Commencer", await H.locator("#v66DailyModal.show").count() === 1 && /\d{4}/.test(await H.textContent("#v66DailyModal h2 + p")) && await shown("#v66Start"));
    await H.screenshot({ path: "/tmp/shots/v66-daily-intro.png" });
    const expected = await ev(`QV66.dailySet(V66.pool(), QV66.dayKey())`);
    t("(préparation) 10 questions attendues, difficulté croissante", expected.length === 10 && expected[0].difficulty === "facile" && expected[9].difficulty === "impossible");
    await H.click("#v66Start"); await H.waitForTimeout(250);
    const seen = [], wrongPicks = [7, 8];
    for (let i = 0; i < 10; i++) {
      const q = expected[i];
      await H.waitForSelector("#v66DailyModal .v66-q", { timeout: 4000 });
      const shownQ = await H.textContent("#v66DailyModal .v66-q"), btns = await H.locator("#v66DailyModal .v66-ans").allTextContents();
      seen.push(shownQ);
      if (i === 0) { t("question 1 : même texte que la formule, 4 réponses dans le même ordre", shownQ === q.question && btns.length === 4 && btns.every((b, k) => b.replace(/^\d\s*/, "").trim() === q.answers[k])); await H.screenshot({ path: "/tmp/shots/v66-daily-q.png" }); t("question 1 : rien ne dépasse de l'écran", await overflow(H) === 0); t("question 1 : compteur « Question 1/10 » et temps affichés", /Question 1\/10/.test(await H.textContent("#v66DailyModal .v66-qhead")) && /\d+ s/.test(await H.textContent("#v66Time"))); }
      const goodIdx = q.correct, pick = wrongPicks.includes(i) ? (goodIdx + 1) % 4 : goodIdx;
      if (i === 3) await H.keyboard.press(String(pick + 1)); else await H.locator("#v66DailyModal .v66-ans").nth(pick).click();
      await H.waitForSelector("#v66Next", { timeout: 2000 });
      const goodCls = await H.locator("#v66DailyModal .v66-ans").nth(goodIdx).getAttribute("class"), fb = await H.textContent("#v66Fb");
      if (i === 0) t("bonne réponse : bouton vert, message avec les points", /good/.test(goodCls) && /Bonne réponse/.test(fb) && /\+\d+ pts/.test(fb));
      if (i === 7) t("mauvaise réponse : la bonne est montrée en vert, la choisie en rouge", /good/.test(goodCls) && /bad/.test(await H.locator("#v66DailyModal .v66-ans").nth(pick).getAttribute("class")) && /Raté/.test(fb));
      if (i === 0) { t("une fois répondu, les 4 boutons sont désactivés", await H.locator("#v66DailyModal .v66-ans:not([disabled])").count() === 0); await H.keyboard.press("2"); await H.waitForTimeout(100); t("répondre deux fois est impossible (touche après réponse sans effet)", await H.locator("#v66DailyModal .v66-ans.bad").count() === 0); }
      await H.click("#v66Next");
      await H.waitForTimeout(80);
    }
    t("les 10 questions posées sont exactement celles de la formule, dans l'ordre", seen.every((s, i) => s === expected[i].question));
    await H.waitForSelector("#v66DailyModal .v66-grid", { timeout: 3000 });
    const done = await H.textContent("#v66DailyModal .v66-done");
    t("résultat : grille 🟩×7 🟥🟥 🟩, « 8/10 », série d'un jour, XP gagnés", /🟩🟩🟩🟩🟩🟩🟩🟥🟥🟩/.test(done) && /8\/10/.test(done) && /Série : 1 jour d’affilée/.test(done) && /\+\d+ XP/.test(done));
    const pts = +(done.match(/8\/10 · (\d+) pts/) || [])[1];
    t("score cohérent : 8 bonnes réponses entre 4 000 et 8 000 points", pts >= 4000 && pts <= 8000);
    await H.screenshot({ path: "/tmp/shots/v66-daily-fin.png" });
    t("toast de badge « Premier défi » affiché", /Badge : Premier défi/.test(await H.textContent("#v66Toast")));
    await H.click("#v66Share"); await H.waitForTimeout(150);
    const clip = await ev(`window.__clip.slice()`);
    t("partage : texte copié (titre, 8/10, score, grille)", clip.length === 1 && /^🕵️ Qui suis-je \? — Défi du jour \d\d\/\d\d\n🎯 8\/10 · \d+ pts\n🟩🟩🟩🟩🟩🟩🟩🟥🟥🟩/.test(clip[0]) && !/série/.test(clip[0]));
    await H.click("#v66Close"); await H.waitForTimeout(150);
    const st1 = await ev(`JSON.parse(localStorage.getItem('quizV66Carnet'))`), dd1 = await ev(`JSON.parse(localStorage.getItem('quizV66Daily'))`);
    t("sauvegarde : 1 défi joué, badge daily1, XP > 0, jour enregistré", st1.daily === 1 && st1.badges.daily1 === 1 && st1.xp > 0 && Object.keys(dd1.days).length === 1 && dd1.best === pts);
    t("accueil : coche ✅ et série 🔥 1 après le défi", /✅/.test(await H.textContent("#v66DailyBtn")) && /🔥 1/.test(await H.textContent("#v66DailyBtn")));

    /* ---------- un seul défi compté par jour ---------- */
    await H.click("#v66DailyBtn"); await H.waitForTimeout(150);
    t("2e ouverture : « déjà relevé », pas de bouton Commencer, score rappelé", /déjà relevé/.test(await H.textContent("#v66DailyModal")) && await H.locator("#v66Start").count() === 0 && /8\/10/.test(await H.textContent("#v66DailyModal")) && await shown("#v66Practice"));
    await H.click("#v66Practice"); await H.waitForTimeout(200);
    for (let i = 0; i < 10; i++) { await H.locator("#v66DailyModal .v66-ans").first().click(); await H.waitForSelector("#v66Next"); if (i === 0) t("entraînement : indiqué dans l'en-tête", /entraînement/.test(await H.textContent("#v66DailyModal .v66-qhead"))); await H.click("#v66Next"); await H.waitForTimeout(40); }
    t("entraînement : « ne compte pas »", /ne compte pas/.test(await H.textContent("#v66DailyModal .v66-done")));
    await H.click("#v66Close"); await H.waitForTimeout(120);
    const st2 = await ev(`JSON.parse(localStorage.getItem('quizV66Carnet'))`), dd2 = await ev(`JSON.parse(localStorage.getItem('quizV66Daily'))`);
    t("entraînement : ni XP ni score enregistré", st2.xp === st1.xp && st2.daily === 1 && JSON.stringify(dd2) === JSON.stringify(dd1));

    /* ---------- temps écoulé + quitter ---------- */
    await ev(`localStorage.removeItem('quizV66Daily'); localStorage.removeItem('quizV66Carnet'); 0`);
    await H.reload(); await H.waitForTimeout(700);
    await H.evaluate(() => { window.__clip = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } }, configurable: true }); });
    await H.click("#v66DailyBtn"); await H.click("#v66Start"); await H.waitForTimeout(250);
    await H.evaluate(() => { const real = Date.now.bind(Date); window.__realNow = real; Date.now = () => real() + 30000; });
    await H.waitForSelector("#v66Next", { timeout: 3000 });
    t("temps écoulé : message dédié, bonne réponse montrée, aucun point", /Temps écoulé/.test(await H.textContent("#v66Fb")) && await H.locator("#v66DailyModal .v66-ans.good").count() === 1);
    await H.evaluate(() => { Date.now = window.__realNow; });
    await H.click("#v66Next"); await H.waitForTimeout(120);
    await H.keyboard.press("Escape"); await H.waitForTimeout(100);
    t("Échap ne ferme pas un défi en cours", await H.locator("#v66DailyModal.show").count() === 1);
    await H.click("#v66Quit"); await H.waitForTimeout(150);
    t("✕ : demande confirmation", await H.locator("#confirmModal.show").count() === 1 && /Quitter le défi/.test(await H.textContent("#confirmTitle")));
    await H.evaluate(() => confirmAction()); await H.waitForTimeout(200);
    t("quitter : fenêtre fermée, rien d'enregistré, défi toujours jouable", await H.locator("#v66DailyModal.show").count() === 0 && (await ev(`localStorage.getItem('quizV66Daily')`)) === null && !/✅/.test(await H.textContent("#v66DailyBtn")));

    /* ---------- série de jours ---------- */
    await ev(`(function(){var k=QV66.dayKey();var d={days:{}};d.days[QV66.shiftKey(k,-1)]={score:100,correct:1,grid:"🟩"};d.days[QV66.shiftKey(k,-2)]={score:100,correct:1,grid:"🟩"};d.best=100;localStorage.setItem('quizV66Daily',JSON.stringify(d));return 1})()`);
    await H.reload(); await H.waitForTimeout(700);
    await H.evaluate(() => { window.__clip = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } }, configurable: true }); });
    t("accueil : série de 2 jours (hier et avant-hier) affichée avant même de jouer", /🔥 2/.test(await H.textContent("#v66DailyBtn")) && !/✅/.test(await H.textContent("#v66DailyBtn")));
    await H.click("#v66DailyBtn"); await H.click("#v66Start"); await H.waitForTimeout(200);
    for (let i = 0; i < 10; i++) { await H.locator("#v66DailyModal .v66-ans").nth(expected[i].correct).click(); await H.waitForSelector("#v66Next"); await H.click("#v66Next"); await H.waitForTimeout(40); }
    const done2 = await H.textContent("#v66DailyModal .v66-done");
    t("défi parfait : 10/10, série de 3 jours, +XP", /10\/10/.test(done2) && /Série : 3 jours d’affilée/.test(done2) && /🟩{10}/u.test(done2));
    const toast2 = await H.textContent("#v66Toast"), st3 = await ev(`JSON.parse(localStorage.getItem('quizV66Carnet'))`);
    t("badges du défi parfait : « Premier défi » et « Défi parfait » ; niveau gagné annoncé", st3.badges.daily1 && st3.badges.daily10 && !st3.badges.daily7 && /Défi parfait/.test(toast2) && /Niveau \d/.test(toast2) && st3.dailyPerfect === 1 && st3.dailyStreak === 3);
    await H.click("#v66Share"); await H.waitForTimeout(150);
    t("partage avec série : « 🔥 série 3 »", /10\/10 · \d+ pts · 🔥 série 3/.test((await ev(`window.__clip.slice()`)).join("\n")));
    await H.click("#v66Close"); await H.waitForTimeout(150);
    await H.click("#v66CarnetBtn"); await H.waitForTimeout(200);
    const carnet = await H.textContent("#v66CarnetModal");
    t("carnet : niveau, badges obtenus comptés (2/15), statistiques du défi", /Badges \(2\/15\)/.test(carnet) && await H.locator("#v66CarnetModal .v66-badge.got").count() === 2 && /Défis du jour/.test(carnet));
    await H.screenshot({ path: "/tmp/shots/v66-carnet.png" });
    await H.click("#v66CarnetReset"); await H.waitForTimeout(150);
    t("remise à zéro du carnet : demande confirmation", await H.locator("#confirmModal.show").count() === 1);
    await H.evaluate(() => confirmAction()); await H.waitForTimeout(200);
    t("carnet remis à zéro (XP et badges) mais défis du jour conservés", (await ev(`localStorage.getItem('quizV66Carnet')`)) === null && JSON.parse(await ev(`localStorage.getItem('quizV66Daily')`)).days[await ev(`QV66.dayKey()`)] !== undefined && /niv\. 1/.test(await H.textContent("#v66CarnetBtn")));

    /* ---------- vraie partie à 2 → souvenirs, XP, badge ---------- */
    await H.reload(); await H.waitForTimeout(700);
    const G = await N.newPage("G");
    /* dans ce test les deux pages partagent le même stockage local : on isole celui de l'invité pour que chaque « appareil » ait son carnet */
    await G.evaluate(() => { const g = Storage.prototype.getItem, s = Storage.prototype.setItem, r = Storage.prototype.removeItem, m = k => (/^quizV66(Carnet|Daily)$/.test(k) ? "G_" + k : k); Storage.prototype.getItem = function (k) { return g.call(this, m(k)); }; Storage.prototype.setItem = function (k, v) { return s.call(this, m(k), v); }; Storage.prototype.removeItem = function (k) { return r.call(this, m(k)); }; });
    await H.fill("#hostName", "Alice"); await H.evaluate(() => createRoom()); await H.waitForSelector("#v57Config", { timeout: 10000 }); await H.waitForTimeout(600);
    const code = await H.textContent("#roomCodeDisplay");
    await G.fill("#joinName", "Bobby"); await G.fill("#roomInput", code); await G.evaluate(() => joinRoom()); await G.waitForTimeout(1500);
    await G.evaluate(() => acceptRules());
    await H.evaluate(() => { const r = document.getElementById("roundCount"); r.value = "5"; r.dispatchEvent(new Event("change", { bubbles: true })); const q = document.getElementById("questionTime"); if (q) q.value = "10"; acceptRules(); });
    await H.waitForTimeout(500); await H.evaluate(() => startGame());
    async function playGame() {
      for (let i = 0; i < 5; i++) {
        await H.waitForSelector(".answer", { timeout: 30000 });
        await H.waitForFunction(() => !document.getElementById("v62Read") || !document.getElementById("v62Read").classList.contains("show"), { timeout: 15000 });
        await H.locator(".answer").nth(i % 4).click({ force: true }).catch(() => {}); await G.locator(".answer").nth((i + 1) % 4).click({ force: true }).catch(() => {});
        await H.waitForTimeout(1500);
        const s = await active(H); if (s === "resultsScreen") break;
        await H.waitForFunction(() => document.querySelector(".screen.active").id === "resultsScreen" || (document.querySelector(".answer") && !document.querySelector(".answer").disabled), { timeout: 40000 }).catch(() => {});
        await H.waitForTimeout(i < 4 ? 5500 : 500);
      }
      await H.waitForSelector("#resultsScreen.active", { timeout: 90000 }); await G.waitForSelector("#resultsScreen.active", { timeout: 30000 });
      await H.waitForSelector("#v66Souvenirs", { timeout: 6000 }); await G.waitForSelector("#v66Souvenirs", { timeout: 6000 });
    }
    await playGame();
    /* la fenêtre « Votre avis sur cette partie » (déjà existante) s'ouvre sur l'écran final : on la passe comme le ferait un joueur */
    for (const P of [H, G]) { const skip = P.getByRole("button", { name: "Passer", exact: true }); try { await skip.waitFor({ state: "visible", timeout: 5000 }); await skip.click(); } catch (e) {} }
    await H.waitForTimeout(400);
    const sH = await H.textContent("#v66Souvenirs"), sG = await G.textContent("#v66Souvenirs");
    t("fin de partie : « Souvenirs » sur les deux écrans, avec XP gagnés et niveau", /\+\d+ XP/.test(sH) && /\+\d+ XP/.test(sG) && /Niveau \d/.test(sH));
    t("1re partie : badge « Première partie » annoncé des deux côtés, pas encore de classement de soirée", /Première partie/.test(sH) && /Première partie/.test(sG) && !/Classement de la soirée/.test(sH) && !/Classement de la soirée/.test(sG));
    const stH = await H.evaluate(() => JSON.parse(localStorage.getItem("quizV66Carnet")));
    const stG = await G.evaluate(() => JSON.parse(localStorage.getItem("quizV66Carnet")));
    t("partie comptée UNE seule fois par appareil malgré les rafraîchissements de l'écran final ; l'hôte seul compte « hôte »", stH.games === 1 && stH.hosted === 1 && stG.games === 1 && stG.hosted === 0 && stH.correct + stH.wrong >= 0);
    t("le bouton « Carte de score » est présent et rien ne déborde sur l'écran final", await shown("#v66CardBtn") && await overflow(H) === 0);
    await H.locator("#v66Souvenirs").scrollIntoViewIfNeeded(); await H.screenshot({ path: "/tmp/shots/v66-souvenirs.png" });

    /* ---------- carte de score ---------- */
    await H.evaluate(() => { Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true }); Object.defineProperty(navigator, "share", { value: undefined, configurable: true }); });
    const [dl] = await Promise.all([H.waitForEvent("download", { timeout: 8000 }), H.click("#v66CardBtn")]);
    const fp = await dl.path(), buf = fs.readFileSync(fp);
    t("carte de score : fichier PNG « qui-suis-je-score.png »", dl.suggestedFilename() === "qui-suis-je-score.png" && buf.slice(1, 4).toString() === "PNG");
    t("carte de score : 1080 × 1350 pixels", buf.readUInt32BE(16) === 1080 && buf.readUInt32BE(20) === 1350);
    fs.copyFileSync(fp, "/tmp/shots/v66-carte.png");
    const shareSeen = await H.evaluate(() => new Promise(res => { const f = new File([new Blob(["x"])], "a.png", { type: "image/png" }); let n = 0; Object.defineProperty(navigator, "canShare", { value: () => true, configurable: true }); Object.defineProperty(navigator, "share", { value: d => { n++; window.__shared = d; return Promise.resolve(); }, configurable: true }); document.getElementById("v66CardBtn").click(); const t0 = Date.now(), iv = setInterval(() => { if (n > 0 || Date.now() - t0 > 9000) { clearInterval(iv); setTimeout(() => res(n), 600); } }, 100); }));
    t("carte de score : partage natif utilisé quand le téléphone sait partager un fichier", shareSeen === 1 && await H.evaluate(() => window.__shared && window.__shared.files && window.__shared.files[0].name === "qui-suis-je-score.png" && window.__shared.files[0].type === "image/png"));

    /* ---------- 2e partie dans la même salle → classement de la soirée ---------- */
    await H.evaluate(() => { showScreen("lobbyScreen"); });
    await H.waitForTimeout(300);
    await H.evaluate(() => { const a = Object.values(players); a.forEach((p, i) => { p.score = [1500, 2200][i % 2]; p.correct = 2; p.wrong = 1; p.bestCombo = 2; }); showResults(cleanPlayers()); });
    await H.waitForSelector("#v66Souvenirs .v66-night", { timeout: 4000 }); await skipRating();
    const night = await H.textContent("#v66Souvenirs");
    const nightStore = await H.evaluate(() => JSON.parse(sessionStorage.getItem("quizV66Night")));
    t("2e partie (même salle) : « Classement de la soirée · 2 parties » affiché", /Classement de la soirée · 2 parties/.test(night) && nightStore.games === 2 && nightStore.room === code);
    t("classement de la soirée : les 2 joueurs, points cumulés des 2 parties", await H.locator("#v66Souvenirs .v66-night li").count() === 2 && /pts/.test(night) && Object.keys(nightStore.rows).sort().join() === "~Alice,~Bobby" && nightStore.rows["~Alice"].games === 2 && (nightStore.rows["~Alice"].pts + nightStore.rows["~Bobby"].pts) >= 3700);
    t("ma ligne est mise en avant", await H.locator("#v66Souvenirs .v66-night li.me").count() === 1 && /Alice/.test(await H.textContent("#v66Souvenirs .v66-night li.me")));
    await H.evaluate(() => { showResults(cleanPlayers()); }); await H.waitForTimeout(1200); await skipRating();
    t("même écran final rafraîchi : la partie n'est pas comptée deux fois", (await H.evaluate(() => JSON.parse(sessionStorage.getItem("quizV66Night")).games)) === 2 && (await H.evaluate(() => JSON.parse(localStorage.getItem("quizV66Carnet")).games)) === 2);
    await H.locator("#v66Souvenirs").scrollIntoViewIfNeeded(); await H.screenshot({ path: "/tmp/shots/v66-soiree.png" });
    t("rien ne déborde avec le classement de la soirée", await overflow(H) === 0);
    await H.click("#v66NightReset"); await H.waitForTimeout(250);
    t("« Nouvelle soirée » : classement effacé, carnet conservé", !/Classement de la soirée/.test(await H.textContent("#v66Souvenirs")) && (await H.evaluate(() => sessionStorage.getItem("quizV66Night"))) === null && (await H.evaluate(() => JSON.parse(localStorage.getItem("quizV66Carnet")).games)) === 2);

    /* ---------- retour accueil : les boutons sont toujours là, aucune erreur ---------- */
    await H.evaluate(() => { resetConnection(); showScreen("homeScreen"); }); await H.waitForTimeout(300);
    t("retour à l'accueil : boutons V66 présents, niveau mis à jour", await shown("#v66DailyBtn") && await H.locator("#v66HomeRow").count() === 1 && !/niv\. 1\b/.test(await H.textContent("#v66CarnetBtn")));
    t("aucune erreur JavaScript pendant tout l'essai", N.errs.length === 0);
    if (N.errs.length) console.log(N.errs.slice(0, 8).join("\n"));
  } catch (e) { bad++; console.log("ERREUR :", e.message.slice(0, 500)); console.log(N.errs.slice(0, 8).join("\n")); }
  await N.browser.close();
  console.log("V66 (e2e) : " + ok + " OK, " + bad + " échec(s)");
  process.exitCode = bad ? 1 : 0;
})();
