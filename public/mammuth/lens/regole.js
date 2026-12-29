/* Sul server e nei collaudi senza pagina i testi sono in italiano. */
if (typeof module !== 'undefined' && typeof Lingua === 'undefined') { const L = require('../lingua.js'); L.testi('it', require('../../../lingue/it.json')); globalThis.Lingua = L; globalThis._t = L.t; globalThis._tl = L.tl; }
/* Dalla lettura alla scheda (schema 1.0.1). Aggancia ogni valore alla sua zona, applica le regole, calcola gli avvisi.
   Nessuna rete e nessuna pagina: le stesse funzioni girano nelle prove e, domani, sul server. */
const Regole = (() => {
  const L = typeof Lettura !== 'undefined' ? Lettura : require('./lettura.js'), SOGLIA = .88, plain = L.plain;
  const CAMPI = ['title', 'subtitle', 'description', 'eventType', 'startDate', 'startTime', 'endDate', 'endTime', 'venue', 'addressRaw', 'city', 'province', 'postalCode'];
  const LISTE = ['phones', 'emails', 'websites', 'socials'];
  const CATEGORIE = { sagra: 'sagra', festa: 'festa', palio: 'rievocazione', rievocazione: 'rievocazione', carnevale: 'carnevale', processione: 'festa religiosa', mercatino: 'mercatino', fiera: 'fiera' };
  // Il tipo si salva con la parola della locandina e si mostra nella lingua di chi legge. Se la persona lo scrive nella sua lingua, torna la parola italiana del catalogo.
  const TIPO = { sagra: _tl('lens.tipo-sagra'), palio: _tl('lens.tipo-palio'), carnevale: _tl('lens.tipo-carnevale'), rievocazione: _tl('lens.tipo-rievocazione'), processione: _tl('lens.tipo-processione'), mercatino: _tl('lens.tipo-mercatino'), mostra: _tl('lens.tipo-mostra'), concerto: _tl('lens.tipo-concerto'), opera: _tl('lens.tipo-opera'), spettacolo: _tl('lens.tipo-spettacolo'), festival: _tl('lens.tipo-festival'), fiera: _tl('lens.tipo-fiera'), festa: _tl('lens.tipo-festa') };
  const tipoDetto = v => { const n = TIPO[plain(v || '')]; return n ? String(n) : v; }, tipoDa = v => Object.keys(TIPO).find(x => plain(String(TIPO[x])) === plain(v)) || v;
  const FUORI = 'fuori catalogo', DENTRO = 'tradizione';
  const vuoto = () => ({ raw: null, value: null, confidence: null, boxes: [], origin: null, state: 'absent' });
  const chiaro = s => plain(s).replace(/[^\p{L}\p{N}]+/gu, '');

  // Cerca un valore nel testo letto. Se non c'è, il valore viene scartato: nessun motore può aggiungere parole alla locandina.
  function indice(blocks) { let t = ''; const m = []; for (const b of blocks) for (const [w] of b.text.matchAll(/\S+/g)) { const c = chiaro(w); for (let i = 0; i < c.length; i++) m.push(b); t += c; } return { t, m, blocks }; }
  const coppie = s => { const o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
  const simile = (a, b) => { const x = coppie(a), y = coppie(b); if (!x.size || !y.size) return a === b ? 1 : 0; let n = 0; for (const k of x) if (y.has(k)) n++; return 2 * n / (x.size + y.size); };
  function trova(raw, ix) {
    const q = chiaro(raw); if (!q) return null; const at = ix.t.indexOf(q);
    if (at >= 0) { const bs = [...new Set(ix.m.slice(at, at + q.length))]; return { confidence: Math.min(...bs.map(b => b.confidence ?? 0)), boxes: bs.map(b => zona(b, raw)) }; }
    let top = null; for (const b of ix.blocks) { const v = simile(q, chiaro(b.text)); if (v >= .8 && v > (top?.v || 0)) top = { v, b }; }
    return top && { confidence: Math.min(top.v, top.b.confidence ?? 0) * .9, boxes: [zona(top.b, raw)] };
  }
  // Dentro una riga lunga la zona si restringe in proporzione ai caratteri: indicazione visiva, non misura.
  function zona(b, raw) { const i = plain(b.text).indexOf(plain(raw)), n = b.text.length, k = i < 0 || raw.length > n * .7 ? [0, 1] : [i / n, raw.length / n], u = x => Math.max(0, Math.min(1, x)), x = u(b.box.x + b.box.w * k[0]); return { page: b.box.page, x, y: u(b.box.y), w: Math.min(1 - x, u(b.box.w * k[1])), h: Math.min(1 - u(b.box.y), u(b.box.h)), blockId: b.id }; }

  const prezzo = r => { const n = [...r.matchAll(/\d+(?:[.,]\d{1,2})?(?=\s*(?:€|euro))|(?<=€\s*)\d+(?:[.,]\d{1,2})?/gi)].map(m => +m[0].replace(',', '.')); return n.length ? { min: Math.min(...n), max: Math.max(...n), currency: 'EUR', note: r } : null; };
  function giorni(r) { if (!r.from || !r.until || !r.byDay.length || r.from > r.until) return []; const o = []; for (let d = r.from; d <= r.until && o.length < 400; d = L.piu(d, 1)) if (r.byDay.includes(L.giorno(d)) && !r.exceptDates.includes(d)) o.push(d); return o; }

  function scheda({ risultato, immagine, qr = [], posterId }) {
    const blocks = risultato.rawOcr.blocks.map(b => ({ ...b, box: { ...b.box, x: Math.max(0, Math.min(1, b.box.x)), y: Math.max(0, Math.min(1, b.box.y)), w: Math.min(1, b.box.w), h: Math.min(1, b.box.h), blockId: b.id } })), ix = indice(blocks), scartati = [];
    const campo = (c, nome, fn = x => x) => { if (!c || c.raw === null || c.raw === undefined) return vuoto(); const z = trova(c.raw, ix); if (!z) { scartati.push({ nome, raw: c.raw }); return vuoto(); } const v = fn(c.value); return { raw: c.raw, value: v ?? null, confidence: +z.confidence.toFixed(3), boxes: z.boxes, origin: 'poster', state: z.confidence >= SOGLIA ? 'read' : 'uncertain' }; };
    const da = (raw, nome, fn) => campo(raw ? { raw, value: raw } : null, nome, fn), pieno = f => f.raw !== null;
    const src = risultato.structuredEvent?.events?.length ? risultato.structuredEvent.events : [L.evento('evento')], id = k => 'e-' + k;
    const events = src.map(e => {
      const o = { id: id(e.key), parentId: e.parentKey ? id(e.parentKey) : null, relation: e.parentKey ? 'sub_event' : 'root', status: 'draft' };
      for (const k of CAMPI) o[k] = campo(e[k], k);
      const ruolo = (t, sost) => { const p = plain(t || ''); return !sost ? 'organizer' : /patrocinio/.test(p) ? 'patron' : /sponsor/.test(p) ? 'sponsor' : /contributo|sostegno/.test(p) ? 'contributor' : 'unknown'; };
      const parti = (l, s) => l.map(p => ({ name: da(p.name, s ? 'supporters' : 'organizers'), role: ruolo(p.roleRaw, s), roleRaw: p.roleRaw || null })).filter(p => pieno(p.name));
      Object.assign(o, { categories: CATEGORIE[o.eventType.value] ? [CATEGORIE[o.eventType.value]] : [], timezone: { value: null, source: null }, geocoding: null, duplicates: [], warnings: [],
        recurrences: e.recurrences.map(r => { const z = trova(r.raw, ix), x = { raw: r.raw, freq: r.byDay.length === 7 ? 'DAILY' : r.byDay.length ? 'WEEKLY' : null, byDay: r.byDay, from: r.from, until: r.until, exceptDates: [], openings: r.openings, dates: [], confidence: z ? +z.confidence.toFixed(3) : null, boxes: z?.boxes || [], needsConfirmation: !!r.ambiguous || !z || z.confidence < .75, question: null }; x.dates = giorni(x); if (x.needsConfirmation) x.question = !x.from || !x.until ? 'regole.da-quale-giorno-a-quale' : !x.openings.length ? 'regole.la-locandina-non-indica-gli' : 'regole.i-giorni-sono-giusti'; return x; }),
        organizers: parti(e.organizers), supporters: parti(e.supporters, true), people: e.people.map(p => ({ name: da(p.name, 'people'), role: da(p.roleRaw, 'people') })).filter(p => pieno(p.name)),
        menu: da(e.menuRaw, 'menu'), price: da(e.priceRaw, 'price', prezzo), freeEntry: da(e.freeEntryRaw, 'freeEntry', () => true), booking: da(e.bookingRaw, 'booking'), capacity: da(e.capacityRaw, 'capacity', r => +(r.match(/\d+/)?.[0]) || null) });
      for (const k of LISTE) o[k] = [...new Set(e[k])].map(x => da(x, k)).filter(pieno);
      return o;
    });
    return { schemaVersion: '1.0.1', posterId, image: { sha256: immagine.sha256, width: immagine.width, height: immagine.height, kind: 'photo', rightsCleared: false, mainImageBox: null }, rawOcr: { text: risultato.rawOcr.text, blocks }, events, logos: [], qrCodes: qr.map(q => ({ ...q, box: q.box })), runs: [risultato.run], corrections: [], confirmation: null,
      warnings: scartati.map(s => ({ code: 'VALUE_NOT_ON_POSTER', level: 'info', field: s.nome, message: `${_t('regole.valore-scartato-perche-non-e', { a: s.raw })}` })) };
  }

  // Il secondo motore serve solo in questi casi.
  function serveVerifica(r) {
    const m = [], e = r.events, debole = f => f.state === 'uncertain';
    if (e.some(x => debole(x.title) || debole(x.startDate) || debole(x.city) || debole(x.venue))) m.push('lettura incerta di titolo, data o luogo'); if (e.length > 1) m.push('più eventi nella stessa locandina');
    if (e.some(x => x.recurrences.some(q => q.needsConfirmation))) m.push('ricorrenza da chiarire'); if (e.some(x => giornoSbagliato(x))) m.push('giorno e data in contraddizione'); return m;
  }
  function confronta(r, secondo) {
    const per = Object.fromEntries((secondo.structuredEvent?.events || []).map(e => ['e-' + e.key, e])), diversi = [];
    for (const e of r.events) { const o = per[e.id]; if (o) for (const k of ['title', 'startDate', 'startTime', 'venue', 'city']) { const a = e[k].value, b = o[k]?.value ?? null; if (a && b && chiaro(a) !== chiaro(b)) { e[k].state = 'conflict'; diversi.push({ evento: e.id, campo: k, valori: [a, b] }); } } }
    r.runs.push(secondo.run); return diversi;
  }
  const giornoSbagliato = e => { const f = e.startDate, m = f.origin === 'poster' && f.value && f.state !== 'confirmed' && plain(f.raw).match(/lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica/); return m ? { lunedi: 'MO', martedi: 'TU', mercoledi: 'WE', giovedi: 'TH', venerdi: 'FR', sabato: 'SA', domenica: 'SU' }[m[0]] !== L.giorno(f.value) : false; };
  // Anni in cui il giorno della settimana stampato torna. Sono proposte: sceglie la persona.
  function anniPossibili(raw, oggi) { const d = L.date(raw || '')[0]; if (!d) return []; const y0 = +oggi.slice(0, 4), o = []; for (let y = y0; y < y0 + 7 && o.length < 2; y++) { const v = L.iso(y, d.m, d.d); if (v && v >= oggi && (!d.w || L.giorno(v) === d.w)) o.push(v); } return o; }

  const VUOTE = new Set('festa feste sagra della delle dello degli del dei di da in e il la lo le un al san santo santa edizione mostra storica'.split(' '));
  const parole = s => new Set(plain(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3 && !VUOTE.has(w)));
  // Una parola letta male resta la stessa parola: «Palenta» vale «Polenta».
  const scarto = (a, b) => { let r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(r[j] + 1, q[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = q; } return r[b.length]; };
  const vicine = (a, b) => a === b || Math.min(a.length, b.length) > 5 && Math.abs(a.length - b.length) < 2 && scarto(a, b) <= (Math.min(a.length, b.length) > 8 ? 2 : 1);
  /* Cerca la festa nel catalogo. Prima nel titolo letto, poi in tutto il testo della locandina.
     certa: comune riconosciuto, tutte le parole proprie della festa presenti nel titolo (oppure nel testo, con la data che coincide) e nessun'altra festa altrettanto simile.
     Solo le certe si collegano da sole; per le altre decide una persona. */
  function duplicati(e, catalogo, testo = '') {
    const tutto = plain(testo), frasi = ' ' + tutto.replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ', citta = e.city.value ? plain(e.city.value) : '', letto = parole(e.title.value || ''), nelTesto = [...parole(tutto)], inizio = e.startDate.value, out = [];
    if (!citta && !tutto) return [];
    for (const [d, nome, feste] of catalogo) {
      const n = plain(nome), luogo = n.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      // Senza un comune letto vale il nome del paese scritto per intero, se non è una parola troppo corta.
      if (citta ? n !== citta && !n.split(/[^\p{L}]+/u).includes(citta) : luogo.length < 6 || !frasi.includes(` ${luogo} `)) continue;
      // «Bassano» non basta per Bassano in Teverina: un nome incompleto porta a una domanda, mai a un aggancio da solo.
      const paese = parole(nome), intero = !citta || n === citta || n.split(/\s*[/,(]\s*/).includes(citta);
      for (const [f, titolo, , date] of feste) {
        const u = [...parole(titolo)], proprie = u.filter(x => !paese.has(x)), com = u.filter(x => [...letto].some(y => vicine(x, y))).length, stessa = !!inizio && date.some(([a, b]) => inizio >= a && inizio <= (b || a));
        const nelTitolo = proprie.length > 0 && proprie.every(x => [...letto].some(y => vicine(x, y))), ovunque = proprie.length > 0 && proprie.every(x => nelTesto.some(y => vicine(x, y)));
        const score = Math.min(1, Math.max(com / Math.max(1, Math.min(letto.size, u.length)), ovunque ? .5 : 0) * .75 + (stessa ? .25 : 0)), estranee = [...letto].filter(y => !paese.has(y) && !u.some(x => vicine(x, y))).length;
        if ((com && score >= .5) || (ovunque && stessa)) out.push({ eventId: `festa-${d}-${f}`, score: +score.toFixed(2), decision: null, titolo, luogo: nome, stessa, certa: intero && (nelTitolo && estranee < 3 || ovunque && stessa) });
      }
    }
    out.sort((a, b) => b.certa - a.certa || b.score - a.score); if (out[1]?.certa && out[1].score === out[0].score) out[0].certa = false;
    return out.slice(0, 1);
  }
  // Le feste inserite da BORGOVIA nell'archivio di prova entrano nel confronto come quelle del catalogo.
  function conArchivio(catalogo, righe = []) {
    const c = catalogo.map(([d, n, f]) => [d, n, f.map(x => [x[0], x[1], x[2], [...x[3]]])]);
    for (const q of righe) {
      const ed = [q.da, q.a || q.da, { id: q.id, stato: 'confermata', luogo: q.luogo || '', ora: q.ora || '', tappa: '', fonte: q.fonte_nome, visto: q.visto, url: q.fonte_url }];
      let f; for (const [d, , feste] of c) if ((f = feste.find(x => `festa-${d}-${x[0]}` === q.festa))) break;
      if (f) f[3].push(ed); else c.push(['archivio', q.comune, [[q.festa.replace(/^festa-archivio-/, ''), q.titolo, q.tipo, [ed]]]]);
    }
    return c;
  }
  const TIT = new Map();
  // Geocodifica separata: legge la città già estratta e propone. Non scrive mai nei campi letti.
  function geocodifica(e) {
    if (!e.city.value) return e.geocoding = null; const prov = e.province.value, prima = e.geocoding, c = L.cercaComune(e.city.value).filter(x => !prov || x.prov === prov);
    if (c.length !== 1) { e.geocoding = null; e.timezone = { value: null, source: null }; return c; }
    e.geocoding = { lat: c[0].lat, lng: c[0].lon, precision: 'municipality', source: 'Elenco dei comuni, ISTAT e Openpolis', proposedProvince: prov ? null : c[0].prov, proposedPostalCode: null, confirmed: !!prima?.confirmed && prima.lat === c[0].lat }; e.timezone = { value: 'Europe/Rome', source: 'geocoding' }; return c;
  }

  const ultimo = e => [e.endDate.value, e.startDate.value, ...e.recurrences.map(r => r.dates.at(-1) || r.until)].filter(Boolean).sort().at(-1);
  // Ricalcola tutti gli avvisi. Si richiama dopo ogni correzione: nessun avviso resta appeso.
  function valuta(r, { oggi, catalogo = [] }) {
    for (const e of r.events) {
      e.menu ??= vuoto(); // le bozze salvate prima della versione 1.0.1 non lo hanno
      const w = [], a = (code, level, field, message) => w.push({ code, level, field, message }), figli = r.events.filter(x => x.parentId === e.id), geo = geocodifica(e);
      if (!e.title.value) a('MISSING_TITLE', 'block', 'title', _t('regole.manca-il-titolo'));
      const conData = e.startDate.value || e.recurrences.some(q => q.dates.length) || figli.some(x => x.startDate.value);
      if (e.startDate.raw && !e.startDate.value) a('MISSING_YEAR', 'block', 'startDate', _t('regole.la-locandina-non-indica-un'));
      else if (!conData && !e.recurrences.length) a('MISSING_DATE', 'block', 'startDate', _t('regole.manca-la-data'));
      if (!e.city.value) a('MISSING_PLACE', 'block', 'city', _t('regole.manca-la-citta'));
      const u = [ultimo(e), ...(e.startDate.value || e.recurrences.length ? [] : figli.map(ultimo))].filter(Boolean).sort().at(-1);
      if (u && u < oggi) a('PAST_DATE', 'block', e.startDate.value ? 'startDate' : 'recurrences', _t('regole.evento-gia-passato-la-bozza'));
      if (e.startDate.value && e.endDate.value && (e.endDate.value < e.startDate.value || e.endDate.value === e.startDate.value && e.startTime.value && e.endTime.value && e.endTime.value < e.startTime.value)) a('END_BEFORE_START', 'block', 'endDate', _t('regole.la-fine-viene-prima-dell'));
      if (giornoSbagliato(e)) a('WEEKDAY_MISMATCH', 'confirm', 'startDate', _t('regole.il-giorno-della-settimana-stampato'));
      e.recurrences.forEach(q => q.needsConfirmation && a('AMBIGUOUS_RECURRENCE', 'confirm', 'recurrences', _t(q.question || 'regole.i-giorni-sono-giusti')));
      if (geo && geo.length > 1) a('GEOCODE_AMBIGUOUS', 'confirm', 'city', _t('regole.esistono-piu-comuni-con-questo'));
      if (e.categories.includes(FUORI)) a('OUT_OF_SCOPE', 'block', 'eventType', _t('regole.fuori-dal-catalogo-mammuth-raccoglie'));
      else if (e.relation === 'root' && e.title.value && !e.categories.length) a('OUT_OF_SCOPE', 'confirm', 'eventType', e.eventType.value ? `${_t('regole.tipo-letto-fa-parte-di', { a: tipoDetto(e.eventType.value) })}` : _t('regole.il-tipo-di-evento-non'));
      for (const k of CAMPI) { if (e[k].state === 'conflict') a('ENGINE_CONFLICT', 'confirm', k, _t('regole.le-due-letture-non-coincidono')); else if (e[k].state === 'uncertain') a('LOW_CONFIDENCE', 'info', k, _t('regole.lettura-incerta')); }
      if (e.phones.some(p => /^(?:\+?39)?3\d{8,9}$/.test((p.value || '').replace(/\D/g, '')))) a('PERSONAL_CONTACT', 'info', 'phones', _t('regole.numero-di-cellulare-resta-nella'));
      if (e.relation === 'root') { const prima = e.duplicates; e.duplicates = duplicati(e, catalogo, r.rawOcr.text).map(d => { TIT.set(d.eventId, { titolo: d.titolo, luogo: d.luogo, stessa: d.stessa }); return { eventId: d.eventId, score: d.score, decision: prima.find(p => p.eventId === d.eventId)?.decision ?? (d.certa ? 'same' : null) }; }); if (e.duplicates[0] && !e.duplicates[0].decision) a('POSSIBLE_DUPLICATE', 'confirm', 'title', `${_t('regole.nel-catalogo-c-e-gia', { a: TIT.get(e.duplicates[0].eventId).titolo, b: TIT.get(e.duplicates[0].eventId).luogo })}`); }
      e.warnings = w; e.status = w.some(x => x.level === 'block') ? 'blocked' : r.confirmation ? 'confirmed' : 'draft';
    }
    const resta = r.warnings.filter(x => x.code === 'VALUE_NOT_ON_POSTER').map(x => ({ ...x, message: `${_t('regole.valore-scartato-perche-non-e', { a: x.message.match(/[«“‘"「](.*)[»”’"」]/s)?.[1] ?? '' })}` })); r.warnings = [...resta, { code: 'RIGHTS_NOT_CLEARED', level: 'info', field: null, message: _t('regole.l-immagine-della-locandina-resta') }]; if (r.events.length > 1) r.warnings.push({ code: 'MULTIPLE_EVENTS', level: 'info', field: null, message: `${_t('regole.appuntamenti-nella-stessa-locandina-bozze', { a: r.events.length })}` });
    return r;
  }
  /* Locandina viva: la carta è ferma al giorno della stampa. Qui si confronta con ciò che Mammuth sa oggi, senza decidere chi ha ragione.
     passata: la carta è di un'edizione finita. anno: manca l'anno e in catalogo c'è quel giorno. uguale, diversa, annullata: stessa edizione. nuova: la carta sa una data che manca in catalogo. */
  function viva(e, catalogo, oggi) {
    const d = e.duplicates[0]; if (!d || d.decision === 'different') return null;
    let f; for (const [t, , feste] of catalogo) if ((f = feste.find(x => `festa-${t}-${x[0]}` === d.eventId))) break; if (!f) return null;
    const ed = f[3].filter(x => x[2]).map(([da, a, x]) => ({ da, a: a || da, ...x })).filter(x => x.a >= oggi).sort((a, b) => a.da < b.da ? -1 : 1), base = { pagina: d.eventId, titolo: f[1] };
    const carta = e.startDate.value || e.recurrences[0]?.dates[0] || null, fine = ultimo(e) || carta, campo = e.startDate.raw ? 'startDate' : 'recurrences', buone = ed.filter(x => x.stato !== 'annullata');
    if (!carta) { const g = L.date(e.startDate.raw || '')[0], x = g && ed.find(x => x.da.slice(5) === [g.m, g.d].map(n => String(n).padStart(2, '0')).join('-') && (!g.w || L.giorno(x.da) === g.w)); return x ? { ...base, caso: x.stato === 'annullata' ? 'annullata' : 'anno', campo, carta: null, ora: x } : null; }
    if (fine < oggi) return { ...base, caso: 'passata', campo, carta, ora: buone[0] || null };
    const stessa = ed.find(x => carta <= x.a && fine >= x.da); if (stessa) { const giorni = e.endDate.value && (carta !== stessa.da || fine !== stessa.a), ora = !giorni && stessa.ora && e.startTime.value && stessa.da === carta && stessa.ora !== e.startTime.value; return { ...base, caso: stessa.stato === 'annullata' ? 'annullata' : giorni || ora ? 'diversa' : 'uguale', campo: ora ? 'startTime' : campo, carta, ora: stessa }; }
    // Una festa a tappe ha più date nello stesso anno: una data in più non smentisce le altre.
    const anno = ed.filter(x => x.da.slice(0, 4) === carta.slice(0, 4)); if (anno.length === 1 && !anno[0].tappa) return { ...base, caso: anno[0].stato === 'annullata' ? 'annullata' : 'diversa', campo, carta, ora: anno[0] };
    return { ...base, caso: 'nuova', campo, carta, ora: null };
  }

  /* Il passo successivo dopo la lettura, uguale nel telefono e sul server. Chi fotografa non compila: al massimo risponde a una domanda.
     presente: la festa c'è già. novita: c'è già, ma la carta porta una data diversa. nuova: non c'è. domanda: manca un solo dato per volta. passata, fuori, illeggibile: qui ci si ferma. */
  const PRIMA = ['POSSIBLE_DUPLICATE', 'MISSING_YEAR', 'MISSING_DATE', 'MISSING_PLACE', 'GEOCODE_AMBIGUOUS', 'MISSING_TITLE', 'WEEKDAY_MISMATCH', 'END_BEFORE_START', 'AMBIGUOUS_RECURRENCE', 'ENGINE_CONFLICT', 'OUT_OF_SCOPE'];
  function percorso(r, catalogo, oggi) {
    const e = r.events[0], w = e.warnings, d = e.duplicates[0], ha = c => w.find(x => x.code === c);
    if (d?.decision === 'same') { const v = viva(e, catalogo, oggi); return { passo: v && ['nuova', 'diversa'].includes(v.caso) ? 'novita' : 'presente', viva: v }; }
    if (!e.title.value && !e.startDate.raw && !e.recurrences.length || [e.title.value, e.city.value, e.startDate.raw || e.recurrences.length].filter(Boolean).length < 2) return { passo: 'illeggibile' };
    if (ha('POSSIBLE_DUPLICATE')) return { passo: 'domanda', domanda: ha('POSSIBLE_DUPLICATE') };
    if (ha('PAST_DATE')) return { passo: 'passata' }; if (w.some(x => x.code === 'OUT_OF_SCOPE' && x.level === 'block')) return { passo: 'fuori' };
    const q = PRIMA.map(ha).find(x => x && x.level !== 'info'); return q ? { passo: 'domanda', domanda: q } : { passo: 'nuova' };
  }

  const aperti = r => r.events.flatMap(e => e.warnings.filter(w => w.level !== 'info').map(w => ({ ...w, evento: e.id })));
  // Flusso automatico: «pronta» solo se titolo, quando e dove sono letti bene e non resta nessuna scelta. La conferma è comunque di una persona.
  function esito(r) {
    if (r.events.some(e => e.status === 'blocked')) return 'bloccata'; if (r.confirmation) return 'confermata';
    const incerto = f => f.state === 'uncertain' || f.state === 'conflict', e = r.events;
    return aperti(r).length || e.some(x => [x.title, x.startDate, x.startTime, x.venue, x.city].some(incerto) || x.recurrences.some(q => q.confidence < SOGLIA)) ? 'controlla' : 'pronta';
  }
  // Due foto della stessa festa: stesso comune, stesso titolo, stesso giorno.
  const impronta = r => { const e = r.events[0], q = e.startDate.value || e.recurrences[0]?.dates[0]; return e.title.value && e.city.value && q ? [e.title.value, e.city.value, q].map(chiaro).join('|') : null; };
  const pubblicabile = r => !!r.confirmation && !aperti(r).length;

  // Controllo di forma: la parte di JSON Schema 2020-12 usata dal nostro schema.
  function valida(dato, schema) {
    const err = [], ty = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'number' ? (Number.isInteger(v) ? 'integer' : 'number') : typeof v, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const go = (v, s, p, E) => { if (s === true) return; if (s.$ref) go(v, s.$ref.slice(2).split('/').reduce((o, k) => o[k], schema), p, E); const t = ty(v), no = m => E.push(`${p || 'scheda'}: ${m}`);
      if (s.type && ![].concat(s.type).some(x => x === t || x === 'number' && t === 'integer')) return no('tipo ' + t); if ('const' in s && !eq(s.const, v)) no('valore fisso'); if (s.enum && !s.enum.some(x => eq(x, v))) no('valore non previsto');
      if (typeof v === 'string' && s.pattern && !new RegExp(s.pattern, 'u').test(v)) no('formato'); if (typeof v === 'number') { if (v < s.minimum) no('minimo'); if (v > s.maximum) no('massimo'); }
      if (t === 'array') { if (v.length < s.minItems) no('troppo corto'); if (v.length > s.maxItems) no('troppo lungo'); if (s.items) v.forEach((x, i) => go(x, s.items, `${p}[${i}]`, E)); if (s.contains && !v.some(x => ok(x, s.contains))) no('manca un elemento'); }
      if (t === 'object') { for (const k of s.required || []) if (!(k in v)) no('manca ' + k); for (const [k, x] of Object.entries(v)) if (s.properties?.[k]) go(x, s.properties[k], `${p}.${k}`, E); else if (s.additionalProperties === false) no(`${_t('regole.campo-in-piu')} ` + k); }
      for (const x of s.allOf || []) go(v, x, p, E); if (s.anyOf && !s.anyOf.some(x => ok(v, x))) no('nessuna forma valida'); if (s.not && ok(v, s.not)) no('forma vietata'); if (s.if) { const r = ok(v, s.if) ? s.then : s.else; if (r) go(v, r, p, E); } };
    const ok = (v, s) => { const E = []; go(v, s, '', E); return !E.length; }; go(dato, schema, '', err); return err;
  }
  return { CAMPI, tipoDetto, tipoDa, LISTE, FUORI, DENTRO, SOGLIA, scheda, valuta, serveVerifica, confronta, aperti, esito, impronta, pubblicabile, viva, percorso, conArchivio, valida, giorni, anniPossibili, prezzo, vuoto, trovato: id => TIT.get(id), CATEGORIE };
})();
if (typeof module !== 'undefined') module.exports = Regole;
