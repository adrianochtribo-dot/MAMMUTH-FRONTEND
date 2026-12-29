// Il registro dei diritti: legge, controlla e scrive diritti/registro.json. Tabelle e nomi sono quelli previsti per l'archivio BORGOVIA.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
export const Diritti = createRequire(import.meta.url)('./regole.js')
const FILE = new URL('./registro.json', import.meta.url)
export const adesso = () => new Date().toISOString().slice(0, 19) + 'Z'
export const apri = () => controlla(JSON.parse(readFileSync(FILE, 'utf8')))
export function controlla(r) { const e = Diritti.errori(r); if (e.length) throw Error('Registro non valido:\n' + e.join('\n')); return r }
// Una riga per voce: le modifiche si leggono bene nella storia del repository.
export const salva = r => writeFileSync(FILE, `{\n${Object.entries(controlla(r)).map(([k, l]) => `"${k}": [\n${l.map(x => JSON.stringify(x)).join(',\n')}\n]`).join(',\n')}\n}\n`)
export const annota = (r, foto, passo, dettaglio) => r.storia.push({ foto, passo, dettaglio, quando: adesso() })
export const statoDi = (r, u) => Diritti.valuta(r.foto.find(f => f.id === u.foto), u)
