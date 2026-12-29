// Uso: come percorso.js, poi node collaudi/porte.js. PRIMA=/percorso/fotografia-prima.json confronta gli identificativi. FOTO=/cartella salva le immagini.
// Tendine «Per nazione» e risposta al tocco: parità, porte, ricerca, ritorno, interruttore, stato premuto, comandi muti.
const { chromium, devices } = require('playwright'), fs = require('fs'); const B = process.env.B || 'http://localhost:3100';
const FORME = [['telefono', { ...devices['iPhone 13'], defaultBrowserType: undefined }], ['piccolo', { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }], ['computer', { viewport: { width: 1440, height: 900 } }]];
const IDS = ['europa', 'asia', 'americhe', 'africa', 'oceania', 'da-raccogliere'];
(async () => {
  const b = await chromium.launch(); let ko = 0, n = 0;
  const uno = async (forma, d, tema, lingua = 'it') => {
    const c = await b.newContext({ serviceWorkers: 'block', ...d, colorScheme: tema, locale: 'it-IT' }), p = await c.newPage(), chi = `${forma} ${tema} ${lingua}`;
    const t = (nome, ok, x = '') => { n++; if (!ok) { ko++; console.log('NO', chi, nome, typeof x === 'string' ? x : JSON.stringify(x)); } };
    p.on('pageerror', e => t('errore ' + e.message, false)); p.on('console', m => m.type() === 'error' && t('console ' + m.text(), false));
    const apri = async (h, q = '') => { await p.goto(`${B}/?lingua=${lingua}${q}#${h}`); await p.reload(); await p.waitForSelector('body[data-view]', { state: 'attached' }); await p.waitForSelector('#view h1', { state: 'attached' }); await p.waitForTimeout(300); };
    const foto = nome => process.env.FOTO && p.screenshot({ path: `${process.env.FOTO}/${forma}-${tema}-${lingua}-${nome}.jpg`, type: 'jpeg', quality: 82 });
    const largo = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), hash = () => p.evaluate(() => location.hash);
    await apri('scopri');
    // Parità con la fotografia presa prima del modulo.
    const ora = await p.evaluate(() => ({ feste: Object.values(S.terr).flatMap(x => x.traditions.map(y => x.id + '/' + y.id)).sort(), edizioni: Object.values(S.terr).flatMap(x => x.editions.map(e => e.id)).sort(), chiavi: Object.keys(S), coperte: covered().map(c => c.cc), mancanti: S.countries.filter(c => !destsOf(c.cc).length).map(c => c.cc) }));
    if (process.env.PRIMA) { const f = JSON.parse(fs.readFileSync(process.env.PRIMA)); t('feste identiche', String(ora.feste) === String([...f.feste].sort()), ora.feste.length + ' su ' + f.feste.length); if (ora.edizioni?.length) t('edizioni identiche', String(ora.edizioni) === String([...f.edizioni].sort()), ora.edizioni.length + ' su ' + f.edizioni.length); else t('edizioni leggibili', false, ora.chiavi); }
    t('sei porte', await p.locator('.porta').count() === 6); t('niente larghezza in più', await largo() <= 0, await largo());
    const testo = await p.evaluate(() => document.querySelector('.porte').innerText); t('nessuna chiave a vista', !/porte\.|\{|undefined|NaN/.test(testo), testo);
    await p.locator('.porte').scrollIntoViewIfNeeded(); await p.evaluate(() => { const y = document.querySelector('#cb-nazioni').getBoundingClientRect().top + scrollY; scrollTo(0, y - 90); }); await p.waitForTimeout(600); await foto('porte');
    const rotte = await p.evaluate(() => [...document.querySelectorAll('.porta img')].filter(i => i.complete && !i.naturalWidth).length); t('foto delle porte', !rotte, rotte);
    // Ogni nazione dell'elenco di prima è dietro una porta; ogni assente è nella sesta.
    const trovati = [];
    for (const id of IDS) {
      await apri('mondo-' + id); const v = await p.evaluate(() => ({ h: document.querySelector('#view h1').innerText, lead: document.querySelector('#view .lead').innerText, cc: [...document.querySelectorAll('#porte-dentro a[href^="#paese-"]')].map(a => a.getAttribute('href').slice(7)), nota: document.querySelector('#view .note').innerText, briciole: document.querySelectorAll('#porte-indietro').length }));
      t(id + ' contenuto', v.cc.length && v.h && !/porte\.|\{|undefined|NaN|Invalid/.test(v.h + v.lead + v.nota) && v.briciole === 1, v); t(id + ' larghezza', await largo() <= 0, await largo()); trovati.push([id, v.cc]);
      if (id === 'europa' || id === 'da-raccogliere') { if (id !== 'europa') { await p.locator('#porte-dentro summary').first().click(); await p.waitForTimeout(150); } await foto(id); }
    }
    const pres = trovati.slice(0, 5).flatMap(x => x[1]); t('nazioni con feste, una volta sola', pres.length === new Set(pres).size && String(pres.sort()) === String(ora.coperte.sort()), [pres.length, ora.coperte.length]);
    t('nazioni assenti, tutte', String(trovati[5][1].sort()) === String(ora.mancanti.sort()), [trovati[5][1].length, ora.mancanti.length]);
    // Ricerca interna.
    await apri('mondo-europa'); const nome = await p.evaluate(() => S.countries.find(x => x.cc === 'it').name); await p.fill('#porte-q', nome.slice(0, 4)); await p.waitForTimeout(150); t('ricerca trova', await p.locator('#porte-dentro a[href="#paese-it"]').count() === 1 && await p.evaluate(() => document.activeElement.id) === 'porte-q');
    await p.fill('#porte-q', 'zzz<b>'); await p.waitForTimeout(150); t('ricerca senza esito', await p.locator('#porte-dentro .empty').count() === 1 && !await p.locator('#porte-dentro b').count()); await p.fill('#porte-q', ''); t('ricerca svuotata', await p.locator('#porte-dentro a').count() === trovati[0][1].length);
    // Avanti e indietro, con il punto di lettura.
    await apri('scopri'); const porta = p.locator('.porta[href="#mondo-asia"]'); await porta.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); const y = await p.evaluate(() => scrollY); await porta.click(); await p.waitForTimeout(500); t('porta apre', await hash() === '#mondo-asia');
    await p.locator('#porte-dentro a').first().click(); await p.waitForTimeout(500); t('nazione apre', /^#paese-/.test(await hash())); await p.goBack(); await p.waitForTimeout(500); t('indietro alla porta', await hash() === '#mondo-asia');
    await p.click('#porte-indietro'); await p.waitForTimeout(900); const y2 = await p.evaluate(() => scrollY); t('Indietro a Scopri', /^(#scopri)?$/.test(await hash())); if (Math.abs(y2 - y) > 8) t('punto di lettura', false, [y, y2]);
    await apri('mondo-africa'); await p.click('#porte-indietro'); await p.waitForTimeout(500); t('Indietro da link diretto', await hash() === '#scopri');
    // Indirizzi di prima e interruttore.
    for (const h of ['paese-it', 'paese-fr', 'mappa', 'calendario', 'cerca', 'salvate']) { await apri(h); t('indirizzo ' + h, await hash() === '#' + h && await p.locator('#view h1').count() === 1); }
    await apri('mondo-atlantide'); t('porta inesistente non rompe', await p.locator('#view h1').count() === 1);
    await apri('scopri', '&tendine=no'); t('interruttore: elenco di prima', !await p.locator('.porta').count() && await p.evaluate(() => document.querySelectorAll('.nations a[href^="#paese-"]').length) >= ora.coperte.length);
    // Risposta al tocco: lo stato premuto cambia davvero l'aspetto.
    if (forma === 'computer') {
      for (const [h, s] of [['scopri', '.porta'], ['scopri', '[data-cb=cerca]'], ['mondo-europa', '.nations a'], ['mondo-europa', '#porte-indietro'], ['mappa', '#zin'], ['mondo-da-raccogliere', 'summary']]) {
        await apri(h); const e = p.locator(s).first(); await e.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const q = await e.boundingBox(); await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2); const st = () => e.evaluate(x => getComputedStyle(x).filter + getComputedStyle(x).transform);
        const fermo = await st(); await p.mouse.down(); await p.waitForTimeout(250); const giu = await st(); await p.mouse.move(2, 2); await p.mouse.up(); t('premuto ' + h + ' ' + s, fermo !== giu, fermo + ' ' + giu);
      }
    }
    // I comandi muti: rispondono oppure sono spenti.
    await apri('mappa'); t('Riduci spento a mappa intera', await p.isDisabled('#zout') && !await p.isDisabled('#zin'));
    let k = 0; while (!await p.isDisabled('#zin') && k++ < 12) { await p.click('#zin'); await p.waitForTimeout(120); } t('Ingrandisci si spegne al massimo', k > 1 && k < 12, String(k)); t('fuoco passa a Riduci', await p.evaluate(() => document.activeElement.id) === 'zout'); await p.click('#zout'); await p.waitForTimeout(150); t('Ingrandisci torna', !await p.isDisabled('#zin'));
    await apri('scopri'); await p.locator('[data-cb=cerca]:visible').first().click(); await p.waitForTimeout(200); await p.locator('#cb-cerca button').first().click(); await p.waitForTimeout(250); const av = await p.evaluate(() => ({ f: document.activeElement.id, t: document.getElementById('toast')?.innerText || document.querySelector('.toast')?.innerText })); t('Cerca vuoto risponde', av.f === 'cb-q' && !!av.t, av);
    await apri('atlante-IT'); t('atlante-XX senza falso errore', await p.locator('#view h1').count() === 1 && !await p.locator('#view .empty').count(), await hash());
    await c.close();
  };
  if (process.env.PARTE !== '2')   await Promise.all([uno(...FORME[0], 'dark'), uno(...FORME[2], 'light'), uno(...FORME[1], 'light', 'en')]);
  if (process.env.PARTE !== '1')   await Promise.all([uno(...FORME[0], 'light'), uno(...FORME[2], 'dark'), uno(...FORME[1], 'dark', 'ko')]);
  console.log(`${n - ko} su ${n}`); await b.close(); process.exitCode = ko ? 1 : 0;
})();
