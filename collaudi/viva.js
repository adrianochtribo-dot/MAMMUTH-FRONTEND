// Uso: node collaudi/viva.js. Regole della locandina viva su un catalogo inventato, con la data di oggi fissa.
const L = global.Lettura = require('../public/mammuth/lens/lettura.js'), R = require('../public/mammuth/lens/regole.js'), oggi = '2026-12-28';
L.comuni([['Norma', 'LT', 41.58, 12.97, '059016']]); let n = 0, ko = 0; const t = (nome, ok, x = '') => { n++; if (!ok) { ko++; console.log('NO', nome, x); } };
const ed = (da, a = da, x = {}) => [da, a, { id: 'e' + da, stato: 'confermata', luogo: 'Piazza Roma', ora: '', tappa: '', fonte: 'Comune', visto: oggi, ...x }];
const caso = (date, edizioni, cambia = () => {}) => {
  const blocks = ['Sagra della Zucca', ...[].concat(date), 'Piazza Roma - Norma (LT)'].map((text, i) => ({ id: 'b' + i, type: 'text', text, confidence: .95, box: { page: 0, x: .1, y: i * .05, w: .8, h: i ? .02 : .06 } })), catalogo = [['norma', 'Norma', [['zucca', 'Sagra della Zucca', 'sagra', edizioni]]]];
  const r = R.valuta(R.scheda({ risultato: { rawOcr: { text: '', blocks }, structuredEvent: L.struttura(blocks), run: {} }, immagine: { sha256: null, width: 1, height: 1 }, posterId: 'p' }), { oggi, catalogo }); cambia(r.events[0]); return R.viva(r.events[0], catalogo, oggi);
};
const e = (nome, v, atteso, data) => t(nome, v?.caso === atteso && (data === undefined || (v.ora?.da ?? null) === data), JSON.stringify(v));
e('vecchia con nuova data', caso('12 Settembre 2025', [['2025-09-12', '2025-09-12'], ed('2027-09-12')]), 'passata', '2027-09-12');
e('vecchia senza nuova data', caso('12 Settembre 2025', [['2025-09-12', '2025-09-12']]), 'passata', null);
e('la prossima annullata non si propone', caso('12 Settembre 2025', [ed('2027-09-12', undefined, { stato: 'annullata' }), ed('2028-09-10')]), 'passata', '2028-09-10');
e('coincide', caso('12 Settembre 2027', [ed('2027-09-12')]), 'uguale'); e('giorno dentro una festa lunga', caso('12 Settembre 2027', [ed('2027-09-10', '2027-09-13')]), 'uguale');
e('spostata', caso('12 Settembre 2027', [ed('2027-09-19')]), 'diversa', '2027-09-19'); e('durata cambiata', caso('dal 10 al 12 Settembre 2027', [ed('2027-09-10', '2027-09-11')]), 'diversa');
e('orario cambiato', caso('12 Settembre 2027 ore 21', [ed('2027-09-12', undefined, { ora: '20:00' })]), 'diversa'); e('stesso orario', caso('12 Settembre 2027 ore 21', [ed('2027-09-12', undefined, { ora: '21:00' })]), 'uguale'); e('orario ignoto: nessuna differenza inventata', caso('12 Settembre 2027 ore 21', [ed('2027-09-12')]), 'uguale');
e('annullata', caso('12 Settembre 2027', [ed('2027-09-12', undefined, { stato: 'annullata' })]), 'annullata');
e('data che manca', caso('12 Settembre 2027', [['2025-09-12', '2025-09-12']]), 'nuova'); e('una tappa in più non smentisce le altre', caso('12 Settembre 2027', [ed('2027-09-19', undefined, { tappa: 'Borgo' })]), 'nuova'); e('due date nello stesso anno', caso('12 Settembre 2027', [ed('2027-09-19'), ed('2027-09-26')]), 'nuova');
e('senza anno, giorno noto', caso('Domenica 12 Settembre', [ed('2027-09-12')]), 'anno', '2027-09-12'); t('senza anno, giorno della settimana sbagliato', caso('Lunedì 12 Settembre', [ed('2027-09-12')]) === null); t('senza anno, data ignota', caso('13 Settembre', [ed('2027-09-12')]) === null);
e('anno nella riga sotto', caso(['Domenica 12 Settembre', '2027'], [ed('2027-09-12')]), 'uguale'); t('festa diversa', caso('12 Settembre 2027', [ed('2027-09-12')], x => x.duplicates[0].decision = 'different') === null);
console.log(`${n - ko} su ${n}`); process.exitCode = ko ? 1 : 0;
