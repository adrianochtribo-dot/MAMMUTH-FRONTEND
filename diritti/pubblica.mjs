// Dal registro ai dati dell'app: escono soltanto le foto approvate e attive, con etichetta e credito già pronti.
// Uso: node diritti/pubblica.mjs /cartella/delle/foto …   (ognuna contiene <nome>.webp e s/<nome>.webp)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { apri, Diritti, statoDi } from './registro.mjs'

export function perApp(r) {
  const out = {}
  for (const u of r.usi.filter(u => u.attiva)) {
    const { stato, motivi } = statoDi(r, u); if (!Diritti.pubblicabile(stato)) throw Error(`${u.festa}: foto attiva ma ${stato} (${motivi.join(', ')})`)
    const f = r.foto.find(f => f.id === u.foto)
    out[u.festa] = { src: `/mammuth/img/foto/${f.file}`, sm: `/mammuth/img/foto/s/${f.file}`, w: f.larghezza, h: f.altezza, alt: u.alt, caption: u.didascalia, ...(u.fuoco && { fuoco: u.fuoco }), author: f.autore, license: f.licenza, licenseUrl: f.licenza_url, page: f.url_originale, ...(stato === 'illustrativa' ? { place: true, ...(u.mostra === 'luogo' && { luogo: true }) } : u.anno_foto && { anno: u.anno_foto }) }
  }
  return out
}
export const trova = (da, d, f) => { const c = da.find(x => existsSync(join(x, d, f))); if (!c) throw Error(`Manca il file ${join(d, f)}`); return join(c, d, f) }
export function pubblica(da, r = apri()) {
  const pub = new URL('../public/mammuth/', import.meta.url).pathname, dati = perApp(r), file = [...new Set(Object.values(dati).map(p => p.src.split('/').pop()))]
  const copie = file.flatMap(f => ['', 's'].map(d => [trova(da, d, f), join(pub, 'img/foto', d, f)]))
  // Una foto non approvata non resta nemmeno come file raggiungibile.
  rmSync(join(pub, 'img/foto'), { recursive: true, force: true }); mkdirSync(join(pub, 'img/foto/s'), { recursive: true })
  for (const [a, b] of copie) cpSync(a, b)
  writeFileSync(join(pub, 'data/foto.json'), JSON.stringify(dati)); return file.length
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { if (!process.argv[2]) throw Error('Indica la cartella delle foto'); console.log(`${pubblica(process.argv.slice(2))} foto nell’app`) }
