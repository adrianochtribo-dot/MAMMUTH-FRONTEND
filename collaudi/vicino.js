// Uso: come percorso.js, poi node collaudi/vicino.js. Con FOTO=/cartella salva le immagini.
// Ricerca per luogo: campo unico, raggio, filtri, «Vicino a me» concesso e negato, livelli, zona vuota, rete assente, riservatezza.
const { chromium, devices } = require('playwright'); const B = 'http://localhost:3100';
const LATINA = { latitude: 41.467612, longitude: 12.903745 };
const FORME = [['piccolo', { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }], ['iPhone', devices['iPhone 13']], ['tablet', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }], ['computer', { viewport: { width: 1440, height: 900 } }]];
(async () => {
  const b = await chromium.launch(); let ko = 0, n = 0;
  const uno = async ([forma, d], tema) => {
    const t = (nome, ok, x = '') => { n++; if (!ok) { ko++; console.log('NO', forma, tema, nome, x); } };
    const nuovo = async (o = {}) => { const c = await b.newContext({ serviceWorkers: 'block', ...d, defaultBrowserType: undefined, colorScheme: tema, locale: 'it-IT', timezoneId: 'Europe/Rome', geolocation: LATINA, permissions: ['geolocation'], ...o }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => t('errore ' + e.message, false)); return p; };
    const vai = async (p, h) => { await p.goto(B + '/' + h); await p.waitForSelector('body[data-view]'); }, testo = p => p.locator('#view').innerText(), foto = (p, nome) => process.env.FOTO && p.screenshot({ path: `${process.env.FOTO}/${forma}-${tema}-${nome}.png` });
    const largo = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), numero = s => +(s.match(/(\d+) fest[ae]/) || [])[1];

    const p = await nuovo(), rete = []; p.on('request', r => rete.push(r.url() + (r.postData() || '')));
    await vai(p, '#cerca'); await foto(p, '1-avvio');
    t('la posizione non parte da sola', !await p.locator('.raggi').count() && /Vicino a me/.test(await testo(p)));
    t('esplora per luogo', await p.locator('.riga').count() === 4, await testo(p));

    // Mentre scrivi: luoghi e feste divisi, una riga per cosa.
    await p.fill('#q', 'sermo'); await p.waitForSelector('.intorno'); await foto(p, '2-scrivi');
    let r = await p.evaluate(() => ({ g: [...document.querySelectorAll('.gruppo')].map(x => x.textContent), l: [...document.querySelectorAll('.riga strong')].map(x => x.textContent), b: document.querySelector('.riga b')?.textContent, f: document.activeElement.id }));
    t('due gruppi', r.g.join() === 'Luoghi,Feste', r.g); t('nessuna riga ripetuta', new Set(r.l).size === r.l.length, r.l); t('lettere in grassetto e fuoco nel campo', r.b === 'Sermo' && r.f === 'q', JSON.stringify(r));
    const attese = numero(await p.locator('.intorno small').innerText()); await p.click('.intorno a'); await p.waitForSelector('.raggi');
    t('intorno a Sermoneta: stesso numero annunciato', numero(await p.locator('.conta').innerText()) === attese && attese > 10, attese);
    for (const [q, atteso] of [['Milano', /Milano/], ['parigi', /Parigi/], ['lazio', /Regione/], ['romania', /Nazione/], ['valletta', /Valletta/], ['siviglia', /Siviglia/], ['L’Aquila', /L’Aquila|L'Aquila/]]) { await vai(p, '#cerca'); await p.reload(); await p.waitForSelector('#q'); await p.fill('#q', q); const ok = await p.waitForFunction(s => new RegExp(s).test(document.querySelector('.righe')?.innerText || ''), atteso.source, { timeout: 4000 }).catch(() => null); t('trova ' + q, ok, (await testo(p)).slice(0, 200)); }
    await p.fill('#q', 'zzqqxx'); await p.waitForTimeout(700); t('nulla trovato, detto chiaro', /Nessun risultato per «zzqqxx»/.test(await testo(p)));
    await p.click('#svuota'); t('X torna all’avvio', /Esplora per luogo/.test(await testo(p)) && await p.inputValue('#q') === '');
    t('ricerche recenti', /Ricerche recenti[\s\S]*Sermoneta/.test(await testo(p))); await p.click('#scorda'); t('recenti cancellate', !/Ricerche recenti/.test(await testo(p)));

    // Vicino a me.
    await p.click('#vicino'); await p.waitForSelector('.raggi'); await p.waitForSelector('.lead:has-text("Zona di Latina")'); await foto(p, '3-vicino');
    const km = () => p.evaluate(() => { const o = {}; for (const g of ['date', 'attesa']) o[g] = [...document.querySelectorAll(`#grid-${g} .km`)].map(x => +(x.textContent.match(/\d+/)[0])); return o; });
    const conti = []; for (const k of [10, 25, 50, 100]) { await p.click('#r-' + k); await p.waitForTimeout(120); const o = await km(); conti.push(numero(await p.locator('.conta').innerText())); t(`raggio ${k}: entro la distanza e in ordine`, [...o.date, ...o.attesa].every(x => x <= k) && Object.values(o).every(l => l.every((x, i) => !i || l[i - 1] <= x)), JSON.stringify(o)); t(`raggio ${k}: scelto e fuoco fermo`, await p.evaluate(k => document.activeElement.id === 'r-' + k && document.activeElement.getAttribute('aria-pressed') === 'true', k)); }
    t('più raggio, più feste', conti.every((x, i) => !i || x >= conti[i - 1]) && conti[3] > conti[0], conti);
    t('una scheda per festa', await p.evaluate(() => { const l = [...document.querySelectorAll('#results .card>a')].map(a => { const x = a.getAttribute('href').slice(1), e = x.startsWith('e-') && findEd(x.slice(2)); return e ? cardOf(e.terr, e.trad) : x; }); return new Set(l).size === l.length; }));
    if (forma === 'computer') { await p.click('#r-25'); await p.waitForSelector('.mapparaggio .shape', { state: 'attached' }); await p.waitForTimeout(300); r = await p.evaluate(() => ({ p: [...document.querySelectorAll('.mapparaggio .pin text')].reduce((a, x) => a + +x.textContent, 0), n: +document.querySelector('.conta').textContent.match(/\d+/)[0], v: (q => q.top >= 0 && q.left > innerWidth / 2)(document.querySelector('.mapparaggio svg').getBoundingClientRect()) })); t('mappa: segnaposto uguali all’elenco', r.p === r.n && r.v, JSON.stringify(r)); } else t('niente mappa accanto', !await p.locator('.mapparaggio').count());
    await p.selectOption('#tipofesta', 'sagra'); await p.waitForTimeout(100); t('filtro per tipo', await p.evaluate(() => [...document.querySelectorAll('#results .card .over')].every(x => x.textContent.startsWith('Sagra'))) && await p.locator('#azzera').isVisible());
    await p.selectOption('#when', 'data'); t('scelta del giorno', await p.locator('#onday').isVisible()); await p.fill('#onday', '2027-01-17'); await p.waitForTimeout(150); t('filtro per giorno', /Feste della Polenta/.test(await p.locator('#results').innerText()));
    await p.click('#azzera'); t('filtri tolti', !await p.locator('#azzera').isVisible() && await p.inputValue('#tipofesta') === 'tutte');
    t('la posizione non esce', !rete.some(u => /41[.,]46|12[.,]90/.test(u)) && !/41\.4|12\.9/.test(p.url()) && !await p.evaluate(() => /41\.4[67]|12\.90/.test(JSON.stringify(localStorage) + JSON.stringify(sessionStorage))));
    // Apri una festa e torna: stesso raggio, stesso punto.
    await p.click('#r-50'); await p.evaluate(() => scrollTo(0, 600)); await p.waitForTimeout(300); const y = await p.evaluate(() => scrollY); await p.evaluate(() => { location.hash = 'e-polenta-2027'; }); await p.waitForTimeout(700); await p.goBack(); await p.waitForTimeout(500); t('Indietro ritrova raggio e punto', await p.getAttribute('#r-50', 'aria-pressed') === 'true' && Math.abs(await p.evaluate(() => scrollY) - y) < 5, y);
    await p.evaluate(() => { location.hash = 'mappa'; }); await p.waitForTimeout(200); await p.click('[data-sezione=vicino]'); await p.waitForTimeout(300); t('la voce Vicino a me ritrova la ricerca', /#cerca-vicino$/.test(p.url()) && await p.getAttribute('#r-50', 'aria-pressed') === 'true' && !/vicino/.test(await p.getAttribute('[data-sezione=cerca]', 'href')));
    await p.goto(B + '/#cerca-vicino'); await p.reload(); await p.waitForSelector('#vicino'); t('dopo la ricarica la posizione si richiede di nuovo al tocco', !await p.locator('.raggi').count());

    // Livelli.
    await vai(p, '#cerca-livello-it-lt'); await p.waitForSelector('#qui'); await foto(p, '4-livelli'); const tot = numero(await p.locator('.lead').innerText()); t('percorso Mondo, Italia, Lazio', /Mondo[\s\S]*Italia[\s\S]*Lazio/.test(await p.locator('.crumbs').innerText())); await p.click('#qui'); await p.waitForSelector('.conta'); t('provincia: stesso totale', numero(await p.locator('.conta').innerText()) === tot, tot);
    for (const x of ['mondo', 'it', 'mt', 'it-trentinoaltoadige', 'it-21']) { await vai(p, '#cerca-livello-' + x); await p.waitForTimeout(100); t('livello ' + x, await p.locator('.riga').count() > 0 && await largo(p) <= 0, await largo(p)); }

    // Una tradizione con più edizioni resta una pagina sola, con una riga nella ricerca.
    await vai(p, '#cerca'); await p.fill('#q', 'lepanto'); await p.waitForSelector('#results .card, .riga'); await p.waitForTimeout(400); t('Lepanto: una sola festa', await p.evaluate(() => new Set([...document.querySelectorAll('#view a[href*=lepanto], #view a[href*="festa-sermoneta-lepanto"]')].map(a => { const x = a.getAttribute('href').slice(1), e = x.startsWith('e-') && findEd(x.slice(2)); return e ? cardOf(e.terr, e.trad) : x; })).size) === 1);

    // Zona vuota.
    await p.evaluate(() => { S.raggio = 25; }); await vai(p, '#cerca-intorno-c015146'); await p.waitForSelector('.conta'); t('Milano ha feste vicine', numero(await p.locator('.conta').innerText()) > 0); { // Il Comune italiano con la festa più vicina a circa 45 km: si ricalcola, perché il catalogo cresce.
      const D = require('../public/mammuth/geo/punti.json').it, F = Object.values(require('../public/mammuth/geo/coordinate.json')), km = (a, b, c, d) => 111 * Math.hypot(a - c, (b - d) * Math.cos(a * Math.PI / 180));
      const [codice] = D.map(([, , la, lo, id]) => [id, Math.min(...F.map(([x, y]) => km(la, lo, x, y)))]).sort((a, b) => Math.abs(a[1] - 45) - Math.abs(b[1] - 45))[0]; await vai(p, '#cerca-intorno-c' + codice); } await p.waitForSelector('.empty'); await foto(p, '5-vuoto'); t('zona vuota con le più vicine', /Nessuna festa entro 25 km/.test(await testo(p)) && /Le più vicine con data/.test(await testo(p)));
    await p.click('.empty [data-raggio]'); await p.waitForSelector('.conta'); t('allarga il raggio', numero(await p.locator('.conta').innerText()) > 0);
    await vai(p, '#cerca-intorno-c999999'); await p.waitForSelector('.empty'); t('luogo inesistente', /non corrisponde a un luogo/.test(await testo(p)));
    t('niente fuori schermo', await largo(p) <= 0);

    // Permesso negato, poi testo.
    const q = await nuovo({ permissions: [] }); await vai(q, '#cerca'); await q.click('#vicino'); await q.waitForSelector('#negata'); await foto(q, '6-negata'); t('negata: spiegazione e punti di partenza', /Scrivi un comune/.test(await testo(q)) && await q.locator('.riga').count() > 5 && await q.evaluate(() => document.activeElement.id) === 'negata');
    await q.fill('#q', 'latina'); await q.waitForSelector('.intorno'); await q.click('.intorno a'); await q.waitForSelector('.conta'); t('negata: la ricerca funziona lo stesso', numero(await q.locator('.conta').innerText()) > 10);
    // Rete assente sui file dei luoghi: le feste si cercano comunque.
    const g = await nuovo(); await g.route('**/geo/**', r => r.abort()); await vai(g, '#cerca'); await g.fill('#q', 'polenta'); await g.waitForSelector('[data-riprova]'); t('senza elenco dei comuni le feste restano', /Feste della Polenta/.test(await testo(g))); await vai(g, '#cerca-intorno-it-059011'); await g.waitForSelector('#riprova'); await g.unroute('**/geo/**'); await g.click('#riprova'); await g.waitForSelector('.raggi'); t('Riprova funziona', true);
    // Dalla home.
    const h = await nuovo(); await vai(h, ''); await h.fill('#q0', 'latina'); await h.press('#q0', 'Enter'); await h.waitForSelector('#results .card'); await h.waitForSelector('.intorno'); t('dalla home ai risultati, con «intorno a»', /Cerca intorno a Latina/.test(await testo(h))); await foto(h, '7-testo');
    for (const x of [p, q, g, h]) await x.context().close();
  };
  const coda = FORME.flatMap(f => ['light', 'dark'].map(t => [f, t])); await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = coda.shift());) await uno(...x).catch(e => { ko++; console.log('NO', x[0][0], x[1], e.message.split('\n').slice(0, 3).join(' ')); }); }));
  console.log(`${n - ko}/${n} controlli superati`); await b.close(); process.exit(ko ? 1 : 0);
})();
