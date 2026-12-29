/* Aspetto: automatico, chiaro o scuro. Si carica prima dello stile, così la pagina non lampeggia. */
const Tema = (() => {
  const KEY = 'mammuth-tema', root = document.documentElement, mq = matchMedia('(prefers-color-scheme:dark)');
  let scelta = 'auto';
  const leggi = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return ['chiaro', 'scuro'].includes(v) ? v : 'auto'; } catch { return 'auto'; } };
  const applica = () => {
    const ospite = root.dataset.theme, scuro = CSS.supports('color', 'light-dark(#fff, #000)') && (scelta === 'scuro' || scelta === 'auto' && (ospite ? ospite === 'dark' : mq.matches));
    root.dataset.tema = scuro ? 'scuro' : 'chiaro';
    // Il visualizzatore può imporre il proprio aspetto alla radice: la scelta della persona deve prevalere.
    root.style.setProperty('color-scheme', scuro ? 'dark' : 'light', 'important');
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', scuro ? '#141416' : '#ffffff');
    document.querySelectorAll('[data-aspetto]').forEach(b => b.setAttribute('aria-checked', b.dataset.aspetto === scelta));
  };
  const scegli = v => { scelta = v; try { v === 'auto' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* memoria non disponibile: vale per questa visita */ } applica(); };
  scelta = leggi(); applica();
  mq.addEventListener('change', applica);
  new MutationObserver(applica).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) { scelta = leggi(); applica(); } });
  // I due menu della testata, lingua e aspetto: stesso comportamento.
  function menu(b, m) {
    const voci = [...m.querySelectorAll('button')];
    const apri = (si, fuoco) => { m.hidden = !si; b.setAttribute('aria-expanded', si); if (si) (voci.find(v => v.getAttribute('aria-checked') === 'true') || voci[0]).focus(); else if (fuoco) b.focus(); };
    b.addEventListener('click', () => apri(m.hidden, true));
    m.addEventListener('click', e => { if (e.target.closest('button')) apri(false, true); });
    m.addEventListener('keydown', e => { const i = voci.indexOf(document.activeElement); if (e.key === 'Escape') apri(false, true); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); voci[(i + (e.key === 'ArrowDown' ? 1 : -1) + voci.length) % voci.length].focus(); } });
    document.addEventListener('click', e => { if (!m.hidden && !b.parentElement.contains(e.target)) apri(false); });
    m.addEventListener('focusout', e => { if (e.relatedTarget && !b.parentElement.contains(e.relatedTarget)) apri(false); });
  }
  // Le tre scelte valgono anche nel foglio Altro.
  document.addEventListener('click', e => { const v = e.target.closest?.('[data-aspetto]'); if (v) scegli(v.dataset.aspetto); });
  addEventListener('DOMContentLoaded', () => { applica(); for (const [b, m] of [['aspetto', 'aspetti'], ['lingua', 'lingue']]) if (document.getElementById(b)) menu(document.getElementById(b), document.getElementById(m)); });
  return { scegli, get scelta() { return scelta; } };
})();
