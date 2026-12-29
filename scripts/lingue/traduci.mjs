// Dal testo originale alla traduzione: 1. memoria scritta e correggibile a mano, 2. frase con le date, 3. regola, 4. nome proprio dichiarato.
// Un testo nuovo che non rientra in nessuno dei quattro casi non passa: compila.mjs si ferma e lo elenca.
import { readFileSync } from 'node:fs'
import { regola } from './regole.mjs'
import { PAESI } from './contenuti.mjs'
import { togli, metti } from './date.mjs'
export function traduttore(radice) {
  const json = f => JSON.parse(readFileSync(`${radice}lingue/contenuti/${f}.json`, 'utf8'))
  const memoria = json('memoria'), frasi = json('frasi'), propri = new Set(json('nomi-propri'))
  const cc = {}, italiano = new Set()
  for (const d of JSON.parse(readFileSync(`${radice}public/mammuth/data/tutte.json`, 'utf8'))) {
    if (d.cc === 'it') for (const t of d.traditions) italiano.add(t.name)
    for (const e of d.editions) cc[e.title] = d.cc
  }
  return (s, c, dove) => {
    if (dove === 'mappa') return { t: new Intl.DisplayNames([c], { type: 'region' }).of(PAESI[s]), come: 'nome CLDR' }
    const m = memoria[s]
    if (m?.[c]) return { t: m[c], come: m.riletta?.includes(c) ? 'riletta da una persona' : 'memoria' }
    const f = togli(s)
    if (f.date.length && frasi[f.t]?.[c]) return { t: metti(frasi[f.t][c], f.date, c), come: 'frase con data' }
    const r = regola(s, c, x => memoria[x]?.[c] ?? null, { cc: cc[s], titolo: dove === 'ed.title', nome: dove === 'trad.name', italiano })
    if (r !== null) return { t: r, come: r === s ? 'nome originale' : 'regola' }
    return propri.has(s) ? { t: s, come: 'nome originale' } : null
  }
}
