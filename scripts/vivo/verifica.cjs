// Solo nelle prove su Vercel: durante la costruzione passa dall'archivio vero con una festa finta, poi cancella tutto. Non stampa mai l'indirizzo dell'archivio.
const fs = require('fs'), path = require('path')
if (process.env.VERCEL_ENV !== 'preview') process.exit(0)
const ts = require('typescript'), { neon } = require('@neondatabase/serverless')
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2022', esModuleInterop: true } }).outputText, f)
const url = process.env.DATABASE_URL || process.env.STORAGE_DATABASE_URL, no = m => { console.error('posti e avvisi:', m); process.exit(1) }
if (!url) no('manca l’archivio')
const L = Object.fromEntries(['it', 'en', 'ko'].map(l => { const j = JSON.parse(fs.readFileSync(path.join(__dirname, `../../lingue/${l}.json`))); return [l, Object.fromEntries(['orario', 'rinvio', 'annullo', 'programma'].map(x => [x, j['vivo.t-' + x]]))] }))
;(async () => {
  const s = neon(url), sql = (t, v) => s.query(t, v), ed = 'collaudo-costruzione', fine = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), arrivi = []
  const { vivo } = require('../../lib/vivo/motore.ts'), v = vivo({ sql, manda: async (i, d) => { arrivi.push(d); return 'ok' }, testi: L }), fa = c => v.agisci({ ed, ...c })
  const pulisci = async () => { for (const t of ['codici', 'posti', 'avvisi', 'iscritti']) await sql(`delete from vivo_${t} where ed = $1`, [ed]) }
  await v.leggi(ed); await pulisci()
  try {
    const { codice } = await fa({ azione: 'codice', fine, ente: 'Collaudo' })
    const p = await fa({ azione: 'posti', codice, voce: 'tavola', liberi: 4, totale: 9 }); if (p.posti?.[0]?.liberi !== 4) throw Error('posti')
    const i = await fa({ azione: 'segui', fine, lingua: 'it', iscrizione: { endpoint: 'https://web.push.apple.com/collaudo', p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } }); if (!i.segue) throw Error('segui')
    const a = await fa({ azione: 'avviso', codice, tipo: 'orario', testo: 'Prova', festa: 'Collaudo' }); if (a.arrivati !== 1 || arrivi.length !== 1 || a.avvisi.length !== 1) throw Error('avviso')
    if ((await fa({ azione: 'avviso', codice, tipo: 'orario', testo: 'Prova', festa: 'Collaudo' })).errore !== 'troppi') throw Error('doppio')
  } finally { await pulisci() }
  if ((await v.leggi(ed)).posti.length) throw Error('pulizia')
  console.log('posti e avvisi: archivio provato')
})().catch(e => no(String(e.message || 'errore').replace(/postgres\S+/g, '***').slice(0, 120)))
