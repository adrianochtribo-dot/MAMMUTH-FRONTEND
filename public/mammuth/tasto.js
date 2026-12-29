/* Tasto di navigazione: una pillola sola, uguale in ogni pagina. Riempie <nav id="tasto">.
   Dentro l'app è app.js a dire quale sezione è aperta, con Tasto.pagina(vista, sezione); altrove decide l'indirizzo. */
const Tasto = (() => {
  // Soltanto pagine che esistono. `fuori` indica una pagina a sé, che si carica dalla rete.
  const VOCI = [
    { id: 'scopri', nome: _tl('app.scopri'), href: '/#scopri', d: `<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>` },
    { id: 'cerca', nome: _tl('app.cerca'), href: '/#cerca', d: `<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>` },
    { id: 'mappa', nome: _tl('tasto.mappa'), href: '/#mappa', d: `<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c5 5 5 12 0 17-5-5-5-12 0-17z"/>` },
    { id: 'calendario', nome: _tl('app.calendario'), href: '/#calendario', d: `<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>` },
    { id: 'salvate', nome: _tl('tasto.salvate'), href: '/#salvate', d: `<path d="M12 20S4 15 4 9.200A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.200C20 15 12 20 12 20z"/>` },
    { id: 'lens', nome: _tl('app.scansiona-locandina'), href: '/lens', extra: true, fuori: true, d: `<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13.500" r="3.500"/>` },
    { id: 'proponi', nome: _tl('app.proponi-una-festa'), href: '/#proponi', extra: true, d: `<circle cx="12" cy="12" r="8.5"/><path d="M12 8.500v7M8.5 12h7"/>` },
    { id: 'presidia', nome: _tl('app.diventa-sentinella'), href: '/presidia', extra: true, fuori: true, d: `<path d="M12 3.5 5 6v5.500c0 4.3 2.9 7.3 7 9 4.1-1.7 7-4.7 7-9V6z"/><path d="m9 12 2.2 2.200L15.2 10"/>` },
  ];
  const BUSSOLA = `<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>`;
  const icona = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const nav = document.getElementById('tasto'), app = document.getElementById('view'), largo = matchMedia('(min-width:1000px) and (min-height:501px)'), fermo = matchMedia('(prefers-reduced-motion:reduce)');
  nav.innerHTML = `<div class="tasto-velo"></div><div class="tasto-vetro"><p class="tasto-rete" hidden></p>
    <div id="tabs" class="tasto-voci">${VOCI.map(v => `<a href="${v.href}" data-sezione="${v.id}"${v.extra ? ' class="extra"' : ''}>${icona(v.d)}<span data-t="${v.nome.k}">${v.nome}</span>${v.id === 'salvate' ? `<b class="tasto-badge" hidden></b>` : ''}</a>`).join('')}</div>
    <button type="button" class="tasto-ora" aria-expanded="false" aria-controls="tabs">${icona(BUSSOLA)}<span></span><svg class="tasto-freccia" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 14.5 5-5 5 5"/></svg></button></div>`;
  const vetro = nav.querySelector('.tasto-vetro'), bottone = nav.querySelector('.tasto-ora'), testo = bottone.querySelector('span'), voci = [...nav.querySelectorAll('[data-sezione]')], badge = nav.querySelector('.tasto-badge'), rete = nav.querySelector('.tasto-rete');
  let aperto = false, nome = '', moto;

  const scrivi = () => {
    testo.textContent = aperto ? _t('belfort.chiudi') : nome || _t('tasto.sezioni');
    bottone.setAttribute('aria-label', aperto ? _t('tasto.chiudi-le-sezioni') : `${nome ? `${_t('tasto.pagina-corrente-apri-le-sezioni', { a: nome })}` : _t('tasto.apri-le-sezioni')}${navigator.onLine ? '' : _t('tasto.senza-rete')}`);
  };
  // La pillola cresce fino al pannello e torna indietro: stessa superficie, due misure.
  function apri(si, fuoco) {
    if (si === aperto) return;
    const da = vetro.getBoundingClientRect(); moto?.cancel();
    aperto = si; nav.toggleAttribute('data-aperto', si); nav.removeAttribute('data-ridotto'); bottone.setAttribute('aria-expanded', si); scrivi();
    const a = { width: vetro.offsetWidth, height: vetro.offsetHeight };
    if (!fermo.matches && !largo.matches && vetro.animate) {
      const molla = CSS.supports('transition-timing-function', 'linear(0, 1)') ? 'linear(0, .24 10%, .62 24%, .9 38%, 1.015 52%, 1.022 62%, 1.006 78%, 1)' : 'cubic-bezier(.22,1.12,.36,1)';
      moto = vetro.animate([{ width: da.width + 'px', height: da.height + 'px' }, { width: a.width + 'px', height: a.height + 'px' }], { duration: si ? 340 : 260, easing: si ? molla : 'cubic-bezier(.3,.7,.2,1)' });
    }
    if (si) (voci.find(v => v.hasAttribute('aria-current')) || voci[0]).focus({ preventScroll: true });
    else if (fuoco) bottone.focus({ preventScroll: true });
  }

  function conta() {
    let n = 0; try { n = (JSON.parse(localStorage.getItem('mammuth-saved')) || []).length; } catch { /* memoria non disponibile */ }
    badge.hidden = !n; badge.textContent = n > 99 ? '99+' : n; badge.parentElement.setAttribute('aria-label', n ? `${_t('tasto.salvate-2', { a: n })}` : _t('tasto.salvate'));
  }
  Lingua.cambia(() => { conta(); linea(); });
  function linea() {
    const giu = !navigator.onLine; rete.textContent = _t('tasto.senza-rete-le-feste-gia'); nav.toggleAttribute('data-senza-rete', giu); rete.hidden = !giu;
    VOCI.forEach((v, i) => { if (v.fuori) giu ? voci[i].setAttribute('aria-disabled', 'true') : voci[i].removeAttribute('aria-disabled'); });
    scrivi();
  }
  const attesa = si => { nav.toggleAttribute('data-attesa', si); nav.setAttribute('aria-busy', si); };

  function pagina(vista, sezione = vista) {
    // Un frammento che non corrisponde a nulla apre Scopri: si dice, e l'indirizzo torna vero.
    if (app && vista === 'scopri' && !['', '#', '#scopri'].includes(location.hash)) { location.replace('#scopri'); toast(_t('tasto.pagina-non-disponibile-ti-abbiamo')); }
    VOCI.forEach((v, i) => { if (v.id === sezione) voci[i].setAttribute('aria-current', vista === sezione ? 'page' : 'true'); else voci[i].removeAttribute('aria-current'); });
    nome = VOCI.find(v => v.id === sezione)?.nome || (location.pathname === '/privacy' ? _t('tasto.privacy') : '');
    attesa(false); conta(); scrivi(); requestAnimationFrame(posto);
    if (ritorno) { const y = ritorno; ritorno = 0; requestAnimationFrame(() => scrollTo(0, y)); setTimeout(() => scrollTo(0, y), 60); }
  }
  // Nelle schede c'è già una barra con l'azione principale: il tasto le sta sopra, senza coprirla.
  const posto = () => { const c = document.querySelector('.cta'); document.documentElement.style.setProperty('--tasto-sotto', (c ? c.offsetHeight : 0) + 'px'); };

  /* ---- punto di lettura: ogni pagina ritrova il suo con Indietro o tornando dalla navigazione ---- */
  const punti = (() => { try { return JSON.parse(sessionStorage.getItem('mammuth-punti')) || {}; } catch { return {}; } })(); let qui = location.hash, scelta = '', cliccato = 0;
  addEventListener('pagehide', () => { if (app) try { sessionStorage.setItem('mammuth-punti', JSON.stringify(punti)); } catch { /* memoria non disponibile */ } });
  // Tornando con Indietro da una pagina a sé, come Lens, si ritrova il punto di lettura.
  let ritorno = app && performance.getEntriesByType('navigation')[0]?.type === 'back_forward' && punti[qui];
  if (app) history.scrollRestoration = 'manual';
  document.addEventListener('click', () => { cliccato = Date.now(); }, true);
  document.addEventListener('submit', () => { cliccato = Date.now(); }, true);
  addEventListener('hashchange', () => {
    const torna = scelta === location.hash || Date.now() - cliccato > 600, y = punti[location.hash];
    qui = location.hash; scelta = ''; cliccato = 0; apri(false);
    // Dopo il disegno della pagina e prima che si veda.
    if (app && torna && y) { let fatto; const vai = () => { if (!fatto) { fatto = true; scrollTo(0, y); } }; requestAnimationFrame(vai); setTimeout(vai, 30); }
  });

  nav.addEventListener('click', e => {
    if (e.target.closest('.tasto-ora')) return apri(!aperto);
    if (e.target.closest('.tasto-velo')) return apri(false, true);
    const a = e.target.closest('[data-sezione]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (a.getAttribute('aria-disabled')) { e.preventDefault(); return; }
    const stessa = a.getAttribute('aria-current') === 'page';
    apri(false, true);
    if (stessa) { e.preventDefault(); scrollTo({ top: 0, behavior: fermo.matches ? 'auto' : 'smooth' }); return; }
    if (a.pathname === location.pathname && a.hash) scelta = a.hash; else attesa(true);
  });
  nav.addEventListener('keydown', e => {
    if (!aperto) return;
    const i = voci.indexOf(document.activeElement), va = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: voci.length - 1 }[e.key];
    if (va !== undefined) { e.preventDefault(); voci[(va + voci.length) % voci.length].focus(); }
  });
  addEventListener('keydown', e => { if (aperto && e.key === 'Escape') apri(false, true); });
  nav.addEventListener('focusout', e => { if (aperto && e.relatedTarget && !nav.contains(e.relatedTarget)) apri(false); });
  largo.addEventListener('change', () => apri(false));

  /* ---- scorrimento: si riduce scendendo, torna intero quando ci si ferma o si risale ---- */
  let prima = scrollY, pausa;
  addEventListener('scroll', () => {
    if (qui === location.hash) punti[qui] = scrollY;
    const giu = scrollY > prima + 2 && scrollY > 40, su = scrollY < prima - 2; prima = scrollY; if (aperto) return;
    if (giu) nav.setAttribute('data-ridotto', ''); else if (su) nav.removeAttribute('data-ridotto');
    clearTimeout(pausa); pausa = setTimeout(() => nav.removeAttribute('data-ridotto'), 220);
  }, { passive: true });

  /* ---- tastiera virtuale: mentre si scrive il tasto lascia spazio, poi torna ---- */
  const vv = window.visualViewport, scrive = () => matchMedia('(pointer:coarse)').matches && document.activeElement?.matches('textarea,input:not([type=checkbox],[type=radio],[type=file],[type=date],[type=button])');
  let ristretto = false; const nascondi = si => nav.toggleAttribute('data-nascosto', !!si);
  document.addEventListener('focusin', () => { ristretto = false; nascondi(scrive()); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!scrive()) nascondi(false); }, 60));
  vv?.addEventListener('resize', () => { if (vv.scale > 1.01) return; const su = innerHeight - vv.height > 120; if (su) ristretto = true; else if (ristretto) { ristretto = false; nascondi(false); } });

  addEventListener('online', linea); addEventListener('offline', linea);
  addEventListener('storage', conta); addEventListener('resize', posto);
  document.addEventListener('click', e => { if (e.target.closest('[data-save],[data-savelist]')) setTimeout(conta); });
  addEventListener('pageshow', e => { if (e.persisted) attesa(false); });
  if (app) { scrivi(); conta(); attesa(true); } else pagina(location.pathname.slice(1));
  linea();
  return { pagina };
})();
