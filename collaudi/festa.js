// Uso: come percorso.js, poi node collaudi/festa.js. Pagina di una festa: nulla si perde rispetto a quella di partenza, nulla si ripete, e la carta di luci si disegna.
const { chromium } = require('playwright'); const B = 'http://localhost:3100/'; let ko = 0; const t = (n, c, x = '') => { if (!c) { ko++; console.log('KO', n, x); } else console.log('ok', n); };
(async () => { const br = await chromium.launch(), err = [];
  const apri = async (senza, o = {}) => { const c = await br.newContext({ serviceWorkers: 'block', locale: 'it-IT', timezoneId: 'Europe/Rome', viewport: { width: 1280, height: 800 }, ...o }); const p = await c.newPage(); p.on('pageerror', e => err.push(e.message)); if (senza) await p.route('**/mammuth/festa.js', r => r.fulfill({ contentType: 'text/javascript', body: '' })); await p.goto(B + '#cerca'); await p.waitForSelector('#view h1'); await p.waitForTimeout(600); return p; };
  // Ogni festa e ogni data: identificativi, collegamenti e parole prima e dopo.
  const leggi = p => p.evaluate(() => { const o = {}, m = document.createElement('div'); for (const x of dests()) for (const tr of x.traditions) { const key = cardOf(x, tr.id), c = findCard(key), eds = all(x).filter(e => e.trad === tr.id);
    for (const e of [undefined, ...eds]) { shown.clear(); m.innerHTML = V.festa({ ...c, e }); m.querySelectorAll('.wait-date a').forEach(a => a.append(' ')); const d = [...m.querySelectorAll('.lf-data')].map(q => q.textContent).join(' ');
      o[key + (e ? '#' + e.id : '')] = { id: [...m.querySelectorAll('[id]')].map(q => q.id), h: [...m.querySelectorAll('[href]')].map(q => q.getAttribute('href')), w: [...new Set((m.innerHTML.replace(/<[^>]*>/g, ' ')).split(/\s+/).filter(Boolean))], h1: m.querySelectorAll('h1').length, d, stato: m.querySelectorAll('.lf-data .st,#scelta>p .st').length, foto: !!m.querySelector('.lf-foto,.shot img'), corrente: m.querySelectorAll('#ledate>.dates [aria-current]').length }; } } return o; });
  const [pa, pb] = await Promise.all([apri(true), apri(false)]), [a, b] = await Promise.all([leggi(pa), leggi(pb)]), K = Object.keys(a);
  const persi = f => K.flatMap(k => f(a[k], b[k]).map(x => k + ' ' + x)), nuovi = new Set(['lf-carta']);
  t(`${K.length} pagine, le stesse`, K.length === Object.keys(b).length && K.length > 1100);
  let r = persi((x, y) => x.id.filter(i => !y.id.includes(i) && i !== 'ledate')); t('nessun identificativo perso', !r.length, r.slice(0, 8));
  r = K.flatMap(k => b[k].id.filter((i, n, l) => l.indexOf(i) !== n || !a[k].id.includes(i) && !nuovi.has(i)).map(x => k + ' ' + x)); t('nessun identificativo doppio o in più', !r.length, r.slice(0, 8));
  r = persi((x, y) => x.h.filter(i => !y.h.includes(i) && i !== '#e-' + (y.k || ''))).filter(s => { const [k, h] = s.split(' '); return h !== '#e-' + k.split('#')[1] && !h.startsWith('#e-'); }); t('nessun collegamento perso', !r.length, r.slice(0, 8));
  r = K.filter(k => b[k].h1 !== 1); t('un titolo per pagina', !r.length, r.slice(0, 5));
  r = K.filter(k => b[k].stato > 1 || b[k].corrente); t('stato e data scelta una volta sola', !r.length, r.slice(0, 8));
  const tolte = {}; persi((x, y) => x.w.filter(i => !y.w.includes(i))).forEach(s => { const i = s.split(' ').slice(1).join(' '); tolte[i] = (tolte[i] || 0) + 1; }); console.log('parole che non compaiono più', JSON.stringify(Object.entries(tolte).sort((p, q) => q[1] - p[1]).slice(0, 60)));
  // La carta: disegnata dove manca la foto, su telefono e computer.
  const senza = K.filter(k => !k.includes('#') && !b[k].foto); console.log('feste senza foto', senza.length);
  const carte = async o => { const p = await apri(false, o), no = []; const l = senza.filter((_, i) => i % 4 === (o.isMobile ? 0 : 1)); for (const k of l) { await p.evaluate(h => { location.hash = h; }, k); await p.waitForSelector('.lf-notte.pronta', { timeout: 1500 }).catch(() => no.push(k)); } return [l.length, no]; };
  const c = await Promise.all([carte({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), carte({})]); t(`carta disegnata su ${c[0][0] + c[1][0]} feste a campione`, !c[0][1].length && !c[1][1].length, JSON.stringify(c));
  t('nessun errore', !err.length, err.slice(0, 5)); console.log('difetti', ko); process.exitCode = ko ? 1 : 0; await br.close(); })();
