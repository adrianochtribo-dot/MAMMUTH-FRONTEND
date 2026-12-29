/* Motori di lettura dietro la stessa interfaccia: extractPoster(image) restituisce sempre la stessa forma.
   Oggi c'è solo Tesseract, che gira dentro il dispositivo: la foto non viene inviata. */
const Motori = (() => {
  const OCR = '/mammuth/lens/ocr/';
  const VERSIONE = '1.0.1';
  const imgOf = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(Error('immagine')); i.src = src; });
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };

  // Inclinazione: a ogni angolo le righe di testo dritte danno il profilo più netto. Si misura su una copia piccola.
  function inclinazione(c) {
    const k = 420 / Math.max(c.width, c.height), w = Math.round(c.width * k), h = Math.round(c.height * k), s = tela(w, h), g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h), P = [];
    for (let i = 0; i < L.length; i++) L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const v = Math.abs(L[(y + 1) * w + x] - L[(y - 1) * w + x]); if (v > 22) P.push(x - w / 2, y - h / 2, v); }
    const voto = a => { const r = a * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), R = new Float32Array(2 * (w + h)); for (let i = 0; i < P.length; i += 3) R[Math.round(P[i + 1] * cs - P[i] * sn) + w + h] += P[i + 2]; let t = 0; for (const x of R) t += x * x; return t; };
    let best = 0, top = voto(0) * 1.04; for (let a = -14; a <= 14; a += 1) { const v = voto(a); if (v > top) { top = v; best = a; } }
    for (const a of [-.5, .5].map(x => best + x)) { const v = voto(a); if (v > top) { top = v; best = a; } }
    return best;
  }

  // Prepara la foto: riduce, raddrizza, distende i toni. La copia ridisegnata non contiene più posizione né altri dati dello scatto.
  async function prepara(file, giri = 0) {
    const url = typeof file === 'string' ? file : URL.createObjectURL(file);
    try {
      const i = await imgOf(url), k = Math.min(1, 1900 / Math.max(i.naturalWidth, i.naturalHeight)), W = i.naturalWidth * k, H = i.naturalHeight * k, volta = giri % 2;
      let c = tela(volta ? H : W, volta ? W : H), g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(giri * Math.PI / 2); g.drawImage(i, -W / 2, -H / 2, W, H);
      const a = inclinazione(c);
      if (Math.abs(a) >= 1) { const r = Math.abs(a) * Math.PI / 180, o = tela(c.width * Math.cos(r) + c.height * Math.sin(r), c.height * Math.cos(r) + c.width * Math.sin(r)), q = o.getContext('2d'); q.fillStyle = '#808080'; q.fillRect(0, 0, o.width, o.height); q.translate(o.width / 2, o.height / 2); q.rotate(-a * Math.PI / 180); q.drawImage(c, -c.width / 2, -c.height / 2); c = o; }
      const vista = c.toDataURL('image/jpeg', .86), l = tela(c.width, c.height), t = l.getContext('2d', { willReadFrequently: true }); t.drawImage(c, 0, 0);
      const px = t.getImageData(0, 0, l.width, l.height), d = px.data, isto = new Uint32Array(256); let n = 0;
      for (let j = 0; j < d.length; j += 4) { const v = d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11 | 0; d[j] = d[j + 1] = d[j + 2] = v; isto[v]++; n++; }
      let lo = 0, hi = 255, s = 0; while ((s += isto[lo]) < n * .01) lo++; s = 0; while ((s += isto[hi]) < n * .01) hi--;
      const scura = hi < 170, f = 255 / Math.max(30, hi - lo); for (let j = 0; j < d.length; j += 4) d[j] = d[j + 1] = d[j + 2] = Math.max(0, Math.min(255, (d[j] - lo) * f)); t.putImageData(px, 0, 0);
      const buf = await crypto.subtle?.digest('SHA-256', new TextEncoder().encode(vista)), sha256 = buf ? [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('') : null;
      return { vista, lettura: l, colore: c, width: c.width, height: c.height, sha256, inclinata: a, scura };
    } finally { if (typeof file !== 'string') URL.revokeObjectURL(url); }
  }

  let worker = null, avanzamento = () => {};
  const script = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(Error('motore')); document.head.append(s); });
  async function avvia() {
    if (worker) return worker;
    if (!window.Tesseract) await script(OCR + 'tesseract.min.js');
    const at = p => new URL(p, document.baseURI).href, r = await fetch(OCR + 'ita.json'); if (!r.ok) throw Error('motore');
    const data = Uint8Array.from(atob((await r.json()).gz), c => c.charCodeAt(0));
    return worker = await Tesseract.createWorker([{ code: 'ita', data }], 1, { workerPath: at(OCR + 'worker.min.js'), corePath: at(OCR).replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', logger: m => m.status === 'recognizing text' && avanzamento(m.progress) });
  }
  // Foto buie, storte o con ombre: ogni zona si confronta con la luce che ha intorno, non con quella di tutta la foto.
  function schiarisci(c) {
    const w = c.width, h = c.height, n = w * h, o = tela(w, h), g = o.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0);
    const px = g.getImageData(0, 0, w, h), d = px.data, R = Math.round(Math.max(w, h) / 10), W = w + 1; let L = new Float32Array(n), B = new Float32Array(n); for (let i = 0; i < n; i++) L[i] = d[i * 4];
    for (let k = 0; k < 2; k++) { // Due medie leggere tolgono la grana.
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; B[i] = (L[x ? i - 1 : i] + L[i] + L[x < w - 1 ? i + 1 : i]) / 3; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; L[i] = (B[y ? i - w : i] + B[i] + B[y < h - 1 ? i + w : i]) / 3; }
    }
    const S = new Float64Array(W * (h + 1)), Q = new Float64Array(W * (h + 1)); for (let y = 0; y < h; y++) { let s = 0, q = 0; for (let x = 0; x < w; x++) { const v = L[y * w + x], a = (y + 1) * W + x + 1; s += v; q += v * v; S[a] = S[a - W] + s; Q[a] = Q[a - W] + q; } }
    for (let y = 0; y < h; y++) { const a = Math.min(h, y + R + 1), z = Math.max(0, y - R), p = a * W, r = z * W; for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), A = (x1 - x0) * (a - z), m = (S[p + x1] - S[p + x0] - S[r + x1] + S[r + x0]) / A, q = (Q[p + x1] - Q[p + x0] - Q[r + x1] + Q[r + x0]) / A, j = (y * w + x) * 4; d[j] = d[j + 1] = d[j + 2] = Math.max(0, Math.min(255, 128 + (L[y * w + x] - m) / Math.max(Math.sqrt(Math.max(0, q - m * m)), 6) * 52)); } }
    g.putImageData(px, 0, 0); return o;
  }
  // Scritte bianche su fasce arancio, rosse o blu: in grigio quasi spariscono, nel colore più debole di ogni punto risaltano.
  function fasce(c) {
    const o = tela(c.width, c.height), g = o.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); const px = g.getImageData(0, 0, o.width, o.height), d = px.data;
    for (let j = 0; j < d.length; j += 4) d[j] = d[j + 1] = d[j + 2] = Math.min(d[j], d[j + 1], d[j + 2]); g.putImageData(px, 0, 0); return o;
  }
  // Una foto difficile può tenere occupato il lettore molto a lungo: oltre il limite si ferma e si riparte puliti.
  const entro = (ms, p) => { let k; return Promise.race([p, new Promise((_, ko) => { k = setTimeout(() => { worker?.terminate(); worker = null; ko(Error('tempo')); }, ms); })]).finally(() => clearTimeout(k)); };
  const righe = (data, W, H) => (data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).map(l => ({ text: l.text.trim(), confidence: l.confidence / 100, box: { page: 0, x: l.bbox.x0 / W, y: l.bbox.y0 / H, w: (l.bbox.x1 - l.bbox.x0) / W, h: (l.bbox.y1 - l.bbox.y0) / H } }));

  const tesseract = {
    provider: 'tesseract', modelVersion: 'tesseract.js, ita', role: 'primary',
    async extractPoster(image, { onProgress } = {}) {
      const t0 = performance.now(), startedAt = new Date().toISOString(); let giro = -1; avanzamento = p => onProgress?.(p, Math.max(0, giro));
      const W = image.width, H = image.height, leggi = async tela => {
        const w = await avvia(), passo = async m => { giro++; await w.setParameters({ tessedit_pageseg_mode: m }); return righe((await w.recognize(tela, {}, { text: true, blocks: true })).data, W, H); };
        // Le locandine non sono pagine: una seconda lettura «a testo sparso» recupera le righe isolate che la prima salta.
        const uno = await passo('3'), blocks = Lettura.pulisci(uno, await passo('11')).map((x, i) => ({ id: 'b' + (i + 1), type: 'text', ...x })), evento = Lettura.struttura(blocks);
        return { blocks, evento, trovati: trovati(evento) };
      };
      let r = await entro(40000, leggi(image.lettura));
      // Se manca titolo, data o comune si riprova con la foto preparata in altri due modi, e si tiene la lettura più completa.
      for (const prepara of [() => fasce(image.colore), () => schiarisci(image.lettura)]) if (r.trovati < 3 && image.colore && performance.now() - t0 < 25000) try { const s = await entro(20000, leggi(prepara())); if (s.trovati > r.trovati) r = s; } catch { /* resta la lettura migliore */ }
      const { blocks, evento } = r;
      return Motori.risultato(this, { text: blocks.map(b => b.text).join('\n'), blocks }, evento, startedAt, performance.now() - t0);
    }
  };
  // Quanti dei tre dati che riconoscono una festa sono stati letti: titolo, data, comune.
  // Un titolo senza una parola di festa può essere una riga qualsiasi: si riprova prima di fidarsi.
  const trovati = s => [Lettura.FESTA.test(Lettura.plain(s.events[0]?.title.raw)), s.events.some(e => e.startDate.raw || e.recurrences.length), s.events[0]?.city.raw].filter(Boolean).length;
  // La forma comune. Costo zero: il motore gira nel dispositivo.
  const risultato = (m, rawOcr, structuredEvent, startedAt, ms) => ({ rawOcr, structuredEvent, confidence: {}, boundingBoxes: {}, warnings: [], provider: m.provider, modelVersion: m.modelVersion,
    run: { provider: m.provider, model: m.modelVersion, modelVersion: m.modelVersion, role: m.role, reason: null, schemaVersion: VERSIONE, promptVersion: 'nessuno', startedAt, durationMs: Math.round(ms), cost: { amount: 0, currency: 'EUR', estimated: false }, region: 'dispositivo', error: null } });

  async function qr(src) { try { if (!('BarcodeDetector' in window)) return []; const i = await imgOf(src), l = await new BarcodeDetector({ formats: ['qr_code'] }).detect(i); return l.map(q => ({ payload: q.rawValue, box: { page: 0, x: q.boundingBox.x / i.width, y: q.boundingBox.y / i.height, w: q.boundingBox.width / i.width, h: q.boundingBox.height / i.height, blockId: null } })); } catch { return []; } }
  return { VERSIONE, prepara, tesseract, risultato, trovati, qr, avvia };
})();
