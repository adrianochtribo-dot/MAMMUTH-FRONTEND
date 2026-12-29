/* Apertura «Discover Castel Belfort»: foto, sfumature, navigazione e 12 strumenti Zanna, dal progetto approvato da Leonardo (29-12-2026).
   Sostituisce solo l'apertura di Scopri. Ogni strumento porta a una funzione vera dell'app; quello che non è attivo lo dice. */
(() => {
  const ICONE = {
    chiama: `<path d="M6.4 3.6c.7 0 2.5 2.9 2.3 3.7-.2.7-1.3 1.4-1.1 2.1.3 1.6 3.4 4.9 5 5.4.7.2 1.5-.9 2.2-1 .8-.1 3.7 1.5 3.7 2.2 0 1.4-1.7 2.7-3.2 2.6C9.7 18.1 6.1 11.9 5.8 6.3 5.7 4.9 5.6 3.6 6.4 3.6Z" /><path d="M14.8 4.6a6.4 6.4 0 0 1 4.4 4.4" /><path d="M14.8 7.9a3.1 3.1 0 0 1 2.1 2.1" />`,
    messaggi: `<path d="M12 4.2c4.6 0 8 2.8 8 6.4s-3.4 6.4-8 6.4c-.9 0-1.8-.1-2.6-.3L5 18.9l.8-3.1C4.7 14.4 4 12.6 4 10.6c0-3.6 3.4-6.4 8-6.4Z" /><circle cx="8.6" cy="10.6" r="1.05" fill="currentColor" stroke="none" /><circle cx="12" cy="10.6" r="1.05" fill="currentColor" stroke="none" /><circle cx="15.4" cy="10.6" r="1.05" fill="currentColor" stroke="none" />`,
    lens: `<path d="M8.6 8 9.8 5.7h4.4L15.4 8" /><rect x="3.4" y="8" width="17.2" height="11.2" rx="2" /><circle cx="12" cy="13.6" r="3.5" /><circle cx="12" cy="13.6" r="1.7" /><rect x="17.4" y="10" width="1.7" height="1.3" rx="0.3" /><path d="M5.4 10.6h1.6" />`,
    esplora: `<polygon fill="currentColor" fill-opacity="0.16" points="12,2 13.4,9.2 18,6 14.8,10.6 22,12 14.8,13.4 18,18 13.4,14.8 12,22 10.6,14.8 6,18 9.2,13.4 2,12 9.2,10.6 6,6 10.6,9.2" /><circle cx="12" cy="12" r="2.1" /><circle cx="12" cy="12" r="0.55" fill="currentColor" stroke="none" />`,
    musica: `<path d="M14.6 16.4V3.9c2.9 1 4.7 2.9 5.1 6.1-1.6-2-3.3-3-5.1-3.4" /><ellipse cx="10.8" cy="17.5" rx="3.9" ry="2.7" transform="rotate(-18 10.8 17.5)" />`,
    waitlist: `<rect x="3" y="6.4" width="18" height="11.6" rx="1.2" /><path d="M3.6 7.4 12 13.4l8.4-6" /><path d="M4 17.6l5.2-4.8M20 17.6l-5.2-4.8" />`,
    intorno: `<path d="M3.4 7.2 8.4 5.4v12.4l-5 1.8Z" /><path d="M8.4 5.4 13.6 7.2v12.4l-5.2-1.8" /><path d="M13.6 7.2l4.2-1.5v12.4l-4.2 1.5" /><path d="M16.4 13.4c-2.4-2.8-3.7-4.7-3.7-6.6a3.7 3.7 0 1 1 7.4 0c0 1.9-1.3 3.8-3.7 6.6Z" fill="currentColor" fill-opacity="0.14" /><circle cx="16.4" cy="6.8" r="1.4" />`,
    programma: `<path d="M12 6.4C10 4.9 6.9 4.7 4.1 5.4v13c2.8-.7 5.9-.5 7.9 1 2-1.5 5.1-1.7 7.9-1v-13c-2.8-.7-5.9-.5-7.9 1Z" /><path d="M12 6.4v13" /><path d="M6.4 8.9c1.5-.4 2.9-.3 4 .3M6.4 11.7c1.5-.4 2.9-.3 4 .3M6.4 14.5c1.5-.4 2.9-.3 4 .3" /><path d="M17.6 8.9c-1.5-.4-2.9-.3-4 .3M17.6 11.7c-1.5-.4-2.9-.3-4 .3M17.6 14.5c-1.5-.4-2.9-.3-4 .3" /><path d="M16.9 18.2v2.6l1.3-1 1.3 1v-2.6" />`,
    agenda: `<rect x="4" y="6" width="16" height="14" rx="2" /><path d="M4 10.2h16" /><path d="M8.4 4v3.4M15.6 4v3.4" /><rect x="7.2" y="13" width="1.9" height="1.9" rx="0.35" fill="currentColor" fill-opacity="0.55" stroke="none" /><rect x="10.4" y="13" width="1.9" height="1.9" rx="0.35" fill="currentColor" fill-opacity="0.55" stroke="none" /><rect x="13.6" y="13" width="1.9" height="1.9" rx="0.35" fill="currentColor" fill-opacity="0.55" stroke="none" /><rect x="7.2" y="16.4" width="1.9" height="1.9" rx="0.35" fill="currentColor" fill-opacity="0.55" stroke="none" /><rect x="10.4" y="16.4" width="1.9" height="1.9" rx="0.35" fill="currentColor" fill-opacity="0.55" stroke="none" /><rect x="13.6" y="16.4" width="1.9" height="1.9" rx="0.35" fill="currentColor" fill-opacity="0.55" stroke="none" />`,
    organizzatore: `<rect x="10.85" y="2.5" width="2.3" height="3.8" rx="0.7" transform="rotate(0 12 12)" fill="currentColor" fill-opacity="0.18" /><rect x="10.85" y="2.5" width="2.3" height="3.8" rx="0.7" transform="rotate(45 12 12)" fill="currentColor" fill-opacity="0.18" /><rect x="10.85" y="2.5" width="2.3" height="3.8" rx="0.7" transform="rotate(90 12 12)" fill="currentColor" fill-opacity="0.18" /><rect x="10.85" y="2.5" width="2.3" height="3.8" rx="0.7" transform="rotate(135 12 12)" fill="currentColor" fill-opacity="0.18" /><rect x="10.85" y="2.5" width="2.3" height="3.8" rx="0.7" transform="rotate(180 12 12)" fill="currentColor" fill-opacity="0.18" /><rect x="10.85" y="2.5" width="2.3" height="3.8" rx="0.7" transform="rotate(225 12 12)" fill="currentColor" fill-opacity="0.18" /><rect x="10.85" y="2.5" width="2.3" height="3.8" rx="0.7" transform="rotate(270 12 12)" fill="currentColor" fill-opacity="0.18" /><rect x="10.85" y="2.5" width="2.3" height="3.8" rx="0.7" transform="rotate(315 12 12)" fill="currentColor" fill-opacity="0.18" /><circle cx="12" cy="12" r="6.5" fill="currentColor" fill-opacity="0.14" /><circle cx="12" cy="12" r="3.1" />`,
    racconta: `<rect x="2.7" y="5.4" width="18.6" height="13.4" /><rect x="4" y="6.7" width="16" height="10.8" stroke-width="0.9" /><path fill="currentColor" stroke="none" d="M6.2 17.1v-4.7c0-2.2 1.6-3.8 3.9-4.1 1.6-.2 3 .3 4.1 1.1 1.1-.5 2.5 0 3 1.2.4 1 .2 2.3-.5 3.2l-.8 1 .1 2.3h-1.8l-.3-1.7h-2.7l-.2 1.7H9.2l-.2-1.7H7.7l-.2 1.7H6.2Z" /><path d="M8.1 10.4v4M10.1 9.7v4.5" stroke="var(--glass-solid)" stroke-width="0.8" opacity="0.6" /><path d="M16.7 14.2c1.3.8 2.6.1 2.8-1.3" stroke-width="1.35" /><circle cx="15.5" cy="10.5" r="0.45" fill="var(--glass-solid)" stroke="none" />`,
    ascolta: `<path d="M12 6.8v10.4" stroke-width="2.1" /><path d="M9 9a4.3 4.3 0 0 0 0 6M15 9a4.3 4.3 0 0 1 0 6" /><path d="M6.1 6.7a7.6 7.6 0 0 0 0 10.6M17.9 6.7a7.6 7.6 0 0 1 0 10.6" />`,
    altro: `<rect x="6.2" y="6.2" width="4.4" height="4.4" rx="1.2" /><rect x="13.4" y="6.2" width="4.4" height="4.4" rx="1.2" /><rect x="6.2" y="13.4" width="4.4" height="4.4" rx="1.2" /><rect x="13.4" y="13.4" width="4.4" height="4.4" rx="1.2" />`,
  };
  const CITTA = { Siena: _tl('belfort.siena'), Venezia: _tl('belfort.venezia'), Verona: _tl('belfort.verona'), Sanremo: _tl('belfort.sanremo'), Viareggio: _tl('belfort.viareggio'), Alba: _tl('belfort.alba'), Perugia: _tl('belfort.perugia'), Napoli: _tl('belfort.napoli') };
  const svg = (d, n = 18, w = 1.7) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const SEGNI = {
    luna: `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`,
    sole: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.070-14.930 1.410 1.410M17.660 17.660l1.410 1.410M2 12h2M20 12h2M6.340 17.660l-1.410 1.410M19.070 4.930l-1.410 1.410"/>`,
    lente: `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.300-4.300"/>`, chiudi: `<path d="M18 6 6 18M6 6l12 12"/>`, vai: `<path d="M5 12h14M12 5l7 7-7 7"/>`,
    play: `<path d="m6 3 14 9-14 9V3z"/>`, pausa: `<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>`,
  };
  const fuori = u => open(u, '_blank', 'noopener'), wa = t => fuori(apriWhatsApp(t)), a = h => { location.hash = h; }, scendi = q => document.querySelector(q)?.closest('section').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  const cerca = q => { const f = $('find'), i = $('q0'); if (!f || !i) return; i.value = q; f.requestSubmit(); };
  const st = { cerca: false, tool: null, rapido: false, foglio: false, parla: false, voce: null, scelta: 0 };
  const salvate = () => S.saved.length;

  const STRUMENTI = [
    ['chiama', _tl('belfort.chiama'), () => _t('belfort.il-numero-per-le-chiamate'), () => _t('belfort.scrivi-su-whatsapp'), () => wa(_t('belfort.ciao-mammuth-vorrei-essere-richiamato'))],
    ['messaggi', _tl('belfort.messaggi'), () => _t('belfort.scrivici-su-whatsapp-il-messaggio'), () => _t('belfort.scrivici'), () => wa(_t('belfort.ciao-mammuth'))],
    ['lens', _tl('belfort.mammuth-lens'), () => _t('belfort.inquadra-una-locandina-mammuth-legge'), () => _t('belfort.prova-lens'), () => { location.href = '/lens'; }],
    ['esplora', _tl('belfort.esplora'), () => _t('belfort.sagre-feste-religiose-e-tradizioni'), () => _t('belfort.esplora-le-feste'), () => a('#cerca')],
    ['musica', _tl('belfort.musica-live'), () => _t('belfort.le-feste-in-cui-la'), () => _t('belfort.cerca-musica'), () => cerca('musica')],
    ['waitlist', _tl('belfort.lista-d-attesa'), () => _t('belfort.la-lista-d-attesa-non'), () => _t('belfort.scrivici'), () => wa(_t('belfort.ciao-mammuth-vorrei-sapere-quando'))],
    ['intorno', _tl('belfort.intorno-a-te'), () => _t('belfort.le-feste-piu-vicine-con'), () => _t('belfort.cerca-vicino-a-me'), () => a('#cerca-vicino')],
    ['programma', _tl('app.programma'), () => _t('belfort.il-calendario-delle-feste-giorno'), () => _t('belfort.apri-il-calendario'), () => a('#calendario')],
    ['agenda', _tl('belfort.agenda'), () => salvate() ? _t('belfort.other', { n: salvate() }) : _t('belfort.nessuna-festa-salvata-per-ora'), () => _t('belfort.vai-alle-salvate'), () => a('#salvate')],
    ['organizzatore', _tl('belfort.organizzatore'), () => _t('belfort.pro-loco-comitati-parrocchie-e'), () => _t('app.proponi-una-festa'), () => a('#proponi')],
    ['racconta', _tl('belfort.racconta'), () => _t('belfort.hai-una-locandina-una-festa'), () => _t('belfort.racconta-con-lens'), () => { location.href = '/lens'; }],
    ['ascolta', _tl('belfort.ascolta'), () => st.parla ? _t('belfort.sto-leggendo-la-presentazione-di') : _t('belfort.ascolta-la-presentazione-di-castel'), () => st.parla ? _t('belfort.ferma-l-ascolto') : _t('belfort.ascolta-ora'), () => leggi()],
  ].map(([id, nome, testo, azione, fai]) => ({ id, nome, testo, azione, fai }));
  const PRIMI = ['lens', 'esplora', 'intorno', 'agenda'], di = id => STRUMENTI.find(t => t.id === id), nome = x => x.nome;

  const zanna = (id, attiva, n) => `<span class="cb-zanna"><svg viewBox="0 0 44 50" class="cb-forma${attiva ? ' attiva' : ''}" aria-hidden="true"><path class="f" d="M15 2.2C21 1.2 29.5 1.4 35.5 3.4 34.2 10 33.6 15.5 35.2 21.5 37 28.5 35.8 36.5 30.5 42.5 25.8 47.8 18.5 49.6 13.8 48.2 8.6 46.6 5.2 41.5 3.8 34.5 2.2 26.5 3 17.5 5.8 10.8 8 5.6 11 3 15 2.2Z"/><path class="l" d="M10.2 6.2C7.7 10.2 6.4 15.2 6.6 20.2"/></svg><span>${svg(ICONE[id], 21, 1.6)}</span>${n ? `<b aria-hidden="true">${n > 99 ? '99+' : n}</b>` : ''}</span>`;
  const tasto = (t, scritta) => { const on = st.tool === t.id, n = t.id === 'agenda' ? salvate() : 0; return `<button type="button" class="cb-t" data-cb-tool="${t.id}" aria-label="${nome(t)}${n ? `, ${n}` : ''}" aria-expanded="${on}" aria-haspopup="dialog">${zanna(t.id, on, n)}${on ? `<i aria-hidden="true"></i>` : ''}${scritta ? `<span class="cb-nome">${nome(t)}</span>` : `<span class="cb-suggerimento cb-vetro" aria-hidden="true">${nome(t)}</span>`}</button>`; };
  const pannello = () => { const t = st.tool && di(st.tool); return t ? `<div class="cb-pannello cb-vetro" role="dialog" aria-label="${nome(t)}"><div>${zanna(t.id, true)}<div><strong>${nome(t)}</strong><p>${t.testo()}</p></div><button type="button" class="cb-x" data-cb="via" aria-label="${_t('belfort.chiudi-pannello')}">${svg(SEGNI.chiudi, 17)}</button></div><div class="cb-az"><button type="button" class="cb-oro" data-cb="fai">${t.azione()}</button>${st.rapido ? `<button type="button" class="cb-bordo" data-cb="via">${_t('belfort.chiudi')}</button>` : ''}</div></div>` : ''; };
  const scuro = () => document.documentElement.dataset.tema === 'scuro';
  const comandi = () => `<div class="cb-vetro cb-lingua" role="group" aria-label="${_t('belfort.lingua')}">${Lingua.tasti().map(l => `<button type="button" data-cb-lang="${l.c}" lang="${l.c}" aria-label="${l.nome}" aria-pressed="${Lingua.codice === l.c}">${l.sigla}</button>`).join('')}</div>
    <button type="button" class="cb-vetro cb-tondo" data-cb="tema" aria-label="${scuro() ? _t('belfort.passa-al-tema-chiaro') : _t('belfort.passa-al-tema-scuro')}">${svg(scuro() ? SEGNI.sole : SEGNI.luna)}</button>
    ${st.cerca ? `<form class="cb-vetro cb-cerca" id="cb-cerca" role="search"><input type="search" id="cb-q" aria-label="${_t('app.cerca')}" placeholder="${_t('belfort.cerca-eventi-citta')}"><button class="cb-oro" aria-label="${_t('app.cerca')}">${svg(SEGNI.vai, 15, 2)}</button><button type="button" data-cb="nocerca" aria-label="${_t('belfort.chiudi-ricerca')}">${svg(SEGNI.chiudi, 15, 2)}</button></form>` : `<button type="button" class="cb-vetro cb-tondo" data-cb="cerca" aria-label="${_t('belfort.apri-ricerca')}">${svg(SEGNI.lente)}</button>`}`;
  const foglio = () => st.foglio ? `<div class="cb-foglio" data-cb="chiudifoglio"><div class="cb-vetro" role="dialog" aria-modal="true" aria-label="${_t('belfort.tutti-gli-strumenti')}"><div class="cb-testa"><p>${_t('belfort.strumenti')}</p><button type="button" class="cb-x" data-cb="chiudifoglio" aria-label="${_t('belfort.chiudi-strumenti')}">${svg(SEGNI.chiudi)}</button></div><div class="cb-griglia">${STRUMENTI.map(t => tasto(t, true)).join('')}</div></div></div>` : '';

  // Atlante vivente: una voce alla volta, con Luoghi, Tempi, Azione. I testi sono in atlante.js.
  const L = c => String(c), punti = l => `<ul>${l.map(x => `<li>${L(x)}</li>`).join('')}</ul>`;
  const atlante = () => { const v = ATLANTE[st.voce]; if (!v) return ''; const parte = (n, corpo) => `<section><h3>${L(n)}</h3>${corpo}</section>`;
    return `<div class="cb-atl" data-cb="via"><div class="cb-vetro" role="dialog" aria-labelledby="cb-atl-t" lang="${Lingua.tag}"><div class="cb-atl-testa"><div><h2 id="cb-atl-t" tabindex="-1">${v.nome}</h2><p class="cb-micro">${L(v.micro)}</p></div><button type="button" class="cb-x" data-cb="via" aria-label="${_t('belfort.chiudi-pannello')}">${svg(SEGNI.chiudi)}</button></div>
      <div class="cb-atl-corpo" tabindex="0" role="group" aria-labelledby="cb-atl-t"><p>${L(v.intro)}</p>${v.scala ? `<ol class="cb-scala">${v.scala.map(([k, n]) => `<li><span>${L(k)}</span>${L(n)}</li>`).join('')}</ol>` : ''}<div class="cb-parti">${parte(_t('app.luoghi'), punti(v.luoghi))}${parte(_t('belfort.tempi'), punti(v.tempi))}</div>${v.fonti.length ? `<p class="cb-fonti">${_t('belfort.fonti')}: ${v.fonti.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p>` : ''}</div>
      <section class="cb-atl-az"><h3>${_t('belfort.azione')}</h3><div class="cb-az">${v.azioni.map(([n, tipo], i) => `<button type="button" class="${i ? 'cb-bordo' : 'cb-oro'}" data-cb-azione="${i}">${tipo === 'ascolta' && st.parla ? (_t('belfort.ferma-l-ascolto')) : L(n)}</button>`).join('')}</div></section></div></div>`; };
  const PORTA = { vai: a, scendi, cerca, mappa: q => fuori(mapsLink(q)), sito: u => fuori(u), ascolta: () => leggi(), racconto: () => wa(_t('belfort.ciao-mammuth-ho-un-racconto')) };
  const vaiAzione = i => { const [, tipo, dove] = ATLANTE[st.voce].azioni[i]; if (tipo !== 'ascolta') { st.voce = null; aggiorna(); } PORTA[tipo](dove); if (tipo === 'ascolta') fuoco(`[data-cb-azione="${i}"]`); };
  // La dissolvenza ai bordi c'è solo dalla parte in cui restano voci da scorrere.
  const bordi = () => { const u = document.querySelector('.cb-nav ul'); if (!u) return; u.toggleAttribute('data-prima', u.scrollLeft > 4); u.toggleAttribute('data-dopo', u.scrollLeft < u.scrollWidth - u.clientWidth - 4); };

  const apertura = () => `<section class="cb" id="belfort" aria-label="${_t('belfort.scopri-castel-belfort')}"><div class="cb-scheda">
      <div class="cb-foto"><img src="/mammuth/belfort/castel-belfort.jpg" width="1680" height="1312" fetchpriority="high" alt="${_t('belfort.castel-belfort-a-spormaggiore-al')}"><i class="n1"></i><i class="n2"></i><i class="n3"></i><i class="n4"></i></div>
      <div class="cb-barra${st.cerca ? ' cercando' : ''}"><p>Castel Belfort<i aria-hidden="true"></i></p><div id="cb-comandi">${comandi()}</div></div>
      <nav class="cb-nav" aria-label="${_t('belfort.scopri-castel-belfort')}"><ul class="cb-vetro">${ATLANTE.map((v, i) => `<li><button type="button" data-cb-nav="${i}" aria-haspopup="dialog"><span>${v.nome}</span><small></small></button></li>`).join('')}</ul></nav><div id="cb-atlante"></div>
      <div class="cb-testo"><div><p class="cb-d">${_t('app.scopri')}</p><h1><span class="cb-sr">${_t('app.scopri')} </span>Castel Belfort</h1><p class="cb-tag" id="cb-tag"></p><p class="cb-data" id="cb-data"></p></div></div>
      <div class="cb-spazio"></div>
      <div class="cb-basso"><p class="cb-vetro">${_t('belfort.foto-leonardo-convertino')}</p><button type="button" class="cb-play" data-cb="ascolta"></button></div>
      <div class="cb-dock"><div class="cb-pan"></div><div class="cb-vetro" role="toolbar" aria-label="${_t('belfort.strumenti-scopri-castel-belfort')}">${STRUMENTI.map(t => tasto(t)).join('')}</div></div>
    </div><button type="button" class="cb-fuori" data-cb="via" aria-label="${_t('belfort.chiudi-pannello-strumento')}" tabindex="-1" hidden></button></section>
    <div class="cb-fascia" role="group" aria-label="${_t('belfort.citta-degli-eventi')}"><div>${Object.entries(CITTA).map(([c, n]) => `<button type="button" data-cb-citta="${c}">${n}</button>`).join('<i aria-hidden="true"></i>')}</div></div>
    <div class="cb-tel"><div class="cb-pan"></div><div class="cb-vetro" role="toolbar" aria-label="${_t('belfort.strumenti-scopri-castel-belfort')}">${PRIMI.map(id => tasto(di(id), true)).join('')}<button type="button" class="cb-t" data-cb="foglio" aria-label="${_t('belfort.altro-tutti-gli-strumenti')}" aria-haspopup="dialog">${zanna('altro')}<span class="cb-nome">${_t('belfort.altro')}</span></button></div></div><div id="cb-foglio"></div>`;

  // Aggiorna solo ciò che cambia, così il fuoco della tastiera e lo scorrimento restano dove sono.
  function aggiorna() {
    const r = $('belfort'); if (!r) return;
    $('cb-tag').textContent = _t('belfort.la-rocca-che-veglia-sulla');
    $('cb-data').textContent = `${_t('belfort.spormaggiore', { a: Lingua.data(new Date(2017, 7, 12), { day: 'numeric', month: 'long', year: 'numeric' }), b: Lingua.ora('17:40') })}`;
    document.querySelectorAll('[data-cb-nav]').forEach((b, i) => { b.classList.toggle('on', i === st.scelta); b.setAttribute('aria-expanded', i === st.voce); b.firstElementChild.textContent = ATLANTE[i].nome; b.lastElementChild.textContent = L(ATLANTE[i].micro); }); bordi();
    $('cb-atlante').innerHTML = atlante(); { const n = r.querySelector('.cb-nav'); r.style.setProperty('--cb-sotto', n.offsetTop + n.offsetHeight + 'px'); }
    const p = r.querySelector('.cb-play'); p.setAttribute('aria-pressed', st.parla); p.setAttribute('aria-label', st.parla ? _t('belfort.ferma-la-presentazione-di-castel') : _t('belfort.scopri-ascolta-la-presentazione-di'));
    p.innerHTML = `<span>${_t('app.scopri')}</span><span class="cb-vetro${st.parla ? ' parla' : ''}">${svg(st.parla ? SEGNI.pausa : SEGNI.play, 20)}</span>`;
    document.querySelectorAll('.cb-dock [data-cb-tool]').forEach(b => { b.outerHTML = tasto(di(b.dataset.cbTool)); });
    document.querySelectorAll('.cb-tel [data-cb-tool]').forEach(b => { b.outerHTML = tasto(di(b.dataset.cbTool), true); });
    document.querySelectorAll('.cb-pan').forEach(e => { e.innerHTML = pannello(); });
    r.querySelector('.cb-fuori').hidden = !st.tool && st.voce === null; $('cb-foglio').innerHTML = foglio(); r.querySelector('.cb-barra').classList.toggle('cercando', st.cerca); $('cb-comandi').innerHTML = comandi();
  }
  const fuoco = q => [...document.querySelectorAll(q)].find(e => e.offsetParent !== null)?.focus({ preventScroll: true });
  const vibra = n => { try { navigator.vibrate?.(n); } catch { /* non disponibile */ } };
  function apri(id, rapido = false) { vibra(rapido ? 18 : 10); st.foglio = false; st.voce = null; st.rapido = rapido; st.tool = st.tool === id && !rapido ? null : id; aggiorna(); st.tool ? fuoco('.cb-pannello .cb-oro') : fuoco(`[data-cb-tool=${id}]`); }
  function apriVoce(i) { vibra(10); const chiude = st.voce === i; st.tool = null; st.foglio = false; st.scelta = i; st.voce = chiude ? null : i; aggiorna(); const b = document.querySelector(`[data-cb-nav="${i}"]`), u = b.closest('ul'); u.scrollTo({ left: b.parentElement.offsetLeft - (u.clientWidth - b.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); chiude ? b.focus({ preventScroll: true }) : $('cb-atl-t').focus({ preventScroll: true }); }
  function chiudi() { if (st.voce !== null) { const i = st.voce; st.voce = null; aggiorna(); return document.querySelector(`[data-cb-nav="${i}"]`).focus({ preventScroll: true }); } const id = st.tool, f = st.foglio; if (!id && !f) return; st.tool = null; st.foglio = false; aggiorna(); fuoco(f ? '[data-cb=foglio]' : `[data-cb-tool=${id}]`); if (id && !document.activeElement?.dataset.cbTool) fuoco('[data-cb=foglio]'); }
  const zitto = () => { try { speechSynthesis.cancel(); } catch { /* voce non disponibile */ } st.parla = false; };
  function leggi() {
    if (st.parla) { zitto(); return aggiorna(); }
    if (!('speechSynthesis' in window)) return toast(_t('belfort.su-questo-dispositivo-la-lettura'));
    const u = new SpeechSynthesisUtterance(_t('belfort.scopri-castel-belfort-la-rocca'));
    u.lang = Lingua.tag; u.rate = .95; u.onend = u.onerror = () => { st.parla = false; aggiorna(); };
    speechSynthesis.cancel(); speechSynthesis.speak(u); st.parla = true; aggiorna();
  }

  const AZIONI = {
    tema: () => { Tema.scegli(scuro() ? 'chiaro' : 'scuro'); aggiorna(); fuoco('[data-cb=tema]'); },
    cerca: () => { st.cerca = true; aggiorna(); $('cb-q').focus(); }, nocerca: () => { st.cerca = false; aggiorna(); fuoco('[data-cb=cerca]'); },
    via: chiudi, foglio: () => { vibra(10); st.tool = null; st.voce = null; st.foglio = true; aggiorna(); fuoco('.cb-foglio [data-cb-tool]'); }, ascolta: () => { leggi(); fuoco('.cb-play'); },
    fai: () => { const t = di(st.tool); if (t.id !== 'ascolta') { st.tool = null; aggiorna(); } t.fai(); if (t.id === 'ascolta') fuoco('.cb-pannello .cb-oro'); },
  };
  let lungo, tenuto = false;
  document.addEventListener('click', e => {
    if (!$('belfort')) return;
    const b = e.target.closest('[data-cb],[data-cb-tool],[data-cb-nav],[data-cb-azione],[data-cb-lang],[data-cb-citta]'); if (!b) return;
    const d = b.dataset;
    if (d.cbTool) { if (tenuto) { tenuto = false; return; } return apri(d.cbTool); }
    if (d.cbNav) return apriVoce(+d.cbNav);
    if (d.cbAzione) return vaiAzione(+d.cbAzione);
    if (b.matches('.cb-atl') && b !== e.target) return;
    if (d.cbLang) { zitto(); return Lingua.scegli(d.cbLang).then(() => fuoco(`[data-cb-lang=${d.cbLang}]`), () => toast(_t('belfort.la-lingua-non-si-carica'))); }
    if (d.cbCitta) return cerca(String(CITTA[d.cbCitta]));
    if (d.cb === 'chiudifoglio') { if (b === e.target || b.matches('.cb-x')) chiudi(); return; }
    AZIONI[d.cb]?.();
  });
  document.addEventListener('submit', e => { if (e.target.id !== 'cb-cerca') return; e.preventDefault(); e.stopImmediatePropagation(); const q = $('cb-q').value.trim(); if (!q) return $('cb-q').focus(); st.cerca = false; cerca(q); }, true);
  // Pressione lunga o tasto destro: le azioni rapide dello strumento.
  document.addEventListener('pointerdown', e => { tenuto = false; const b = e.target.closest?.('[data-cb-tool]'); if (!b || e.button) return; clearTimeout(lungo); lungo = setTimeout(() => { apri(b.dataset.cbTool, true); tenuto = true; }, 520); });
  for (const n of ['pointerup', 'pointercancel', 'scroll']) addEventListener(n, () => clearTimeout(lungo), { passive: true, capture: true });
  // Il pulsante premuto viene ridisegnato durante la pressione lunga: il clic che segue non deve chiudere il pannello.
  addEventListener('pointerup', () => { if (tenuto) setTimeout(() => { tenuto = false; }, 60); });
  document.addEventListener('contextmenu', e => { const b = e.target.closest?.('[data-cb-tool]'); if (b) { e.preventDefault(); if (!tenuto) apri(b.dataset.cbTool, true); } });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (st.cerca && document.activeElement?.closest('#cb-cerca')) AZIONI.nocerca(); else chiudi(); }
    const f = e.key === 'Tab' && document.querySelector('.cb-foglio,.cb-atl'); if (!f) return;
    const l = [...f.querySelectorAll('button,a,[tabindex="0"]')], i = l.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === l.length - 1) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
  });
  addEventListener('hashchange', () => { zitto(); Object.assign(st, { voce: null, scelta: 0, tool: null, foglio: false, cerca: false }); });
  addEventListener('pagehide', zitto);
  addEventListener('resize', bordi);
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => aggiorna());

  // Il resto di Scopri resta quello dell'app: cambia solo l'apertura, e il claim passa sopra la ricerca.
  const prima = V.scopri;
  V.scopri = () => {
    const m = document.createElement('template'); m.innerHTML = prima();
    const vecchia = m.content.querySelector('.hero'), modulo = m.content.querySelector('#find'); if (!vecchia || !modulo) return m.innerHTML;
    const claim = vecchia.querySelector('.claim'), titolo = vecchia.querySelector('h1'), sotto = titolo.nextElementSibling, blocco = document.createElement('div');
    blocco.className = 'cb-intro'; blocco.innerHTML = `${claim.outerHTML}<h2>${titolo.innerHTML}</h2><p class="lead">${sotto.innerHTML}</p>`;
    modulo.before(blocco); vecchia.remove(); m.content.querySelector('.wrap>.credit')?.remove();
    for (const [t, id] of [[_t('app.destinazioni'), 'cb-destinazioni'], [_t('app.collezioni'), 'cb-collezioni'], [_t('app.per-nazione'), 'cb-nazioni']]) [...m.content.querySelectorAll('h2')].find(h => h.textContent === String(t))?.setAttribute('id', id);
    return apertura() + m.innerHTML;
  };
  // La navigazione dell'app torna visibile sui computer quando il dock della landing è uscito dallo schermo.
  let oss; const disegna = draw;
  draw = top => { disegna(top); oss?.disconnect(); delete document.body.dataset.cbVia; const d = document.querySelector('.cb-dock'); if (!d) return; aggiorna(); document.querySelector('.cb-nav ul').addEventListener('scroll', bordi, { passive: true }); oss = new IntersectionObserver(l => { document.body.toggleAttribute('data-cb-via', !l[l.length - 1].isIntersecting); }); oss.observe($('belfort')); };
  // Su rete lenta i dati possono arrivare prima di questo file.
  if (Object.keys(S.terr).length) draw();
})();
