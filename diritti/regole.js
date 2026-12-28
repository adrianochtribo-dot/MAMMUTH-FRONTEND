/* Photo Rights: regole pure sui diritti delle foto. Nessun accesso a rete, file o schermo.
   Un campo sconosciuto non vale mai come permesso: la foto resta «da verificare» e non esce. */
const Diritti = (() => {
  const FONTI = ['organizzatore', 'press_kit', 'commons', 'openverse', 'unsplash', 'pexels', 'pixabay'] // in ordine di precedenza
  const STOCK = ['unsplash', 'pexels', 'pixabay'], SPENTE = ['unsplash']
  const MOSTRA = ['questa_edizione', 'altra_edizione', 'luogo', 'categoria'], PERSONE = ['nessuna', 'folla', 'adulti', 'minori']

  // Dal nome scritto alla fonte alla regola. Ciò che non si riconosce resta sconosciuto.
  function licenza(nome) {
    const s = String(nome || '').trim().toLowerCase().replace(/[\s_]+/g, ' ').replace(/creative commons/, 'cc'), cc = s.match(/^cc[ -]by((?:-(?:nc|nd|sa))*)(?: (\d\.\d)(?: [a-z]{2,4})?)?$/)
    if (/^(cc0|cc[ -]zero)( 1\.0)?$/.test(s)) return { tipo: 'cc0', commerciale: 'si', modifiche: 'si', credito: false }
    if (/^(public domain( mark)?( 1\.0)?|pubblico dominio|pdm( 1\.0)?)$/.test(s)) return { tipo: 'pdm', commerciale: 'si', modifiche: 'si', credito: false }
    if (cc) { const p = cc[1].split('-').filter(Boolean); return { tipo: ['cc-by', ...p].join('-'), commerciale: p.includes('nc') ? 'no' : 'si', modifiche: p.includes('nd') ? 'no' : p.includes('sa') ? 'stessa_licenza' : 'si', credito: true } }
    if (/^(unsplash|pexels|pixabay)( content)?( license)?$/.test(s)) return { tipo: s.split(' ')[0], commerciale: 'si', modifiche: 'si', credito: true }
    if (/^autorizzazione$/.test(s)) return { tipo: 'autorizzazione', commerciale: null, modifiche: null, credito: true } // lo dice il documento firmato, non il nome
    if (/editorial/.test(s)) return { tipo: 'editoriale', commerciale: 'no', modifiche: null, credito: true }
    return { tipo: null, commerciale: null, modifiche: null, credito: true }
  }

  // f = riga del registro, u = uso per una festa. Restituisce lo stato e i motivi, in parole semplici.
  function valuta(f, u) {
    const no = [], manca = [], l = licenza(f.licenza), vale = k => f[k] ?? l[k === 'uso_commerciale' ? 'commerciale' : k]
    if (!FONTI.includes(f.fonte)) no.push('Fonte non ammessa'); else if (SPENTE.includes(f.fonte)) no.push('Fonte sospesa')
    // La licenza prevale su quanto scritto a mano: un permesso dichiarato non corregge un divieto.
    if (l.commerciale === 'no' || vale('uso_commerciale') === 'no') no.push(l.tipo === 'editoriale' ? 'Solo uso editoriale' : 'Uso commerciale vietato')
    if (l.modifiche === 'no' || vale('modifiche') === 'no') no.push('Modifiche vietate: non si può ritagliare')
    if (f.persone === 'minori' && f.liberatoria !== 'presente') no.push('Minori riconoscibili senza consenso dei genitori')
    if (u.rifiutata) no.push('Rifiutata da chi approva')
    if (!l.tipo) manca.push('Licenza da chiarire')
    if (l.tipo && vale('uso_commerciale') !== 'si' && vale('uso_commerciale') !== 'no') manca.push('Uso commerciale da chiarire')
    if (l.tipo && !['si', 'stessa_licenza', 'no'].includes(vale('modifiche'))) manca.push('Modifiche da chiarire')
    if (!f.autore) manca.push('Autore non indicato')
    if (!/^https:\/\//.test(f.url_originale || '')) manca.push('Manca la pagina originale')
    if (l.credito && !(f.credito && f.licenza_url)) manca.push('Credito incompleto')
    if (!f.acquisita || !f.prova) manca.push('Manca la prova della licenza')
    if (!PERSONE.includes(f.persone)) manca.push('Persone da controllare'); else if (f.persone === 'adulti' && f.liberatoria !== 'presente') manca.push('Adulti riconoscibili: serve la liberatoria')
    if (!MOSTRA.includes(u.mostra)) manca.push('Da indicare che cosa mostra')
    if (STOCK.includes(f.fonte) && u.mostra !== 'categoria') no.push('Una foto di stock non può rappresentare la festa o il luogo')
    if (!(u.approvata_da && u.approvata_il)) manca.push('Aspetta l’approvazione')
    if (no.length) return { stato: 'bloccata', motivi: no }
    if (manca.length) return { stato: 'da_verificare', motivi: manca }
    return { stato: illustra(u) ? 'illustrativa' : 'verificata', motivi: [] }
  }
  const illustra = u => u.mostra === 'luogo' || u.mostra === 'categoria'
  const pubblicabile = s => s === 'verificata' || s === 'illustrativa'
  // L'etichetta lunga sta sulla foto grande, quella breve nelle schede piccole: «Foto illustrativa» c'è sempre.
  function etichetta(u) {
    if (illustra(u)) return { lunga: u.mostra === 'luogo' ? 'Foto illustrativa · Il luogo' : 'Foto illustrativa', breve: 'Foto illustrativa' }
    const x = u.anno_foto ? `Edizione ${u.anno_foto}` : 'Edizione passata'; return { lunga: x, breve: x }
  }

  // Controlla tutto il registro: una sola foto attiva per festa, riferimenti validi, nessun doppione.
  function errori(r) {
    const e = [], id = new Set(), attive = new Set(), url = new Set()
    for (const f of r.foto) { if (id.has(f.id)) e.push(`${f.id}: foto ripetuta`); id.add(f.id); if (f.url_originale && url.has(f.url_originale)) e.push(`${f.id}: pagina originale già presente`); url.add(f.url_originale) }
    for (const u of r.usi) { if (!id.has(u.foto)) e.push(`${u.festa}: foto ${u.foto} assente`); if (u.attiva) { if (attive.has(u.festa)) e.push(`${u.festa}: due foto attive`); attive.add(u.festa) } }
    return e
  }
  return { FONTI, PERSONE, MOSTRA, licenza, valuta, pubblicabile, etichetta, errori }
})()
if (typeof module !== 'undefined') module.exports = Diritti
