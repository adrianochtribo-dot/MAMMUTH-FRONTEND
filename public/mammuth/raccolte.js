/* Raccolte: ogni salvataggio punta all'edizione originale, mai a una copia dei suoi dati.
   Privata = resta su questo dispositivo. Condivisa = la scrive solo chi l'ha creata, la legge chi ha il link.
   Gli amici propongono tappe nel proprio documento: nella raccolta entra solo ciò che il proprietario accetta. */
S.mine = store.get('raccolte', {}); S.rac = {}; S.tappe = {};
const PER = { giorno: 'Giorno', borgo: 'Borgo', tappa: 'Tappa' };
const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'raccolta';
const newId = () => 'b' + Array.from(crypto.getRandomValues(new Uint8Array(12)), n => (n % 36).toString(36)).join('');
const ownBoard = id => { const l = S.mine[id], d = S.uid && S.rac[S.uid]?.boards?.[id]; return d && (!l || d.at >= l.at) ? { ...d, id, shared: true } : l ? { ...l, id } : null; };
const ownBoards = () => [...new Set([...Object.keys(S.mine), ...Object.keys(S.rac[S.uid]?.boards || {})])].map(ownBoard).filter(Boolean).sort((a, b) => b.at - a.at);
const sharedBoard = id => { for (const [uid, d] of Object.entries(S.rac)) if (d.boards?.[id]) return { ...d.boards[id], id, uid, shared: true }; return null; };
const boardHash = b => ['raccolta-' + b.id, slug(b.title), ...b.items.map(i => i.ref)].join('--');
const okTitle = t => Motore.moderate(t || '', {}).outcome === 'passa' ? t : 'Raccolta condivisa';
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
  const g = {}; b.items.forEach(i => { const x = itemOf(i.ref); if (!x) return; const [k, n] = b.by === 'tappa' ? [String(i.n || 1).padStart(2, '0'), `Tappa ${i.n || 1}`] : b.by === 'borgo' ? (t => [t.name, `${t.name}, ${country(t.cc).name}`])(x.luogo ? x.t : x.terr) : x.luogo ? ['~', 'Senza giorno'] : x.start ? [x.start, fmt(x.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })] : ['}', 'Data da annunciare']; (g[k] ??= { n, l: [] }).l.push([i, x]); });
  return Object.entries(g).sort(([a], [z]) => a < z ? -1 : 1).map(([, v]) => ({ ...v, l: v.l.sort(([, a], [, z]) => (a.time || '99').localeCompare(z.time || '99')) }));
};
const srcLine = e => { const s = (e.whole || e).sources?.[0]; return s ? `<p class="note">Fonte: <a target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.name)}</a></p>` : ''; };
const boardText = b => `${b.title}\n${sections(b).map(s => `\n${s.n}\n${s.l.map(([, x]) => x.luogo ? x.name : `${x.title}, ${timeText(x)}, ${where(x)}. ${STATI[x.state][0]}`).join('\n')}`).join('\n')}\n\nRaccolta con orari aggiornati:\n${URL_APP}/#${boardHash(b)}`;

V.raccolta = ({ id, name, refs }) => {
  const own = ownBoard(id), b = own || sharedBoard(id) || (refs.length ? { id, title: '', by: 'giorno', items: refs.map(ref => ({ ref })), link: true } : null);
  if (!b || !b.items) return `<div class="wrap pad"><h1>Raccolta non trovata</h1><p class="lead">${S.sync === 'attesa' ? 'Sto collegando il database.' : 'Il link è incompleto, oppure la raccolta è stata eliminata.'}</p><div class="row"><a class="btn" href="#cerca">Trova una festa</a></div></div>`;
  const title = own ? b.title : b.link ? (okTitle(name.replace(/-/g, ' ')).replace(/^./, c => c.toUpperCase())) : okTitle(b.title), sec = sections(b), first = b.items.map(i => itemOf(i.ref)).find(x => x && !x.luogo), pend = own || !b.link ? proposalsFor(b).filter(p => own || p.uid === S.uid) : [], n = b.items.length;
  const full = { ...b, title };
  return `<div class="wrap pad"><a class="back" href="#salvate">‹ Salvate</a><h1>${esc(title)}</h1><p class="lead">${count(sec.reduce((k, s) => k + s.l.length, 0), 'tappa', 'tappe')}. ${own ? own.shared ? 'Pronta da mandare con un link.' : 'Privata, su questo dispositivo.' : 'Date e orari arrivano dalle schede originali.'}</p>
    ${b.link ? `<p class="note" id="linkonly">${S.db ? 'Chi l’ha creata non la condivide più, oppure non è ancora arrivata. Vedi le tappe scritte nel link.' : 'Vedi le tappe scritte nel link, con i dati dell’ultima versione di Mammuth.'}</p>` : ''}
    ${own ? `<div class="chips" role="group" aria-label="Dividi per">${Object.entries(PER).map(([k, l]) => `<button data-by="${k}" id="by-${k}" aria-pressed="${b.by === k}">Per ${l.toLowerCase()}</button>`).join('')}</div>` : ''}
    ${pend.length ? `<section id="proposte"><h2>${own ? 'Tappe proposte' : 'Le tue proposte'}</h2>${pend.map(p => `<div class="board-item">${card(itemOf(p.ref))}<p class="note">${own ? 'Proposta da chi ha ricevuto il link' : 'Aspetta la risposta di chi ha creato la raccolta'}, ${stamp(p.at)}</p>${own ? `<div class="row"><button class="btn" data-take="${esc(p.pid)}" data-ref="${esc(p.ref)}">Aggiungi</button><button class="btn alt" data-skip="${esc(p.pid)}">Non aggiungere</button></div>` : ''}</div>`).join('')}</section>` : ''}
    ${sec.map(s => `<section class="sec"><h2>${esc(s.n)}</h2><div class="grid">${s.l.map(([i, x]) => `<div class="board-item">${x.luogo ? placeRow(x) : card(x) + srcLine(x)}${own ? `<div class="row tools">${b.by === 'tappa' ? `<label class="off" for="n-${i.ref}">Tappa</label><select id="n-${i.ref}" data-stage="${i.ref}">${options(Array.from({ length: Math.max(n, i.n || 1) }, (_, k) => [String(k + 1), `Tappa ${k + 1}`]), String(i.n || 1))}</select>` : ''}<button class="more" data-out="${i.ref}">Togli</button></div>` : ''}</div>`).join('')}</div></section>`).join('') || '<p class="empty">Ancora vuota. Apri una festa e tocca «Aggiungi a una raccolta».</p>'}
    ${own ? `<div class="row">${own.shared ? `<a class="btn" id="waboard" target="_blank" rel="noopener" href="${waLink(boardText(full))}">Manda su WhatsApp</a><button class="btn alt" id="copyboard" data-copy="${esc(`${URL_APP}/#${boardHash(full)}`)}">Copia il link</button><button class="btn alt" id="unshare">Rendi privata</button>` : `<button class="btn" id="share"${n ? '' : ' disabled'}>Condividi</button>`}<button class="btn alt" id="dropboard">Elimina</button></div><p class="note">${own.shared ? 'Se la modifichi, manda di nuovo il link: quello vecchio mostra le tappe di quel momento.' : 'Condividendola, chi ha il link vede le tappe con i dati aggiornati delle schede.'}</p>`
    : `<div class="row"><button class="btn" id="keepboard">Salva una copia tra le mie</button></div>${b.link ? '' : S.uid ? `<section><h2>Proponi una tappa</h2><form id="propose"><label for="pref">Quale festa?</label><select id="pref" required>${options([['', 'Scegli'], ...coming(every()).filter(e => !b.items.some(i => i.ref === e.id)).sort((a, z) => (z.terr.id === first?.terr.id) - (a.terr.id === first?.terr.id)).map(e => [e.id, `${e.title}, ${e.terr.name}`])], '')}</select><div class="row"><button class="btn alt" id="sendprop">Proponi</button></div></form></section>` : '<p class="note">Per proporre una tappa serve l’accesso.</p>'}`}</div>`;
};

V.raccogli = ref => {
  const x = ref && itemOf(ref), l = ownBoards();
  return `<div class="wrap pad"><a class="back" href="#${x ? x.luogo ? x.id : 'e-' + x.id : 'salvate'}">‹ Indietro</a><h1>${x ? 'Aggiungi a una raccolta' : 'Nuova raccolta'}</h1>${x ? `<p class="lead">${esc(x.luogo ? x.name : x.title)}</p>` : ''}
    ${x && l.length ? `<div class="opts" id="boards">${l.map(b => { const on = b.items.some(i => i.ref === ref); return `<button data-into="${b.id}" aria-pressed="${on}"><strong>${esc(b.title)}</strong><small>${on ? 'Già dentro, tocca per aprirla' : count(b.items.length, 'tappa', 'tappe')}${b.shared ? ', condivisa' : ''}</small></button>`; }).join('')}</div><h2 style="margin-top:28px">Oppure creane una</h2>` : ''}
    <form id="newboard"><label for="btitle">Nome</label><input id="btitle" required maxlength="48" placeholder="Weekend a Sermoneta"><label for="bby">Dividi per</label><select id="bby">${options(Object.entries(PER), 'giorno')}</select><div class="row"><button class="btn" id="makeboard">Crea raccolta</button></div><p class="note">Nasce privata, su questo dispositivo. La condividi quando vuoi.</p></form></div>`;
};
const boardTile = b => { const e = b.items.map(i => itemOf(i.ref)).find(x => x && !x.luogo); return tile('#raccolta-' + b.id, e ? picture(e.terr, e.trad) : '<span class="ph none">Vuota</span>', b.title, `${count(b.items.length, 'tappa', 'tappe')}, ${b.shared ? 'condivisa' : 'privata'}`); };
const oldSaved = V.salvate;
V.salvate = () => { const l = ownBoards(), s = oldSaved(); return s.slice(0, s.lastIndexOf('</div>')) + `<section id="raccolte"><div class="head"><h2>Le mie raccolte</h2><a class="btn alt" id="newb" href="#raccogli">Nuova</a></div>${l.length ? `<div class="grid boards">${l.map(boardTile).join('')}</div>` : '<p style="margin-top:8px">Raccogli feste, appuntamenti e luoghi per giorno, borgo o tappa. Poi mandi un solo link agli amici.</p>'}</section></div>`; };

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
  if (d.into) { const x = ownBoard(d.into); if (x.items.some(i => i.ref === r.arg)) location.hash = 'raccolta-' + x.id; else act(b, async () => { await saveBoard({ ...x, items: [...x.items, { ref: r.arg, n: 1 + Math.max(0, ...x.items.map(i => i.n || 1)) }] }); location.hash = 'raccolta-' + x.id; }, 'Aggiunta alla raccolta.'); }
  else if (b.id === 'keepboard') act(b, async () => { const x = sharedBoard(r.arg.id) || { title: r.arg.name.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()), by: 'giorno', items: r.arg.refs.map((ref, i) => ({ ref, n: i + 1 })) }, id = newId(); await saveBoard({ id, title: okTitle(x.title), by: x.by, items: x.items, seen: [], shared: false }); location.hash = 'raccolta-' + id; }, 'Copia salvata tra le tue.');
  else if (!own) return;
  else if (d.by) save({ ...own, by: d.by });
  else if (d.out) save({ ...own, items: own.items.filter(i => i.ref !== d.out) }, 'Tolta dalla raccolta.');
  else if (d.take) save({ ...own, seen: [...(own.seen || []), d.take], items: [...own.items, { ref: d.ref, n: 1 + Math.max(0, ...own.items.map(i => i.n || 1)) }] }, 'Tappa aggiunta.');
  else if (d.skip) save({ ...own, seen: [...(own.seen || []), d.skip] }, 'Proposta non aggiunta.');
  else if (b.id === 'share') save({ ...own, shared: true }, S.db ? 'Condivisa. Ora puoi mandare il link.' : 'Link pronto. Gli amici vedono le tappe scritte nel link.');
  else if (b.id === 'unshare') save({ ...own, shared: false }, 'Di nuovo privata.');
  else if (b.id === 'dropboard') { if (b.dataset.sure) act(b, async () => { await dropBoard(own); location.hash = 'salvate'; }, 'Raccolta eliminata.'); else { b.dataset.sure = '1'; b.textContent = 'Tocca ancora per eliminare'; } }
});
document.addEventListener('change', ev => { const ref = ev.target.dataset?.stage; if (!ref) return; const own = ownBoard(route().arg.id); act(ev.target, async () => { await saveBoard({ ...own, items: own.items.map(i => i.ref === ref ? { ...i, n: +ev.target.value } : i) }); draw(); }); });
document.addEventListener('submit', ev => {
  const f = ev.target;
  if (f.id === 'newboard') { const title = $('btitle').value.trim(), m = Motore.moderate(title, {}); if (m.outcome !== 'passa') return modNote(f, m); const ref = route().arg, id = newId(); act($('makeboard'), async () => { await saveBoard({ id, title, by: $('bby').value, items: ref ? [{ ref, n: 1 }] : [], seen: [], shared: false }); location.hash = 'raccolta-' + id; }, 'Raccolta creata.'); }
  if (f.id === 'propose') { const ref = $('pref').value, bid = route().arg.id; act($('sendprop'), async () => {
    const pid = 'p' + newId(), one = { b: bid, ref, at: Date.now() }; if (!S.db) throw Error('senza database');
    const doc = S.db.doc('tappe/' + S.uid); if ((await doc.get()).exists) await doc.update({ items: { [pid]: one } }); else await doc.set({ items: { [pid]: one } });
    if (!(await doc.get()).data()?.items?.[pid]) throw Error('non riletto'); draw();
  }, 'Proposta inviata a chi ha creato la raccolta.'); }
});
