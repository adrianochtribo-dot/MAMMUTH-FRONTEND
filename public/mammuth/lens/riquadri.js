/* Sul server e nei collaudi senza pagina i testi sono in italiano. */
if (typeof module !== 'undefined' && typeof Lingua === 'undefined') { const L = require('../lingua.js'); L.testi('it', require('../../../lingue/it.json')); globalThis.Lingua = L; globalThis._t = L.t; globalThis._tl = L.tl; }
/* Trova i manifesti dentro una foto e li raddrizza. Solo calcolo sui pixel, nessuna rete: le stesse funzioni girano nelle prove.
   Un riquadro è una proposta di quattro angoli in frazioni della foto: decide la persona. */
const Riquadri = (() => {
  const area = q => Math.abs(q.reduce((s, [x, y], i) => { const [a, b] = q[(i + 1) % q.length]; return s + x * b - a * y; }, 0)) / 2;
  const lato = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const centro = q => [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length];
  const dentro = ([x, y], q) => { let s = 0; for (let i = 0; i < q.length; i++) { const [a, b] = q[i], [c, d] = q[(i + 1) % q.length], v = (c - a) * (y - b) - (d - b) * (x - a); if (v && s && Math.sign(v) !== s) return false; if (v) s = Math.sign(v); } return true; };
  // Angoli in ordine: alto a sinistra, alto a destra, basso a destra, basso a sinistra.
  function ordina(q) { const [cx, cy] = centro(q), s = [...q].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)); let k = 0; s.forEach((p, i) => { if (p[0] + p[1] < s[k][0] + s[k][1]) k = i; }); return [...s.slice(k), ...s.slice(0, k)]; }
  function involucro(p) {
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const giro = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), meta = l => { const h = []; for (const x of l) { while (h.length > 1 && giro(h.at(-2), h.at(-1), x) <= 0) h.pop(); h.push(x); } h.pop(); return h; };
    return [...meta(p), ...meta([...p].reverse())];
  }
  // Il quadrilatero più grande che sta nell'involucro. Prima si tolgono i vertici che contano meno.
  function quattro(h) {
    h = [...h]; while (h.length > 14) { let m = Infinity, k = 0; for (let i = 0; i < h.length; i++) { const a = h[(i + h.length - 1) % h.length], b = h[i], c = h[(i + 1) % h.length], v = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); if (v < m) { m = v; k = i; } } h.splice(k, 1); }
    let top = 0, best = null; const n = h.length; for (let a = 0; a < n - 3; a++) for (let b = a + 1; b < n - 2; b++) for (let c = b + 1; c < n - 1; c++) for (let d = c + 1; d < n; d++) { const q = [h[a], h[b], h[c], h[d]], v = area(q); if (v > top) { top = v; best = q; } } return best;
  }
  // Un foglio visto di lato resta quasi un rettangolo: angoli non troppo chiusi, lati opposti simili.
  function dritto(q) { const l = [0, 1, 2, 3].map(k => lato(q[k], q[(k + 1) % 4])); if (Math.min(l[0], l[2]) < Math.max(l[0], l[2]) * .6 || Math.min(l[1], l[3]) < Math.max(l[1], l[3]) * .6) return false; return q.every((b, k) => { const a = q[(k + 3) % 4], c = q[(k + 1) % 4], cs = ((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) / (lato(a, b) * lato(c, b)); return Math.abs(cs) < .42; }); }
  // Lati che coincidono con il taglio della foto. Più di uno: è un pezzo di sfondo, non un foglio.
  const margini = (q, w, h) => [0, 1, 2, 3].filter(k => { const a = q[k], b = q[(k + 1) % 4], m = Math.max(w, h) * .012; return a[0] < m && b[0] < m || a[1] < m && b[1] < m || a[0] > w - m && b[0] > w - m || a[1] > h - m && b[1] > h - m; }).length;
  function sfuma(L, w, h) { const t = new Float32Array(L.length), o = new Uint8Array(L.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; t[i] = (L[i - (x > 0)] + 2 * L[i] + L[i + (x < w - 1)]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; o[i] = (t[i - (y > 0 ? w : 0)] + 2 * t[i] + t[i + (y < h - 1 ? w : 0)]) / 4; } return o; }

  /* Pixel RGBA → elenco di quadrilateri in pixel. Si prova a separare la foto a molte soglie di luce e colore; restano le forme a quattro lati con i bordi netti. */
  function cerca(d, w, h, { soglie = 9, minimo = .012, colori = true } = {}) {
    const N = w * h, G = new Uint8Array(N), R = new Uint8Array(N), B = new Uint8Array(N); for (let i = 0, j = 0; i < N; i++, j += 4) { G[i] = d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11; R[i] = Math.max(0, Math.min(255, 128 + (d[j] - d[j + 1]) * .8)); B[i] = Math.max(0, Math.min(255, 128 + (d[j + 2] - (d[j] + d[j + 1]) / 2) * .8)); }
    const canali = (colori ? [G, R, B] : [G]).map(c => sfuma(c, w, h)), E = new Uint8Array(N), at = (c, i) => Math.max(Math.abs(c[i + 1] - c[i - 1]), Math.abs(c[i + w] - c[i - w]));
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; for (const c of canali) { const v = at(c, i); if (v > E[i]) E[i] = v; } }
    const visto = new Uint32Array(N), pila = new Int32Array(N), sx = new Int32Array(h), dx = new Int32Array(h), tutti = []; let giro = 0;
    // Quanto del contorno cade su un bordo vero della foto.
    const bordo = q => { let ok = 0, n = 0, peggio = 1; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], s = Math.max(2, Math.ceil(lato(a, b) / 2)); let l = 0, m = 0; const nx = -(b[1] - a[1]) / lato(a, b), ny = (b[0] - a[0]) / lato(a, b); for (let i = 1; i < s; i++) { const px = a[0] + (b[0] - a[0]) * i / s, py = a[1] + (b[1] - a[1]) * i / s; let v = 0; if (px < 3 || py < 3 || px > w - 4 || py > h - 4) v = 99; else for (let t = -2; t <= 2; t++) v = Math.max(v, E[Math.round(py + ny * t) * w + Math.round(px + nx * t)]); m++; if (v > 14) l++; } ok += l; n += m; peggio = Math.min(peggio, l / Math.max(1, m)); } return [ok / n, peggio]; };
    for (const c of canali) {
      const isto = new Uint32Array(256); for (let i = 0; i < N; i++) isto[c[i]]++; const tagli = new Set(); let lo = 0, hi = 255, s = 0; while ((s += isto[lo]) < N * .02) lo++; s = 0; while ((s += isto[hi]) < N * .02) hi--; if (hi - lo < 16) continue;
      for (let k = 1; k <= soglie; k++) tagli.add(Math.round(lo + (hi - lo) * k / (soglie + 1)));
      for (const T of tagli) {
        giro++; for (let i = 0; i < N; i++) {
          if (visto[i] === giro) continue; const chiaro = c[i] > T; let p = 0, n = 0, y0 = h, y1 = 0; pila[p++] = i; visto[i] = giro; const righe = [];
          while (p) { const j = pila[--p], x = j % w, y = (j - x) / w; n++; if (y < y0) y0 = y; if (y > y1) y1 = y; if (sx[y] === 0 && dx[y] === 0) { righe.push(y); sx[y] = x + 1; dx[y] = x + 1; } else { if (x + 1 < sx[y]) sx[y] = x + 1; if (x + 1 > dx[y]) dx[y] = x + 1; }
            if (x > 0 && visto[j - 1] !== giro && c[j - 1] > T === chiaro) { visto[j - 1] = giro; pila[p++] = j - 1; } if (x < w - 1 && visto[j + 1] !== giro && c[j + 1] > T === chiaro) { visto[j + 1] = giro; pila[p++] = j + 1; } if (y > 0 && visto[j - w] !== giro && c[j - w] > T === chiaro) { visto[j - w] = giro; pila[p++] = j - w; } if (y < h - 1 && visto[j + w] !== giro && c[j + w] > T === chiaro) { visto[j + w] = giro; pila[p++] = j + w; } }
          if (n > N * minimo * .4 && righe.length > h * .05) {
            const punti = []; let pieno = 0; for (const y of righe) { punti.push([sx[y] - 1, y], [dx[y], y], [sx[y] - 1, y + 1], [dx[y], y + 1]); pieno += dx[y] - sx[y] + 1; }
            const inv = involucro(punti), ai = area(inv); if (ai > N * minimo && ai < N * .97 && pieno > ai * .86 && n > ai * .3) { const q = inv.length > 3 && quattro(inv), aq = q ? area(q) : 0; if (aq > ai * .89) { const o = ordina(q), [b, peggio] = bordo(o), l = [0, 1, 2, 3].map(k => lato(o[k], o[(k + 1) % 4])), largo = (l[0] + l[2]) / 2, alto = (l[1] + l[3]) / 2, r = largo / alto; if (b > .8 && peggio > .55 && r > .33 && r < 2.6 && dritto(o) && margini(o, w, h) < (aq > N * .45 ? 3 : 2)) tutti.push({ q: o, a: aq, v: b * aq / ai * (pieno / ai) }); } }
          }
          for (const y of righe) sx[y] = dx[y] = 0;
        }
      }
    }
    return scegli(tutti, E, w, h);
  }
  // La stessa forma trovata a soglie diverse conta una volta. Poi si decide tra bacheca e manifesto quando uno sta nell'altro.
  function scegli(tutti, E, w, h) {
    const comune = (a, b) => { const x0 = Math.max(a.b[0], b.b[0]), y0 = Math.max(a.b[1], b.b[1]), x1 = Math.min(a.b[2], b.b[2]), y1 = Math.min(a.b[3], b.b[3]); if (x1 <= x0 || y1 <= y0) return 0; let n = 0; const S = 12; for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { const p = [x0 + (x1 - x0) * (i + .5) / S, y0 + (y1 - y0) * (j + .5) / S]; if (dentro(p, a.q) && dentro(p, b.q)) n++; } return n / S / S * (x1 - x0) * (y1 - y0); };
    for (const t of tutti) { const X = t.q.map(p => p[0]), Y = t.q.map(p => p[1]); t.b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; t.n = 1; }
    let l = []; for (const t of tutti.sort((a, b) => b.v - a.v)) { const g = l.find(x => { const c = comune(x, t); return c / (x.a + t.a - c) > .72; }); if (g) g.n++; else l.push(t); }
    l = l.filter(x => x.v > (x.a > w * h * .5 ? .9 : .82) && (x.n > 1 || x.v > .93)).sort((a, b) => b.a - a.a);
    // Quanto è fitto di segni ciò che resta di un riquadro tolti quelli che contiene: un manifesto ha testo, una bacheca ha fondo.
    const segni = (x, figli) => { let n = 0, e = 0; for (let y = Math.max(1, x.b[1] | 0); y < Math.min(h - 1, x.b[3]); y += 2) for (let i = Math.max(1, x.b[0] | 0); i < Math.min(w - 1, x.b[2]); i += 2) { const p = [i, y]; if (!dentro(p, x.q)) continue; if (figli.some(f => i > f.b[0] - 5 && i < f.b[2] + 5 && y > f.b[1] - 5 && y < f.b[3] + 5)) continue; n++; if (E[y * w + i] > 26) e++; } return n ? e / n : 0; };
    const via = new Set();
    for (const x of l) { if (via.has(x)) continue; const figli = l.filter(f => f !== x && !via.has(f) && f.a < x.a * .8 && comune(f, x) > f.a * .85); if (!figli.length) continue; const copre = figli.reduce((s, f) => s + f.a, 0) / x.a, resto = segni(x, figli);
      x.resto = resto; x.copre = copre; if (resto < .13 && (figli.length > 1 || copre > .25) || x.a > w * h * .6 && figli.length > 2 && x.v < .93) via.add(x); else figli.forEach(f => via.add(f)); }
    l = l.filter(x => !via.has(x)); const o = []; for (const x of l.sort((a, b) => b.v * Math.min(3, b.n) - a.v * Math.min(3, a.n))) if (!o.some(y => comune(x, y) > Math.min(x.a, y.a) * .35)) o.push({ ...x, segni: segni(x, []) });
    // Un riquadro liscio è una finestra, un cielo o un cartello vuoto.
    return o.filter(x => x.segni > .035).sort((a, b) => a.b[1] - b.b[1] > (a.b[3] - a.b[1]) * .5 ? 1 : b.b[1] - a.b[1] > (b.b[3] - b.b[1]) * .5 ? -1 : a.b[0] - b.b[0]);
  }
  // Quando vale la pena chiedere: più manifesti, oppure uno solo che occupa una parte della foto.
  const daChiedere = l => l.length > 1 && l.reduce((s, q) => s + area(q), 0) > .08 || l.length === 1 && area(l[0]) > .12 && area(l[0]) < .3;
  // Un manifesto solo e ben visibile non ha bisogno di domande: si raddrizza e si legge da sé.
  const daRaddrizzare = l => l.length === 1 && area(l[0]) >= .3 && area(l[0]) < .9;

  /* Qualità dell'inquadratura, su una copia piccola del fotogramma. */
  // Nitidezza: in una foto a fuoco un bordo cambia in uno o due punti, in una mossa si allarga. Non dipende dal contrasto. null se non ci sono bordi.
  function nitidezza(d, w, h) { let a = 0, b = 0, n = 0; const g = i => d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; for (let y = 4; y < h - 5; y += 2) for (let x = 4; x < w - 5; x++) { const i = y * w + x; for (const s of [1, w]) { const lungo = Math.abs(g(i + 4 * s) - g(i - 3 * s)); if (lungo < 45) continue; let corto = 0; for (let k = -3; k < 4; k++) corto = Math.max(corto, Math.abs(g(i + (k + 1) * s) - g(i + k * s))); a += corto; b += lungo; n++; } } return n > 60 ? a / b : null; }
  /* Luce di mezzo, luce alta, parte bruciata e bordi della parte bruciata: un riflesso sfuma, la carta bianca finisce di colpo o resta uguale. */
  function luce(d, w) {
    const I = new Uint32Array(256), n = d.length / 4, m = i => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); let forte = 0, sfuma = 0, netto = 0;
    for (let i = 0; i < n; i++) {
      const j = i * 4; I[d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11 | 0]++; if (m(i) <= 250) continue; forte++; const x = i % w;
      for (const v of [1, -1]) { if (x + v * 14 < 0 || x + v * 14 >= w || m(i + v) > 250) continue; const vicino = 251 - m(i + v * 3), lontano = 251 - m(i + v * 14); if (vicino > 45) netto++; else if (lontano > 14 && lontano > vicino * 1.6) sfuma++; }
    }
    const pc = p => { let s = 0, i = 0; while (i < 255 && (s += I[i]) < n * p) i++; return i; }; return { meta: pc(.5), alta: pc(.95), forte: forte / n, sfuma: sfuma / (sfuma + netto + 1) };
  }
  const MOSSA = .34;
  // Un consiglio per volta, il più utile. Non blocca mai lo scatto.
  function consiglio({ luce: l, nitida, quadri }) {
    if (l.alta < 80) return ['buio', _t('riquadri.serve-piu-luce')];
    if (l.forte > .015 && l.forte < .3 && l.sfuma > .7 && l.meta < 165) return ['riflesso', _t('riquadri.c-e-un-riflesso-spostati')];
    if (nitida !== null && nitida < MOSSA) return ['mossa', _t('riquadri.tieni-fermo-il-telefono')];
    const grandi = quadri.filter(q => area(q) > .02); if (grandi.length > 1) return ['bacheca', `${_t('riquadri.vedo-manifesti-se-il-testo', { a: grandi.length })}`];
    const q = grandi[0]; if (!q) return ['cerca', _t('riquadri.inquadra-tutta-la-locandina')];
    if (q.some(([x, y]) => x < .012 || y < .012 || x > .988 || y > .988)) return ['tagliata', _t('riquadri.inquadra-tutta-la-locandina')];
    if (area(q) < .22) return ['lontana', _t('riquadri.avvicinati')];
    const l4 = [0, 1, 2, 3].map(k => lato(q[k], q[(k + 1) % 4])), storta = Math.max(l4[0], l4[2]) / Math.min(l4[0], l4[2]) > 1.28 || Math.max(l4[1], l4[3]) / Math.min(l4[1], l4[3]) > 1.28; if (storta) return ['storta', _t('riquadri.mettiti-di-fronte-alla-locandina')];
    return ['bene', _t('riquadri.va-bene-scatta')];
  }

  /* Parti che usano la pagina: disegno su tela */
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function pixel(src, W, H, lungo) { const k = Math.min(1, lungo / Math.max(W, H)), c = tela(W * k, H * k), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height); return { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; }
  async function apri(file) { const url = URL.createObjectURL(file); try { const i = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(Error('immagine')); i.src = url; }), k = Math.min(1, 4000 / Math.max(i.naturalWidth, i.naturalHeight)), c = tela(i.naturalWidth * k, i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(url); } }
  function analizza(src, W = src.width, H = src.height, lungo = 640, o) { const { d, w, h } = pixel(src, W, H, lungo); return cerca(d, w, h, o).map(x => x.q.map(([a, b]) => [Math.max(0, Math.min(1, a / w)), Math.max(0, Math.min(1, b / h))])); }
  // Matrice che porta il rettangolo dritto sul quadrilatero della foto.
  function matrice([a, b, c, d], W, H) { const dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1], D = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D; return [(b[0] - a[0] + g * b[0]) / W, (d[0] - a[0] + h * d[0]) / H, a[0], (b[1] - a[1] + g * b[1]) / W, (d[1] - a[1] + h * d[1]) / H, a[1], g / W, h / H]; }
  function raddrizza(c, quadro) {
    const q = ordina(quadro).map(([x, y]) => [x * c.width, y * c.height]), l = [0, 1, 2, 3].map(k => lato(q[k], q[(k + 1) % 4])); let W = Math.max(l[0], l[2]), H = Math.max(l[1], l[3]); const k = Math.min(2, 1900 / Math.max(W, H)), z = k > 1 && Math.max(W, H) > 900 ? 1 : k; W = Math.max(8, Math.round(W * z)); H = Math.max(8, Math.round(H * z));
    const x0 = Math.max(0, Math.floor(Math.min(...q.map(p => p[0]))) - 1), y0 = Math.max(0, Math.floor(Math.min(...q.map(p => p[1]))) - 1), x1 = Math.min(c.width, Math.ceil(Math.max(...q.map(p => p[0]))) + 2), y1 = Math.min(c.height, Math.ceil(Math.max(...q.map(p => p[1]))) + 2), sw = x1 - x0, sh = y1 - y0, S = c.getContext('2d').getImageData(x0, y0, sw, sh).data, o = tela(W, H), t = o.getContext('2d'), I = t.createImageData(W, H), O = I.data, m = matrice(q.map(p => [p[0] - x0, p[1] - y0]), W, H);
    for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j += 4) { const X = x + .5, Y = y + .5, w = m[6] * X + m[7] * Y + 1, u = Math.max(0, Math.min(sw - 1.001, (m[0] * X + m[1] * Y + m[2]) / w - .5)), v = Math.max(0, Math.min(sh - 1.001, (m[3] * X + m[4] * Y + m[5]) / w - .5)), i = u | 0, n = v | 0, a = u - i, b = v - n, p = (n * sw + i) * 4, r = sw > 1 ? 4 : 0, s = sh > 1 ? sw * 4 : 0; for (let e = 0; e < 3; e++) O[j + e] = (S[p + e] * (1 - a) + S[p + r + e] * a) * (1 - b) + (S[p + s + e] * (1 - a) + S[p + s + r + e] * a) * b; O[j + 3] = 255; }
    t.putImageData(I, 0, 0); return o;
  }
  const inFile = (c, nome) => new Promise((ok, ko) => c.toBlob(b => b ? ok(new File([b], nome, { type: 'image/jpeg' })) : ko(Error('immagine')), 'image/jpeg', .92));
  return { cerca, ordina, area, lato, centro, dentro, daChiedere, daRaddrizzare, nitidezza, luce, consiglio, MOSSA, matrice, pixel, apri, analizza, raddrizza, inFile };
})();
if (typeof module !== 'undefined') module.exports = Riquadri;
