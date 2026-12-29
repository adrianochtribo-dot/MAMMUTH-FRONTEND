// Uso: node collaudi/date.js. Date stampate: periodi, date staccate, numeri che non sono giorni. Con il sito acceso su 3100 legge anche una foto storta con la data su fascia colorata.
const L = require('../public/mammuth/lens/lettura.js'); let n = 0, ko = 0; const t = (nome, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { ko++; console.log('NO', nome, JSON.stringify(a)); } };
for (const [x, ...v] of [
  ['28-29-30-31 OTTOBRE 1 NOVEMBRE 2027', ['2027-10-28', '2027-11-01']], ['12-14 agosto 2027', ['2027-08-12', '2027-08-14']], ['dal 12 al 14 agosto 2027', ['2027-08-12', '2027-08-14']], ['2, 3 e 4 luglio 2027', ['2027-07-02', '2027-07-04']],
  ['sabato 3 e domenica 4 aprile 2027', ['2027-04-03', '2027-04-04']], ['12, 19 e 26 agosto 2027', ['2027-08-12', null], ['2027-08-19', null], ['2027-08-26', null]], ['sabato 5 e domenica 13 giugno 2027', ['2027-06-05', null], ['2027-06-13', null]],
  ['dal 30 dicembre al 6 gennaio 2027', ['2026-12-30', '2027-01-06']], ['ore 12, 14 agosto 2027', ['2027-08-14', null]], ['ore 17.30, 5 maggio 2027', ['2027-05-05', null]], ['Via Roma 12, 14 agosto 2027', ['2027-08-14', null]], ['Domenica 17 Gennaio', [null, null]], ['31 febbraio 2027', [null, null]]
]) t(x, L.date(x).map(d => [d.value, d.fine]), v);
const righe = l => l.map((text, i) => ({ id: 'b' + i, text, confidence: .95, box: { page: 0, x: .1, y: i * .08, w: .8, h: i ? .02 : .06 } })), ev = L.struttura(righe(['Sagra della Trota', '12, 19 e 26 agosto 2027', 'Bassiano (LT)'])).events;
t('date staccate: appuntamenti collegati, nessun periodo inventato', ev.map(e => [e.parentKey, e.startDate.value, e.endDate.value]), [[null, '2027-08-12', null], ['evento', '2027-08-19', null], ['evento', '2027-08-26', null]]);
t('periodo su due righe', L.struttura(righe(['Festa del Vino', 'dal 29 gennaio', 'al 30 aprile 2027', 'Velletri (RM)'])).events.map(e => [e.startDate.value, e.endDate.value]), [['2027-01-29', '2027-04-30']]);
(async () => {
  const B = 'http://localhost:3100'; if (await fetch(B).then(r => r.ok, () => false)) {
    const b = await require('playwright').chromium.launch(), p = await b.newPage({ locale: 'it-IT' }); await p.goto(B + '/lens'); await p.waitForSelector('[data-schermo=inizio] .apre'); let max = 0, indietro = 0; await p.exposeFunction('visto', v => { if (v < max) indietro++; max = Math.max(max, v); });
    await p.evaluate(() => { let u = null; setInterval(() => { const v = document.querySelector('.lettore progress')?.value; if (v && v !== u) visto(u = v); }, 60); }); await p.setInputFiles('.lettore input[type=file]', __dirname + '/locandine/storta.jpg'); await p.waitForSelector('.lettore[data-schermo=esito] h1', { timeout: 90000 }); const x = await p.textContent('.lettore');
    t('foto storta, data su fascia colorata', [/Sagra delle Castagne/i.test(x), /18 ottobre 2026/i.test(x), /Norma/.test(x)], [true, true, true]); t('la barra non torna indietro', indietro, 0); await b.close();
  } else console.log('sito spento: foto non provata');
  console.log(`${n - ko} su ${n}`); process.exit(ko ? 1 : 0);
})();
