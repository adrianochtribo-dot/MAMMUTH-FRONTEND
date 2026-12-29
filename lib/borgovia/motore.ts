/* BORGOVIA. Foto → lettura → ricerca nel catalogo → verifica della fonte ufficiale → archivio di prova.
   Inserisce da solo soltanto quando titolo, data e luogo coincidono con una pagina ufficiale. In ogni altro caso la festa resta in attesa di una persona. */
import { createHash } from 'node:crypto'
import catalogoFisso from '../../public/mammuth/lens/catalogo.json'
import punti from '../../public/mammuth/geo/punti.json'
import type { Archivio, Riga } from './archivio'
import type { Dati, Esito } from './fonte'
import { COSTO } from './mistral'
const L = require('../../public/mammuth/lens/lettura.js'), R = require('../../public/mammuth/lens/regole.js')
L.comuni(punti.it)

export type Deps = { archivio: Archivio; leggi: (immagine: string) => Promise<any>; cerca: (d: Dati) => Promise<string[]>; verifica: (d: Dati, u: string[], oggi: string) => Promise<Esito>; oggi: string }
export type Risultato = { scheda: any; esito: string; motivo: string | null; fonte: any; riga?: Riga; aggiunte?: string[] }
const sigla = (s: string) => createHash('sha256').update(s).digest('hex')

// Prima di salvare si tolgono persone e contatti: servono a chi guarda la foto, non all'archivio.
export function pulita(r: any) {
  const c = structuredClone(r); c.rawOcr = { text: '', blocks: [] }; c.qrCodes = []; c.warnings = []
  for (const e of c.events) { e.people = []; e.phones = []; e.emails = []; e.organizers = []; e.supporters = []; e.booking = R.vuoto(); e.description = R.vuoto() }
  return c
}

const GIORNO = 86_400_000, piu = (d: string, n: number) => new Date(Date.parse(d) + n * GIORNO).toISOString().slice(0, 10)
// Quanti giorni separano due date senza guardare l'anno.
const stagione = (a: string, b: string) => { const n = (d: string) => (Date.parse('2024' + d.slice(4)) - Date.parse('2024-01-01')) / GIORNO, x = Math.abs(n(a) - n(b)); return Math.min(x, 366 - x) }
// La fonte si riguarda tre settimane prima della festa, o comunque entro due mesi.
export const ricontrollo = (visto: string, da: string) => [piu(da, -21), piu(visto, 60)].sort()[0] > piu(visto, 7) ? [piu(da, -21), piu(visto, 60)].sort()[0] : piu(visto, 7)

/* Cancelli che fermano prima della ricerca, oltre a quelli delle regole comuni (titolo, anno, comune omonimo, categoria, doppione).
   Un cancello chiuso mette in attesa: non cancella e non inserisce. */
export function ferma(r: any, passo: string, viva: any, catalogo: any[]): string | null {
  const e = r.events[0], da = e.startDate.value || e.recurrences[0]?.dates[0], a = e.endDate.value || e.recurrences[0]?.dates.at(-1) || da
  if (r.events.filter((x: any) => !x.parentId).length > 1) return 'composta'
  // Un periodo di molti mesi è quasi sempre un segnaposto, non la festa.
  if ((Date.parse(a) - Date.parse(da)) / GIORNO > 120) return 'periodo'
  if (passo === 'novita') {
    if (viva?.caso === 'diversa') return 'cambio'
    const id = e.duplicates[0].eventId, date: string[] = catalogo.flatMap(([d, , f]: any) => f.filter((x: any) => `festa-${d}-${x[0]}` === id).flatMap((x: any) => x[3].map((y: any) => y[0])))
    if (date.length && Math.min(...date.map(x => stagione(x, da))) > 60) return 'stagione'
  }
  return null
}

/* Una festa che c'è già non si duplica: la locandina porta ciò che manca. Orari, menu e programma letti sulla carta
   non hanno ancora una fonte ufficiale, quindi restano proposte con il valore di prima accanto. */
async function arricchisci(r: any, festa: string, da: string, prima: { ora?: string | null; luogo?: string | null }, id: string, a: Archivio): Promise<string[]> {
  const e = r.events[0], letto = (f: any) => f && f.value !== null && f.state !== 'uncertain' && f.state !== 'conflict' ? f : null, fatte: string[] = []
  const orari = [letto(e.startTime)?.value, letto(e.startTime) && letto(e.endTime)?.value].filter(Boolean).join('-')
  const parti = r.events.filter((x: any) => x.parentId === e.id && letto(x.title)).map((x: any) => [letto(x.startDate)?.value, letto(x.startTime)?.value, x.title.value].filter(Boolean).join(' '))
  for (const [campo, dopo, era] of [['orario', orari, prima.ora], ['luogo', letto(e.venue)?.value, prima.luogo], ['menu', letto(e.menu)?.raw, null], ['prezzo', letto(e.price)?.raw, null], ['programma', parti.join('\n'), null]] as [string, string, string | null | undefined][]) {
    if (!dopo || era && (L.plain(era).includes(L.plain(dopo)) || L.plain(dopo).startsWith(L.plain(era)) && campo === 'luogo')) continue
    await a.versione({ festa, da, campo, prima: era || null, dopo: dopo.slice(0, 2000), causa: 'locandina', stato: 'proposta', fonte_url: null, lettura: id }); fatte.push(campo)
  }
  return fatte
}

// Il motore torna da solo sulla pagina che ha già confermato la festa. Una smentita non cancella: diventa una proposta.
export async function ricontrolla(d: Pick<Deps, 'archivio' | 'verifica' | 'oggi'>): Promise<number> {
  const righe = await d.archivio.scadute(d.oggi, piu(d.oggi, 7))
  await Promise.all(righe.map(async q => {
    const v = await d.verifica({ titolo: q.titolo, data: q.da, fine: q.a, comune: q.comune, provincia: q.provincia }, [q.fonte_url], d.oggi)
    if (v.esito === 'confermata') await d.archivio.rivista(q.id, d.oggi, ricontrollo(d.oggi, q.da))
    else if (v.esito !== 'fonte_assente') await d.archivio.versione({ festa: q.festa, da: q.da, campo: 'stato', prima: 'confermata', dopo: v.esito === 'annullata' ? 'annullata o rinviata' : 'da rivedere', causa: 'fonte cambiata', stato: 'proposta', fonte_url: q.fonte_url, lettura: null })
    await d.archivio.annota(q.id, 'ricontrollo', { esito: v.esito })
  }))
  return righe.length
}

async function decidi(r: any, id: string, d: Deps): Promise<Risultato> {
  const catalogo = R.conArchivio(catalogoFisso, await d.archivio.feste()); R.valuta(r, { oggi: d.oggi, catalogo })
  const { passo, viva } = R.percorso(r, catalogo, d.oggi), e = r.events[0], fuori = (esito: string, motivo: string | null = null, fonte: any = null): Risultato => ({ scheda: r, esito, motivo, fonte })
  if (!['nuova', 'novita', 'presente'].includes(passo)) return fuori(passo)
  const da = e.startDate.value || e.recurrences[0]?.dates[0], a = e.endDate.value || e.recurrences[0]?.dates.at(-1) || da, comune = e.city.value, provincia = e.province.value || e.geocoding?.proposedProvince || null
  if (passo === 'presente') {
    // Solo se la data stampata è quella dell'edizione in catalogo: una carta vecchia non aggiunge niente a quella nuova.
    const ed = da && catalogo.flatMap(([q, , f]: any) => f.filter((x: any) => `festa-${q}-${x[0]}` === e.duplicates[0].eventId).flatMap((x: any) => x[3])).find((y: any) => da <= y[1] && a >= y[0])
    return { ...fuori('presente'), aggiunte: ed && ed[1] >= d.oggi ? await arricchisci(r, e.duplicates[0].eventId, ed[0], ed[2] || {}, id, d.archivio) : [] }
  }
  if (!e.title.value || !da || !comune || da < d.oggi) return fuori('attesa', 'dati')
  const chiuso = ferma(r, passo, viva, catalogo)
  if (chiuso === 'cambio') await d.archivio.versione({ festa: e.duplicates[0].eventId, da: viva.ora.da, campo: 'data', prima: viva.ora.da, dopo: da, causa: 'locandina', stato: 'proposta', fonte_url: null, lettura: id })
  if (chiuso) return fuori('attesa', chiuso)
  const dati: Dati = { titolo: e.title.value, data: da, fine: a, comune, provincia }
  if (!await d.archivio.impegna(COSTO.cerca)) return fuori('attesa', 'tetto')
  const trovati = await d.cerca(dati).catch(() => [] as string[]), v = await d.verifica(dati, [...e.websites.map((x: any) => /^https?:/i.test(x.value) ? x.value : 'https://' + x.value), ...trovati], d.oggi)
  await d.archivio.annota(id, 'verifica', { esito: v.esito, fonte: v.fonte?.url ?? null, trovati: trovati.length })
  if (v.esito !== 'confermata') return fuori('attesa', v.esito, v.fonte)
  const nota = passo === 'novita' ? e.duplicates[0].eventId : 'festa-archivio-' + sigla([dati.titolo, comune].map(x => L.plain(x)).join('|')).slice(0, 12)
  // Ora e luogo preciso non fanno parte della conferma: entrano come proposte, non come dati della fonte ufficiale.
  const riga = await d.archivio.inserisci({ id: 'b-' + sigla(nota + da).slice(0, 12), festa: nota, titolo: dati.titolo, tipo: e.eventType.value || 'festa', comune, provincia, luogo: null, da, a, ora: null, fonte_url: v.fonte.url, fonte_nome: v.fonte.nome, visto: v.fonte.visto }, id, ricontrollo(v.fonte.visto, da))
  await d.archivio.versione({ festa: nota, da, campo: 'edizione', prima: null, dopo: a, causa: passo === 'novita' ? 'nuova edizione' : 'festa nuova', stato: 'applicata', fonte_url: v.fonte.url, lettura: id })
  const aggiunte = await arricchisci(r, nota, da, {}, id, d.archivio); await d.archivio.annota(id, 'inserimento', { festa: nota, da })
  return { ...fuori(passo === 'novita' ? 'aggiornata' : 'inserita', null, v.fonte), riga, aggiunte }
}

export async function nuovaFoto(immagine: string, larghezza: number, altezza: number, d: Deps): Promise<Risultato | { errore: string }> {
  const sha = sigla(immagine), id = 'p-' + sha.slice(0, 12)
  if (!await d.archivio.oggi() || !await d.archivio.impegna(COSTO.ocr)) return { errore: 'tetto' }
  const letto = await d.leggi(immagine), r = R.scheda({ risultato: letto, immagine: { sha256: sha, width: larghezza, height: altezza }, posterId: id })
  await d.archivio.annota(id, 'lettura', { modello: letto.run.model, ms: letto.run.durationMs })
  // La lettura si conserva prima della verifica, che ha bisogno della sua riga.
  await d.archivio.salva(id, pulita(r), 'lettura', null, null)
  const x = await decidi(r, id, d); await d.archivio.salva(id, pulita(r), x.esito, x.motivo, x.fonte); return x
}

export type Risposte = Partial<{ titolo: string | null; data: string | null; fine: string | null; comune: string | null; provincia: string | null; tradizione: boolean; stessa: string | null }>
export async function risposta(id: string, q: Risposte, d: Deps): Promise<Risultato | { errore: string }> {
  const s = await d.archivio.lettura(id); if (!s) return { errore: 'lettura' }
  const r = s.scheda, e = r.events[0], mano = (k: string, v: string | null | undefined) => { if (v !== undefined && v !== e[k].value) { r.corrections.push({ eventId: e.id, field: k, before: e[k].value, after: v, kind: 'fixed', at: new Date().toISOString(), reviewer: 'r-1' }); e[k] = v === null ? R.vuoto() : { ...e[k], value: v, origin: 'human', state: 'corrected' } } }
  mano('title', q.titolo); mano('startDate', q.data); mano('endDate', q.fine); mano('city', q.comune); mano('province', q.provincia)
  if (q.tradizione && !e.categories.length) e.categories = [R.DENTRO]
  e.recurrences.forEach((x: any) => { x.needsConfirmation = false; x.question = null })
  R.valuta(r, { oggi: d.oggi, catalogo: R.conArchivio(catalogoFisso, await d.archivio.feste()) }); if (e.duplicates[0] && (q.stessa === 'same' || q.stessa === 'different')) e.duplicates[0].decision = q.stessa
  const x = await decidi(r, id, d); await d.archivio.salva(id, pulita(r), x.esito, x.motivo, x.fonte); return x
}
