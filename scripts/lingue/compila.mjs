// Costruisce i pacchetti lingua e si ferma se manca qualcosa. Uso: node scripts/lingue/compila.mjs [--controlla]
// Fonti: lingue/it.json (originale), lingue/<lingua>.json (interfaccia), lingue/contenuti/ (feste e luoghi: memoria, frasi con date, nomi propri; le regole stanno in regole.mjs).
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { originali } from './contenuti.mjs'
import { traduttore } from './traduci.mjs'
import { fisse } from './fisse.mjs'
const require = createRequire(import.meta.url), radice = new URL('../../', import.meta.url).pathname, fuori = radice + 'public/mammuth/lingue/'
const Lingua = require(radice + 'public/mammuth/lingua.js'), json = f => JSON.parse(readFileSync(radice + f, 'utf8'))
const it = json('lingue/it.json'), errori = [], LATINA = new Set(['en']), rapporto = {}
const argomenti = (s, out = new Set()) => { const va = l => l.forEach(x => { if (x.nome) out.add(x.nome); if (x.casi) Object.values(x.casi).forEach(va) }); va(Lingua.leggi(s)); return [...out].sort().join() }
const marcatura = s => (s.match(/<\/?[a-z][^>]*>/g) || []).sort().join('')
// 1. Ogni chiave usata nel codice esiste, e ogni chiave esistente è usata.
const file = d => readdirSync(radice + d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? file(`${d}/${f.name}`) : /\.(js|tsx?)$/.test(f.name) && !/min\.js|ocr/.test(f.name) ? [`${d}/${f.name}`] : [])
const codice = [...file('public/mammuth').filter(f => !f.includes('/lingue/')), ...file('app'), ...file('components')].map(f => readFileSync(radice + f, 'utf8')).join('\n')
for (const m of codice.matchAll(/\b(?:_tl?|T|testo|etichetta)\('([\w.-]+)'/g)) if (!(m[1] in it)) errori.push(`chiave senza testo: ${m[1]}`)
for (const k in it) if (!codice.includes(k)) errori.push(`chiave non usata: ${k}`)
// 2. Ogni lingua ha tutte le chiavi, gli stessi argomenti, la stessa marcatura e nessun testo italiano dimenticato.
const orig = originali(radice), traduci = traduttore(radice)
mkdirSync(fuori, { recursive: true })
const scrivi = (c, tipo, x) => { if (!process.argv.includes('--controlla')) writeFileSync(`${fuori}${c}${tipo}.js`, `Lingua.${tipo ? 'dati' : 'testi'}(${JSON.stringify(c)},${JSON.stringify(x)});\n`) }
scrivi('it', '', it)
const manifesto = (c, x) => ({ id: '/', name: x['titolo.home'], short_name: 'Mammuth', description: x['titolo.descrizione'], lang: c, start_url: '/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff',
  icons: [['192', 'any'], ['512', 'any'], ['512', 'maskable']].map(([n, p]) => ({ src: `/icone/icona-${n}${p === 'maskable' ? '-ritagliabile' : ''}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: p })),
  shortcuts: [['manifesto.cerca', '/#cerca'], ['titolo.lens', '/lens'], ['manifesto.calendario', '/#calendario'], ['manifesto.mappa', '/#mappa']].map(([k, url]) => ({ name: x[k], url })) })
const UGUALI = new Set(existsSync(radice + 'lingue/uguali.json') ? json('lingue/uguali.json') : [])
for (const f of readdirSync(radice + 'lingue').filter(f => /^[a-z]{2}(-\w+)?\.json$/.test(f) && f !== 'it.json')) {
  const c = f.slice(0, -5), x = json('lingue/' + f)
  for (const k in it) { const v = x[k]; if (!v) { errori.push(`${c}: manca ${k}`); continue }
    if (argomenti(v) !== argomenti(it[k])) errori.push(`${c}: argomenti diversi in ${k}`)
    if (marcatura(v) !== marcatura(it[k])) errori.push(`${c}: marcatura diversa in ${k}`)
    if (v === it[k] && /\p{L}{3}/u.test(v.replace(/\{[^}]*\}/g, '')) && !UGUALI.has(k)) errori.push(`${c}: uguale all'italiano ${k} = ${v}`) }
  for (const k in x) if (!(k in it)) errori.push(`${c}: chiave in più ${k}`)
  scrivi(c, '', x)
  if (!process.argv.includes('--controlla')) writeFileSync(`${fuori}${c}.webmanifest`, JSON.stringify(manifesto(c, x)))
  const usati = {}, manca = [], come = {}, righe = []
  for (const [testo, dove] of orig) { const r = traduci(testo, c, dove); if (!r) { manca.push(`${dove}: ${testo.slice(0, 80)}`); continue }
    if (r.t !== testo) usati[Lingua.impronta(testo)] = r.t
    else if (r.come !== 'nome originale' && r.come !== 'memoria') r.come = 'nome originale'
    come[r.come] = (come[r.come] || 0) + 1; righe.push([dove, testo, r.t, r.come].map(x => String(x).replace(/[\t\n]/g, ' ')).join('\t')) }
  rapporto[c] = { interfaccia: Object.keys(x).length, contenuti: orig.size - manca.length, mancanti: manca.length, come }
  // Foglio per la rilettura umana: campo, originale, traduzione, da dove viene. Le correzioni si scrivono in lingue/contenuti/memoria.json con "riletta": ["ko"].
  if (process.argv.includes('--revisione')) writeFileSync(`${radice}lingue/revisione-${c}.tsv`, 'campo\toriginale\ttraduzione\tprovenienza\n' + righe.join('\n') + '\n')
  if (manca.length) errori.push(`${c}: ${manca.length} contenuti senza traduzione, per esempio ${manca[0]}`)
  scrivi(c, '-contenuti', usati)
}
// 3. Lingua di prova da destra a sinistra: serve ai collaudi, non compare nel selettore.
const specchio = s => { const va = l => l.map(p => typeof p === 'string' ? p.replace(/<[^>]*>|&\w+;|\p{L}+/gu, w => /^[<&]/.test(w) ? w : 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.repeat(2).slice(w.length % 20, w.length % 20 + w.length)) : p.cancelletto ? '#' : p.tipo ? `{${p.nome}, ${p.tipo}, ${Object.entries(p.casi).map(([k, v]) => `${k} {${va(v)}}`).join(' ')}}` : `{${p.nome}}`).join(''); return va(Lingua.leggi(s)) }
scrivi('ar-XB', '', Object.fromEntries(Object.entries(it).map(([k, v]) => [k, specchio(v)])))
scrivi('ar-XB', '-contenuti', Object.fromEntries([...orig.keys()].map(s => [Lingua.impronta(s), specchio(s)])))
// 4. Nessuna scritta nuova dentro il codice. Quelle ammesse sono codici, nomi propri e parole che servono a leggere le locandine e a cercare.
const ammesse = new Set(json('lingue/fisse-ammesse.json'))
for (const x of fisse()) if (!ammesse.has(x.s)) errori.push(`scritta fissa in ${x.f}:${x.riga} «${x.s.slice(0, 90)}»`)
console.log(JSON.stringify({ originali: Object.keys(it).length, testi: orig.size, lingue: rapporto }, null, 1))
if (errori.length) { console.error(errori.slice(0, 60).join('\n') + (errori.length > 60 ? `\n… e altri ${errori.length - 60}` : '')); process.exit(1) }
