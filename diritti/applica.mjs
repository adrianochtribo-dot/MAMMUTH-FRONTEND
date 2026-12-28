// Porta nel registro le decisioni prese nella coda. Uso: node diritti/applica.mjs decisioni.json
// decisioni.json: elenco di { festa, foto, persone, esito: "approvata" | "attesa" | "altra" | "bloccata", da, il }
import { readFileSync } from 'node:fs'
import { annota, apri, Diritti, salva } from './registro.mjs'
const r = apri(); let n = 0
for (const d of JSON.parse(readFileSync(process.argv[2], 'utf8'))) {
  const f = r.foto.find(f => f.id === d.foto), u = r.usi.find(u => u.festa === d.festa && u.foto === d.foto)
  if (!f || !u) throw Error(`Decisione su una foto che non c’è: ${d.festa}, ${d.foto}`)
  if (!Diritti.PERSONE.includes(d.persone) && d.esito === 'approvata') throw Error(`${d.festa}: manca la risposta sulle persone`)
  if (u.decisa_il === d.il) continue // già applicata
  if (d.persone) f.persone = d.persone
  u.decisa_il = d.il; u.attiva = false; delete u.approvata_da; delete u.approvata_il; delete u.rifiutata
  if (d.esito === 'approvata') { u.approvata_da = d.da; u.approvata_il = d.il } else if (d.esito !== 'attesa') u.rifiutata = true
  annota(r, d.foto, d.esito, `${d.festa}; persone: ${d.persone || 'non indicato'}`); n++
}
// Attiva è la foto approvata migliore: prima chi mostra la festa, poi la fonte che precede, poi la decisione più recente.
const conta = u => [Diritti.MOSTRA.indexOf(u.mostra), Diritti.FONTI.indexOf(r.foto.find(f => f.id === u.foto).fonte), -Date.parse(u.approvata_il)]
for (const festa of new Set(r.usi.map(u => u.festa))) {
  const l = r.usi.filter(u => u.festa === festa), buone = l.filter(u => Diritti.pubblicabile(Diritti.valuta(r.foto.find(f => f.id === u.foto), u).stato)).sort((a, b) => { const x = conta(a), y = conta(b), i = x.findIndex((v, k) => v !== y[k]); return i < 0 ? 0 : x[i] - y[i] })
  for (const u of l) u.attiva = u === buone[0]
}
salva(r); console.log(`${n} decisioni nuove; ${r.usi.filter(u => u.attiva).length} feste con una foto approvata`)
