// Dal registro ai dati dell'app: escono soltanto le foto approvate e attive, con etichetta e credito già pronti.
// Uso: node diritti/pubblica.mjs /cartella/delle/foto   (contiene <nome>.webp e s/<nome>.webp)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { apri, Diritti, statoDi } from './registro.mjs'

export function perApp(r) {
  const out = {}
  for (const u of r.usi.filter(u => u.attiva)) {
    const { stato, motivi } = statoDi(r, u); if (!Diritti.pubblicabile(stato)) throw Error(`${u.festa}: foto attiva ma ${stato} (${motivi.join(', ')})`)
    const f = r.foto.find(f => f.id === u.foto), e = Diritti.etichetta(u)
    out[u.festa] = { src: `/mammuth/img/foto/${f.file}`, sm: `/mammuth/img/foto/s/${f.file}`, w: f.larghezza, h: f.altezza, alt: u.alt, caption: u.didascalia, author: f.autore, license: f.licenza, licenseUrl: f.licenza_url, page: f.url_originale, tag: e.lunga, tagBreve: e.breve, ...(stato === 'illustrativa' && { place: true }) }
  }
  return out
}
export function pubblica(da, r = apri()) {
  const pub = new URL('../public/mammuth/', import.meta.url).pathname, dati = perApp(r), file = [...new Set(Object.values(dati).map(p => p.src.split('/').pop()))]
  for (const f of file) for (const d of ['', 's']) if (!existsSync(join(da, d, f))) throw Error(`Manca il file ${join(d, f)}`)
  // Una foto non approvata non resta nemmeno come file raggiungibile.
  rmSync(join(pub, 'img/foto'), { recursive: true, force: true }); mkdirSync(join(pub, 'img/foto/s'), { recursive: true })
  for (const f of file) for (const d of ['', 's']) cpSync(join(da, d, f), join(pub, 'img/foto', d, f))
  writeFileSync(join(pub, 'data/foto.json'), JSON.stringify(dati)); return file.length
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { if (!process.argv[2]) throw Error('Indica la cartella delle foto'); console.log(`${pubblica(process.argv[2])} foto nell’app`) }
