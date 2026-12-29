// Coda di approvazione: tre gruppi già ordinati, una conferma per gruppo, oppure una foto alla volta. Decide sempre una persona.
{
  const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), sicuro = u => /^https:\/\//.test(u || '') ? esc(u) : '#'
  const ICONA = { verificata: 'M4 12l5 5L20 6', illustrativa: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', da_verificare: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', bloccata: 'M6 6l12 12M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', x: 'M6 6l12 12M18 6L6 18', giu: 'M5 9l7 7 7-7' }
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONA[k]}"/></svg>`
  const NOME = { verificata: 'Verificata', illustrativa: 'Foto illustrativa', da_verificare: 'In attesa', bloccata: 'Bloccata' }
  const CHI = { nessuna: ['Nessuno', 'Luogo, oggetto o figura lontana'], folla: ['Folla o maschere', 'Nessun volto in primo piano'], adulti: ['Adulti', 'Uno o più volti riconoscibili'], minori: ['Minori', 'Anche uno solo'] }
  const pronta = p => ['nessuna', 'folla'].includes(p)
  const GRUPPI = [
    { id: 'nuove', se: (p, f) => pronta(p) && f.uso.sostituta, esito: 'approvata', titolo: 'Sostitute da approvare', testo: 'Per le feste la cui foto mostra volti riconoscibili. Vengono da Wikimedia Commons, con licenza ammessa. Dove non mostrano la festa, l’etichetta lo dice.', fai: n => `Approva ${n === 1 ? 'la sostituta' : `le ${n} sostitute`}` },
    { id: 'pronte', se: (p, f) => pronta(p) && !f.uso.sostituta, esito: 'approvata', titolo: 'Pronte da approvare', testo: 'Licenza riletta su Wikimedia Commons. Qui non vedo volti riconoscibili: guardale e conferma. Tocca una foto per ingrandirla o correggere.', fai: n => `Approva ${n === 1 ? 'la foto' : `le ${n} foto`}` },
    { id: 'adulti', se: p => p === 'adulti', esito: 'attesa', titolo: 'Adulti riconoscibili', testo: 'La licenza va bene, ma riguarda il fotografo. Per chi è ritratto serve una liberatoria. Fino ad allora la scheda mostra la copertina.', fai: n => `Tieni ${n === 1 ? 'la foto' : `le ${n} foto`} in attesa` },
    { id: 'minori', se: p => p === 'minori', esito: 'bloccata', titolo: 'Possibili minori', testo: 'Senza il consenso dei genitori non si usano. Se qui non ci sono minori, tocca la foto e correggi.', fai: n => `Blocca ${n === 1 ? 'la foto' : `le ${n} foto`}` }
  ]
  const FATTO = { approvata: ['foto approvata', 'foto approvate'], attesa: ['foto in attesa', 'foto in attesa'], altra: ['foto da sostituire', 'foto da sostituire'], bloccata: ['foto bloccata', 'foto bloccate'] }
  let foto = [], decise = {}, db = null, aperta = null, chi = null, occupata = false, apertoDecise = false, timer
  const codice = f => f.festa.replaceAll('/', '--') + '--' + f.foto.id, proposta = f => f.foto.suggerimento
  const mini = {}, grandi = {}, presi = {}, prendi = n => presi[n] ||= fetch(n).then(r => r.ok ? r.json() : Promise.reject(Error(n))).catch(e => { delete presi[n]; throw e })
  const immagine = (o, l) => Object.entries(l).forEach(([k, v]) => { if (/^data:image\/webp;base64,[\w+/=]+$/.test(v)) o[k] = v })
  const stato = (f, persone, esito) => Diritti.valuta({ ...f.foto, persone }, { ...f.uso, ...(esito === 'approvata' && { approvata_da: 'x', approvata_il: 'x' }), rifiutata: esito === 'altra' || esito === 'bloccata' })
  const statoDi = f => { const d = decise[codice(f)]; return d ? stato(f, d.persone, d.esito).stato : null }
  const riga = s => `<span class="stato ${s}">${svg(s)}${NOME[s]}</span>`
  const tessera = f => { const s = statoDi(f), d = decise[codice(f)]; return `<button class="foto" data-foto="${esc(codice(f))}"><span class="img"><img data-mini="${esc(f.foto.id)}"${mini[f.foto.id] ? ` src="${mini[f.foto.id]}"` : ''} alt="${esc(f.uso.alt)}"><span class="tag">${esc(Diritti.etichetta(f.uso).breve)}</span></span><span class="t"><b>${esc(f.nome)}</b><small>${esc(f.luogo)}${f.uso.sostituta ? ', sostituta' : ''}</small>${s ? (d.esito === 'altra' ? `<span class="stato da_verificare">${svg('da_verificare')}Da sostituire</span>` : riga(s)) : ''}</span></button>` }

  function disegna() {
    const da = foto.filter(f => !decise[codice(f)]), fatte = foto.filter(f => decise[codice(f)])
    $('conto').textContent = da.length ? `${fatte.length} di ${foto.length} foto decise` : `Tutte le ${foto.length} foto decise. Scrivimi «fatto» nella conversazione e le applico.`
    $('avanzo').style.width = `${foto.length ? fatte.length / foto.length * 100 : 0}%`
    $('gruppi').innerHTML = GRUPPI.map(g => { const l = da.filter(f => g.se(proposta(f), f)); return l.length ? `<section class="gruppo"><header><div><h2>${g.titolo}, ${l.length}</h2><p>${g.testo}</p></div><button class="btn${g.esito === 'approvata' ? ' si' : ''}" id="g-${g.id}" data-gruppo="${g.id}"${db && !occupata ? '' : ' disabled'}>${g.fai(l.length)}</button></header><div class="griglia">${l.map(tessera).join('')}</div></section>` : '' }).join('')
      + (fatte.length ? `<details class="gruppo" id="decise"${apertoDecise || !da.length ? ' open' : ''}><summary>Decise, ${fatte.length}${svg('giu')}</summary><div class="griglia">${fatte.map(tessera).join('')}</div></details>` : '')
  }
  function dettaglio() {
    const f = foto.find(x => codice(x) === aperta), d = decise[aperta]; if (!f) return
    const e = Diritti.etichetta(f.uso), p = f.foto, s = stato(f, chi, 'approvata'), ok = Diritti.pubblicabile(s.stato), fuoco = document.activeElement?.id, scorri = $('foglio').scrollTop
    const dati = [['Autore', esc(p.autore)], ['Fonte', `<a target="_blank" rel="noopener" href="${sicuro(p.url_originale)}">Wikimedia Commons</a>`], ['Licenza', `<a target="_blank" rel="noopener" href="${sicuro(p.licenza_url)}">${esc(p.licenza)}</a>`], ['Uso commerciale', p.uso_commerciale === 'si' ? 'Consentito' : 'No'], ['Modifiche', p.modifiche === 'stessa_licenza' ? 'Consentite, con la stessa licenza' : p.modifiche === 'si' ? 'Consentite' : 'No'], ['Didascalia', esc(f.uso.didascalia)], ['Prova', `<a target="_blank" rel="noopener" href="${sicuro(p.prova?.pagina)}">Pagina letta il ${new Date(p.prova?.letta).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}</a>`], ...(p.avvisi.includes('bene_culturale') ? [['Nota', 'Commons segnala un bene culturale italiano. La licenza copre la foto, non un eventuale permesso di chi gestisce il bene.']] : [])]
    $('foglio').innerHTML = `<div class="vista"><img id="f-img"${grandi[p.id] || mini[p.id] ? ` src="${grandi[p.id] || mini[p.id]}"` : ''} alt="${esc(f.uso.alt)}"><span class="tag">${esc(e.lunga)}</span><button class="chiudi" id="f-chiudi" data-az="chiudi" aria-label="Chiudi">${svg('x')}</button></div>
      <div class="dentro"><small>${esc(f.luogo)}</small><h2 id="f-nome">${esc(f.nome)}</h2><div class="due"><div><h3 id="f-chi">Chi si riconosce nella foto?</h3><div class="scelte" role="group" aria-labelledby="f-chi">${Object.entries(CHI).map(([k, [a, b]]) => `<button id="c-${k}" data-chi="${k}" aria-pressed="${chi === k}">${a}<span>${b}</span></button>`).join('')}</div>${riga(s.stato)}<p style="margin-top:4px">${ok ? (s.stato === 'verificata' ? 'Mostra la festa in un’altra edizione. Può comparire nella scheda.' : 'Può comparire nella scheda, sempre con la sua etichetta.') : esc(s.motivi.join('. ')) + '. Nella scheda resta la copertina.'}</p></div><dl>${dati.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></div>
      <div class="azioni">${d ? '<button class="btn" id="a-coda" data-az="coda">Rimetti in coda</button>' : ''}<button class="btn" id="a-altra" data-az="altra">Un’altra foto</button><button class="btn" id="a-blocca" data-az="bloccata">Blocca</button><button class="btn si" id="a-si" data-az="${ok ? 'approvata' : s.stato === 'bloccata' ? 'bloccata' : 'attesa'}">${ok ? 'Approva' : s.stato === 'bloccata' ? 'Conferma il blocco' : 'Tieni in attesa'}</button></div>`
    if (!db || occupata) $('foglio').querySelectorAll('.azioni .btn').forEach(b => { b.disabled = true })
    if (s.stato === 'bloccata') $('a-blocca').remove()
    $('foglio').scrollTop = scorri; if (fuoco) $(fuoco)?.focus()
  }
  const apri = k => { aperta = k; const f = foto.find(x => codice(x) === k); chi = decise[k]?.persone || proposta(f); dettaglio(); if (!$('foglio').open) $('foglio').showModal(); $('foglio').scrollTop = 0; $('f-chiudi').focus(); prendi(`foto-${f.pacco}.json`).then(l => { immagine(grandi, l); if (aperta === k) $('f-img').src = grandi[f.foto.id] }, () => {}) }
  const di = (testo, annulla) => { clearTimeout(timer); $('esito').innerHTML = `<span>${esc(testo)}</span>${annulla ? '<button id="annulla">Annulla</button>' : '<span></span>'}`; if (annulla) $('annulla').onclick = annulla; timer = setTimeout(() => { $('esito').textContent = '' }, annulla ? 12000 : 5000) }
  const ridisegna = () => { disegna(); if ($('foglio').open) dettaglio() }

  // Ogni foto è un documento a sé: due conferme insieme non si cancellano a vicenda. Si annuncia fatto solo ciò che è stato salvato.
  async function salva(l) {
    if (!db || occupata) return; occupata = true; ridisegna(); const prima = l.map(([k]) => [k, decise[k] || null]), fatti = []; let guasto = false
    for (let i = 0; i < l.length && !guasto; i += 6) (await Promise.allSettled(l.slice(i, i + 6).map(async ([k, v]) => { const r = db.doc('decisioni/' + k); await (v ? r.set(v) : r.delete()); v ? decise[k] = v : delete decise[k]; fatti.push(k) }))).forEach(x => { if (x.status === 'rejected') guasto = true })
    occupata = false; ridisegna(); return { fatti, guasto, prima: prima.filter(([k]) => fatti.includes(k)) }
  }
  async function decidi(l, esito, persone) {
    const il = new Date().toISOString().slice(0, 19) + 'Z', r = await salva(l.map(f => [codice(f), { festa: f.festa, foto: f.foto.id, persone: persone || proposta(f), esito, da: 'titolare', il }])); if (!r) return
    const n = r.fatti.length, torna = async () => { const u = await salva(r.prima); di(u && !u.guasto ? 'Annullato' : 'Non tutto è stato annullato. Riprova.') }
    if (r.guasto) di(n ? `${n} salvate su ${l.length}. Controlla la connessione e riprova.` : 'Non salvata. Controlla la connessione e riprova.', n ? torna : null); else di(`${n} ${FATTO[esito][n === 1 ? 0 : 1]}`, torna)
    return !r.guasto
  }
  document.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-foto],[data-gruppo],[data-chi],[data-az]'); if (ev.target === $('foglio')) return $('foglio').close(); if (!b || b.disabled) return
    const { foto: k, gruppo, chi: c, az } = b.dataset
    if (k) apri(k)
    else if (gruppo) { const g = GRUPPI.find(x => x.id === gruppo); decidi(foto.filter(f => !decise[codice(f)] && g.se(proposta(f), f)), g.esito) }
    else if (c) { chi = c; dettaglio() }
    else if (az === 'chiudi') $('foglio').close()
    else if (az === 'coda') { const r = await salva([[aperta, null]]); if (r && !r.guasto) $('foglio').close(); di(r && !r.guasto ? 'Rimessa in coda' : 'Non salvata. Riprova.') }
    else {
      const f = foto.find(x => codice(x) === aperta), nuova = !decise[aperta], g = GRUPPI.find(x => x.se(proposta(f), f)); if (!await decidi([f], az, chi)) return
      const poi = nuova && foto.find(x => !decise[codice(x)] && g.se(proposta(x), x)); poi ? apri(codice(poi)) : $('foglio').close()
    }
  })
  $('foglio').addEventListener('close', () => { const k = aperta; aperta = null; document.querySelector(`[data-foto="${CSS.escape(k || '')}"]`)?.focus() })
  $('gruppi').addEventListener('toggle', e => { if (e.target.id === 'decise') apertoDecise = e.target.open }, true)
  const avviso = t => { $('avviso').textContent = t; $('avviso').hidden = !t }

  ;(async () => {
    try { foto = await (await fetch('dati.json')).json() } catch { $('conto').textContent = 'Le foto non si caricano. Ricarica la pagina.'; return }
    disegna(); for (const n of new Set(foto.map(f => f.mini))) prendi(`mini-${n}.json`).then(l => { immagine(mini, l); document.querySelectorAll('[data-mini]').forEach(i => { if (!i.src && mini[i.dataset.mini]) i.src = mini[i.dataset.mini] }) }, () => avviso('Alcune miniature non si caricano. Ricarica la pagina.'))
    const lenta = setTimeout(() => avviso('L’archivio delle decisioni non risponde ancora. Puoi guardare le foto, ma non decidere.'), 10000)
    const d = await self.claude?.use?.('db'); if (!d) { clearTimeout(lenta); return avviso('Per decidere apri questa pagina con il tuo accesso a Claude.') }
    d.collection('decisioni').onSnapshot(s => {
      if (s.metadata?.fromCache) return; clearTimeout(lenta); avviso(''); db = d; if (occupata) return
      decise = Object.fromEntries(s.docs.map(x => [x.id, x.data()])); ridisegna()
    }, () => { clearTimeout(lenta); avviso('Le decisioni non si leggono. Ricarica la pagina.') })
  })()
}
