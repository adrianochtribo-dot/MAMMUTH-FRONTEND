/* Tendine mirate, pilota «Per nazione» (SÌ di Leonardo, 29-12-2026, 15:48 Roma).
   Un livello sopra ciò che esiste: stessi dati, stesse schede delle nazioni, stessi indirizzi. Nulla si toglie.
   Ritorno indietro: ATTIVE = false, oppure ?tendine=no nell'indirizzo, e torna l'elenco di prima. */
const Porte = (() => {
  const ATTIVE = !/[?&]tendine=no\b/.test(location.search);
  // Ogni porta: continente, foto già in catalogo con i suoi crediti, frase di orientamento.
  const PORTE = { europa: ['Europa', 'gubbio/ceri', _tl('porte.europa')], asia: ['Asia', 'kyoto/gion', _tl('porte.asia')], americhe: ['Americhe', 'cusco/inti', _tl('porte.americhe')], africa: ['Africa', 'ouidah/vodun', _tl('porte.africa')], oceania: ['Oceania', 'ngaruawahia/matatini', _tl('porte.oceania')] };
  const MANCANTI = 'da-raccogliere', cerca = { chi: '', q: '' };
  const feste = l => l.flatMap(c => destsOf(c.cc)).flatMap(t => t.traditions).length;
  const quante = l => { const n = states(l).length, d = l.length - n; return Lingua.lista([n && _t('porte.nazioni', { n }), d && _t('porte.territori', { n: d })].filter(Boolean)); };
  const conta = l => _t('app.in', { a: _t('n.other', { n: feste(l) }), b: quante(l) });
  const presenti = a => covered().filter(c => c.area === a), mancanti = () => S.countries.filter(c => !destsOf(c.cc).length);
  const nazione = c => textTile(`#paese-${c.cc}`, c.name, _t('n.other', { n: feste([c]) }));
  const fotoDi = k => { const [t, x] = k.split('/'); return S.terr[t] && photoOf(S.terr[t], x); };
  const porta = (id, img, titolo, senso, conto) => `<a class="porta" href="#mondo-${id}">${img}<span class="porta-testo"><strong>${titolo}</strong><span>${senso}</span>${conto ? `<small>${conto}</small>` : ''}</span><i aria-hidden="true">›</i></a>`;
  // Un continente nuovo nei dati non resta mai fuori: chi non ha una porta tiene la sua scheda sotto le altre.
  const griglia = () => { const senza = covered().filter(c => !Object.values(PORTE).some(p => p[0] === c.area)); return `<div class="porte">${Object.entries(PORTE).filter(([, [a]]) => presenti(a).length).map(([id, [a, k, s]]) => { const p = fotoDi(k); return porta(id, p ? `<img src="${esc(p.sm || p.src)}" alt="" loading="lazy" width="96" height="112">` : '<b aria-hidden="true"></b>', AREE[a], s, conta(presenti(a))); }).join('')}${porta(MANCANTI, '<b aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg></b>', _t('porte.mancanti'), _t('porte.senza-feste', { a: quante(mancanti()) }), '')}</div>${senza.length ? `<div class="nations">${senza.map(nazione).join('')}</div>` : ''}`; };

  const campo = () => `<label class="porte-cerca" for="porte-q">${_t('porte.cerca-nazione')}<input type="search" id="porte-q" value="${esc(cerca.q)}" autocomplete="off"></label>`;
  const trova = l => { const q = Motore.plain(cerca.q.trim()); return q ? l.filter(c => Motore.plain(`${c.name} ${c.cc}`).includes(q)) : l; };
  const esito = l => l.length ? '' : `<p class="empty">${_t('porte.nessuna', { a: esc(cerca.q.trim()) })}</p>`;
  const dentro = id => {
    if (id !== MANCANTI) { const l = trova(presenti(PORTE[id][0])); return `<div class="nations">${l.map(nazione).join('')}</div>${esito(l)}`; }
    const l = trova(mancanti()), voci = v => `<p class="names">${v.map(c => `<a href="#paese-${c.cc}">${esc(c.name)}${c.dip ? ` <small>${_t('app.territorio-2')}</small>` : ''}</a>`).join(' ')}</p>`;
    return Object.keys(AREE).map(a => [a, l.filter(c => c.area === a)]).filter(([, v]) => v.length).map(([a, v]) => `<details${cerca.q.trim() ? ' open' : ''}><summary>${AREE[a]}, ${quante(v)}</summary>${voci(v)}</details>`).join('') + esito(l);
  };
  const aggiornato = () => fmt(Object.values(S.terr).map(t => t.checked).sort().at(-1), { day: 'numeric', month: 'long', year: 'numeric' });
  V.mondo = id => {
    if (cerca.chi !== id) Object.assign(cerca, { chi: id, q: '' });
    const m = id === MANCANTI, [a, k] = PORTE[id] || [], titolo = m ? _t('porte.mancanti') : AREE[a], [t, x] = (k || '/').split('/'), p = k && fotoDi(k);
    return `<div class="wrap pad"><a class="back" id="porte-indietro" href="#scopri">${_t('app.scopri-2')}</a>${crumbs([['#mappa', _t('app.mondo')], [null, String(titolo)]])}
      <h1>${titolo}</h1><p class="lead">${m ? _t('porte.senza-feste', { a: quante(mancanti()) }) : conta(presenti(a))}</p>
      ${p ? `<figure class="porte-foto"><img src="${esc(p.src)}" alt="${esc(p.alt)}">${credit(S.terr[t], x)}</figure>` : ''}
      ${campo()}<div id="porte-dentro" aria-live="polite">${dentro(id)}</div>
      <p class="note">${m ? _t('porte.mancanti-nota') : _t('porte.definizione')} ${_t('porte.aggiornato', { a: aggiornato() })}</p></div>`;
  };
  document.addEventListener('input', ev => { if (ev.target.id !== 'porte-q') return; cerca.q = ev.target.value; $('porte-dentro').innerHTML = dentro(cerca.chi); });
  // Indietro torna al punto di lettura da cui si è partiti; aprendo un link diretto porta a Scopri.
  let daScopri = false, punto = 0, torno = false;
  addEventListener('hashchange', ev => {
    if (/^#mondo-/.test(location.hash)) daScopri = /^(#scopri)?$/.test(new URL(ev.oldURL).hash) || (daScopri && /^#paese-/.test(new URL(ev.oldURL).hash));
    if (torno) { torno = false; requestAnimationFrame(() => scrollTo(0, punto)); }
  });
  document.addEventListener('click', ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    if (ev.target.closest?.('.porta')) punto = scrollY;
    else if (daScopri && ev.target.closest?.('#porte-indietro')) { ev.preventDefault(); torno = true; setTimeout(() => history.back(), 0); }
  });

  if (ATTIVE) {
    const prima = V.scopri;
    V.scopri = () => { const m = document.createElement('template'); m.innerHTML = prima(); const h = m.content.querySelector('#cb-nazioni'), s = h?.closest('section'), g = s?.querySelector('.nations'); if (!g) return m.innerHTML; s.querySelector('.note')?.remove(); const n = document.createElement('template'); n.innerHTML = griglia(); g.replaceWith(n.content); return m.innerHTML; };
    if (Object.keys(S.terr).length) draw();
  }
  return { valida: id => id === MANCANTI || id in PORTE };
})();
