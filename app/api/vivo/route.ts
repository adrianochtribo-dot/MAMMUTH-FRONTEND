import { neon } from '@neondatabase/serverless'
import en from '@/lingue/en.json'
import it from '@/lingue/it.json'
import ko from '@/lingue/ko.json'
import { TIPI, vivo } from '@/lib/vivo/motore'
import { manda } from '@/lib/vivo/push'

export const runtime = 'nodejs', dynamic = 'force-dynamic', maxDuration = 60
// Esiste solo nella prova: sull'app pubblica resta spento anche se il database ci fosse.
const archivio = () => process.env.DATABASE_URL || process.env.STORAGE_DATABASE_URL
const acceso = () => process.env.VERCEL_ENV !== 'production' && !!archivio()
const json = (x: unknown, status = 200) => Response.json(x, { status, headers: { 'cache-control': 'no-store' } })
const parole = (l: Record<string, string>) => Object.fromEntries(TIPI.map(t => [t, l[`vivo.t-${t}`]]))
let uno: ReturnType<typeof vivo> | null = null
const motore = () => uno ??= (() => { const s = neon(archivio()!); return vivo({ sql: (t, v) => s.query(t, v as any[]) as any, manda: (i, d, k) => manda(i, d, k, 'https://mammuth-frontend.vercel.app'), testi: { it: parole(it), en: parole(en), ko: parole(ko) } }) })()

export async function GET(q: Request) {
  const ed = new URL(q.url).searchParams.get('ed') || ''
  if (!acceso() || !/^[a-z0-9-]{3,140}$/.test(ed)) return json({ attivo: false })
  try { return json(await motore().leggi(ed)) } catch { console.error('vivo: archivio non raggiungibile'); return json({ attivo: false }) }
}
export async function POST(q: Request) {
  if (!acceso()) return json({ errore: 'spento' }, 503)
  if (!['same-origin', null].includes(q.headers.get('sec-fetch-site')) || !/^application\/json/.test(q.headers.get('content-type') || '')) return json({ errore: 'richiesta' }, 403)
  let c: any; try { const t = await q.text(); if (t.length > 4000) throw 0; c = JSON.parse(t) } catch { return json({ errore: 'richiesta' }, 400) }
  try { const { stato, ...x } = await motore().agisci(c); return json(x, stato || 200) } catch (e) { console.error('vivo:', e instanceof Error ? e.message : 'errore'); return json({ errore: 'motore' }, 502) }
}
