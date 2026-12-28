// Riapre alla fonte le foto di Wikimedia Commons. Uso: node diritti/rileggi.mjs [quante]
// Se il file è sparito, o licenza e autore sono cambiati, l'approvazione decade: la foto torna «da verificare» e rientra la copertina.
import { leggi, titolo } from './commons.mjs'
import { adesso, annota, apri, Diritti, salva } from './registro.mjs'
const r = apri(), quando = adesso(), tra = g => new Date(Date.now() + g * 864e5).toISOString().slice(0, 10)
const scelte = r.foto.filter(f => f.fonte === 'commons').sort((a, b) => (a.ricontrollo || '').localeCompare(b.ricontrollo || '')).slice(0, Number(process.argv[2]) || Infinity)
const oggi = await leggi(scelte.map(f => titolo(f.url_originale)), quando); let cambiate = 0
for (const f of scelte) {
  const x = oggi[titolo(f.url_originale)], tipo = l => Diritti.licenza(l).tipo
  const motivo = !x ? 'Il file non è più su Commons' : tipo(x.licenza) !== tipo(f.licenza) ? `Licenza cambiata: ${f.licenza} → ${x.licenza}` : f.sha1 && x.sha1 !== f.sha1 ? 'Il file è stato sostituito' : f.autore_fonte && x.autore !== f.autore_fonte ? `Autore cambiato: ${f.autore_fonte} → ${x.autore}` : null
  if (motivo) {
    cambiate++; console.log(`${f.id}: ${motivo}`); annota(r, f.id, 'cambiata_alla_fonte', motivo); f.prova = null
    for (const u of r.usi.filter(u => u.foto === f.id)) { u.attiva = false; delete u.approvata_da; delete u.approvata_il }
  } else Object.assign(f, { sha1: x.sha1, autore_fonte: x.autore, avvisi: x.avvisi, prova: x.prova, acquisita: f.acquisita || quando, ricontrollo: tra(30) })
}
salva(r); console.log(`${scelte.length} foto rilette, ${cambiate} cambiate`)
