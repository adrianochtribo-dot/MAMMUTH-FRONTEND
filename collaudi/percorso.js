// Collaudo dell'app compilata. Uso, dalla radice: npx next build && npx next start -p 3100, poi node collaudi/percorso.js (serve Playwright).
const { chromium, devices } = require('playwright'); const fs = require('fs');
const B = 'http://localhost:3100', ok = [], ko = [];
const t = (n, c, x = '') => { (c ? ok : ko).push(n); if (!c) console.log('KO', n, x); };
(async () => {
  const br = await chromium.launch(); fs.mkdirSync('/tmp/shot', { recursive: true });
  const ctxs = {}; const err = [], bad = [], ext = new Set();
  const nuovo = async (o = {}) => { const c = await br.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, locale: 'it-IT', timezoneId: 'Europe/Rome', ...o }); const p = await c.newPage();
    p.on('pageerror', e => err.push(p.url() + ' ' + e.message)); p.on('console', m => m.type() === 'error' && err.push(p.url() + ' ' + m.text())); p.on('response', r => r.status() >= 400 && bad.push(r.status() + ' ' + r.url())); p.on('request', r => !r.url().startsWith(B) && !r.url().startsWith('data:') && ext.add(new URL(r.url()).host)); return p; };
  const pronta = p => p.waitForSelector('#tabs a',{state:'attached',timeout:8000});
  const p = await nuovo();
  await p.goto(B); await pronta(p); await p.waitForTimeout(500);
  await p.screenshot({ path: '/tmp/shot/home.png' });
  const testo = async (q = p) => q.locator('body').innerText();
  t('informativa raggiungibile', await p.locator('.piede a[href="/privacy"]').count() === 1); t('nessun cookie', !(await p.context().cookies()).length); t('home titolo', (await testo()).includes('Le feste vere, dove nascono'));
  t('niente falsi verificato', !/TCF|Verità territoriale|prototipo|Claude|Segnalazioni da verificare/i.test(await testo()));
  await p.locator('.piede').scrollIntoViewIfNeeded(); await p.screenshot({ path: '/tmp/shot/fondo.png' });
  // ogni rotta raggiungibile
  const seen = new Set(['scopri']), todo = ['scopri']; let n = 0, over = [], brk = [], rip = [];
  while (todo.length) { const h = todo.shift(); await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(4); n++;
    const r = await p.evaluate(() => ({ l: [...document.querySelectorAll('#view a[href^="#"], header a, #tabs a')].map(a => a.getAttribute('href').split('#')[1]).filter(Boolean), w: document.documentElement.scrollWidth - innerWidth, tx: document.querySelector('#view').innerText, h: !!document.querySelector('#view h1'), rip: (() => { const d = a => [...new Set(a.filter((x, i) => a.indexOf(x) !== i))]; const im = [...document.querySelectorAll('#view img.ph')].map(i => i.getAttribute('src').split('/').pop()), c = [...document.querySelectorAll('#view .card>a')].map(a => a.getAttribute('href').slice(1)).filter(x => !splitRef(x.slice(2))).map(x => { const e = x.startsWith('e-') && findEd(x.slice(2)); return e ? cardOf(e.terr, e.trad) : x; }); return [...d(im), ...d(c)]; })(), bad: /undefined|NaN|\[object|Invalid Date/.test(document.querySelector('#view').innerText) }));
    if (r.w > 0) over.push(h); if (!r.h || r.bad) brk.push(h+' '+r.h+' '+(r.tx.match(/.{30}(undefined|NaN|\[object|Invalid Date).{20}/)||[r.tx.slice(0,80)])[0]); if (r.rip.length) rip.push(h + ' ' + r.rip); if (/prototipo|Claude/i.test(r.tx)) brk.push('testo ' + h);
    for (const x of r.l) if (!seen.has(x)) { seen.add(x); todo.push(x); } }
  console.log('rotte visitate', n); t('nessun evento o foto ripetuti', !rip.length, rip.slice(0, 6)); t('nessuna pagina rotta', !brk.length, brk.slice(0, 8)); t('nessuno scorrimento orizzontale', !over.length, over.slice(0, 8));
  // ricerca
  await p.goto(B + '/#cerca'); await pronta(p); await p.fill('#q', 'polenta sermoneta'); t('ricerca polenta', /Feste della Polenta/.test(await p.locator('#results').innerText()));
  await p.waitForTimeout(700); await p.screenshot({ path: '/tmp/shot/cerca.png' });
  // link condiviso
  await p.goto(B + '/#e-polenta-2027'); await pronta(p); const wa = decodeURIComponent(await p.locator('#wa').first().getAttribute('href'));
  t('WhatsApp porta alla scheda vera', wa.includes(B + '/scheda/festa-sermoneta-polenta#e-polenta-2027'), wa); await p.screenshot({ path: '/tmp/shot/polenta.png' });
  const amico = await nuovo(); await amico.goto(B + '/scheda/festa-sermoneta-polenta#e-polenta-2027'); await pronta(amico); t('amico anonimo vede la scheda', /Feste della Polenta/.test(await testo(amico)) && /17 gennaio 2027/.test(await testo(amico)), amico.url());
  await amico.click('#tabs a >> nth=0', { force: true }).catch(() => {}); 
  const raw = await (await fetch(B + '/scheda/festa-sermoneta-polenta#e-polenta-2027')).text(); t('anteprima con titolo e foto', /og:title" content="[^"]*Polenta/.test(raw) && /og:image" content="https:\/\/[^"]+sermoneta-polenta/.test(raw)); t('scheda leggibile senza script', /17 gennaio 2027/.test(raw));
  // ritorno: indietro del telefono
  const q = await nuovo(); await q.goto(B + '/#cerca'); await pronta(q); await q.evaluate(() => { location.hash = 'e-polenta-2027'; }); await q.waitForTimeout(100); await q.goBack(); await q.waitForTimeout(100); t('tasto indietro', /Trova una festa/.test(await testo(q)));
  // salvate dopo ricarica
  await q.evaluate(() => { location.hash = 'e-polenta-2027'; }); await q.waitForTimeout(100); await q.locator('.heart').first().click(); await q.goto(B + '/#salvate'); await q.reload(); await pronta(q); t('salvate restano', /Polenta/.test(await q.locator('#view').innerText()));
  // raccolta: creata, condivisa, aperta in anonimo, orario cambiato nei dati, stesso link
  await q.goto(B + '/#raccogli-polenta-2027'); await pronta(q); await q.reload(); await pronta(q); await q.fill('#btitle', 'Weekend a Sermoneta'); await q.click('#makeboard'); await q.waitForSelector('#share'); await q.click('#share'); await q.waitForSelector('#copyboard'); const lk = await q.locator('#copyboard').getAttribute('data-copy'); await q.screenshot({ path: '/tmp/shot/raccolta.png' });
  const an = await nuovo(); await an.goto(lk); await pronta(an); t('raccolta anonima', /Weekend a sermoneta/i.test(await testo(an)) && /Orari in aggiornamento|Polenta/.test(await testo(an)));
  const orig = JSON.parse(fs.readFileSync('public/mammuth/data/tutte.json', 'utf8')); orig.flatMap(d => d.editions).find(e => e.id === 'polenta-2027').time = '12:45';
  await an.route('**/data/tutte.json', r => r.fulfill({ json: orig })); await an.reload(); await pronta(an); await an.waitForTimeout(400); t('orario nuovo, stesso link, anonimo', /12:45/.test(await testo(an)) && an.url() === lk, an.url()); await an.screenshot({ path: '/tmp/shot/anonimo.png' });
  // moduli -> WhatsApp
  const f = await nuovo(); await f.context().route('https://wa.me/**', r => r.fulfill({ body: 'wa' })); await f.goto(B + '/#proponi'); await pronta(f); await f.fill('#title', 'Sagra del Carciofo'); await f.fill('#spot', 'Sezze'); await f.fill('#note', 'Prodotto del posto'); await f.fill('#src', 'https://example.org'); const [w] = await Promise.all([f.waitForEvent('popup'), f.click('#send')]); await w.waitForURL(/wa\.me/).catch(() => {}); const u = decodeURIComponent(w.url()); t('proposta su WhatsApp', u.includes('393209712872') && u.includes('Sagra del Carciofo') && u.includes('Sezze, Italia'), u);
  await f.goto(B + '/#segnala-polenta-2027'); await f.waitForSelector('#report'); await f.fill('#time', '11:00'); await f.selectOption('#src', { index: 1 }); const [w2] = await Promise.all([f.waitForEvent('popup'), f.click('#send')]); await w2.waitForURL(/wa\.me/).catch(() => {}); t('segnalazione su WhatsApp', decodeURIComponent(w2.url()).includes('/scheda/festa-sermoneta-polenta#e-polenta-2027'), w2.url()); t('nessuna modifica finta', !/11:00/.test(await f.evaluate(() => { location.hash = 'e-polenta-2027'; return JSON.stringify(S.changes); })));
  // vecchi indirizzi
  for (const [a, s] of [['/mappa', 'Mammuth nel mondo'], ['/eventi', 'Trova una festa'], ['/app', 'Le feste vere'], ['/community', 'Diventa Sentinella'], ['/presidia', 'Diventa Sentinella'], ['/privacy', 'I tuoi diritti'], ['/evento/123', 'non è più disponibile']]) { const x = await nuovo(); await x.goto(B + a); await x.waitForTimeout(900); t('vecchio ' + a, (await testo(x)).includes(s), x.url()); await x.context().close(); }
  { const T = JSON.parse(fs.readFileSync('public/mammuth/data/tutte.json')), nf = T.flatMap(t => t.traditions).length, h = fs.readdirSync('.next/server/app/scheda').filter(f => f.endsWith('.html')).length; t('una pagina per festa', h === nf, h + '/' + nf);
    const u = await nuovo(); await u.goto(B); await pronta(u); const no = await u.evaluate(() => every().filter(e => { location.hash = 'e-' + e.id; const r = route(); return r.v !== 'festa' || r.arg.key !== cardOf(e.terr, e.trad); }).map(e => e.id)); t('ogni data apre la pagina del suo evento', !no.length, no.slice(0, 5));
    await u.goto(B + '/#calendario'); await pronta(u); const cr = []; for (let i = 0; i < 14; i++) { const x = await u.evaluate(() => { const c = [...document.querySelectorAll('#view .card>a')].map(a => findEd(a.getAttribute('href').slice(3))).filter(Boolean).map(e => cardOf(e.terr, e.trad)); return c.filter((x, i) => c.indexOf(x) !== i); }); if (x.length) cr.push(i + ':' + x); await u.click('#mnext'); await u.waitForTimeout(40); } t('calendario: ogni evento una volta al mese', !cr.length, cr.slice(0, 5)); }
  // aspetto: scelta ricordata, anche sulle pagine condivise
  { const m = await nuovo({ colorScheme: 'light' }); await m.goto(B); await pronta(m); const sf = () => m.evaluate(() => getComputedStyle(document.body).backgroundColor); const a = await sf(); await m.click('#aspetto'); await m.click('[data-aspetto=scuro]'); const b = await sf(); await m.goto(B + '/scheda/festa-sermoneta-polenta'); await pronta(m); const c = await sf(); await m.goto(B + '/presidia'); const d = await sf(); await m.click('#aspetto'); await m.click('[data-aspetto=auto]'); t('chiaro e scuro, scelta ricordata', a === 'rgb(255, 255, 255)' && b === c && c === d && b !== a && await sf() === a, [a, b, c, d]); }
  for (const k of ['chiedi', 'consiglio']) { const f = await nuovo(); await f.context().route('https://wa.me/**', r => r.fulfill({ body: 'wa' })); await f.goto(B + '/#' + k + '-polenta-2027'); await f.waitForSelector('#voice'); await f.fill('#note', 'Dove si parcheggia vicino al borgo'); const [w] = await Promise.all([f.waitForEvent('popup'), f.click('#send')]); await w.waitForURL(/wa\.me/).catch(() => {}); const u = decodeURIComponent(w.url()); t(k + ' su WhatsApp', u.includes('393209712872') && u.includes('Dove si parcheggia') && u.includes('festa-sermoneta-polenta'), u); }
  t('scheda inesistente 404', (await fetch(B + '/scheda/e-nulla')).status === 404);
  // dati irraggiungibili
  const g = await nuovo(); await g.route('**/data/**', r => r.abort()); await g.goto(B); await g.waitForSelector('#retry'); t('errore con Riprova', true); await g.unroute('**/data/**'); await g.click('#retry'); await pronta(g); t('riprova funziona', true);
  // telefono vecchio: senza light-dark
  const cssV = fs.readFileSync('public/mammuth/app.css', 'utf8').split('@supports not (color:light-dark(#fff,#000)){')[1].trim().slice(0, -1); const v = await nuovo({ colorScheme: 'dark' }); await v.goto(B + '/#e-polenta-2027'); await pronta(v); await v.evaluate(c => { for (const l of document.querySelectorAll('link[rel=stylesheet]')) if (!0) l.dataset.o = 1; const s = document.createElement('style'); s.textContent = c; document.head.append(s); }, cssV); t('colori chiari di riserva', (await v.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(255, 255, 255)');
  const d = await nuovo({ ...devices['Desktop Chrome'], isMobile: false, viewport: { width: 1280, height: 800 } }); await d.goto(B); await pronta(d); await d.waitForTimeout(500); await d.screenshot({ path: '/tmp/shot/desktop.png' });
  const e2 = await nuovo(); await e2.goto(B + '/presidia'); await e2.screenshot({ path: '/tmp/shot/presidia.png' });
  const vere = err.filter(x => !/Failed to load resource|net::ERR_FAILED/.test(x)); t('nessun errore in console', !vere.length, vere.slice(0, 5)); t('nessuna richiesta fallita', !bad.length, bad.slice(0, 5)); console.log('host esterni', [...ext]);
  console.log(`${ok.length} riuscite, ${ko.length} fallite`); await br.close();
})().catch(e => { console.log('ERR', e.message, ok); process.exit(1); });
