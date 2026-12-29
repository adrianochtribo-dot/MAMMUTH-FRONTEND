// Uso: come percorso.js, poi node collaudi/tastiera.js.
// Solo tastiera: ogni comando si raggiunge con Tab, il fuoco si vede e non resta coperto. Poi testo al 200% senza tagli.
const { chromium } = require('playwright'); const B = 'http://localhost:3100/';
const PAGINE = ['', '#cerca', '#cerca-intorno-it-059011', '#mappa', '#calendario', '#e-polenta-2027', '#meta-sermoneta', '#proponi', 'privacy', 'lens'];
const FORME = [[390, 844], [768, 1024], [1440, 900]];
(async () => {
  const b = await chromium.launch(); let ko = 0; const errore = t => { ko++; console.log('NO', t); };
  const apri = async (p, u) => { await p.goto('about:blank'); await p.goto(B + u); await p.waitForSelector('main h1'); await p.waitForTimeout(400); };
  const uno = async ([width, height]) => {
    const p = await (await b.newContext({ serviceWorkers: 'block', locale: 'it-IT', viewport: { width, height }, reducedMotion: 'reduce' })).newPage();
    for (const u of PAGINE) {
      const n = `${width} ${u || 'home'}`; await apri(p, u); const visti = new Set(), male = new Set();
      for (let i = 0; i < 45; i++) {
        await p.keyboard.press('Tab'); await p.waitForTimeout(100);
        const r = await p.evaluate(() => {
          const e = document.activeElement; if (!e || e === document.body) return null;
          const s = getComputedStyle(e), q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
          const sopra = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y) : null;
          e.dataset.t ||= Math.random();
          return { dove: [q.left, q.top, q.right, q.bottom].map(Math.round) + ' ' + (sopra && sopra.outerHTML.slice(0, 60)), id: e.dataset.t, nome: e.tagName + ' ' + (e.id || e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40), fuoco: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== 'none' || [...e.querySelectorAll('circle')].some(c => parseFloat(getComputedStyle(c).strokeWidth) >= 4), libero: !!sopra && (e.contains(sopra) || sopra.contains(e)) };
        });
        if (!r || visti.has(r.id)) break; visti.add(r.id);
        if (!r.fuoco) male.add('fuoco invisibile: ' + r.nome); if (!r.libero) male.add('fuoco coperto: ' + r.nome + ' ' + r.dove);
      }
      if (visti.size < 5) male.add('solo ' + visti.size + ' comandi raggiunti');
      if (male.size) errore(n + ' ' + [...male].slice(0, 5).join(' | '));
      await apri(p, u); await p.addStyleTag({ content: 'html{zoom:2}' }); await p.waitForTimeout(150);
      if (width > 1000) { const t = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (t > 1) errore(`${n} al 200% scorre di lato di ${t}`); }
    }
  };
  await Promise.all(FORME.map(uno));
  // Zoom 200% del browser: 1280 punti diventano 640 per la pagina.
  const p = await (await b.newContext({ serviceWorkers: 'block', locale: 'it-IT', viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 })).newPage();
  for (const u of PAGINE) { await apri(p, u); const t = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (t > 1) errore(`zoom 200% ${u || 'home'} scorre di lato di ${t}`); }
  await p.goto(B + '#cerca'); await p.setViewportSize({ width: 1440, height: 900 }); await p.reload(); await p.focus('#aspetto'); await p.keyboard.press('Enter');
  if (!await p.isVisible('#aspetti')) errore('Invio non apre la scelta del tema');
  await p.keyboard.press('Escape'); if (await p.isVisible('#aspetti')) errore('Esc non chiude la scelta del tema');
  console.log('difetti', ko); process.exitCode = ko ? 1 : 0; await b.close();
})();
