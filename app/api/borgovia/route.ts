import { archivioDiProva } from '@/lib/borgovia/archivio'
import { verifica } from '@/lib/borgovia/fonte'
import { cerca, leggi } from '@/lib/borgovia/mistral'
import { nuovaFoto, ricontrolla, risposta, type Deps } from '@/lib/borgovia/motore'

export const runtime = 'nodejs', dynamic = 'force-dynamic', maxDuration = 60
// Il motore esiste solo nella prova: sull'app pubblica resta spento anche se le chiavi ci fossero.
const acceso = () => process.env.VERCEL_ENV !== 'production' && !!process.env.MISTRAL_API_KEY && !!process.env.DATABASE_URL
const json = (x: unknown, status = 200) => Response.json(x, { status, headers: { 'cache-control': 'no-store' } })
const deps = (): Deps => ({ archivio: archivioDiProva(), leggi, cerca, verifica, oggi: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date()) })

export async function GET() {
  if (!acceso()) return json({ attivo: false })
  try { return json({ attivo: true, feste: await archivioDiProva().feste() }) } catch { console.error('borgovia: archivio non raggiungibile'); return json({ attivo: false }) }
}

const testo = (v: unknown, n: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= n ? v.trim() : v === null ? null : undefined, giorno = (v: unknown) => typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) ? v : v === null ? null : undefined
export async function POST(q: Request) {
  if (!acceso()) return json({ errore: 'spento' }, 503)
  if (!['same-origin', null].includes(q.headers.get('sec-fetch-site')) || !/^application\/json/.test(q.headers.get('content-type') || '')) return json({ errore: 'richiesta' }, 403)
  let c: any; try { c = await q.json() } catch { return json({ errore: 'richiesta' }, 400) }
  try {
    let x
    if (typeof c?.lettura === 'string') {
      if (!/^p-[0-9a-f]{12}$/.test(c.lettura)) return json({ errore: 'richiesta' }, 400); const r = c.risposte || {}
      x = await risposta(c.lettura, { titolo: testo(r.titolo, 200), data: giorno(r.data), fine: giorno(r.fine), comune: testo(r.comune, 80), provincia: testo(r.provincia, 2), tradizione: r.tradizione === true, stessa: r.stessa === 'same' || r.stessa === 'different' ? r.stessa : null }, deps())
    } else {
      const { immagine: i, larghezza: w, altezza: h } = c || {}; if (typeof i !== 'string' || i.length > 4_200_000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(i) || ![w, h].every(n => Number.isInteger(n) && n > 0 && n <= 4000)) return json({ errore: 'immagine' }, 400)
      // Mentre legge la foto, ricontrolla le fonti scadute: nessun costo, e un errore qui non tocca la lettura.
      const e = deps(); [x] = await Promise.all([nuovaFoto(i, w, h, e), ricontrolla(e).catch(() => console.error('borgovia: ricontrollo'))])
    }
    return 'errore' in x ? json(x, x.errore === 'tetto' ? 429 : 404) : json(x)
  } catch (e) { console.error('borgovia:', e instanceof Error ? e.message : 'errore'); return json({ errore: 'motore' }, 502) }
}
