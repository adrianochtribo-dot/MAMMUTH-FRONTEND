// Verifica della fonte ufficiale. Una pagina conferma solo se riporta, vicini, titolo, data con l'anno e comune.
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
const L = require('../../public/mammuth/lens/lettura.js')

export type Dati = { titolo: string; data: string; fine: string | null; comune: string; provincia: string | null }
export type Fonte = { url: string; nome: string; visto: string }
export type Esito = { esito: 'confermata'; fonte: Fonte } | { esito: 'annullata' | 'non_coincide' | 'fonte_assente'; fonte: Fonte | null }

const plain = (s: string): string => L.plain(s)
const nomeHost = (s: string) => plain(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// Molti Comuni usano il nome intero della provincia: comune.sermoneta.latina.it.
const PROVINCE: Record<string, string> = Object.fromEntries('AG agrigento AL alessandria AN ancona AO aosta AR arezzo AP ascoli-piceno AT asti AV avellino BA bari BT barletta-andria-trani BL belluno BN benevento BG bergamo BI biella BO bologna BZ bolzano BS brescia BR brindisi CA cagliari CL caltanissetta CB campobasso CE caserta CT catania CZ catanzaro CH chieti CO como CS cosenza CR cremona KR crotone CN cuneo EN enna FM fermo FE ferrara FI firenze FG foggia FC forli-cesena FR frosinone GE genova GO gorizia GR grosseto IM imperia IS isernia SP la-spezia AQ laquila LT latina LE lecce LC lecco LI livorno LO lodi LU lucca MC macerata MN mantova MS massa-carrara MT matera ME messina MI milano MO modena MB monza-brianza NA napoli NO novara NU nuoro OR oristano PD padova PA palermo PR parma PV pavia PG perugia PU pesaro-urbino PE pescara PC piacenza PI pisa PT pistoia PN pordenone PZ potenza PO prato RG ragusa RA ravenna RC reggio-calabria RE reggio-emilia RI rieti RN rimini RM roma RO rovigo SA salerno SS sassari SV savona SI siena SR siracusa SO sondrio TA taranto TE teramo TR terni TO torino TP trapani TN trento TV treviso TS trieste UD udine VA varese VE venezia VB verbania VC vercelli VR verona VV vibo-valentia VI vicenza VT viterbo'.toLowerCase().match(/\S+ \S+/g)!.map(x => x.split(' ')))

// Ufficiale da sola è soltanto «comune.<nome>[.<provincia>].it», l'indirizzo riservato ai Comuni. Il sito stampato sulla locandina non prova sé stesso.
export function ufficiale(url: string, d: Pick<Dati, 'comune' | 'provincia'>): boolean {
  let u: URL; try { u = new URL(url) } catch { return false }
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password) return false
  const h = u.hostname.toLowerCase(), n = nomeHost(d.comune), p = (d.provincia || '').toLowerCase()
  if (!n) return false
  return [n, n.replace(/-/g, '')].flatMap(x => [`comune.${x}.it`, ...(PROVINCE[p] ? [`comune.${x}.${p}.it`, `comune.${x}.${PROVINCE[p]}.it`] : [])]).some(x => h === x || h.endsWith('.' + x))
}

export const interno = (ip: string) => {
  if (isIP(ip) === 6) return !/^[23]/.test(ip) // solo indirizzi pubblici globali
  const [a, b] = ip.split('.').map(Number)
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b > 63 && b < 128) || (a === 169 && b === 254) || (a === 172 && b > 15 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19))
}

const AGENTE = 'Mozilla/5.0 (compatible; event-source-check/1.0)', PESO = 1_500_000
async function prendi(url: string, ok: (u: string) => boolean, tipo: RegExp): Promise<{ url: string; testo: string } | null> {
  for (let i = 0, u = url; i < 4; i++) {
    if (!ok(u)) return null
    const ind = await lookup(new URL(u).hostname, { all: true }); if (!ind.length || ind.some(x => interno(x.address))) return null
    const r = await fetch(u, { redirect: 'manual', headers: { 'user-agent': AGENTE, 'accept-language': 'it' }, signal: AbortSignal.timeout(8000), cache: 'no-store' })
    const dove = r.headers.get('location'); if (r.status > 299 && r.status < 400 && dove) { u = new URL(dove, u).href; continue }
    if (!r.ok || !r.body || !tipo.test(r.headers.get('content-type') || '')) return null
    const parti: Uint8Array[] = []; let n = 0; const l = r.body.getReader()
    for (;;) { const { done, value } = await l.read(); if (done) break; n += value.length; if (n > PESO) { await l.cancel(); return null } parti.push(value) }
    return { url: u, testo: new TextDecoder(/charset=\s*"?(iso-8859-1|windows-1252)/i.test(r.headers.get('content-type') || '') ? 'windows-1252' : 'utf-8').decode(Buffer.concat(parti)) }
  }
  return null
}

// Le regole di robots.txt per tutti: vince la regola più lunga.
export function permesso(robots: string, percorso: string): boolean {
  let vale = false, prima = false, top = { n: -1, si: true }
  for (const riga of robots.split(/\r?\n/)) {
    const m = riga.replace(/#.*/, '').match(/^\s*(user-agent|allow|disallow)\s*:\s*(.*?)\s*$/i); if (!m) continue
    const k = m[1].toLowerCase(), v = m[2]
    if (k === 'user-agent') { vale = prima ? vale || v === '*' : v === '*'; prima = true; continue }
    prima = false; if (!vale || !v) continue
    const re = new RegExp('^' + v.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$$/, '$'))
    if (re.test(percorso) && (v.length > top.n || (v.length === top.n && k === 'allow'))) top = { n: v.length, si: k === 'allow' }
  }
  return top.si
}

const ENT: Record<string, string> = { amp: '&', nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', agrave: 'à', egrave: 'è', eacute: 'é', igrave: 'ì', ograve: 'ò', ugrave: 'ù', rsquo: '’', lsquo: '‘', ndash: '–', mdash: '—', deg: '°', ordf: 'ª', ordm: 'º' }
export const testoDi = (html: string) => html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => { const c = parseInt(n, x ? 16 : 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ' ' }).replace(/&([a-z]+);/gi, (t, n) => ENT[n.toLowerCase()] ?? t).replace(/\s+/g, ' ').trim()

const VUOTE = new Set('festa feste sagra della delle dello degli del dei di da in e il la lo le un al san santo santa edizione storica'.split(' '))
const parole = (s: string) => plain(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3 && !VUOTE.has(w))
const LONTANO = 700

export function coincide(testo: string, d: Dati, oggi: string): 'si' | 'no' | 'annullata' {
  const t = plain(testo), mio = new Set(parole(d.comune)), proprie = parole(d.titolo).filter(w => !mio.has(w)), [a, m, g] = d.data.split('-').map(Number)
  if (!proprie.length || !new RegExp(`(^|[^\\p{L}])${plain(d.comune).replace(/[^\p{L}\p{N}]+/gu, '[^\\p{L}\\p{N}]+')}([^\\p{L}]|$)`, 'u').test(t)) return 'no'
  const mese = L.MESI[m - 1], posti: number[] = []
  // Un giorno solo: «17 gennaio 2027», 17/01/2027, 2027-01-17. Un periodo: devono esserci l'inizio e la fine, con lo stesso anno.
  const forme = (aa: number, mm: number, gg: number, anno: boolean) => [`0?${gg}[°º]?\\s+${L.MESI[mm - 1]}${anno ? `\\s+${aa}` : `(?:\\s+${aa})?(?!\\s+(?:19|20)\\d\\d)`}`, `0?${gg}[./-]0?${mm}[./-]${aa}`, `${aa}-${String(mm).padStart(2, '0')}-${String(gg).padStart(2, '0')}`]
  const cerca = (f: string[]) => [...t.matchAll(new RegExp(`(?<!\\d)(?:${f.join('|')})(?!\\d)`, 'g'))].map(x => x.index!)
  if (!d.fine || d.fine === d.data) posti.push(...cerca(forme(a, m, g, true)))
  else {
    const [fa, fm, fg] = d.fine.split('-').map(Number), fini = cerca(forme(fa, fm, fg, true)), inizi = [...cerca(forme(a, m, g, a !== fa)), ...(m === fm ? [...t.matchAll(new RegExp(`(?<!\\d)0?${g}\\s*(?:al?|e|-|–)\\s*0?${fg}\\s+${mese}\\s+${fa}`, 'g'))].map(x => x.index!) : [])]
    posti.push(...fini.filter(x => inizi.some(y => y <= x && x - y < 120)))
  }
  if (!posti.length) return 'no'
  /* Un elenco di eventi mette titoli e date uno accanto all'altro. Il titolo deve toccare questa data e nessun'altra data futura:
     se ne tocca due, la pagina non prova niente e decide una persona. */
  const mesi = L.MESI.join('|'), due = (n: string | number) => String(n).padStart(2, '0'), fine = d.fine || d.data
  const altre = [...t.matchAll(new RegExp(`(?<!\\d)(?:0?(\\d{1,2})[°º]?\\s+(${mesi})\\s+(20\\d\\d)|(\\d{1,2})[./-](\\d{1,2})[./-](20\\d\\d)|(20\\d\\d)-(\\d\\d)-(\\d\\d))(?!\\d)`, 'g'))]
    .map(x => ({ da: x.index!, a: x.index! + x[0].length, iso: x[1] ? `${x[3]}-${due(L.MESI.indexOf(x[2]) + 1)}-${due(x[1])}` : x[4] ? `${x[6]}-${due(x[5])}-${due(x[4])}` : `${x[7]}-${x[8]}-${x[9]}`, prima: t.slice(Math.max(0, x.index! - 40), x.index!) }))
    .filter(x => x.iso >= oggi && !/pubblicat|aggiornat|modific/.test(x.prima)).map(x => ({ ...x, mia: x.iso >= d.data && x.iso <= fine }))
  const tocca = (i: number) => { const x = altre[i], su = altre[i - 1]?.a ?? 0, giu = altre[i + 1]?.da ?? t.length; return [t.slice(Math.max(su, x.da - LONTANO), x.da), t.slice(x.a, Math.min(giu, x.a + LONTANO))].some(z => proprie.every(w => z.includes(w))) }
  const toccate = altre.filter((_, i) => tocca(i)); if (!toccate.some(x => x.mia) || toccate.some(x => !x.mia)) return 'no'
  return posti.some(p => /\b(annullat|rinviat|sospes|posticipat)/.test(t.slice(Math.max(0, p - LONTANO), p + LONTANO))) ? 'annullata' : 'si'
}

export async function verifica(d: Dati, indirizzi: string[], oggi: string, scarica = prendi): Promise<Esito> {
  const buoni = [...new Set(indirizzi)].filter(u => ufficiale(u, d)).slice(0, 5); let vista: Fonte | null = null, robot = new Map<string, string>()
  for (const u of buoni) {
    try {
      const { origin, hostname, pathname, search } = new URL(u), ok = (x: string) => ufficiale(x, d)
      if (!robot.has(origin)) robot.set(origin, (await scarica(origin + '/robots.txt', ok, /text\/plain/).catch(() => null))?.testo ?? '')
      if (!permesso(robot.get(origin)!, pathname + search)) continue
      const p = await scarica(u, ok, /text\/html|application\/xhtml/); if (!p) continue
      const f = { url: p.url, nome: `Comune di ${d.comune} (${hostname.replace(/^www\./, '')})`, visto: oggi }, c = coincide(testoDi(p.testo), d, oggi)
      if (c === 'annullata') return { esito: 'annullata', fonte: f }
      if (c === 'si') return { esito: 'confermata', fonte: f }
      vista ??= f
    } catch { /* Una pagina che non risponde non conferma e non smentisce. */ }
  }
  return { esito: vista ? 'non_coincide' : 'fonte_assente', fonte: vista }
}
