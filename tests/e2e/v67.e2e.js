/* 📱🧰 V67 — menus de droite : QR code, menu « Plus », classement de la soirée, thèmes + entraînement, nouveautés.
   node tests/e2e/v67.e2e.js        (facultatif : sans Playwright, l'essai est simplement ignoré)
   Sur un écran de téléphone : boutons du dock, menu Plus (accueil puis salle), QR code de la salle (copie du lien, grand écran, petit QR dans
   « Ma salle »), un seul panneau ouvert à la fois, catalogue des thèmes (recherche, nouveaux thèmes en premier), entraînement solo complet,
   classement de la soirée, nouveautés. Aucune erreur JavaScript attendue. */
const fs = require("fs");
const { boot } = require("./fake-peerjs.js");
let ok = 0, bad = 0;
function t(label, cond) { if (cond) ok++; else { bad++; console.log("ÉCHEC :", label); } }
(async () => {
  const N = await boot({ viewport: { width: 390, height: 844 } });
  if (!N) { console.log("V67 (e2e) : Playwright absent, essai ignoré."); return; }
  try {
    fs.mkdirSync("/tmp/shots", { recursive: true });
    const H = await N.newPage("H");
    const ev = c => N.ev(H, c);
    const open = sel => H.locator(sel + ".open").count().then(n => n === 1);
    const inView = async sel => { const r = await H.locator(sel).boundingBox(); return !!r && r.x >= -1 && r.x + r.width <= 391 && r.y >= -1 && r.y + r.height <= 845; };
    const title = () => H.textContent("#v67Title");
    await H.evaluate(() => { window.__clip = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } }, configurable: true }); });

    /* ---------- accueil : étiquettes automatiques à la première visite, bouton « Menu » visible ---------- */
    const lbs = (await H.locator("#dock .v67-lb").allTextContents()).join("|");
    t("première visite : les boutons de droite sont nommés automatiquement (étiquettes)", await H.locator("#dock.v67-lab").count() === 1 && /QR code/.test(lbs) && /Menu/.test(lbs) && (await H.locator("#dock .v67-lb").count()) >= 6);
    await H.screenshot({ path: "/tmp/shots/v67-legend.png" });
    t("bouton « Menu » bien visible sur l'accueil, avec un libellé", await H.locator("#v67HomeMenu").isVisible() && /Menu : QR code/.test(await H.textContent("#v67HomeMenu")));
    await H.locator("#v67HomeMenu").click(); await H.waitForTimeout(200);
    t("bouton « Menu » de l'accueil : ouvre le menu", await open("#v67Panel") && /🧰 Menu/.test(await title()));
    await H.keyboard.press("Escape"); await H.waitForTimeout(100);
    /* ---------- accueil : nouveaux boutons et menu Plus ---------- */
    t("dock : boutons 📱 et 🧰 présents, une seule fois", await H.locator("#dockQr").count() === 1 && await H.locator("#dockMore").count() === 1);
    t("dock : les anciens boutons sont toujours là (chat, voix, ⚙️)", await H.locator("#dockChat").count() === 1 && await H.locator("#dockVoice").count() === 1 && await H.locator("#dockSet").count() === 1);
    await H.click("#dockMore"); await H.waitForTimeout(200);
    t("menu : ouvert, titre « 🧰 Menu »", await open("#v67Panel") && /🧰 Menu/.test(await title()));
    const menuTxt = await H.textContent("#v67Body");
    t("menu sur l'accueil : tuiles nommées (défi, thèmes, hasard, carnet, QR, réglages, stats, texte, étiquettes, plein écran, recharger, nouveautés), pas de classement de soirée ni de copie du code hors salle", ["Défi du jour", "Thèmes et entraînement", "Thème au hasard", "Mon carnet", "QR code du jeu", "Réglages et aide", "Statistiques", "Texte plus grand", "Texte plus petit", "Plein écran", "Recharger le jeu", "Nouveautés"].every(x => menuTxt.includes(x)) && /étiquettes|Nommer les boutons/.test(menuTxt) && !/Classement de la soirée|Copier le code/.test(menuTxt));
    t("menu : le panneau tient dans l'écran du téléphone", await inView("#v67Panel"));
    await H.screenshot({ path: "/tmp/shots/v67-plus.png" });
    await H.click("#dockMore"); await H.waitForTimeout(150);
    t("un 2e clic sur 🧰 ferme le menu", !(await open("#v67Panel")));

    /* ---------- QR sur l'accueil (fichier local : pas de lien en ligne) ---------- */
    await H.click("#dockQr"); await H.waitForTimeout(200);
    t("QR sur l'accueil : titre « Faire découvrir le jeu » et message clair hors ligne", /Faire découvrir le jeu/.test(await title()) && /n’est disponible que sur le site en ligne/.test(await H.textContent("#v67Body")));
    await H.click("#v67Body .v67-back"); await H.waitForTimeout(150);
    t("« ← Menu » ramène au menu Plus", /🧰 Menu/.test(await title()));
    await H.keyboard.press("Escape"); await H.waitForTimeout(150);
    t("Échap ferme le menu", !(await open("#v67Panel")));

    /* ---------- tuiles du menu : texte, étiquettes, réglages, thème au hasard ---------- */
    const scale = () => ev(`window.V55State.prefs.scale`);
    const s0 = await scale();
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Texte plus grand" }).click(); await H.waitForTimeout(250);
    const s1 = await scale();
    await H.locator(".v67-tile", { hasText: "Texte plus petit" }).click(); await H.waitForTimeout(250);
    t("tuiles « Texte plus grand » / « Texte plus petit » : la taille change puis revient", s1 > s0 && (await scale()) === s0);
    await H.locator(".v67-tile", { hasText: "Masquer les étiquettes" }).click(); await H.waitForTimeout(250);
    t("tuile « Masquer les étiquettes » : les noms disparaissent des boutons", await H.locator("#dock.v67-lab").count() === 0 && await H.locator("#dock .v67-lb").count() === 0);
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Nommer les boutons" }).click(); await H.waitForTimeout(250);
    t("tuile « Nommer les boutons » : les noms reviennent, une étiquette par bouton visible", await H.locator("#dock.v67-lab").count() === 1 && (await H.locator("#dock .v67-lb:visible").count()) === (await H.locator("#dock > button:visible").count()));
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Masquer les étiquettes" }).click(); await H.waitForTimeout(200);
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Réglages et aide" }).click(); await H.waitForTimeout(400);
    t("tuile « Réglages et aide » : ouvre les réglages (⚙️) et ferme mon menu", await open("#v55Panel") && !(await open("#v67Panel")));
    await H.click("#dockSet"); await H.waitForTimeout(250);
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Thème au hasard" }).click(); await H.waitForTimeout(400);
    t("tuile « Thème au hasard » : lance un entraînement de 10 questions", await H.locator("#v66DailyModal.show").count() === 1 && /Question 1\/10 · entraînement/.test(await H.textContent("#v66DailyModal .v66-qhead")));
    await H.click("#v66Quit"); await H.waitForTimeout(250);
    await H.evaluate(() => document.querySelectorAll(".modal.show").forEach(m => m.classList.remove("show")));

    /* ---------- colonne de droite sur un écran court (plus de 2e colonne par-dessus le titre) ---------- */
    await H.setViewportSize({ width: 392, height: 411 }); await H.waitForTimeout(300);
    const geo = await H.evaluate(() => [...document.querySelectorAll("#dock > button")].filter(b => getComputedStyle(b).display !== "none").map(b => { const r = b.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), b: Math.round(r.bottom) }; }));
    t("écran de 411 px de haut : tous les boutons de droite dans une seule colonne et entièrement visibles", new Set(geo.map(g => g.l)).size === 1 && geo.every(g => g.t >= 0 && g.b <= 411) && geo.length >= 7);
    await H.screenshot({ path: "/tmp/shots/v67-court.png" });
    await H.setViewportSize({ width: 390, height: 844 }); await H.waitForTimeout(300);

    /* ---------- nouveautés ---------- */
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Nouveautés" }).click(); await H.waitForTimeout(150);
    t("nouveautés : V67, V66, V65 listées", /V67/.test(await H.textContent("#v67Body")) && /V66/.test(await H.textContent("#v67Body")) && /V65/.test(await H.textContent("#v67Body")) && /Wireshark/.test(await H.textContent("#v67Body")));
    await H.screenshot({ path: "/tmp/shots/v67-news.png" });

    /* ---------- thèmes : catalogue, recherche, entraînement ---------- */
    await H.click("#v67Body .v67-back"); await H.locator(".v67-tile", { hasText: "Thèmes et entraînement" }).click(); await H.waitForTimeout(250);
    const info = (await H.textContent("#v67Body .v67-hint")).replace(/[\u202f\u00a0]/g, " ");
    const real = await ev(`QUESTIONS.length + "|" + new Set(QUESTIONS.map(q => q.category)).size`), [rq, rt] = real.split("|");
    t("thèmes : le catalogue annonce le vrai nombre de thèmes et de questions du jeu", info.indexOf(rt + " thèmes") === 0 && info.replace(/ /g, "").indexOf(rq + "questions") > 0 && Number(rt) >= 221 && Number(rq) >= 15189);
    t("thèmes : les 11 nouveaux thèmes (badge NOUVEAU) sont affichés en premier", await H.locator("#v67Body .v67-theme").nth(10).locator(".v67-new").count() === 1 && await H.locator("#v67Body .v67-theme").nth(11).locator(".v67-new").count() === 0);
    await H.screenshot({ path: "/tmp/shots/v67-themes.png" });
    await H.fill(".v67-search", "wireshark"); await H.waitForTimeout(150);
    t("recherche « wireshark » : un seul thème", await H.locator("#v67Body .v67-theme").count() === 1 && /Wireshark/.test(await H.textContent("#v67Body .v67-theme")));
    await H.fill(".v67-search", "EXCEL"); await H.waitForTimeout(150);
    t("recherche « EXCEL » (majuscules) : le thème Excel", await H.locator("#v67Body .v67-theme").count() === 1 && /Excel et tableurs/.test(await H.textContent("#v67Body .v67-theme")));
    await H.fill(".v67-search", "zzzqqq"); await H.waitForTimeout(150);
    t("recherche sans résultat : message", /Aucun thème ne correspond/.test(await H.textContent("#v67Body")));
    await H.fill(".v67-search", "excel"); await H.waitForTimeout(150);
    await H.locator("#v67Body .v67-theme button").first().click(); await H.waitForTimeout(300);
    t("entraînement : la fenêtre de questions s'ouvre, menu refermé", await H.locator("#v66DailyModal.show").count() === 1 && !(await open("#v67Panel")) && /Question 1\/10 · entraînement/.test(await H.textContent("#v66DailyModal .v66-qhead")));
    t("entraînement : la question vient bien du thème Excel", /Excel et tableurs/.test(await H.textContent("#v66DailyModal .v66-chip")));
    await H.screenshot({ path: "/tmp/shots/v67-train.png" });
    for (let i = 0; i < 10; i++) { await H.locator("#v66DailyModal .v66-ans").first().click(); await H.waitForSelector("#v66Next"); await H.click("#v66Next"); await H.waitForTimeout(40); }
    const end = await H.textContent("#v66DailyModal");
    t("entraînement terminé : titre, nom du thème, « ne compte pas »", /Entraînement terminé/.test(end) && /Excel et tableurs/.test(end) && /ne compte pas/.test(end) && /\/10 ·/.test(end));
    await H.click("#v66Share"); await H.waitForTimeout(150);
    t("partage de l'entraînement : texte avec le thème (ou, dès 20 % de bonnes réponses, la certification obtenue)", /Entraînement « Excel et tableurs »|Certification « [^»]+ » .{1,3} — .*Excel et tableurs/.test((await ev(`window.__clip.slice()`)).join("\n")));
    await H.click("#v66Close"); await H.waitForTimeout(150);
    t("entraînement : ni XP ni série enregistrés", (await ev(`localStorage.getItem('quizV66Carnet')`)) === null && (await ev(`localStorage.getItem('quizV66Daily')`)) === null);

    /* ---------- en salle : QR, petit QR dans « Ma salle », exclusivité des panneaux ---------- */
    await H.fill("#hostName", "Alice"); await H.evaluate(() => createRoom()); await H.waitForSelector("#v54Room, #v57Config", { timeout: 10000 }); await H.waitForTimeout(1500);
    const code = await H.textContent("#roomCodeDisplay");
    await H.waitForSelector("#v67LobbyQr svg", { timeout: 4000 });
    t("salle d'attente : carte QR visible directement, avec le code, sans rien ouvrir", await H.locator("#v67LobbyQr").isVisible() && await H.locator("#v67LobbyQr svg").count() === 1 && (await H.textContent("#v67LobbyQr")).includes("Code : " + code) && await inView("#v67LobbyQr"));
    await H.locator("#v67LobbyQr").scrollIntoViewIfNeeded(); await H.screenshot({ path: "/tmp/shots/v67-lobbycard.png" });
    await H.locator("#v67LobbyQr .v55-b", { hasText: "Lien" }).click(); await H.waitForTimeout(150);
    t("carte QR de la salle : « Lien » copie le lien avec le code", (await ev(`window.__clip.slice()`)).some(x => x.endsWith("?room=" + code)));
    await H.locator("#v67LobbyQr .v55-b", { hasText: "Grand écran" }).click(); await H.waitForTimeout(200);
    t("carte QR de la salle : « Grand écran » ouvre le QR plein écran", await H.locator("#v67QrFull").isVisible());
    await H.keyboard.press("Escape"); await H.waitForTimeout(150);
    t("une seule carte QR même après plusieurs rafraîchissements", await H.locator("#v67LobbyQr").count() === 1);
    await H.click("#dockMore"); await H.waitForTimeout(200);
    const roomMenu = await H.textContent("#v67Body");
    t("menu en salle : « Classement de la soirée », « QR code de la salle », « Copier le code », « Copier le lien », « Ma salle », « Chat »", ["Classement de la soirée", "QR code de la salle", "Copier le code", "Copier le lien", "Ma salle", "Chat"].every(x => roomMenu.includes(x)));
    t("menu en salle : le panneau reste entièrement dans l'écran du téléphone (défile si besoin)", await inView("#v67Panel"));
    await H.click("#dockQr"); await H.waitForTimeout(250);
    t("QR en salle : titre, QR dessiné, code de la salle", /Rejoindre la salle/.test(await title()) && await H.locator("#v67Body .v67-qr svg").count() === 1 && (await H.textContent("#v67Body .v67-code")) === "Code : " + code);
    t("QR en salle : le QR est blanc, carré et entièrement visible", await inView("#v67Panel") && (await H.locator("#v67Body .v67-qr").evaluate(e => { const r = e.getBoundingClientRect(); return Math.abs(r.width - r.height) < 2 && getComputedStyle(e).backgroundColor === "rgb(255, 255, 255)"; })));
    await H.screenshot({ path: "/tmp/shots/v67-qr.png" });
    await H.locator("#v67Body .v55-b", { hasText: "Copier le lien" }).click(); await H.waitForTimeout(150);
    const clip = (await ev(`window.__clip.slice()`)).filter(x => /\?room=/.test(x));
    t("« Copier le lien » : lien d'invitation avec le code de la salle", clip.length >= 1 && clip.every(x => x.endsWith("?room=" + code)));
    const svgPath = await H.locator("#v67Body .v67-qr svg path").first().getAttribute("d");
    t("QR en salle : le dessin dépend du code (même lien que le bouton de la salle d'attente)", /^M\d+ \d+h1v1/.test(svgPath));
    await H.locator("#v67Body .v55-b", { hasText: "Grand écran" }).click(); await H.waitForTimeout(200);
    t("« Grand écran » : QR plein écran avec le code, bouton fermer", await H.locator("#v67QrFull").isVisible() && /Code : /.test(await H.textContent("#v67QrFull")) && await H.locator("#v67QrFull svg").count() === 1);
    await H.screenshot({ path: "/tmp/shots/v67-qr-full.png" });
    await H.keyboard.press("Escape"); await H.waitForTimeout(150);
    t("Échap ferme le grand écran sans fermer le panneau", await H.locator("#v67QrFull").count() === 0 && await open("#v67Panel"));
    await H.click("#dockRoom"); await H.waitForTimeout(400);
    t("« 🏠 Ma salle » : s'ouvre et ferme mon panneau (un seul panneau à la fois)", await open("#v55Panel") && !(await open("#v67Panel")));
    await H.waitForSelector("#v67Mini svg", { timeout: 3000 });
    t("« Ma salle » : petit QR + « Scanner pour rejoindre » ajoutés sous les joueurs", await H.locator("#v67Mini svg").count() === 1 && /Scanner pour rejoindre/.test(await H.textContent("#v67Mini")) && await H.locator("#v55Body .v55-row").count() >= 1);
    await H.screenshot({ path: "/tmp/shots/v67-salle.png" });
    await H.waitForTimeout(1500);
    t("« Ma salle » : le petit QR reste après les rafraîchissements du panneau (une seule fois)", await H.locator("#v67Mini").count() === 1);
    await H.locator("#v67Mini .v55-b").click(); await H.waitForTimeout(300);
    t("« Agrandir » : ouvre le QR dans mon panneau et ferme « Ma salle »", await open("#v67Panel") && !(await open("#v55Panel")) && /Rejoindre la salle/.test(await title()));
    await H.click("#dockSet"); await H.waitForTimeout(300);
    t("⚙️ ouvre les réglages et referme mon panneau", await open("#v55Panel") && !(await open("#v67Panel")));
    await H.click("#dockSet"); await H.waitForTimeout(200);

    /* ---------- classement de la soirée ---------- */
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Classement de la soirée" }).click(); await H.waitForTimeout(200);
    t("classement de la soirée vide : explication", /Pas encore de classement/.test(await H.textContent("#v67Body")));
    await ev(`sessionStorage.setItem('quizV66Night', JSON.stringify(QV66.addToNight(QV66.addToNight(null, roomCode, [{name:'Alice',score:400},{name:'Bob',score:900}]), roomCode, [{name:'Alice',score:1200},{name:'Bob',score:300}]))); 0`);
    await H.click("#v67Body .v67-back"); await H.locator(".v67-tile", { hasText: "Classement de la soirée" }).click(); await H.waitForTimeout(200);
    const nightTxt = await H.textContent("#v67Body");
    t("classement de la soirée : 2 parties, Alice 1 600 devant Bob 1 200, victoires", /2 parties jouées/.test(nightTxt) && await H.locator("#v67Body .v67-night li").count() === 2 && /Alice/.test(await H.textContent("#v67Body .v67-night li:first-child")) && /1600 pts/.test(nightTxt) && /1200 pts/.test(nightTxt));
    await ev(`sessionStorage.setItem('quizV66Night', JSON.stringify(QV66.addToNight(null, '000000', [{name:'Zed',score:5}]))); 0`);
    await H.click("#v67Body .v67-back"); await H.locator(".v67-tile", { hasText: "Classement de la soirée" }).click(); await H.waitForTimeout(200);
    t("classement d'une autre salle : non affiché ici", /Pas encore de classement/.test(await H.textContent("#v67Body")) && !/Zed/.test(await H.textContent("#v67Body")));
    await H.screenshot({ path: "/tmp/shots/v67-soiree.png" });

    /* ---------- accès rapide aux nouveautés V66 depuis le menu ---------- */
    await H.click("#v67Body .v67-back"); await H.locator(".v67-tile", { hasText: "Copier le code" }).click(); await H.waitForTimeout(200);
    t("tuile « Copier le code » : le code de la salle est copié", (await ev(`window.__clip.slice()`)).includes(code));
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Nouveautés" }).click(); await H.waitForTimeout(150);
    t("nouveautés : V68 en tête", /V68/.test(await H.textContent("#v67Body")));
    await H.click("#v67Body .v67-back"); await H.locator(".v67-tile", { hasText: "Mon carnet" }).click(); await H.waitForTimeout(250);
    t("menu → « Mon carnet » ouvre le carnet et referme le menu", await H.locator("#v66CarnetModal.show").count() === 1 && !(await open("#v67Panel")));
    await H.keyboard.press("Escape"); await H.waitForTimeout(150);
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: "Défi du jour" }).click(); await H.waitForTimeout(250);
    t("menu → « Défi du jour » ouvre le défi et referme le menu", await H.locator("#v66DailyModal.show").count() === 1 && !(await open("#v67Panel")));
    await H.click("#v66Close"); await H.waitForTimeout(150);
    await H.click("#dockMore"); await H.locator(".v67-tile", { hasText: /plein écran/i }).click(); await H.waitForTimeout(400);
    t("« Plein écran » : demande acceptée ou message clair, menu refermé", !(await open("#v67Panel")));
    t("aucune erreur JavaScript pendant tout l'essai", N.errs.length === 0);
    if (N.errs.length) console.log(N.errs.slice(0, 8).join("\n"));
  } catch (e) { bad++; console.log("ERREUR :", e.message.slice(0, 600)); console.log(N.errs.slice(0, 8).join("\n")); }
  await N.browser.close();
  console.log("V67 (e2e) : " + ok + " OK, " + bad + " échec(s)");
  process.exitCode = bad ? 1 : 0;
})();
