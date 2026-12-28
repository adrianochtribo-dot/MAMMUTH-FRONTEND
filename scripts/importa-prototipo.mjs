// Copia nell'app il prototipo approvato e applica solo gli adattamenti che servono fuori da Claude.
// Uso: node scripts/importa-prototipo.mjs /percorso/prototipo-mammuth
// Se il prototipo cambia un testo che qui viene adattato, lo script si ferma: niente adattamenti persi in silenzio.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const src = process.argv[2]
if (!src) throw Error('Indica la cartella del prototipo')
const out = new URL('../public/mammuth/', import.meta.url).pathname
const read = f => readFileSync(join(src, f), 'utf8')
const json = f => JSON.parse(read(f))
const save = (f, text) => writeFileSync(join(out, f), text)

function adatta(file, cambi) {
  let text = read(file)
  for (const [da, a] of cambi) {
    if (text.split(da).length !== 2) throw Error(`${file}: atteso una volta sola «${da.slice(0, 70)}»`)
    text = text.replace(da, () => a)
  }
  if (/claude\.ai|prototipo/i.test(text)) throw Error(`${file}: resta un riferimento a Claude o al prototipo`)
  // Con la barra prima del frammento WhatsApp riconosce l'indirizzo intero.
  return text.replaceAll('${URL_APP}#', '${URL_APP}/#')
}

const app = adatta('app.js', [
  ["const URL_APP = 'https://claude.ai/artifact/3PmuqLcNP4Lb3onpEtaBr1';", 'const URL_APP = location.origin;'],
  // Un link mandato a un amico apre la pagina dell'evento, con titolo e foto propri, sulla data giusta.
  ['const link = e => `${URL_APP}#${page(e)}`;', 'const link = e => `${URL_APP}/scheda/${cardOf(e.terr, e.trad)}${e.start ? `#${page(e)}` : \'\'}`;'],
  ['load(`data/${f}.json`)', 'load(`/mammuth/data/${f}.json`)'],
  // Il claim di Mammuth, scelto da Leonardo: testo esatto.
  ['<div class="wrap"><h1>Le feste vere, dove nascono</h1>', '<div class="wrap"><p class="claim" lang="en">GLOBAL FOLK &amp; TRADITIONS - Where Communities Come Alive</p><h1>Le feste vere, dove nascono</h1>'],
  // Una comunità fuori dall'elenco delle fedi (porte, rioni, minoranze) si mostra con il suo nome.
  ['${FEDI[f.f]}', '${esc(FEDI[f.f] || f.f.replace(/^./, c => c.toUpperCase()))}'],
  ['. Proposta inserita nel prototipo.</p>', '.</p>'],
  ['<p>Modifica inserita nel prototipo, non è una comunicazione dell’organizzatore.</p>', ''],
  ['La posizione si sceglie dall’elenco: quella automatica non è disponibile in questo prototipo. Non inserire dati personali.', 'Si apre WhatsApp con il testo pronto: lo invii tu. Non inserire dati personali.'],
  ['>Invia modifica</button></div><p class="note">', '>Invia modifica</button></div><p class="note">Si apre WhatsApp con il testo pronto: lo invii tu. '],
  ['>Invia proposta</button></div><p class="note">', '>Invia proposta</button></div><p class="note">Si apre WhatsApp con il testo pronto: lo invii tu. '],
  ['<p style="margin-top:8px">Fotografala. Mammuth legge data e luogo, tu controlli, la redazione verifica.</p><div class="row"><a class="btn" id="toposter" href="#locandina">Fotografa locandina</a></div>', '<p style="margin-top:8px">Mandala su WhatsApp. La redazione controlla data e luogo prima di pubblicare.</p><div class="row"><a class="btn" id="toposter" target="_blank" rel="noopener" href="${Sito.locandina}">Manda la locandina</a><a class="btn alt" href="/presidia">Diventa Sentinella</a></div>'],
  ['<section><h2>Aggiornamenti dal territorio</h2><p style="margin-top:8px">${syncLine()}</p><div class="row"><a class="btn alt" id="toverify" href="#verifica">Segnalazioni da verificare (${S.reports.filter(r => r.status === \'da verificare\').length})</a></div></section>', ''],
])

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
const css = read('app.css')
const chiaro = css
  .replace(/light-dark\(((?:[^(),]|\([^()]*\))+),(?:[^(),]|\([^()]*\))+\)/g, '$1')
  .replace('color-scheme:light dark', 'color-scheme:light')
if (/light-dark|scheme:dark\)/.test(chiaro)) throw Error('app.css: resta una regola solo per il tema scuro')

const foto = o => Object.fromEntries(Object.entries(o).map(([k, p]) => [k, { ...p, src: '/mammuth/' + p.src, ...(p.sm && { sm: '/mammuth/' + p.sm }) }]))
const oggi = new Date().toISOString().slice(0, 10)
// Una data futura senza prova ufficiale resta interna: non deve uscire nemmeno nel file dei dati.
const pubblica = e => e.status === 'annunciata' && e.end >= oggi ? { ...e, start: '', end: '', time: '', hours: null, sessions: null, status: 'attesa' } : e
const tutte = json('data/tutte.json').map(t => ({ ...t, ...(t.photos && { photos: foto(t.photos) }), editions: t.editions.filter(e => !e.withdrawn).map(pubblica) }))

rmSync(join(out, 'data'), { recursive: true, force: true })
rmSync(join(out, 'img'), { recursive: true, force: true })
mkdirSync(join(out, 'data'), { recursive: true })
save('app.js', app)
save('raccolte.js', raccolte)
save('community.js', community)
save('tema.js', tema)
save('motore.js', read('motore.js'))
save('app.css', `${css}\n@supports not (color:light-dark(#fff,#000)){\n${chiaro}\n.aspetto{display:none}\n}\n`)
save('data/tutte.json', JSON.stringify(tutte))
save('data/foto.json', JSON.stringify(foto(json('data/foto.json'))))
for (const f of ['indice', 'mondo', 'civili', 'territori']) save(`data/${f}.json`, JSON.stringify(json(`data/${f}.json`)))
cpSync(join(src, 'img/mammuth.png'), join(out, 'img/mammuth.png'))
for (const dir of ['img/foto', 'img/foto/s']) {
  for (const f of readdirSync(join(src, dir)).filter(f => f.endsWith('.webp'))) cpSync(join(src, dir, f), join(out, dir, f))
}
console.log(`${tutte.length} destinazioni, ${tutte.flatMap(t => t.traditions).length} feste, ${tutte.flatMap(t => t.editions).length} edizioni`)
