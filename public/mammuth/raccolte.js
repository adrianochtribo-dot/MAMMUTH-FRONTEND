/* Raccolte: ogni salvataggio punta all'edizione originale, mai a una copia dei suoi dati.
   Privata = resta su questo dispositivo. Condivisa = la scrive solo chi l'ha creata, la legge chi ha il link.
   Gli amici propongono tappe nel proprio documento: nella raccolta entra solo ciò che il proprietario accetta. */
S.mine = store.get('raccolte', {}); S.rac = {}; S.tappe = {};
const PER = { giorno: _tl('app.giorno'), borgo: _tl('raccolte.borgo'), tappa: _tl('raccolte.tappa') }, DIVISE = { giorno: _tl('raccolte.per-giorno'), borgo: _tl('raccolte.per-borgo'), tappa: _tl('raccolte.per-tappa') };
const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'raccolta';
const newId = () => 'b' + Array.from(crypto.getRandomValues(new Uint8Array(12)), n => (n % 36).toString(36)).join('');
const ownBoard = id => { const l = S.mine[id], d = S.uid && S.rac[S.uid]?.boards?.[id]; return d && (!l || d.at >= l.at) ? { ...d, id, shared: true } : l ? { ...l, id } : null; };
const ownBoards = () => [...new Set([...Object.keys(S.mine), ...Object.keys(S.rac[S.uid]?.boards || {})])].map(ownBoard).filter(Boolean).sort((a, b) => b.at - a.at);
const sharedBoard = id => { for (const [uid, d] of Object.entries(S.rac)) if (d.boards?.[id]) return { ...d.boards[id], id, uid, shared: true }; return null; };
const boardHash = b => ['raccolta-' + b.id, slug(b.title), ...b.items.map(i => i.ref)].join('--');
const okTitle = t => Motore.moderate(t || '', {}).outcome === 'passa' ? t : _t('raccolte.raccolta-condivisa');
const itemOf = ref => { const l = savedItems([ref]); return l.events[0] || (l.places[0] && { ...l.places[0], luogo: true }); };

async function saveBoard(b) {
  const x = { title: b.title, by: b.by, items: b.items, seen: (b.seen || []).slice(-60), at: Date.now(), shared: !!b.shared };
  if (S.db && (x.shared || S.rac[S.uid]?.boards?.[b.id])) {
    const ref = S.db.doc('raccolte/' + S.uid), boards = { ...((await ref.get()).data()?.boards || {}) };
    if (x.shared) boards[b.id] = x; else delete boards[b.id];
    await ref.set({ boards }); if (x.shared && !(await ref.get()).data()?.boards?.[b.id]) throw Error('non riletto');
    S.rac[S.uid] = { boards };
  }
  S.mine[b.id] = x; store.set('raccolte', S.mine);
}
async function dropBoard(b) { await saveBoard({ ...b, shared: false }); delete S.mine[b.id]; store.set('raccolte', S.mine); }
const proposalsFor = b => Object.entries(S.tappe).flatMap(([uid, d]) => Object.entries(d.items || {}).filter(([pid, p]) => p.b === b.id && !(b.seen || []).includes(pid) && !b.items.some(i => i.ref === p.ref) && itemOf(p.ref)).map(([pid, p]) => ({ ...p, pid, uid }))).sort((a, z) => a.at - z.at).slice(0, 20);

const sections = b => {
  const g = {}; b.items.forEach(i => { const x = itemOf(i.ref); if (!x) return; const [k, n] = b.by === 'tappa' ? [String(i.n || 1).padStart(2, '0'), `${_t('raccolte.tappa-2', { a: i.n || 1 })}`] : b.by === 'borgo' ? (t => [t.name, `${t.name}, ${country(t.cc).name}`])(x.luogo ? x.t : x.terr) : x.luogo ? ['~', _t('raccolte.senza-giorno')] : x.start ? [x.start, fmt(x.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })] : ['}', _t('app.data-da-annunciare-2')]; (g[k] ??= { n, l: [] }).l.push([i, x]); });
  return Object.entries(g).sort(([a], [z]) => a < z ? -1 : 1).map(([, v]) => ({ ...v, l: v.l.sort(([, a], [, z]) => (a.time || '99').localeCompare(z.time || '99')) }));
};
const srcLine = e => { const s = (e.whole || e).sources?.[0]; return s ? `<p class="note">${_t('raccolte.fonte')} <a target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.name)}</a></p>` : ''; };
const boardText = b => `${_t('raccolte.raccolta-con-orari-aggiornati', { a: b.title, b: sections(b).map(s => `
${s.n}
${s.l.map(([, x]) => x.luogo ? x.name : `${x.title}, ${timeText(x)}, ${where(x)}. ${STATI[voceDi(x)][0]}`).join('\n')}`).join('\n'), c: URL_APP, d: boardHash(b) })}`;

V.raccolta = ({ id, name, refs }) => {
  const own = ownBoard(id), b = own || sharedBoard(id) || (refs.length ? { id, title: '', by: 'giorno', items: refs.map(ref => ({ ref })), link: true } : null);
  if (!b || !b.items) return `<div class="wrap pad"><h1>${_t('raccolte.raccolta-non-trovata')}</h1><p class="lead">${S.sync === 'attesa' ? _t('raccolte.sto-collegando-il-database') : _t('raccolte.il-link-e-incompleto-oppure')}</p><div class="row"><a class="btn" href="#cerca">${_t('app.trova-una-festa')}</a></div></div>`;
  const title = own ? b.title : b.link ? (okTitle(name.replace(/-/g, ' ')).replace(/^./, c => c.toUpperCase())) : okTitle(b.title), sec = sections(b), first = b.items.map(i => itemOf(i.ref)).find(x => x && !x.luogo), pend = own || !b.link ? proposalsFor(b).filter(p => own || p.uid === S.uid) : [], n = b.items.length;
  const full = { ...b, title };
  return `<div class="wrap pad"><a class="back" href="#salvate">${_t('raccolte.salvate')}</a><h1>${esc(title)}</h1><p class="lead">${_t('n.other-10', { n: sec.reduce((k, s) => k + s.l.length, 0) })}. ${own ? own.shared ? _t('raccolte.pronta-da-mandare-con-un') : _t('raccolte.privata-su-questo-dispositivo') : _t('raccolte.date-e-orari-arrivano-dalle')}</p>
    ${b.link ? `<p class="note" id="linkonly">${S.db ? _t('raccolte.chi-l-ha-creata-non') : _t('raccolte.vedi-le-tappe-scritte-nel')}</p>` : ''}
    ${own ? `<div class="chips" role="group" aria-label="${_t('raccolte.dividi-per')}">${Object.entries(PER).map(([k, l]) => `<button data-by="${k}" id="by-${k}" aria-pressed="${b.by === k}">${DIVISE[k]}</button>`).join('')}</div>` : ''}
    ${pend.length ? `<section id="proposte"><h2>${own ? _t('raccolte.tappe-proposte') : _t('raccolte.le-tue-proposte')}</h2>${pend.map(p => `<div class="board-item">${card(itemOf(p.ref))}<p class="note">${own ? _t('raccolte.proposta-da-chi-ha-ricevuto') : _t('raccolte.aspetta-la-risposta-di-chi')}, ${stamp(p.at)}</p>${own ? `<div class="row"><button class="btn" data-take="${esc(p.pid)}" data-ref="${esc(p.ref)}">${_t('raccolte.aggiungi')}</button><button class="btn alt" data-skip="${esc(p.pid)}">${_t('raccolte.non-aggiungere')}</button></div>` : ''}</div>`).join('')}</section>` : ''}
    ${sec.map(s => `<section class="sec"><h2>${esc(s.n)}</h2><div class="grid">${s.l.map(([i, x]) => `<div class="board-item">${x.luogo ? placeRow(x) : card(x) + srcLine(x)}${own ? `<div class="row tools">${b.by === 'tappa' ? `<label class="off" for="n-${i.ref}">${_t('raccolte.tappa')}</label><select id="n-${i.ref}" data-stage="${i.ref}">${options(Array.from({ length: Math.max(n, i.n || 1) }, (_, k) => [String(k + 1), `${_t('raccolte.tappa-2', { a: k + 1 })}`]), String(i.n || 1))}</select>` : ''}<button class="more" data-out="${i.ref}">${_t('raccolte.togli')}</button></div>` : ''}</div>`).join('')}</div></section>`).join('') || `<p class="empty">${_t('raccolte.ancora-vuota-apri-una-festa')}</p>`}
    ${own ? `<div class="row">${own.shared ? `<a class="btn" id="waboard" target="_blank" rel="noopener" href="${waLink(boardText(full))}">${_t('app.manda-su-whatsapp')}</a><button class="btn alt" id="copyboard" data-copy="${esc(`${URL_APP}/#${boardHash(full)}`)}">${_t('raccolte.copia-il-link')}</button><button class="btn alt" id="unshare">${_t('raccolte.rendi-privata')}</button>` : `<button class="btn" id="share"${n ? '' : ' disabled'}>${_t('raccolte.condividi')}</button>`}<button class="btn alt" id="dropboard">${_t('raccolte.elimina')}</button></div><p class="note">${own.shared ? _t('raccolte.se-la-modifichi-manda-di') : _t('raccolte.condividendola-chi-ha-il-link')}</p>`
    : `<div class="row"><button class="btn" id="keepboard">${_t('raccolte.salva-una-copia-tra-le')}</button></div>${b.link ? '' : S.uid ? `<section><h2>${_t('raccolte.proponi-una-tappa')}</h2><form id="propose"><label for="pref">${_t('raccolte.quale-festa')}</label><select id="pref" required>${options([['', _t('app.scegli')], ...coming(every()).filter(e => !b.items.some(i => i.ref === e.id)).sort((a, z) => (z.terr.id === first?.terr.id) - (a.terr.id === first?.terr.id)).map(e => [e.id, `${e.title}, ${e.terr.name}`])], '')}</select><div class="row"><button class="btn alt" id="sendprop">${_t('raccolte.proponi')}</button></div></form></section>` : `<p class="note">${_t('raccolte.per-proporre-una-tappa-serve')}</p>`}`}</div>`;
};

V.raccogli = ref => {
  const x = ref && itemOf(ref), l = ownBoards();
  return `<div class="wrap pad"><a class="back" href="#${x ? x.luogo ? x.id : 'e-' + x.id : 'salvate'}">${_t('raccolte.indietro')}</a><h1>${x ? _t('app.aggiungi-a-una-raccolta') : _t('raccolte.nuova-raccolta')}</h1>${x ? `<p class="lead">${esc(x.luogo ? x.name : x.title)}</p>` : ''}
    ${x && l.length ? `<div class="opts" id="boards">${l.map(b => { const on = b.items.some(i => i.ref === ref); return `<button data-into="${b.id}" aria-pressed="${on}"><strong>${esc(b.title)}</strong><small>${on ? _t('raccolte.gia-dentro-tocca-per-aprirla') : _t('n.other-10', { n: b.items.length })}${b.shared ? _t('raccolte.condivisa') : ''}</small></button>`; }).join('')}</div><h2 style="margin-top:28px">${_t('raccolte.oppure-creane-una')}</h2>` : ''}
    <form id="newboard"><label for="btitle">${_t('raccolte.nome')}</label><input id="btitle" required maxlength="48" placeholder="${_t('raccolte.weekend-a-sermoneta')}"><label for="bby">${_t('raccolte.dividi-per')}</label><select id="bby">${options(Object.entries(PER), 'giorno')}</select><div class="row"><button class="btn" id="makeboard">${_t('raccolte.crea-raccolta')}</button></div><p class="note">${_t('raccolte.nasce-privata-su-questo-dispositivo')}</p></form></div>`;
};
const boardTile = b => { const e = b.items.map(i => itemOf(i.ref)).find(x => x && !x.luogo); return tile('#raccolta-' + b.id, e ? picture(e.terr, e.trad) : `<span class="ph none">${_t('raccolte.vuota')}</span>`, b.title, `${_t('n.other-10', { n: b.items.length })}, ${b.shared ? 'condivisa' : 'privata'}`); };
const oldSaved = V.salvate;
V.salvate = () => { const l = ownBoards(), s = oldSaved(); return s.slice(0, s.lastIndexOf(`</div>`)) + `<section id="raccolte"><div class="head"><h2>${_t('raccolte.le-mie-raccolte')}</h2><a class="btn alt" id="newb" href="#raccogli">${_t('raccolte.nuova')}</a></div>${l.length ? `<div class="grid boards">${l.map(boardTile).join('')}</div>` : `<p style="margin-top:8px">${_t('raccolte.raccogli-feste-appuntamenti-e-luoghi')}</p>`}</section></div>`; };

const boardRoute = h => {
  const m = h.match(/^raccolta-(b[a-z0-9]{6,20})(?:--(.*))?$/); if (m) { const [name = '', ...refs] = (m[2] || '').split('--'); return { v: 'raccolta', arg: { id: m[1], name: name.slice(0, 48), refs: refs.filter(r => /^[a-z0-9-]+$/.test(r)).slice(0, 40) } }; }
  return /^raccogli(-[a-z0-9-]+)?$/.test(h) ? { v: 'raccogli', arg: h.slice(9) } : null;
};
const boardsLive = db => {
  db.collection('raccolte').onSnapshot(s => { S.rac = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); refresh(); }, () => {});
  db.collection('tappe').onSnapshot(s => { S.tappe = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); refresh(); }, () => {});
};

document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset, r = route(), own = r.v === 'raccolta' && ownBoard(r.arg.id);
  const save = (x, ok) => act(b, async () => { await saveBoard(x); draw(); }, ok);
  if (d.into) { const x = ownBoard(d.into); if (x.items.some(i => i.ref === r.arg)) location.hash = 'raccolta-' + x.id; else act(b, async () => { await saveBoard({ ...x, items: [...x.items, { ref: r.arg, n: 1 + Math.max(0, ...x.items.map(i => i.n || 1)) }] }); location.hash = 'raccolta-' + x.id; }, _t('raccolte.aggiunta-alla-raccolta')); }
  else if (b.id === 'keepboard') act(b, async () => { const x = sharedBoard(r.arg.id) || { title: r.arg.name.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()), by: 'giorno', items: r.arg.refs.map((ref, i) => ({ ref, n: i + 1 })) }, id = newId(); await saveBoard({ id, title: okTitle(x.title), by: x.by, items: x.items, seen: [], shared: false }); location.hash = 'raccolta-' + id; }, _t('raccolte.copia-salvata-tra-le-tue'));
  else if (!own) return;
  else if (d.by) save({ ...own, by: d.by });
  else if (d.out) save({ ...own, items: own.items.filter(i => i.ref !== d.out) }, _t('raccolte.tolta-dalla-raccolta'));
  else if (d.take) save({ ...own, seen: [...(own.seen || []), d.take], items: [...own.items, { ref: d.ref, n: 1 + Math.max(0, ...own.items.map(i => i.n || 1)) }] }, _t('raccolte.tappa-aggiunta'));
  else if (d.skip) save({ ...own, seen: [...(own.seen || []), d.skip] }, _t('raccolte.proposta-non-aggiunta'));
  else if (b.id === 'share') save({ ...own, shared: true }, S.db ? _t('raccolte.condivisa-ora-puoi-mandare-il') : _t('raccolte.link-pronto-gli-amici-vedono'));
  else if (b.id === 'unshare') save({ ...own, shared: false }, _t('raccolte.di-nuovo-privata'));
  else if (b.id === 'dropboard') { if (b.dataset.sure) act(b, async () => { await dropBoard(own); location.hash = 'salvate'; }, _t('raccolte.raccolta-eliminata')); else { b.dataset.sure = '1'; b.textContent = _t('raccolte.tocca-ancora-per-eliminare'); } }
});
document.addEventListener('change', ev => { const ref = ev.target.dataset?.stage; if (!ref) return; const own = ownBoard(route().arg.id); act(ev.target, async () => { await saveBoard({ ...own, items: own.items.map(i => i.ref === ref ? { ...i, n: +ev.target.value } : i) }); draw(); }); });
document.addEventListener('submit', ev => {
  const f = ev.target;
  if (f.id === 'newboard') { const title = $('btitle').value.trim(), m = Motore.moderate(title, {}); if (m.outcome !== 'passa') return modNote(f, m); const ref = route().arg, id = newId(); act($('makeboard'), async () => { await saveBoard({ id, title, by: $('bby').value, items: ref ? [{ ref, n: 1 }] : [], seen: [], shared: false }); location.hash = 'raccolta-' + id; }, _t('raccolte.raccolta-creata')); }
  if (f.id === 'propose') { const ref = $('pref').value, bid = route().arg.id; act($('sendprop'), async () => {
    const pid = 'p' + newId(), one = { b: bid, ref, at: Date.now() }; if (!S.db) throw Error('senza database');
    const doc = S.db.doc('tappe/' + S.uid); if ((await doc.get()).exists) await doc.update({ items: { [pid]: one } }); else await doc.set({ items: { [pid]: one } });
    if (!(await doc.get()).data()?.items?.[pid]) throw Error('non riletto'); draw();
  }, _t('raccolte.proposta-inviata-a-chi-ha')); }
});
