/* Community per edizione: Chiedi, Condividi un consiglio, Segnala un aggiornamento.
   Tutto parte privato (invii/<persona>), passa dalla moderazione, poi da Sentinelle e redattore.
   voci/<edizione> è pubblica e la scrive solo la redazione. coda/<invio> la leggono i contributori, senza dire chi ha inviato.
   pareri/<persona> contiene i riscontri di una Sentinella: li leggono lei e la redazione. */
S.voci = {}; S.coda = {}; S.pareri = {};
const COME = { domanda: [_tl('community.chiedi'), _tl('community.cosa-vuoi-sapere'), _tl('community.per-esempio-si-arriva-con'), _tl('community.domanda')], consiglio: [_tl('community.condividi-un-consiglio'), _tl('community.cosa-consigli-a-chi-ci'), _tl('community.per-esempio-dove-parcheggiare-a'), _tl('community.consiglio')] };
const isVoice = r => r.type in COME;
const voicesOf = eds => eds.flatMap(e => Object.entries(S.voci[e.id]?.items || {}).map(([id, v]) => ({ ...v, id, e }))).sort((a, b) => b.at - a.at);
const voiceItem = (v, year) => `<li id="v-${esc(v.id)}"><p class="over">${COME[v.k][3]}${year ? `${_t('community.edizione', { a: v.e.year })}` : ''}, ${fmt(iso(new Date(v.at)), { day: 'numeric', month: 'long', year: 'numeric' })}</p><p>${esc(v.text)}</p>${v.photo ? `<img src="${esc(posterSrc(v.photo))}" alt="${_t('community.foto-allegata-al-consiglio')}" loading="lazy">` : ''}${v.k === 'domanda' ? v.answer ? `<p class="answer"><strong>${_t('community.risposta-della-redazione')}</strong><br>${esc(v.answer)}<br><small>${_t('community.fonte', { a: source(v.src) })}</small></p>` : `<p class="note">${_t('community.ancora-senza-risposta')}</p>` : ''}${S.curator ? `<button class="more" data-unvoice="${esc(v.id)}" data-ved="${esc(v.e.id)}">${_t('raccolte.togli')}</button>` : ''}</li>`;
const community = (e, eds = [e]) => { const l = voicesOf(eds); return `<section id="community"><h2>${_t('community.chi-c-e-stato-racconta')}</h2>${l.length ? `<ul class="voices">${l.map(v => voiceItem(v, eds.length > 1)).join('')}</ul><p class="note">${_t('community.i-consigli-sono-esperienze-personali')}</p>` : `<p style="margin-top:8px">${_t('community.ancora-nessun-consiglio-comincia-tu')}</p>`}<div class="row"><a class="btn alt" id="ask" href="#chiedi-${e.id}">${_t('community.chiedi')}</a><a class="btn alt" id="tip" href="#consiglio-${e.id}">${_t('community.condividi-un-consiglio')}</a><a class="btn alt" id="upd" href="#segnala-${e.id}">${_t('community.segnala-un-aggiornamento')}</a></div></section>`; };

const voiceForm = k => e => {
  const d = S.draft?.id === e.id && S.draft.type === k ? S.draft : (S.draft = { id: e.id, type: k, note: '' }), [title, label, ph] = COME[k];
  return `<div class="wrap pad"><a class="back" href="#${page(e)}">${_t('app.torna-alla-scheda')}</a><h1>${title}</h1><p class="lead">${esc(e.title)}</p>${Sito.numero ? `<form id="voice"><label for="note">${label}</label><textarea id="note" required minlength="8" maxlength="400" placeholder="${ph}">${esc(d.note)}</textarea>
    ${k === 'consiglio' && S.canUpload ? `<label for="photo">${_t('community.una-tua-foto-facoltativa')}</label><input id="photo" type="file" accept="image/*"><label class="tick"><input type="checkbox" id="mine"><span>${_t('community.la-foto-e-mia-si')}</span></label>` : ''}
    <div class="row"><button class="btn" id="send">${_t('community.invia')}</button></div><p class="note">${_t('community.si-apre-whatsapp-con-il')}</p></form>` : `<p class="alert">${_t('community.con-questo-accesso-puoi-solo')}</p>`}</div>`;
};
V.chiedi = voiceForm('domanda'); V.consiglio = voiceForm('consiglio');

/* ---- Sentinelle: confermano o smentiscono ciò che vedono, non decidono ---- */
const opinions = r => Object.entries(S.pareri).filter(([u]) => u !== r.uid).flatMap(([, d]) => d.items?.[r.id] ? [d.items[r.id]] : []);
const COSA = [_tl('community.ero-sul-posto'), _tl('community.ho-visto-il-cartello'), _tl('community.ho-letto-l-avviso-ufficiale')];
const sentBox = r => { if (['proposta', 'scheda'].includes(r.type)) return ''; const o = opinions(r), si = o.filter(x => x.ok).length; return `<div class="sent">${S.coda[r.id] ? `<p><strong>${_t('community.sentinelle')}</strong> ${o.length ? `${_t('n.other-11', { n: si })}, ${_t('n.other-12', { n: o.length - si })}` : _t('community.in-attesa-di-un-riscontro')}</p>${o.map(x => `<p class="note">${x.ok ? _t('community.conferma') : _t('community.non-torna')}: ${esc(x.how)}, ${stamp(x.at)}</p>`).join('')}` : `<button class="more" data-tosent="${esc(r.id)}">${_t('community.chiedi-un-riscontro-alle-sentinelle')}</button>`}</div>`; };
V.sentinelle = () => {
  const own = S.inbox[S.uid]?.items || {}, done = S.pareri[S.uid]?.items || {}, l = Object.entries(S.coda).filter(([id, c]) => !own[id] && findEd(c.ed)).sort((a, b) => a[1].at - b[1].at);
  return `<div class="wrap pad"><a class="back" href="#verifica">‹ ${S.curator ? _t('community.redazione') : _t('community.i-miei-invii')}</a><h1>${_t('community.sentinelle-2')}</h1><p class="lead">${_t('community.conferma-solo-quello-che-hai')}</p>${l.map(([id, c]) => { const e = findEd(c.ed), m = done[id]; return `<div class="rep"><h3>${esc(c.text)}</h3><p><a href="#${page(e)}">${esc(e.title)}</a>, ${esc(city(e))}</p>${c.photo ? `<img src="${esc(posterSrc(c.photo))}" alt="${_t('community.foto-della-segnalazione')}">` : ''}${m ? `<p id="mio-${id}"><strong>${_t('community.hai-risposto', { a: m.ok ? 'confermo' : _t('community.non-torna-2') })}</strong></p>` : S.uid ? `<label for="how-${id}">${_t('community.come-lo-sai')}</label><select id="how-${id}">${options([['', _t('app.scegli')], ...COSA.map(x => [x, x])], '')}</select><div class="row"><button class="btn" data-op="${id}" data-yes="1">${_t('community.confermo')}</button><button class="btn alt" data-op="${id}">${_t('community.non-torna')}</button></div>` : ''}</div>`; }).join('') || `<p class="empty">${_t('community.nessuna-segnalazione-da-controllare-adesso')}</p>`}</div>`;
};

/* ---- redazione ---- */
const voiceRep = r => { const e = findEd(r.ed), open = isOpen(r); return `<div class="rep"><h3>${COME[r.type][3]}: ${esc(e?.title || r.ed)}</h3><p>«${esc(r.note)}»</p>${r.photo ? `<img src="${esc(posterSrc(r.photo))}" alt="${_t('app.foto-allegata')}"><p class="note">${r.mine ? _t('community.chi-invia-dichiara-che-la') : _t('community.nessuna-dichiarazione-sulla-foto-non')}</p>` : ''}<p class="note">${_t('community.invio', { a: esc(r.status), b: stamp(r.at), c: esc(r.id) })}</p>${r.held && open ? `<p class="warnline">${_t('community.trattenuto', { a: esc(r.held.reason) })}</p>` : ''}${S.curator && open ? `<form class="vform" data-id="${esc(r.id)}">${r.type === 'domanda' ? `<label for="an-${r.id}">${_t('community.risposta-se-la-sai-da')}</label><textarea id="an-${r.id}" maxlength="400"></textarea><label for="as-${r.id}">${_t('community.fonte-della-risposta')}</label><input id="as-${r.id}" maxlength="200">` : ''}<div class="row"><button class="btn" data-pubvoice="${esc(r.id)}">${_t('community.mostra-nella-scheda')}</button><button type="button" class="btn alt" data-no="${esc(r.id)}">${_t('app.respingi')}</button></div></form>` : ''}${appealBox(r)}</div>`; };
const appealBox = r => r.uid === S.uid && (r.status === 'respinta' || r.held && isOpen(r) && r.status !== 'riesame chiesto') ? `<div class="row"><button class="btn alt" data-appeal="${esc(r.id)}">${_t('community.chiedi-un-riesame')}</button></div>` : '';
const verificaBase = V.verifica;
V.verifica = () => {
  const keepR = S.reports, voices = keepR.filter(isVoice).sort((a, b) => isOpen(b) - isOpen(a) || b.at - a.at); let html; S.reports = keepR.filter(r => !isVoice(r)); try { html = verificaBase(); } finally { S.reports = keepR; }
  const at = html.indexOf('<section id="posters">'), n = Object.keys(S.coda).length;
  return html.slice(0, at) + `<div class="row"><a class="btn alt" id="tosentinels" href="#sentinelle">${_t('community.sentinelle-3', { a: n ? ` (${n})` : '' })}</a></div>${voices.length ? `<section id="voices"><h2>${_t('community.domande-e-consigli')}</h2>${voices.map(voiceRep).join('')}</section>` : ''}` + html.slice(at);
};
async function publishVoice(r, answer, src) {
  const photo = r.photo && r.mine ? r.photo : '', item = { k: r.type, text: r.note, at: r.at, ...(answer && { answer, src }), ...(photo && { photo }) };
  if (S.db) { const ref = S.db.doc('voci/' + r.ed), cur = (await ref.get()).data()?.items || {}; await ref.set({ items: { ...cur, [r.id]: item } }); if (!(await ref.get()).data()?.items?.[r.id]) throw Error('non riletto'); } else { (S.voci[r.ed] ??= { items: {} }).items[r.id] = item; store.set('voci', S.voci); }
  await strike(r, answer ? `${_t('community.pubblicata-con-risposta-fonte', { a: src })}` : _t('community.pubblicata-nella-scheda'), { status: 'confermata', edId: r.ed });
}
const communityLive = db => {
  const on = (c, k) => db.collection(c).onSnapshot(s => { S[k] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); refresh(); }, () => {});
  on('voci', 'voci'); if (S.uid) on('coda', 'coda');
  if (S.curator) on('pareri', 'pareri'); else if (S.uid) db.doc('pareri/' + S.uid).onSnapshot(s => { S.pareri = s.exists ? { [S.uid]: s.data() } : {}; refresh(); }, () => {});
};
S.voci = window.claude ? {} : store.get('voci', {});

document.addEventListener('submit', ev => {
  const f = ev.target;
  if (f.classList.contains('vform')) { const r = S.reports.find(x => x.id === f.dataset.id), a = $('an-' + r.id)?.value.trim() || '', src = $('as-' + r.id)?.value.trim() || ''; if (a && !src) { toast(_t('community.indica-la-fonte-della-risposta')); return $('as-' + r.id).focus(); } if (r.held && r.status !== 'riesame chiesto' && !f.dataset.sure) { f.dataset.sure = '1'; return toast(_t('community.era-trattenuto-dalla-moderazione-rileggilo')); } return void act(f.querySelector('.btn'), () => publishVoice(r, a, src), _t('community.ora-si-vede-nella-scheda')); }
  if (f.id !== 'voice') return;
  const d = S.draft, file = $('photo')?.files[0], mine = !!$('mine')?.checked, mod = Motore.moderate(d.note, { recent: recent(S.uid) });
  if (file && !mine) return toast(_t('community.conferma-che-la-foto-e'));
  if (mod.outcome === 'da correggere' || mod.reason === 'ripetuto') return modNote(f, mod);
  act($('send'), async () => {
    const photo = file ? (await S.assets.upload(toBlob(await shrink(file)))).id : null, id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await backend.addReport({ id, ed: d.id, type: d.type, text: `${COME[d.type][3]}: ${findEd(d.id).title}`, note: d.note.trim(), photo, mine, value: '', src: '', ...heldAs(mod), at: Date.now() }); S.draft = null; location.hash = 'verifica';
  }, mod.outcome === 'passa' ? _t('community.inviato-si-vedra-dopo-la') : _t('community.trattenuto-lo-rilegge-una-persona'));
});
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tosent) { const r = S.reports.find(x => x.id === d.tosent); act(b, async () => { const c = { ed: r.ed, type: r.type, text: r.text, at: r.at, photo: r.photo || '' }; if (S.db) await S.db.doc('coda/' + r.id).set(c); else { S.coda[r.id] = c; refresh(); } }, _t('community.inviata-alle-sentinelle-senza-dire')); }
  else if (d.op) { const how = $('how-' + d.op).value; if (!how) return toast(_t('community.indica-come-lo-sai')); act(b, async () => { const one = { ok: !!d.yes, how, at: Date.now() }; if (!S.db) { (S.pareri[S.uid] ??= { items: {} }).items[d.op] = one; return refresh(); } const ref = S.db.doc('pareri/' + S.uid); if ((await ref.get()).exists) await ref.update({ items: { [d.op]: one } }); else await ref.set({ items: { [d.op]: one } }); }, _t('community.riscontro-inviato-decide-la-redazione')); }
  else if (d.unvoice) act(b, async () => { const { [d.unvoice]: _, ...items } = S.voci[d.ved].items; if (S.db) await S.db.doc('voci/' + d.ved).set({ items }); else { S.voci[d.ved].items = items; store.set('voci', S.voci); refresh(); } const r = S.reports.find(x => x.id === d.unvoice); if (r) await strike(r, _t('community.tolta-dalla-scheda'), { status: 'annullata dalla redazione' }); }, _t('community.tolto-dalla-scheda'));
});
