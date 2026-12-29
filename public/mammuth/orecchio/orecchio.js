/* Orecchio Mammuth: riconosce banda, canto, tamburi e campane sul telefono. L'audio non si registra e non parte.
   Rete YAMNet di Google (Apache 2.0, addestrata su AudioSet) riscritta qui in poche righe; pesi in orecchio.bin. Un secondo di suono alla volta, 16 kHz. */
const Orecchio = (() => {
  const N = 15600; let rete = null, via = null;
  function apri(buf) {
    const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n;
    const f = ([p, k]) => new Float32Array(buf, o + p, k), i = ([p, k]) => new Int8Array(buf, o + p, k), mel = f(H.mel);
    // Ogni banda usa poche frequenze vicine: si tengono solo quelle.
    const bande = Array.from({ length: 64 }, (_, b) => { let a = 257, z = 0; for (let k = 0; k < 257; k++) if (mel[b * 257 + k]) { a = Math.min(a, k); z = k + 1; } return [a, mel.subarray(b * 257 + a, b * 257 + z)]; });
    const strati = H.strati.map(s => { const w = i(s.w), sc = f(s.s), W = new Float32Array(w.length), per = w.length / s.n; for (let k = 0; k < w.length; k++) W[k] = w[k] * sc[s.t === 'd' ? k % s.n : (k / per) | 0]; return { ...s, W, B: f(s.b) }; });
    return { H, bande, strati, finestra: f(H.finestra) };
  }
  const carica = (u = '/mammuth/orecchio/orecchio.bin') => via ??= fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error('orecchio'))).then(b => { rete = apri(b); }, e => { via = null; throw e; });
  /* spettro: trasformata veloce a 512 punti */
  const cs = Array.from({ length: 256 }, (_, k) => [Math.cos(-2 * Math.PI * k / 512), Math.sin(-2 * Math.PI * k / 512)]), giro = Array.from({ length: 512 }, (_, k) => { let r = 0; for (let b = 0; b < 9; b++) r |= (k >> b & 1) << 8 - b; return r; });
  const re = new Float64Array(512), im = new Float64Array(512);
  function fft(x) { for (let k = 0; k < 512; k++) { re[giro[k]] = x[k]; im[giro[k]] = 0; } for (let s = 2; s <= 512; s *= 2) for (let a = 0, q = 512 / s; a < 512; a += s) for (let k = 0; k < s / 2; k++) { const [c, d] = cs[k * q], u = a + k, v = u + s / 2, r = re[v] * c - im[v] * d, j = re[v] * d + im[v] * c; re[v] = re[u] - r; im[v] = im[u] - j; re[u] += r; im[u] += j; } }
  function immagine(onda) {
    const { H, bande, finestra } = rete, out = new Float32Array(96 * 64), x = new Float64Array(512), [, lo, hi] = H.ingresso;
    for (let t = 0; t < 96; t++) { for (let k = 0; k < 400; k++) x[k] = (onda[t * 160 + k] || 0) * finestra[k]; fft(x);
      for (let b = 0; b < 64; b++) { const [a, w] = bande[b]; let s = 0; for (let k = 0; k < w.length; k++) s += w[k] * Math.hypot(re[a + k], im[a + k]); out[t * 64 + b] = Math.min(hi, Math.max(lo, Math.log(s + .001))); } }
    return out;
  }
  function strato(x, h, w, c, s) {
    const { p, n, W, B, r: [lo, hi] } = s, H2 = Math.ceil(h / p), W2 = Math.ceil(w / p), out = new Float32Array(H2 * W2 * n), k = s.k, su = Math.max(0, (H2 - 1) * p + k - h) >> 1, sx = Math.max(0, (W2 - 1) * p + k - w) >> 1;
    for (let i = 0; i < H2; i++) for (let j = 0; j < W2; j++) { const o = (i * W2 + j) * n;
      if (s.t === 'd') { for (let a = 0; a < k; a++) { const y = i * p + a - su; if (y < 0 || y >= h) continue; for (let b = 0; b < k; b++) { const z = j * p + b - sx; if (z < 0 || z >= w) continue; const q = (y * w + z) * c, v = (a * k + b) * c; for (let m = 0; m < c; m++) out[o + m] += x[q + m] * W[v + m]; } } }
      else for (let a = 0; a < k; a++) { const y = i * p + a - su; if (y < 0 || y >= h) continue; for (let b = 0; b < k; b++) { const z = j * p + b - sx; if (z < 0 || z >= w) continue; const q = (y * w + z) * c, e = (a * k + b) * c, T = k * k * c; for (let m = 0; m < n; m++) { let v = 0; const f = m * T + e; for (let l = 0; l < c; l++) v += x[q + l] * W[f + l]; out[o + m] += v; } } }
      for (let m = 0; m < n; m++) { const v = out[o + m] + B[m]; out[o + m] = v < lo ? lo : v > hi ? hi : v; } }
    return [out, H2, W2, n];
  }
  // Un secondo circa di suono, 15.600 campioni a 16 kHz: restituisce il punteggio da 0 a 1 di ogni voce.
  function ascolta(onda) {
    let q = [immagine(onda), 96, 64, 1]; const { strati, H } = rete;
    for (const s of strati) { if (s.t === 'f') break; q = strato(...q, s); }
    const [x, h, w, c] = q, m = new Float32Array(c); for (let k = 0; k < x.length; k++) m[k % c] += x[k] / (h * w);
    const f = strati.at(-1), out = {}; H.voci.forEach((v, i) => { let s = f.B[i]; for (let l = 0; l < c; l++) s += m[l] * f.W[i * c + l]; out[v] = 1 / (1 + Math.exp(-s)); }); return out;
  }
  return { N, apri: b => { rete = apri(b); }, carica, ascolta, get pronto() { return !!rete; } };
})();
if (typeof module !== 'undefined') module.exports = Orecchio;
