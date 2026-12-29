/* Pagina di una festa, «Luce di festa». Non riscrive la pagina: prende quella di app.js, con gli stessi testi, dati, legami e id, e la dispone.
   Foto a tutta larghezza oppure, dove manca, la carta notturna dei luoghi con feste. Data, luogo e stato compaiono una volta sola. */
(() => {
  const CIELO = { mare: '#0b0a08', terra: '#211b12', costa: '#6d5630' }, RAD = Math.PI / 180;

  /* ---- file della carta, scaricati solo quando una pagina è senza foto ---- */
  const file = {}, prendi = nome => {
    const f = file[nome] ??= {};
    if (!f.chiesto) { f.chiesto = true; load(`/mammuth/geo/${nome}.json`).then(x => { f.dati = x; }, () => { delete file[nome]; f.dati = null; }).then(() => requestAnimationFrame(carta)); }
    return f.dati;
  };
  const posto = (t, place) => { const ll = place && t.places[place]?.ll || prendi('coordinate')?.[nodeOf(t)]; return ll && { lat: ll[0], lon: ll[1] }; };
  // Una posizione che manca non si inventa: la carta mostra le luci della stessa regione, o della nazione, attorno a quella più centrale, senza segnare il punto.
  const intorno = t => { const vicini = f => { const l = luci.filter(x => x.t.cc === t.cc && f(x.t)).map(x => x.q); if (!l.length) return null; const lat = l.reduce((n, q) => n + q.lat, 0) / l.length, lon = l.reduce((n, q) => n + q.lon, 0) / l.length, d = q => Math.hypot(q.lat - lat, q.lon - lon); return { ...l.reduce((m, q) => d(q) < d(m) ? q : m), zona: true }; }; return (t.region && vicini(x => x.region === t.region)) || vicini(() => true) || null; };
  let luci = null, foglio = null; // luci: i luoghi del catalogo; foglio: la festa disegnata adesso
  const vista = typeof ResizeObserver === 'function' ? new ResizeObserver(() => carta()) : null;

  function carta() {
    const c = $('lf-carta'); if (!c || !foglio || !c.clientWidth) return;
    const celle = prendi('mappe'); if (!prendi('coordinate') || !celle) return;
    luci ??= dests().map(t => ({ t, q: posto(t), n: t.traditions.length })).filter(l => l.q);
    const p = posto(foglio.t, foglio.place) || intorno(foglio.t); if (!p) return;
    const w = c.clientWidth, h = c.clientHeight, largo = w >= 900, sc = largo ? 128 : w >= 600 ? 90 : 64, ky = sc / Math.cos(Math.min(75, Math.abs(p.lat)) * RAD);
    const px = w * (largo ? .66 : .62), py = h * (largo ? .4 : .37), giro = l => l - 360 * Math.round((l - p.lon) / 360), X = l => px + (l - p.lon) * sc, Y = b => py - (b - p.lat) * ky;
    const paesi = new Set(), O = p.lon - px / sc, E = p.lon + (w - px) / sc, N = p.lat + py / ky, D = p.lat - (h - py) / ky;
    for (let y = Math.floor(D / 5); y <= Math.floor(N / 5); y++) for (let x = Math.floor(O / 5); x <= Math.floor(E / 5); x++) (celle[`${y}_${((x + 36) % 72 + 72) % 72 - 36}`] || []).forEach(cc => paesi.add(cc));
    const forme = [...paesi].map(cc => prendi(`mappa-${cc}`)); if (forme.some(f => f === undefined)) return;
    const dpr = Math.min(2, devicePixelRatio || 1), firma = [foglio.t.id, foglio.place, w, h, dpr].join(); if (c.dataset.firma === firma) return; c.dataset.firma = firma;
    c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); g.fillStyle = CIELO.mare; g.fillRect(0, 0, w, h);
    const k = Math.max(1, sc / 64) ** .6; g.fillStyle = CIELO.terra; g.strokeStyle = CIELO.costa; g.lineWidth = .7 * k; g.lineJoin = 'round'; g.beginPath();
    forme.forEach(f => (f || []).forEach(r => { let x = r[0], y = r[1]; const s = giro(x / 1000) - x / 1000; g.moveTo(X(x / 1000 + s), Y(y / 1000)); for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; g.lineTo(X(x / 1000 + s), Y(y / 1000)); } g.closePath(); }));
    g.fill(); g.stroke();
    const alone = (x, y, r, l) => { const q = g.createRadialGradient(x, y, 0, x, y, r); l.forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, punto = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    luci.forEach(({ t, q, n }) => { const x = X(giro(q.lon)), y = Y(q.lat); if (t === foglio.t || x < -20 || x > w + 20 || y < -20 || y > h + 20) return; alone(x, y, (9 + 1.5 * Math.min(n, 4)) * k, [[0, 'rgba(230,188,94,.75)'], [.35, 'rgba(201,138,46,.28)'], [1, 'rgba(201,138,46,0)']]); punto(x, y, 1.5 * k, '#f6d998'); });
    if (p.zona) c.setAttribute('aria-label', _t('festa.carta-zona'));
    else {
    alone(px, py, 118 * k, [[0, 'rgba(255,223,154,.95)'], [.1, 'rgba(243,168,60,.7)'], [.34, 'rgba(196,99,26,.3)'], [.68, 'rgba(122,52,16,.1)'], [1, 'rgba(122,52,16,0)']]); punto(px, py, 4.5 * k, '#fff3d6');
    const nome = foglio.nome, f = Math.min(18, 15 * k); g.font = `500 ${f}px ${getComputedStyle(c).fontFamily}`; const lungo = g.measureText(nome).width, dx = 13 * k, destra = px + dx + lungo < w - 12;
    g.fillStyle = '#fff8ec'; g.shadowColor = '#14110d'; g.shadowBlur = 6; g.textAlign = destra ? 'left' : 'right'; g.fillText(nome, destra ? px + dx : Math.max(px - dx, lungo + 12), py - 11 * k); g.shadowBlur = 0;
    }
    c.closest('.lf-testa').classList.add('pronta');
  }

  /* ---- righe che si aprono: restano aperte se la pagina si ridisegna, si azzerano cambiando festa ---- */
  let aperte = new Set(), di = '';
  document.addEventListener('toggle', ev => { const d = ev.target; if (d.matches?.('.lf-piega')) d.open ? aperte.add(d.dataset.piega) : aperte.delete(d.dataset.piega); }, true);
  const nodo = (tag, ...cls) => Object.assign(document.createElement(tag), { className: cls.join(' ') });
  const piega = (titolo, corpo, chiave) => {
    const d = nodo('details', 'lf-piega'), s = document.createElement('summary'); d.dataset.piega = chiave; if (aperte.has(chiave)) d.setAttribute('open', '');
    titolo.replaceWith(d); titolo.removeAttribute('class'); s.append(titolo); d.append(s, ...corpo); return d;
  };
  // Una sezione intera diventa una riga che si apre. La sezione resta al suo posto, con il suo id.
  const chiudi = (sez, chiave) => { const t = sez?.querySelector(':scope>h2,:scope>h3'); if (!t) return; const resto = [...sez.childNodes].filter(n => n !== t); piega(t, resto, chiave); sez.classList.add('lf-riga'); };

  // La prima frase apre la pagina in grande. Una sigla o un'abbreviazione non chiude la frase.
  const primaFrase = s => s.match(/^.{12,240}?(?:[\p{Ll}\p{Lo}\p{N}»”)]{2}[.!?。]|[!?。])(?=\s|$)/su)?.[0] || '';

  /* ---- condividi: il foglio del telefono; dove manca, copia il link ---- */
  const CONDIVIDI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m-4 4 4-4 4 4M5 12v7h14v-7"/></svg>';
  document.addEventListener('click', async ev => {
    const b = ev.target.closest?.('[data-manda]'); if (!b) return;
    const url = `${URL_APP}/scheda/${b.dataset.manda}`, title = document.querySelector('.lf-titolo h1').textContent;
    if (navigator.share) try { return await navigator.share({ title, url }); } catch (x) { if (x.code === DOMException.ABORT_ERR) return; }
    try { await navigator.clipboard.writeText(url); toast(_t('app.copiato')); } catch { scrivi(url); }
  });
  // Dove il browser vieta anche la copia, il link resta scritto e si può selezionare.
  const scrivi = url => { toast(url); const s = getSelection(); s.removeAllRanges(); const r = document.createRange(); r.selectNodeContents($('toast')); s.addRange(r); };

  const base = V.festa;
  V.festa = a => {
    const m = document.createElement('template'); m.innerHTML = base(a);
    const r = m.content, { t, x, key } = a, eds = all(t).filter(y => y.trad === x.id), e = a.e || eventsOf(eds)[0], $q = s => r.querySelector(s), h1 = $q('.head h1'); if (!h1) return m.innerHTML;
    if (di !== key) { aperte = new Set(); di = key; }
    const pagina = nodo('div', 'lf'), testa = nodo('div', 'lf-testa'), barra = nodo('div', 'wrap', 'lf-barra'), titolo = nodo('div', 'wrap', 'lf-titolo'), foto = $q('.shot>img'), cuore = $q('.shot .heart,.head .heart');

    /* testata: foto o carta, percorso, tipo, nome, credito */
    if (foto) { foto.classList.add('lf-foto'); testa.append(foto); foglio = null; }
    else {
      foglio = { t, place: e?.place, nome: (e && t.places[e.place]?.name.split(',')[0]) || t.name };
      const c = document.createElement('canvas'); c.id = 'lf-carta'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', _t('festa.carta', { a: foglio.nome })); testa.classList.add('lf-notte'); testa.append(c);
      requestAnimationFrame(() => { const q = $('lf-carta'); if (q) { vista?.disconnect(); vista?.observe(q); carta(); } });
    }
    testa.append(nodo('div', 'lf-velo'), barra, titolo); 
    const manda = nodo('button', 'lf-condividi'); manda.type = 'button'; manda.dataset.manda = key + (e ? `#${page(e)}` : ''); manda.setAttribute('aria-label', _t('raccolte.condividi')); manda.innerHTML = CONDIVIDI; barra.append(manda); if (cuore) barra.append(cuore);
    titolo.append(...[$q('.crumbs'), $q('.head .over'), h1].filter(Boolean));
    const credito = $q('.credit'), luogo = $q('.shot .tag');
    if (credito) { if (luogo) { luogo.className = 'lf-luogo'; luogo.append('. '); credito.prepend(luogo); } titolo.append(credito); } else if (!foto) { const n = nodo('p', 'credit', 'lf-fonti'); n.textContent = _t('festa.luci'); titolo.append(n); }

    /* quando: la data grande, lo stato, le altre date, il tasto */
    const corpo = nodo('div', 'wrap', 'lf-corpo'), quando = $q('#ledate') || nodo('section', ''), scelta = $q('#scelta'), lead = $q('.lead'), cta = $q('.cta'); quando.classList.add('lf-quando');
    if (e && scelta) {
      const uno = e.start === e.end, fine = e.end && fmt(e.end, { day: 'numeric', month: 'long', year: 'numeric' }), at = e.stop || (eds.some(z => z.stop) ? t.places[e.place].name.split(',')[0] : ''), g = nodo('div', 'lf-data' + (['conclusa', 'annullata'].includes(e.state) ? ' passata' : '') + (e.start ? '' : ' attesa'));
      const righe = e.start ? [fmt(e.start, { month: 'long', year: 'numeric' }), uno ? fmt(e.start, { weekday: 'long' }) : [8, 11].includes(+e.end.slice(8)) ? _t('festa.fino-all', { a: fine }) : _t('app.fino-al', { a: fine }), at] : [_t('app.data-da-annunciare-2'), at];
      g.innerHTML = `<b aria-hidden="true">${e.start ? +e.start.slice(8) : e.year}</b><div><p class="lf-mese">${e.start ? `<span class="lf-voce">${+e.start.slice(8)} </span>` : ''}${e.start ? '' : `<span class="lf-voce">${e.year}. </span>`}${esc(righe[0])}</p>${righe.slice(1).filter(Boolean).length ? `<p>${esc(righe.slice(1).filter(Boolean).join(', '))}</p>` : ''}</div>`;
      const stato = scelta.querySelector(':scope>p'), oggi = scelta.querySelector(':scope>.open,:scope>.shut'), cambio = scelta.querySelector('#changed'), fatti = scelta.querySelector(':scope>.facts');
      if (stato) { stato.removeAttribute('style'); g.lastChild.append(stato); } if (oggi) g.lastChild.append(oggi);
      // La data scelta è quella grande: nell'elenco restano le altre.
      quando.querySelectorAll(':scope>.dates [aria-current]').forEach(q => { const li = q.closest('li'); q.remove(); if (!li.querySelector('a')) li.remove(); });
      const elenco = quando.querySelector(':scope>.dates'), h2 = quando.querySelector(':scope>h2'); if (elenco && !elenco.children.length) elenco.remove();
      if (h2 && !quando.querySelector('.dates')) h2.remove();
      const pass = quando.querySelector('#passate'); if (pass) { pass.classList.add('lf-piega'); pass.dataset.piega = 'passate'; if (aperte.has('passate')) pass.setAttribute('open', ''); }
      const riga = fatti?.firstElementChild; if (e.start && riga && !riga.querySelector('del')) riga.remove();
      quando.prepend(...[g, lead, cambio].filter(Boolean)); if (cta) { cta.querySelector('.wrap>div')?.remove(); quando.append(cta); }
      const h = scelta.querySelector(':scope>h2'); if (h) h.textContent = _t('festa.organizzarti');
      const sciolto = [...scelta.querySelectorAll(':scope>h3')]; sciolto.forEach(q => { const u = q.nextElementSibling; if (u?.matches('ul')) piega(q, [u], 'partire'); });
      ['program', 'tocheck', 'sicura', 'history'].forEach(id => chiudi(scelta.querySelector('#' + id), id));
    } else if (lead) quando.prepend(lead);

    /* perché, cosa, come: poi il resto, nello stesso ordine di prima */
    const cosa = nodo('div', 'lf-cosa'), dopo = nodo('div', 'lf-dopo'), sez = p => p?.closest('section'), perche = $q('.why');
    if (perche) { const f = primaFrase(perche.textContent), tutto = perche.textContent; if (f && f.length < tutto.length) { const s = nodo('span', 'lf-prima'); s.textContent = f; perche.replaceChildren(s, tutto.slice(f.length)); } else if (tutto.length <= 240) perche.classList.add('lf-prima'); }
    const wrap = [...r.children].filter(n => n.matches('.wrap')), prima = wrap[0], figli = [...prima.children].filter(n => n.matches('section') && ![quando, scelta].includes(n)), vivo = $q('#vivo'), mappa = figli.findIndex(n => n.nextSibling === null && wrap.length > 1);
    const storia = [...r.querySelectorAll('section')].filter(s => s.querySelector(':scope>p>.ref')), chi = [...r.querySelectorAll('section')].filter(s => s.querySelector(':scope>.facts') && s !== scelta), log = $q('#log'), identita = log?.nextElementSibling, fonti = log?.previousElementSibling;
    storia.forEach(s => chiudi(s, 'storia')); chi.forEach(s => chiudi(s, 'chi')); chiudi($q('#tofind'), 'cercando'); if (fonti?.querySelector('.src,.alert') && !fonti.id) chiudi(fonti, 'fonti'); chiudi(log, 'log'); if (identita?.matches('section')) chiudi(identita, 'identita');
    const ultimo = wrap.length > 1 ? prima.lastElementChild : null; // «Dove si festeggia» precede la sua mappa, larga quanto lo schermo
    figli.filter(s => s !== ultimo && s !== vivo && !storia.includes(s) && !chi.includes(s) && !['video', 'community', 'tofind', 'log', 'belongs'].includes(s.id) && s !== fonti && s !== identita && s.compareDocumentPosition(storia[0] || chi[0] || s) & 4).forEach(s => cosa.append(s));
    dopo.append(...[...storia, ...chi, $q('#video'), $q('#community')].filter(Boolean));
    corpo.append(...[quando, vivo, cosa, scelta, dopo].filter(Boolean)); if (cosa.childNodes.length === 0) cosa.remove();
    $q('.shot')?.remove(); $q('.head')?.remove(); pagina.append(testa, corpo, ...[...r.childNodes]); r.append(pagina);
    return m.innerHTML;
  };

  // Sui computer l'intestazione resta in vista: trasparente sulla foto, piena appena si scorre.
  const scorri = () => document.body.toggleAttribute('data-lf-giu', scrollY > 24); addEventListener('scroll', scorri, { passive: true }); scorri();
  if (document.body.dataset.view === 'festa') draw(); // la festa era già disegnata prima che arrivasse questo file
})();
