// Uso: come percorso.js, poi node collaudi/tasto.js. Con FOTO=/cartella salva le immagini.
// Il tasto di navigazione: stati, percorso, Indietro, punto di lettura, tastiera fisica e virtuale, senza rete, temi, misure.
const { chromium, devices } = require('playwright'); const B = 'http://localhost:3100';
const FORME = [['piccolo', { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }], ['iPhone', devices['iPhone 13']], ['Android', devices['Pixel 5']], ['tablet', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }], ['orizzontale', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }], ['computer', { viewport: { width: 1440, height: 900 } }]];
const SOLO = process.env.FORMA; // una forma sola, per ripetere in fretta
(async () => {
  const b = await chromium.launch(); let ko = 0, n = 0;
  const uno = async ([forma, d]) => { for (const tema of ['light', 'dark']) {
    const c = await b.newContext({ serviceWorkers: 'block', ...d, defaultBrowserType: undefined, colorScheme: tema, locale: 'it-IT' }), p = await c.newPage(), lungo = forma !== 'computer';
    const t = (nome, ok, x = '') => { n++; if (!ok) { ko++; console.log('NO', forma, tema, nome, x); } };
    p.on('pageerror', e => t('errore ' + e.message, false));
    const pronta = () => p.waitForSelector('body[data-view]'), foto = nome => process.env.FOTO && p.screenshot({ path: `${process.env.FOTO}/${forma}-${tema}-${nome}.png` });
    const ora = () => p.evaluate(() => ({ nome: document.querySelector('.tasto-ora span').textContent, attiva: [...document.querySelectorAll('#tasto [aria-current]')].map(a => a.dataset.sezione + ':' + a.getAttribute('aria-current')).join(), aperto: document.getElementById('tasto').hasAttribute('data-aperto'), y: Math.round(scrollY), h: location.hash }));
    const vai = async v => { if (lungo) { await p.click('.tasto-ora'); await p.waitForTimeout(380); } await p.click(`[data-sezione=${v}]`); await p.waitForTimeout(350); };
    await p.goto(B + '/#calendario'); await pronta(); await p.waitForTimeout(500); await foto('calendario');
    let o = await ora(); t('chiuso su Calendario', o.nome === 'Calendario' && o.attiva === 'calendario:page' && !o.aperto, JSON.stringify(o));
    t('una sola navigazione', await p.locator('#tasto').count() === 1 && !await p.locator('nav.tabs').count());
    if (lungo) {
      await p.click('.tasto-ora'); await p.waitForTimeout(420); await foto('aperto'); t('aperto', (await ora()).aperto && await p.getAttribute('.tasto-ora', 'aria-expanded') === 'true');
      const m = await p.evaluate(() => { const v = document.querySelector('.tasto-vetro').getBoundingClientRect(), l = document.getElementById('tabs'); return { dentro: v.top >= 0 && v.bottom <= innerHeight && v.left >= 0 && v.right <= innerWidth, scorre: l.scrollHeight - l.clientHeight, bassi: [...document.querySelectorAll('#tasto a,#tasto button')].filter(e => { const r = e.getBoundingClientRect(); return r.height < 48 || r.width < 48; }).length }; });
      t('pannello intero e voci da 48', m.dentro && m.scorre <= 0 && !m.bassi, JSON.stringify(m));
      await p.mouse.click(6, 80); await p.waitForTimeout(300); o = await ora(); t('tocco fuori chiude e resta', !o.aperto && o.nome === 'Calendario' && o.h === '#calendario', JSON.stringify(o));
      await p.click('.tasto-ora'); await p.keyboard.press('ArrowDown'); t('frecce', await p.evaluate(() => document.activeElement.dataset.sezione) === 'salvate');
      await p.keyboard.press('Escape'); t('Esc chiude e rende il fuoco', !(await ora()).aperto && await p.evaluate(() => document.activeElement.className) === 'tasto-ora');
      await p.waitForTimeout(300);
    }
    // Filtri, punto di lettura, Indietro.
    await vai('cerca'); await p.fill('#q', 'carnevale'); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(150); await p.evaluate(() => scrollTo(0, 500)); await p.waitForTimeout(400); const y = (await ora()).y;
    await vai('mappa'); o = await ora(); t('Mappa attiva e in alto', o.attiva === 'mappa:page' && o.h === '#mappa' && o.y === 0 && !o.aperto, JSON.stringify(o));
    await vai('cerca'); o = await ora(); t('ritrova filtro e punto', await p.inputValue('#q') === 'carnevale' && Math.abs(o.y - y) < 4, JSON.stringify(o) + y);
    await p.waitForTimeout(700); await p.goBack(); await p.waitForTimeout(350); o = await ora(); t('Indietro', o.attiva === 'mappa:page', JSON.stringify(o)); await p.waitForTimeout(700); await p.goBack(); await p.waitForTimeout(350); o = await ora(); t('Indietro al punto', o.attiva === 'cerca:page' && Math.abs(o.y - y) < 4, JSON.stringify(o) + y);
    if (lungo) { // La tastiera virtuale: il tasto si toglie mentre si scrive.
      await p.evaluate(() => scrollTo(0, 0)); await p.focus('#q'); await p.waitForTimeout(100); t('nascosto mentre si scrive', !await p.isVisible('.tasto-ora')); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(400); t('torna dopo', await p.isVisible('.tasto-ora'));
    }
    // Scheda con azione in basso: niente coperture, nemmeno a fondo pagina.
    await p.goto(B + '/#e-polenta-2027'); await p.reload(); await pronta(); await p.waitForTimeout(500); await foto('scheda'); o = await ora(); t('scheda sotto Cerca', o.attiva === 'cerca:true', JSON.stringify(o));
    const libero = () => p.evaluate(() => { const v = document.querySelector('.tasto-vetro').getBoundingClientRect(), c = document.querySelector('.cta'); if (!c) return true; const k = c.getBoundingClientRect(), tocca = r => !(v.right <= r.left || v.left >= r.right || v.bottom <= r.top || v.top >= r.bottom); return innerWidth >= 1000 && innerHeight > 500 ? v.bottom <= k.top : v.top >= k.top && v.bottom <= k.bottom && ![...c.querySelectorAll('strong,span,.btn')].some(e => tocca(e.getBoundingClientRect())) && Math.min(v.width, v.height) >= 44; }); t('non copre l’azione né le date', await libero());
    await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(500); t('fondo pagina leggibile', await p.evaluate(() => document.querySelector('.piede a').getBoundingClientRect().bottom <= document.querySelector('.tasto-vetro').getBoundingClientRect().top || innerWidth >= 1000)); await foto('fondo');
    // Scorrimento.
    if (!lungo) await p.mouse.move(700, 600); await p.evaluate(() => scrollTo(0, 100)); await p.waitForTimeout(400);
    const r = await p.evaluate(async () => { const g = document.getElementById('tasto'); scrollTo(0, 400); await new Promise(q => setTimeout(q, 60)); const giu = g.hasAttribute('data-ridotto'); await new Promise(q => setTimeout(q, 320)); return [giu, g.hasAttribute('data-ridotto')]; }); t('si riduce e torna', r[0] && !r[1], r);
    // Salvate, pagina inesistente, pagine a sé, senza rete.
    await p.evaluate(() => scrollTo(0, 0)); await p.locator('.heart').first().click(); await p.waitForTimeout(80); t('badge', await p.locator('.tasto-badge').textContent() === '1' && await p.getAttribute('[data-sezione=salvate]', 'aria-label') === 'Salvate, 1');
    await p.goto(B + '/#pagina-che-non-esiste'); await p.waitForTimeout(400); o = await ora(); t('pagina non disponibile', o.h === '#scopri' && /non disponibile/.test(await p.textContent('#toast')), JSON.stringify(o));
    for (const [u, a] of [['/presidia', 'presidia:page'], ['/privacy', ''], ['/niente', '']]) { await p.goto(B + u); await p.waitForTimeout(200); o = await ora(); t(u, o.attiva === a && await p.isVisible(lungo ? '.tasto-ora' : '#tabs'), JSON.stringify(o)); if (u === '/presidia') await foto('presidia'); }
    await vai('mappa'); await pronta(); t('da pagina a sé ad app', (await ora()).attiva === 'mappa:page');
    await c.setOffline(true); await p.waitForTimeout(80); if (lungo) { await p.click('.tasto-ora'); await p.waitForTimeout(400); t('avviso senza rete', await p.isVisible('.tasto-rete')); await foto('senza-rete'); await p.click('[data-sezione=presidia]', { force: true }); await p.waitForTimeout(100); t('pagina di rete ferma', new URL(p.url()).pathname === '/'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); } await vai('calendario'); t('senza rete si naviga', (await ora()).attiva === 'calendario:page' && await p.isVisible('.cal'));
    await c.close(); } };
  await Promise.all(FORME.filter(f => !SOLO || f[0] === SOLO).map(uno));
  // Movimento ridotto: nessuna animazione di misura.
  const p = await (await b.newContext({ serviceWorkers: 'block', ...devices['iPhone 13'], defaultBrowserType: undefined, reducedMotion: 'reduce' })).newPage(); await p.goto(B + '/#calendario'); await p.waitForSelector('body[data-view]'); await p.click('.tasto-ora'); n++; if (await p.evaluate(() => document.querySelector('.tasto-vetro').getAnimations({ subtree: true }).length)) { ko++; console.log('NO animazioni con movimento ridotto'); }
  console.log(`${n - ko}/${n}`); process.exitCode = ko ? 1 : 0; await b.close();
})();
