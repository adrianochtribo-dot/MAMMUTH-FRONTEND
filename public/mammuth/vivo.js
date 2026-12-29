/* Posti e avvisi comunicati dall'organizzatore. Solo nella versione di prova: senza archivio la sezione non compare.
   I posti si mostrano sempre con chi li ha comunicati e quando; se nessuno li comunica non si mostra nulla. */
(() => {
  if (!window.Sito?.vivo) return;
  const VOCI = { ingresso: _tl('vivo.ingresso'), tavola: _tl('vivo.tavola'), parcheggio: _tl('vivo.parcheggio') };
  const TIPI = { orario: _tl('vivo.t-orario'), rinvio: _tl('vivo.t-rinvio'), annullo: _tl('vivo.t-annullo'), programma: _tl('vivo.t-programma') };
  const ERRORI = { codice: _tl('vivo.e-codice'), numeri: _tl('vivo.e-numeri'), testo: _tl('vivo.e-testo'), troppi: _tl('vivo.e-troppi'), pieno: _tl('vivo.e-pieno'), ente: _tl('vivo.e-ente'), data: _tl('vivo.e-data') };
  let D = null, spento = false, seguo = false, regia = null, aperta = false, occupato = false;
  const codici = () => store.get('vivo-codici', {});
  const chiama = async c => { const r = await fetch('/api/vivo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ed: D.e.id, ...c }), signal: AbortSignal.timeout(20000) }), x = await r.json(); if (x.errore) throw Error(x.errore); return x; };
  const quando = t => new Date(t).toLocaleString(Lingua.tag, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const puo = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const iPhone = () => (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !navigator.standalone;

  const posti = () => D.posti.length ? `<dl class="facts vivo-posti">${D.posti.map(p => `<div><dt>${VOCI[p.voce]}</dt><dd>${p.totale === null ? _t('vivo.liberi', { n: p.liberi }) : _t('vivo.liberi-su', { n: p.liberi, b: p.totale })}<small>${_t('vivo.comunicato', { a: esc(p.ente), b: quando(p.quando) })}${Date.now() - new Date(p.quando) > 864e5 ? ` ${_t('vivo.vecchio')}` : ''}</small></dd></div>`).join('')}</dl>` : '';
  const avvisi = () => D.avvisi.length ? `<ol class="log">${D.avvisi.map(a => `<li><small>${quando(a.quando)}</small><p><strong>${TIPI[a.tipo]}.</strong> ${esc(a.testo)} <span class="note">${esc(a.ente)}</span></p></li>`).join('')}</ol>` : '';
  const seguire = () => !puo() ? `<p class="note">${iPhone() ? _t('vivo.iphone') : _t('vivo.non-puo')}</p>` : Notification.permission === 'denied' ? `<p class="note">${_t('vivo.negato')}</p>` : `<div class="row"><button type="button" class="btn alt" data-vivo="${seguo ? 'lascia' : 'segui'}" aria-pressed="${seguo}"${occupato ? ' disabled' : ''}>${seguo ? _t('vivo.non-seguire') : _t('vivo.segui')}</button></div><p class="note">${_t('vivo.privacy')}</p>`;
  const opz = o => Object.entries(o).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  const banco = () => `<details class="vivo-regia"${aperta ? ' open' : ''}><summary>${_t('vivo.organizzi')}</summary>${regia ? `
    <p>${_t('vivo.scrivi-come', { a: esc(regia.ente) })} ${_t('vivo.seguono', { n: regia.seguono })}</p>
    <form data-vivo-form="posti"><h3>${_t('vivo.posti')}</h3><label for="vv-voce">${_t('vivo.quali')}</label><select id="vv-voce">${opz(VOCI)}</select><div class="vivo-due"><div><label for="vv-liberi">${_t('vivo.quanti-liberi')}</label><input id="vv-liberi" type="number" inputmode="numeric" min="0" max="100000" required></div><div><label for="vv-totale">${_t('vivo.in-tutto')}</label><input id="vv-totale" type="number" inputmode="numeric" min="0" max="100000"></div></div><div class="row"><button class="btn">${_t('vivo.mostra-posti')}</button>${D.posti.map(p => `<button type="button" class="btn alt" data-vivo="togli" data-voce="${p.voce}">${_t('vivo.togli', { a: VOCI[p.voce] })}</button>`).join('')}</div></form>
    <form data-vivo-form="avviso"><h3>${_t('vivo.avviso')}</h3><label for="vv-tipo">${_t('vivo.che-cosa-cambia')}</label><select id="vv-tipo">${opz(TIPI)}</select><label for="vv-testo">${_t('vivo.testo')}</label><textarea id="vv-testo" maxlength="160" required></textarea><div class="row"><button class="btn">${_t('vivo.manda', { n: regia.seguono })}</button><button type="button" class="btn alt" data-vivo="esci">${_t('vivo.esci')}</button></div><p class="note">${_t('vivo.limite')}</p></form>` : `
    <form data-vivo-form="entra"><label for="vv-codice">${_t('vivo.codice')}</label><input id="vv-codice" required maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false"><div class="row"><button class="btn">${_t('vivo.entra')}</button></div></form>
    <form data-vivo-form="codice"><label for="vv-ente">${_t('vivo.ente')}</label><input id="vv-ente" required maxlength="80"><div class="row"><button class="btn alt">${_t('vivo.crea-codice')}</button></div><p class="note">${_t('vivo.solo-prova')}</p></form>`}</details>`;
  // Ciò che si sta scrivendo resta al suo posto quando la sezione si aggiorna.
  const disegna = () => { const s = $('vivo'); if (!s || !D || s.dataset.ed !== D.e.id) return; const v = Object.fromEntries([...s.querySelectorAll('input,select,textarea')].map(x => [x.id, x.value])), f = document.activeElement?.closest('#vivo') && document.activeElement.id;
    s.hidden = false; s.innerHTML = `<h2>${_t('vivo.titolo')}</h2>${posti()}${avvisi()}${seguire()}${banco()}`; for (const [k, x] of Object.entries(v)) if ($(k)) $(k).value = x; if (f) $(f)?.focus({ preventScroll: true }); };
  const iscritta = async () => puo() ? (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) || null : null;
  const seguite = () => store.get('vivo-seguite', []);
  const apri = async e => {
    if (spento || !e?.start || e.end < today() || ['conclusa', 'annullata'].includes(e.state)) return;
    try { const x = await (await fetch(`/api/vivo?ed=${e.id}`, { signal: AbortSignal.timeout(15000) })).json(); if (!x.attivo) return void (spento = true); if (D?.e.id !== e.id) { regia = null; aperta = false; } D = { ...x, e };
      seguo = seguite().includes(e.id) && !!await iscritta().catch(() => null); const c = codici()[e.id]; if (c && !regia) regia = await chiama({ azione: 'entra', codice: c }).catch(() => null); disegna(); } catch { /* senza rete la scheda resta com'è */ }
  };
  const festa = V.festa;
  V.festa = a => { const e = a.e || eventsOf(all(a.t).filter(y => y.trad === a.x.id))[0], h = festa(a); if (!e) return h; const m = document.createElement('template'); m.innerHTML = h; const d = m.content.querySelector('#ledate'); if (!d) return h; d.insertAdjacentHTML('afterend', `<section id="vivo" data-ed="${e.id}" hidden></section>`); return m.innerHTML; };
  const guarda = () => { const s = $('vivo'); if (!s || s.dataset.visto) return; s.dataset.visto = 1; if (D?.e.id === s.dataset.ed) disegna(); apri(findEd(s.dataset.ed)); };
  new MutationObserver(guarda).observe($('view'), { childList: true });

  const chiave = k => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const AZIONI = {
    // Il permesso si chiede solo dal tocco, mai da soli.
    async segui() { if (await Notification.requestPermission() !== 'granted') return toast(_t('vivo.negato')); const r = await navigator.serviceWorker.ready, i = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiave(D.chiave) }), j = i.toJSON(); await chiama({ azione: 'segui', fine: D.e.end, lingua: Lingua.codice.slice(0, 2), iscrizione: { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth } }); store.set('vivo-seguite', [...new Set([...seguite(), D.e.id])]); seguo = true; toast(_t('vivo.fatto-segui')); },
    async lascia() { const i = await iscritta(); if (i) await chiama({ azione: 'lascia', endpoint: i.endpoint }); const l = seguite().filter(x => x !== D.e.id); store.set('vivo-seguite', l); if (!l.length) await i?.unsubscribe(); seguo = false; toast(_t('vivo.fatto-lascia')); },
    async togli(b) { Object.assign(D, await chiama({ azione: 'togli', codice: codici()[D.e.id], voce: b.dataset.voce })); },
    async esci() { const c = codici(); delete c[D.e.id]; store.set('vivo-codici', c); regia = null; }
  };
  const entra = async c => { const x = await chiama({ azione: 'entra', codice: c }); store.set('vivo-codici', { ...codici(), [D.e.id]: c }); regia = x; };
  const MODULI = {
    entra: () => entra($('vv-codice').value.trim().toUpperCase()),
    async codice() { const { codice } = await chiama({ azione: 'codice', fine: D.e.end, ente: $('vv-ente').value }); await entra(codice); toast(_t('vivo.codice-creato', { a: codice })); },
    async posti() { const n = v => v === '' ? null : +v; Object.assign(D, await chiama({ azione: 'posti', codice: codici()[D.e.id], voce: $('vv-voce').value, liberi: n($('vv-liberi').value), totale: n($('vv-totale').value) })); toast(_t('vivo.fatto-posti')); },
    async avviso() { const x = await chiama({ azione: 'avviso', codice: codici()[D.e.id], tipo: $('vv-tipo').value, testo: $('vv-testo').value, festa: D.e.title }); $('vv-testo').value = ''; regia.seguono = x.seguono; Object.assign(D, { posti: x.posti, avvisi: x.avvisi }); toast(_t('vivo.fatto-avviso', { a: x.arrivati, b: x.seguono })); }
  };
  const fai = async f => { if (occupato) return; occupato = true; $('vivo')?.setAttribute('aria-busy', 'true'); try { await f(); } catch (e) { toast(ERRORI[e.message] || _t('vivo.e-rete')); } occupato = false; $('vivo')?.removeAttribute('aria-busy'); disegna(); };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-vivo]'); if (b) fai(() => AZIONI[b.dataset.vivo](b)); });
  document.addEventListener('submit', e => { const f = e.target.dataset?.vivoForm; if (!f) return; e.preventDefault(); e.stopImmediatePropagation(); fai(MODULI[f]); }, true);
  document.addEventListener('toggle', e => { if (e.target.matches?.('.vivo-regia')) aperta = e.target.open; }, true);
  guarda();
})();
