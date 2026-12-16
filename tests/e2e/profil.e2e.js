/* 👤 Profil V65 — photo de profil (téléphone / ordinateur), recadrage, mémoire, changement depuis la salle, sécurité hôte.
   node tests/e2e/profil.e2e.js        (facultatif : sans Playwright, l'essai est simplement ignoré)
   Joue : sélecteurs sans « capture » forcé, grosse photo de 10 Mo+ acceptée et réduite, formats refusés avec un message clair,
   recadrage (déplacer / pivoter / annuler), photo + prénom + émoji mémorisés après rechargement, « Oublier mon profil »,
   photo de l'hôte et de l'invité visibles des deux côtés, changement / retrait depuis la salle, usurpation et fiches truquées
   (type, taille), code de salle introuvable, écran maintenu allumé, podium d'un seul joueur. */
const { boot } = require("./fake-peerjs.js");
let ok = 0, bad = 0;
function t(label, cond) { if (cond) ok++; else { bad++; console.log("ÉCHEC :", label); } }
(async () => {
  const N = await boot({ viewport: { width: 390, height: 844 } });
  if (!N) { console.log("Profil (e2e) : Playwright absent, essai ignoré."); return; }
  try {
    const H = await N.newPage("H"), G = await N.newPage("G"), X = await N.newPage("X");
    /* ---------- fabrique d'images (dans la page, aucun fichier externe) ---------- */
    const mk = (P, spec) => P.evaluate(async s => {
      const c = document.createElement("canvas"); c.width = s.w; c.height = s.h; const x = c.getContext("2d");
      if (s.noise) { const d = x.createImageData(s.w, s.h), b = d.data; for (let i = 0; i < b.length; i += 65536) crypto.getRandomValues(b.subarray(i, Math.min(b.length, i + 65536))); for (let i = 3; i < b.length; i += 4) b[i] = 255; x.putImageData(d, 0, 0); }
      else { x.fillStyle = "#e11"; x.fillRect(0, 0, s.w / 2, s.h); x.fillStyle = "#11e"; x.fillRect(s.w / 2, 0, s.w / 2, s.h); }
      const blob = await new Promise(r => c.toBlob(r, s.type, s.q || .92)); const buf = new Uint8Array(await blob.arrayBuffer()); let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192)); return btoa(bin);
    }, spec).then(b64 => Buffer.from(b64, "base64"));
    const big = await mk(H, { w: 4000, h: 3000, noise: true, type: "image/jpeg", q: .95 });
    const split = await mk(H, { w: 800, h: 400, type: "image/png" });
    const jpgSmall = await mk(H, { w: 300, h: 300, type: "image/jpeg" }), webp = await mk(H, { w: 300, h: 200, type: "image/webp" });
    t("(préparation) la grosse photo fait bien plus de 3 Mo (comme un téléphone)", big.length > 3 * 1024 * 1024);
    const file = (name, type, buf) => ({ name, mimeType: type, buffer: buf });
    const shown = P => P.locator("#hostPhotoPreview").isVisible();
    const err = P => P.textContent("#hostPhotoError");
    const px = (P, data, fx, fy) => P.evaluate(async ([d, a, b]) => { const im = new Image(); im.src = d; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0); const p = x.getImageData(Math.floor(im.width * a), Math.floor(im.height * b), 1, 1).data; return [p[0], p[1], p[2]]; }, [data, fx, fy]);
    const cropOpen = P => P.locator("#v65CropModal.show").count().then(n => n === 1);
    const validate = async P => { await P.locator("#v65Ok").click(); await P.waitForTimeout(250); };

    /* ---------- sélecteurs : galerie sans appareil photo forcé ---------- */
    const attrs = await H.evaluate(() => ({ a: document.getElementById("hostPhotoInput").accept, c: document.getElementById("hostPhotoInput").getAttribute("capture"), cc: document.getElementById("hostCamInput").getAttribute("capture"), ja: document.getElementById("joinPhotoInput").getAttribute("capture"), help: document.querySelector(".v18-photo-help").textContent }));
    t("« Choisir une photo » : toutes les images, SANS capture forcé (galerie / fichiers possibles)", attrs.a === "image/*" && attrs.c === null && attrs.ja === null);
    t("« Selfie » : bouton à part qui, lui, ouvre l'appareil photo", attrs.cc === "user");
    t("le texte d'aide ne parle plus de « 3 Mo maximum »", !/3 Mo/.test(attrs.help));
    await H.screenshot({ path: "/tmp/shots/profil-home-mobile.png" });

    /* ---------- grosse photo de téléphone ---------- */
    await H.setInputFiles("#hostPhotoInput", file("IMG_2041.jpg", "image/jpeg", big)); await H.waitForTimeout(1500);
    t("photo de plus de 10 Mo : acceptée, aucune erreur, fenêtre de recadrage ouverte", (await err(H)) === "" && await cropOpen(H));
    await H.screenshot({ path: "/tmp/shots/profil-crop-mobile.png" });
    await validate(H);
    const stored1 = await N.ev(H, `JSON.parse(localStorage.getItem('quizV65Profile')||'{}')`);
    t("après « Valider » : aperçu visible dans « Créer » ET « Rejoindre »", (await shown(H)) && await H.locator("#joinPhotoPreview").isVisible());
    t("la photo envoyée est un petit JPEG valide (≤ 20 000 caractères)", /^data:image\/jpeg;base64,/.test(stored1.photo) && stored1.photo.length <= 20000 && await N.ev(H, `V18Photo.valid(V18Photo.get())`));

    /* ---------- recadrage : déplacer, pivoter, annuler ---------- */
    await H.setInputFiles("#hostPhotoInput", file("split.png", "image/png", split)); await H.waitForTimeout(700);
    t("PNG : le recadrage s'ouvre", await cropOpen(H));
    const box = await H.locator("#v65CropCanvas").boundingBox();
    await validate(H);
    const centred = await N.ev(H, `V18Photo.get()`);
    const c1 = await px(H, centred, .1, .5), c2 = await px(H, centred, .9, .5);
    t("recadrage centré par défaut : moitié rouge à gauche, moitié bleue à droite", c1[0] > 150 && c1[2] < 100 && c2[2] > 150 && c2[0] < 100);
    await H.setInputFiles("#hostPhotoInput", file("split.png", "image/png", split)); await H.waitForTimeout(700);
    await H.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await H.mouse.down(); await H.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 6 }); await H.mouse.up();
    await validate(H);
    const moved = await N.ev(H, `V18Photo.get()`), m2 = await px(H, moved, .9, .5);
    t("déplacer l'image vers la droite montre davantage de rouge (à droite aussi)", m2[0] > 150 && m2[2] < 100);
    await H.setInputFiles("#hostPhotoInput", file("split.png", "image/png", split)); await H.waitForTimeout(700);
    await H.locator("#v65Rot").click(); await validate(H);
    const rotd = await N.ev(H, `V18Photo.get()`), rt = await px(H, rotd, .5, .1), rb = await px(H, rotd, .5, .9);
    t("pivoter de 90° : rouge en haut, bleu en bas", rt[0] > 150 && rt[2] < 100 && rb[2] > 150 && rb[0] < 100);
    await H.setInputFiles("#hostPhotoInput", file("split.png", "image/png", split)); await H.waitForTimeout(700);
    await H.locator("#v65Zoom").evaluate(e => { e.value = "3"; e.dispatchEvent(new Event("input", { bubbles: true })); });
    await H.locator("#v65Cancel").click(); await H.waitForTimeout(200);
    t("annuler : la fenêtre se ferme et la photo précédente est conservée", !(await cropOpen(H)) && (await N.ev(H, `V18Photo.get()`)) === rotd);
    await H.setInputFiles("#hostPhotoInput", file("split.png", "image/png", split)); await H.waitForTimeout(700);
    await H.keyboard.press("Escape"); await H.waitForTimeout(200);
    t("Échap ferme aussi la fenêtre de recadrage", !(await cropOpen(H)));

    /* ---------- formats ---------- */
    await H.setInputFiles("#hostPhotoInput", file("a.jpg", "image/jpeg", jpgSmall)); await H.waitForTimeout(700); t("JPEG accepté", await cropOpen(H)); await validate(H);
    await H.setInputFiles("#hostPhotoInput", file("b.webp", "image/webp", webp)); await H.waitForTimeout(700); t("WebP accepté", await cropOpen(H)); await validate(H);
    const keep = await N.ev(H, `V18Photo.get()`);
    await H.setInputFiles("#hostPhotoInput", file("notes.txt", "text/plain", Buffer.from("bonjour")));
    await H.waitForTimeout(300); t("fichier texte : message clair, photo gardée", /pas une photo/.test(await err(H)) && (await N.ev(H, `V18Photo.get()`)) === keep);
    await H.setInputFiles("#hostPhotoInput", file("logo.svg", "image/svg+xml", Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>")));
    await H.waitForTimeout(300); t("SVG refusé", /pas une photo/.test(await err(H)));
    await H.setInputFiles("#hostPhotoInput", file("IMG_0001.HEIC", "image/heic", Buffer.from("ftypheic-pas-vraiment")));
    await H.waitForTimeout(500); t("HEIC illisible : message qui explique quoi faire", /HEIC/.test(await err(H)));
    await H.setInputFiles("#hostPhotoInput", file("vide.png", "image/png", Buffer.alloc(0)));
    await H.waitForTimeout(300); t("fichier vide refusé", /vide/.test(await err(H)));
    await H.setInputFiles("#hostPhotoInput", file("cassee.jpg", "image/jpeg", Buffer.from("pas une image du tout")));
    await H.waitForTimeout(500); t("image endommagée : message clair, pas de plantage", /invalide|endommag/.test(await err(H)));
    await H.setInputFiles("#hostPhotoInput", file("sans-type.png", "", jpgSmall)); await H.waitForTimeout(700);
    t("type MIME vide (certains sélecteurs Android) : reconnu par l'extension", await cropOpen(H)); await validate(H);

    /* ---------- glisser-déposer et coller ---------- */
    const b64 = jpgSmall.toString("base64");
    await H.evaluate(async b => { const f = new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], "drop.jpg", { type: "image/jpeg" }); const dt = new DataTransfer(); dt.items.add(f); document.getElementById("hostPhotoBox").dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true })); }, b64);
    await H.waitForTimeout(700); t("glisser-déposer d'une image sur la zone photo : recadrage ouvert", await cropOpen(H)); await validate(H);
    await H.evaluate(async b => { const f = new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], "paste.png", { type: "image/png" }); const dt = new DataTransfer(); dt.items.add(f); document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); }, b64);
    await H.waitForTimeout(700); t("Ctrl+V d'une image sur l'accueil : recadrage ouvert", await cropOpen(H)); await validate(H);

    /* ---------- mémoire après rechargement ---------- */
    await H.setInputFiles("#hostPhotoInput", file("split.png", "image/png", split)); await H.waitForTimeout(700); await validate(H);
    const mine = await N.ev(H, `V18Photo.get()`);
    await H.selectOption("#hostEmoji", "🦊"); await H.waitForTimeout(100);
    t("l'émoji choisi se recopie dans « Rejoindre »", (await H.locator("#joinEmoji").inputValue()) === "🦊");
    await H.fill("#hostName", "Alice"); await H.evaluate(() => createRoom()); await H.waitForTimeout(1200);
    const code = await H.textContent("#roomCodeDisplay");
    const prof = await N.ev(H, `JSON.parse(localStorage.getItem('quizV65Profile')||'{}')`);
    t("prénom, photo et émoji mémorisés après la création d'une salle", prof.name === "Alice" && prof.photo === mine && prof.avatar === "🦊");
    t("l'hôte a bien l'émoji choisi (et sa photo)", (await N.ev(H, `players[myId].avatar`)) === "🦊" && (await N.ev(H, `players[myId].photo`)) === mine);
    /* nouvelle page = nouvelle visite (même navigateur) */
    const R = await N.newPage("R"); await R.waitForTimeout(500);
    t("nouvelle visite : prénom prérempli, photo et émoji repris", (await R.inputValue("#hostName")) === "Alice" && (await R.inputValue("#joinName")) === "Alice" && await R.locator("#hostPhotoPreview").isVisible() && (await R.inputValue("#hostEmoji")) === "🦊");
    t("le lien « Oublier mon profil » est visible", await R.locator("#v65Forget").isVisible());
    await R.locator("#v65Forget").click(); await R.waitForTimeout(200); await R.locator("#confirmModal .btn-primary, #confirmModal button:last-of-type").last().click(); await R.waitForTimeout(300);
    const after = await N.ev(R, `localStorage.getItem('quizV65Profile')`);
    t("« Oublier mon profil » : mémoire vidée, champs et aperçu remis à zéro", (after === null || after === "{}") && (await R.inputValue("#hostName")) === "" && !(await R.locator("#hostPhotoPreview").isVisible()) && !(await R.locator("#v65Forget").isVisible()));
    await R.close();

    /* ---------- salle : l'invité (avec sa propre photo) ---------- */
    await N.ev(G, `localStorage.removeItem('quizV65Profile')`);
    await G.reload(); await G.waitForTimeout(700);
    await G.setInputFiles("#joinPhotoInput", file("g.jpg", "image/jpeg", jpgSmall)); await G.waitForTimeout(700); await validate(G);
    const gPhoto = await N.ev(G, `V18Photo.get()`);
    await G.fill("#joinName", "Bobby"); await G.fill("#roomInput", code); await G.evaluate(() => joinRoom()); await G.waitForTimeout(1500);
    const ph = (P, who) => N.ev(P, `(Object.values(players).find(p=>p.name===${JSON.stringify(who)})||{}).photo||''`);
    const dbg = [(await ph(H, "Bobby")).length, gPhoto.length, (await ph(G, "Alice")).length, mine.length, await N.ev(G, `Object.values(players).map(p=>p.name).join()`)];
    t("l'hôte voit la photo de l'invité, l'invité voit celle de l'hôte", (await ph(H, "Bobby")) === gPhoto && (await ph(G, "Alice")) === mine);
    if ((await ph(H, "Bobby")) !== gPhoto || (await ph(G, "Alice")) !== mine) console.log("debug photos", dbg);
    t("la carte « Mon profil » existe dans la salle (hôte) et l'écran d'attente (invité)", await H.locator("#v65MeLobby").isVisible() && await G.locator("#v65MeWait").isVisible());
    await H.locator("#v65QrBtn").click(); await H.waitForTimeout(300);
    t("QR code d'invitation : bouton dans la salle, fenêtre avec un vrai QR (SVG) et le code", await H.locator("#v65QrModal.show svg path").count() === 1 && (await H.textContent("#v65QrCode")).includes(code) && /^M\d+ \d+h1v1/.test(await H.getAttribute("#v65QrModal path", "d")));
    await H.screenshot({ path: "/tmp/shots/profil-qr-mobile.png" });
    await H.locator("#v65QrClose").click(); await H.waitForTimeout(200);
    t("le QR se ferme", await H.locator("#v65QrModal.show").count() === 0);
    await G.screenshot({ path: "/tmp/shots/profil-wait-mobile.png" });
    /* changement depuis la salle */
    await G.setInputFiles("#v65MeFileWait", file("n.png", "image/png", split)); await G.waitForTimeout(700); t("invité : « Changer » ouvre le recadrage", await cropOpen(G)); await validate(G); await G.waitForTimeout(700);
    const newG = await N.ev(G, `V18Photo.get()`);
    t("invité : la nouvelle photo arrive chez l'hôte (liste des joueurs)", newG !== gPhoto && (await ph(H, "Bobby")) === newG && await H.locator("#playersList img").count() === 2);
    await G.locator("#v65MeWait [data-remove]").click(); await G.waitForTimeout(700);
    t("invité : « Retirer » enlève la photo partout (retour à l'émoji)", (await ph(H, "Bobby")) === "" && (await ph(G, "Bobby")) === "");
    await H.setInputFiles("#v65MeFileLobby", file("h.jpg", "image/jpeg", jpgSmall)); await H.waitForTimeout(700); await validate(H); await H.waitForTimeout(700);
    t("hôte : changer sa photo depuis la salle met à jour l'invité", (await ph(G, "Alice")) !== mine && (await ph(G, "Alice")) === (await ph(H, "Alice")) && (await ph(G, "Alice")).length > 100);

    /* ---------- sécurité côté hôte ---------- */
    const hostId = await N.ev(H, `myId`), hostBefore = await ph(H, "Alice");
    const own = await N.ev(G, `V18Photo.get()`) || gPhoto;
    await G.evaluate(([hid, ph]) => { const c = Object.values(connections)[0]; c.send({ type: "v18PhotoUpdate", playerId: hid, photo: ph }); }, [hostId, gPhoto]);
    await G.waitForTimeout(400);
    t("usurpation : un invité ne peut pas changer la photo de l'hôte (elle s'applique à lui seul)", (await ph(H, "Alice")) === hostBefore && (await ph(H, "Bobby")) === gPhoto);
    await G.evaluate(() => { const c = Object.values(connections)[0]; c.send({ type: "v18PhotoUpdate", playerId: myId, photo: "" }); }); await G.waitForTimeout(300);
    const gId = await N.ev(G, `myId`);
    for (const bad of ["data:image/svg+xml;base64,PHN2Zy8+" + "A".repeat(100), "javascript:alert(1)", "data:image/jpeg;base64,/9j/" + "A".repeat(30000), "data:image/png;base64,iVBOR<script>", "data:image/jpeg;base64,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", 12345]) {
      await G.evaluate(([id, p]) => { const c = Object.values(connections)[0]; c.send({ type: "v18PhotoUpdate", playerId: id, photo: p }); }, [gId, bad]); await G.waitForTimeout(150);
    }
    t("photos truquées (SVG, javascript:, trop longue, balise, pas une image, nombre) : ignorées par l'hôte", (await ph(H, "Bobby")) === "");
    await G.evaluate(pid => { const c = Object.values(connections)[0]; c.send({ type: "v18PhotoUpdate", playerId: pid, photo: "x".repeat(10) }); }, gId);
    /* un invité qui rejoint avec une photo de 3 Mo : il entre, mais sans photo */
    await X.reload(); await X.waitForTimeout(600);
    await X.evaluate(() => { const orig = createPlayer; createPlayer = function (a, b, c) { const p = orig(a, b, c); p.photo = "data:image/jpeg;base64," + "A".repeat(3 * 1024 * 1024); return p; }; });
    await X.fill("#joinName", "Carla"); await X.fill("#roomInput", code); await X.evaluate(() => joinRoom()); await X.waitForTimeout(1500);
    t("invité à fiche truquée (photo de 3 Mo) : entre quand même, sans photo", (await N.ev(H, `Object.values(players).some(p=>p.name==='Carla')`)) && (await ph(H, "Carla")) === "");
    t("l'hôte n'a reçu aucun message de plus de 100 000 caractères", (await N.ev(H, `window.__log.filter(m=>JSON.stringify(m.d).length>100000&&m.d.type!=='join').length`)) === 0);

    /* ---------- code de salle introuvable ---------- */
    const Z = await N.newPage("Z"); await Z.waitForTimeout(400);
    await Z.fill("#joinName", "Zoe"); await Z.fill("#roomInput", "999999"); await Z.evaluate(() => joinRoom()); await Z.waitForTimeout(1200);
    t("code de salle inexistant : message clair avec le code saisi", /Aucune partie trouvée avec le code 999999/.test(await Z.textContent("#homeMessage")));

    /* ---------- écran maintenu allumé ---------- */
    const W = await N.ctx.newPage();
    await W.addInitScript(() => { window.__wl = { req: 0, rel: 0 }; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { window.__wl.req++; const l = { released: false, _h: [], addEventListener(e, f) { this._h.push(f); }, release() { window.__wl.rel++; this.released = true; this._h.forEach(f => f()); return Promise.resolve(); } }; return l; } } }); });
    await W.route(/^https?:\/\/(?!file)/, r => r.abort());
    await W.addInitScript(`window.Peer=function(id){this.id=id;this.on=function(){return this};this.connect=function(){return {on:function(){return this}}}};`);
    await W.goto("file://" + require("path").resolve(__dirname, "../../index.html")); await W.waitForTimeout(700);
    await W.evaluate(() => { showScreen("lobbyScreen"); }); await W.waitForTimeout(800);
    const w1 = await W.evaluate(() => window.__wl.req);
    await W.evaluate(() => { showScreen("homeScreen"); }); await W.waitForTimeout(800);
    const w2 = await W.evaluate(() => window.__wl.rel);
    t("salle d'attente : l'écran est maintenu allumé ; retour à l'accueil : libéré", w1 === 1 && w2 === 1);
    await W.close();

    /* ---------- podium d'un seul joueur et classement final ---------- */
    await H.evaluate(([ph]) => { showScreen("resultsScreen"); buildPodium([{ name: "Seul", avatar: "🦊", photo: ph, score: 1 }]); buildScoreboard([{ name: "Seul", avatar: "🦊", photo: ph, score: 1 }, { name: "Autre", avatar: "🐼", score: 0 }]); }, [mine]);
    await H.waitForTimeout(300);
    t("podium d'un seul joueur : sa photo s'affiche", await H.locator("#podium .podium-avatar img").count() === 1);
    t("classement final : photo sur la bonne ligne seulement", await H.locator("#finalScores .score-row").nth(0).locator(".v65-score-img").count() === 1 && await H.locator("#finalScores .score-row").nth(1).locator(".v65-score-img").count() === 0);

    const errs = N.errs.filter(e => !/dialog/.test(e) && !/^Z console: .*peer-unavailable/.test(e));
    t("aucune erreur JavaScript pendant tout l'essai", errs.length === 0);
    if (errs.length) console.log(errs.slice(0, 6));
  } finally { await N.browser.close(); }
  console.log("Profil V65 (e2e) : " + ok + " OK, " + bad + " échec(s)");
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
