// Elenco dei testi di feste e luoghi che una persona può leggere nell'app, con il campo da cui vengono.
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
// I campi che non si traducono sono dichiarati una volta sola, in lingua.js: quelli tecnici, più i titoli dei video, che restano quelli di chi li ha pubblicati, e il testo trascritto dallo striscione.
const { SALTA } = createRequire(import.meta.url)('../../public/mammuth/lingua.js')
const inItaliano = new Intl.DisplayNames(['it'], { type: 'region', fallback: 'none' })
export const PAESI = { "Stati Uniti d'America": 'US', Birmania: 'MM', Tailandia: 'TH', Bielorussia: 'BY' }
for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const cc = String.fromCharCode(a, b), n = inItaliano.of(cc); if (n && !['EU', 'EZ', 'UN', 'XA', 'XB'].includes(cc)) PAESI[n] ??= cc }
export function originali(radice) {
  const m = new Map(), leggi = f => JSON.parse(readFileSync(`${radice}public/mammuth/data/${f}.json`, 'utf8'))
  const va = (v, dove) => { if (typeof v === 'string') { if (/\p{L}{2}/u.test(v) && !/^(https?:|\/)/.test(v) && !m.has(v)) m.set(v, dove) } else if (Array.isArray(v)) v.forEach(x => va(x, dove)); else if (v && typeof v === 'object') for (const k in v) if (!SALTA.has(k)) va(v[k], `${dove}.${/^[a-zA-Z]+$/.test(k) ? k : '*'}`) }
  const tutte = leggi('tutte'); for (const d of tutte) { const { traditions, editions, places, ...x } = d; va(x, 'dest'); Object.values(places || {}).forEach(p => va(p, 'luogo')); va(traditions, 'trad'); (editions || []).forEach(({ place, ...e }) => va(e, 'ed')) }
  const idx = leggi('indice'); va(idx.themes, 'temi'); va(leggi('foto'), 'foto'); va(leggi('civili'), 'civ'); va(leggi('territori'), 'terre')
  // Sulle mappe i Paesi confinanti si traducono; i Comuni tengono il loro nome.
  for (const f of readdirSync(radice + 'public/mammuth/data').filter(f => /^mappe-/.test(f))) for (const x of Object.values(leggi(f.slice(0, -5)))) for (const s of x.shapes || []) if (PAESI[s.n] && !m.has(s.n)) m.set(s.n, 'mappa')
  return m
}
