// Prepara la coda di approvazione, una pagina privata fuori dall'app. Uso: node diritti/coda.mjs /cartella/delle/foto /cartella/di/uscita
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { apri } from './registro.mjs'
const [da, a] = process.argv.slice(2), r = apri(), nomi = {}
for (const t of JSON.parse(readFileSync(new URL('../public/mammuth/data/tutte.json', import.meta.url), 'utf8'))) for (const x of t.traditions) nomi[`${t.id}/${x.id}`] = [x.name, t.name]
mkdirSync(a, { recursive: true })
// Le immagini viaggiano in pochi pacchi: le miniature subito, le grandi a gruppi di sei quando se ne apre una.
const pacco = (nome, l, d) => writeFileSync(join(a, nome), JSON.stringify(Object.fromEntries(l.map(f => [f.id, 'data:image/webp;base64,' + readFileSync(join(da, d, f.file), 'base64')]))))
for (let i = 0; i < r.foto.length; i += 24) pacco(`mini-${i / 24}.json`, r.foto.slice(i, i + 24), 's')
for (let i = 0; i < r.foto.length; i += 6) pacco(`foto-${i / 6}.json`, r.foto.slice(i, i + 6), '')
writeFileSync(join(a, 'dati.json'), JSON.stringify(r.usi.map(u => { const n = r.foto.findIndex(f => f.id === u.foto); return { festa: u.festa, nome: nomi[u.festa]?.[0] || u.festa, luogo: nomi[u.festa]?.[1] || '', mini: Math.floor(n / 24), pacco: Math.floor(n / 6), uso: { mostra: u.mostra, anno_foto: u.anno_foto, alt: u.alt, didascalia: u.didascalia, sostituta: !!u.sostituta }, foto: r.foto[n] } })))
for (const f of ['index.html', 'coda.js', 'coda.css']) cpSync(new URL('./coda/' + f, import.meta.url), join(a, f))
cpSync(new URL('./regole.js', import.meta.url), join(a, 'regole.js'))
console.log(`${r.usi.length} foto nella coda`)
