// Aggiunge al registro foto di Wikimedia Commons già guardate, in attesa di approvazione. Uso: node diritti/aggiungi.mjs nuove.json
// nuove.json: elenco di { festa, scheda, file, larghezza, altezza, mostra, anno_foto, alt, didascalia, persone }
// «scheda» è ciò che cerca.mjs ha letto alla fonte; «persone» è solo una proposta: decide chi approva.
import { readFileSync } from 'node:fs'
import { pagina } from './commons.mjs'
import { adesso, annota, apri, Diritti, salva } from './registro.mjs'
const r = apri(), quando = adesso(); let n = 0
for (const x of JSON.parse(readFileSync(process.argv[2], 'utf8'))) {
  const s = x.scheda, l = Diritti.licenza(s.licenza), id = s.sha1.slice(0, 12), autore = x.autore || s.autore
  if (r.usi.some(u => u.festa === x.festa && u.foto === id)) continue // già nel registro
  if (l.commerciale !== 'si' || !['si', 'stessa_licenza'].includes(l.modifiche) || !autore || !s.prova) throw Error(`${x.festa}: diritti non ammessi o incompleti (${s.licenza})`)
  if (!r.foto.some(f => f.id === id)) r.foto.push({ id, fonte: 'commons', autore, autore_fonte: s.autore, url_originale: pagina(s.titolo), url_file: s.file, licenza: s.licenza, licenza_url: s.licenza_url, credito: `${autore}, ${s.licenza}, via Wikimedia Commons`, uso_commerciale: l.commerciale, modifiche: l.modifiche, persone: null, liberatoria: null, vincoli: null, avvisi: s.avvisi, sha1: s.sha1, file: x.file, larghezza: x.larghezza, altezza: x.altezza, acquisita: s.prova.letta, prova: s.prova, ricontrollo: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), suggerimento: x.persone })
  r.usi.push({ foto: id, festa: x.festa, mostra: x.mostra, anno_foto: x.anno_foto ?? null, alt: x.alt, didascalia: x.didascalia, sostituta: true, attiva: false })
  annota(r, id, 'aggiunta', `Candidata per ${x.festa}, versione ${s.prova.versione}`); n++
}
salva(r); console.log(`${n} foto aggiunte, ${r.foto.length} nel registro`)
