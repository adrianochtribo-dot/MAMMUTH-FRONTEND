// Copia nell'app il prototipo approvato e applica solo gli adattamenti che servono fuori da Claude.
// Uso: node scripts/importa-prototipo.mjs /percorso/prototipo-mammuth
// Se il prototipo cambia un testo che qui viene adattato, lo script si ferma: niente adattamenti persi in silenzio.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pubblica as pubblicaFoto } from '../diritti/pubblica.mjs'
import { apri } from '../diritti/registro.mjs'

const src = process.argv[2]
if (!src) throw Error('Indica la cartella del prototipo')
const out = new URL('../public/mammuth/', import.meta.url).pathname
const read = f => readFileSync(join(src, f), 'utf8')
const json = f => JSON.parse(read(f))
const save = (f, text) => writeFileSync(join(out, f), text)

// Toglie il testo da `da` (compreso) ad `a` (escluso).
function togli(file, text, da, a) {
  const i = text.indexOf(da), j = text.indexOf(a, i)
  if (i < 0 || j < 0 || text.split(da).length !== 2) throw Error(`${file}: non trovo la parte da togliere «${da.slice(0, 60)}»`)
  return text.slice(0, i) + text.slice(j)
}

function adatta(file, cambi, tagli = []) {
  let text = tagli.reduce((t, [da, a]) => togli(file, t, da, a), read(file))
  for (const [da, a] of cambi) {
    if (text.split(da).length !== 2) throw Error(`${file}: atteso una volta sola «${da.slice(0, 70)}»`)
    text = text.replace(da, () => a)
  }
  if (/claude\.ai|prototipo/i.test(text)) throw Error(`${file}: resta un riferimento a Claude o al prototipo`)
  // Con la barra prima del frammento WhatsApp riconosce l'indirizzo intero.
  return text.replaceAll('${URL_APP}#', '${URL_APP}/#')
}

// La navigazione dell'app è il tasto (tasto.js e tasto.css, che questo script non tocca): app.js gli dice solo quale sezione è aperta.
// Quando anche il prototipo userà il tasto, la vecchia riga non ci sarà più e non serve adattare nulla.
const originale = read('app.js'), VECCHIA = originale.match(/^ *\$\('tabs'\)\.innerHTML = .*$/m)?.[0]
if (!VECCHIA && !originale.includes('Tasto.pagina(')) throw Error('app.js: non trovo la navigazione da collegare al tasto')

// La ricerca per luogo (luoghi.js e luoghi.css, che questo script non tocca) ha indirizzi propri e sostituisce l'elenco dei risultati.
if (!originale.includes("/^cerca-/.test(h) ? 'cerca'") || !originale.includes('let results = (keep) => {')) throw Error('app.js: manca il collegamento alla ricerca per luogo')

const app = adatta('app.js', [
  ...(VECCHIA ? [[VECCHIA, '  Tasto.pagina(v, at);'], [originale.match(/^const ICON = .*\n/m)[0], '']] : []),
  ["const URL_APP = 'https://claude.ai/artifact/3PmuqLcNP4Lb3onpEtaBr1';", 'const URL_APP = location.origin;'],
  // Un link mandato a un amico apre la pagina dell'evento, con titolo e foto propri, sulla data giusta.
  ['const link = e => `${URL_APP}#${page(e)}`;', 'const link = e => `${URL_APP}/scheda/${cardOf(e.terr, e.trad)}${e.start ? `#${page(e)}` : \'\'}`;'],
  ['load(`data/${f}.json`)', 'load(`/mammuth/data/${f}.json`)'],
  // Le sagome delle mappe si scaricano per Paese, quando servono.
  ['load(`data/mappe-${t.cc}.json`)', 'load(`/mammuth/data/mappe-${t.cc}.json`)'],
  ['. Proposta inserita nel prototipo.</p>', '.</p>'],
  ['<p>Modifica inserita nel prototipo, non è una comunicazione dell’organizzatore.</p>', ''],
  ['La posizione si sceglie dall’elenco: quella automatica non è disponibile in questo prototipo. Non inserire dati personali.', 'Si apre WhatsApp con il testo pronto: lo invii tu. Non inserire dati personali.'],
  ['>Invia modifica</button></div><p class="note">', '>Invia modifica</button></div><p class="note">Si apre WhatsApp con il testo pronto: lo invii tu. '],
  ['Compare in Mammuth dopo la verifica della fonte.</p><form id="report">', 'Compare in Mammuth dopo la verifica della fonte.</p><div class="row"><a class="btn alt" href="/lens">Hai la locandina? Scansionala</a></div><form id="report">'],
  ['>Invia proposta</button></div><p class="note">', '>Invia proposta</button></div><p class="note">Si apre WhatsApp con il testo pronto: lo invii tu. '],
  ['<p style="margin-top:8px">Fotografala. Mammuth legge data e luogo, tu controlli, la redazione verifica.</p><div class="row"><a class="btn" id="toposter" href="#locandina">Fotografa locandina</a></div>', '<p style="margin-top:8px">Fotografala. Mammuth legge data e luogo, tu controlli e la mandi alla redazione.</p><div class="row"><a class="btn" id="toposter" href="/lens">Scansiona locandina</a><a class="btn alt" href="/presidia">Diventa Sentinella</a></div>'],
  ['<section><h2>Aggiornamenti dal territorio</h2><p style="margin-top:8px">${syncLine()}</p><div class="row"><a class="btn alt" id="toverify" href="#verifica">Segnalazioni da verificare (${S.reports.filter(r => r.status === \'da verificare\').length})</a></div></section>${waitBox()}', ''],
  // Photo Rights: l'etichetta arriva dal registro dei diritti; senza una foto approvata la scheda apre con il frontespizio, che porta il titolo una volta sola.
  ['${p.place ? \'<span class="tag">Il luogo</span>\' : \'\'}`;', '${p.tag ? `<span class="tag">${esc(big ? p.tag : p.tagBreve)}</span>` : \'\'}`;'],
  ['${pic ? `<div class="shot">${pic}${e ? heart(e.id) : \'\'}</div>` : \'\'}<div class="wrap${pic ? \'\' : \' pad nophoto\'}">${pic ? credit(t, x.id, e) : \'\'}', '${pic ? `<div class="shot">${pic}${e ? heart(e.id) : \'\'}</div>` : `<div class="frontespizio"><div class="wrap">${testa}</div>${e ? heart(e.id) : \'\'}</div>`}<div class="wrap${pic ? \'\' : \' nophoto\'}">${pic ? credit(t, x.id, e) : \'\'}'],
  ['      <div class="head"><div><p class="over">${KIND[x.kind]}${x.local && x.local !== x.name ? \' · \' + esc(x.local) : \'\'}</p><h1>${esc(x.name)}</h1></div>${!pic && e ? heart(e.id) : \'\'}</div><p class="lead">${esc(x.usual)}</p>', '      ${pic ? testa : \'\'}'],
  ['pic = picture(t, x.id, { e, big: true }), over =', 'pic = picture(t, x.id, { e, big: true }), testa = `<p class="over">${KIND[x.kind]}${x.local && x.local !== x.name ? \' · \' + esc(x.local) : \'\'}</p><h1>${esc(x.name)}</h1><p class="lead">${esc(x.usual)}</p>`, over ='],
], [
  // La lista d'attesa è una dimostrazione: raccogliere indirizzi richiede un database, il consenso e l'approvazione di Leonardo.
  ["// Dimostrazione: persone inventate", 'const V = {'],
  ["  else if (d.attesa) {", '  else if (d.propose)'],
  ["  else if (id === 'at-chi'", "  else if (id === 'q')"],
])
if (/waitBox|at-chi|lista-attesa|\.invalid/.test(app)) throw Error("app.js: resta una parte della lista d'attesa")

// Il claim scelto da Leonardo deve esserci una volta sola, scritto esattamente così.
if (app.split('GLOBAL FOLK &amp; TRADITIONS - Where Communities Come Alive').length !== 2) throw Error('app.js: il claim manca o è ripetuto')

const raccolte = adatta('raccolte.js', [
  [' Accedi a Claude per ricevere anche le modifiche in tempo reale.', ''],
  ['Link pronto. Qui manca il database: gli amici vedranno le tappe scritte nel link.', 'Link pronto. Gli amici vedono le tappe scritte nel link.'],
  ["own.shared ? 'Condivisa con chi ha il link.'", "own.shared ? 'Pronta da mandare con un link.'"],
  ["'Se la rendi privata, il link già mandato mostra solo le tappe di quel momento.' : 'Condividendola, chi ha il link la vede e può proporre tappe. Tu decidi cosa aggiungere.'", "'Se la modifichi, manda di nuovo il link: quello vecchio mostra le tappe di quel momento.' : 'Condividendola, chi ha il link vede le tappe con i dati aggiornati delle schede.'"],
])

const community = adatta('community.js', [
  // Domande e consigli partono da WhatsApp, quindi non serve un accesso.
  ['${S.uid ? `<form id="voice">', '${Sito.numero ? `<form id="voice">'],
  ['Lo legge la redazione prima che si veda.', 'Si apre WhatsApp con il testo pronto: lo invii tu. La redazione lo legge prima di mostrarlo.'],
])

const tema = adatta('tema.js', [
  // Dove manca light-dark() esiste solo l'aspetto chiaro.
  ["scuro = scelta === 'scuro' || scelta === 'auto' && (ospite ? ospite === 'dark' : mq.matches);", "scuro = CSS.supports('color', 'light-dark(#fff, #000)') && (scelta === 'scuro' || scelta === 'auto' && (ospite ? ospite === 'dark' : mq.matches));"],
])

// light-dark() manca nei telefoni con iOS precedente al 17.5: per loro vale la versione chiara.
// Lo stile della vecchia barra non serve: la sostituisce tasto.css.
// Lo spazio sotto le schede qui è nel piede della pagina (tasto.css): quello del prototipo, che non ha il piede, lo raddoppierebbe.
const FRONTESPIZIO = `
/* Photo Rights: frontespizio delle schede senza una foto approvata. Il bordeaux resta scuro nei due aspetti, il testo è sempre bianco. */
.frontespizio{position:relative;max-width:1080px;margin:auto;color:#fff;background:#5a1226}.frontespizio .wrap{display:flex;flex-direction:column;justify-content:flex-end;min-height:220px;padding-block:64px 24px}.frontespizio .over{color:#f3dbe2;font-size:15px}.frontespizio h1{margin-top:4px;overflow-wrap:break-word}.frontespizio .lead{color:#fff}.frontespizio .heart{right:14px;top:12px}@media(min-width:700px){.frontespizio .wrap{min-height:280px;padding-block:72px 32px}}@media(min-width:1080px){.frontespizio{border-radius:0 0 var(--r) var(--r)}}
`
const css = (read('app.css').trimEnd() + FRONTESPIZIO).replace(/[^{}]*nav\.tabs[^{}]*\{[^{}]*\}/g, '').replace(/\/\*[^*]*\*\/\n@media[^{]*\{ :root:has\(\.cta\) main \{[^}]*\} \}\n?/, '')
if (css.includes('--tasto-sotto')) throw Error('app.css: resta lo spazio del tasto, che qui è in tasto.css')
if (css.includes('nav.tabs')) throw Error('app.css: resta stile della vecchia barra')
const chiaro = css
  .replace(/light-dark\(((?:[^(),]|\([^()]*\))+),(?:[^(),]|\([^()]*\))+\)/g, '$1')
  .replace('color-scheme:light dark', 'color-scheme:light')
if (/light-dark|scheme:dark\)/.test(chiaro)) throw Error('app.css: resta una regola solo per il tema scuro')

const oggi = new Date().toISOString().slice(0, 10)
// Una data futura senza prova ufficiale resta interna: non deve uscire nemmeno nel file dei dati, neppure tra le note.
const GIORNO = /20(2[7-9]|3\d)-\d\d-\d\d|\d°? (gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre) 20(2[7-9]|3\d)/i
const senzaDate = v => typeof v === 'string' ? v.split(/(?<=[.!?]) /).filter(x => !GIORNO.test(x)).join(' ') : Array.isArray(v) ? v.map(senzaDate) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'url' ? x : senzaDate(x)])) : v
const attesa = e => e.status === 'attesa' || e.status === 'annunciata' && e.end >= oggi
const pubblica = ({ lotto, da, ...e }) => attesa(e) ? { ...senzaDate({ ...e, toCheck: undefined, evidence: undefined, conflicts: undefined }), start: '', end: '', time: '', hours: null, sessions: null, status: 'attesa', sources: e.sources.map(({ says, ...f }) => f) } : e
const tutte = json('data/tutte.json').map(({ photos, ...t }) => ({ ...t, traditions: t.traditions.map(({ lotto, ...x }) => x), editions: t.editions.filter(e => !e.withdrawn).map(pubblica) }))

for (const e of tutte.flatMap(t => t.editions)) if (e.status === 'attesa' && JSON.stringify(senzaDate(e)) !== JSON.stringify(e)) throw Error(`data/tutte.json: ${e.id} contiene una data non ufficiale`)

// Ogni regione una volta sola: un doppione nei dati spezzerebbe in due la ricerca per luogo.
const territori = json('data/territori.json'), regioni = {}
for (const n of Object.values(territori).filter(n => n.tipo === 'regione')) {
  const prima = regioni[n.cc + n.nome] ??= n
  if (prima === n) continue
  if (n.dest) throw Error(`data/territori.json: ${n.id} è doppia e ha feste proprie`)
  for (const f of Object.values(territori)) if (f.padre === n.id) f.padre = prima.id
  delete territori[n.id]
  console.log(`Regione doppia unita: ${n.id} in ${prima.id}`)
}

rmSync(join(out, 'data'), { recursive: true, force: true })
rmSync(join(out, 'img'), { recursive: true, force: true })
mkdirSync(join(out, 'data'), { recursive: true })
save('app.js', app)
save('raccolte.js', raccolte)
save('community.js', community)
save('tema.js', tema)
save('motore.js', read('motore.js'))
save('ricerca.js', read('ricerca.js'))
save('app.css', `${css}\n@supports not (color:light-dark(#fff,#000)){\n${chiaro}\n.aspetto{display:none}\n}\n`)
save('data/tutte.json', JSON.stringify(tutte))
// Per Lens: nomi e date pubbliche delle feste. Le edizioni non ancora finite portano anche ciò che serve a confrontarle con la carta.
const ieri = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
const perLens = e => [e.start, e.end, ...((e.end || e.start) >= ieri ? [{ id: e.id, stato: e.state === 'annullata' ? 'annullata' : e.status, luogo: e.spot || '', ora: e.time || '', tappa: e.stop || '', fonte: e.sources?.[0]?.name || '', visto: e.checked || '' }] : [])]
save('lens/catalogo.json', JSON.stringify(tutte.map(t => [t.id, t.name, t.traditions.map(f => [f.id, f.name, f.kind, t.editions.filter(e => e.trad === f.id && e.start).map(perLens)])])))
// Escono soltanto le foto approvate nel registro dei diritti (diritti/): una foto nuova del prototipo resta fuori finché non vi entra.
const mancano = Object.keys(json('data/foto.json')).filter(k => !apri().usi.some(u => u.festa === k))
if (mancano.length) console.log(`Fuori dal registro dei diritti, quindi non pubblicate: ${mancano.join(', ')}`)
console.log(`${pubblicaFoto([join(src, 'img/foto'), join(src, '../photo-rights/foto')])} foto approvate nell’app`)
save('data/territori.json', JSON.stringify(territori))
for (const f of ['indice', 'mondo', 'civili', ...readdirSync(join(src, 'data')).filter(f => /^mappe-\w+\.json$/.test(f)).map(f => f.slice(0, -5))]) save(`data/${f}.json`, JSON.stringify(json(`data/${f}.json`)))
cpSync(join(src, 'img/mammuth.png'), join(out, 'img/mammuth.png'))
// Le posizioni per la ricerca a distanza (geo/) si generano a parte: qui si dice solo quali mancano. Un luogo senza posizione resta cercabile per nome.
const note = JSON.parse(readFileSync(join(out, 'geo/coordinate.json'), 'utf8')), senza = Object.values(territori).filter(n => n.dest && !note[n.id])
console.log(`${senza.length} destinazioni senza posizione: ${senza.map(n => n.nome).join(', ')}`)
console.log(`${tutte.length} destinazioni, ${tutte.flatMap(t => t.traditions).length} feste, ${tutte.flatMap(t => t.editions).length} edizioni`)
