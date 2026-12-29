/* Motore delle lingue. Si carica per primo: decide la lingua, prende il suo pacchetto e traduce tutto prima che la pagina si veda.
   Ogni scritta ha una chiave. I messaggi seguono ICU MessageFormat ({n, plural, one {…} other {…}}); plurali, date, numeri, valute, ore e nomi dei Paesi vengono da CLDR tramite Intl.
   Una lingua nuova è un pacchetto in lingue/, non codice: scripts/lingue/compila.mjs lo rifiuta se manca una chiave. */
const Lingua = (() => {
  // Solo lingue complete. `prova` serve ai collaudi e non si vede.
  const LINGUE = { it: { nome: 'Italiano', sigla: 'ITA', tag: 'it-IT' }, en: { nome: 'English', sigla: 'ENG', tag: 'en-GB' }, ko: { nome: '한국어', sigla: 'KOR', tag: 'ko-KR' }, 'ar-XB': { nome: 'RTL', sigla: 'RTL', tag: 'ar', dir: 'rtl', prova: true } };
  const RTL = /^(ar|he|iw|fa|ur|ps|sd|ug|yi|dv|ckb)\b/, KEY = 'mammuth-lingua', UNIVERSALE = 'en';
  const casa = typeof document === 'undefined' ? '' : (document.currentScript?.src || '').replace(/lingua\.js.*$/, ''), versione = typeof document === 'undefined' ? '' : (document.currentScript?.src || '').match(/\?.*$/)?.[0] || '';
  const testi = {}, dati = {}, ascolta = [], carichi = {}; let codice = 'it', tag = 'it-IT';

  /* ---- quale lingua: scelta della persona, poi quella del dispositivo, poi l'inglese. Mai due lingue mescolate. ---- */
  const preferite = () => typeof navigator === 'undefined' ? [] : navigator.languages?.length ? [...navigator.languages] : [navigator.language || ''];
  const pacchettoPer = l => { try { l = new Intl.Locale(l); } catch { return null; } return LINGUE[l.baseName] ? l.baseName : LINGUE[l.language] ? l.language : null; };
  const salvata = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return LINGUE[v] ? v : null; } catch { return null; } };
  const delDispositivo = () => preferite().map(pacchettoPer).find(Boolean) || UNIVERSALE;
  // La regione del dispositivo decide i formati: con en-US le ore sono a 12, con en-GB a 24.
  const formato = c => preferite().find(l => l.includes('-') && pacchettoPer(l) === c) || LINGUE[c].tag;

  /* ---- messaggi ICU: argomenti, plural, selectordinal, select, # ---- */
  const cache = new Map();
  function leggi(s) {
    let i = 0;
    const blocco = dentro => { const out = []; let b = ''; const via = () => { if (b) out.push(b); b = ''; };
      while (i < s.length) { const c = s[i];
        if (c === '}' && dentro) break; if (c === '#' && dentro) { via(); out.push({ cancelletto: 1 }); i++; continue; }
        if (c !== '{') { b += c; i++; continue; }
        via(); i++; const m = /^\s*(\w+)\s*(?:,\s*(plural|selectordinal|select|number)\s*)?/.exec(s.slice(i)); i += m[0].length;
        if (!m[2] || m[2] === 'number') { i = s.indexOf('}', i) + 1; out.push({ nome: m[1], numero: m[2] === 'number' }); continue; }
        i++; const casi = {}; for (;;) { const k = /^\s*(=?[\w-]+)\s*\{/.exec(s.slice(i)); if (!k) break; i += k[0].length; casi[k[1]] = blocco(true); i++; } i = s.indexOf('}', i) + 1;
        out.push({ nome: m[1], tipo: m[2], casi }); }
      via(); return out; };
    return blocco(false);
  }
  const numero = (n, o) => Number(n).toLocaleString(tag, o);
  const scrivi = (l, a, n) => l.map(x => typeof x === 'string' ? x : x.cancelletto ? numero(n) : !x.tipo ? (x.numero || typeof a[x.nome] === 'number' ? numero(a[x.nome]) : String(a[x.nome] ?? '')) : scrivi(x.tipo === 'select' ? x.casi[a[x.nome]] || x.casi.other : x.casi['=' + a[x.nome]] || x.casi[new Intl.PluralRules(tag, { type: x.tipo === 'plural' ? 'cardinal' : 'ordinal' }).select(+a[x.nome])] || x.casi.other, a, x.tipo === 'select' ? n : a[x.nome])).join('');
  const t = (k, a) => { const s = testi[codice]?.[k] ?? testi.it?.[k]; if (s === undefined) return k; if (!/[{]/.test(s)) return s; let m = cache.get(s); if (!m) cache.set(s, m = leggi(s)); return scrivi(m, a || {}); };
  // Per le tabelle scritte una volta sola: il testo si risolve quando si mostra, quindi segue il cambio di lingua.
  class Viva { constructor(f, k) { this.f = f; this.k = k; } toString() { return this.f(); } toJSON() { return this.f(); } toLowerCase() { return this.f().toLowerCase(); } get length() { return this.f().length; } }
  const tl = (k, a) => new Viva(() => t(k, a), k);

  /* ---- formati CLDR ---- */
  const GIORNI = [0, 1, 2, 3, 4, 5, 6].map(n => new Date(Date.UTC(2023, 0, 1 + n))); // 0 = domenica
  const data = (d, o) => d.toLocaleDateString(tag, o);
  const giorno = (n, w = 'long') => GIORNI[n].toLocaleDateString(tag, { weekday: w, timeZone: 'UTC' });
  const lista = (l, type = 'conjunction') => new Intl.ListFormat(tag, { type }).format([...l].map(String));
  const ora = s => String(s ?? '').replace(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/g, (_, h, m) => new Date(Date.UTC(2023, 0, 1, +h, +m)).toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }));
  const NOMI = {}; const paese = (cc, nome = '') => { if (codice === 'it') return nome; try { return (NOMI[tag] ??= new Intl.DisplayNames([tag], { type: 'region', fallback: 'none' })).of(cc.toUpperCase()) || nome; } catch { return nome; } };
  const iniziale = s => String(s).replace(/^\p{L}/u, c => c.toLocaleUpperCase(tag));

  /* ---- contenuti di feste e luoghi: la chiave è l'impronta del testo originale. Se l'originale cambia, la vecchia traduzione non si applica più. ---- */
  const impronta = s => { let a = 0x811c9dc5, b = 0x1000193; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const SALTA = new Set(['id', 'cc', 'url', 'src_url', 'trad', 'start', 'end', 'date', 'd', 'page', 'license', 'licenseUrl', 'author', 'sm', 'wikidata', 'names', 'padre', 'dest', 'tipo', 'kind', 'cal', 'f', 'status', 'mode', 'checked', 'l', 'ids', 'shapes', 'cover', 'dests', 'trads', 'area', 'dip', 'rinvii', 'videos', 'evidence', 'corsa', 'fonteIstat', 'nota', 'n', 'local']);
  const contenuti = x => { const p = dati[codice]; if (!p) return x;
    const va = v => { if (typeof v === 'string') return v.length > 1 ? p[impronta(v)] ?? v : v; if (Array.isArray(v)) return v.map(va); if (!v || typeof v !== 'object') return v; const o = {}; for (const k in v) o[k] = SALTA.has(k) ? v[k] : va(v[k]); if (typeof v.name === 'string' && o.name !== v.name) o.nameIt = v.name; if (typeof v.nome === 'string' && o.nome !== v.nome) o.nomeIt = v.nome; return o; };
    return va(x); };

  /* ---- pagina ---- */
  const ATTR = { 'data-t-label': 'aria-label', 'data-t-ph': 'placeholder', 'data-t-alt': 'alt' };
  const uno = e => { const k = e.getAttribute('data-t'); if (k) { const v = t(k); if (e.innerHTML !== v) e.innerHTML = v; } for (const a in ATTR) if (e.hasAttribute(a)) e.setAttribute(ATTR[a], t(e.getAttribute(a))); if (e.hasAttribute('data-t-wa')) e.href = e.href.replace(/text=.*$/, 'text=' + encodeURIComponent(t(e.getAttribute('data-t-wa')))); };
  const SCELTA = '[data-t],[data-t-label],[data-t-ph],[data-t-alt],[data-t-wa]';
  const pagina = () => { const r = document.documentElement; r.lang = tag; r.dir = LINGUE[codice].dir || (RTL.test(codice) ? 'rtl' : 'ltr'); r.dataset.lingua = codice; document.querySelectorAll(SCELTA).forEach(uno); document.querySelectorAll('[data-lingua-scelta]').forEach(b => b.setAttribute('aria-checked', b.dataset.linguaScelta === codice)); const s = document.getElementById('lingua'); if (s) { s.firstElementChild.textContent = codice.slice(0, 2).toUpperCase(); s.setAttribute('aria-label', `${codice.slice(0, 2).toUpperCase()}, ${t('pagine.lingua')}`); } titolo(); testata(); };
  // React riscrive il titolo dopo la prima lettura: si rimette ogni volta che cambia.
  const titolo = () => { const m = document.querySelector('meta[name="mammuth-titolo"]'); if (!m || !testi[codice]?.[m.content]) return; const n = t(m.content), v = /^Mammuth/.test(n) ? n : n + ' | Mammuth'; if (document.title !== v) document.title = v; };
  // Nome dell'app installata, scorciatoie e descrizione nella lingua in uso.
  const testata = () => { const l = document.querySelector('link[rel="manifest"]'); if (l && casa) { const h = codice === 'it' ? '/manifest.webmanifest' : `${casa}lingue/${codice}.webmanifest`; if (l.getAttribute('href') !== h) l.setAttribute('href', h); } const d = document.querySelector('meta[name="description"]'); if (d && codice !== 'it' && testi[codice]) { const k = document.querySelector('meta[name="mammuth-titolo"]')?.content + '-descrizione'; d.content = t(testi[codice][k] ? k : 'titolo.descrizione'); } };
  const prendi = (c, tipo) => carichi[c + tipo] ??= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = `${casa}lingue/${c}${tipo}.js${versione}`; s.onload = ok; s.onerror = () => { delete carichi[c + tipo]; s.remove(); ko(Error('lingua')); }; document.head.append(s); });
  // Le traduzioni dei contenuti si scaricano una volta per lingua e restano in memoria.
  const pronti = () => codice === 'it' || dati[codice] ? Promise.resolve() : prendi(codice, '-contenuti');
  const usa = c => { codice = c; tag = formato(c); };
  async function scegli(c) {
    if (!LINGUE[c] || c === codice) return; if (!testi[c]) await prendi(c, ''); if (c !== 'it' && !dati[c]) await prendi(c, '-contenuti').catch(() => {});
    usa(c); try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* memoria non disponibile: vale per questa visita */ }
    pagina(); for (const f of ascolta) f(c);
  }
  const L = { t, tl, Viva, data, giorno, lista, ora, numero, paese, iniziale, contenuti, nome: s => dati[codice]?.[impronta(s)] ?? s, SALTA, impronta, leggi, pronti, scegli, delDispositivo, pagina,
    testi: (c, x) => { testi[c] = x; }, dati: (c, x) => { dati[c] = x; }, cambia: f => ascolta.push(f), forza: c => usa(c),
    // Il selettore mostra italiano e inglese; una terza lingua compare se è quella del dispositivo o quella in uso.
    tasti: () => [...new Set(['en', 'it', delDispositivo(), codice])].map(c => ({ c, ...LINGUE[c] })), elenco: () => Object.entries(LINGUE).filter(([c, l]) => !l.prova || c === codice).map(([c, l]) => ({ c, ...l })),
    get codice() { return codice; }, get tag() { return tag; }, get rtl() { return RTL.test(codice); } };
  if (typeof document === 'undefined') return L;
  const chiesta = (() => { try { const q = new URLSearchParams(location.search).get('lingua'); return q && pacchettoPer(q); } catch { return null; } })();
  usa(chiesta || salvata() || delDispositivo());
  // Scritto durante la lettura della pagina: il pacchetto arriva prima di qualsiasi testo.
  document.write(`<script src="${casa}lingue/${codice}.js${versione}"><\/script>`);
  document.documentElement.lang = tag; document.documentElement.dataset.lingua = codice; document.documentElement.dir = RTL.test(codice) ? 'rtl' : 'ltr';
  const oss = new MutationObserver(l => { if (l.some(m => m.target.nodeName === 'TITLE' || m.target.nodeName === 'HEAD')) titolo(); for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches(SCELTA)) uno(n); n.querySelectorAll(SCELTA).forEach(uno); } }); oss.observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('DOMContentLoaded', pagina);
  addEventListener('storage', e => { if (e.key === KEY) { const c = salvata() || delDispositivo(); if (c !== codice) scegli(c); } });
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-lingua-scelta]'); if (b) scegli(b.dataset.linguaScelta).catch(() => { if (typeof toast === 'function') toast(t('belfort.la-lingua-non-si-carica')); }); });
  return L;
})();
var _t = Lingua.t, _tl = Lingua.tl;
if (typeof module !== 'undefined') { module.exports = Lingua; }
