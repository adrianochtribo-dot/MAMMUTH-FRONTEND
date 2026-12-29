// Aggiunge al catalogo le feste di scripts/aggiunte/, approvate da Leonardo e non presenti nel prototipo.
// Ripetibile: le stesse feste sostituiscono sé stesse. Lo richiama anche importa-prototipo.mjs, così una nuova importazione non le perde.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { senzaCellulare } from './recapiti.mjs'
const out = new URL('../public/mammuth/', import.meta.url).pathname, qui = new URL('./aggiunte/', import.meta.url).pathname
const leggi = f => JSON.parse(readFileSync(out + f, 'utf8')), scrivi = (f, v) => writeFileSync(out + f, JSON.stringify(v))
const tutte = leggi('data/tutte.json'), lens = leggi('lens/catalogo.json'), territori = leggi('data/territori.json'), indice = leggi('data/indice.json'), punti = leggi('geo/coordinate.json')
const unisci = (vecchi, nuovi) => { for (const n of nuovi) { const i = vecchi.findIndex(v => v.id === n.id); if (i < 0) vecchi.push(n); else vecchi[i] = n } }
const oggi = new Date().toISOString().slice(0, 10), ieri = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
const perLens = e => [e.start, e.end, ...((e.end || e.start) >= ieri ? [{ id: e.id, stato: e.state === 'annullata' ? 'annullata' : e.status, luogo: e.spot || '', ora: e.time || '', tappa: e.stop || '', fonte: e.sources?.[0]?.name || '', visto: e.checked || '' }] : [])]
for (const f of readdirSync(qui).filter(f => f.endsWith('.json'))) {
  const a = JSON.parse(readFileSync(qui + f, 'utf8')), toccate = new Set()
  const metti = (id, x) => { const d = tutte.find(t => t.id === id); if (!d) throw Error(`${f}: destinazione ${id} assente`); unisci(d.traditions, x.traditions); unisci(d.editions, x.editions); Object.assign(d.places, x.places); if (x.checked) d.checked = x.checked; toccate.add(d) }
  for (const d of a.destinazioni) { if (tutte.some(t => t.id === d.id)) metti(d.id, d); else { tutte.push(d); toccate.add(d) } if (!indice.dests.includes(d.id)) indice.dests.push(d.id) }
  for (const [id, x] of Object.entries(a.inDestinazioni)) metti(id, x)
  for (const n of a.territori) { if (!territori[n.padre]) throw Error(`${f}: manca ${n.padre}`); territori[n.id] = { ...territori[n.id], ...n } }
  for (const [cc, m] of Object.entries(a.mappe)) scrivi(`data/mappe-${cc}.json`, { ...leggi(`data/mappe-${cc}.json`), ...m })
  for (const [k, v] of Object.entries(a.coordinate)) punti[k] ??= v
  for (const t of toccate) {
    for (const e of t.editions) if (e.status !== 'confermata' && e.end >= oggi) throw Error(`${e.id}: data futura senza prova ufficiale`)
    // A Lens bastano nomi e date; le edizioni non ancora finite portano anche ciò che serve a confrontarle con la carta, come in importa-prototipo.mjs. Si riscrivono solo le feste di questo file.
    let voce = lens.find(v => v[0] === t.id); if (!voce) lens.push(voce = [t.id, t.name, []])
    const mie = new Set([...a.destinazioni.filter(d => d.id === t.id), a.inDestinazioni[t.id] || { traditions: [], editions: [] }].flatMap(d => [...d.traditions.map(x => x.id), ...d.editions.map(e => e.trad)]))
    for (const x of t.traditions.filter(x => mie.has(x.id))) { const n = [x.id, x.name, x.kind, t.editions.filter(e => e.trad === x.id && e.start).map(perLens)], i = voce[2].findIndex(v => v[0] === x.id); if (i < 0) voce[2].push(n); else voce[2][i] = n }
  }
}
for (const t of tutte) t.traditions = t.traditions.map(senzaCellulare)
scrivi('data/tutte.json', tutte); scrivi('lens/catalogo.json', lens); scrivi('data/territori.json', territori); scrivi('data/indice.json', indice); scrivi('geo/coordinate.json', punti)
console.log(`Con le aggiunte: ${tutte.length} destinazioni, ${tutte.flatMap(t => t.traditions).length} feste, ${tutte.flatMap(t => t.editions).length} edizioni`)
