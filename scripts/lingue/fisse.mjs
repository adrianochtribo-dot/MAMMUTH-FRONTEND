// Cerca scritte rimaste nel codice invece che nei pacchetti: ogni stringa, pezzo di modello o testo JSX che sembra una frase o un'etichetta.
import { readFileSync, readdirSync } from 'node:fs'
import ts from 'typescript'
const radice = new URL('../../', import.meta.url).pathname
const file = d => readdirSync(radice + d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? (/lingue|data|ocr|foto/.test(f.name) ? [] : file(`${d}/${f.name}`)) : /\.(js|tsx?)$/.test(f.name) && !/min\.js|lingua\.js/.test(f.name) ? [`${d}/${f.name}`] : [])
export function fisse() {
  const out = []
  for (const f of [...file('public/mammuth'), ...file('app'), ...file('components')]) {
    const src = readFileSync(radice + f, 'utf8'), sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, /x$/.test(f) ? ts.ScriptKind.TSX : ts.ScriptKind.JS)
    const va = n => {
      let s = null
      if (ts.isStringLiteralLike(n) || n.kind === ts.SyntaxKind.TemplateHead || n.kind === ts.SyntaxKind.TemplateMiddle || n.kind === ts.SyntaxKind.TemplateTail || ts.isJsxText(n)) s = n.text
      if (s) {
        // Resta il testo fra i tag e il valore degli attributi che si leggono o si ascoltano.
        const letti = [...s.matchAll(/(?:aria-label|alt|placeholder|title)="([^"]*)"/g)].map(m => m[1]), nudo = [s.replace(/<[^>]*>?/g, '\n').replace(/^[^<>]*>/, '\n').replace(/&\w+;/g, ' '), ...letti].join('\n')
        for (const r of nudo.split('\n')) if (/[A-ZÀ-Ý][a-zà-ÿ]{2,}|[a-zà-ÿ]{3,} [a-zà-ÿ]{2,}|[àèéìòù]/.test(r)) out.push({ f, riga: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1, s: r.trim() })
      }
      n.forEachChild(va)
    }
    va(sf)
  }
  return out
}
if (process.argv[1]?.endsWith('fisse.mjs')) { const l = fisse(); console.log(l.map(x => `${x.f}:${x.riga} ${x.s.slice(0, 150)}`).join('\n') + '\n' + l.length) }
