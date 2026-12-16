/* =============================================================================
   V65 — QR code d'invitation (à scanner avec l'appareil photo du téléphone pour rejoindre la salle)
   Générateur QR maison (mode « octets », correction d'erreur M, versions 1 à 6 = jusqu'à 106 octets) : aucun serveur, aucune bibliothèque.
   QQr.encode(texte) → matrice de 0/1 (ou null si le texte est trop long) ; QQr.toSVG(texte) → code SVG ; testable avec Node (tests/qr.test.js).
   ============================================================================= */
var QQr = (function () {
  "use strict";
  /* niveau M : [mots de code au total, mots de correction par bloc, nombre de blocs] pour les versions 1 à 6 */
  var TABLE = [null, [26, 10, 1], [44, 16, 1], [70, 26, 1], [100, 18, 2], [134, 24, 2], [172, 16, 4]];
  var EXP = [], LOG = [];
  (function () { var x = 1, i; for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function generator(n) { var g = [1], i, j; for (i = 0; i < n; i++) { var ng = []; for (j = 0; j <= g.length; j++) ng[j] = 0; for (j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[i]); } g = ng; } return g; }
  function ecc(data, n) {
    var g = generator(n), res = [], i;
    for (i = 0; i < n; i++) res[i] = 0;
    data.forEach(function (d) { var f = d ^ res[0]; res.shift(); res.push(0); for (i = 0; i < n; i++) res[i] ^= mul(g[i + 1], f); });
    return res;
  }
  function utf8(text) {
    var out = [], s = unescape(encodeURIComponent(String(text))), i;
    for (i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }
  function dataCapacity(v) { var t = TABLE[v]; return t[0] - t[1] * t[2]; }
  function pickVersion(len) { for (var v = 1; v <= 6; v++) if (len <= dataCapacity(v) - 2) return v; return 0; }
  /* octets du message → mots de code de données (en-tête, terminateur, remplissage) */
  function dataCodewords(bytes, v) {
    var bits = [];
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, 8); bytes.forEach(function (b) { put(b, 8); });
    var cap = dataCapacity(v) * 8;
    put(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    var out = [], i;
    for (i = 0; i < bits.length; i += 8) { var b = 0; for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; out.push(b); }
    for (i = 0; out.length < dataCapacity(v); i++) out.push(i % 2 ? 0x11 : 0xEC);
    return out;
  }
  /* découpage en blocs, correction d'erreur, entrelacement */
  function allCodewords(data, v) {
    var t = TABLE[v], nb = t[2], per = data.length / nb, blocks = [], ecs = [], i, j;
    for (i = 0; i < nb; i++) { var d = data.slice(i * per, (i + 1) * per); blocks.push(d); ecs.push(ecc(d, t[1])); }
    var out = [];
    for (j = 0; j < per; j++) for (i = 0; i < nb; i++) out.push(blocks[i][j]);
    for (j = 0; j < t[1]; j++) for (i = 0; i < nb; i++) out.push(ecs[i][j]);
    return out;
  }
  function bit(x, i) { return (x >>> i) & 1; }
  function build(v) {
    var size = 17 + 4 * v, m = [], f = [], y, x;
    for (y = 0; y < size; y++) { m.push([]); f.push([]); for (x = 0; x < size; x++) { m[y].push(0); f[y].push(false); } }
    function setF(xx, yy, dark) { if (xx >= 0 && xx < size && yy >= 0 && yy < size) { m[yy][xx] = dark ? 1 : 0; f[yy][xx] = true; } }
    for (var i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)); setF(c[0] + dx, c[1] + dy, d !== 2 && d !== 4); }
    });
    if (v >= 2) { var c = size - 7; for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) setF(c + ax, c + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1); }
    var q = { size: size, m: m, f: f, setF: setF };
    drawFormat(q, 0); /* réserve les zones « format » avant d'y placer les données */
    return q;
  }
  function formatBits(mask) {
    var data = (0 << 3) | mask, rem = data, i; /* niveau M = 00 */
    for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }
  function drawFormat(q, mask) {
    var bits = formatBits(mask), size = q.size, i;
    for (i = 0; i <= 5; i++) q.setF(8, i, bit(bits, i));
    q.setF(8, 7, bit(bits, 6)); q.setF(8, 8, bit(bits, 7)); q.setF(7, 8, bit(bits, 8));
    for (i = 9; i < 15; i++) q.setF(14 - i, 8, bit(bits, i));
    for (i = 0; i < 8; i++) q.setF(size - 1 - i, 8, bit(bits, i));
    for (i = 8; i < 15; i++) q.setF(8, size - 15 + i, bit(bits, i));
    q.setF(8, size - 8, 1);
  }
  function placeData(q, cw) {
    var size = q.size, i = 0, right, vert, j;
    for (right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
        var x = right - j, upward = ((right + 1) & 2) === 0, y = upward ? size - 1 - vert : vert;
        if (!q.f[y][x] && i < cw.length * 8) { q.m[y][x] = bit(cw[i >>> 3], 7 - (i & 7)); i++; }
      }
    }
  }
  function maskFn(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return x * y % 2 + x * y % 3 === 0;
      case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
      default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
    }
  }
  function applyMask(q, mask) { for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) if (!q.f[y][x] && maskFn(mask, x, y)) q.m[y][x] ^= 1; }
  /* pénalité (règles 1 à 4 de la norme) pour choisir le masque le plus lisible */
  function penalty(m) {
    var size = m.length, p = 0, x, y, k;
    function runs(get) {
      for (var a = 0; a < size; a++) {
        var run = 1, hist = [];
        for (var b = 1; b <= size; b++) {
          if (b < size && get(a, b) === get(a, b - 1)) run++;
          else { if (run >= 5) p += 3 + (run - 5); hist.push(run); run = 1; }
        }
        var s = ""; for (var c = 0; c < size; c++) s += get(a, c);
        var pats = ["10111010000", "00001011101"];
        for (var q = 0; q < pats.length; q++) { var at = -1; while ((at = s.indexOf(pats[q], at + 1)) >= 0) p += 40; }
      }
    }
    runs(function (a, b) { return m[a][b]; });
    runs(function (a, b) { return m[b][a]; });
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) { var c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
    var dark = 0; for (y = 0; y < size; y++) for (x = 0; x < size; x++) dark += m[y][x];
    k = Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1;
    return p + Math.max(0, k) * 10;
  }
  function encode(text, forceMask) {
    var bytes = utf8(text), v = pickVersion(bytes.length);
    if (!v) return null;
    var cw = allCodewords(dataCodewords(bytes, v), v), best = null, bestP = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      if (forceMask !== undefined && mask !== forceMask) continue;
      var q = build(v); placeData(q, cw); applyMask(q, mask); drawFormat(q, mask);
      var pen = penalty(q.m);
      if (pen < bestP) { bestP = pen; best = q; }
    }
    return best.m.map(function (r) { return r.slice(); });
  }
  function toSVG(text, opts) {
    var m = encode(text); if (!m) return "";
    opts = opts || {};
    var n = m.length, quiet = 4, d = "", y, x;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (m[y][x]) d += "M" + (x + quiet) + " " + (y + quiet) + "h1v1h-1z";
    var s = n + quiet * 2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + " " + s + '" shape-rendering="crispEdges" role="img" aria-label="' + (opts.label || "QR code") + '"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  var api = { encode: encode, toSVG: toSVG, maxBytes: dataCapacity(6) - 2, _ecc: ecc, _formatBits: formatBits, _build: build, _maskFn: maskFn, _table: TABLE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window === "undefined" || typeof document === "undefined") return api;
  window.QQr = api;

  /* ------------------------------------------------------------------ bouton + fenêtre dans la salle d'attente ----- */
  function $(id) { return document.getElementById(id); }
  function inviteUrl() {
    var code = typeof roomCode !== "undefined" ? roomCode : "";
    return window.QInvite ? window.QInvite.buildUrl(location.href, code) : "";
  }
  function openQr() {
    var url = inviteUrl(); if (!url) return;
    var svg = toSVG(url, { label: "QR code pour rejoindre la salle" });
    var modal = $("v65QrModal");
    if (!modal) {
      modal = document.createElement("div"); modal.className = "modal"; modal.id = "v65QrModal";
      modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "QR code pour rejoindre la salle");
      modal.innerHTML = '<div class="modal-box v65-qr-box"><h2>📱 Scanne pour rejoindre</h2><p class="subtitle">Ouvre l’appareil photo du téléphone et vise ce code : la salle s’ouvre, il ne reste qu’à entrer ton prénom.</p><div class="v65-qr-img" id="v65QrImg"></div><div class="v65-qr-code" id="v65QrCode"></div><button class="btn btn-secondary" type="button" id="v65QrClose">Fermer</button></div>';
      document.body.appendChild(modal);
      $("v65QrClose").addEventListener("click", function () { modal.classList.remove("show"); });
      modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("show"); });
      modal.addEventListener("keydown", function (e) { if (e.key === "Escape") modal.classList.remove("show"); });
    }
    $("v65QrImg").innerHTML = svg;
    $("v65QrCode").textContent = "Code : " + roomCode;
    modal.classList.add("show");
    setTimeout(function () { try { $("v65QrClose").focus(); } catch (e) {} }, 30);
  }
  function mountQrButton() {
    if ($("v65QrBtn")) return;
    var anchor = $("inviteBtn") || document.querySelector("#lobbyScreen .room-header"); if (!anchor || !anchor.parentNode) return;
    var b = document.createElement("button"); b.type = "button"; b.id = "v65QrBtn"; b.className = "btn btn-secondary"; b.style.marginBottom = "14px";
    b.textContent = "📱 Afficher le QR code";
    b.addEventListener("click", openQr);
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
  }
  if (typeof showScreen === "function") {
    var baseShow = showScreen;
    showScreen = function (id) { var r = baseShow(id); if (id === "lobbyScreen") setTimeout(mountQrButton, 30); return r; };
  }
  return api;
})();
