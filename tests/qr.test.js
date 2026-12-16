/* 📱 QR code d'invitation (js/invite/qr.js) — node tests/qr.test.js
   Relit chaque QR généré comme le ferait un lecteur : format (BCH), démasquage, mots de code, correction d'erreur de chaque bloc
   (recalculée), en-tête « octets » et texte UTF-8. Une vérification indépendante avec le décodeur d'OpenCV (versions 1 à 6, les 8 masques) a aussi été faite à la main. */
const Q = require("../js/invite/qr.js");
let ok = 0, bad = 0;
function t(label, cond) { if (cond) ok++; else { bad++; console.log("ÉCHEC :", label); } }

function read(matrix) {
  const size = matrix.length, v = (size - 17) / 4, q = Q._build(v);
  /* format : première copie */
  const g = (x, y) => matrix[y][x];
  let bits = 0; const pos = [];
  for (let i = 0; i <= 5; i++) pos.push([8, i]); pos.push([8, 7], [8, 8], [7, 8]); for (let i = 9; i < 15; i++) pos.push([14 - i, 8]);
  pos.forEach(([x, y], i) => { bits |= g(x, y) << i; });
  let mask = -1; for (let m = 0; m < 8; m++) if (Q._formatBits(m) === bits) mask = m;
  /* seconde copie identique */
  let bits2 = 0; for (let i = 0; i < 8; i++) bits2 |= g(size - 1 - i, 8) << i; for (let i = 8; i < 15; i++) bits2 |= g(8, size - 15 + i) << i;
  if (mask < 0) return { mask, v, same: bits === bits2 };
  /* mots de code (zigzag), masque retiré */
  const cw = []; let cur = 0, n = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (q.f[y][x]) continue;
      let b = matrix[y][x]; if (Q._maskFn(mask, x, y)) b ^= 1;
      cur = (cur << 1) | b; n++; if (n === 8) { cw.push(cur); cur = 0; n = 0; }
    }
  }
  const [total, ecPer, nb] = Q._table[v], dataLen = total - ecPer * nb, per = dataLen / nb;
  const blocks = [], ecs = [];
  for (let i = 0; i < nb; i++) { blocks.push([]); ecs.push([]); }
  let k = 0; for (let j = 0; j < per; j++) for (let i = 0; i < nb; i++) blocks[i].push(cw[k++]);
  for (let j = 0; j < ecPer; j++) for (let i = 0; i < nb; i++) ecs[i].push(cw[k++]);
  const eccOk = blocks.every((b, i) => JSON.stringify(Q._ecc(b, ecPer)) === JSON.stringify(ecs[i]));
  const data = [].concat(...blocks);
  const bitsArr = []; data.forEach(b => { for (let i = 7; i >= 0; i--) bitsArr.push((b >> i) & 1); });
  const rd = (a, c) => { let x = 0; for (let i = 0; i < c; i++) x = (x << 1) | bitsArr[a + i]; return x; };
  const mode = rd(0, 4), len = rd(4, 8), bytes = []; for (let i = 0; i < len; i++) bytes.push(rd(12 + 8 * i, 8));
  const text = Buffer.from(bytes).toString("utf8");
  return { mask, v, same: bits === bits2, eccOk, mode, len, text, total: cw.length };
}
const samples = ["A", "Hello, world!", "https://shawwnyy.github.io/qui-suis-je-officiel/?room=123456", "https://exemple.fr/jeu/?room=000000", "é à ü — 🎮 test", "x".repeat(14), "x".repeat(15), "y".repeat(26), "z".repeat(27), "w".repeat(42), "v".repeat(43), "u".repeat(62), "t".repeat(63), "s".repeat(84), "r".repeat(85), "q".repeat(106)];
for (let n = 1; n <= 106; n += 3) samples.push(Array.from({ length: n }, (_, i) => String.fromCharCode(33 + (i * 11 + n) % 90)).join(""));
let versions = new Set();
samples.forEach(s => {
  const m = Q.encode(s), bytes = Buffer.byteLength(s);
  if (!m) { t("encode ne renvoie pas null pour " + bytes + " octets", false); return; }
  const r = read(m); versions.add(r.v);
  t("format valide (masque lu) — " + bytes + " octets", r.mask >= 0 && r.same);
  t("correction d'erreur de chaque bloc exacte — " + bytes + " octets", r.eccOk === true);
  t("mode octets, longueur et texte relus à l'identique — " + bytes + " octets", r.mode === 4 && r.len === bytes && r.text === s);
});
t("les versions 1 à 6 sont toutes couvertes", [1, 2, 3, 4, 5, 6].every(v => versions.has(v)));
t("107 octets : trop long, renvoie null (le bouton n'est alors pas proposé)", Q.encode("a".repeat(107)) === null && Q.maxBytes === 106);
t("même texte = même QR", JSON.stringify(Q.encode("abc")) === JSON.stringify(Q.encode("abc")));
const m = Q.encode("Hello, world!"), n = m.length;
t("taille 17 + 4 × version (21 pour 13 octets)", n === 21);
const finder = (ox, oy) => { for (let d = 0; d < 7; d++) for (let e = 0; e < 7; e++) { const edge = d === 0 || d === 6 || e === 0 || e === 6, core = d >= 2 && d <= 4 && e >= 2 && e <= 4; if ((edge || core) !== (m[oy + d][ox + e] === 1)) return false; } return true; };
t("3 repères de coin présents", finder(0, 0) && finder(n - 7, 0) && finder(0, n - 7));
t("module sombre fixe présent", m[n - 8][8] === 1);
const svg = Q.toSVG("https://exemple.fr/?room=123456");
t("SVG : balise svg, viewBox avec zone blanche de 4 modules, chemin des modules sombres", /^<svg [^>]*viewBox="0 0 \d+ \d+"/.test(svg) && /<rect [^>]*fill="#fff"/.test(svg) && /<path d="M\d+ \d+h1v1h-1z/.test(svg));
t("SVG vide si le texte est trop long", Q.toSVG("a".repeat(200)) === "");
console.log("QR code : " + ok + " OK, " + bad + " échec(s)");
process.exitCode = bad ? 1 : 0;
