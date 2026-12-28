import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type Fonte = { name: string; url: string }
type Edizione = { id: string; trad: string; title: string; start: string; end: string; spot: string; time?: string; sources: Fonte[] }
type Tradizione = { id: string; name: string; why: string; usual: string; story?: { src: Fonte }[] }
type Foto = { src: string; alt: string; place?: boolean }
type Destinazione = { id: string; name: string; cc: string; traditions: Tradizione[]; editions: Edizione[]; photos?: Record<string, Foto> }

export type Scheda = { codice: string; titolo: string; quando: string; dove: string; perche: string; fonti: Fonte[]; foto?: Foto; date: { codice: string; titolo: string; quando: string; dove: string }[] }

const leggi = <T,>(nome: string): T => JSON.parse(readFileSync(join(process.cwd(), 'public/mammuth/data', `${nome}.json`), 'utf8'))

const data = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const periodo = (a: string, b: string) => (a === b ? data(a) : `${data(a)} – ${data(b)}`)

let tutte: Map<string, Scheda> | null = null

// Una sola scheda per festa, con dentro tutte le date. Il link di una data è la pagina della festa seguita da #e-<edizione>.
export function schede() {
  if (tutte) return tutte
  tutte = new Map()
  const nazioni = new Map(leggi<{ countries: { cc: string; name: string }[] }>('indice').countries.map(c => [c.cc, c.name]))
  const generali = leggi<Record<string, Foto>>('foto')
  for (const t of leggi<Destinazione[]>('tutte')) {
    const foto = { ...generali, ...t.photos }
    const luogo = `${t.name}, ${nazioni.get(t.cc) ?? ''}`
    for (const x of t.traditions) {
      const edizioni = t.editions.filter(e => e.trad === x.id)
      const fonti = [...new Map([...(x.story ?? []).map(p => p.src), ...edizioni.flatMap(e => e.sources)].map(f => [f.url, f])).values()]
      const date = edizioni
        .filter(e => e.start)
        .sort((a, b) => b.start.localeCompare(a.start))
        .map(e => ({
          codice: `e-${e.id}`,
          titolo: e.title,
          quando: periodo(e.start, e.end) + (e.time ? `, ${e.time}` : ''),
          dove: e.spot && e.spot !== t.name ? `${e.spot}, ${luogo}` : luogo,
        }))
      const codice = `festa-${t.id}-${x.id}`
      tutte.set(codice, { codice, titolo: x.name, quando: date[0]?.quando ?? `${x.usual}. Data da annunciare`, dove: date[0]?.dove ?? luogo, perche: x.why, foto: foto[`${t.id}/${x.id}`] ?? foto[Object.keys(foto).find(k => k.startsWith(`${t.id}/${x.id}/`)) ?? ''], fonti, date })
    }
  }
  return tutte
}
