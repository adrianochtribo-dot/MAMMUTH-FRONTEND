// Uso: come percorso.js, poi node collaudi/belfort.js. Apertura Castel Belfort: aspetto, 12 strumenti, collegamenti, tastiera, due temi.
const { chromium } = require('playwright'); const B = process.env.B || 'http://localhost:3100/';
(async () => { const b = await chromium.launch(); let n = 0, ko = 0;
  const giro = async ([nome, w, h, tema]) => { const tel = w < 720, t = (x, ok, d = '') => { n++; if (!ok) { ko++; console.log('NO', nome, tema, x, d); } };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: tel, isMobile: tel, colorScheme: tema, reducedMotion: 'reduce', locale: 'it-IT' }), p = await c.newPage(); p.on('pageerror', e => t('errore ' + e.message, false));
    await p.addInitScript(() => { window.aperti = []; window.open = u => { aperti.push(u); }; });
    const casa = async () => { await p.goto(B + '#scopri'); await p.reload(); await p.waitForSelector('#belfort'); await p.waitForTimeout(250); };
    await casa(); const testo = s => p.textContent(s);
    t('titolo', /Castel Belfort$/.test((await testo('.cb h1')).trim()) && await p.locator('h1').count() === 1); t('tagline', await testo('#cb-tag') === 'la rocca che veglia sulla valle'); t('data', await testo('#cb-data') === 'Spormaggiore · 12 agosto 2017 · 17:40'); t('credito', await testo('.cb-basso>p') === 'Foto Leonardo Convertino');
    t('foto', await p.evaluate(() => { const i = document.querySelector('.cb-foto img'); return i.complete && i.naturalWidth === 1680; }));
    t('claim una volta', (await testo('#view')).split('GLOBAL FOLK & TRADITIONS - Where Communities Come Alive').length === 2);
    t('navigazione', (await p.locator('[data-cb-nav]').allTextContents()).join() === 'Geography,History,Culture,City,Travel Guide,Best places to visit,Blog');
    t('ordine strumenti', (await p.locator('.cb-dock [data-cb-tool]').evaluateAll(l => l.map(e => e.dataset.cbTool))).join() === 'chiama,messaggi,lens,esplora,musica,waitlist,intorno,programma,agenda,organizzatore,racconta,ascolta');
    t('pallini oro', await p.evaluate(() => [...document.querySelectorAll('.cb-fascia i')].every(e => getComputedStyle(e).backgroundColor === 'rgb(201, 154, 60)')));
    t('una navigazione alla volta', !await p.locator('#tasto').isVisible() && !await p.locator('body>header').isVisible());
    t('niente scorrimento laterale', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    t('barra in alto intera', await p.evaluate(() => { const k = document.querySelector('.cb-scheda').getBoundingClientRect(), g = document.querySelector('#cb-comandi').getBoundingClientRect(), q = document.createRange(); q.selectNodeContents(document.querySelector('.cb-barra>p')); return g.right <= k.right - 8 && [...q.getClientRects()].every(r => r.right <= g.left + 1); }));
    t('niente raccolta dati', !await p.locator('input[type=email]').count());
    const usa = async id => { if (tel) { await p.click('[data-cb=foglio]'); await p.waitForTimeout(80); await p.click(`.cb-foglio [data-cb-tool=${id}]`); } else await p.click(`.cb-dock [data-cb-tool=${id}]`); await p.waitForTimeout(80); };
    const pan = `.cb-pannello:visible`, fai = async () => { await p.locator(pan).locator('[data-cb=fai]').click(); await p.waitForTimeout(350); };
    for (const [id, dove] of [['lens', /\/lens$/], ['esplora', /#cerca$/], ['musica', /#cerca/], ['intorno', /#cerca-vicino$/], ['programma', /#calendario$/], ['agenda', /#salvate$/], ['organizzatore', /#proponi$/], ['racconta', /\/lens$/]]) { await casa(); await usa(id); t(id + ' pannello', await p.locator(pan).count() === 1); await fai(); await p.waitForTimeout(200); t(id + ' apre', dove.test(p.url()), p.url()); }
    await casa(); for (const id of ['chiama', 'messaggi', 'waitlist']) { await usa(id); await fai(); } t('WhatsApp solo aperto', await p.evaluate(() => aperti.length === 3 && aperti.every(u => u.startsWith('https://wa.me/')))); 
    await usa('ascolta'); t('ascolta', /Ascolta/.test(await p.locator(pan).textContent())); await p.keyboard.press('Escape'); t('Esc chiude', !await p.locator(pan).count());
    t('fuoco torna', await p.evaluate(() => !!document.activeElement.closest('.cb-t')));
    // Pressione lunga
    const q = p.locator(tel ? '.cb-tel [data-cb-tool=lens]' : '.cb-dock [data-cb-tool=lens]'), r = await q.boundingBox(); await p.mouse.move(r.x + 20, r.y + 20); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(120); t('pressione lunga', await p.locator(pan).locator('.cb-bordo').count() === 1); await p.keyboard.press('Escape');
    // Navigazione, lingua, tema, ricerca, città
    await p.click('[data-cb-nav="0"]'); await p.waitForTimeout(250); t('Geography', /#mappa$/.test(p.url())); t('tasto torna', await p.locator('#tasto').isVisible());
    for (const i of [1, 3, 4, 5, 6]) { await casa(); await p.locator(`[data-cb-nav="${i}"]`).click(); await p.waitForTimeout(150); t('voce ' + i, await p.evaluate(() => scrollY > 300)); }
    if (!tel) t('dopo il dock torna la navigazione', await p.locator('#tasto').isVisible());
    await casa(); await p.click('[data-cb-lang=en]'); t('inglese', await testo('#cb-tag') === 'the fortress watching over the valley'); await p.click('[data-cb-lang=it]');
    await p.click('[data-cb=tema]'); t('tema', await p.evaluate(() => document.documentElement.dataset.tema) === (tema === 'dark' ? 'chiaro' : 'scuro')); await p.reload(); await p.waitForSelector('#belfort'); t('tema ricordato', await p.evaluate(() => document.documentElement.dataset.tema) === (tema === 'dark' ? 'chiaro' : 'scuro')); await p.click('[data-cb=tema]');
    await p.click('[data-cb=cerca]'); await p.fill('#cb-q', 'Siena'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); t('ricerca', /#cerca/.test(p.url()) && /Palio di Siena/.test(await testo('#view')));
    await casa(); await p.click('[data-cb-citta=Venezia]'); await p.waitForTimeout(500); t('città', /Festa del Redentore/.test(await testo('#view')));
    await casa(); const piccoli = await p.evaluate(() => [...document.querySelectorAll('.cb button,.cb-tel button,.cb-fascia button')].filter(e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width && !e.matches('[data-cb-nav],[data-cb-lang],.cb-fuori') && (r.width < 44 || r.height < 44); }).map(e => e.outerHTML.slice(0, 60))); t('tocco almeno 44', !piccoli.length, piccoli.join());
    if (tel) { await p.click('[data-cb=foglio]'); t('foglio 12', await p.locator('.cb-foglio [data-cb-tool]').count() === 12); await p.mouse.click(100, 60); t('foglio si chiude fuori', !await p.locator('.cb-foglio').count()); }
    await c.close(); };
  await Promise.all([['telefono', 390, 844, 'light'], ['telefono', 390, 844, 'dark'], ['piccolo', 320, 568, 'light'], ['computer', 1440, 900, 'light'], ['computer', 1440, 900, 'dark'], ['tablet', 768, 1024, 'dark'], ['orizzontale', 844, 390, 'light']].map(g => giro(g).catch(e => { ko++; console.log('NO', g[0], g[3], e.message.split('\n').slice(0, 3).join(' ')); })));
  await b.close(); console.log(`apertura Belfort: ${n - ko}/${n}`); })();
