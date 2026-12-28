/* MAMMUTH Lens: dalla foto di una locandina a una scheda confermata da una persona, da mandare a Mammuth.
   Due flussi: manuale, una foto alla volta; automatico, più foto lette e divise da sole. In nessuno dei due parte qualcosa senza conferma. */
const Lens = (() => {
  let radice, main, foglio, avviso, file, numero;
  const $ = s => radice.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), plain = Lettura.plain;
  const P = { taglia: 'M7 3v14h14M3 7h14v14',  ok: 'M5 12.500l4.500 4.500L19 7', '!': 'M12 7v6M12 17v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', x: 'M8.500 8.500l7 7M15.500 8.500l-7 7M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', mat: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', foto: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z', giro: 'M19 12a7 7 0 1 1-2.500-5.400M17 3v4h-4', fuori: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5' };
  const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
  const NOMI = { title: 'Titolo', subtitle: 'Sottotitolo', description: 'Programma e descrizione', eventType: 'Tipo di evento', startDate: 'Data di inizio', startTime: 'Ora di inizio', endDate: 'Data di fine', endTime: 'Ora di fine', recurrences: 'Giorni e orari di apertura', venue: 'Luogo', addressRaw: 'Indirizzo', city: 'Città', province: 'Provincia', postalCode: 'CAP', organizers: 'Organizzatori', supporters: 'Sostenitori', people: 'Persone', price: 'Prezzo', freeEntry: 'Ingresso libero', booking: 'Prenotazione', capacity: 'Capienza', phones: 'Telefono', emails: 'Email', websites: 'Sito', socials: 'Social' };
  const CH = 'mammuth-lens-bozze', AP = 'mammuth-lens-aperta', oggi = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const FOTO = 12, ST = 'mammuth-lens-flusso';
  // S è la scheda aperta, coda sono le foto del flusso automatico.
  let S = null, coda = null, modo = 'manuale', turno = 0, corre = 0, catalogo = [], schema = null, timer;
  const mem = { leggi: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, scrivi: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
  const avvisa = t => { clearTimeout(timer); avviso.textContent = t; timer = setTimeout(() => avviso.textContent = '', 5200); };
  const json = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.json(); };
  // Si riprova a ogni lettura finché non arrivano: una rete caduta non blocca la pagina.
  let dati; const pronti = () => dati ??= Promise.all([json('/mammuth/geo/punti.json'), json('/mammuth/lens/catalogo.json'), json('/mammuth/lens/schema.json')]).then(([c, k, s]) => { Lettura.comuni(c.it); catalogo = k; schema = s; }).catch(e => { dati = null; throw e; });
  const giorno = d => new Date(d + 'T12:00Z').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  const corta = d => new Date(d + 'T12:00Z').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const quando = e => e.startDate.value ? corta(e.startDate.value) + (e.startTime.value ? ', ore ' + e.startTime.value : '') : e.recurrences[0]?.dates.length ? `${e.recurrences[0].dates.length} giorni, dal ${corta(e.recurrences[0].dates[0])}` : e.startDate.raw ? e.startDate.raw + ', anno da scegliere' : 'Data non trovata';
  const dove = e => [e.venue.value || e.addressRaw.value, e.city.value].filter(Boolean).join(', ') || 'Luogo non trovato';
  const schermo = (nome, titolo) => { if (nome !== 'camera') Scatto.ferma(); main.onclick = null; document.querySelectorAll('header,.piede').forEach(x => x.inert = nome === 'camera'); radice.dataset.schermo = nome; document.body.toggleAttribute('data-lens', ['scheda', 'coda', 'camera', 'riquadri'].includes(nome)); document.title = titolo + ' | Mammuth'; };
  // Il tasto Indietro del telefono esce dalla scheda, non dalla pagina.
  const passo = () => { if (!history.state?.lens) history.pushState({ lens: 1 }, ''); };

  /* Inizio */
  function inizio() {
    turno++; S = null; coda = null; schermo('inizio', 'Scansiona locandina'); const b = mem.leggi(CH, []), ap = mem.leggi(AP, null), voce = (v, t, d) => `<label for="m-${v}"><input type="radio" name="modo" id="m-${v}" value="${v}" ${modo === v ? 'checked' : ''}>${t}<small>${d}</small></label>`;
    main.innerHTML = `<div class="wrap"><section class="apre"><h1>Scansiona locandina</h1><p class="lead">Fotografa il manifesto di una sagra o di una festa. Mammuth lo legge sul tuo dispositivo, tu confermi. Va bene anche una bacheca con più manifesti.</p><fieldset class="modi"><legend>Come vuoi procedere?</legend>${voce('manuale', 'Una alla volta', 'Controlli la scheda accanto alla locandina.')}${voce('automatico', 'Più foto insieme', `Fino a ${FOTO}. Le legge da solo e ti mostra quali sono pronte e quali da controllare.`)}</fieldset><div class="row">${Scatto.cePossibile() ? `<button class="btn" data-a="fotocamera">${ico('foto')}Apri la fotocamera</button>` : ''}<button class="btn ${Scatto.cePossibile() ? 'alt' : ''}" data-a="scansiona"><span>${modo === 'automatico' ? 'Scegli le foto' : 'Scegli una foto'}</span></button></div>${ap ? '<button class="link" data-a="riprendi">Riprendi la scheda lasciata aperta</button>' : ''}<p class="small soft">La foto non lascia il dispositivo. La prima lettura scarica circa 4 MB. Niente viene inviato senza la tua conferma.</p></section>
      ${b.length ? `<section class="blocco"><h2>Bozze su questo dispositivo</h2><ul class="elenco">${b.map((x, i) => `<li>${x.vista ? `<img src="${esc(x.vista)}" alt="">` : ''}<div><b>${esc(nomeDi(x.r))}</b><span class="soft">${STATI[Regole.esito(x.r)][0]}</span></div><div class="fa"><button class="link" data-a="apri" data-i="${i}" aria-label="Apri ${esc(nomeDi(x.r))}">Apri</button><button class="link" data-a="elimina" data-i="${i}" aria-label="Elimina ${esc(nomeDi(x.r))}">Elimina</button></div></li>`).join('')}</ul></section>` : ''}</div>`;
    scrollTo(0, 0);
  }
  const nomeDi = r => r.events[0].title.value || 'Senza titolo', STATI = { pronta: ['Pronta da confermare', 'ok', 'ok'], controlla: ['Da controllare', 'ambra', '!'], bloccata: ['Bloccata', 'rosso', 'x'], confermata: ['Confermata', 'ok', 'ok'] };

  /* Lettura: la stessa per i due flussi */
  async function leggiFoto(sorgente, giri, { fermo, vista, avanza }) {
    let img; try { [img] = await Promise.all([Motori.prepara(sorgente, giri), pronti()]); } catch (e) { throw String(e.message) === 'immagine' ? ['Questa foto non si apre', 'Prova con un’immagine JPEG o PNG. I PDF non si possono ancora leggere.'] : ['Non riesco a caricare i dati di lettura', 'Controlla la connessione e riprova.']; }
    if (fermo()) return null; vista(img.vista); let ris, ko = null, fase = 0, prima = 0; const t0 = Date.now();
    try { ris = await Motori.tesseract.extractPoster(img, { onProgress: p => { if (fermo()) return; if (p < prima - .5) fase = 1; prima = p; avanza(Math.min(.98, (fase + p) / 2)); } }); } catch { ko = 'lettura non riuscita'; }
    if (fermo()) return null; if (ko) { ris = Motori.risultato(Motori.tesseract, { text: '', blocks: [] }, { events: [], logos: [] }, new Date(t0).toISOString(), Date.now() - t0); ris.run.error = ko; }
    const qr = await Motori.qr(img.vista), r = Regole.scheda({ risultato: ris, immagine: img, qr, posterId: 'p-' + (img.sha256 || Date.now().toString(16)).slice(0, 12) }); if (fermo()) return null;
    Regole.valuta(r, { oggi: oggi(), catalogo }); return { r, vista: img.vista, giri, ev: r.events[0].id, sel: null, edit: null, aperto: Date.now(), apertoIso: new Date().toISOString(), muta: ko || !r.rawOcr.blocks.length };
  }
  /* Prima della lettura: fotocamera e riquadri */
  // Le foto già ritagliate, o dichiarate intere dalla persona, non si controllano due volte.
  const intere = new WeakSet(), posto = () => FOTO - (coda?.length || 0); let prese = [];
  function fotocamera() {
    const molte = modo === 'automatico' || !!coda; prese = []; passo(); schermo('camera', 'Fotocamera');
    Scatto.camera(main, { molte, massimo: molte ? posto() : 1, scatta: (f, ultima) => { if (!molte) return prendi([f]); prese.push(f); if (ultima) avviaCoda(prese.splice(0)); }, chiudi: () => prese.length ? avviaCoda(prese.splice(0)) : A.esci(), galleria: () => { indietro(); A.scansiona(); },
      nega: k => errore(k === 'negata' ? ['La fotocamera è bloccata', 'Consentila nelle impostazioni del browser per questo sito, oppure scegli una foto già scattata.'] : k === 'persa' ? ['La fotocamera si è chiusa', 'Riaprila, oppure scegli una foto già scattata.'] : ['Nessuna fotocamera disponibile', 'Scegli una foto già scattata.'], fotocamera) });
  }
  // Una foto sola: si divide se contiene più manifesti, altrimenti si legge subito.
  async function guarda(f) {
    const io = ++turno; passo(); schermo('lettura', 'Controllo la foto'); main.innerHTML = '<div class="wrap legge"><h1 class="segno" role="status">Controllo la foto</h1><progress max="1" aria-label="Controllo della foto"></progress><button class="btn alt" data-a="esci">Annulla</button></div>'; scrollTo(0, 0); await new Promise(r => setTimeout(r, 30));
    let c, l = []; try { c = await Riquadri.apri(f); if (io !== turno) return; l = Riquadri.analizza(c); } catch { /* La lettura spiega da sola perché la foto non si apre. */ } if (io !== turno) return; if (c && Riquadri.daChiedere(l)) dividi(f, c, l); else leggi(f);
  }
  function dividi(f, c, l, voce) {
    turno++; passo(); S = null; schermo('riquadri', 'Dividi la foto'); scrollTo(0, 0); const q = voce && coda.find(x => x.id === voce);
    Scatto.riquadri(main, c, l, { massimo: q ? posto() + 1 : FOTO, chiudi: () => A.esci(), intera: () => { intere.add(f); if (q) { q.stato = 'attesa'; q.s = null; avviaCoda([]); } else leggi(f); },
      leggi: fs => { fs.forEach(x => intere.add(x)); if (q) { coda.splice(coda.indexOf(q), 1); avviaCoda(fs); } else if (fs.length === 1) leggi(fs[0]); else avviaCoda(fs); } });
  }
  async function leggi(sorgente, giri = 0) {
    const io = ++turno, fermo = () => io !== turno, dallaCoda = coda && S?.voce; passo(); schermo('lettura', 'Lettura della locandina');
    main.innerHTML = `<div class="wrap legge"><img alt="Locandina in lettura" hidden><h1 class="segno" role="status">Leggo la locandina</h1><progress max="1" aria-label="Avanzamento della lettura"></progress><button class="btn alt" data-a="esci">Annulla</button></div>`; scrollTo(0, 0);
    try {
      const x = await leggiFoto(sorgente, giri, { fermo, vista: v => { const f = $('.legge img'); f.src = v; f.hidden = false; }, avanza: v => { const b = $('progress'); if (b) b.value = v; } }); if (!x) return;
      S = x; sorg = sorgente; ultima = ''; if (dallaCoda) { S.voce = dallaCoda; coda.find(q => q.id === dallaCoda).s = S; } S.sel = primo(); ricalcola(); scheda(true);
      if (S.muta) avvisa(S.r.runs[0].error ? 'La lettura non è riuscita. Puoi riprovare o compilare la scheda a mano.' : 'Non ho trovato testo leggibile. Prova a ruotare la foto o a scattarla più da vicino.');
    } catch (e) { if (!fermo()) errore(Array.isArray(e) ? e : ['La lettura si è interrotta', 'Riprova con la stessa foto.'], () => leggi(sorgente, giri)); }
  }
  let sorg = null, ultima = '', prendi = () => {};
  const invito = () => wa('Ciao Mammuth! Ti mando la locandina di una festa.\n\nComune e luogo:\nDa dove arriva la locandina:\n\n(allego la foto)');
  function errore([t, d], riprova) { schermo('errore', t); main.innerHTML = `<div class="wrap legge"><h1 class="segno" role="alert">${t}</h1><p class="soft">${d}</p><div class="row"><button class="btn" data-a="scansiona">Scegli un’altra foto</button><button class="btn alt" data-riprova>Riprova</button></div><a class="btn alt" href="${esc(invito())}" target="_blank" rel="noopener">Manda la foto su WhatsApp</a><button class="link" data-a="esci">Torna indietro</button></div>`; $('[data-riprova]').onclick = riprova; }

  /* Flusso automatico: legge le foto una dopo l'altra e le divide. Non conferma e non invia nulla da solo. */
  async function avviaCoda(foto) {
    const io = ++turno, fermo = () => io !== turno, liberi = FOTO - (coda?.length || 0), scelte = [...foto].slice(0, liberi); if (!coda) coda = []; S = null; passo();
    coda.push(...scelte.map(f => ({ id: 'f' + Math.random().toString(36).slice(2, 9), nome: f.name, file: f, stato: 'attesa', s: null }))); if (foto.length > liberi) avvisa(`Leggo al massimo ${FOTO} foto per volta: ${foto.length - liberi} sono rimaste fuori.`);
    corre = io; disegnaCoda(true);
    for (let q; (q = coda?.find(x => x.stato === 'attesa' || x.stato === 'lettura')) && !fermo();) {
      q.stato = 'lettura'; aggiornaCoda();
      // Una bacheca si divide solo se lo dice una persona: qui si mette da parte e si va avanti.
      if (!intere.has(q.file)) { let l = []; try { const c = await Riquadri.apri(q.file); if (fermo()) return; l = Riquadri.analizza(c); } catch { /* L'errore lo racconta la lettura. */ } if (fermo()) return; if (l.length > 1 && Riquadri.daChiedere(l)) { q.stato = 'bacheca'; q.quanti = l.length; aggiornaCoda(); continue; } }
      try { const x = await leggiFoto(q.file, 0, { fermo, vista: () => {}, avanza: v => { q.a = v; const b = radice.dataset.schermo === 'coda' && $('progress'); if (b) b.value = avanti(); } }); if (!x) return; x.voce = q.id; x.sel = null; q.s = x; q.stato = x.muta ? 'vuota' : 'letta'; if (!x.muta) await archivia(x); } catch (e) { if (fermo()) return; q.stato = 'errore'; q.perche = Array.isArray(e) ? e[0] : 'Lettura interrotta'; }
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
    schermo('coda', 'Più locandine'); const g = gruppi(), inCorso = g.attesa.length, y = scrollY, f = document.activeElement?.dataset, tieni = f?.a && [f.a, f.v];
    const motivo = r => { const v = vivaDi(r); return v && v.caso !== 'uguale' && !(v.caso === 'passata' && !v.ora) ? v.caso === 'passata' ? `Carta vecchia. La festa torna ${v.ora.da === v.ora.a ? giorno(v.ora.da) : periodo(v.ora)}.` : VIVA[v.caso](v) + '.' : avvisoDi(r); }, avvisoDi = r => r.events.flatMap(e => e.warnings).find(w => w.level === 'block')?.message || Regole.aperti(r)[0]?.message || 'Una parte del testo è incerta.';
    const riga = (q, k) => { const e = q.s?.r.events[0], n = q.s && k !== 'persa' ? nomeDi(q.s.r) : q.nome || 'Foto', altri = q.s ? q.s.r.events.length - 1 : 0; return `<li>${q.s ? `<img src="${esc(q.s.vista)}" alt="">` : ''}<div><b>${esc(n)}</b>${k === 'persa' ? `<span>${esc(q.perche || 'Nessun testo leggibile')}</span>` : k === 'bacheca' ? `<span class="soft">${q.quanti} riquadri trovati. Controllali prima della lettura.</span>` : k === 'attesa' ? `<span class="soft">${q.stato === 'lettura' ? 'In lettura' : 'In attesa'}</span>` : `<span>${esc(quando(e))}</span><span>${esc(dove(e))}</span>${altri ? `<span class="soft">${altri === 1 ? 'Un appuntamento collegato' : altri + ' appuntamenti collegati'}</span>` : ''}${k === 'controlla' || k === 'bloccata' ? `<span class="soft">${esc(motivo(q.s.r))}</span>` : k === 'doppia' ? '<span class="soft">Stessa festa di un’altra foto: ne parte una sola.</span>' : ''}`}</div>${k === 'attesa' ? '' : '<div class="fa">'}${k === 'bacheca' ? `<button class="link" data-a="dividi" data-v="${q.id}" aria-label="Dividi ${esc(n)}">Dividi</button>` : k === 'attesa' || k === 'doppia' || !q.s ? '' : `<button class="link" data-a="controlla" data-v="${q.id}" aria-label="${k === 'controlla' ? 'Controlla' : 'Apri'} ${esc(n)}">${k === 'controlla' ? 'Controlla' : 'Apri'}</button>`}${k === 'attesa' ? '' : `<button class="link" data-a="scarta" data-v="${q.id}" aria-label="Togli ${esc(n)}">Togli</button></div>`}</li>`; };
    const parte = (k, t, segno, colore, d = '') => g[k].length ? `<section class="blocco"><h2 class="segno ${colore}">${segno ? ico(segno) : ''}${t}, ${g[k].length}</h2>${d ? `<p class="soft">${d}</p>` : ''}<ul class="elenco">${g[k].map(q => riga(q, k)).join('')}</ul></section>` : '';
    const np = g.pronta.length, nc = g.confermata.length;
    main.innerHTML = `<div class="wrap" style="padding-bottom:calc(var(--bar) + 50px + env(safe-area-inset-bottom,0px))"><section class="apre"><button class="torna" data-a="esci">‹ Scansiona locandina</button><h1>${inCorso ? `Leggo ${coda.length === 1 ? 'la foto' : coda.length + ' foto'}` : coda.length === 1 ? 'Una foto letta' : `${coda.length} foto lette`}</h1><p class="lead" role="status">${inCorso ? `${coda.length - inCorso} di ${coda.length} fatte. Tieni aperta questa pagina.` : np ? 'Guarda titolo, data e luogo: se sono giusti, conferma.' : g.bacheca.length ? 'Una foto contiene più manifesti: dividila.' : g.controlla.length ? 'Apri quelle da controllare.' : nc ? 'Le schede confermate sono pronte da mandare.' : 'Nessuna scheda da confermare.'}</p>${inCorso ? `<progress max="1" value="${avanti()}" aria-label="Avanzamento della lettura"></progress>` : ''}</section>
      ${parte('confermata', 'Confermate', 'ok', 'ok')}${parte('pronta', 'Pronte', 'ok', 'ok', 'Titolo, data e luogo letti bene, nessuna scelta aperta.')}${parte('bacheca', 'Più manifesti in una foto', '!', 'ambra')}${parte('controlla', 'Da controllare', '!', 'ambra')}${parte('bloccata', 'Bloccate', 'x', 'rosso')}${parte('persa', 'Non lette', 'x', 'rosso')}${parte('doppia', 'Doppioni', '', '')}${parte('attesa', 'In coda', '', '')}</div>
      <div class="azioni due-tasti"><div class="wrap"><button class="btn alt" data-a="scansiona" ${coda.length >= FOTO || inCorso ? 'disabled' : ''}>Aggiungi foto</button>${np || !nc ? `<button class="btn" data-a="conferma-pronte" ${np && !inCorso ? '' : 'disabled'}>${np === 1 ? 'Conferma quella pronta' : np ? `Conferma le ${np} pronte` : 'Conferma'}</button>` : `<button class="btn" data-a="invia-coda" ${inCorso ? 'disabled' : ''}>${nc === 1 ? 'Invia la scheda' : `Invia ${nc} schede`}</button>`}</div></div>`;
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

  /* Scheda */
  const testo = (e, k) => {
    const f = e[k]; if (k === 'recurrences') return f.map(q => q.dates.length ? `${q.dates.length} giorni, dal ${giorno(q.dates[0])} al ${giorno(q.dates.at(-1))}` : 'Giorni da chiarire').join('\n');
    if (['organizers', 'supporters'].includes(k)) return f.map(p => p.name.value).join('\n'); if (k === 'people') return f.map(p => p.name.value + (p.role.value ? ', ' + p.role.value.replace(/^(Il|La) /, m => m.toLowerCase()) : '')).join('\n');
    if (Regole.LISTE.includes(k)) return f.map(x => x.value).join('\n'); if (k === 'freeEntry') return f.value === null ? '' : f.value ? 'Sì' : 'No'; if (k === 'price') return f.value ? (f.value.min === f.value.max ? '' : 'da ') + f.value.min.toLocaleString('it-IT', { style: 'currency', currency: f.value.currency }) + (f.value.min === f.value.max ? '' : ' a ' + f.value.max.toLocaleString('it-IT', { style: 'currency', currency: f.value.currency })) : f.raw || '';
    if (/Date$/.test(k)) return f.value ? giorno(f.value) : f.raw ? 'Anno da scegliere' : ''; return f.value === null ? '' : String(f.value);
  };
  const grezzo = (e, k) => { const f = e[k]; if (Array.isArray(f)) return k === 'recurrences' ? f.map(q => q.raw).join(' ') : ''; return f.raw && plain(f.raw) !== plain(testo(e, k)) ? f.raw.replace(/\n/g, ' ') : ''; };
  const zone = (e, k) => { const f = e[k]; return !f ? [] : Array.isArray(f) ? f.flatMap(x => x.boxes || [...x.name.boxes, ...(x.role?.boxes || [])]) : f.boxes; };
  const presente = (e, k) => Array.isArray(e[k]) ? e[k].length > 0 : e[k].raw !== null || e[k].value !== null;
  const giorniCorti = q => q.dates.slice(0, 12).map(d => new Date(d + 'T12:00Z').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })).join(', ') + (q.dates.length > 12 ? '…' : '');

  /* Locandina viva: sopra la carta, quello che Mammuth sa oggi */
  const vivaDi = r => Regole.viva(r.events[0], catalogo, oggi()), periodo = x => x.da === x.a ? giorno(x.da) : `dal ${corta(x.da)} al ${corta(x.a)}`;
  const breve = d => new Date(d + 'T12:00Z').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const VIVA = { passata: v => v.ora ? 'La carta è vecchia, la festa no' : 'La carta è vecchia, la nuova data non c’è ancora', anno: () => 'La carta non dice l’anno, Mammuth sì', uguale: () => 'La carta e Mammuth coincidono', diversa: () => 'La carta e Mammuth non coincidono', annullata: () => 'Annullata dopo la stampa', nuova: () => 'La carta sa una data che a Mammuth manca' };
  const cambia = v => ['passata', 'diversa', 'annullata'].includes(v.caso), sopra = v => v.caso === 'annullata' ? 'Annullata' : v.caso === 'nuova' ? 'Nuova per Mammuth' : v.caso === 'uguale' ? 'Coincide' : !v.ora ? 'Edizione finita' : v.campo === 'startTime' ? `Mammuth: ore ${v.ora.ora}` : `${v.caso === 'passata' ? 'Prossima' : 'Mammuth'}: ${breve(v.ora.da)}`;
  function pannello(v, e) {
    const o = v.ora, letta = v.campo === 'startTime' ? `ore ${e.startTime.value}` : v.carta && e.endDate.value > v.carta ? periodo({ da: v.carta, a: e.endDate.value }) : v.carta ? (e.recurrences.length && !e.startDate.value ? 'dal ' : '') + giorno(v.carta) : e.startDate.raw, barra = v.caso === 'passata' || v.caso === 'annullata';
    const adesso = v.caso === 'annullata' ? 'Annullata' : !o ? v.caso === 'nuova' ? 'Nessuna data per questa edizione' : 'In attesa del nuovo programma' : v.campo === 'startTime' ? `ore ${o.ora}` : periodo(o);
    const nota = { passata: o ? '' : 'La data nuova compare quando la annuncia una fonte locale.', anno: 'Scegli tu l’anno: Mammuth non lo scrive al posto tuo.', uguale: '', diversa: 'Una delle due è cambiata. Se il manifesto è più recente, conferma e manda la scheda: la redazione controlla.', annullata: '', nuova: 'Conferma e manda la scheda: dopo il controllo della fonte la data arriva a tutti.' }[v.caso];
    return `<section class="viva ${v.caso}" aria-label="La carta e oggi"><p class="n">${esc(v.titolo)}</p><h2>${VIVA[v.caso](v)}</h2><dl><div><dt>Sulla carta</dt><dd>${barra ? `<s>${esc(letta)}</s>` : esc(letta)}</dd></div><div><dt>${v.caso === 'passata' ? 'Prossima edizione' : 'Su Mammuth'}</dt><dd><b>${esc(adesso)}</b>${o?.luogo && v.caso !== 'annullata' ? `<span>${esc(o.luogo)}</span>` : ''}</dd></div></dl>${o ? `<p class="small soft">${o.stato === 'confermata' ? 'Data confermata' : o.stato === 'annullata' ? 'Annullamento' : 'Data annunciata'}${o.fonte ? `. Fonte: ${esc(o.fonte)}` : ''}${o.visto ? `, controllata il ${breve(o.visto)}` : ''}.</p>` : ''}${nota ? `<p class="small">${nota}</p>` : ''}<a class="btn ${barra ? '' : 'alt'}" href="/scheda/${esc(v.pagina)}${o ? '#e-' + esc(o.id) : ''}">Apri la festa</a></section>`;
  }

  function domande(e, k) {
    const b = (t, a, v = '', alt = true) => `<button class="btn ${alt ? 'alt' : ''}" data-a="${a}" data-c="${k}" data-v="${esc(v)}">${t}</button>`, o = [];
    for (const w of avvisi(e, k)) { let t = [];
      if (w.code === 'MISSING_YEAR') t = [...Regole.anniPossibili(e.startDate.raw, oggi()).map(v => b(giorno(v), 'valore', v)), b('Altra data', 'modifica')];
      else if (w.code === 'WEEKDAY_MISMATCH') t = [b('La data è giusta', 'conferma-campo'), b('Correggi', 'modifica')];
      else if (w.code === 'AMBIGUOUS_RECURRENCE') t = [e.recurrences.every(q => q.dates.length) ? b('Giorni giusti', 'giorni-ok') : '', b('Scegli i giorni', 'modifica')];
      else if (w.code === 'GEOCODE_AMBIGUOUS') t = [...new Set(Lettura.cercaComune(e.city.value).map(c => c.prov))].map(p => b(p, 'provincia', p));
      else if (w.code === 'OUT_OF_SCOPE' && w.level === 'confirm') t = [b('Sì, ne fa parte', 'ambito', Regole.DENTRO), b('No', 'ambito', Regole.FUORI)];
      else if (w.code === 'OUT_OF_SCOPE') t = [b('Cambia risposta', 'ambito', '')];
      else if (w.code === 'POSSIBLE_DUPLICATE') t = [b('Sì, è la stessa', 'doppione', 'same'), b('No, è diversa', 'doppione', 'different')];
      else if (w.code.startsWith('MISSING')) t = [b('Scrivi', 'modifica')]; else if (w.code === 'END_BEFORE_START') t = [b('Correggi', 'modifica')];
      else if (w.code === 'LOW_CONFIDENCE') t = [b('È giusto', 'conferma-campo'), b('Correggi', 'modifica')];
      o.push(`<div class="chiede"><p>${esc(w.message)}</p>${t.length ? `<div class="row">${t.join('')}</div>` : ''}</div>`); }
    if (k === 'title' && e.duplicates[0]?.decision) { const d = e.duplicates[0], c = Regole.trovato(d.eventId); o.push(`<div class="chiede"><p>${d.decision === 'same' ? `Aggiornerà la pagina di «${esc(c?.titolo)}». Nessuna pagina nuova.` : 'Segnata come festa diversa da quella in catalogo.'}</p><div class="row">${b('Cambia risposta', 'doppione', '')}</div></div>`); }
    return o.join('');
  }
  function modulo(e, k) {
    const f = e[k], v = Array.isArray(f) ? '' : f.value ?? '', chiudi = `<div class="row"><button class="btn" type="submit">Salva</button><button class="btn alt" type="button" data-a="chiudi">Annulla</button>${presente(e, k) ? `<button class="link" type="button" data-a="togli" data-c="${k}">Togli dalla scheda</button>` : ''}</div>`, l = `<span>${NOMI[k]}</span>`;
    let c;
    if (k === 'recurrences') { const q = f[0]; c = `<p class="small soft">Giorni letti: ${q.byDay.length ? 'sì' : 'no'}. Indica il periodo.</p><div class="due"><label for="m-da">Dal<input id="m-da" name="da" type="date" required value="${esc(q.from || '')}"></label><label for="m-a">Al<input id="m-a" name="a" type="date" required value="${esc(q.until || '')}"></label></div>`; }
    else if (/Date$/.test(k)) c = `<label for="m-v">${l}<input id="m-v" name="v" type="date" required value="${esc(v)}"></label>`; else if (/Time$/.test(k)) c = `<label for="m-v">${l}<input id="m-v" name="v" type="time" required value="${esc(v)}"></label>`;
    else if (k === 'description') c = `<label for="m-v">${l}<textarea id="m-v" name="v" required>${esc(v)}</textarea></label>`; else if (k === 'freeEntry') c = `<div class="row"><button class="btn alt" type="button" data-a="valore" data-c="freeEntry" data-v="true">Sì</button><button class="btn alt" type="button" data-a="valore" data-c="freeEntry" data-v="false">No</button></div>`;
    else if (k === 'price') c = `<div class="due"><label for="m-v">Da, in euro<input id="m-v" name="v" inputmode="decimal" required pattern="\\d+([.,]\\d{1,2})?" value="${esc(f.value?.min ?? '')}"></label><label for="m-x">A, in euro<input id="m-x" name="x" inputmode="decimal" pattern="\\d+([.,]\\d{1,2})?" value="${esc(f.value?.max ?? '')}"></label></div>`;
    else if (Array.isArray(f)) c = `<label for="m-v"><span>${NOMI[k]}, uno per riga</span><textarea id="m-v" name="v" required>${esc(f.map(x => (x.name || x).value).join('\n'))}</textarea></label>`;
    else c = `<label for="m-v">${l}<input id="m-v" name="v" required ${k === 'capacity' ? 'inputmode="numeric" pattern="\\d+"' : k === 'postalCode' ? 'inputmode="numeric" pattern="\\d{5}"' : k === 'province' ? 'pattern="[A-Za-z]{2}" maxlength="2"' : ''} value="${esc(v)}" autocomplete="off"></label>`;
    return `<form class="modulo" data-c="${k}">${c}${k === 'freeEntry' ? '<div class="row"><button class="btn alt" type="button" data-a="chiudi">Annulla</button></div>' : chiudi}</form>`;
  }
  function riga(e, k) {
    const liv = livello(e, k), w = avvisi(e, k), f = e[k], stato = Array.isArray(f) ? 'read' : f.state, t = testo(e, k), g = grezzo(e, k);
    const s = liv === 'rosso' ? ['x', 'Da sistemare', ''] : w.some(x => x.level === 'confirm') ? ['!', 'Scegli', ''] : liv ? ['!', 'Incerto', ''] : stato === 'corrected' ? ['mat', 'Corretto', 'ok'] : presente(e, k) ? ['ok', stato === 'confirmed' ? 'Confermato' : 'Letto', 'ok'] : ['', 'Assente', ''];
    const geo = k === 'city' && e.geocoding?.proposedProvince ? `<span class="g">Provincia proposta dall’elenco dei comuni: ${esc(e.geocoding.proposedProvince)}</span>` : '';
    return `<div class="dato ${liv} ${S.sel === k ? 'scelto' : ''}" data-campo="${k}">${S.edit === k ? modulo(e, k) : `<button type="button" data-a="campo" data-c="${k}" aria-pressed="${S.sel === k}"><span class="n">${NOMI[k]}</span><span class="v">${esc(t || 'Non indicato')}</span>${g ? `<span class="g">Sulla locandina: «${esc(g)}»</span>` : ''}${k === 'recurrences' ? f.map(q => `<span class="g">${esc(giorniCorti(q))}${q.openings.length ? '. Orari: ' + q.openings.map(o => o.from + '–' + o.to).join(' e ') : ''}</span>`).join('') : ''}${geo}<span class="s ${s[2]}">${s[0] ? ico(s[0]) : ''}${s[1]}</span></button>${domande(e, k)}`}</div>`;
  }
  function scheda(nuova) {
    const r = S.r, e = ev(), tutti = Object.keys(NOMI), quando = e.recurrences.length && !presente(e, 'startDate') ? ['recurrences'] : ['startDate', 'startTime', ...(e.recurrences.length ? ['recurrences'] : [])], base = ['title', ...quando, ...(presente(e, 'venue') ? ['venue'] : []), 'city'];
    const guarda = tutti.filter(k => !base.includes(k) && (livello(e, k) || S.edit === k && !presente(e, k))), letti = tutti.filter(k => !base.includes(k) && !guarda.includes(k) && presente(e, k)), mancano = tutti.filter(k => !base.includes(k) && !guarda.includes(k) && !presente(e, k) && !['recurrences', 'people', 'supporters'].includes(k));
    const ap = Regole.aperti(r), bl = e.warnings.filter(w => w.level === 'block'), cf = e.warnings.filter(w => w.level === 'confirm'), altri = ap.filter(w => w.evento !== e.id).length, passata = bl.some(w => w.code === 'PAST_DATE'), v = e === r.events[0] ? vivaDi(r) : null;
    schermo('scheda', 'Controlla la scheda'); const aperti = [...main.querySelectorAll('details[open]')].map(d => d.id), y = scrollY;
    const st = bl.length ? ['rosso', 'x', passata ? 'Bozza bloccata: evento passato' : 'Bozza bloccata', passata ? 'Mammuth accetta solo feste che devono ancora svolgersi.' : bl.map(w => w.message).join(' ')] : cf.length ? ['ambra', '!', cf.length === 1 ? 'Una scelta prima di confermare' : cf.length + ' scelte prima di confermare', ''] : altri ? ['ambra', '!', 'Controlla anche l’altro appuntamento', ''] : r.confirmation ? ['verde', 'ok', 'Scheda confermata', S.voce ? 'Torna all’elenco per mandarla insieme alle altre, oppure inviala da qui.' : 'Ora puoi mandarla a Mammuth.'] : ['', 'ok', 'Controlla titolo, data e luogo', 'Tocca un campo per vederlo sulla locandina.'];
    main.innerHTML = `<div class="wrap tavolo"><h1 class="nascosto">Scheda letta dalla locandina</h1><section class="locandina" aria-label="Locandina"><div class="vista"><div class="palco"><img src="${esc(S.vista)}" alt="La locandina fotografata"></div><div class="attr"><button data-a="ruota" aria-label="Ruota la foto e rileggi" ${sorg ? '' : 'hidden'}>${ico('giro')}</button><button data-a="ritaglia" aria-label="Ritaglia o dividi la foto" ${sorg ? '' : 'hidden'}>${ico('taglia')}</button><button data-a="intera" aria-label="Mostra la locandina intera">${ico('fuori')}</button></div></div></section>
      <section class="dati" aria-label="Scheda evento"><button class="torna" data-a="esci">‹ ${S.voce ? 'Tutte le foto' : 'Scansiona locandina'}</button>${r.events.length > 1 ? `<div class="schede" role="tablist" aria-label="Appuntamenti della locandina">${r.events.map(x => `<button role="tab" id="t-${esc(x.id)}" aria-controls="corpo" aria-selected="${x.id === e.id}" tabindex="${x.id === e.id ? 0 : -1}" data-a="evento" data-v="${esc(x.id)}">${x.parentId ? esc(x.title.value || 'Appuntamento') : 'Evento principale'}</button>`).join('')}</div>` : ''}
      <div id="corpo" ${r.events.length > 1 ? `role="tabpanel" aria-labelledby="t-${esc(e.id)}"` : ''} style="display:grid;gap:16px">${v ? pannello(v, e) : ''}${v && passata ? '' : `<div class="stato ${st[0]}">${ico(st[1])}<div><b>${esc(st[2])}</b>${st[3] ? `<span>${esc(st[3])}</span>` : ''}</div></div>`}
      <div class="gruppo">${base.map(k => riga(e, k)).join('')}</div>${guarda.length ? `<h2>Da guardare</h2><div class="gruppo">${guarda.map(k => riga(e, k)).join('')}</div>` : ''}
      ${letti.length ? `<details id="d-letti"><summary>Altri dati letti, ${letti.length}</summary>${letti.map(k => riga(e, k)).join('')}</details>` : ''}
      <details id="d-manca"><summary>Non indicati sulla locandina, ${mancano.length}</summary><div class="dentro"><p class="small soft">Restano vuoti. Aggiungi solo ciò che sai con certezza.</p><div class="manca">${mancano.map(k => `<button data-a="modifica" data-c="${k}">${NOMI[k]}</button>`).join('')}</div></div></details>
      <details id="d-reg"><summary>Registro della lettura</summary><div class="dentro">${registro()}</div></details></div></section></div>
      <div class="azioni"><div class="wrap"><button class="btn alt" data-a="correggi">Correggi</button><button class="btn alt" data-a="bozza">Salva bozza</button><button class="btn ${r.confirmation ? 'alt' : ''}" data-a="conferma" ${r.confirmation || passata ? 'disabled' : ''}>${r.confirmation ? 'Confermata' : 'Conferma'}</button><button class="btn" data-a="invia" ${Regole.pubblicabile(r) ? '' : 'disabled'}>Invia</button></div></div>`;
    aperti.forEach(i => $('#' + i)?.setAttribute('open', '')); const img = main.querySelector('.palco img'); img.complete ? inquadra() : img.onload = inquadra; scrollTo({ top: nuova ? 0 : y, behavior: 'instant' });
    if (S.edit) { const m = main.querySelector('form.modulo :is(input,textarea,button)'); m?.focus({ preventScroll: true }); m?.closest('.dato').scrollIntoView({ block: innerWidth < 760 ? 'start' : 'center', behavior: 'instant' }); }
  }
  function registro() {
    const r = S.r, err = schema ? Regole.valida(r, schema) : [], n = r.corrections.length;
    return r.runs.map(x => `<dl class="reg"><dt>Lettura</dt><dd>Sul dispositivo, con ${esc(x.model)}</dd><dt>Tempo</dt><dd>${(x.durationMs / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} secondi</dd><dt>Costo</dt><dd>0 €</dd>${x.error ? `<dt>Errore</dt><dd>${esc(x.error)}</dd>` : ''}</dl>`).join('') +
      `<dl class="reg"><dt>Schema</dt><dd>${esc(r.schemaVersion)}, ${err.length ? 'forma da correggere: ' + esc(err[0]) : 'forma valida'}</dd><dt>Correzioni</dt><dd>${n}</dd>${r.qrCodes.length ? `<dt>QR</dt><dd>${r.qrCodes.map(q => esc(q.payload)).join('<br>')}</dd>` : ''}</dl>${r.warnings.map(w => `<p class="small soft">${esc(w.message)}</p>`).join('')}<details id="d-testo"><summary>Testo grezzo</summary><div class="dentro"><pre>${esc(r.rawOcr.text || 'Nessun testo letto')}</pre></div></details><button class="btn alt" data-a="copia">Copia scheda e correzioni (JSON)</button>`;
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
    const e = r.events[0], d = e.duplicates[0], prezzo = e.freeEntry.value ? 'Ingresso libero' : testo(e, 'price'), ap = q => q.openings.map(o => `${o.from}-${o.to}`).join(' e ');
    const l = [['Festa', e.title.value], ['Tipo', e.eventType.value], ['Quando', e.startDate.value && quando(e) + (e.endDate.value ? `, fino a ${corta(e.endDate.value)}` : '')], ['Aperture', e.recurrences.map(q => q.dates.length ? `${q.raw} (${q.dates.length} giorni, dal ${corta(q.dates[0])} al ${corta(q.dates.at(-1))}${ap(q) ? ', ' + ap(q) : ''})` : q.raw).join('; ')], ['Dove', [e.venue.value, e.addressRaw.value, e.city.value, e.province.value || e.geocoding?.proposedProvince].filter(Boolean).join(', ')], ['Prezzo', prezzo], ['Organizza', testo(e, 'organizers').replace(/\n/g, ', ')], ...r.events.slice(1).map(x => ['Appuntamento', [x.title.value, x.startDate.value && quando(x)].filter(Boolean).join(', ')]), ['Aggiorna la scheda', d?.decision === 'same' && `${location.origin}/scheda/${d.eventId}`]];
    return l.filter(x => x[1]).map(([k, v]) => `${k}: ${v}`).join('\n');
  }
  function invia(schede) {
    const una = schede.length === 1, t = `Ciao Mammuth! ${una ? 'Ti mando una festa letta da una locandina' : `Ti mando ${schede.length} feste lette da locandine`}. Ho controllato titolo, data e luogo.\n\n${schede.map(testoScheda).join('\n\n')}\n\n(allego ${una ? 'la foto' : 'le foto'})`, m = Motore.moderate(schede.map(testoScheda).join('\n').replace(/https?:\S+/g, ''), { poster: true }), passa = m.outcome === 'passa';
    foglio.innerHTML = `<div class="in"><h2 id="lens-foglio-t">${una ? 'Manda la scheda a Mammuth' : `Manda ${schede.length} schede a Mammuth`}</h2><pre>${esc(t)}</pre><p class="small">${passa ? 'Si apre WhatsApp con questo testo: lo invii tu, e se vuoi alleghi la foto. La redazione controlla la fonte prima di mostrare la festa. I numeri di telefono restano fuori.' : esc(m.message || 'Il testo contiene parole che Mammuth non accetta. Correggi la scheda prima di inviarla.')}</p><div class="row">${passa ? `<a class="btn" href="${esc(wa(t))}" target="_blank" rel="noopener">Apri WhatsApp</a>` : ''}<button class="btn alt" data-a="chiudi-foglio">Chiudi</button></div></div>`; foglio.showModal();
  }
  // Nella bozza entra una copia leggera della foto, così ne stanno molte.
  async function archivia(x) {
    const c = document.createElement('canvas'), i = new Image(); i.src = x.vista; await i.decode().catch(() => {}); const k = Math.min(1, 900 / Math.max(i.width, i.height)) || 1; c.width = i.width * k; c.height = i.height * k; let vista = x.vista; if (c.width) { c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); vista = c.toDataURL('image/jpeg', .72); }
    const b = mem.leggi(CH, []).filter(y => y.r.posterId !== x.r.posterId); b.unshift({ ...x, vista, sel: null, edit: null, voce: null }); return mem.scrivi(CH, b);
  }
  async function salva() { const ok = await archivia(S); if (ok) mem.scrivi(AP, null); avvisa(ok ? 'Bozza salvata su questo dispositivo.' : 'Spazio esaurito su questo dispositivo: elimina una bozza e riprova.'); }
  const riapri = x => { S = { ...x, aperto: Date.now(), apertoIso: new Date().toISOString() }; sorg = null; turno++; passo(); pronti().then(() => { ricalcola(); S.sel = primo(); scheda(true); }, () => errore(['Non riesco a caricare i dati di lettura', 'Controlla la connessione e riprova.'], () => riapri(x))); };

  const A = {
    fotocamera: () => fotocamera(), dividi: async b => { const q = coda.find(x => x.id === b.dataset.v), c = await Riquadri.apri(q.file); dividi(q.file, c, Riquadri.analizza(c), q.id); },
    ritaglia: async () => { const f = sorg, v = S.voce, c = await Riquadri.apri(f).catch(() => null); if (!c) return avvisa('Questa foto non si apre.'); dividi(f, c, Riquadri.analizza(c), v); },
    scansiona: () => { file.multiple = modo === 'automatico' || !!coda; file.value = ''; file.click(); }, esci: () => history.state?.lens && !(S?.voce && coda) ? history.back() : indietro(),
    controlla: b => { const q = coda.find(x => x.id === b.dataset.v); S = q.s; S.aperto = Date.now(); S.apertoIso = new Date().toISOString(); sorg = q.file; ultima = ''; Regole.valuta(S.r, { oggi: oggi(), catalogo }); S.sel = primo(); scheda(true); }, scarta: b => { const q = coda.find(x => x.id === b.dataset.v); if (q.s) mem.scrivi(CH, mem.leggi(CH, []).filter(x => x.r.posterId !== q.s.r.posterId)); coda = coda.filter(x => x !== q); coda.length ? disegnaCoda() : A.esci(); },
    'conferma-pronte': async () => { const l = gruppi().pronta; for (const q of l) { conferma(q.s); await archivia(q.s); } disegnaCoda(); $('[data-a=invia-coda]')?.focus({ preventScroll: true }); avvisa(l.length === 1 ? 'Scheda confermata.' : `${l.length} schede confermate.`); }, 'invia-coda': () => invia(gruppi().confermata.map(q => q.s.r)),
    riprendi: () => riapri(mem.leggi(AP, null)), apri: b => riapri(mem.leggi(CH, [])[+b.dataset.i]),
    elimina: b => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Elimina davvero'; return; } const l = mem.leggi(CH, []); l.splice(+b.dataset.i, 1); mem.scrivi(CH, l); inizio(); avvisa('Bozza eliminata.'); },
    campo: b => { S.sel = b.dataset.c; main.querySelectorAll('.dato').forEach(x => { const s = x.dataset.campo === S.sel; x.classList.toggle('scelto', s); x.querySelector('[data-a=campo]')?.setAttribute('aria-pressed', s); }); inquadra(); if (!zone(ev(), S.sel).length) avvisa(presente(ev(), S.sel) ? 'Valore scritto da te: non ha una zona sulla locandina.' : 'Questo dato non è sulla locandina.'); },
    intera: () => inquadra(true), ruota: () => leggi(sorg, (S.giri + 1) % 4), evento: b => { S.ev = b.dataset.v; S.edit = null; S.sel = primo(); scheda(); $('#t-' + CSS.escape(S.ev))?.focus({ preventScroll: true }); },
    modifica: b => { S.edit = S.sel = b.dataset.c; scheda(); }, chiudi: () => { const k = S.edit; S.edit = null; scheda(); fuoco(k); }, correggi: () => { S.edit = S.sel || 'title'; if (!NOMI[S.edit] || S.edit === 'recurrences' && !ev().recurrences.length) S.edit = 'title'; S.sel = S.edit; scheda(); },
    togli: b => { const k = b.dataset.c, e = ev(); if (Array.isArray(e[k])) { correggi(e, k, [], 'removed'); e[k] = []; annulla(); } else scriviCampo(e, k, null); fatto(k); },
    valore: b => { const k = b.dataset.c, v = b.dataset.v; scriviCampo(ev(), k, k === 'freeEntry' ? v === 'true' : v); fatto(k); }, 'conferma-campo': b => { scriviCampo(ev(), b.dataset.c, ev()[b.dataset.c].value); fatto(b.dataset.c); },
    'giorni-ok': b => { const e = ev(); e.recurrences.forEach(q => { q.needsConfirmation = false; q.question = null; }); S.r.corrections.push({ eventId: e.id, field: 'recurrences', before: null, after: e.recurrences.map(q => q.dates), kind: 'confirmed', at: new Date().toISOString(), reviewer: 'r-1' }); annulla(); fatto('recurrences'); },
    provincia: b => { const e = ev(); correggi(e, 'province', b.dataset.v, 'filled'); e.province = { ...Regole.vuoto(), value: b.dataset.v, origin: 'human', state: 'corrected' }; annulla(); fatto('city'); },
    ambito: b => { const e = ev(), v = b.dataset.v; S.r.corrections.push({ eventId: e.id, field: 'categories', before: e.categories, after: v ? [v] : [], kind: 'filled', at: new Date().toISOString(), reviewer: 'r-1' }); e.categories = v ? [v] : []; annulla(); fatto('eventType'); },
    doppione: b => { const e = ev(), v = b.dataset.v || null; S.r.corrections.push({ eventId: e.id, field: 'duplicates', before: e.duplicates[0].decision, after: v, kind: 'filled', at: new Date().toISOString(), reviewer: 'r-1' }); e.duplicates[0].decision = v; annulla(); fatto('title'); },
    conferma: () => { const a = Regole.aperti(S.r); if (a.length) { const w = a.find(x => x.evento === S.ev) || a[0]; S.ev = w.evento; S.sel = w.field; scheda(); fuoco(w.field, true); return avvisa(a.length === 1 ? 'Manca una scelta: ' + w.message : `Mancano ${a.length} scelte. ` + w.message); }
      conferma(S); S.edit = null; ricalcola(); scheda(true); main.querySelector('[data-a=invia]').focus({ preventScroll: true }); avvisa('Scheda confermata.'); },
    bozza: salva, invia: () => invia([S.r]), 'chiudi-foglio': () => foglio.close(),
    copia: async () => { const t = JSON.stringify(S.r, null, 1); try { await navigator.clipboard.writeText(t); avvisa('Scheda copiata.'); } catch { foglio.innerHTML = `<div class="in"><h2 id="lens-foglio-t">Copia la scheda</h2><textarea id="copia-t" readonly aria-label="Scheda in formato JSON">${esc(t)}</textarea><button class="btn" data-a="chiudi-foglio">Chiudi</button></div>`; foglio.showModal(); $('#copia-t').select(); } }
  };
  const fuoco = (k, centro) => { const b = main.querySelector(`[data-campo="${k}"] button`); b?.closest('details')?.setAttribute('open', ''); b?.focus({ preventScroll: !centro }); if (centro) b?.closest('.dato').scrollIntoView({ block: innerWidth < 760 ? 'start' : 'center', behavior: 'instant' }); };
  const fatto = k => { S.edit = null; ricalcola(); scheda(); fuoco(k); inquadra(); };
  function conferma(x) {
    x.r.confirmation = { reviewer: 'r-1', openedAt: x.apertoIso, confirmedAt: new Date().toISOString(), seconds: Math.round((Date.now() - x.aperto) / 100) / 10 };
    for (const e of x.r.events) { if (e.geocoding) e.geocoding.confirmed = true; for (const k of Regole.CAMPI) if (e[k].state === 'uncertain') { x.r.corrections.push({ eventId: e.id, field: k, before: e[k].value, after: e[k].value, kind: 'confirmed', at: x.r.confirmation.confirmedAt, reviewer: 'r-1' }); e[k].state = 'confirmed'; } }
    Regole.valuta(x.r, { oggi: oggi(), catalogo });
  }
  // Dalla scheda aperta da un gruppo si torna al gruppo, altrimenti all'inizio.
  function indietro() { if (foglio.open) foglio.close(); const era = radice.dataset.schermo; if (era === 'camera' && prese.length) return avviaCoda(prese.splice(0)); if (coda && (era === 'camera' || era === 'riquadri')) { passo(); return corre !== turno && coda.some(y => y.stato === 'attesa' || y.stato === 'lettura') ? avviaCoda([]) : disegnaCoda(true); } if (radice.dataset.schermo === 'lettura') turno++; if (coda && S?.voce) { const x = S; S = null; mem.scrivi(AP, null); if (!x.muta || x.r.corrections.length) archivia(x); const q = coda.find(y => y.id === x.voce); if (q) q.stato = x.muta && !x.r.corrections.length ? 'vuota' : 'letta'; passo(); return corre !== turno && coda.some(y => y.stato === 'attesa' || y.stato === 'lettura') ? avviaCoda([]) : disegnaCoda(true); } inizio(); }

  function monta(el) {
  radice = el; numero = el.dataset.numero; modo = mem.leggi(ST, 'manuale') === 'automatico' ? 'automatico' : 'manuale';
  el.innerHTML = '<div class="lens-vista"></div><input type="file" accept="image/*" hidden aria-label="Foto della locandina"><dialog class="lens-foglio" aria-labelledby="lens-foglio-t"></dialog><p class="lens-avviso" role="status"></p>'; [main, file, foglio, avviso] = el.children;
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b); });
  main.addEventListener('change', e => { if (e.target.name === 'modo') { modo = e.target.value; mem.scrivi(ST, modo); $('[data-a=scansiona] span').textContent = modo === 'automatico' ? 'Scegli le foto' : 'Scegli una foto'; } });
  main.addEventListener('keydown', e => { if (e.target.role === 'tab' || e.target.getAttribute('role') === 'tab') { const l = [...main.querySelectorAll('[role=tab]')], i = l.indexOf(e.target), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); l[(i + d + l.length) % l.length].click(); } } else if (e.key === 'Escape' && radice.dataset.schermo === 'camera') A.esci(); else if (e.key === 'Escape' && S?.edit) A.chiudi(); });
  main.addEventListener('submit', x => {
    x.preventDefault(); const k = x.target.dataset.c, e = ev(), d = new FormData(x.target), v = String(d.get('v') || '').trim();
    if (k === 'recurrences') { const da = d.get('da'), a = d.get('a'); if (a < da) return avvisa('La fine viene prima dell’inizio.'); const prima = e.recurrences.map(q => q.dates); e.recurrences.forEach(q => { q.from = da; q.until = a; q.dates = Regole.giorni(q); q.needsConfirmation = !q.dates.length; q.question = q.dates.length ? null : 'In questo periodo non cade nessuno dei giorni indicati.'; }); S.r.corrections.push({ eventId: e.id, field: k, before: prima, after: e.recurrences.map(q => q.dates), kind: 'fixed', at: new Date().toISOString(), reviewer: 'r-1' }); annulla(); return fatto(k); }
    if (!v) return avvisa('Scrivi un valore, oppure togli il campo.');
    if (Regole.LISTE.includes(k) || ['organizers', 'supporters', 'people'].includes(k)) { const righe = v.split('\n').map(s => s.trim()).filter(Boolean), prima = e[k].map(x => (x.name || x).value), umano = t => ({ ...Regole.vuoto(), value: t, origin: 'human', state: 'corrected' }); const nuovi = righe.map(t => { const era = e[k].find(x => (x.name || x).value === t); return era || (Regole.LISTE.includes(k) ? umano(t) : k === 'people' ? { name: umano(t), role: Regole.vuoto() } : { name: umano(t), role: k === 'organizers' ? 'organizer' : 'unknown', roleRaw: null }); }); S.r.corrections.push({ eventId: e.id, field: k, before: prima, after: righe, kind: prima.length ? 'fixed' : 'filled', at: new Date().toISOString(), reviewer: 'r-1' }); e[k] = nuovi; annulla(); return fatto(k); }
    const n = s => +String(s).replace(',', '.'); scriviCampo(e, k, k === 'price' ? { min: n(v), max: d.get('x') ? n(d.get('x')) : n(v), currency: 'EUR', note: e.price.raw } : k === 'capacity' ? +v : k === 'province' ? v.toUpperCase() : v); if (k === 'city' && !Lettura.cercaComune(v).length) avvisa('Comune non trovato nell’elenco italiano: la posizione resta da indicare.'); fatto(k);
  });
  const prendiFoto = l => { if (!l?.length || radice.dataset.schermo === 'scheda') return; coda || modo === 'automatico' || l.length > 1 ? avviaCoda(l) : guarda(l[0]); }; prendi = prendiFoto;
  file.addEventListener('change', () => prendi(file.files));
  el.addEventListener('dragover', e => e.preventDefault()); el.addEventListener('drop', e => { e.preventDefault(); prendi(e.dataTransfer?.files); });
  foglio.addEventListener('click', e => { if (e.target === foglio) foglio.close(); });
  if (history.state?.lens) history.replaceState(null, '');
  inizio();
  }
  addEventListener('popstate', () => { if (radice?.isConnected && radice.dataset.schermo !== 'inizio') indietro(); });
  // Con lo schermo spento o l'app in secondo piano la fotocamera si spegne.
  addEventListener('visibilitychange', () => { if (document.hidden && radice?.isConnected && radice.dataset.schermo === 'camera') indietro(); });
  addEventListener('resize', () => { if (radice?.isConnected) inquadra(); });
  return { monta };
})();
