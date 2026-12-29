// Avvisi e posti comunicati dall'organizzatore. Nessun nome, telefono o email: solo l'iscrizione del dispositivo, che si cancella da sé.
import { createHash, randomBytes } from 'crypto'
import { nuoveChiavi, servizioNoto, type Chiavi, type Iscrizione } from './push'

export type Sql = (testo: string, valori?: unknown[]) => Promise<Record<string, any>[]>
export type Deps = { sql: Sql; manda: (i: Iscrizione, dati: unknown, k: Chiavi) => Promise<'ok' | 'finita' | 'errore'>; testi: Record<string, Record<string, string>> }
export const VOCI = ['ingresso', 'tavola', 'parcheggio'], TIPI = ['orario', 'rinvio', 'annullo', 'programma'], AL_GIORNO = 5, ISCRITTI = 2000

const TABELLE = [
  'create table if not exists vivo_chiavi (id int primary key check (id = 1), pubblica text not null, privata text not null)',
  'create table if not exists vivo_codici (impronta text primary key, ed text not null, ente text not null, scade date not null)',
  "create table if not exists vivo_posti (ed text not null, voce text not null, liberi int not null check (liberi >= 0), totale int check (totale >= liberi), ente text not null, quando timestamptz not null default now(), scade date not null, primary key (ed, voce))",
  'create table if not exists vivo_avvisi (n bigint generated always as identity primary key, ed text not null, tipo text not null, testo text not null, ente text not null, quando timestamptz not null default now(), scade date not null)',
  'create table if not exists vivo_iscritti (endpoint text not null, ed text not null, p256dh text not null, auth text not null, lingua text not null, scade date not null, primary key (endpoint, ed))',
  'create index if not exists vivo_iscritti_ed on vivo_iscritti (ed)',
]
const errore = (codice: string, stato = 400) => ({ errore: codice, stato })
const parola = (v: unknown, n: number) => typeof v === 'string' && v.trim() && v.length <= n ? v.trim().replace(/\s+/g, ' ') : null
const intero = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100000 ? v as number : null
const giorno = (v: unknown) => typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) ? v : null
const impronta = (c: string) => createHash('sha256').update(c).digest('hex')

export function vivo({ sql, manda, testi }: Deps) {
  let pronte: Promise<void> | null = null
  const q: Sql = async (t, v) => { await (pronte ??= (async () => { for (const x of TABELLE) await sql(x) })().catch(e => { pronte = null; throw e })); return sql(t, v) }
  const chiavi = async (): Promise<Chiavi> => {
    const c = nuoveChiavi(), l = () => q('select pubblica, privata from vivo_chiavi where id = 1')
    return ((await l())[0] ?? (await q('insert into vivo_chiavi (id, pubblica, privata) values (1, $1, $2) on conflict do nothing', [c.pubblica, c.privata]), (await l())[0])) as Chiavi
  }
  // Tutto scade una settimana dopo la fine della festa.
  const pulisci = async () => { for (const t of ['codici', 'posti', 'avvisi', 'iscritti']) await q(`delete from vivo_${t} where scade < current_date`) }
  const stato = async (ed: string) => ({
    posti: await q('select voce, liberi, totale, ente, quando from vivo_posti where ed = $1 and scade >= current_date order by voce', [ed]),
    avvisi: await q('select tipo, testo, ente, quando from vivo_avvisi where ed = $1 and scade >= current_date order by n desc limit 5', [ed]),
  })
  const mio = async (c: any, ed: string) => typeof c?.codice === 'string' && c.codice.length < 40 ? (await q('select ente, scade from vivo_codici where impronta = $1 and ed = $2 and scade >= current_date', [impronta(c.codice.trim().toUpperCase()), ed]))[0] : undefined

  return {
    leggi: async (ed: string) => ({ attivo: true, chiave: (await chiavi()).pubblica, ...await stato(ed) }),
    async agisci(c: any): Promise<Record<string, any>> {
      const ed = typeof c?.ed === 'string' && /^[a-z0-9-]{3,140}$/.test(c.ed) ? c.ed : null; if (!ed) return errore('richiesta')
      if (c.azione === 'segui' || c.azione === 'codice') {
        const fine = giorno(c.fine), oggi = Date.now(); if (!fine || Date.parse(fine) < oggi - 864e5 || Date.parse(fine) > oggi + 800 * 864e5) return errore('data')
        const scade = new Date(Date.parse(fine) + 7 * 864e5).toISOString().slice(0, 10); await pulisci()
        if (c.azione === 'codice') {
          const ente = parola(c.ente, 80); if (!ente) return errore('ente')
          const codice = randomBytes(8).toString('hex').toUpperCase().match(/.{4}/g)!.join('-'); await q('insert into vivo_codici (impronta, ed, ente, scade) values ($1, $2, $3, $4)', [impronta(codice), ed, ente, scade]); return { codice }
        }
        const i = c.iscrizione, ok = typeof i?.endpoint === 'string' && i.endpoint.length < 1000 && servizioNoto(i.endpoint) && /^[\w-]{87}=?$/.test(i.p256dh) && /^[\w-]{22}(==)?$/.test(i.auth); if (!ok) return errore('iscrizione')
        if (Number((await q('select count(*) n from vivo_iscritti where ed = $1', [ed]))[0].n) >= ISCRITTI) return errore('pieno', 429)
        await q('insert into vivo_iscritti (endpoint, ed, p256dh, auth, lingua, scade) values ($1, $2, $3, $4, $5, $6) on conflict (endpoint, ed) do update set p256dh = $3, auth = $4, lingua = $5, scade = $6', [i.endpoint, ed, i.p256dh, i.auth, testi[c.lingua] ? c.lingua : 'it', scade]); return { segue: true }
      }
      if (c.azione === 'lascia') { if (typeof c.endpoint !== 'string') return errore('iscrizione'); await q('delete from vivo_iscritti where endpoint = $1 and ed = $2', [c.endpoint, ed]); return { segue: false } }

      const chi = await mio(c, ed); if (!chi) return errore('codice', 403)
      if (c.azione === 'entra') return { ente: chi.ente, seguono: Number((await q('select count(*) n from vivo_iscritti where ed = $1', [ed]))[0].n), ...await stato(ed) }
      if (c.azione === 'posti') {
        const liberi = intero(c.liberi), totale = c.totale === null ? null : intero(c.totale); if (!VOCI.includes(c.voce) || liberi === null || (c.totale !== null && totale === null) || (totale !== null && totale < liberi)) return errore('numeri')
        await q('insert into vivo_posti (ed, voce, liberi, totale, ente, scade) values ($1, $2, $3, $4, $5, $6) on conflict (ed, voce) do update set liberi = $3, totale = $4, ente = $5, quando = now()', [ed, c.voce, liberi, totale, chi.ente, chi.scade]); return stato(ed)
      }
      if (c.azione === 'togli') { await q('delete from vivo_posti where ed = $1 and voce = $2', [ed, c.voce]); return stato(ed) }
      if (c.azione === 'avviso') {
        const testo = parola(c.testo, 160), festa = parola(c.festa, 120); if (!TIPI.includes(c.tipo) || !testo || !festa) return errore('testo')
        // Il limite e l'inserimento stanno nella stessa istruzione: due invii insieme non lo superano di molto e lo stesso testo non parte due volte.
        const messo = await q(`insert into vivo_avvisi (ed, tipo, testo, ente, scade) select $1::text, $2::text, $3::text, $4::text, $5::date where (select count(*) from vivo_avvisi where ed = $1 and quando > now() - interval '1 day') < ${AL_GIORNO} and not exists (select 1 from vivo_avvisi where ed = $1 and testo = $3 and tipo = $2 and quando > now() - interval '1 day') returning n`, [ed, c.tipo, testo, chi.ente, chi.scade])
        if (!messo.length) return errore('troppi', 429)
        const k = await chiavi(), l = await q('select endpoint, p256dh, auth, lingua from vivo_iscritti where ed = $1', [ed]); let arrivati = 0
        for (let x = 0; x < l.length; x += 50) await Promise.all(l.slice(x, x + 50).map(async r => {
          const t = testi[r.lingua] || testi.it, e = await manda({ endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth }, { titolo: `${t[c.tipo]}: ${festa}`, testo: `${testo}\n${chi.ente}`, ed }, k)
          if (e === 'ok') arrivati++; else if (e === 'finita') await q('delete from vivo_iscritti where endpoint = $1', [r.endpoint])
        }))
        return { arrivati, seguono: l.length, ...await stato(ed) }
      }
      return errore('richiesta')
    },
  }
}
