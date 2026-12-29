/* MAMMUTH Lens: dalla foto di una locandina a una scheda confermata da una persona, da mandare a Mammuth.
   Chi fotografa non compila: Lens legge, BORGOVIA cerca la festa nel catalogo e fa al massimo una domanda per volta. La scheda completa resta a un tocco.
   Con il motore di prova attivo (/api/borgovia) la lettura e la verifica della fonte avvengono sul server; senza, tutto resta nel dispositivo. */
const Lens = (() => {
  let motore = null;
  let radice, main, foglio, avviso, file, numero;
  const $ = s => radice.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), plain = Lettura.plain;
  const P = { taglia: 'M7 3v14h14M3 7h14v14',  ok: 'M5 12.500l4.500 4.500L19 7', '!': 'M12 7v6M12 17v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', x: 'M8.500 8.500l7 7M15.500 8.500l-7 7M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', mat: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', foto: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z', giro: 'M19 12a7 7 0 1 1-2.500-5.400M17 3v4h-4', fuori: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5' };
  const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
  const NOMI = { title: _tl('lens.titolo'), subtitle: _tl('lens.sottotitolo'), description: _tl('lens.programma-e-descrizione'), eventType: _tl('lens.tipo-di-evento'), startDate: _tl('lens.data-di-inizio'), startTime: _tl('lens.ora-di-inizio'), endDate: _tl('lens.data-di-fine'), endTime: _tl('lens.ora-di-fine'), recurrences: _tl('lens.giorni-e-orari-di-apertura'), venue: _tl('atlante.luogo'), addressRaw: _tl('lens.indirizzo'), city: _tl('atlante.citta'), province: _tl('atlante.provincia'), postalCode: _tl('lens.cap'), organizers: _tl('lens.organizzatori'), supporters: _tl('lens.sostenitori'), people: _tl('lens.persone'), price: _tl('lens.prezzo'), freeEntry: _tl('lens.ingresso-libero'), booking: _tl('lens.prenotazione'), menu: _tl('lens.menu'), capacity: _tl('lens.capienza'), phones: _tl('lens.telefono'), emails: _tl('lens.email'), websites: _tl('lens.sito'), socials: _tl('lens.social') };
  const CH = 'mammuth-lens-bozze', AP = 'mammuth-lens-aperta', oggi = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const FOTO = 12, API = '/api/borgovia';
  // S è la scheda aperta, coda sono le foto del flusso automatico.
  let S = null, coda = null, turno = 0, corre = 0, catalogo = [], schema = null, timer;
  const mem = { leggi: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, scrivi: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
  const avvisa = t => { clearTimeout(timer); avviso.textContent = t; timer = setTimeout(() => avviso.textContent = '', 5200); };
  const json = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json(); };
  // Si riprova a ogni lettura finché non arrivano: una rete caduta non blocca la pagina.
  let dati; const pronti = () => dati ??= Promise.all([json('/mammuth/geo/punti.json'), json('/mammuth/lens/catalogo.json'), json('/mammuth/lens/schema.json'), Lingua.pronti().catch(() => {})]).then(([c, k, s]) => { Lettura.comuni(c.it); catalogo = Regole.conArchivio(k, motore?.feste); schema = s; }).catch(e => { dati = null; throw e; });
  const giorno = d => new Date(d + 'T12:00Z').toLocaleDateString(Lingua.tag, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  const corta = d => new Date(d + 'T12:00Z').toLocaleDateString(Lingua.tag, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const quando = e => e.startDate.value ? corta(e.startDate.value) + (e.startTime.value ? `${_t('lens.ore', { a: Lingua.ora(e.startTime.value) })}` : '') : e.recurrences[0]?.dates.length ? `${_t('lens.giorni-dal', { a: e.recurrences[0].dates.length, b: corta(e.recurrences[0].dates[0]) })}` : e.startDate.raw ? e.startDate.raw + _t('lens.anno-da-scegliere') : _t('lens.data-non-trovata');
  const dove = e => [e.venue.value || e.addressRaw.value, e.city.value].filter(Boolean).join(', ') || _t('luoghi.luogo-non-trovato');
  const schermo = (nome, titolo) => { if (nome !== 'camera') Scatto.ferma(); main.onclick = null; document.querySelectorAll('header,.piede').forEach(x => x.inert = nome === 'camera'); radice.dataset.schermo = nome; document.body.toggleAttribute('data-lens', ['scheda', 'coda', 'camera', 'riquadri', 'esito'].includes(nome)); document.title = `${_t('lens.mammuth', { a: titolo })}`; };
  // Il tasto Indietro del telefono esce dalla scheda, non dalla pagina.
  const passo = () => { if (!history.state?.lens) history.pushState({ lens: 1 }, ''); };

  /* Inizio */
  function inizio() {
    turno++; S = null; coda = null; schermo('inizio', _t('app.scansiona-locandina')); const b = mem.leggi(CH, []), ap = mem.leggi(AP, null), cam = Scatto.cePossibile();
    main.innerHTML = `<div class="wrap"><section class="apre"><h1>${_t('app.scansiona-locandina')}</h1><p class="lead">${_t('lens.fotografala-mammuth-la-legge-e')}</p><p class="soft">${_t('lens.non-devi-compilare-niente-se')}</p><div class="row">${cam ? `<button class="btn" data-a="fotocamera">${_t('lens.apri-la-fotocamera', { a: ico('foto') })}</button>` : ''}<button class="btn ${cam ? 'alt' : ''}" data-a="scansiona">${_t('lens.scegli-dalle-foto')}</button></div>${cam ? `<button class="link" data-a="fotocamera" data-v="molte">${_t('lens.fotografa-piu-manifesti-uno-dopo')}</button>` : ''}<p class="small soft motore" ${motore?.attivo ? '' : 'hidden'}>${_t('lens.motore-di-prova-attivo-la')}</p>${ap ? `<button class="link" data-a="riprendi">${_t('lens.riprendi-la-scheda-lasciata-aperta')}</button>` : ''}<p class="small soft resta" ${motore?.attivo ? 'hidden' : ''}>${_t('lens.la-foto-non-lascia-il')}</p></section>
      ${b.length ? `<section class="blocco"><h2>${_t('lens.bozze-su-questo-dispositivo')}</h2><ul class="elenco">${b.map((x, i) => `<li>${x.vista ? `<img src="${esc(x.vista)}" alt="">` : ''}<div><b>${esc(nomeDi(x.r))}</b><span class="soft">${STATI[Regole.esito(x.r)][0]}</span></div><div class="fa"><button class="link" data-a="apri" data-i="${i}" aria-label="${_t('lens.apri', { a: esc(nomeDi(x.r)) })}">${_t('lens.apri-2')}</button><button class="link" data-a="elimina" data-i="${i}" aria-label="${_t('lens.elimina', { a: esc(nomeDi(x.r)) })}">${_t('raccolte.elimina')}</button></div></li>`).join('')}</ul></section>` : ''}</div>`;
    scrollTo(0, 0);
  }
  const nomeDi = r => r.events[0].title.value || _t('lens.senza-titolo'), STATI = { pronta: [_tl('lens.pronta-da-confermare'), 'ok', 'ok'], controlla: [_tl('lens.da-controllare'), 'ambra', '!'], bloccata: [_tl('lens.bloccata'), 'rosso', 'x'], confermata: [_tl('lens.confermata'), 'ok', 'ok'] };

  /* Motore di prova. Se non c'è, o non risponde, si legge nel dispositivo. */
  async function chiedi(corpo) {
    try { const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(58000) }); if (!r.ok) return null; const s = await r.json(); if (s.riga) catalogo = Regole.conArchivio(catalogo, [s.riga]); return s; } catch { return null; }
  }
  // Dopo una risposta la verifica riparte dalla stessa lettura: la foto non si rimanda.
  async function prosegui() {
    const x = S; if (Regole.percorso(x.r, catalogo, oggi()).passo === 'domanda') return mostra();
    schermo('lettura', _t('lens.cerco-la-fonte')); main.innerHTML = `<div class="wrap legge"><h1 class="segno" role="status">${_t('lens.cerco-la-fonte-ufficiale')}</h1><progress max="1" aria-label="${_t('lens.ricerca-della-fonte')}"></progress><button class="btn alt" data-a="esci">${_t('lens.annulla')}</button></div>`; const io = ++turno, e = x.r.events[0];
    const s = await chiedi({ lettura: x.r.posterId, risposte: { titolo: e.title.value, data: e.startDate.value, fine: e.endDate.value, comune: e.city.value, provincia: e.province.value, tradizione: e.categories[0] === Regole.DENTRO, stessa: e.duplicates[0]?.decision ?? null } });
    if (io !== turno) return; if (s) x.server = s; else avvisa(_t('lens.il-motore-di-prova-non')); mostra(true);
  }
  /* Lettura: la stessa per i due flussi */
  async function leggiFoto(sorgente, giri, { fermo, vista, avanza }) {
    let img; try { [img] = await Promise.all([Motori.prepara(sorgente, giri), pronti()]); } catch (e) { throw String(e.message) === 'immagine' ? [_t('lens.questa-foto-non-si-apre'), _t('lens.prova-con-un-immagine-jpeg')] : [_t('lens.non-riesco-a-caricare-i'), _t('luoghi.controlla-la-connessione-e-riprova')]; }
    if (fermo()) return null; vista(img.vista);
    if (motore?.attivo) { const s = await chiedi({ immagine: img.vista, larghezza: img.width, altezza: img.height }); if (fermo()) return null; if (s) return { r: s.scheda, server: s, vista: img.vista, giri, ev: s.scheda.events[0].id, sel: null, edit: null, aperto: Date.now(), apertoIso: new Date().toISOString(), muta: !s.scheda.rawOcr.blocks.length }; avvisa(_t('lens.il-motore-di-prova-non-2')); }
    let ris, ko = null, max = 0; const t0 = Date.now(), leggi = i => Motori.tesseract.extractPoster(i, { onProgress: (p, passo) => { if (fermo()) return; max = Math.max(max, Math.min(.98, passo / (passo + 1) + p / ((passo + 1) * (passo + 2)))); avanza(max); } });
    // Prima il manifesto raddrizzato. Se manca qualcosa si legge anche la foto intera e si tiene la lettura più completa.
    const dritto = !giri && ritagli.get(sorgente); if (dritto) try { const i = await Motori.prepara(dritto), x = await leggi(i); if (fermo()) return null; if (Motori.trovati(x.structuredEvent) === 3) { img = i; ris = x; vista(i.vista); } else ris = { x, i }; } catch { ris = null; }
    if (fermo()) return null; if (!ris || ris.x) { const prima = ris; try { ris = await leggi(img); } catch { ko = _t('lens.lettura-non-riuscita'); } if (prima && (ko || Motori.trovati(prima.x.structuredEvent) > Motori.trovati(ris.structuredEvent))) { ris = prima.x; img = prima.i; ko = null; if (!fermo()) vista(img.vista); } }
    if (fermo()) return null; if (ko) { ris = Motori.risultato(Motori.tesseract, { text: '', blocks: [] }, { events: [], logos: [] }, new Date(t0).toISOString(), Date.now() - t0); ris.run.error = ko; }
    const qr = await Motori.qr(img.vista), r = Regole.scheda({ risultato: ris, immagine: img, qr, posterId: 'p-' + (img.sha256 || Date.now().toString(16)).slice(0, 12) }); if (fermo()) return null;
    Regole.valuta(r, { oggi: oggi(), catalogo }); return { r, vista: img.vista, giri, ev: r.events[0].id, sel: null, edit: null, aperto: Date.now(), apertoIso: new Date().toISOString(), muta: ko || !r.rawOcr.blocks.length };
  }
  /* Prima della lettura: fotocamera e riquadri */
  // Le foto già ritagliate, o dichiarate intere dalla persona, non si controllano due volte.
  const intere = new WeakSet(), posto = () => FOTO - (coda?.length || 0); let prese = [];
  function fotocamera(piu) {
    const molte = piu || !!coda; prese = []; passo(); schermo('camera', _t('scatto.fotocamera'));
    Scatto.camera(main, { molte, massimo: molte ? posto() : 1, scatta: (f, ultima) => { if (!molte) return prendi([f]); prese.push(f); if (ultima) avviaCoda(prese.splice(0)); }, chiudi: () => prese.length ? avviaCoda(prese.splice(0)) : A.esci(), galleria: () => { indietro(); A.scansiona(); },
      nega: k => errore(k === 'negata' ? [_t('lens.la-fotocamera-e-bloccata'), _t('lens.consentila-nelle-impostazioni-del-browser')] : k === 'persa' ? [_t('lens.la-fotocamera-si-e-chiusa'), _t('lens.riaprila-oppure-scegli-una-foto')] : [_t('lens.nessuna-fotocamera-disponibile'), _t('lens.scegli-una-foto-gia-scattata')], () => fotocamera(piu)) });
  }
  // Una foto sola: si divide se contiene più manifesti, altrimenti si legge subito.
  async function guarda(f) {
    const io = ++turno; passo(); schermo('lettura', _t('lens.controllo-la-foto')); main.innerHTML = `<div class="wrap legge"><h1 class="segno" role="status">${_t('lens.controllo-la-foto')}</h1><progress max="1" aria-label="${_t('lens.controllo-della-foto')}"></progress><button class="btn alt" data-a="esci">${_t('lens.annulla')}</button></div>`; scrollTo(0, 0); await new Promise(r => setTimeout(r, 30));
    let c, l = []; try { c = await Riquadri.apri(f); if (io !== turno) return; l = Riquadri.analizza(c); } catch { /* La lettura spiega da sola perché la foto non si apre. */ } if (io !== turno) return; if (c && Riquadri.daChiedere(l)) return dividi(f, c, l); await raddrizza(f, c, l); if (io === turno) leggi(f);
  }
  const ritagli = new WeakMap(), raddrizza = async (f, c, l) => { if (c && Riquadri.daRaddrizzare(l)) try { ritagli.set(f, await Riquadri.inFile(Riquadri.raddrizza(c, l[0]), 'Manifesto.jpg')); } catch { /* si legge la foto intera */ } };
  function dividi(f, c, l, voce) {
    turno++; passo(); S = null; schermo('riquadri', _t('lens.dividi-la-foto')); scrollTo(0, 0); const q = voce && coda.find(x => x.id === voce);
    Scatto.riquadri(main, c, l, { massimo: q ? posto() + 1 : FOTO, chiudi: () => A.esci(), intera: () => { intere.add(f); if (q) { q.stato = 'attesa'; q.s = null; avviaCoda([]); } else leggi(f); },
      leggi: fs => { fs.forEach(x => intere.add(x)); if (q) { coda.splice(coda.indexOf(q), 1); avviaCoda(fs); } else if (fs.length === 1) leggi(fs[0]); else avviaCoda(fs); } });
  }
  async function leggi(sorgente, giri = 0) {
    const io = ++turno, fermo = () => io !== turno, dallaCoda = coda && S?.voce; passo(); schermo('lettura', _t('lens.lettura-della-locandina'));
    main.innerHTML = `<div class="wrap legge"><img alt="${_t('lens.locandina-in-lettura')}" hidden><h1 class="segno" role="status">${_t('lens.leggo-la-locandina')}</h1><progress max="1" aria-label="${_t('lens.avanzamento-della-lettura')}"></progress><button class="btn alt" data-a="esci">${_t('lens.annulla')}</button></div>`; scrollTo(0, 0);
    try {
      const x = await leggiFoto(sorgente, giri, { fermo, vista: v => { const f = $('.legge img'); f.src = v; f.hidden = false; }, avanza: v => { const b = $('progress'); if (b) b.value = v; } }); if (!x) return;
      S = x; sorg = sorgente; ultima = ''; if (dallaCoda) { S.voce = dallaCoda; coda.find(q => q.id === dallaCoda).s = S; } S.rapida = true; S.sel = null; ricalcola(); mostra(true);
    } catch (e) { if (!fermo()) errore(Array.isArray(e) ? e : [_t('lens.la-lettura-si-e-interrotta'), _t('lens.riprova-con-la-stessa-foto')], () => leggi(sorgente, giri)); }
  }
  let sorg = null, ultima = '', prendi = () => {};
  const invito = () => wa(_t('lens.ciao-mammuth-ti-mando-la'));
  function errore([t, d], riprova) { schermo('errore', t); main.innerHTML = `<div class="wrap legge"><h1 class="segno" role="alert">${t}</h1><p class="soft">${d}</p><div class="row"><button class="btn" data-a="scansiona">${_t('lens.scegli-un-altra-foto')}</button><button class="btn alt" data-riprova>${_t('app.riprova')}</button></div><a class="btn alt" href="${esc(invito())}" target="_blank" rel="noopener">${_t('lens.manda-la-foto-su-whatsapp')}</a><button class="link" data-a="esci">${_t('lens.torna-indietro')}</button></div>`; $('[data-riprova]').onclick = riprova; }

  /* Flusso automatico: legge le foto una dopo l'altra e le divide. Non conferma e non invia nulla da solo. */
  async function avviaCoda(foto) {
    const io = ++turno, fermo = () => io !== turno, liberi = FOTO - (coda?.length || 0), scelte = [...foto].slice(0, liberi); if (!coda) coda = []; S = null; passo();
    coda.push(...scelte.map(f => ({ id: 'f' + Math.random().toString(36).slice(2, 9), nome: f.name, file: f, stato: 'attesa', s: null }))); if (foto.length > liberi) avvisa(`${_t('lens.leggo-al-massimo-foto-per', { a: FOTO, b: foto.length - liberi })}`);
    corre = io; disegnaCoda(true);
    for (let q; (q = coda?.find(x => x.stato === 'attesa' || x.stato === 'lettura')) && !fermo();) {
      q.stato = 'lettura'; aggiornaCoda();
      // Una bacheca si divide solo se lo dice una persona: qui si mette da parte e si va avanti.
      if (!intere.has(q.file)) { let l = []; try { const c = await Riquadri.apri(q.file); if (fermo()) return; l = Riquadri.analizza(c); await raddrizza(q.file, c, l); } catch { /* L'errore lo racconta la lettura. */ } if (fermo()) return; if (l.length > 1 && Riquadri.daChiedere(l)) { q.stato = 'bacheca'; q.quanti = l.length; aggiornaCoda(); continue; } }
      try { const x = await leggiFoto(q.file, 0, { fermo, vista: () => {}, avanza: v => { q.a = v; const b = radice.dataset.schermo === 'coda' && $('progress'); if (b) b.value = avanti(); } }); if (!x) return; x.voce = q.id; x.sel = null; q.s = x; q.stato = x.muta ? 'vuota' : 'letta'; if (!x.muta) await archivia(x); } catch (e) { if (fermo()) return; q.stato = 'errore'; q.perche = Array.isArray(e) ? e[0] : _t('lens.lettura-interrotta'); }
      q.a = 0; aggiornaCoda();
    }
    if (corre === io) corre = 0;
  }
  const avanti = () => coda.reduce((n, q) => n + (q.stato === 'attesa' ? 0 : q.stato === 'lettura' ? q.a || 0 : 1), 0) / coda.length;
  const aggiornaCoda = () => { if (radice.dataset.schermo === 'coda') disegnaCoda(); };
  // Una sola scheda per festa, anche se la stessa locandina è stata fotografata due volte.
  function gruppi() {
    const g = { pronta: [], controlla: [], bloccata: [], confermata: [], bacheca: [], doppia: [], persa: [], attesa: [] }, viste = new Set();
    for (const q of coda) { if (['attesa', 'lettura'].includes(q.stato)) { g.attesa.push(q); continue; } if (q.stato === 'bacheca') { g.bacheca.push(q); continue; } if (!q.s || q.stato === 'errore' || q.stato === 'vuota' && !q.s.r.confirmation && !q.s.r.corrections.length) { g.persa.push(q); continue; } const i = Regole.impronta(q.s.r), p = q.s.r.posterId; if (i && viste.has(i) || viste.has(p)) { g.doppia.push(q); continue; } if (i) viste.add(i); viste.add(p); g[Regole.esito(q.s.r)].push(q); }
    return g;
  }
  function disegnaCoda(nuova) {
    schermo('coda', _t('lens.piu-locandine')); const g = gruppi(), inCorso = g.attesa.length, y = scrollY, f = document.activeElement?.dataset, tieni = f?.a && [f.a, f.v];
    const motivo = r => { const v = vivaDi(r); return v && v.caso !== 'uguale' && !(v.caso === 'passata' && !v.ora) ? v.caso === 'passata' ? `${_t('lens.carta-vecchia-la-festa-torna', { a: v.ora.da === v.ora.a ? giorno(v.ora.da) : periodo(v.ora) })}` : VIVA[v.caso](v) + '.' : avvisoDi(r); }, avvisoDi = r => r.events.flatMap(e => e.warnings).find(w => w.level === 'block')?.message || Regole.aperti(r)[0]?.message || _t('lens.una-parte-del-testo-e');
    const riga = (q, k) => { const e = q.s?.r.events[0], n = q.s && k !== 'persa' ? nomeDi(q.s.r) : q.nome || _t('lens.foto'), altri = q.s ? q.s.r.events.length - 1 : 0; return `<li>${q.s ? `<img src="${esc(q.s.vista)}" alt="">` : ''}<div><b>${esc(n)}</b>${k === 'persa' ? `<span>${esc(q.perche || _t('lens.nessun-testo-leggibile'))}</span>` : k === 'bacheca' ? `<span class="soft">${_t('lens.riquadri-trovati-controllali-prima-della', { a: q.quanti })}</span>` : k === 'attesa' ? `<span class="soft">${q.stato === 'lettura' ? _t('lens.in-lettura') : _t('lens.in-attesa')}</span>` : `<span>${esc(quando(e))}</span><span>${esc(dove(e))}</span>${altri ? `<span class="soft">${_t('lens.other', { n: altri })}</span>` : ''}${k === 'controlla' || k === 'bloccata' ? `<span class="soft">${esc(motivo(q.s.r))}</span>` : k === 'doppia' ? `<span class="soft">${_t('lens.stessa-festa-di-un-altra')}</span>` : ''}`}</div>${k === 'attesa' ? '' : `<div class="fa">`}${k === 'bacheca' ? `<button class="link" data-a="dividi" data-v="${q.id}" aria-label="${_t('lens.dividi', { a: esc(n) })}">${_t('lens.dividi-2')}</button>` : k === 'attesa' || k === 'doppia' || !q.s ? '' : `<button class="link" data-a="controlla" data-v="${q.id}" aria-label="${k === 'controlla' ? _t('app.controlla') : _t('lens.apri-2')} ${esc(n)}">${k === 'controlla' ? _t('app.controlla') : _t('lens.apri-2')}</button>`}${k === 'attesa' ? '' : `<button class="link" data-a="scarta" data-v="${q.id}" aria-label="${_t('lens.togli', { a: esc(n) })}">${_t('raccolte.togli')}</button></div>`}</li>`; };
    const parte = (k, t, segno, colore, d = '') => g[k].length ? `<section class="blocco"><h2 class="segno ${colore}">${segno ? ico(segno) : ''}${t}, ${g[k].length}</h2>${d ? `<p class="soft">${d}</p>` : ''}<ul class="elenco">${g[k].map(q => riga(q, k)).join('')}</ul></section>` : '';
    const np = g.pronta.length, nc = g.confermata.length;
    main.innerHTML = `<div class="wrap" style="padding-bottom:calc(var(--bar) + 50px + env(safe-area-inset-bottom,0px))"><section class="apre"><button class="torna" data-a="esci">${_t('scatto.scansiona-locandina')}</button><h1>${inCorso ? _t('lens.other-2', { n: coda.length }) : coda.length === 1 ? _t('lens.una-foto-letta') : `${_t('lens.foto-lette', { a: coda.length })}`}</h1><p class="lead" role="status">${inCorso ? `${_t('lens.di-fatte-tieni-aperta-questa', { a: coda.length - inCorso, b: coda.length })}` : np ? _t('lens.guarda-titolo-data-e-luogo') : g.bacheca.length ? _t('lens.una-foto-contiene-piu-manifesti') : g.controlla.length ? _t('lens.apri-quelle-da-controllare') : nc ? _t('lens.le-schede-confermate-sono-pronte') : _t('lens.nessuna-scheda-da-confermare')}</p>${inCorso ? `<progress max="1" value="${avanti()}" aria-label="${_t('lens.avanzamento-della-lettura')}"></progress>` : ''}</section>
      ${parte('confermata', _t('lens.confermate'), 'ok', 'ok')}${parte('pronta', _t('lens.pronte'), 'ok', 'ok', _t('lens.titolo-data-e-luogo-letti'))}${parte('bacheca', _t('lens.piu-manifesti-in-una-foto'), '!', 'ambra')}${parte('controlla', _t('lens.da-controllare'), '!', 'ambra')}${parte('bloccata', _t('lens.bloccate'), 'x', 'rosso')}${parte('persa', _t('lens.non-lette'), 'x', 'rosso')}${parte('doppia', _t('lens.doppioni'), '', '')}${parte('attesa', _t('lens.in-coda'), '', '')}</div>
      <div class="azioni due-tasti"><div class="wrap"><button class="btn alt" data-a="scansiona" ${coda.length >= FOTO || inCorso ? 'disabled' : ''}>${_t('lens.aggiungi-foto')}</button>${np || !nc ? `<button class="btn" data-a="conferma-pronte" ${np && !inCorso ? '' : 'disabled'}>${np === 1 ? _t('lens.conferma-quella-pronta') : np ? `${_t('lens.conferma-le-pronte', { a: np })}` : _t('community.conferma')}</button>` : `<button class="btn" data-a="invia-coda" ${inCorso ? 'disabled' : ''}>${nc === 1 ? _t('lens.invia-la-scheda') : `${_t('lens.invia-schede', { a: nc })}`}</button>`}</div></div>`;
    scrollTo({ top: nuova ? 0 : y, behavior: 'instant' }); if (tieni) (radice.querySelector(`[data-a="${tieni[0]}"]${tieni[1] ? `[data-v="${tieni[1]}"]` : ''}`))?.focus({ preventScroll: true });
  }

  /* Stato della scheda */
  const ev = () => S.r.events.find(e => e.id === S.ev), ricalcola = () => { Regole.valuta(S.r, { oggi: oggi(), catalogo }); mem.scrivi(AP, { ...S, voce: null }); };
  const avvisi = (e, k) => e.warnings.filter(w => w.field === k), livello = (e, k) => { const w = avvisi(e, k); return w.some(x => x.level === 'block') ? 'rosso' : w.some(x => x.level === 'confirm') || w.some(x => x.code === 'LOW_CONFIDENCE') ? 'ambra' : ''; };
  const primo = () => { const v = S.ev === S.r.events[0].id && vivaDi(S.r); if (v && v.caso !== 'uguale' && v.caso !== 'nuova') return v.campo; const e = ev(), w = ['block', 'confirm'].map(l => e.warnings.find(x => x.level === l)).find(Boolean); return w?.field || 'title'; };
  const annulla = () => { S.r.confirmation = null; };
  function correggi(e, k, dopo, kind) { const f = e[k], prima = f?.value ?? null; S.r.corrections.push({ eventId: e.id, field: k, before: prima, after: dopo, kind, at: new Date().toISOString(), reviewer: 'r-1' }); }
  function scriviCampo(e, k, v) {
    const f = e[k], era = f.value;
    if (v === null) { correggi(e, k, null, 'removed'); e[k] = Regole.vuoto(); }
    else { correggi(e, k, v, era === v ? 'confirmed' : f.raw === null ? 'filled' : 'fixed'); e[k] = { ...f, value: v, origin: era === v && f.origin ? f.origin : 'human', state: era === v ? 'confirmed' : 'corrected' }; }
    if (k === 'eventType') { const c = Regole.CATEGORIE[plain(e[k].value || '')]; e.categories = c ? [c] : []; } annulla();
  }

  /* Esito: la schermata dopo la foto. Dice che cosa ha trovato, oppure fa una sola domanda. */
  const mostra = nuova => S.rapida ? risposta(nuova) : scheda(nuova);
  const ritaglio = (e, k) => { const l = zone(e, k); if (!l.length) return ''; const x0 = Math.min(...l.map(b => b.x)), y0 = Math.min(...l.map(b => b.y)), z = { x: x0, y: y0, w: Math.max(...l.map(b => b.x + b.w)) - x0, h: Math.max(...l.map(b => b.y + b.h)) - y0 }, m = .02, x = Math.max(0, z.x - m), y = Math.max(0, z.y - m), w = Math.min(1 - x, z.w + 2 * m), h = Math.min(1 - y, z.h + 2 * m), R = S.r.image; return `<div class="ritaglio" style="aspect-ratio:${w * R.width}/${h * R.height}"><img src="${esc(S.vista)}" alt="${_t('lens.la-parte-della-locandina-con')}" style="width:${100 / w}%;left:${-x / w * 100}%;top:${-y / h * 100}%"></div>`; };
  const schedina = (e, ferma) => `<dl class="schedina">${[['title', nomeDi(S.r)], [e.startDate.raw || !e.recurrences.length ? 'startDate' : 'recurrences', quando(e) + (e.endDate.value && e.endDate.value !== e.startDate.value ? `${_t('lens.fino-a')} ` + corta(e.endDate.value) : '')], ['city', dove(e)]].map(([k, v]) => `<div><dt>${{ title: _t('sito.festa'), city: _t('app.dove') }[k] || _t('app.quando')}</dt><dd>${esc(v)}${e[k]?.state === 'uncertain' ? `<span class="dubbio">${_t('lens.lettura-incerta', { a: ico('!') })}</span>` : ''}</dd>${ferma ? '' : `<dd><button class="link" data-a="modifica" data-c="${k}" aria-label="${_t('lens.correggi', { a: NOMI[k] })}">${_t('lens.correggi-2')}</button></dd>`}</div>`).join('')}</dl>`;
  function risposta(nuova) {
    const r = S.r, e = S.ev && ev() === r.events[0] ? ev() : (S.ev = r.events[0].id, ev()), { passo: p, viva: v, domanda: q } = Regole.percorso(r, catalogo, oggi()), y = scrollY, srv = S.server, d = e.duplicates[0], cat = d && Regole.trovato(d.eventId), festa = d && `/scheda/${d.eventId}`;
    const altra = `<button class="btn alt" data-a="scansiona">${_t('lens.scegli-un-altra-foto')}</button>`, wapp = t => `<a class="btn alt" href="${esc(invito())}" target="_blank" rel="noopener">${t}</a>`; let h, sotto = '', corpo = '', tasti = '', segno = ['ok', 'ok'];
    if (S.edit) { h = NOMI[S.edit]; segno = null; corpo = ritaglio(e, S.edit) + `<div class="dato scelto" data-campo="${S.edit}">${modulo(e, S.edit)}</div>`; }
    else if (srv?.esito === 'inserita') { h = _t('lens.inserita-da-borgovia'); sotto = _t('lens.titolo-data-e-luogo-coincidono') + (srv.aggiunte?.length ? ' ' + dettagli(srv.aggiunte) : ''); corpo = schedina(e, true) + `<a class="btn alt" href="${esc(srv.fonte.url)}" target="_blank" rel="noopener">${_t('lens.apri-la-fonte')}</a>`; tasti = altra; }
    else if (S.muta || p === 'illeggibile') { h = _t('lens.non-riesco-a-leggerla'); segno = ['!', 'ambra']; sotto = r.runs[0].error ? _t('lens.la-lettura-si-e-interrotta-2') : _t('lens.riempi-lo-schermo-con-il'); tasti = `${Scatto.cePossibile() ? `<button class="btn" data-a="fotocamera">${_t('lens.rifai-la-foto', { a: ico('foto') })}</button>` : ''}${altra}${wapp(_t('lens.manda-la-foto-su-whatsapp'))}`; }
    else if (p === 'domanda') { segno = null; h = q.code === 'POSSIBLE_DUPLICATE' ? _t('lens.e-questa-festa') : { MISSING_YEAR: _t('lens.in-quale-anno'), MISSING_DATE: _t('lens.in-che-giorno-si-svolge'), MISSING_PLACE: _t('lens.in-quale-comune'), GEOCODE_AMBIGUOUS: _t('lens.in-quale-provincia'), MISSING_TITLE: _t('lens.come-si-chiama-la-festa'), AMBIGUOUS_RECURRENCE: _t('regole.i-giorni-sono-giusti'), OUT_OF_SCOPE: _t('lens.e-una-festa-o-una') }[q.code] || _t('lens.questo-dato-e-giusto'); corpo = ritaglio(e, q.field) + (q.code === 'POSSIBLE_DUPLICATE' ? `<p class="lead">${esc(cat.titolo)}, ${esc(Lingua.nome(cat.luogo))}</p>` : '') + `<div class="dato scelto" data-campo="${q.field}">${/^MISSING_(DATE|PLACE|TITLE)$/.test(q.code) ? modulo(e, q.field) : domande(e, q.field)}</div>`; }
    else if (p === 'presente' || p === 'novita') {
      h = p === 'presente' ? _t('lens.questa-festa-c-e-gia') : _t('lens.c-e-gia-ma-la'); corpo = v ? pannello(v, e, true) : `<section class="viva"><p class="n">${esc(Lingua.nome(cat.luogo))}</p><h2>${esc(cat.titolo)}</h2><p class="small">${_t('lens.la-carta-non-riporta-una')}</p><a class="btn" href="${esc(festa)}">${_t('lens.apri-la-festa')}</a></section>`;
      if (srv?.esito === 'aggiornata') h = _t('lens.data-aggiornata-da-borgovia'), sotto = _t('lens.la-fonte-ufficiale-conferma-borgovia'); else if (p === 'novita') { sotto = srv ? PERCHE[srv.motivo] || _t('lens.in-attesa-di-conferma') : ''; tasti = `<button class="btn" data-a="manda">${_t('lens.manda-la-novita-a-mammuth')}</button>`; }
      if (srv?.aggiunte?.length) sotto = `${sotto} ${dettagli(srv.aggiunte)}`.trim();
      tasti += `<button class="link" data-a="doppione" data-v="different">${_t('lens.non-e-questa-festa')}</button>`;
    }
    else if (p === 'passata') { h = _t('lens.questa-festa-e-gia-passata'); segno = ['x', 'rosso']; sotto = _t('lens.non-e-nel-catalogo-e'); corpo = schedina(e); tasti = altra; }
    else if (p === 'fuori') { h = _t('lens.non-entra-nel-catalogo'); segno = ['x', 'rosso']; sotto = _t('lens.mammuth-raccoglie-sagre-feste-e'); corpo = schedina(e); tasti = `<button class="btn alt" data-a="ambito" data-v="">${_t('lens.cambia-risposta')}</button>${altra}`; }
    else { h = _t('lens.festa-nuova-per-mammuth'); sotto = srv ? PERCHE[srv.motivo] || _t('lens.in-attesa-di-conferma') : _t('lens.non-e-nel-catalogo-se'); segno = srv ? ['!', 'ambra'] : segno; corpo = schedina(e); tasti = `<button class="btn" data-a="manda">${srv ? _t('lens.manda-alla-redazione') : _t('lens.manda-a-mammuth')}</button>`; }
    schermo('esito', h); main.innerHTML = `<div class="wrap esito"><button class="torna" data-a="esci">‹ ${S.voce ? _t('lens.tutte-le-foto') : _t('app.scansiona-locandina')}</button><div class="testa"><img src="${esc(S.vista)}" alt="${_t('lens.la-locandina-fotografata')}"><div><h1 class="${segno ? 'segno ' + segno[1] : ''}" tabindex="-1">${segno ? ico(segno[0]) : ''}<span>${esc(h)}</span></h1>${sotto ? `<p>${esc(sotto)}</p>` : ''}</div></div>${corpo}${tasti ? `<div class="fine">${tasti}</div>` : ''}${S.muta ? '' : `<div class="altro"><button class="link" data-a="tutto">${_t('lens.vedi-tutti-i-dati-letti')}</button>` + (sorg ? `<button class="link" data-a="ruota">${_t('lens.ruota-la-foto-e-rileggi')}</button>` : '') + `</div>`}</div>`;
    scrollTo({ top: nuova ? 0 : y, behavior: 'instant' }); const m = S.edit && main.querySelector('form.modulo :is(input,textarea,button)'); (m || $('h1')).focus({ preventScroll: true });
  }
  const dettagli = l => _t('lens.aspetta-una-conferma-other-aspettano', { n: l[0] === 'orario' ? 2 : l.length, a: Lingua.lista(l.map(x => ({ orario: _t('lens.gli-orari'), luogo: _t('lens.il-luogo'), menu: _t('lens.il-menu'), prezzo: _t('lens.il-prezzo'), programma: _t('lens.il-programma') })[x])) });
  const PERCHE = { fonte_assente: _tl('lens.non-ho-trovato-una-pagina'), non_coincide: _tl('lens.la-pagina-ufficiale-non-riporta'), annullata: _tl('lens.la-pagina-ufficiale-parla-di'), tetto: _tl('lens.il-tetto-di-spesa-del'), composta: _tl('lens.la-locandina-annuncia-piu-feste'), periodo: _tl('lens.il-periodo-e-troppo-lungo'), cambio: _tl('lens.mammuth-ha-un-altra-data'), stagione: _tl('lens.la-data-e-lontana-dal'), dati: _tl('lens.mancano-dati-per-cercare-la') };

  /* Scheda */
  const testo = (e, k) => {
    const f = e[k]; if (k === 'recurrences') return f.map(q => q.dates.length ? `${_t('lens.giorni-dal-al', { a: q.dates.length, b: giorno(q.dates[0]), c: giorno(q.dates.at(-1)) })}` : _t('lens.giorni-da-chiarire')).join('\n');
    if (['organizers', 'supporters'].includes(k)) return f.map(p => p.name.value).join('\n'); if (k === 'people') return f.map(p => p.name.value + (p.role.value ? ', ' + p.role.value.replace(/^(Il|La) /, m => m.toLowerCase()) : '')).join('\n');
    if (Regole.LISTE.includes(k)) return f.map(x => x.value).join('\n'); if (k === 'freeEntry') return f.value === null ? '' : f.value ? _t('lens.si') : _t('lens.no'); if (k === 'price') return f.value ? f.value.min !== f.value.max ? _t('app.da-a', { a: f.value.min.toLocaleString(Lingua.tag, { style: 'currency', currency: f.value.currency }), b: f.value.max.toLocaleString(Lingua.tag, { style: 'currency', currency: f.value.currency }) }) : f.value.min.toLocaleString(Lingua.tag, { style: 'currency', currency: f.value.currency }) : f.raw || '';
    if (/Date$/.test(k)) return f.value ? giorno(f.value) : f.raw ? _t('lens.anno-da-scegliere-2') : ''; return f.value === null ? '' : k === 'eventType' ? Regole.tipoDetto(f.value) : String(f.value);
  };
  const grezzo = (e, k) => { const f = e[k]; if (Array.isArray(f)) return k === 'recurrences' ? f.map(q => q.raw).join(' ') : ''; return f.raw && plain(f.raw) !== plain(testo(e, k)) ? f.raw.replace(/\n/g, ' ') : ''; };
  const zone = (e, k) => { const f = e[k]; return !f ? [] : Array.isArray(f) ? f.flatMap(x => x.boxes || [...x.name.boxes, ...(x.role?.boxes || [])]) : f.boxes; };
  const presente = (e, k) => Array.isArray(e[k]) ? e[k].length > 0 : e[k].raw !== null || e[k].value !== null;
  const giorniCorti = q => q.dates.slice(0, 12).map(d => new Date(d + 'T12:00Z').toLocaleDateString(Lingua.tag, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })).join(', ') + (q.dates.length > 12 ? '…' : '');

  /* Locandina viva: sopra la carta, quello che Mammuth sa oggi */
  const vivaDi = r => Regole.viva(r.events[0], catalogo, oggi()), periodo = x => x.da === x.a ? giorno(x.da) : `${_t('lens.dal-al', { a: corta(x.da), b: corta(x.a) })}`;
  const breve = d => new Date(d + 'T12:00Z').toLocaleDateString(Lingua.tag, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const VIVA = { passata: v => v.ora ? _t('lens.la-carta-e-vecchia-la') : _t('lens.la-carta-e-vecchia-la-2'), anno: () => _t('lens.la-carta-non-dice-l'), uguale: () => _t('lens.la-carta-e-mammuth-coincidono'), diversa: () => _t('lens.la-carta-e-mammuth-non'), annullata: () => _t('lens.annullata-dopo-la-stampa'), nuova: () => _t('lens.la-carta-sa-una-data') };
  const cambia = v => ['passata', 'diversa', 'annullata'].includes(v.caso), sopra = v => v.caso === 'annullata' ? _t('app.annullata') : v.caso === 'nuova' ? _t('lens.nuova-per-mammuth') : v.caso === 'uguale' ? _t('lens.coincide') : !v.ora ? _t('lens.edizione-finita') : v.campo === 'startTime' ? `${_t('lens.mammuth-ore', { a: Lingua.ora(v.ora.ora) })}` : `${v.caso === 'passata' ? _t('lens.prossima') : 'Mammuth'}: ${breve(v.ora.da)}`;
  function pannello(v, e, breveNota) {
    const o = v.ora, letta = v.campo === 'startTime' ? `${_t('lens.ore-2', { a: Lingua.ora(e.startTime.value) })}` : v.carta && e.endDate.value > v.carta ? periodo({ da: v.carta, a: e.endDate.value }) : v.carta ? e.recurrences.length && !e.startDate.value ? `${_t('lens.dal', { a: giorno(v.carta) })}` : giorno(v.carta) : e.startDate.raw, barra = v.caso === 'passata' || v.caso === 'annullata';
    const adesso = v.caso === 'annullata' ? _t('app.annullata') : !o ? v.caso === 'nuova' ? _t('lens.nessuna-data-per-questa-edizione') : _t('lens.in-attesa-del-nuovo-programma') : v.campo === 'startTime' ? `${_t('lens.ore-2', { a: Lingua.ora(o.ora) })}` : periodo(o);
    const nota = { passata: o ? '' : _t('lens.la-data-nuova-compare-quando'), anno: _t('lens.scegli-tu-l-anno-mammuth'), uguale: '', diversa: _t('lens.una-delle-due-e-cambiata'), annullata: '', nuova: _t('lens.conferma-e-manda-la-scheda') }[v.caso];
    return `<section class="viva ${v.caso}" aria-label="${_t('lens.la-carta-e-oggi')}"><p class="n">${esc(v.titolo)}</p><h2>${VIVA[v.caso](v)}</h2><dl><div><dt>${_t('lens.sulla-carta')}</dt><dd>${barra ? `<s>${esc(letta)}</s>` : esc(letta)}</dd></div><div><dt>${v.caso === 'passata' ? _t('lens.prossima-edizione') : _t('lens.su-mammuth')}</dt><dd><b>${esc(adesso)}</b>${o?.luogo && v.caso !== 'annullata' ? `<span>${esc(Lingua.nome(o.luogo))}</span>` : ''}</dd></div></dl>${o ? `<p class="small soft">${o.stato === 'confermata' ? _t('app.data-confermata') : o.stato === 'annullata' ? _t('lens.annullamento') : _t('app.data-annunciata')}${o.fonte ? `${_t('app.fonte-3', { a: esc(Lingua.nome(o.fonte)) })}` : ''}${o.visto ? `${_t('lens.controllata-il', { a: breve(o.visto) })}` : ''}.</p>` : ''}${nota && !(breveNota && v.caso !== 'passata') ? `<p class="small">${nota}</p>` : ''}<a class="btn ${barra ? '' : 'alt'}" href="${esc(o?.url || `/scheda/${v.pagina}${o ? '#e-' + o.id : ''}`)}">${o?.url ? _t('lens.apri-la-fonte') : _t('lens.apri-la-festa')}</a></section>`;
  }

  function domande(e, k) {
    const b = (t, a, v = '', alt = true) => `<button class="btn ${alt ? 'alt' : ''}" data-a="${a}" data-c="${k}" data-v="${esc(v)}">${t}</button>`, o = [];
    for (const w of avvisi(e, k)) { let t = [];
      if (w.code === 'MISSING_YEAR') t = [...Regole.anniPossibili(e.startDate.raw, oggi()).map(v => b(giorno(v), 'valore', v)), b(_t('lens.altra-data'), 'modifica')];
      else if (w.code === 'WEEKDAY_MISMATCH') t = [b(_t('lens.la-data-e-giusta'), 'conferma-campo'), b(_t('lens.correggi-2'), 'modifica')];
      else if (w.code === 'AMBIGUOUS_RECURRENCE') t = [e.recurrences.every(q => q.dates.length) ? b(_t('lens.giorni-giusti'), 'giorni-ok') : '', b(_t('lens.scegli-i-giorni'), 'modifica')];
      else if (w.code === 'GEOCODE_AMBIGUOUS') t = [...new Set(Lettura.cercaComune(e.city.value).map(c => c.prov))].map(p => b(p, 'provincia', p));
      else if (w.code === 'OUT_OF_SCOPE' && w.level === 'confirm') t = [b(_t('lens.si-ne-fa-parte'), 'ambito', Regole.DENTRO), b(_t('lens.no'), 'ambito', Regole.FUORI)];
      else if (w.code === 'OUT_OF_SCOPE') t = [b(_t('lens.cambia-risposta'), 'ambito', '')];
      else if (w.code === 'POSSIBLE_DUPLICATE') t = [b(_t('lens.si-e-la-stessa'), 'doppione', 'same'), b(_t('lens.no-e-diversa'), 'doppione', 'different')];
      else if (w.code.startsWith('MISSING')) t = [b(_t('lens.scrivi'), 'modifica')]; else if (w.code === 'END_BEFORE_START') t = [b(_t('lens.correggi-2'), 'modifica')];
      else if (w.code === 'LOW_CONFIDENCE') t = [b(_t('lens.e-giusto'), 'conferma-campo'), b(_t('lens.correggi-2'), 'modifica')];
      o.push(`<div class="chiede"><p>${esc(w.message)}</p>${t.length ? `<div class="row">${t.join('')}</div>` : ''}</div>`); }
    if (k === 'title' && e.duplicates[0]?.decision) { const d = e.duplicates[0], c = Regole.trovato(d.eventId); o.push(`<div class="chiede"><p>${d.decision === 'same' ? `${_t('lens.aggiornera-la-pagina-di-nessuna', { a: esc(c?.titolo) })}` : _t('lens.segnata-come-festa-diversa-da')}</p><div class="row">${d.decision === 'same' ? b(_t('lens.non-e-questa-festa'), 'doppione', 'different') : b(_t('lens.e-la-stessa-festa'), 'doppione', 'same')}</div></div>`); }
    return o.join('');
  }
  function modulo(e, k) {
    const f = e[k], v = Array.isArray(f) ? '' : f.value ?? '', chiudi = `<div class="row"><button class="btn" type="submit">${_t('app.salva')}</button><button class="btn alt" type="button" data-a="chiudi">${_t('lens.annulla')}</button>${presente(e, k) ? `<button class="link" type="button" data-a="togli" data-c="${k}">${_t('lens.togli-dalla-scheda')}</button>` : ''}</div>`, l = `<span>${NOMI[k]}</span>`;
    let c;
    if (k === 'recurrences') { const q = f[0]; c = `<p class="small soft">${_t('lens.giorni-letti-indica-il-periodo', { a: q.byDay.length ? 'sì' : 'no' })}</p><div class="due"><label for="m-da">${_t('lens.dal-2')}<input id="m-da" name="da" type="date" required value="${esc(q.from || '')}"></label><label for="m-a">${_t('lens.al')}<input id="m-a" name="a" type="date" required value="${esc(q.until || '')}"></label></div>`; }
    else if (/Date$/.test(k)) c = `<label for="m-v">${l}<input id="m-v" name="v" type="date" required value="${esc(v)}"></label>`; else if (/Time$/.test(k)) c = `<label for="m-v">${l}<input id="m-v" name="v" type="time" required value="${esc(v)}"></label>`;
    else if (k === 'description') c = `<label for="m-v">${l}<textarea id="m-v" name="v" required>${esc(v)}</textarea></label>`; else if (k === 'freeEntry') c = `<div class="row"><button class="btn alt" type="button" data-a="valore" data-c="freeEntry" data-v="true">${_t('lens.si')}</button><button class="btn alt" type="button" data-a="valore" data-c="freeEntry" data-v="false">${_t('lens.no')}</button></div>`;
    else if (k === 'price') c = `<div class="due"><label for="m-v">${_t('lens.da-in-euro')}<input id="m-v" name="v" inputmode="decimal" required pattern="\\d+([.,]\\d{1,2})?" value="${esc(f.value?.min ?? '')}"></label><label for="m-x">${_t('lens.a-in-euro')}<input id="m-x" name="x" inputmode="decimal" pattern="\\d+([.,]\\d{1,2})?" value="${esc(f.value?.max ?? '')}"></label></div>`;
    else if (Array.isArray(f)) c = `<label for="m-v"><span>${_t('lens.uno-per-riga', { a: NOMI[k] })}</span><textarea id="m-v" name="v" required>${esc(f.map(x => (x.name || x).value).join('\n'))}</textarea></label>`;
    else c = `<label for="m-v">${l}<input id="m-v" name="v" required ${k === 'capacity' ? 'inputmode="numeric" pattern="\\d+"' : k === 'postalCode' ? 'inputmode="numeric" pattern="\\d{5}"' : k === 'province' ? 'pattern="[A-Za-z]{2}" maxlength="2"' : ''} value="${esc(v)}" autocomplete="off"></label>`;
    return `<form class="modulo" data-c="${k}">${c}${k === 'freeEntry' ? `<div class="row"><button class="btn alt" type="button" data-a="chiudi">${_t('lens.annulla')}</button></div>` : chiudi}</form>`;
  }
  function riga(e, k) {
    const liv = livello(e, k), w = avvisi(e, k), f = e[k], stato = Array.isArray(f) ? 'read' : f.state, t = testo(e, k), g = grezzo(e, k);
    const s = liv === 'rosso' ? ['x', _t('lens.da-sistemare'), ''] : w.some(x => x.level === 'confirm') ? ['!', _t('app.scegli'), ''] : liv ? ['!', _t('lens.incerto'), ''] : stato === 'corrected' ? ['mat', _t('lens.corretto'), 'ok'] : presente(e, k) ? ['ok', stato === 'confirmed' ? _t('lens.confermato') : _t('lens.letto'), 'ok'] : ['', _t('lens.assente'), ''];
    const geo = k === 'city' && e.geocoding?.proposedProvince ? `<span class="g">${_t('lens.provincia-proposta-dall-elenco-dei', { a: esc(e.geocoding.proposedProvince) })}</span>` : '';
    return `<div class="dato ${liv} ${S.sel === k ? 'scelto' : ''}" data-campo="${k}">${S.edit === k ? modulo(e, k) : `<button type="button" data-a="campo" data-c="${k}" aria-pressed="${S.sel === k}"><span class="n">${NOMI[k]}</span><span class="v">${esc(t || _t('lens.non-indicato'))}</span>${g ? `<span class="g">${_t('lens.sulla-locandina', { a: esc(g) })}</span>` : ''}${k === 'recurrences' ? f.map(q => `<span class="g">${esc(giorniCorti(q))}${q.openings.length ? `${_t('lens.orari')} ` + q.openings.map(o => o.from + '–' + o.to).join(' e ') : ''}</span>`).join('') : ''}${geo}<span class="s ${s[2]}">${s[0] ? ico(s[0]) : ''}${s[1]}</span></button>${domande(e, k)}`}</div>`;
  }
  function scheda(nuova) {
    const r = S.r, e = ev(), tutti = Object.keys(NOMI), quando = e.recurrences.length && !presente(e, 'startDate') ? ['recurrences'] : ['startDate', 'startTime', ...(e.recurrences.length ? ['recurrences'] : [])], base = ['title', ...quando, ...(presente(e, 'venue') ? ['venue'] : []), 'city'];
    const guarda = tutti.filter(k => !base.includes(k) && (livello(e, k) || S.edit === k && !presente(e, k))), letti = tutti.filter(k => !base.includes(k) && !guarda.includes(k) && presente(e, k)), mancano = tutti.filter(k => !base.includes(k) && !guarda.includes(k) && !presente(e, k) && !['recurrences', 'people', 'supporters'].includes(k));
    const ap = Regole.aperti(r), bl = e.warnings.filter(w => w.level === 'block'), cf = e.warnings.filter(w => w.level === 'confirm'), altri = ap.filter(w => w.evento !== e.id).length, passata = bl.some(w => w.code === 'PAST_DATE'), v = e === r.events[0] ? vivaDi(r) : null;
    schermo('scheda', _t('lens.controlla-la-scheda')); const aperti = [...main.querySelectorAll('details[open]')].map(d => d.id), y = scrollY;
    const st = bl.length ? ['rosso', 'x', passata ? _t('lens.bozza-bloccata-evento-passato') : _t('lens.bozza-bloccata'), passata ? _t('lens.mammuth-accetta-solo-feste-che') : bl.map(w => w.message).join(' ')] : cf.length ? ['ambra', '!', _t('lens.other-3', { n: cf.length }), ''] : altri ? ['ambra', '!', _t('lens.controlla-anche-l-altro-appuntamento'), ''] : r.confirmation ? ['verde', 'ok', _t('lens.scheda-confermata'), S.voce ? _t('lens.torna-all-elenco-per-mandarla') : _t('lens.ora-puoi-mandarla-a-mammuth')] : ['', 'ok', _t('lens.controlla-titolo-data-e-luogo'), _t('lens.tocca-un-campo-per-vederlo')];
    main.innerHTML = `<div class="wrap tavolo"><h1 class="nascosto">${_t('lens.scheda-letta-dalla-locandina')}</h1><section class="locandina" aria-label="${_t('app.locandina')}"><div class="vista"><div class="palco"><img src="${esc(S.vista)}" alt="${_t('lens.la-locandina-fotografata')}"></div><div class="attr"><button data-a="ruota" aria-label="${_t('lens.ruota-la-foto-e-rileggi')}" ${sorg ? '' : 'hidden'}>${ico('giro')}</button><button data-a="ritaglia" aria-label="${_t('lens.ritaglia-o-dividi-la-foto')}" ${sorg ? '' : 'hidden'}>${ico('taglia')}</button><button data-a="intera" aria-label="${_t('lens.mostra-la-locandina-intera')}">${ico('fuori')}</button></div></div></section>
      <section class="dati" aria-label="${_t('lens.scheda-evento')}"><button class="torna" data-a="esci">‹ ${S.voce ? _t('lens.tutte-le-foto') : _t('app.scansiona-locandina')}</button>${r.events.length > 1 ? `<div class="schede" role="tablist" aria-label="${_t('lens.appuntamenti-della-locandina')}">${r.events.map(x => `<button role="tab" id="t-${esc(x.id)}" aria-controls="corpo" aria-selected="${x.id === e.id}" tabindex="${x.id === e.id ? 0 : -1}" data-a="evento" data-v="${esc(x.id)}">${x.parentId ? esc(x.title.value || _t('lens.appuntamento')) : _t('lens.evento-principale')}</button>`).join('')}</div>` : ''}
      <div id="corpo" ${r.events.length > 1 ? `role="tabpanel" aria-labelledby="t-${esc(e.id)}"` : ''} style="display:grid;gap:16px">${v ? pannello(v, e) : ''}${v && passata ? '' : `<div class="stato ${st[0]}">${ico(st[1])}<div><b>${esc(st[2])}</b>${st[3] ? `<span>${esc(st[3])}</span>` : ''}</div></div>`}
      <div class="gruppo">${base.map(k => riga(e, k)).join('')}</div>${guarda.length ? `<h2>${_t('lens.da-guardare')}</h2><div class="gruppo">${guarda.map(k => riga(e, k)).join('')}</div>` : ''}
      ${letti.length ? `<details id="d-letti"><summary>${_t('lens.altri-dati-letti', { a: letti.length })}</summary>${letti.map(k => riga(e, k)).join('')}</details>` : ''}
      <details id="d-manca"><summary>${_t('lens.non-indicati-sulla-locandina', { a: mancano.length })}</summary><div class="dentro"><p class="small soft">${_t('lens.restano-vuoti-aggiungi-solo-cio')}</p><div class="manca">${mancano.map(k => `<button data-a="modifica" data-c="${k}">${NOMI[k]}</button>`).join('')}</div></div></details>
      <details id="d-reg"><summary>${_t('lens.registro-della-lettura')}</summary><div class="dentro">${registro()}</div></details></div></section></div>
      <div class="azioni"><div class="wrap"><button class="btn alt" data-a="correggi">${_t('lens.correggi-2')}</button><button class="btn alt" data-a="bozza">${_t('lens.salva-bozza')}</button><button class="btn ${r.confirmation ? 'alt' : ''}" data-a="conferma" ${r.confirmation || passata ? 'disabled' : ''}>${r.confirmation ? _t('lens.confermata') : _t('community.conferma')}</button><button class="btn" data-a="invia" ${Regole.pubblicabile(r) ? '' : 'disabled'}>${_t('community.invia')}</button></div></div>`;
    aperti.forEach(i => $('#' + i)?.setAttribute('open', '')); const img = main.querySelector('.palco img'); img.complete ? inquadra() : img.onload = inquadra; scrollTo({ top: nuova ? 0 : y, behavior: 'instant' });
    if (S.edit) { const m = main.querySelector('form.modulo :is(input,textarea,button)'); m?.focus({ preventScroll: true }); m?.closest('.dato').scrollIntoView({ block: innerWidth < 760 ? 'start' : 'center', behavior: 'instant' }); }
  }
  function registro() {
    const r = S.r, err = schema ? Regole.valida(r, schema) : [], n = r.corrections.length;
    return r.runs.map(x => `<dl class="reg"><dt>${_t('lens.lettura')}</dt><dd>${x.provider === 'mistral' ? _t('lens.motore-di-prova-con') : _t('lens.sul-dispositivo-con')} ${esc(x.model)}</dd><dt>${_t('lens.tempo')}</dt><dd>${_t('lens.secondi', { a: (x.durationMs / 1000).toLocaleString(Lingua.tag, { maximumFractionDigits: 1 }) })}</dd><dt>${_t('app.costo')}</dt><dd>${x.cost.amount ? `${_t('lens.circa-dollari', { a: x.cost.amount.toLocaleString(Lingua.tag) })}` : '0 €'}</dd>${x.error ? `<dt>${_t('lens.errore')}</dt><dd>${esc(x.error)}</dd>` : ''}</dl>`).join('') +
      `<dl class="reg"><dt>${_t('lens.schema')}</dt><dd>${esc(r.schemaVersion)}, ${err.length ? `${_t('lens.forma-da-correggere')} ` + esc(err[0]) : _t('lens.forma-valida')}</dd><dt>${_t('lens.correzioni')}</dt><dd>${n}</dd>${r.qrCodes.length ? `<dt>${_t('lens.qr')}</dt><dd>${r.qrCodes.map(q => esc(q.payload)).join('<br>')}</dd>` : ''}</dl>${r.warnings.map(w => `<p class="small soft">${esc(w.message)}</p>`).join('')}<details id="d-testo"><summary>${_t('lens.testo-grezzo')}</summary><div class="dentro"><pre>${esc(r.rawOcr.text || _t('lens.nessun-testo-letto'))}</pre></div></details><button class="btn alt" data-a="copia">${_t('lens.copia-scheda-e-correzioni-json')}</button>`;
  }

  /* Locandina: inquadra la zona del campo scelto */
  function inquadra(intera) {
    const v = main.querySelector('.vista'), p = main.querySelector('.palco'); if (!v || !S) return; const W = v.clientWidth, H = v.clientHeight, { width: iw, height: ih } = S.r.image, k = Math.min(W / iw, H / ih), w = iw * k, h = ih * k, z = zone(ev(), S.sel || '');
    p.style.width = w + 'px'; p.style.height = h + 'px'; p.querySelectorAll('.zona,.velo,.sopra,.barra').forEach(x => x.remove()); let s = 1, x = (W - w) / 2, y = (H - h) / 2;
    if (z.length && intera !== true) { const x0 = Math.min(...z.map(b => b.x)) * w, x1 = Math.max(...z.map(b => b.x + b.w)) * w, y0 = Math.min(...z.map(b => b.y)) * h, y1 = Math.max(...z.map(b => b.y + b.h)) * h; s = Math.max(1, Math.min(3.2, (W - 32) / (x1 - x0), (H - 40) / (y1 - y0) * .8)); const dentro = (a, tot, vis) => tot * s <= vis ? (vis - tot * s) / 2 : Math.min(0, Math.max(vis - tot * s, a)); x = dentro(W / 2 - (x0 + x1) / 2 * s, w, W); y = dentro(H / 2 - (y0 + y1) / 2 * s, h, H); }
    if (!p.style.transform && ultima) { p.style.transition = 'none'; p.style.transform = ultima; p.offsetWidth; p.style.transition = ''; }
    p.style.transform = ultima = `translate(${x}px,${y}px) scale(${s})`;
    if (z.length) { const o = document.createElement('div'); o.className = 'velo'; o.style.clipPath = `path(evenodd,"M0 0H${w}V${h}H0Z${z.map(b => `M${b.x * w} ${b.y * h}h${b.w * w}v${b.h * h}h${-b.w * w}Z`).join('')}")`; p.append(o); }
    for (const b of z) { const d = document.createElement('div'); d.className = 'zona'; const m = 3 / s; d.style.cssText = `left:${b.x * w - m}px;top:${b.y * h - m}px;width:${b.w * w + 2 * m}px;height:${b.h * h + 2 * m}px;border-width:${2 / s}px;outline-width:${2 / s}px`; p.append(d); }
    // La data di oggi si appoggia accanto a quella stampata, che resta leggibile.
    const viva = S.ev === S.r.events[0].id && vivaDi(S.r); if (!viva || !z.length || S.sel !== viva.campo) return;
    if (cambia(viva) && viva.caso !== 'diversa') for (const b of z) { const l = document.createElement('div'); l.className = 'barra'; l.style.cssText = `left:${b.x * w}px;top:${(b.y + b.h / 2) * h - 1 / s}px;width:${b.w * w}px;height:${2 / s}px`; p.append(l); }
    const o = document.createElement('div'); o.className = 'sopra ' + viva.caso; o.setAttribute('aria-hidden', 'true'); o.textContent = sopra(viva); o.style.transform = `scale(${1 / s})`; p.append(o);
    const giu = Math.max(...z.map(b => b.y + b.h)) * h, su = Math.min(...z.map(b => b.y)) * h, cx = (Math.min(...z.map(b => b.x)) + Math.max(...z.map(b => b.x + b.w))) / 2 * w, ow = o.offsetWidth, oh = o.offsetHeight, sx = Math.max(8, Math.min(W - ow - 8, x + cx * s - ow / 2)), sotto = y + giu * s + 8, sy = sotto + oh <= H - 4 ? sotto : Math.max(4, y + su * s - oh - 8);
    o.style.left = (sx - x) / s + 'px'; o.style.top = (sy - y) / s + 'px';
  }

  /* Invio: un messaggio WhatsApp già scritto. Parte solo quando la persona lo manda. */
  const wa = t => `https://wa.me/${numero}?text=${encodeURIComponent(t)}`;
  function testoScheda(r) {
    const e = r.events[0], d = e.duplicates[0], prezzo = e.freeEntry.value ? _t('lens.ingresso-libero') : testo(e, 'price'), ap = q => Lingua.lista(q.openings.map(o => `${o.from}-${o.to}`));
    const l = [[_t('sito.festa'), e.title.value], [_t('app.tipo'), Regole.tipoDetto(e.eventType.value)], [_t('app.quando'), e.startDate.value && quando(e) + (e.endDate.value ? `${_t('lens.fino-a-2', { a: corta(e.endDate.value) })}` : '')], [_t('lens.aperture'), e.recurrences.map(q => q.dates.length ? `${_t('lens.giorni-dal-al-2', { a: q.raw, b: q.dates.length, c: corta(q.dates[0]), d: corta(q.dates.at(-1)), e: ap(q) ? ', ' + ap(q) : '' })}` : q.raw).join('; ')], [_t('app.dove'), [e.venue.value, e.addressRaw.value, e.city.value, e.province.value || e.geocoding?.proposedProvince].filter(Boolean).join(', ')], [_t('lens.prezzo'), prezzo], [_t('app.organizza'), testo(e, 'organizers').replace(/\n/g, ', ')], ...r.events.slice(1).map(x => [_t('lens.appuntamento'), [x.title.value, x.startDate.value && quando(x)].filter(Boolean).join(', ')]), [_t('lens.aggiorna-la-scheda'), d?.decision === 'same' && `${location.origin}/scheda/${d.eventId}`]];
    return l.filter(x => x[1]).map(([k, v]) => `${k}: ${v}`).join('\n');
  }
  function invia(schede) {
    const una = schede.length === 1, t = `${_t('lens.ciao-mammuth-ho-controllato-titolo', { a: una ? _t('lens.ti-mando-una-festa-letta') : `${_t('lens.ti-mando-feste-lette-da', { a: schede.length })}`, b: schede.map(testoScheda).join('\n\n'), c: una ? _t('lens.la-foto') : _t('lens.le-foto') })}`, m = Motore.moderate(schede.map(testoScheda).join('\n').replace(/https?:\S+/g, ''), { poster: true }), passa = m.outcome === 'passa';
    foglio.innerHTML = `<div class="in"><h2 id="lens-foglio-t">${una ? _t('lens.manda-la-scheda-a-mammuth') : `${_t('lens.manda-schede-a-mammuth', { a: schede.length })}`}</h2><pre>${esc(t)}</pre><p class="small">${passa ? _t('lens.si-apre-whatsapp-con-questo') : esc(m.message || _t('lens.il-testo-contiene-parole-che'))}</p><div class="row">${passa ? `<a class="btn" href="${esc(wa(t))}" target="_blank" rel="noopener">${_t('lens.apri-whatsapp')}</a>` : ''}<button class="btn alt" data-a="chiudi-foglio">${_t('belfort.chiudi')}</button></div></div>`; foglio.showModal();
  }
  // Nella bozza entra una copia leggera della foto, così ne stanno molte.
  async function archivia(x) {
    const c = document.createElement('canvas'), i = new Image(); i.src = x.vista; await i.decode().catch(() => {}); const k = Math.min(1, 900 / Math.max(i.width, i.height)) || 1; c.width = i.width * k; c.height = i.height * k; let vista = x.vista; if (c.width) { c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); vista = c.toDataURL('image/jpeg', .72); }
    const b = mem.leggi(CH, []).filter(y => y.r.posterId !== x.r.posterId); b.unshift({ ...x, vista, sel: null, edit: null, voce: null }); return mem.scrivi(CH, b);
  }
  async function salva() { const ok = await archivia(S); if (ok) mem.scrivi(AP, null); avvisa(ok ? _t('lens.bozza-salvata-su-questo-dispositivo') : _t('lens.spazio-esaurito-su-questo-dispositivo')); }
  const riapri = x => { S = { ...x, aperto: Date.now(), apertoIso: new Date().toISOString() }; sorg = null; turno++; passo(); pronti().then(() => { ricalcola(); S.rapida = false; S.sel = primo(); scheda(true); }, () => errore([_t('lens.non-riesco-a-caricare-i'), _t('luoghi.controlla-la-connessione-e-riprova')], () => riapri(x))); };

  const A = {
    // Un tocco solo: chi manda ha davanti titolo, data e luogo.
    tutto: () => { S.rapida = false; S.sel = primo(); passo(); scheda(true); }, manda: () => { if (!S.r.confirmation) { conferma(S); mem.scrivi(AP, { ...S, voce: null }); archivia(S); } invia([S.r]); },
    fotocamera: b => fotocamera(b.dataset.v === 'molte'), dividi: async b => { const q = coda.find(x => x.id === b.dataset.v), c = await Riquadri.apri(q.file); dividi(q.file, c, Riquadri.analizza(c), q.id); },
    ritaglia: async () => { const f = sorg, v = S.voce, c = await Riquadri.apri(f).catch(() => null); if (!c) return avvisa(_t('lens.questa-foto-non-si-apre-2')); dividi(f, c, Riquadri.analizza(c), v); },
    scansiona: () => { file.multiple = true; file.value = ''; file.click(); }, esci: () => history.state?.lens && !(S?.voce && coda) ? history.back() : indietro(),
    controlla: b => { const q = coda.find(x => x.id === b.dataset.v); S = q.s; S.aperto = Date.now(); S.apertoIso = new Date().toISOString(); sorg = q.file; ultima = ''; Regole.valuta(S.r, { oggi: oggi(), catalogo }); S.rapida = false; S.sel = primo(); scheda(true); }, scarta: b => { const q = coda.find(x => x.id === b.dataset.v); if (q.s) mem.scrivi(CH, mem.leggi(CH, []).filter(x => x.r.posterId !== q.s.r.posterId)); coda = coda.filter(x => x !== q); coda.length ? disegnaCoda() : A.esci(); },
    'conferma-pronte': async () => { const l = gruppi().pronta; for (const q of l) { conferma(q.s); await archivia(q.s); } disegnaCoda(); $('[data-a=invia-coda]')?.focus({ preventScroll: true }); avvisa(l.length === 1 ? _t('lens.scheda-confermata-2') : `${_t('lens.schede-confermate', { a: l.length })}`); }, 'invia-coda': () => invia(gruppi().confermata.map(q => q.s.r)),
    riprendi: () => riapri(mem.leggi(AP, null)), apri: b => riapri(mem.leggi(CH, [])[+b.dataset.i]),
    elimina: b => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = _t('lens.elimina-davvero'); return; } const l = mem.leggi(CH, []); l.splice(+b.dataset.i, 1); mem.scrivi(CH, l); inizio(); avvisa(_t('lens.bozza-eliminata')); },
    campo: b => { S.sel = b.dataset.c; main.querySelectorAll('.dato').forEach(x => { const s = x.dataset.campo === S.sel; x.classList.toggle('scelto', s); x.querySelector('[data-a=campo]')?.setAttribute('aria-pressed', s); }); inquadra(); if (!zone(ev(), S.sel).length) avvisa(presente(ev(), S.sel) ? _t('lens.valore-scritto-da-te-non') : _t('lens.questo-dato-non-e-sulla')); },
    intera: () => inquadra(true), ruota: () => leggi(sorg, (S.giri + 1) % 4), evento: b => { S.ev = b.dataset.v; S.edit = null; S.sel = primo(); scheda(); $('#t-' + CSS.escape(S.ev))?.focus({ preventScroll: true }); },
    modifica: b => { S.edit = S.sel = b.dataset.c; mostra(); }, chiudi: () => { const k = S.edit; S.edit = null; mostra(); fuoco(k); }, correggi: () => { S.edit = S.sel || 'title'; if (!NOMI[S.edit] || S.edit === 'recurrences' && !ev().recurrences.length) S.edit = 'title'; S.sel = S.edit; scheda(); },
    togli: b => { const k = b.dataset.c, e = ev(); if (Array.isArray(e[k])) { correggi(e, k, [], 'removed'); e[k] = []; annulla(); } else scriviCampo(e, k, null); fatto(k); },
    valore: b => { const k = b.dataset.c, v = b.dataset.v; scriviCampo(ev(), k, k === 'freeEntry' ? v === 'true' : v); fatto(k); }, 'conferma-campo': b => { scriviCampo(ev(), b.dataset.c, ev()[b.dataset.c].value); fatto(b.dataset.c); },
    'giorni-ok': b => { const e = ev(); e.recurrences.forEach(q => { q.needsConfirmation = false; q.question = null; }); S.r.corrections.push({ eventId: e.id, field: 'recurrences', before: null, after: e.recurrences.map(q => q.dates), kind: 'confirmed', at: new Date().toISOString(), reviewer: 'r-1' }); annulla(); fatto('recurrences'); },
    provincia: b => { const e = ev(); correggi(e, 'province', b.dataset.v, 'filled'); e.province = { ...Regole.vuoto(), value: b.dataset.v, origin: 'human', state: 'corrected' }; annulla(); fatto('city'); },
    ambito: b => { const e = ev(), v = b.dataset.v; S.r.corrections.push({ eventId: e.id, field: 'categories', before: e.categories, after: v ? [v] : [], kind: 'filled', at: new Date().toISOString(), reviewer: 'r-1' }); e.categories = v ? [v] : []; annulla(); fatto('eventType'); },
    doppione: b => { const e = ev(), v = b.dataset.v || null; S.r.corrections.push({ eventId: e.id, field: 'duplicates', before: e.duplicates[0].decision, after: v, kind: 'filled', at: new Date().toISOString(), reviewer: 'r-1' }); e.duplicates[0].decision = v; annulla(); fatto('title'); },
    conferma: () => { const a = Regole.aperti(S.r); if (a.length) { const w = a.find(x => x.evento === S.ev) || a[0]; S.ev = w.evento; S.sel = w.field; scheda(); fuoco(w.field, true); return avvisa(a.length === 1 ? `${_t('lens.manca-una-scelta')} ` + w.message : `${_t('lens.mancano-scelte', { a: a.length })} ` + w.message); }
      conferma(S); S.edit = null; ricalcola(); scheda(true); main.querySelector('[data-a=invia]').focus({ preventScroll: true }); avvisa(_t('lens.scheda-confermata-2')); },
    bozza: salva, invia: () => invia([S.r]), 'chiudi-foglio': () => foglio.close(),
    copia: async () => { const t = JSON.stringify(S.r, null, 1); try { await navigator.clipboard.writeText(t); avvisa(_t('lens.scheda-copiata')); } catch { foglio.innerHTML = `<div class="in"><h2 id="lens-foglio-t">${_t('lens.copia-la-scheda')}</h2><textarea id="copia-t" readonly aria-label="${_t('lens.scheda-in-formato-json')}">${esc(t)}</textarea><button class="btn" data-a="chiudi-foglio">${_t('belfort.chiudi')}</button></div>`; foglio.showModal(); $('#copia-t').select(); } }
  };
  const fuoco = (k, centro) => { const b = main.querySelector(`[data-campo="${k}"] button`); b?.closest('details')?.setAttribute('open', ''); b?.focus({ preventScroll: !centro }); if (centro) b?.closest('.dato').scrollIntoView({ block: innerWidth < 760 ? 'start' : 'center', behavior: 'instant' }); };
  const fatto = k => { S.edit = null; ricalcola(); if (S.rapida) return S.server && !S.r.confirmation ? prosegui() : mostra(); scheda(); fuoco(k); inquadra(); };
  function conferma(x) {
    x.r.confirmation = { reviewer: 'r-1', openedAt: x.apertoIso, confirmedAt: new Date().toISOString(), seconds: Math.round((Date.now() - x.aperto) / 100) / 10 };
    for (const e of x.r.events) { if (e.geocoding) e.geocoding.confirmed = true; for (const k of Regole.CAMPI) if (e[k].state === 'uncertain') { x.r.corrections.push({ eventId: e.id, field: k, before: e[k].value, after: e[k].value, kind: 'confirmed', at: x.r.confirmation.confirmedAt, reviewer: 'r-1' }); e[k].state = 'confirmed'; } }
    Regole.valuta(x.r, { oggi: oggi(), catalogo });
  }
  // Dalla scheda aperta da un gruppo si torna al gruppo, altrimenti all'inizio.
  function indietro() { if (foglio.open) foglio.close(); const era = radice.dataset.schermo; if (era === 'camera' && prese.length) return avviaCoda(prese.splice(0)); if (coda && (era === 'camera' || era === 'riquadri')) { passo(); return corre !== turno && coda.some(y => y.stato === 'attesa' || y.stato === 'lettura') ? avviaCoda([]) : disegnaCoda(true); } if (radice.dataset.schermo === 'lettura') turno++; if (coda && S?.voce) { const x = S; S = null; mem.scrivi(AP, null); if (!x.muta || x.r.corrections.length) archivia(x); const q = coda.find(y => y.id === x.voce); if (q) q.stato = x.muta && !x.r.corrections.length ? 'vuota' : 'letta'; passo(); return corre !== turno && coda.some(y => y.stato === 'attesa' || y.stato === 'lettura') ? avviaCoda([]) : disegnaCoda(true); } inizio(); }

  // La pagina pubblicata non ha il motore: la domanda si fa una volta e senza risposta tutto resta com'è.
  const cercaMotore = () => fetch(API).then(r => r.ok ? r.json() : null).then(m => { if (!m?.attivo) return; motore = m; if (catalogo.length) catalogo = Regole.conArchivio(catalogo, m.feste); const a = $('.motore'), b = $('.resta'); if (a) a.hidden = false; if (b) b.hidden = true; }).catch(() => {});
  // Al cambio di lingua si ridisegna la schermata aperta. Lettura, fotocamera e ritaglio non si interrompono: seguono alla schermata dopo.
  Lingua.cambia(() => { if (!radice?.isConnected) return; const s = radice.dataset.schermo; file.setAttribute('aria-label', _t('lens.foto-della-locandina')); if (S?.r) Regole.valuta(S.r, { oggi: oggi(), catalogo }); if (coda) for (const q of coda) if (q.s) Regole.valuta(q.s.r, { oggi: oggi(), catalogo }); if (s === 'inizio') { const y = scrollY; inizio(); scrollTo(0, y); } else if (s === 'coda') disegnaCoda(); else if (s === 'esito') risposta(); else if (s === 'scheda') scheda(); });
  function monta(el) {
  radice = el; numero = el.dataset.numero;
  el.innerHTML = `<div class="lens-vista"></div><input type="file" accept="image/*" hidden aria-label="${_t('lens.foto-della-locandina')}"><dialog class="lens-foglio" aria-labelledby="lens-foglio-t"></dialog><p class="lens-avviso" role="status"></p>`; [main, file, foglio, avviso] = el.children;
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b); });
  main.addEventListener('keydown', e => { if (e.target.role === 'tab' || e.target.getAttribute('role') === 'tab') { const l = [...main.querySelectorAll('[role=tab]')], i = l.indexOf(e.target), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); l[(i + d + l.length) % l.length].click(); } } else if (e.key === 'Escape' && radice.dataset.schermo === 'camera') A.esci(); else if (e.key === 'Escape' && S?.edit) A.chiudi(); });
  main.addEventListener('submit', x => {
    x.preventDefault(); const k = x.target.dataset.c, e = ev(), d = new FormData(x.target), v = String(d.get('v') || '').trim();
    if (k === 'recurrences') { const da = d.get('da'), a = d.get('a'); if (a < da) return avvisa(_t('regole.la-fine-viene-prima-dell')); const prima = e.recurrences.map(q => q.dates); e.recurrences.forEach(q => { q.from = da; q.until = a; q.dates = Regole.giorni(q); q.needsConfirmation = !q.dates.length; q.question = q.dates.length ? null : 'lens.in-questo-periodo-non-cade'; }); S.r.corrections.push({ eventId: e.id, field: k, before: prima, after: e.recurrences.map(q => q.dates), kind: 'fixed', at: new Date().toISOString(), reviewer: 'r-1' }); annulla(); return fatto(k); }
    if (!v) return avvisa(_t('lens.scrivi-un-valore-oppure-togli'));
    if (Regole.LISTE.includes(k) || ['organizers', 'supporters', 'people'].includes(k)) { const righe = v.split('\n').map(s => s.trim()).filter(Boolean), prima = e[k].map(x => (x.name || x).value), umano = t => ({ ...Regole.vuoto(), value: t, origin: 'human', state: 'corrected' }); const nuovi = righe.map(t => { const era = e[k].find(x => (x.name || x).value === t); return era || (Regole.LISTE.includes(k) ? umano(t) : k === 'people' ? { name: umano(t), role: Regole.vuoto() } : { name: umano(t), role: k === 'organizers' ? 'organizer' : 'unknown', roleRaw: null }); }); S.r.corrections.push({ eventId: e.id, field: k, before: prima, after: righe, kind: prima.length ? 'fixed' : 'filled', at: new Date().toISOString(), reviewer: 'r-1' }); e[k] = nuovi; annulla(); return fatto(k); }
    const n = s => +String(s).replace(',', '.'); scriviCampo(e, k, k === 'price' ? { min: n(v), max: d.get('x') ? n(d.get('x')) : n(v), currency: 'EUR', note: e.price.raw } : k === 'capacity' ? +v : k === 'province' ? v.toUpperCase() : k === 'eventType' ? Regole.tipoDa(v) : v); if (k === 'city' && !Lettura.cercaComune(v).length) avvisa(_t('lens.comune-non-trovato-nell-elenco')); fatto(k);
  });
  const prendiFoto = l => { if (!l?.length || radice.dataset.schermo === 'scheda') return; if (radice.dataset.schermo === 'esito' && !S?.voce) S = null; coda || l.length > 1 ? avviaCoda(l) : guarda(l[0]); }; prendi = prendiFoto;
  file.addEventListener('change', () => prendi(file.files));
  el.addEventListener('dragover', e => e.preventDefault()); el.addEventListener('drop', e => { e.preventDefault(); prendi(e.dataTransfer?.files); });
  foglio.addEventListener('click', e => { if (e.target === foglio) foglio.close(); });
  if (history.state?.lens) history.replaceState(null, '');
  inizio(); if (el.dataset.motore) cercaMotore();
  }
  addEventListener('popstate', () => { if (radice?.isConnected && radice.dataset.schermo !== 'inizio') indietro(); });
  // Con lo schermo spento o l'app in secondo piano la fotocamera si spegne.
  addEventListener('visibilitychange', () => { if (document.hidden && radice?.isConnected && radice.dataset.schermo === 'camera') indietro(); });
  addEventListener('resize', () => { if (radice?.isConnected) inquadra(); });
  return { monta };
})();
