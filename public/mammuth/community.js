/* Community per edizione: Chiedi, Condividi un consiglio, Segnala un aggiornamento.
   Tutto parte privato (invii/<persona>), passa dalla moderazione, poi da Sentinelle e redattore.
   voci/<edizione> è pubblica e la scrive solo la redazione. coda/<invio> la leggono i contributori, senza dire chi ha inviato.
   pareri/<persona> contiene i riscontri di una Sentinella: li leggono lei e la redazione. */
S.voci = {}; S.coda = {}; S.pareri = {};
const COME = { domanda: ['Chiedi', 'Cosa vuoi sapere?', 'Per esempio: si arriva con il passeggino?', 'Domanda'], consiglio: ['Condividi un consiglio', 'Cosa consigli a chi ci va?', 'Per esempio: dove parcheggiare, a che ora arrivare', 'Consiglio'] };
const isVoice = r => r.type in COME;
const voicesOf = eds => eds.flatMap(e => Object.entries(S.voci[e.id]?.items || {}).map(([id, v]) => ({ ...v, id, e }))).sort((a, b) => b.at - a.at);
const voiceItem = (v, year) => `<li id="v-${esc(v.id)}"><p class="over">${COME[v.k][3]}${year ? `, edizione ${v.e.year}` : ''}, ${fmt(iso(new Date(v.at)), { day: 'numeric', month: 'long', year: 'numeric' })}</p><p>${esc(v.text)}</p>${v.photo ? `<img src="${esc(posterSrc(v.photo))}" alt="Foto allegata al consiglio" loading="lazy">` : ''}${v.k === 'domanda' ? v.answer ? `<p class="answer"><strong>Risposta della redazione</strong><br>${esc(v.answer)}<br><small>Fonte: ${source(v.src)}</small></p>` : '<p class="note">Ancora senza risposta.</p>' : ''}${S.curator ? `<button class="more" data-unvoice="${esc(v.id)}" data-ved="${esc(v.e.id)}">Togli</button>` : ''}</li>`;
const community = (e, eds = [e]) => { const l = voicesOf(eds); return `<section id="community"><h2>Chi c’è stato racconta</h2>${l.length ? `<ul class="voices">${l.map(v => voiceItem(v, eds.length > 1)).join('')}</ul><p class="note">I consigli sono esperienze personali. Data e programma arrivano solo dalle fonti.</p>` : '<p style="margin-top:8px">Ancora nessun consiglio. Comincia tu.</p>'}<div class="row"><a class="btn alt" id="ask" href="#chiedi-${e.id}">Chiedi</a><a class="btn alt" id="tip" href="#consiglio-${e.id}">Condividi un consiglio</a><a class="btn alt" id="upd" href="#segnala-${e.id}">Segnala un aggiornamento</a></div></section>`; };

const voiceForm = k => e => {
  const d = S.draft?.id === e.id && S.draft.type === k ? S.draft : (S.draft = { id: e.id, type: k, note: '' }), [title, label, ph] = COME[k];
  return `<div class="wrap pad"><a class="back" href="#${page(e)}">‹ Torna alla scheda</a><h1>${title}</h1><p class="lead">${esc(e.title)}</p>${Sito.numero ? `<form id="voice"><label for="note">${label}</label><textarea id="note" required minlength="8" maxlength="400" placeholder="${ph}">${esc(d.note)}</textarea>
    ${k === 'consiglio' && S.canUpload ? '<label for="photo">Una tua foto, facoltativa</label><input id="photo" type="file" accept="image/*"><label class="tick"><input type="checkbox" id="mine"><span>La foto è mia, si può mostrare e non ritrae bambini riconoscibili</span></label>' : ''}
    <div class="row"><button class="btn" id="send">Invia</button></div><p class="note">Si apre WhatsApp con il testo pronto: lo invii tu. La redazione lo legge prima di mostrarlo. Non scrivere nomi, telefoni o indirizzi di persone.</p></form>` : '<p class="alert">Con questo accesso puoi solo leggere: chiedi a Leonardo il permesso di contribuire.</p>'}</div>`;
};
V.chiedi = voiceForm('domanda'); V.consiglio = voiceForm('consiglio');

/* ---- Sentinelle: confermano o smentiscono ciò che vedono, non decidono ---- */
const opinions = r => Object.entries(S.pareri).filter(([u]) => u !== r.uid).flatMap(([, d]) => d.items?.[r.id] ? [d.items[r.id]] : []);
const COSA = ['Ero sul posto', 'Ho visto il cartello', 'Ho letto l’avviso ufficiale'];
const sentBox = r => { if (['proposta', 'scheda'].includes(r.type)) return ''; const o = opinions(r), si = o.filter(x => x.ok).length; return `<div class="sent">${S.coda[r.id] ? `<p><strong>Sentinelle:</strong> ${o.length ? `${count(si, 'conferma', 'confermano')}, ${count(o.length - si, 'non torna', 'non tornano')}` : 'in attesa di un riscontro'}</p>${o.map(x => `<p class="note">${x.ok ? 'Conferma' : 'Non torna'}: ${esc(x.how)}, ${stamp(x.at)}</p>`).join('')}` : `<button class="more" data-tosent="${esc(r.id)}">Chiedi un riscontro alle Sentinelle</button>`}</div>`; };
V.sentinelle = () => {
  const own = S.inbox[S.uid]?.items || {}, done = S.pareri[S.uid]?.items || {}, l = Object.entries(S.coda).filter(([id, c]) => !own[id] && findEd(c.ed)).sort((a, b) => a[1].at - b[1].at);
  return `<div class="wrap pad"><a class="back" href="#verifica">‹ ${S.curator ? 'Redazione' : 'I miei invii'}</a><h1>Sentinelle</h1><p class="lead">Conferma solo quello che hai visto o letto. Poi decide un redattore, con una fonte.</p>${l.map(([id, c]) => { const e = findEd(c.ed), m = done[id]; return `<div class="rep"><h3>${esc(c.text)}</h3><p><a href="#${page(e)}">${esc(e.title)}</a>, ${esc(city(e))}</p>${c.photo ? `<img src="${esc(posterSrc(c.photo))}" alt="Foto della segnalazione">` : ''}${m ? `<p id="mio-${id}"><strong>Hai risposto: ${m.ok ? 'confermo' : 'non torna'}</strong></p>` : S.uid ? `<label for="how-${id}">Come lo sai?</label><select id="how-${id}">${options([['', 'Scegli'], ...COSA.map(x => [x, x])], '')}</select><div class="row"><button class="btn" data-op="${id}" data-yes="1">Confermo</button><button class="btn alt" data-op="${id}">Non torna</button></div>` : ''}</div>`; }).join('') || '<p class="empty">Nessuna segnalazione da controllare adesso.</p>'}</div>`;
};

/* ---- redazione ---- */
const voiceRep = r => { const e = findEd(r.ed), open = isOpen(r); return `<div class="rep"><h3>${COME[r.type][3]}: ${esc(e?.title || r.ed)}</h3><p>«${esc(r.note)}»</p>${r.photo ? `<img src="${esc(posterSrc(r.photo))}" alt="Foto allegata"><p class="note">${r.mine ? 'Chi invia dichiara che la foto è sua.' : 'Nessuna dichiarazione sulla foto: non si può mostrare.'}</p>` : ''}<p class="note">${esc(r.status)}, ${stamp(r.at)}. Invio ${esc(r.id)}</p>${r.held && open ? `<p class="warnline">Trattenuto: ${esc(r.held.reason)}</p>` : ''}${S.curator && open ? `<form class="vform" data-id="${esc(r.id)}">${r.type === 'domanda' ? `<label for="an-${r.id}">Risposta, se la sai da una fonte</label><textarea id="an-${r.id}" maxlength="400"></textarea><label for="as-${r.id}">Fonte della risposta</label><input id="as-${r.id}" maxlength="200">` : ''}<div class="row"><button class="btn" data-pubvoice="${esc(r.id)}">Mostra nella scheda</button><button type="button" class="btn alt" data-no="${esc(r.id)}">Respingi</button></div></form>` : ''}${appealBox(r)}</div>`; };
const appealBox = r => r.uid === S.uid && (r.status === 'respinta' || r.held && isOpen(r) && r.status !== 'riesame chiesto') ? `<div class="row"><button class="btn alt" data-appeal="${esc(r.id)}">Chiedi un riesame</button></div>` : '';
const verificaBase = V.verifica;
V.verifica = () => {
  const keepR = S.reports, voices = keepR.filter(isVoice).sort((a, b) => isOpen(b) - isOpen(a) || b.at - a.at); let html; S.reports = keepR.filter(r => !isVoice(r)); try { html = verificaBase(); } finally { S.reports = keepR; }
  const at = html.indexOf('<section id="posters">'), n = Object.keys(S.coda).length;
  return html.slice(0, at) + `<div class="row"><a class="btn alt" id="tosentinels" href="#sentinelle">Sentinelle${n ? ` (${n})` : ''}</a></div>${voices.length ? `<section id="voices"><h2>Domande e consigli</h2>${voices.map(voiceRep).join('')}</section>` : ''}` + html.slice(at);
};
async function publishVoice(r, answer, src) {
  const photo = r.photo && r.mine ? r.photo : '', item = { k: r.type, text: r.note, at: r.at, ...(answer && { answer, src }), ...(photo && { photo }) };
  if (S.db) { const ref = S.db.doc('voci/' + r.ed), cur = (await ref.get()).data()?.items || {}; await ref.set({ items: { ...cur, [r.id]: item } }); if (!(await ref.get()).data()?.items?.[r.id]) throw Error('non riletto'); } else { (S.voci[r.ed] ??= { items: {} }).items[r.id] = item; store.set('voci', S.voci); }
  await strike(r, answer ? `Pubblicata con risposta. Fonte: ${src}` : 'Pubblicata nella scheda', { status: 'confermata', edId: r.ed });
}
const communityLive = db => {
  const on = (c, k) => db.collection(c).onSnapshot(s => { S[k] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); refresh(); }, () => {});
  on('voci', 'voci'); if (S.uid) on('coda', 'coda');
  if (S.curator) on('pareri', 'pareri'); else if (S.uid) db.doc('pareri/' + S.uid).onSnapshot(s => { S.pareri = s.exists ? { [S.uid]: s.data() } : {}; refresh(); }, () => {});
};
S.voci = window.claude ? {} : store.get('voci', {});

document.addEventListener('submit', ev => {
  const f = ev.target;
  if (f.classList.contains('vform')) { const r = S.reports.find(x => x.id === f.dataset.id), a = $('an-' + r.id)?.value.trim() || '', src = $('as-' + r.id)?.value.trim() || ''; if (a && !src) { toast('Indica la fonte della risposta.'); return $('as-' + r.id).focus(); } if (r.held && r.status !== 'riesame chiesto' && !f.dataset.sure) { f.dataset.sure = '1'; return toast('Era trattenuto dalla moderazione. Rileggilo e tocca di nuovo per mostrarlo.'); } return void act(f.querySelector('.btn'), () => publishVoice(r, a, src), 'Ora si vede nella scheda.'); }
  if (f.id !== 'voice') return;
  const d = S.draft, file = $('photo')?.files[0], mine = !!$('mine')?.checked, mod = Motore.moderate(d.note, { recent: recent(S.uid) });
  if (file && !mine) return toast('Conferma che la foto è tua, oppure toglila.');
  if (mod.outcome === 'da correggere' || mod.reason === 'ripetuto') return modNote(f, mod);
  act($('send'), async () => {
    const photo = file ? (await S.assets.upload(toBlob(await shrink(file)))).id : null, id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await backend.addReport({ id, ed: d.id, type: d.type, text: `${COME[d.type][3]}: ${findEd(d.id).title}`, note: d.note.trim(), photo, mine, value: '', src: '', ...heldAs(mod), at: Date.now() }); S.draft = null; location.hash = 'verifica';
  }, mod.outcome === 'passa' ? 'Inviato. Si vedrà dopo la lettura della redazione.' : 'Trattenuto: lo rilegge una persona.');
});
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tosent) { const r = S.reports.find(x => x.id === d.tosent); act(b, async () => { const c = { ed: r.ed, type: r.type, text: r.text, at: r.at, photo: r.photo || '' }; if (S.db) await S.db.doc('coda/' + r.id).set(c); else { S.coda[r.id] = c; refresh(); } }, 'Inviata alle Sentinelle, senza dire chi ha segnalato.'); }
  else if (d.op) { const how = $('how-' + d.op).value; if (!how) return toast('Indica come lo sai.'); act(b, async () => { const one = { ok: !!d.yes, how, at: Date.now() }; if (!S.db) { (S.pareri[S.uid] ??= { items: {} }).items[d.op] = one; return refresh(); } const ref = S.db.doc('pareri/' + S.uid); if ((await ref.get()).exists) await ref.update({ items: { [d.op]: one } }); else await ref.set({ items: { [d.op]: one } }); }, 'Riscontro inviato. Decide la redazione.'); }
  else if (d.unvoice) act(b, async () => { const { [d.unvoice]: _, ...items } = S.voci[d.ved].items; if (S.db) await S.db.doc('voci/' + d.ved).set({ items }); else { S.voci[d.ved].items = items; store.set('voci', S.voci); refresh(); } const r = S.reports.find(x => x.id === d.unvoice); if (r) await strike(r, 'Tolta dalla scheda', { status: 'annullata dalla redazione' }); }, 'Tolto dalla scheda.');
});
