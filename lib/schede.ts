import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type Fonte = { name: string; url: string }
type Sessione = { id?: string; title: string; date: string; time?: string }
type Edizione = { id: string; trad: string; title: string; start: string; end: string; spot: string; time?: string; place: string; sources: Fonte[]; sessions?: Sessione[] | null }
type Tradizione = { id: string; name: string; why: string; usual: string; story?: { src: Fonte }[] }
type Foto = { src: string; alt: string }
type Destinazione = { id: string; name: string; cc: string; traditions: Tradizione[]; editions: Edizione[]; photos?: Record<string, Foto> }

export type Scheda = { codice: string; titolo: string; quando: string; dove: string; perche: string; fonti: Fonte[]; foto?: Foto }

const leggi = <T,>(nome: string): T => JSON.parse(readFileSync(join(process.cwd(), 'public/mammuth/data', `${nome}.json`), 'utf8'))

const data = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const periodo = (a: string, b: string) => (a === b ? data(a) : `${data(a)} – ${data(b)}`)

let tutte: Map<string, Scheda> | null = null

// Una scheda per ogni indirizzo che l'app mette nei messaggi condivisi: festa, edizione, singolo appuntamento.
export function schede() {
  if (tutte) return tutte
  tutte = new Map()
  const nazioni = new Map(leggi<{ countries: { cc: string; name: string }[] }>('indice').countries.map(c => [c.cc, c.name]))
  const generali = leggi<Record<string, Foto>>('foto')
  for (const t of leggi<Destinazione[]>('tutte')) {
    const foto = { ...generali, ...t.photos }
    const luogo = `${t.name}, ${nazioni.get(t.cc) ?? ''}`
    const metti = (s: Scheda) => tutte!.set(s.codice, s)
    for (const x of t.traditions) {
      const comune = { perche: x.why, foto: foto[`${t.id}/${x.id}`] }
      const edizioni = t.editions.filter(e => e.trad === x.id)
      const fonti = [...new Map([...(x.story ?? []).map(p => p.src), ...edizioni.flatMap(e => e.sources)].map(f => [f.url, f])).values()]
      metti({ ...comune, codice: `festa-${t.id}-${x.id}`, titolo: x.name, quando: x.usual, dove: luogo, fonti })
      for (const e of edizioni) {
        const dove = e.spot && e.spot !== t.name ? `${e.spot}, ${luogo}` : luogo
        const dellEdizione = { ...comune, foto: foto[`${t.id}/${x.id}/${e.place}`] ?? comune.foto, dove, fonti: e.sources }
        metti({ ...dellEdizione, codice: `e-${e.id}`, titolo: e.title, quando: e.start ? periodo(e.start, e.end) + (e.time ? `, ${e.time}` : '') : `${x.usual}. Data da annunciare` })
        e.sessions?.forEach((z, i) => metti({ ...dellEdizione, codice: `e-${e.id}-${z.id ?? `a${i + 1}`}`, titolo: z.title, quando: data(z.date) + (z.time ? `, ${z.time}` : ''), perche: `${e.title}. ${x.why}` }))
      }
    }
  }
  return tutte
}
