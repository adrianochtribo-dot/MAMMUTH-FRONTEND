/* La barra delle sezioni: cinque voci, le stesse in ogni pagina (SÌ di Leonardo, 29-12-2026, 19:36 Roma). Riempie <nav id="tasto"> e governa Indietro nella testata.
   Dentro l'app è app.js a dire quale pagina è aperta, con Tasto.pagina(vista, sezione); altrove decide l'indirizzo. */
const Tasto = (() => {
  // Soltanto pagine che esistono. «Altro» non è una pagina: apre un foglio.
  const VOCI = [
    { id: 'scopri', nome: _tl('app.scopri'), href: '/#scopri', d: `<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>` },
    { id: 'vicino', nome: _tl('luoghi.vicino-a-me'), href: '/#cerca-vicino', d: `<path d="M20 4 4 11l7 2 2 7z"/>` },
    { id: 'cerca', nome: _tl('app.cerca'), href: '/#cerca', d: `<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>` },
    { id: 'salvate', nome: _tl('app.collezioni'), href: '/#salvate', d: `<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M6.5 6h11M9 3h6"/>` },
    { id: 'altro', nome: _tl('belfort.altro'), d: `<rect x="5" y="5" width="5.500" height="5.500" rx="1.300"/><rect x="13.500" y="5" width="5.500" height="5.500" rx="1.300"/><rect x="5" y="13.500" width="5.500" height="5.500" rx="1.300"/><rect x="13.500" y="13.500" width="5.500" height="5.500" rx="1.300"/>` },
  ];
  // Le pagine che si aprono da Altro. `fuori` indica una pagina a sé, che si carica dalla rete.
  const PAGINE = [
    { id: 'mappa', nome: _tl('tasto.mappa'), href: '/#mappa', d: `<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c5 5 5 12 0 17-5-5-5-12 0-17z"/>` },
    { id: 'calendario', nome: _tl('app.calendario'), href: '/#calendario', d: `<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>` },
    { id: 'proponi', nome: _tl('app.proponi-una-festa'), href: '/#proponi', d: `<circle cx="12" cy="12" r="8.5"/><path d="M12 8.500v7M8.5 12h7"/>` },
    { id: 'presidia', nome: _tl('app.diventa-sentinella'), href: '/presidia', fuori: true, d: `<path d="M12 3.5 5 6v5.500c0 4.3 2.9 7.3 7 9 4.1-1.7 7-4.7 7-9V6z"/><path d="m9 12 2.2 2.200L15.2 10"/>` },
  ];
  // Fuori dall'app gli strumenti non sono caricati: ci si arriva da qui.
  const PONTE = [
    { id: 'lens', nome: _tl('belfort.mammuth-lens'), href: '/lens', d: `<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13.500" r="3.500"/>` },
    { id: 'strumenti', nome: _tl('belfort.strumenti'), href: '/#altro', d: VOCI[4].d },
  ];
  const ZANNA = `<svg viewBox="0 0 44 50" class="tasto-zanna" aria-hidden="true"><path class="f" d="M15 2.2C21 1.2 29.5 1.4 35.5 3.4 34.2 10 33.6 15.5 35.2 21.5 37 28.5 35.8 36.5 30.5 42.5 25.8 47.8 18.5 49.6 13.8 48.2 8.6 46.6 5.2 41.5 3.8 34.5 2.2 26.5 3 17.5 5.8 10.8 8 5.6 11 3 15 2.2Z"/><path class="l" d="M10.2 6.2C7.7 10.2 6.4 15.2 6.6 20.2"/></svg>`;
  const icona = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const nav = document.getElementById('tasto'), app = document.getElementById('view'), indietro = document.getElementById('indietro'), largo = matchMedia('(min-width:1000px) and (min-height:501px)'), fermo = matchMedia('(prefers-reduced-motion:reduce)');
  const dentro = v => `<span class="tasto-segno">${ZANNA}${icona(v.d)}<b class="tasto-badge" aria-hidden="true" hidden></b></span><span class="tasto-nome" data-t="${v.nome.k}">${v.nome}</span>`;
  nav.innerHTML = `<p class="tasto-rete" role="status" hidden></p><div id="tabs" class="tasto-voci">${VOCI.map(v => v.href ? `<a href="${v.href}" data-sezione="${v.id}">${dentro(v)}</a>` : `<button type="button" aria-haspopup="dialog" data-sezione="${v.id}">${dentro(v)}</button>`).join('')}</div>`;
  const voci = [...nav.querySelectorAll('[data-sezione]')], voce = id => voci[VOCI.findIndex(v => v.id === id)], rete = nav.querySelector('.tasto-rete');
  let vista = '', novita = 0, detto = '';

  // Il numero si vede e si legge ad alta voce, sempre preceduto dal nome scritto.
  function segna(a, n, frase) { const b = a.querySelector('.tasto-badge'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n; n ? a.setAttribute('aria-label', frase) : a.removeAttribute('aria-label'); }
  function conta() {
    let n = 0; try { n = (JSON.parse(localStorage.getItem('mammuth-saved')) || []).length; } catch { /* memoria non disponibile */ }
    segna(voce('salvate'), n, _t('tasto.collezioni-n', { a: n })); segna(voce('altro'), novita, `${_t('belfort.altro')}, ${detto}`);
  }
  const avvisa = (n, frase) => { novita = n; detto = frase; conta(); };
  Lingua.cambia(() => { conta(); linea(); });
  function linea() { const giu = !navigator.onLine; rete.textContent = giu ? _t('tasto.senza-rete-le-feste-gia') : ''; rete.hidden = !giu; nav.toggleAttribute('data-senza-rete', giu); posto(); }
  const attesa = si => { nav.toggleAttribute('data-attesa', si); nav.setAttribute('aria-busy', si); };
  // Quanto spazio tiene la barra in basso: avvisi e fine pagina le stanno sopra, anche con i caratteri ingranditi.
  const posto = () => document.documentElement.style.setProperty('--tasto-alto', (largo.matches ? 0 : nav.offsetHeight) + 'px');
  new ResizeObserver(posto).observe(nav); largo.addEventListener('change', posto);

  /* ---- Indietro: una freccia sola, in alto a sinistra ---- */
  // Le pagine attraversate, in ordine: dicono se dietro c'è un'altra pagina di Mammuth. Non stanno in history.state, perché Next ricarica la pagina quando trova uno stato non suo.
  let casa = 'scopri', cambio = false, giri = (() => { try { return JSON.parse(sessionStorage.getItem('mammuth-giri')) || []; } catch { return []; } })();
  if (giri[giri.length - 1] !== location.hash) giri = [location.hash];
  function ordina() {
    const h = location.hash, torna = Date.now() - cliccato > 600 && h === giri[giri.length - 2];
    if (torna) giri.pop(); else if (cambio) giri[giri.length - 1] = h; else if (h !== giri[giri.length - 1]) giri = [...giri, h].slice(-50); // cambiare data non aggiunge un passo
    cambio = false; try { sessionStorage.setItem('mammuth-giri', JSON.stringify(giri)); } catch { /* memoria non disponibile */ }
  }
  if (app) { addEventListener('hashchange', ordina); document.addEventListener('click', e => { cambio = !!e.target.closest?.('a[data-date]'); }, true); }
  // Le sezioni e le pagine di Altro non hanno la freccia; le altre sì. Dove la pagina ha già il suo ritorno, la freccia fa quello.
  const RADICI = ['scopri', 'cerca', 'mappa', 'calendario', 'salvate'];
  const suo = () => document.querySelector('#view .back');
  const interna = () => !app || !!suo() || !RADICI.includes(vista) || /^#cerca-(intorno|livello|in)-/.test(location.hash);
  const freccia = () => { indietro.hidden = !interna(); };
  indietro.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); cliccato = 0; const b = suo(); if (b) return b.click();
    const qui = location.href, vai = () => { if (app) location.hash = casa; else location.href = indietro.href; };
    if (app ? giri.length > 1 : document.referrer.startsWith(location.origin + '/') && history.length > 1) { history.back(); setTimeout(() => { if (location.href === qui) vai(); }, 500); } else vai();
  });

  function pagina(v, sezione = v) {
    // Un frammento che non corrisponde a nulla apre Scopri: si dice, e l'indirizzo torna vero.
    if (app && v === 'scopri' && location.hash === '#altro') { history.replaceState(history.state, '', '#scopri'); api.chiesto = true; }
    if (app && v === 'scopri' && !['', '#', '#scopri'].includes(location.hash)) { location.replace('#scopri'); toast(_t('tasto.pagina-non-disponibile-ti-abbiamo')); }
    vista = v; const nota = VOCI.some(x => x.id === sezione), qui = v === 'cerca' && location.hash === '#cerca-vicino' ? 'vicino' : nota ? sezione : app || PAGINE.concat(PONTE).some(x => x.id === v) ? 'altro' : ''; casa = RADICI.includes(sezione) ? sezione : 'scopri';
    VOCI.forEach((x, i) => { if (x.id === qui) voci[i].setAttribute('aria-current', v === qui || qui === 'vicino' ? 'page' : 'true'); else voci[i].removeAttribute('aria-current'); });
    attesa(false); conta(); freccia(); requestAnimationFrame(() => { posto(); freccia(); });
    if (ritorno) { const y = ritorno; ritorno = 0; requestAnimationFrame(() => scrollTo(0, y)); setTimeout(() => scrollTo(0, y), 60); }
  }

  /* ---- Altro: le pagine, l'aspetto e la lingua. Nell'app il foglio è quello degli strumenti; nelle pagine a sé lo disegna questo file. ---- */
  const righe = l => l.map(p => `<a class="st-b st-pagina" href="${app && !p.fuori && p.id !== 'lens' ? p.href.slice(1) : p.href}"${p.id === vista ? ' aria-current="page"' : ''}${p.fuori && !navigator.onLine ? ' aria-disabled="true"' : ''}>${icona(p.d)}<span>${p.nome}</span></a>`).join('');
  const gruppo = (nome, dentro) => `<div class="st-pref"><h3 id="st-pref-${nome.k.replace(/\W/g, '-')}">${nome}</h3><div class="st-scelte" role="radiogroup" aria-labelledby="st-pref-${nome.k.replace(/\W/g, '-')}">${dentro}</div></div>`;
  const altro = () => `<nav class="st-pagine" aria-label="${_t('tasto.sezioni')}">${righe(app ? PAGINE : [...PAGINE, ...PONTE])}</nav>
    ${gruppo(_tl('pagine.aspetto'), [['auto', 'pagine.automatico'], ['chiaro', 'pagine.chiaro'], ['scuro', 'pagine.scuro']].map(([k, n]) => `<button type="button" role="radio" id="st-aspetto-${k}" data-aspetto="${k}" aria-checked="${Tema.scelta === k}">${_t(n).replace(/<small>.*/, '')}</button>`).join(''))}
    ${gruppo(_tl('pagine.lingua'), Lingua.elenco().map(l => `<button type="button" role="radio" id="st-lingua-${l.c}" lang="${l.c}" data-lingua-scelta="${l.c}" aria-checked="${l.c === Lingua.codice}">${l.nome}</button>`).join(''))}`;
  let foglio = null;
  function chiudi() { if (!foglio) return; foglio.remove(); foglio = null; [...document.body.children].forEach(e => { e.inert = false; }); document.documentElement.removeAttribute('data-foglio'); voce('altro').focus({ preventScroll: true }); }
  function apri() {
    if (typeof Strumenti !== 'undefined') return Strumenti.apri('altro', {}, voce('altro')); if (app) return; // l'app sta ancora arrivando
    const nuovo = !foglio; if (nuovo) { foglio = document.createElement('div'); foglio.id = 'strumento'; document.body.append(foglio); [...document.body.children].forEach(e => { if (e !== foglio && !e.matches('script')) e.inert = true; }); document.documentElement.setAttribute('data-foglio', ''); }
    foglio.innerHTML = `<div class="st-velo" data-via></div><div class="st-foglio" role="dialog" aria-modal="true" aria-labelledby="st-t" data-id="altro"><div class="st-testa"><div><h2 id="st-t" tabindex="-1">${_t('belfort.altro')}</h2></div><button type="button" class="st-tondo" data-via aria-label="${_t('belfort.chiudi')}">${icona('<path d="M18 6 6 18M6 6l12 12"/>')}</button></div><div class="st-corpo">${altro()}</div></div>`;
    if (nuovo) foglio.querySelector('#st-t').focus({ preventScroll: true });
  }
  document.addEventListener('click', e => { if (e.target.closest?.('.st-pagina[aria-disabled]')) { e.preventDefault(); e.stopImmediatePropagation(); } else if (foglio && e.target.closest('[data-via],a[href^="/#"]')) chiudi(); }, true);
  addEventListener('keydown', e => { if (foglio && e.key === 'Escape') chiudi(); });
  Lingua.cambia(() => { if (!foglio) return; const f = document.activeElement?.id; apri(); document.getElementById(f)?.focus(); });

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
    qui = location.hash; scelta = ''; cliccato = 0;
    // Dopo il disegno della pagina e prima che si veda.
    if (app && torna && y) { let fatto; const vai = () => { if (!fatto) { fatto = true; scrollTo(0, y); } }; requestAnimationFrame(vai); setTimeout(vai, 30); }
  });

  nav.addEventListener('click', e => {
    const a = e.target.closest('[data-sezione]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (a.dataset.sezione === 'altro') return apri();
    if (a.getAttribute('aria-current') === 'page') { e.preventDefault(); scrollTo({ top: 0, behavior: fermo.matches ? 'auto' : 'smooth' }); return; }
    if (a.pathname === location.pathname && a.hash) scelta = a.hash; else attesa(true);
  });
  addEventListener('scroll', () => { if (qui === location.hash) punti[qui] = scrollY; }, { passive: true });

  /* ---- tastiera virtuale: mentre si scrive la barra lascia spazio, poi torna ---- */
  const vv = window.visualViewport, scrive = () => matchMedia('(pointer:coarse)').matches && document.activeElement?.matches('textarea,input:not([type=checkbox],[type=radio],[type=file],[type=date],[type=button])');
  let ristretto = false; const nascondi = si => nav.toggleAttribute('data-nascosto', !!si);
  document.addEventListener('focusin', () => { ristretto = false; nascondi(scrive()); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!scrive()) nascondi(false); }, 60));
  vv?.addEventListener('resize', () => { if (vv.scale > 1.01) return; const su = innerHeight - vv.height > 120; if (su) ristretto = true; else if (ristretto) { ristretto = false; nascondi(false); } });

  addEventListener('online', linea); addEventListener('offline', linea);
  addEventListener('storage', conta);
  document.addEventListener('click', e => { if (e.target.closest('[data-save],[data-savelist]')) setTimeout(conta); });
  addEventListener('pageshow', e => { if (e.persisted) attesa(false); });
  const api = { pagina, avvisa, altro, chiesto: false };
  if (app) { conta(); attesa(true); } else pagina(location.pathname.slice(1));
  linea();
  return api;
})();
