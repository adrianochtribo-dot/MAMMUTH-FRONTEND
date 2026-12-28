// Cerca su Wikimedia Commons foto candidate. Uso: node diritti/cerca.mjs uscita.json "festa=parole da cercare" …
// Le candidate non entrano nel registro da sole: vanno guardate, scelte e poi approvate da una persona.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { chiedi, leggi } from './commons.mjs'
import { adesso, Diritti } from './registro.mjs'
const [uscita, ...cosa] = process.argv.slice(2), fatto = existsSync(uscita) ? JSON.parse(readFileSync(uscita, 'utf8')) : {}, salva = () => writeFileSync(uscita, JSON.stringify(fatto, null, 1)), pausa = () => new Promise(r => setTimeout(r, 20000))
for (const c of cosa) {
  const [festa, parole] = c.split('='); if (fatto[festa]?.[parole]) continue
  const { query } = await chiedi({ action: 'query', list: 'search', srnamespace: '6', srlimit: '20', srprop: 'size', srsearch: `filetype:bitmap filew:>1199 ${parole}` })
  ;(fatto[festa] ||= {})[parole] = query.search.map(x => x.title); salva(); console.log(festa, parole, query.search.length); await pausa()
}
const titoli = [...new Set(Object.entries(fatto).filter(([k]) => k !== 'schede').flatMap(([, v]) => Object.values(v).flat()))], mancano = titoli.filter(t => !fatto.schede?.[t])
const nuove = await leggi(mancano, adesso()); fatto.schede ||= {}
for (const [t, x] of Object.entries(nuove)) {
  const l = Diritti.licenza(x?.licenza), scarta = !x ? 'assente' : !l.tipo ? 'licenza non riconosciuta' : l.commerciale !== 'si' ? 'uso commerciale vietato' : l.modifiche === 'no' ? 'modifiche vietate' : !x.autore ? 'senza autore' : x.larghezza < x.altezza ? 'verticale' : x.avvisi.includes('persone') ? 'avviso sulle persone' : null
  fatto.schede[t] = scarta ? { scarta } : x
}
salva(); console.log(`${titoli.length} trovate, ${titoli.filter(t => !fatto.schede[t].scarta).length} ammissibili`)
