/* Sul server e nei collaudi senza pagina i testi sono in italiano. */
if (typeof module !== 'undefined' && typeof Lingua === 'undefined') { const L = require('./lingua.js'); L.testi('it', require('../../lingue/it.json')); globalThis.Lingua = L; globalThis._t = L.t; globalThis._tl = L.tl; }
/* Regole pure di Mammuth: lettura del testo, luogo, abbinamento, orari, moderazione. Nessun accesso a rete o schermo. */
const Motore = (() => {
  const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'");
  const pad = n => String(n).padStart(2, '0');
  const isoOf = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null; };
  const weekday = s => new Date(s + 'T12:00Z').getUTCDay();
  const nextDay = (s, n = 1) => new Date(Date.parse(s + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);

  /* ---- date in italiano e romeno ---- */
  const MESI = { gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12, ianuarie: 1, februarie: 2, martie: 3, aprilie: 4, mai: 5, iunie: 6, iulie: 7, august: 8, septembrie: 9, octombrie: 10, noiembrie: 11, decembrie: 12 };
  const GIORNI = { domenica: 0, lunedi: 1, martedi: 2, mercoledi: 3, giovedi: 4, venerdi: 5, sabato: 6, duminica: 0, luni: 1, marti: 2, miercuri: 3, joi: 4, vineri: 5, sambata: 6 };
  const M = Object.keys(MESI).sort((a, b) => b.length - a.length).join('|'), G = Object.keys(GIORNI).sort((a, b) => b.length - a.length).join('|');
  // Restituisce ogni data scritta, senza completare l'anno: se manca resta null.
  function dates(line) {
    const out = [], used = [], t = plain(line), take = (m, l) => { if (used.some(([a, b]) => m.index < b && m.index + m[0].length > a)) return; used.push([m.index, m.index + m[0].length]); out.push(...l.map(x => ({ ...x, at: m.index }))); };
    const one = (d, m, y, w) => ({ d: +d, m: typeof m === 'string' && MESI[m] ? MESI[m] : +m, y: y ? +(y.length === 2 ? '20' + y : y) : null, w: w ? GIORNI[w] : null }), ok = x => x.m >= 1 && x.m <= 12 && x.d >= 1 && x.d <= 31;
    const run = (re, f) => { for (const m of t.matchAll(re)) { const l = f(m); if (l && [].concat(...l.map(x => x.from ? [x.from, x.to] : [x])).every(ok)) take(m, l); } };
    // 20 novembre 2026 - 6 gennaio 2027
    run(new RegExp(`(?:(${G}),?\\s+)?(\\d{1,2})[°º]?\\s+(${M})(?:\\s*(\\d{4}))?\\s*(?:-|–|—|al|all'|pana (?:pe|la))\\s*(?:(${G}),?\\s+)?(\\d{1,2})[°º]?\\s+(${M})(?:\\s*(\\d{4}))?`, 'g'), m => { const a = one(m[2], m[3], m[4], m[1]), b = one(m[6], m[7], m[8], m[5]); if (!a.y && b.y) a.y = b.m < a.m ? b.y - 1 : b.y; return [{ from: a, to: b }]; });
    // dall'8 al 15 ottobre, 8-15 octombrie 2026
    run(new RegExp(`(?:(${G}),?\\s+)?(\\d{1,2})\\s*(?:-|–|—|al|all')\\s*(?:(${G}),?\\s+)?(\\d{1,2})\\s+(${M})(?:\\s*(\\d{4}))?`, 'g'), m => [{ from: one(m[2], m[5], m[6], m[1]), to: one(m[4], m[5], m[6], m[3]) }]);
    // sabato 12 e domenica 13 giugno 2027
    run(new RegExp(`(?:(${G}),?\\s+)?(\\d{1,2})\\s*(?:e|si|,)\\s*(?:(${G}),?\\s+)?(\\d{1,2})\\s+(${M})(?:\\s*(\\d{4}))?`, 'g'), m => [one(m[2], m[5], m[6], m[1]), one(m[4], m[5], m[6], m[3])]);
    run(new RegExp(`(?:(${G}),?\\s+)?(\\d{1,2})[°º]?\\s+(${M})(?:\\s*(\\d{4}))?`, 'g'), m => [one(m[2], m[3], m[4], m[1])]);
    run(/\b(\d{1,2})\s*[./]\s*(\d{1,2})\s*[./]\s*(\d{4}|\d{2})\b/g, m => [one(m[1], m[2], m[3])]);
    return out.sort((a, b) => a.at - b.at);
  }
  // Il giorno della settimana non assegna l'anno: indica solo quali anni sono compatibili.
  const yearsFor = (x, from) => x.w == null ? [] : [-1, 0, 1, 2].map(i => from + i).filter(y => { const s = isoOf(y, x.m, x.d); return s && weekday(s) === x.w; });
  const check = x => { const s = x.y && isoOf(x.y, x.m, x.d); return { date: s || null, missingYear: !x.y, impossible: !!x.y && !s, weekdayWrong: !!(s && x.w != null && weekday(s) !== x.w) }; };
  function times(line) {
    const t = plain(line), l = []; let m; const re = /(?:\b(?:ore|ora|orele|h|dalle|alle|de la)\s*)(\d{1,2})(?:[:.](\d{2}))?|\b(\d{1,2}):(\d{2})\b/g;
    while ((m = re.exec(t))) { const h = +(m[1] ?? m[3]), n = +(m[2] ?? m[4] ?? 0); if (h < 24 && n < 60) l.push(`${pad(h)}:${pad(n)}`); }
    return l;
  }

  /* ---- campi della locandina: ogni valore porta la riga da cui viene ---- */
  const VIA = /\b(piazza|piazzale|piazzetta|largo|via|viale|parco|chiesa|santuario|cattedrale|basilica|castello|loggia|loc\.|localita|borgo|borgata|piata|parcul|parc|catedrala|manastirea|strada|biserica|casa de cultura|primaria)\b/;
  const ORG = /^\s*(?:organizza(?:to da|no|zione)?|a cura d(?:i|el|ella)|organizator(?:i)?|organizat de|organizeaza)\s*:?\s*(.+)$/;
  const FESTA = /\b(sagra|festa|feste|festival(?:ul)?|mercatin[oi]|targ(?:ul)?|pelerinaj(?:ul)?|palio|processione|fiera|sarbatoarea|zilele|hram(?:ul)?)\b/;
  // Una riga storta può arrivare spezzata: se i pezzi si toccano li ricuce. Un anno da solo appartiene alla data sopra.
  function mend(lines) {
    const out = [];
    for (const l of lines.map(x => typeof x === 'string' ? { text: x } : { ...x })) {
      const p = out.at(-1), a = p?.box, b = l.box;
      if (a && b) { const over = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]), gap = b[0] - (a[0] + a[2]); if (over > Math.min(a[3], b[3]) * .3 && gap > -.02 && gap < .06) { p.text += (gap < .018 ? '' : ' ') + l.text; p.box = [a[0], Math.min(a[1], b[1]), b[0] + b[2] - a[0], Math.max(a[1] + a[3], b[1] + b[3]) - Math.min(a[1], b[1])]; continue; } }
      if (p && /^\s*(19|20)\d{2}\s*$/.test(l.text) && dates(p.text).some(d => !(d.from || d).y)) { p.text += ' ' + l.text.trim(); continue; }
      out.push(l);
    }
    return out;
  }
  function read(lines) {
    lines = mend(lines);
    lines = lines.map(l => ({ ...l, text: l.text.replace(/^[\s|\]\[{}()~_*«»"'.,;:-]+(?=\S)/, '').replace(/[\s|\]\[{}~_*]+$/, '') })).filter(l => l.text);
    const L = lines.map((l, i) => ({ i, text: String(l.text ?? l).trim(), size: l.size || 0, box: l.box || null, conf: l.conf ?? null })).filter(l => l.text);
    const f = { title: null, dates: [], time: null, spot: null, host: null, link: null, program: [], text: L.map(l => l.text).join('\n') }, from = (value, l) => ({ value, line: l.text, box: l.box, conf: l.conf });
    const used = new Set();
    for (const l of L) {
      const p = plain(l.text), d = dates(l.text), t = times(l.text), org = p.match(ORG) || p.match(/\b((?:ass\.?\s?(?:ne|zione)|associazione|pro loco|asociatia)\b.{4,})$/), url = l.text.match(/(?:https?:\/\/)?(?:www\.)[\w.-]+\.[a-z]{2,}(?:\/\S*)?|https?:\/\/\S+/i);
      if (url) { f.link ||= from(/^http/i.test(url[0]) ? url[0] : 'https://' + url[0].toLowerCase(), l); used.add(l.i); }
      if (org) { f.host ||= from(l.text.slice(l.text.length - org[1].length).trim(), l); used.add(l.i); continue; }
      const prog = t.length && !d.length && l.text.match(/^\s*(?:ore|ora|orele|h)?\s*\d{1,2}(?:[:.]\d{2})?\s*[-–:]?\s*(\p{L}.{2,})$/iu);
      if (prog) { f.program.push({ time: t[0], text: prog[1].trim() }); used.add(l.i); continue; }
      if (d.length) { d.forEach(x => f.dates.push({ ...x, ...from(l.text, l), time: t[0] || null, note: l.text.replace(/^.*\d{1,2}[:.]\d{2}\s*/, '').trim() || '' })); used.add(l.i); if (t.length && f.dates.length === d.length) f.time ||= from(t[0], l); continue; }
      if (t.length) { f.time ||= from(t[0], l); used.add(l.i); continue; }
      if (VIA.test(p) && !FESTA.test(p)) { if (!f.spot || /^\s*(borgata|borgo|loc)/.test(plain(f.spot.value)) && !/^\s*(borgata|borgo|loc)/.test(p)) f.spot = from(l.text, l); used.add(l.i); }
    }
    const free = L.filter(l => !used.has(l.i) && /\p{L}{3}/u.test(l.text)), max = Math.max(0, ...free.map(l => l.size)), isPlace = l => /\([A-Z]{2}\)\s*$/.test(l.text), big = max ? free.filter(l => l.size >= max * .72 && !(isPlace(l) && !FESTA.test(plain(l.text)))) : [], tit = big.length ? big.slice(0, 3) : free.filter(l => FESTA.test(plain(l.text))).slice(0, 1).concat(free).slice(0, 1);
    if (tit.length) { const v = tit.map(l => l.text).join(' ').replace(/\s+/g, ' '); f.title = { value: v === v.toUpperCase() ? v.toLowerCase().replace(/(^|\s)(\p{L})/u, (_, a, b) => a + b.toUpperCase()) : v, line: tit.map(l => l.text).join(' '), box: tit[0].box, conf: tit[0].conf }; }
    return f;
  }

  /* ---- luogo: vale quello stampato, mai quello dello scatto ---- */
  function places(text, list, near) {
    const flat = plain(text).replace(/^l(?=asi\b)/gm, 'i'), hit = n => new RegExp(`(^|[^a-z])${plain(n).replace(/[^a-z' ]/g, '.')}($|[^a-z])`).test(flat), out = [];
    for (const p of list) {
      const names = [p.name, ...(p.alt || [])], by = names.find(hit), ham = (p.parts || []).find(hit); if (!by && !ham) continue;
      const why = []; let score = 0;
      if (by) { score += 5; why.push(`${_t('motore.la-locandina-scrive', { a: by })}`); }
      if (ham) { score += by ? 2 : 3; why.push(`${_t('motore.nomina-la-localita', { a: ham })}`); }
      if (p.prov && new RegExp(`\\(\\s*${p.prov.toLowerCase()}\\s*[),]`).test(flat)) { score += 4; why.push(`${_t('motore.riporta-la-provincia', { a: p.prov })}`); }
      if (p.county && hit(p.county)) { score += 4; why.push(`${_t('motore.riporta-il-distretto', { a: p.county })}`); }
      out.push({ ...p, part: ham || null, score, why, seen: near && near === p.name });
    }
    out.sort((a, b) => b.score - a.score || (b.seen - a.seen));
    const best = out.filter(p => p.score >= out[0].score - 1);
    return { list: out, pick: best.length === 1 && best[0].score >= 5 ? best[0] : null, ambiguous: best.length > 1 };
  }

  /* ---- abbinamento: collega, nuova edizione, nuova scheda. Spiega sempre perché ---- */
  const FILL = new Set('di del della dei delle degli da il la lo le i gli e a al alla in de si din la cu festa feste sagra festival festivalul edizione editia mercatino mercatini natale borgata prova proba'.split(' '));
  const words = s => plain(s).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !FILL.has(w) && !/^\d+$/.test(w));
  const same = (a, b) => a === b || (Math.min(a.length, b.length) > 4 && (a.startsWith(b.slice(0, -1)) || b.startsWith(a.slice(0, -1))));
  function match(q, series) {
    // q: {title, text, placeId, part, year, start, end, host}; series: [{key, terr, names, place parts, editions[]}]
    const res = [];
    for (const s of series) {
      if (q.terr && s.terr !== q.terr) continue;
      const mine = [...new Set(s.names.flatMap(words))], got = words(q.title), body = words(q.text || ''), hits = [...new Set(mine.filter(w => got.some(g => same(w, g))))], inText = mine.filter(w => !hits.includes(w) && body.some(g => same(w, g)));
      const generic = /mercatin|targ(ul)? de craciun|christkindl/.test(plain(q.title)) && s.kind === 'mercatino';
      let score = hits.length * 4 + Math.min(2, inText.length) + (generic ? 4 : 0); if (score < 2) continue;
      const why = []; if (hits.length) why.push(`${_t('motore.il-titolo-coincide-su', { a: hits.slice(0, 3).join('», «') })}`); else if (generic) why.push(_t('motore.e-un-mercatino-nella-stessa')); else why.push(`${_t('motore.il-testo-nomina', { a: inText.slice(0, 3).join('», «') })}`);
      if (q.terr) { score += 3; why.push(_t('motore.stesso-luogo')); }
      if (q.host && s.host && words(q.host).some(w => words(s.host).some(h => same(w, h)))) { score += 2; why.push(_t('motore.stesso-organizzatore')); }
      let eds = s.editions.filter(e => !q.year || e.year === q.year || (e.start && e.start.slice(0, 4) <= q.year && e.end.slice(0, 4) >= q.year)); if (q.part) { const p = eds.filter(e => e.part && plain(e.part) === plain(q.part)); if (p.length) { eds = p; why.push(`${_t('motore.stessa-localita', { a: q.part })}`); score += 2; } else eds = eds.filter(e => !e.sub); } else if (eds.some(e => !e.sub)) eds = eds.filter(e => !e.sub);
      if (!q.year) res.push({ kind: 'anno', series: s.key, score, why: [...why, _t('motore.manca-l-anno-non-si')] });
      else if (!eds.length) res.push({ kind: 'nuova-edizione', series: s.key, year: q.year, score, why: [...why, `${_t('motore.nessuna-edizione-in-archivio', { a: q.year })}`] });
      else for (const e of eds) {
        if (!e.start) res.push({ kind: 'collega', series: s.key, ed: e.id, score: score + 1, why: [...why, `${_t('motore.l-edizione-aspetta-ancora-la', { a: e.year })}`] });
        else if (q.start && e.start <= q.start && e.end >= q.start) res.push({ kind: 'collega', series: s.key, ed: e.id, score: score + 3, why: [...why, _t('motore.date-compatibili')] });
        else res.push({ kind: 'collega', series: s.key, ed: e.id, score, conflict: true, why: [...why, `${_t('motore.date-diverse-in-archivio', { a: e.start })}`] });
      }
    }
    res.sort((a, b) => b.score - a.score);
    const top = res[0], close = res.filter(r => top && r.score >= top.score - 1);
    return { list: res.slice(0, 4), pick: top && close.length === 1 && !top.conflict && top.kind !== 'anno' && top.score >= 7 ? top : null, ask: !!top };
  }

  /* ---- orari: chiusure ed eccezioni prevalgono, un dubbio blocca «Aperto oggi» ---- */
  const inRange = (d, r) => { const [a, b] = r.split('/'); return d >= a && d <= (b || a); };
  function hoursOn(e, d) {
    if (!e.start || d < e.start || d > e.end) return { state: 'fuori' };
    if (e.state === 'annullata') return { state: 'annullata' };
    const h = e.hours; if (!h) return { state: 'ignoto' };
    const x = h.x?.[d], doubt = (h.doubt || []).some(r => inRange(d, r)), v = x || h.rules?.find(r => !r.d || r.d.includes(weekday(d)))?.h;
    if (!v) return { state: 'ignoto' }; if (doubt) return { state: 'dubbio', text: v }; if (v === 'chiuso') return { state: 'chiuso', special: true };
    return { state: 'aperto', text: v, special: !!x };
  }
  // Una fascia che finisce prima di cominciare scavalca la mezzanotte e appartiene al giorno di apertura.
  const late = t => { const m = String(t || '').match(/^(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2})$/); return m && m[2] <= m[1] ? m : null; };
  const clock = x => late(x) ? _t('motore.del-giorno-dopo', { a: Lingua.ora(x) }) : Lingua.ora(x);
  // L’ora in cui finisce la notte cominciata il giorno prima, se la festa è ancora in corso.
  function overnight(e, d, now) {
    if (!e.start || e.state === 'annullata') return ''; const eve = prevDay(d); if (eve < e.start || eve > e.end) return '';
    const h = hoursOn({ ...e, state: '' }, eve), l = [h.state === 'aperto' ? h.text : '', ...(e.sessions || []).filter(z => z.date === eve).map(z => z.time), !e.hours && !e.sessions ? e.time : ''].map(late).find(m => m && now < m[2]);
    return l ? l[2] : '';
  }
  /* ---- filtro pubblico delle festività civili: una stima non passa mai ---- */
  const publicCivil = v => !!(v && /^\d{4}-\d{2}-\d{2}$/.test(v.d || '') && v.n && v.cc && /^https:\/\/\S+$/.test(v.src || '') && v.who && v.checked && !(v.c || []).includes('workday'));
  const prevDay = s => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const missing = e => { const h = !!(e.hours || e.time || e.timeNote || (e.sessions || []).some(z => z.time)), p = !!((e.program && e.program.length) || (e.sessions && e.sessions.length)); return h && p ? '' : h ? _t('motore.programma-in-aggiornamento') : p ? _t('motore.orari-in-aggiornamento') : _t('motore.orari-e-programma-in-aggiornamento'); };

  /* ---- moderazione preventiva: giudica la condotta scritta, non la fede o l'opinione ---- */
  const R = {
    minaccia: { act: 'blocca', re: [/\b(vi|ti|li|lo|la|le) (ammazz|uccid|sgozz|bruci|spar)\w*/, /\b(ammazziamo|uccidiamo|bruciamo|spariamo)\b.{0,30}\b(tutti|loro|quelli|li|chiesa|moschea|sinagoga|tempio)\b/, /\b(va|te|ii|il|o) (omor|ucid|impusc|injunghi)\w*/, /\b(i will|we will|i'll) (kill|shoot|burn)\b/, /\bvou te matar\b/, /\b(metto|mettiamo|pun|punem) (una |o )?bomb\w+/] },
    incitamento: { act: 'blocca', re: [/\b(cacciamoli|picchiamoli|bastoniamoli|linciamoli|sa-i batem|hai sa-i batem)\b/, /\b(devono|merita\w*|trebuie sa) (morire|moara|di morire)\b/, /\b(diamo|dati|da) foc\w* (alla|la|al)\b|\bdiamo fuoco (alla|al|ai)\b/] },
    reclutamento: { act: 'blocca', re: [/\b(unisciti|unitevi|arruolati|alatura-te|join)\b.{0,40}\b(milizia|lotta armata|jihad|squadra d'azione|lupta armata|armed struggle)\b/] },
    molestia: { act: 'blocca', re: [/\b(scrivetegli|chiamatelo|andate sotto casa|tempestat\w+|sunati-l|mergeti la el acasa)\b.{0,50}\b(tutti|casa|telefono|toti|acasa)\b/] },
    privati: { act: 'blocca', re: [/\b[a-z]{6}\d{2}[a-z]\d{2}[a-z]\d{3}[a-z]\b/, /\b[a-z]{2}\d{2}[ ]?(?:[a-z0-9]{4}[ ]?){4,7}/, /\b(abita|vive|locuieste|sta) (in|al|a|pe|la) (via|viale|piazza|strada|corso)\b.{0,40}\d/] },
    insulto: { act: 'correggi', re: [/\b(idiot[aie]|cretin[aioe]|imbecill?[ei]|deficient[ei]|coglion[ei]|stronz[aioe]|prost(ii|ilor|i|ule)?|nesimtit\w*|tampit\w*|imbecili(i|lor)?|idiots?|morons?|idiotas?)\b/] },
    stereotipo: { act: 'correggi', re: [/\b(tutti|toti|all)\b (gli|i|le|the)? ?(\w+ ){1,2}\b(sono|sunt|are) (ladri|sporchi|terroristi|parassiti|criminali|hoti|murdari|teroristi|thieves|dirty|terrorists)\b/] }
  };
  const CTX = /[«"“][^»"”]{3,}[»"”]|\b(scritta|striscione|citat\w*|ha detto|diceva|denunci\w*|condann\w*|contro (chi|l'odio)|segnal\w*|a spus|citez|condamn\w*|the sign|quoted?)\b/;
  const lang = t => { const p = ' ' + plain(t) + ' ', n = l => l.reduce((a, w) => a + (p.split(` ${w} `).length - 1), 0), s = { it: n(['di', 'che', 'il', 'la', 'e', 'per', 'non', 'della', 'sono', 'vi']), ro: n(['si', 'de', 'la', 'sunt', 'nu', 'cu', 'pentru', 'este', 'din', 'toti', 'o', 'sa']) + (/[șțăşţ]/i.test(t) ? 3 : 0), en: n(['the', 'and', 'is', 'of', 'to', 'are', 'you', 'will']) }; const b = Object.entries(s).sort((a, c) => c[1] - a[1])[0]; return b[1] ? b[0] : 'altro'; };
  const TESTO = { minaccia: _tl('motore.contiene-una-minaccia'), incitamento: _tl('motore.incita-alla-violenza'), reclutamento: _tl('motore.invita-ad-arruolarsi-in-un'), molestia: _tl('motore.organizza-molestie-contro-una-persona'), privati: _tl('motore.contiene-dati-personali'), insulto: _tl('motore.contiene-un-insulto'), stereotipo: _tl('motore.attribuisce-una-colpa-a-un'), ripetuto: _tl('motore.piu-testi-trattenuti-in-poco') };
  // publicPoster: su una locandina il recapito dell'organizzatore è legittimo; altrove un numero privato si corregge.
  function moderate(text, { poster = false, recent = 0 } = {}) {
    const p = plain(text), found = Object.entries(R).filter(([, r]) => r.re.some(x => x.test(p))).map(([k]) => k), language = lang(text);
    if (!poster && /(?:\+?\d[\s.-]?){9,13}/.test(p.replace(/\d{4}-\d{2}-\d{2}/g, '')) && !found.includes('privati')) found.push('telefono');
    const out = (outcome, reason, msg) => ({ outcome, reason, language, message: msg });
    if (!found.length) return out('passa', '', '');
    const why = k => TESTO[k] || _t('motore.contiene-un-numero-di-telefono'), hard = found.find(k => R[k]?.act === 'blocca'), quoted = CTX.test(p) || CTX.test(text.toLowerCase());
    if (hard && !(quoted && ['minaccia', 'incitamento'].includes(hard))) return out('bloccato', hard, `${_t('motore.il-testo-non-e-visibile', { a: why(hard) })}`);
    if (hard || quoted) return out('in revisione umana', hard || found[0], `${_t('motore.il-testo-ma-sembra-una', { a: why(hard || found[0]) })}`);
    if (recent >= 3) return out('bloccato', 'ripetuto', _t('motore.tre-testi-trattenuti-nelle-ultime'));
    return out('da correggere', found[0], `${_t('motore.il-testo-correggilo-e-invialo', { a: why(found[0]) })}`);
  }
  const domain = u => { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:' ? x.hostname.replace(/^www\./, '') : ''; } catch { return ''; } };
  return { clock, overnight, publicCivil, plain, dates, yearsFor, check, times, read, places, match, hoursOn, missing, moderate, isoOf, weekday, nextDay, domain, words };
})();
if (typeof module !== 'undefined') module.exports = Motore;
