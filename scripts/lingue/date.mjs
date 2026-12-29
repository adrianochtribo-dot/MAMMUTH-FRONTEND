// Le date scritte dentro una frase italiana: si tolgono (§), si traduce la frase,
// si rimettono nella forma della lingua. Così il giorno non si riscrive mai a mano.
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const GG = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']
const GEN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const GKO = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일']
const m = MESI.join('|'), g = GG.join('|')
const G = '\\d{1,2}(?:º|°)?'
const RE = new RegExp([
  `[Dd]al(?:l’| )(${G})(?: (${m}))?(?: (\\d{4}))? al(?:l’| )(${G}) (${m})(?: (\\d{4}))?`,
  `(?:\\b[Dd]a )?(?:(${g}) )?(${G}(?:, ${G})*(?: e ${G})?) (${m})(?: (\\d{4}))?`,
  `(\\d{4})-(\\d\\d)-(\\d\\d)`,
].join('|'), 'g')
const n = x => Number(String(x).replace(/\D/g, ''))
export function togli(s) {
  const date = []
  const t = s.replace(RE, (...a) => { date.push(a.slice(1, 14)); return '§' })
  return { t, date }
}
export function scrivi(a, c) {
  const [g1, m1, y1, g2, m2, y2, gg, gl, mm, yy, Y, M, D] = a
  const en = c === 'en'
  const anno = (y, cosa) => y ? (en ? `${cosa} ${y}` : `${y}년 ${cosa}`) : cosa
  if (g1) {
    const i2 = MESI.indexOf(m2), i1 = m1 ? MESI.indexOf(m1) : i2
    if (en) return `${n(g1)}${m1 ? ' ' + EN[i1] : ''}${y1 ? ' ' + y1 : ''}${m1 ? ' – ' : '–'}${n(g2)} ${EN[i2]}${y2 ? ' ' + y2 : ''}`
    const a1 = y1 || y2
    return `${a1 ? a1 + '년 ' : ''}${i1 + 1}월 ${n(g1)}일~${y1 && y2 && y1 !== y2 ? y2 + '년 ' : ''}${m1 ? i2 + 1 + '월 ' : ''}${n(g2)}일`
  }
  if (gl) {
    const i = MESI.indexOf(mm), l = gl.split(/, | e /).map(n), w = GG.indexOf(gg)
    if (en) return anno(yy, `${gg ? GEN[w] + ' ' : ''}${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]} ${EN[i]}`)
    return anno(yy, `${i + 1}월 ${l.map(x => x + '일').join(', ')}${gg ? ' ' + GKO[w] : ''}`)
  }
  return en ? `${n(D)} ${EN[n(M) - 1]} ${Y}` : `${Y}년 ${n(M)}월 ${n(D)}일`
}
export const metti = (t, date, c) => { let i = 0; return t.replace(/§(\d)?/g, (_, k) => scrivi(date[k ? k - 1 : i++], c)) }
