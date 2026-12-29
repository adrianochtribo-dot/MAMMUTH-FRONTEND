// Archivio di prova, separato da quello pubblico. Non contiene foto, telefoni, email né nomi di persone.
import { neon } from '@neondatabase/serverless'

export type Sql = (testo: string, valori?: unknown[]) => Promise<Record<string, any>[]>
export type Versione = { festa: string; da: string; campo: string; prima: string | null; dopo: string; causa: string; stato: 'applicata' | 'proposta'; fonte_url: string | null; lettura: string | null }
export type Riga = { id: string; festa: string; titolo: string; tipo: string; comune: string; provincia: string | null; luogo: string | null; da: string; a: string; ora: string | null; fonte_url: string; fonte_nome: string; visto: string }

export const TETTO = 50_000_000, AL_GIORNO = 200 // 50 dollari in tutto, in milionesimi; letture al giorno

const TABELLE = [
  `create table if not exists borgovia_spesa (id int primary key check (id = 1), usato bigint not null default 0 check (usato >= 0 and usato <= ${TETTO}))`,
  'insert into borgovia_spesa (id) values (1) on conflict do nothing',
  'create table if not exists borgovia_letture (id text primary key, scheda jsonb not null, esito text not null, motivo text, fonte jsonb, creata timestamptz not null default now(), cambiata timestamptz not null default now())',
  "create table if not exists borgovia_feste (id text primary key, festa text not null, titolo text not null, tipo text not null, comune text not null, provincia text, luogo text, da date not null, a date not null check (a >= da), ora text, fonte_url text not null, fonte_nome text not null, visto date not null, ricontrollo date not null, lettura text references borgovia_letture(id), inserita timestamptz not null default now(), unique (festa, da))",
  // La storia della festa: ogni cambiamento si aggiunge con la sua causa e nessuno cancella il precedente. «proposta» aspetta una persona.
  "create table if not exists borgovia_versioni (n bigint generated always as identity primary key, festa text not null, da date not null, campo text not null, prima text, dopo text not null, causa text not null, stato text not null check (stato in ('applicata', 'proposta')), fonte_url text, lettura text, quando timestamptz not null default now(), unique (festa, da, campo, dopo))",
  'create table if not exists borgovia_registro (n bigint generated always as identity primary key, lettura text not null, passo text not null, dettaglio jsonb not null, quando timestamptz not null default now())'
]

export function archivio(sql: Sql) {
  let pronte: Promise<void> | null = null
  const q: Sql = async (t, v) => { await (pronte ??= (async () => { for (const x of TABELLE) await sql(x) })().catch(e => { pronte = null; throw e })); return sql(t, v) }
  const CAMPI = "id, festa, titolo, tipo, comune, provincia, luogo, to_char(da, 'YYYY-MM-DD') da, to_char(a, 'YYYY-MM-DD') a, ora, fonte_url, fonte_nome, to_char(visto, 'YYYY-MM-DD') visto"
  return {
    feste: async () => await q(`select ${CAMPI} from borgovia_feste order by da`) as Riga[],
    // La spesa si impegna prima della chiamata: due richieste insieme non possono superare il tetto.
    impegna: async (n: number) => (await q(`update borgovia_spesa set usato = usato + $1 where id = 1 and usato + $1 <= ${TETTO} returning usato`, [n])).length === 1,
    oggi: async () => Number((await q("select count(*) n from borgovia_registro where passo = 'lettura' and quando > now() - interval '1 day'"))[0].n) < AL_GIORNO,
    lettura: async (id: string) => (await q('select scheda, esito, motivo, fonte from borgovia_letture where id = $1', [id]))[0] as { scheda: any; esito: string; motivo: string | null; fonte: any } | undefined,
    salva: async (id: string, scheda: unknown, esito: string, motivo: string | null, fonte: unknown) => { await q('insert into borgovia_letture (id, scheda, esito, motivo, fonte) values ($1, $2::jsonb, $3, $4, $5::jsonb) on conflict (id) do update set scheda = excluded.scheda, esito = excluded.esito, motivo = excluded.motivo, fonte = excluded.fonte, cambiata = now()', [id, JSON.stringify(scheda), esito, motivo, fonte ? JSON.stringify(fonte) : null]) },
    // Stessa festa e stesso giorno: resta una riga sola, anche con due foto insieme.
    inserisci: async (r: Riga, lettura: string, ricontrollo: string) => (await q(`insert into borgovia_feste (id, festa, titolo, tipo, comune, provincia, luogo, da, a, ora, fonte_url, fonte_nome, visto, lettura, ricontrollo) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) on conflict (festa, da) do update set visto = excluded.visto, ricontrollo = excluded.ricontrollo returning ${CAMPI}`, [r.id, r.festa, r.titolo, r.tipo, r.comune, r.provincia, r.luogo, r.da, r.a, r.ora, r.fonte_url, r.fonte_nome, r.visto, lettura, ricontrollo]))[0] as Riga,
    // Due foto con lo stesso dato lasciano una sola voce.
    versione: async (v: Versione) => { await q('insert into borgovia_versioni (festa, da, campo, prima, dopo, causa, stato, fonte_url, lettura) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (festa, da, campo, dopo) do nothing', [v.festa, v.da, v.campo, v.prima, v.dopo, v.causa, v.stato, v.fonte_url, v.lettura]) },
    // Le feste da ricontrollare si prenotano prima: due richieste insieme non visitano la stessa pagina.
    scadute: async (oggi: string, dopo: string) => await q(`update borgovia_feste set ricontrollo = $2 where id in (select id from borgovia_feste where ricontrollo <= $1 and a >= $1 order by ricontrollo limit 2 for update skip locked) returning ${CAMPI}`, [oggi, dopo]) as Riga[],
    rivista: async (id: string, visto: string, ricontrollo: string) => { await q('update borgovia_feste set visto = $2, ricontrollo = $3 where id = $1', [id, visto, ricontrollo]) },
    annota: async (lettura: string, passo: string, dettaglio: unknown) => { await q('insert into borgovia_registro (lettura, passo, dettaglio) values ($1, $2, $3::jsonb)', [lettura, passo, JSON.stringify(dettaglio)]) }
  }
}
export type Archivio = ReturnType<typeof archivio>

let uno: Archivio | null = null
export const archivioDiProva = () => uno ??= (() => { const s = neon(process.env.DATABASE_URL!); return archivio((t, v) => s.query(t, v as any[]) as any) })()
