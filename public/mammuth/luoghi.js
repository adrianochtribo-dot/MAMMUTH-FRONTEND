/* Ricerca per luogo: un campo solo per posti e feste, raggio in chilometri, filtri, «Vicino a me».
   Indirizzi: #cerca, #cerca-vicino, #cerca-intorno-<luogo>, #cerca-livello-<territorio>, #cerca-in-<territorio>.
   La posizione si chiede solo al tocco, resta nella memoria della pagina e non finisce mai nell'indirizzo o nelle ricerche recenti. */
const Luoghi = (() => {
  const RAGGI = [10, 25, 50, 100], PULITO = { q: '', when: 'sempre', kind: 'tutte', scope: 'mondo', free: false, sure: false, faith: '', cal: '', order: 'data' };
  const TIPI = [['tutte', 'Tutti i tipi'], ['sagra', 'Sagre'], ['religiosa', 'Feste religiose'], ['tradizione', 'Tradizioni'], ['mercatino', 'Mercatini di tradizione']];
  Object.assign(S, { invio: false, raggio: 25, ordv: 'distanza', altri: false });
  let io = null, segnale = ''; // segnale: '', cerco, negata, assente

  /* ---- file che si scaricano solo quando servono ---- */
  const ARCHIVIO = {};
  const prendi = nome => {
    const f = ARCHIVIO[nome] ??= { stato: 'attesa' };
    if (!f.chiesto) { f.chiesto = true; load(`/mammuth/geo/${nome}.json`).then(x => { f.dati = nome === 'punti' ? preparaPunti(x) : x; f.stato = 'pronto'; }, () => { f.stato = 'errore'; }).then(() => nome.startsWith('mapp') ? mappa() : ridisegna()); }
    return f.dati;
  };
  const guasto = nome => ARCHIVIO[nome]?.stato === 'errore';
  const riprova = () => { for (const k in ARCHIVIO) if (guasto(k)) delete ARCHIVIO[k]; ridisegna(); };
  const preparaPunti = x => [
    ...x.it.map(([nome, prov, lat, lon, istat]) => ({ id: 'c' + istat, nome, dove: `Comune, ${prov}`, cc: 'it', lat, lon, nodo: S.terre['it-' + istat] ? 'it-' + istat : '' })),
    ...x.mondo.map(([nome, cc, lat, lon, id, altro]) => ({ id: 'g' + id, nome, dove: `Città, ${country(cc)?.name || cc.toUpperCase()}`, cc, lat, lon, altro }))
  ].map(p => ({ ...p, n: ` ${norm(p.nome)}${p.altro ? ' | ' + norm(p.altro) : ''}` }));

  /* ---- distanze in linea d'aria ---- */
  const RAD = Math.PI / 180;
  const km = (a, b) => 12742 * Math.asin(Math.sqrt(Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2));
  const posto = (t, place) => { const ll = place && t.places[place]?.ll || prendi('coordinate')?.[nodeOf(t)]; return ll && { lat: ll[0], lon: ll[1], circa: ll[2] }; };
  // Per isole e distretti interi si misura dal centro principale: la distanza è «circa».
  const quanto = (d, circa) => circa ? `circa ${Math.max(1, Math.round(d)).toLocaleString('it-IT')} km` : d < 1 ? 'meno di 1 km' : `${Math.round(d).toLocaleString('it-IT')} km`;
  const punto = id => {
    const n = S.terre[id], ll = n && prendi('coordinate')?.[id];
    if (n) return ll ? { id, nome: n.nome, cc: n.cc, lat: ll[0], lon: ll[1] } : null;
    return prendi('punti')?.find(p => p.id === id) || null;
  };
  const zona = () => io && prendi('punti')?.reduce((m, p) => { const d = Math.abs(p.lat - io.lat) + Math.abs(p.lon - io.lon) > 1.5 ? 1e9 : km(io, p); return d < m.d ? { d, p } : m; }, { d: 40 }).p;

  /* ---- dove si sta cercando ---- */
  const contesto = () => {
    const h = decodeURIComponent(location.hash.slice(1)), [, k, id] = h.match(/^cerca-(vicino|intorno|livello|in)(?:-(.+))?$/) || [];
    if (k === 'vicino') return { k, p: io };
    if (k === 'intorno') return { k, id, p: punto(id) };
    if (k) return { k, id, terra: id === 'mondo' ? { id, nome: 'Tutto il mondo' } : S.terre[id] || (c => c && { id, nome: c.name, cc: c.cc, nazione: true })(country(id)) };
    return { k: 'campo' };
  };
  const sotto = x => x.id === 'mondo' ? dests() : x.nazione ? destsOf(x.cc) : underOf(x.id);
  const figli = x => x.id === 'mondo' ? covered().map(c => ({ id: c.cc, nome: c.name, cc: c.cc, nazione: true })) : kidsOf(x.id);
  const feste = l => l.flatMap(t => t.traditions).length;
  const conta = n => count(n, 'festa', 'feste');
  const titolo = x => x.tipo === 'provincia' && x.cc === 'it' && !/Adige|Sulcis|Gallura|Verbano/.test(x.nome) ? `Provincia di ${x.nome}` : x.nome;
  const strada = x => x.id === 'mondo' ? [] : [['#cerca-livello-mondo', 'Mondo'], ...(x.nazione ? [] : [[`#cerca-livello-${x.cc}`, country(x.cc).name], ...upOf(x.id).slice(1).reverse().map(n => [`#cerca-livello-${n.id}`, n.nome])])];

  /* ---- risultati: la ricerca per testo e filtri resta quella dell'app, qui si aggiungono luogo e distanza ---- */
  const base = matches;
  const con = (stato, f) => { const prima = Object.fromEntries(Object.keys(stato).map(k => [k, S[k]])); Object.assign(S, stato); try { return f(); } finally { Object.assign(S, prima); } };
  const trova = (stato = {}) => con({ scope: 'mondo', ...stato }, () => once(base()));
  const misura = (l, p) => l.map(e => { const q = posto(e.terr, e.place); return q ? { e, d: km(p, q), circa: q.circa } : null; }).filter(Boolean);
  const filtrati = () => ['when', 'kind', 'faith', 'cal'].filter(k => S[k] !== PULITO[k]).length + (S.free ? 1 : 0) + (S.sure ? 1 : 0);
  // Il conteggio «entro 25 km» accanto a un luogo non dipende dai filtri aperti altrove.
  let libere; const intorno = p => misura(libere ??= trova(PULITO), p).filter(x => x.d <= 25).length;

  const scheda = ({ e, d, circa }) => d === undefined ? card(e) : card(e).replace('</p>', ` · <b class="km">${quanto(d, circa)}</b></p>`);
  const elenco = (l, k) => { const n = S.more[k] || PAGE; return `<div class="grid" id="grid-${k}">${l.slice(0, n).map(scheda).join('')}</div>${l.length > n ? `<button class="btn alt next" data-next="${k}">Mostra altre ${Math.min(PAGE, l.length - n)} di ${l.length - n}</button>` : ''}`; };
  const gruppi = l => {
    const date = l.filter(x => x.e.start), attesa = l.filter(x => !x.e.start);
    return `${date.length ? `<h2 class="wait">${S.when === 'passate' ? 'Edizioni passate' : 'Con una data'}</h2>${elenco(date, 'date')}` : ''}${attesa.length ? `<h2 class="wait">In attesa del programma</h2><p class="note">Vedi il periodo abituale. La data compare quando la pubblica una fonte locale.</p>${elenco(attesa, 'attesa')}` : ''}`;
  };
  const quante = (l, dove = '') => { const n = l.filter(x => x.e.start).length; return `<p class="count conta"><span>${conta(l.length)}${dove}</span>${S.when === 'passate' ? '' : `<span>${n || 'nessuna'} con data</span>`}</p>`; };
  const mancante = `<a class="btn alt" href="#proponi">Proponi una festa</a>`, togli = '<button class="btn" id="clear" data-clear="1">Togli i filtri</button>';

  function vicine(p) {
    const tutte = misura(trova({ q: '' }), p), l = tutte.filter(x => x.d <= S.raggio);
    if (S.ordv === 'distanza') { l.sort((a, b) => a.d - b.d); } else if (S.ordv === 'nome') l.sort((a, b) => trad(a.e).name.localeCompare(trad(b.e).name, 'it'));
    return { l, tutte };
  }
  function risultatiVicini(p) {
    const { l, tutte } = vicine(p), fuori = destsOf(p.cc || zona()?.cc).filter(t => !posto(t)).length;
    const nota = fuori ? `<p class="note">${fuori === 1 ? 'Un luogo del catalogo in questa nazione non ha' : `${fuori} luoghi del catalogo in questa nazione non hanno`} ancora una posizione verificata: ${fuori === 1 ? 'resta fuori' : 'restano fuori'} dalle distanze.</p>` : '';
    if (l.length) return quante(l, ` entro ${S.raggio} km`) + gruppi(l) + nota;
    const prima = tutte.slice().sort((a, b) => a.d - b.d)[0], largo = prima && RAGGI.find(r => r >= prima.d), filtri = filtrati();
    const testo = filtri ? 'Con questi filtri non c’è nulla in zona. Prova a toglierli o ad allargare il raggio.' : largo ? `La più vicina è a ${quanto(prima.d, prima.circa)}, a ${esc(prima.e.terr.name)}.` : 'Qui il catalogo è ancora vuoto. Non significa che non ci siano feste.';
    const date = tutte.filter(x => x.e.start && x.e.state !== 'conclusa').sort((a, b) => a.d - b.d).slice(0, 3);
    return `<div class="empty"><h2>Nessuna festa entro ${S.raggio} km</h2><p>${testo}</p><div class="row">${filtri ? togli : ''}${largo && largo > S.raggio ? `<button class="btn${filtri ? ' alt' : ''}" data-raggio="${largo}">Allarga a ${largo} km</button>` : ''}<a class="btn alt" href="#cerca" data-altro>Cerca un altro luogo</a>${mancante}</div></div>${date.length ? `<h2 class="wait">Le più vicine con data</h2><div class="grid">${date.map(scheda).join('')}</div>` : ''}${nota}`;
  }

  /* ---- righe ---- */
  const FRECCIA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
  const riga = (href, a, b, c = '', dati = '') => `<li><a class="riga" href="${esc(href)}"${dati}><span><strong>${a}</strong><small>${esc(b)}</small></span><em>${esc(c)}</em>${FRECCIA}</a></li>`;
  const righe = l => `<ul class="righe">${l.join('')}</ul>`;
  const rigaPunto = p => { const n = intorno(p); return riga(`#cerca-intorno-${p.id}`, `Cerca intorno a ${esc(p.nome)}`, `${n ? conta(n) : 'Nessuna festa'} entro 25 km`, '', ' data-km="25"'); };
  // In grassetto le lettere già scritte, anche quando nel nome c'è un accento.
  const segna = (nome, w) => {
    for (let i = 0; i < nome.length; i++) if ((!i || /[^\p{L}\p{N}]/u.test(nome[i - 1])) && norm(nome.slice(i)).startsWith(w)) for (let j = i + 1; j <= nome.length; j++) if (norm(nome.slice(i, j)) === w) return `<span class="puro">${esc(nome.slice(0, i))}<b>${esc(nome.slice(i, j))}</b>${esc(nome.slice(j))}</span>`;
    return `<span class="puro">${esc(nome)}</span>`;
  };

  /* ---- mentre si scrive ---- */
  function luoghi(w) {
    const cr = Ricerca.criterio(w), l = [], voto = (nome, altri = []) => {
      const n = norm(nome); if (n === w) return 0; if (n.startsWith(w)) return 1; if (` ${n}`.includes(` ${w}`)) return 2;
      if (altri.some(a => norm(a).startsWith(w))) return 1.5; return w.length > 3 && cr.nota && cr.prova(` ${n} `, []) ? 1.6 : 9;
    };
    const metti = (v, x) => v < 9 && l.push({ v, ...x });
    S.countries.forEach(c => { const t = destsOf(c.cc); metti(voto(c.name, w.length > 2 ? Ricerca.nazione(c.cc) : []) + (t.length ? 0 : .4), { nome: c.name, href: t.length ? `#cerca-livello-${c.cc}` : `#paese-${c.cc}`, tipo: c.dip ? 'Territorio' : 'Nazione', n: t.length ? conta(feste(t)) : 'Ancora da censire' }); });
    Object.values(S.terre).forEach(n => { const t = S.terr[n.dest], u = underOf(n.id), su = upOf(n.id).slice(1).map(x => x.nome); metti(voto(n.nome, Object.values(t?.names || {})) + (u.length ? .1 : .45), { nome: n.nome, href: kidsOf(n.id).length ? `#cerca-livello-${n.id}` : nodeHref(n), tipo: [kindOf(n), ...su.slice(0, 2), n.cc === 'it' ? '' : country(n.cc).name].filter(Boolean).join(', '), n: u.length ? conta(feste(u)) : '', id: n.id }); });
    // Una borgata può stare sia tra le frazioni sia tra i luoghi delle feste: si mostra una volta, con la pagina che ha le feste.
    dests().forEach(t => Object.entries(t.places).forEach(([k, p]) => { const nome = p.name.split(',')[0]; if (nome === t.name || nome === 'Centro' || voto(nome) > 8) return; const i = l.findIndex(x => x.nome === nome && S.terre[x.id]?.padre === nodeOf(t)); if (i >= 0) l.splice(i, 1); metti(voto(nome) + .2, { nome, href: `#luogo-${t.id}-${k}`, tipo: `${i >= 0 ? 'Frazione di' : 'Luogo a'} ${t.name}`, n: '' }); }));
    (prendi('punti') || []).forEach((p, i) => { if (!p.n.includes(' ' + w) || p.nodo) return; metti(voto(p.nome, p.altro ? [p.altro] : []) + .3 + i / 1e5, { nome: p.nome, href: `#cerca-intorno-${p.id}`, tipo: p.dove, n: '', id: p.id, p }); });
    const visti = new Set(), nomi = [];
    return l.sort((a, b) => a.v - b.v).filter(x => {
      if (visti.has(x.href)) return false; visti.add(x.href);
      // Una città del catalogo mondiale già presente tra i luoghi di Mammuth non si ripete.
      const q = x.p || x.id && prendi('coordinate')?.[x.id]; if (q) { const c = x.p || { lat: q[0], lon: q[1] }; if (nomi.some(y => km(y, c) < 12 && x.p)) return false; nomi.push(c); } return true;
    }).slice(0, 5);
  }
  function scrivi() {
    const w = norm(S.q.trim()); if (w.length < 2) return '<p class="note">Scrivi almeno due lettere.</p>';
    const l = luoghi(w), lontana = e => [trad(e).name, e.terr.name].some(n => ` ${norm(n)}`.includes(` ${w}`)) ? 0 : 1, f = trova({ ...PULITO, q: S.q }).sort((a, b) => lontana(a) - lontana(b)), hint = S.hint, primo = l.find(x => x.id && (x.p || punto(x.id))), p = primo && !primo.p && punto(primo.id);
    const attesa = !prendi('punti') && !guasto('punti');
    if (!l.length && !f.length) return attesa ? '<p class="note" role="status">Cerco tra i comuni…</p>' : `<div class="empty"><h2>Nessun risultato per «${esc(S.q.trim())}»</h2><p>Controlla come è scritto, oppure prova con il comune più vicino.</p>${guasto('punti') ? avvisoGuasto : ''}<div class="row">${mancante}</div></div>`;
    return `<p class="solo" role="status">${count(l.length, 'luogo', 'luoghi')}, ${conta(f.length)}</p>${l.length ? `<h2 class="gruppo">Luoghi</h2>${righe(l.map(x => x.p ? riga(x.href, segna(x.nome, w), x.tipo, 'Cerca intorno', ' data-km="25"') : riga(x.href, segna(x.nome, w), x.tipo, x.n)))}${p ? `<div class="intorno">${righe([rigaPunto(p)])}</div>` : ''}` : ''}${guasto('punti') ? avvisoGuasto : ''}
      ${f.length ? `<h2 class="gruppo">Feste</h2>${hintLine(hint)}${righe(f.slice(0, 6).map(e => riga('#' + page(e), segna(trad(e).name, w), `${e.terr.name}, ${e.start ? fmt(e.start, { day: 'numeric', month: 'long', year: 'numeric' }) : 'in attesa del programma'}`)))}${f.length > 6 ? `<button type="button" class="btn alt next" data-mostra id="mostra">Mostra tutte le ${f.length} feste</button>` : ''}` : ''}`;
  }
  const avvisoGuasto = '<p class="note">L’elenco completo dei comuni non si carica. <button type="button" class="more" data-riprova>Riprova</button></p>';

  /* ---- avvio, posizione negata, livelli ---- */
  const POSIZIONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4 4 11l7 2 2 7z"/></svg>';
  const vicinoBtn = () => `<button type="button" class="vicino" id="vicino" data-io${segnale === 'cerco' ? ' aria-busy="true"' : ''}>${POSIZIONE}<span><strong>${segnale === 'cerco' ? 'Cerco la posizione…' : 'Vicino a me'}</strong><small>Usa la posizione adesso. Resta sul dispositivo.</small></span></button>`;
  const recenti = () => store.get('cerche', []).filter(r => r && r.n && (r.q || /^#cerca-(intorno|in)-/.test(r.h || '')));
  const ricorda = r => { const l = recenti(); if (JSON.stringify(l[0]) !== JSON.stringify(r)) store.set('cerche', [r, ...l.filter(x => x.n !== r.n)].slice(0, 5)); };
  function avvio() {
    const r = recenti(), top = covered().map(c => ({ c, n: feste(destsOf(c.cc)), l: destsOf(c.cc).length })).sort((a, b) => b.n - a.n).slice(0, 3);
    return `${segnale === 'negata' || segnale === 'assente' ? negata() : vicinoBtn()}
      ${r.length ? `<div class="head"><h2 class="gruppo">Ricerche recenti</h2><button type="button" class="more" data-scorda id="scorda">Cancella</button></div>${righe(r.map(x => riga(x.q ? '#cerca' : x.h, esc(x.n), x.d, '', x.q ? ` data-q="${esc(x.q)}"` : '')))}` : ''}
      <h2 class="gruppo">Esplora per luogo</h2>${righe([...top.map(({ c, n, l }) => riga(`#cerca-livello-${c.cc}`, esc(c.name), count(l, 'località', 'località'), conta(n))), riga('#cerca-livello-mondo', 'Tutto il mondo', `${covered().length} nazioni e territori`, conta(feste(dests())))])}`;
  }
  function negata() {
    const l = prendi('coordinate') ? ['it-059011', 'it-059027', 'it-052032', 'it-027042'].map(id => S.terre[id] && punto(id)).filter(Boolean).map(p => [p, intorno(p)]).filter(x => x[1]).slice(0, 3) : [];
    return `<div class="alert" id="negata" role="alert" tabindex="-1"><p><strong>Posizione non disponibile</strong></p><p>Scrivi un comune: la ricerca funziona allo stesso modo.${segnale === 'negata' ? ' Per usare la posizione, consentila a questo sito nelle impostazioni del browser.' : ''}</p><button type="button" class="more" data-io id="ancora">Riprova</button></div>${l.length ? `<h2 class="gruppo">Punti di partenza</h2>${righe(l.map(([p]) => rigaPunto(p)))}` : ''}`;
  }
  function livello(x) {
    const u = sotto(x), l = figli(x).map(n => ({ n, k: feste(sotto(n)) })), pieni = l.filter(y => y.k), vuoti = l.filter(y => !y.k), una = S.terr[x.dest];
    const r = ({ n, k }) => riga(n.nazione || kidsOf(n.id).length ? `#cerca-livello-${n.id}` : nodeHref(n), esc(titolo(n)), n.nazione ? count(sotto(n).length, 'località', 'località') : kindOf(n), k ? conta(k) : 'Da censire');
    return `<div class="wrap pad cerca">${crumbs([['#cerca', 'Cerca'], ...strada(x), [null, x.nome]])}<h1>${esc(titolo(x))}</h1><p class="lead">${feste(u) ? `${conta(feste(u))} in ${count(u.length, 'località', 'località')}` : 'Ancora da censire.'}</p>${feste(u) ? `<div class="row"><a class="btn" id="qui" href="#cerca-in-${x.id}">Vedi tutte le feste</a></div>` : ''}
      ${una && pieni.length ? righe([riga(`#meta-${una.id}`, esc(una.name), 'La pagina del luogo', conta(una.traditions.length))]) : ''}${pieni.length ? righe(pieni.map(r)) : ''}${vuoti.length ? `<details class="vuoti"><summary>${vuoti.length === 1 ? 'Mostra l’altro territorio, ancora da censire' : `Mostra gli altri ${vuoti.length} territori, ancora da censire`}</summary>${righe(vuoti.map(r))}</details>` : ''}</div>`;
  }

  /* ---- filtri ---- */
  const filtri = vicinanza => { const altri = ['faith', 'cal'].filter(k => S[k]).length + (S.free ? 1 : 0) + (S.sure ? 1 : 0); return `<div class="filtri" role="group" aria-label="Filtri"><select id="when" aria-label="Quando">${options(QUANDO.map(([k, l]) => [k, k === 'sempre' ? 'Qualsiasi data' : l]), S.when)}</select><select id="tipofesta" aria-label="Tipo di festa">${options(TIPI, S.kind)}</select><button type="button" data-altri id="piu" aria-expanded="${S.altri}" aria-controls="altri">Altri filtri<b${altri ? '' : ' hidden'}>${altri || ''}</b></button><button type="button" class="more" id="azzera" data-azzera${filtrati() ? '' : ' hidden'}>Togli i filtri</button></div>
      <div id="datebox"${S.when === 'data' ? '' : ' hidden'}><label for="onday">Giorno</label><input id="onday" type="date" value="${esc(S.date)}"></div>
      <div id="altri"${S.altri ? '' : ' hidden'}><div class="filters"><div><label for="faith">Comunità</label><select id="faith">${options([['', 'Tutte'], ...Object.entries(FEDI).map(([k, l]) => [k, dests().some(t => t.traditions.some(x => (x.facets || []).some(f => f.f === k))) ? l : l + ', nessuna ancora'])], S.faith)}</select></div><div><label for="cal">Calendario</label><select id="cal">${options([['', 'Tutti'], ...Object.entries(CALENDARI)], S.cal)}</select></div>
      <div><label for="${vicinanza ? 'ordv' : 'order'}">Ordine</label><select id="${vicinanza ? 'ordv' : 'order'}">${options([...(vicinanza ? [['distanza', 'Dal più vicino']] : []), ['data', 'Per data'], ['nome', 'Per nome']], vicinanza ? S.ordv : S.order)}</select></div></div><div class="chips"><button type="button" data-flag="free" id="f-free" aria-pressed="${S.free}">Gratis</button><button type="button" data-flag="sure" id="f-sure" aria-pressed="${S.sure}">Data confermata</button></div></div>`; };
  // I filtri in uso si riconoscono anche a pannello chiuso.
  const accendi = () => {
    for (const [id, k] of [['when', 'when'], ['tipofesta', 'kind']]) $(id)?.classList.toggle('attivo', S[k] !== PULITO[k]);
    const b = $('piu')?.querySelector('b'), n = ['faith', 'cal'].filter(k => S[k]).length + (S.free ? 1 : 0) + (S.sure ? 1 : 0); if (b) { b.hidden = !n; b.textContent = n || ''; } if ($('azzera')) $('azzera').hidden = !filtrati();
  };

  /* ---- mappa del raggio, solo dove c'è spazio accanto all'elenco ---- */
  const largo = matchMedia('(min-width:1000px)'), L = 520, A = 560, R = 236;
  function mappa() {
    const m = $('mapparaggio'), c = contesto(); accendi(); if (!m || !c.p || !largo.matches) return;
    const p = c.p, k = R / S.raggio, cos = Math.cos(p.lat * RAD), X = lon => L / 2 + (lon - p.lon) * cos * 111.32 * k, Y = lat => A / 2 - (lat - p.lat) * 110.57 * k;
    const dLon = L / 2 / (cos * 111.32 * k), dLat = A / 2 / (110.57 * k), celle = prendi('mappe') || {}, paesi = new Set();
    for (let y = Math.floor((p.lat - dLat) / 5); y <= Math.floor((p.lat + dLat) / 5); y++) for (let x = Math.floor((p.lon - dLon) / 5); x <= Math.floor((p.lon + dLon) / 5); x++) (celle[`${y}_${x}`] || []).forEach(cc => paesi.add(cc));
    let forme = ''; const disegnati = new Set();
    paesi.forEach(cc => (prendi(`mappa-${cc}`) || []).forEach(r => {
      let x = r[0], y = r[1], d = '', x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const passo = () => { const a = X(x / 1000), b = Y(y / 1000); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); d += `${d ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`; };
      passo(); for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; passo(); }
      if (x1 > 0 && x0 < L && y1 > 0 && y0 < A) disegnati.add(cc === 'it') && (forme += `<path class="shape" d="${d}Z"/>`);
    }));
    const per = new Map(); vicine(p).l.forEach(({ e, d }) => { const q = posto(e.terr, e.place), o = per.get(e.terr.id) || { t: e.terr, x: X(q.lon), y: Y(q.lat), n: 0, d }; o.n++; per.set(e.terr.id, o); });
    let pin = [...per.values()].map(o => ({ ...o, in: [o] })).sort((a, b) => a.d - b.d);
    // Luoghi troppo vicini per due segnaposto: uno solo, che avvicina la mappa. Al raggio minimo si scostano.
    if (S.raggio > RAGGI[0]) for (let i = 0; i < pin.length; i++) for (let j = pin.length - 1; j > i; j--) if (Math.hypot(pin[i].x - pin[j].x, pin[i].y - pin[j].y) < 40) { pin[i].in.push(...pin[j].in); pin[i].n += pin[j].n; pin.splice(j, 1); }
    for (let g = 0; g < 16; g++) pin.forEach((a, i) => pin.slice(i + 1).forEach(b => { const x = b.x - a.x || 1, y = b.y - a.y, h = Math.hypot(x, y), s = (40 - h) / 2; if (s > 0) { a.x -= x / h * s; a.y -= y / h * s; b.x += x / h * s; b.y += y / h * s; } }));
    pin.forEach(a => { a.x = Math.max(22, Math.min(L - 22, a.x)); a.y = Math.max(22, Math.min(A - 22, a.y)); });
    const presi = pin.map(a => [a.x - 20, a.y - 20, a.x + 20, a.y + 20]), nomi = [], scritta = (n, x, y, forte) => { const w = n.length * 7 + 6, z = [[x, y + 32], [x, y - 24], [x + 24 + w / 2, y + 4], [x - 24 - w / 2, y + 4]].find(([a, b]) => a - w / 2 > 4 && a + w / 2 < L - 4 && b > 16 && b < A - 8 && !presi.some(q => a - w / 2 < q[2] && a + w / 2 > q[0] && b - 13 < q[3] && b + 4 > q[1])); if (z) { presi.push([z[0] - w / 2, z[1] - 13, z[0] + w / 2, z[1] + 4]); nomi.push(`<text class="nome${forte ? ' forte' : ''}" x="${z[0].toFixed(1)}" y="${z[1].toFixed(1)}">${esc(n)}</text>`); } };
    presi.push([L / 2 - 10, A / 2 - 10, L / 2 + 10, A / 2 + 10]);
    pin.filter(a => a.in.length === 1).forEach(a => scritta(a.t.name, a.x, a.y, true));
    let altri = 0; for (const q of prendi('punti') || []) { if (altri > 9) break; if (km(p, q) < S.raggio * .95 && ![...per.values()].some(o => o.t.name === q.nome)) { const n = nomi.length; scritta(q.nome, X(q.lon), Y(q.lat) - 28); if (nomi.length > n) altri++; } }
    m.innerHTML = `<svg viewBox="0 0 ${L} ${A}" role="group" aria-label="Mappa delle feste entro ${S.raggio} km">${forme}<circle class="raggio" cx="${L / 2}" cy="${A / 2}" r="${R}"/>${nomi.join('')}<circle class="centro" cx="${L / 2}" cy="${A / 2}" r="6"/>${pin.map(a => { const uno = a.in.length === 1; return `<a class="pin" href="${uno ? `#meta-${a.t.id}` : `#cerca-intorno-${nodeOf(a.t)}`}"${uno ? '' : ` data-km="${RAGGI[RAGGI.indexOf(S.raggio) - 1]}"`} aria-label="${esc(uno ? `${a.t.name}, ${conta(a.n)}` : `${a.in.map(o => o.t.name).join(', ')}: ${conta(a.n)}. Avvicina la mappa`)}"><circle class="touch" cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="22"/><circle cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="16"/><text x="${a.x.toFixed(1)}" y="${(a.y + 5).toFixed(1)}">${a.n}</text></a>`; }).join('')}</svg><p class="note">${disegnati.size ? 'Confini: ' : ''}${[disegnati.has(true) && 'ISTAT, elaborazione Openpolis, CC BY 4.0', disegnati.has(false) && 'Natural Earth, pubblico dominio'].filter(Boolean).join('; ')}</p>`;
  }

  /* ---- pagine ---- */
  const FONTI = '<p class="note fonti">Posizioni dei centri abitati: <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>, CC BY 4.0.</p>';
  const aspetta = '<div class="wait" role="status" aria-label="Carico i luoghi"><i style="height:44px"></i><i style="height:140px"></i></div>';
  const nienteDati = '<div class="empty" role="alert"><h2>I luoghi non si caricano</h2><p>Controlla la connessione e riprova.</p><div class="row"><button type="button" class="btn" data-riprova id="riprova">Riprova</button></div></div>';
  function paginaVicino(c) {
    const nome = c.k === 'vicino' ? 'te' : c.p?.nome, serve = c.k === 'intorno' && !S.terre[c.id] ? 'punti' : 'coordinate';
    const testa = `<div class="wrap pad cerca">${crumbs([['#cerca', 'Cerca'], [null, nome ? `Vicino a ${nome}` : 'Vicino a me']])}`;
    if (c.k === 'vicino' && !io) return `${testa}<h1>Vicino a me</h1>${segnale === 'negata' || segnale === 'assente' ? negata() : vicinoBtn()}<div class="row"><a class="btn alt" href="#cerca" data-altro>Scrivi un luogo</a></div></div>`;
    prendi('coordinate'); prendi('punti');
    if (guasto(serve) || guasto('coordinate')) return `${testa}<h1>Cerca per distanza</h1>${nienteDati}</div>`;
    if (!prendi(serve) || !prendi('coordinate')) return `${testa}<h1>${nome ? `Vicino a ${esc(nome)}` : 'Cerca per distanza'}</h1>${aspetta}</div>`;
    if (!c.p) return `${testa}<h1>${esc(S.terre[c.id]?.nome || 'Luogo non trovato')}</h1><div class="empty"><p>${S.terre[c.id] ? 'Questo luogo non ha ancora una posizione verificata, quindi non possiamo misurare le distanze.' : 'Il link non corrisponde a un luogo in archivio.'}</p><div class="row">${S.terre[c.id] ? `<a class="btn" href="${nodeHref(S.terre[c.id])}">Apri la pagina del luogo</a>` : ''}<a class="btn alt" href="#cerca" data-altro>Cerca un altro luogo</a></div></div></div>`;
    if (c.k === 'intorno') ricorda({ h: location.hash, n: c.p.nome, d: 'Intorno a questo luogo' });
    const z = c.k === 'vicino' && zona();
    return `${testa}<h1>Vicino a ${esc(nome)}</h1><p class="lead">${z ? `Zona di ${esc(z.nome)}. ` : ''}Distanze in linea d’aria. <a href="#cerca" data-altro id="cambia">Cambia luogo</a></p>
      <div class="affianca"><div><div class="raggi" role="group" aria-label="Raggio">${RAGGI.map(r => `<button type="button" data-raggio="${r}" id="r-${r}" aria-pressed="${r === S.raggio}">${r} km</button>`).join('')}</div>${filtri(true)}<div id="results" aria-live="polite">${results()}</div>${FONTI}</div>${largo.matches ? '<div class="mapparaggio" id="mapparaggio"></div>' : ''}</div></div>`;
  }
  function paginaDentro(x) {
    if (x.id !== 'mondo') ricorda({ h: location.hash, n: titolo(x), d: x.nazione ? 'Nazione' : kindOf(x) });
    return `<div class="wrap pad cerca">${crumbs([['#cerca', 'Cerca'], ...strada(x), [`#cerca-livello-${x.id}`, x.nome], [null, 'Le feste']])}<h1>${esc(titolo(x))}</h1><p class="lead"><a href="#cerca" data-altro id="cambia">Cambia luogo</a></p>${filtri()}<div id="results" aria-live="polite">${results()}</div></div>`;
  }
  function corpo() {
    if (S.invio) return `${filtri()}<div id="results" aria-live="polite">${results()}</div>`;
    return S.q.trim() ? scrivi() : avvio();
  }
  V.cerca = () => {
    const c = contesto(), a = document.querySelector('[data-sezione="cerca"]'); prendi('coordinate'); requestAnimationFrame(mappa);
    if (a) a.hash = location.hash; // dalla navigazione si torna all'ultima ricerca
    if (c.k === 'vicino' || c.k === 'intorno') return paginaVicino(c);
    if (c.terra) return c.k === 'in' ? paginaDentro(c.terra) : livello(c.terra);
    if (S.invio && S.q) prendi('punti');
    return `<div class="wrap pad cerca"><h1>Cerca</h1><form class="find one" id="find" autocomplete="off" role="search"><div class="campo"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg><input id="q" type="search" enterkeyhint="search" value="${esc(S.q)}" placeholder="Luogo o festa" aria-label="Luogo o festa"><button type="button" data-svuota id="svuota" aria-label="Cancella il testo"${S.q ? '' : ' hidden'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div></form><div id="corpo">${corpo()}</div></div>`;
  };
  results = keep => {
    shown.clear(); if (!keep) S.more = {}; const c = contesto(); requestAnimationFrame(mappa);
    if (c.p) return risultatiVicini(c.p);
    if (c.terra) { const dentro = new Set(sotto(c.terra).map(t => t.id)), l = trova({ q: '' }).filter(e => dentro.has(e.terr.id)).map(e => ({ e })); return l.length ? quante(l) + gruppi(l) : `<div class="empty"><h2>Nessuna festa con questi filtri</h2><p>Può mancare la festa, oppure la sua fonte non è ancora in archivio.</p><div class="row">${togli}${mancante}</div></div>`; }
    const l = trova().map(e => ({ e })), w = norm(S.q.trim()), p = w && Object.values(S.terre).find(n => n.dest && norm(n.nome) === w && punto(n.id)), q = p ? punto(p.id) : w && prendi('punti')?.find(x => norm(x.nome) === w);
    const box = q && prendi('coordinate') ? `<div class="intorno">${righe([rigaPunto(q)])}</div>` : '';
    return `${hintLine(S.hint)}${l.length ? quante(l) + box + gruppi(l) : `${box}<div class="empty"><h2>Nessuna festa trovata${S.q.trim() ? ` per «${esc(S.q.trim())}»` : ''}</h2><p>Può mancare la festa, oppure la sua fonte non è ancora in archivio.</p><div class="row">${togli}${mancante}</div></div>`}`;
  };
  // Aggiorna la pagina senza spostare chi legge e senza chiudere la tastiera di chi scrive.
  function ridisegna() {
    if (route().v !== 'cerca') return;
    const fuoco = document.activeElement?.id, y = scrollY;
    if ($('corpo')) { $('corpo').innerHTML = (shown.clear(), corpo()); mappa(); } else draw();
    if (fuoco && document.activeElement?.id !== fuoco) $(fuoco)?.focus({ preventScroll: true }); scrollTo(0, y);
  }
  const mostraTesto = () => { S.invio = true; const n = S.q.trim(); if (n) ricorda({ q: n, n, d: 'Parola cercata' }); draw(true); };
  function chiediPosizione() {
    if (segnale === 'cerco') return; segnale = 'cerco'; ridisegna();
    const no = e => { segnale = e?.code === 1 ? 'negata' : 'assente'; if (route().v !== 'cerca') return; if ($('corpo') && S.q) return; ridisegna(); $('negata')?.focus({ preventScroll: true }); };
    if (!navigator.geolocation) return no();
    // Due decimali, circa un chilometro: basta per le distanze e non individua una casa.
    navigator.geolocation.getCurrentPosition(p => { segnale = ''; io = { lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }; if (route().v !== 'cerca') return; if (location.hash === '#cerca-vicino') draw(true); else location.hash = 'cerca-vicino'; }, no, { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 });
  }

  /* ---- azioni: in cattura, così arrivano prima di quelle dell'app ---- */
  document.addEventListener('click', ev => {
    const x = ev.target.closest?.('#view button, #view a'); if (!x) return; const d = x.dataset;
    if (d.kind) S.invio = true; // «Vedi tutte» nella home
    else if ('io' in d) chiediPosizione();
    else if ('altro' in d) { S.q = ''; S.invio = false; segnale = ''; vaiAlCampo = true; }
    else if (d.km) S.raggio = +d.km;
    else if (d.raggio) { S.raggio = +d.raggio; ridisegna(); $('r-' + d.raggio)?.focus({ preventScroll: true }); }
    else if (d.q) { ev.preventDefault(); S.q = d.q; mostraTesto(); }
    else if ('mostra' in d) mostraTesto();
    else if ('svuota' in d) { S.q = ''; S.invio = false; draw(); $('q').focus(); }
    else if ('scorda' in d) { store.set('cerche', []); ridisegna(); $('q')?.focus({ preventScroll: true }); }
    else if ('altri' in d) { S.altri = !S.altri; x.setAttribute('aria-expanded', S.altri); $('altri').hidden = !S.altri; }
    else if ('azzera' in d) { const { q, scope, ...f } = PULITO; Object.assign(S, f); draw(); $('when')?.focus({ preventScroll: true }); }
    else if ('riprova' in d) riprova();
  }, true);
  // Nelle pagine di un luogo «Togli i filtri» lascia il testo com'è: vale la stessa azione dell'app.
  document.addEventListener('input', ev => {
    if (ev.target.id !== 'q') return; ev.stopImmediatePropagation();
    S.q = ev.target.value; S.invio = false; segnale = segnale === 'cerco' ? segnale : ''; prendi('punti'); $('svuota').hidden = !S.q; $('corpo').innerHTML = corpo();
  }, true);
  document.addEventListener('focusin', ev => { if (ev.target.id === 'q') prendi('punti'); });
  document.addEventListener('change', ev => {
    const k = { tipofesta: 'kind', ordv: 'ordv' }[ev.target.id]; if (!k) return;
    S[k] = ev.target.value; $('results').innerHTML = results();
  });
  document.addEventListener('submit', ev => {
    if (ev.target.id !== 'find') return; const i = ev.target.querySelector('input');
    if (i.id === 'q0') { S.invio = true; const n = i.value.trim(); if (n) ricorda({ q: n, n, d: 'Parola cercata' }); return; }
    ev.preventDefault(); ev.stopImmediatePropagation(); S.q = i.value; i.blur(); if (S.q.trim()) mostraTesto();
  }, true);
  let vaiAlCampo = false; addEventListener('hashchange', () => { if (vaiAlCampo && location.hash === '#cerca') $('q')?.focus({ preventScroll: true }); vaiAlCampo = false; });
  largo.addEventListener('change', ridisegna);
  return { contesto, km };
})();
