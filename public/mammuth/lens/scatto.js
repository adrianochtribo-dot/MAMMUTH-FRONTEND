/* Le due schermate prima della lettura: la fotocamera che guida e i riquadri da controllare.
   Tutto resta nel dispositivo: il video non viene registrato e nessun fotogramma parte. */
const Scatto = (() => {
  const attende = ms => new Promise(r => setTimeout(r, ms)), punti = q => q.map(([x, y]) => `${x * 1000},${y * 1000}`).join(' ');
  const cancella = (g, l, classe) => { g.innerHTML = l.map((q, i) => `<polygon class="${classe(i)}" points="${punti(q)}" data-i="${i}"/>`).join(''); };

  /* Fotocamera. Consegna un File per ogni scatto. */
  let viva = null; const cePossibile = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  function ferma() { if (!viva) return; const v = viva; viva = null; clearTimeout(v.t); v.flusso?.getTracks().forEach(t => t.stop()); }
  async function camera(el, { scatta, chiudi, galleria, molte, fatte = 0, massimo = 1, nega }) {
    ferma(); const io = viva = { t: 0 };
    el.innerHTML = `<div class="camera" role="group" aria-label="${_t('scatto.fotocamera')}"><video playsinline muted autoplay></video><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"></svg><p class="consiglio" role="status">${_t('scatto.apro-la-fotocamera')}</p><div class="comandi"><button class="tondo" data-k="galleria">${_t('scatto.galleria')}</button><button class="scatto" data-k="scatta" aria-label="${_t('scatto.scatta')}" disabled></button><button class="tondo" data-k="chiudi">${molte && fatte ? `${_t('scatto.fine', { a: fatte })}` : _t('belfort.chiudi')}</button></div><button class="btn usala" data-k="usala" hidden>${_t('scatto.usala-lo-stesso')}</button></div>`;
    const $ = s => el.querySelector(s), video = $('video'), svg = $('svg'), dice = $('.consiglio'), tasto = $('.scatto'), usala = $('.usala'); let mosso = null, occupata = false, ultimo = '', volte = 0, ferme = 0;
    const di = (t, tipo = '') => { if (dice.textContent !== t) dice.textContent = t; dice.dataset.tipo = tipo; };
    const consegna = async f => { usala.hidden = true; mosso = null; fatte++; if (!molte || fatte >= massimo) { ferma(); return scatta(f, true); } scatta(f, false); $('[data-k=chiudi]').textContent = `${_t('scatto.fine', { a: fatte })}`; di(fatte === 1 ? _t('scatto.una-foto-presa-inquadra-la') : `${_t('scatto.foto-prese-inquadra-la-prossima', { a: fatte })}`, 'bene'); ferme = Date.now() + 1500; };
    // Tre fotogrammi ravvicinati: resta il più nitido.
    const prendi = async () => { if (occupata || tasto.disabled) return; occupata = true; tasto.disabled = true; try { let top = null; for (let i = 0; i < 3; i++) { if (i) await attende(90); if (viva !== io) return; const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight; c.getContext('2d').drawImage(video, 0, 0); const n = nitida(c, c.width, c.height); if (!top || (n ?? 0) > (top.n ?? 0)) top = { c, n }; } const f = await Riquadri.inFile(top.c, 'Foto.jpg'); if (viva !== io) return; if (top.n !== null && top.n < Riquadri.MOSSA) { mosso = f; usala.hidden = false; di(_t('scatto.la-foto-e-mossa-riprova'), 'mossa'); ferme = Date.now() + 6000; } else await consegna(f); } finally { occupata = false; if (viva === io) tasto.disabled = false; } };
    el.onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k || viva !== io) return; if (k === 'scatta') prendi(); else if (k === 'usala') mosso && consegna(mosso); else { ferma(); k === 'chiudi' ? chiudi() : galleria(); } };
    try { const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } }); if (viva !== io) return f.getTracks().forEach(t => t.stop()); io.flusso = f; f.getVideoTracks()[0].onended = () => { if (viva === io) { ferma(); nega('persa'); } }; video.srcObject = f; await video.play(); }
    catch (e) { if (viva !== io) return; ferma(); return nega(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'negata' : 'assente'); }
    if (viva !== io) return; tasto.disabled = false; tasto.focus({ preventScroll: true });
    const guarda = () => {
      if (viva !== io) return; const t0 = performance.now(), W = video.videoWidth, H = video.videoHeight;
      if (W && !occupata) { // Il video si vede intero, con due bande nere: quello che si vede è quello che si fotografa. I contorni seguono la stessa posizione.
        const r = video.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H), vx = (1 - r.width / k / W) / 2, vy = (1 - r.height / k / H) / 2, a = Riquadri.pixel(video, W, H, 260), quadri = Riquadri.cerca(a.d, a.w, a.h, { soglie: 6, minimo: .02 }).map(x => x.q.map(([x, y]) => [x / a.w, y / a.h]));
        cancella(svg, quadri.map(q => q.map(([x, y]) => [(x - vx) / (1 - 2 * vx), (y - vy) / (1 - 2 * vy)])), () => 'visto');
        const [codice, testo] = Riquadri.consiglio({ luce: Riquadri.luce(a.d, a.w), nitida: nitida(video, W, H), quadri }); volte = codice === ultimo ? volte + 1 : 0; ultimo = codice; if (volte >= 1 && Date.now() > ferme) { usala.hidden = true; di(testo, codice); }
      }
      viva.t = setTimeout(guarda, Math.max(220, (performance.now() - t0) * 2));
    }; guarda();
  }
  // La nitidezza si misura alla grandezza che userà la lettura, su tre ritagli: più piccola, anche una foto mossa sembra buona.
  function nitida(src, W, H) { const l = 420, t = Math.min(W, H, 420 * Math.max(1, Math.max(W, H) / 1900)), c = document.createElement('canvas'); c.width = c.height = l; const g = c.getContext('2d', { willReadFrequently: true }); let top = null; for (const [x, y] of [[.5, .5], [.5, .28], [.5, .72]]) { g.drawImage(src, Math.max(0, Math.min(W - t, W * x - t / 2)), Math.max(0, Math.min(H - t, H * y - t / 2)), t, t, 0, 0, l, l); const n = Riquadri.nitidezza(g.getImageData(0, 0, l, l).data, l, l); if (n !== null && (top === null || n > top)) top = n; } return top; }

  /* Riquadri: una proposta per ogni manifesto. Si spostano gli angoli con il dito, il mouse o le frecce. */
  const NOMI = [_tl('scatto.alto-a-sinistra'), _tl('scatto.alto-a-destra'), _tl('scatto.basso-a-destra'), _tl('scatto.basso-a-sinistra')];
  function riquadri(el, tela, trovati, { leggi, intera, chiudi, massimo = 12 }) {
    let l = trovati.slice(0, massimo).map(q => Riquadri.ordina(q)), sel = l.length ? 0 : -1, tira = null; if (!l.length) aggiungi(true);
    const vista = (() => { const k = Math.min(1, 1600 / Math.max(tela.width, tela.height)), c = document.createElement('canvas'); c.width = tela.width * k; c.height = tela.height * k; c.getContext('2d').drawImage(tela, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82); })();
    el.innerHTML = `<div class="wrap dividi"><button class="torna" data-k="chiudi">${_t('scatto.scansiona-locandina')}</button><h1></h1><p class="soft">${_t('scatto.ogni-riquadro-diventa-una-scheda')}</p><div class="piano" style="aspect-ratio:${tela.width}/${tela.height};--r:${tela.width / tela.height}"><img src="${vista}" alt="${_t('scatto.la-foto-da-dividere')}"><svg viewBox="0 0 1000 1000" preserveAspectRatio="none"></svg><div class="numeri"></div><div class="angoli"></div></div><div class="row strumenti"><button class="btn alt" data-k="aggiungi">${_t('scatto.aggiungi-riquadro')}</button><button class="btn alt" data-k="togli">${_t('scatto.togli-riquadro')}</button><button class="link" data-k="intera">${_t('scatto.leggi-la-foto-intera')}</button></div></div><div class="azioni"><div class="wrap uno"><button class="btn" data-k="leggi"></button></div></div>`;
    const $ = s => el.querySelector(s), piano = $('.piano'), svg = $('svg'), ang = $('.angoli'), num = $('.numeri');
    function aggiungi(primo) { const n = l.length % 4, m = primo ? .08 : .3, s = primo ? 0 : n * .05; l.push([[m + s, m + s], [1 - m + s, m + s], [1 - m + s, 1 - m + s], [m + s, 1 - m + s]].map(p => p.map(v => Math.min(1, v)))); sel = l.length - 1; }
    function disegna(tutto = true) {
      cancella(svg, l, i => i === sel ? 'scelto' : ''); num.innerHTML = l.map((q, i) => { const [x, y] = Riquadri.centro(q); return `<button data-n="${i}" aria-pressed="${i === sel}" aria-label="${_t('scatto.manifesto', { a: i + 1 })}" style="left:${x * 100}%;top:${y * 100}%">${i + 1}</button>`; }).join('');
      const p = l[sel]; if (tutto) ang.innerHTML = p ? NOMI.map((n, k) => `<button data-p="${k}" aria-label="${_t('scatto.angolo-del-manifesto-frecce-per', { a: n, b: sel + 1 })}"></button>`).join('') : ''; if (p) [...ang.children].forEach((b, k) => { b.style.left = p[k][0] * 100 + '%'; b.style.top = p[k][1] * 100 + '%'; });
      $('h1').textContent = l.length === 1 ? _t('scatto.un-manifesto-nella-foto') : l.length ? `${_t('scatto.manifesti-nella-foto', { a: l.length })}` : _t('scatto.nessun-riquadro'); const b = $('[data-k=leggi]'); b.disabled = !l.length; b.textContent = l.length > 1 ? `${_t('scatto.leggi-manifesti', { a: l.length })}` : _t('scatto.leggi-il-manifesto'); $('[data-k=togli]').disabled = sel < 0; $('[data-k=aggiungi]').disabled = l.length >= massimo;
    }
    // Un angolo si ferma ai bordi della foto e non può rovesciare il riquadro.
    const sposta = (k, x, y) => { const q = l[sel].map(p => [...p]); q[k] = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))]; const giri = q.map((b, i) => { const a = q[(i + 3) % 4], c = q[(i + 1) % 4]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); }); if (giri.every(v => v > .0004)) { l[sel] = q; disegna(false); } };
    ang.onpointerdown = e => { const b = e.target.closest('[data-p]'); if (!b) return; e.preventDefault(); b.focus({ preventScroll: true }); const r = piano.getBoundingClientRect(), k = +b.dataset.p, p = l[sel][k]; tira = { k, r, dx: p[0] - (e.clientX - r.left) / r.width, dy: p[1] - (e.clientY - r.top) / r.height }; ang.setPointerCapture(e.pointerId); };
    ang.onpointermove = e => { if (tira) sposta(tira.k, (e.clientX - tira.r.left) / tira.r.width + tira.dx, (e.clientY - tira.r.top) / tira.r.height + tira.dy); }; ang.onpointerup = ang.onpointercancel = () => tira = null;
    ang.onkeydown = e => { const b = e.target.closest('[data-p]'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!b || !d) return; e.preventDefault(); const k = +b.dataset.p, p = l[sel][k], s = e.shiftKey ? .04 : .008; sposta(k, p[0] + d[0] * s, p[1] + d[1] * s); };
    svg.onclick = e => { const i = e.target.dataset.i; if (i !== undefined) { sel = +i; disegna(); } };
    el.onclick = async e => {
      const n = e.target.closest('[data-n]'); if (n) { sel = +n.dataset.n; disegna(); return num.children[sel].focus({ preventScroll: true }); } const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
      if (k === 'aggiungi') { aggiungi(); disegna(); ang.children[0].focus({ preventScroll: true }); } else if (k === 'togli') { l.splice(sel, 1); sel = Math.min(sel, l.length - 1); disegna(); } else if (k === 'intera') intera(); else if (k === 'chiudi') chiudi();
      else { const b = e.target.closest('button'); b.disabled = true; b.textContent = _t('scatto.preparo-i-ritagli'); await attende(30); const f = []; for (const [i, q] of l.entries()) f.push(await Riquadri.inFile(Riquadri.raddrizza(tela, q), l.length > 1 ? `${_t('scatto.manifesto-jpg', { a: i + 1 })}` : 'Manifesto.jpg')); leggi(f); }
    };
    disegna();
  }
  return { cePossibile, camera, ferma, riquadri };
})();
