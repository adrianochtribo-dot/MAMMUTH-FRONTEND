/* Strumenti vivi (richiesta di Leonardo, 29-12-2026): ogni icona del dock apre un foglio che fa davvero qualcosa.
   Il foglio sta sopra la pagina, che sotto non cambia. Il suo stato vive nella cronologia: Indietro lo ritrova com'era, e l'uscita torna al punto esatto.
   Nulla si finge: ciò che manca di fonte lo dice, le stime si chiamano stime, i messaggi partono solo quando la persona li invia. */
const Strumenti = (() => {
  const fuori = u => open(u, '_blank', 'noopener'), fermo = matchMedia('(prefers-reduced-motion:reduce)'), it = o => ({ day: 'numeric', month: 'long', ...o });
  const ORDINE = ['chiama', 'messaggi', 'lens', 'esplora', 'musica', 'waitlist', 'intorno', 'programma', 'agenda', 'organizzatore', 'racconta', 'ascolta'];
  const NOMI = { chiama: _tl('belfort.chiama'), messaggi: _tl('belfort.messaggi'), lens: _tl('belfort.mammuth-lens'), esplora: _tl('belfort.esplora'), musica: _tl('belfort.musica-live'), waitlist: _tl('belfort.lista-d-attesa'), intorno: _tl('belfort.intorno-a-te'), programma: _tl('app.programma'), agenda: _tl('belfort.agenda'), organizzatore: _tl('belfort.organizzatore'), racconta: _tl('belfort.racconta'), ascolta: _tl('belfort.ascolta'), altro: _tl('belfort.strumenti') };
  const CHICCHE = { chiama: _tl('st.c-chiama'), messaggi: _tl('st.c-messaggi'), lens: _tl('st.c-lens'), esplora: _tl('st.c-esplora'), musica: _tl('st.c-musica'), waitlist: _tl('st.c-waitlist'), intorno: _tl('st.c-intorno'), programma: _tl('st.c-programma'), agenda: _tl('st.c-agenda'), organizzatore: _tl('st.c-organizzatore'), racconta: _tl('st.c-racconta'), ascolta: _tl('st.c-ascolta'), altro: _tl('st.c-altro') };
  const COSA = { chiama: _tl('st.d-chiama'), messaggi: _tl('st.d-messaggi'), lens: _tl('st.d-lens'), esplora: _tl('st.d-esplora'), musica: _tl('st.d-musica'), waitlist: _tl('st.d-waitlist'), intorno: _tl('st.d-intorno'), programma: _tl('st.d-programma'), agenda: _tl('st.d-agenda'), organizzatore: _tl('st.d-organizzatore'), racconta: _tl('st.d-racconta'), ascolta: _tl('st.d-ascolta'), altro: _tl('st.d-altro') };

  /* ---- vibrazione breve, dove il dispositivo la offre ---- */
  const vibra = n => { try { navigator.vibrate?.(n); } catch { /* non disponibile */ } };

  /* ---- contesto: l'ultima festa o l'ultimo luogo guardato vale per tutti gli strumenti ---- */
  let ctx = store.get('contesto', null);
  const segui = (k, ed) => { if (!findCard(k)) return; ctx = { k, ...(ed && { ed }) }; store.set('contesto', ctx); };
  const migliore = c => { const l = all(c.t).filter(e => e.trad === c.x.id); return coming(l)[0] || l.filter(e => e.start).sort((a, b) => b.start.localeCompare(a.start))[0] || l[0]; };
  // Senza una festa già scelta: la prima salvata che deve ancora venire, poi la prossima con data nel Paese della lingua in uso.
  function qui() {
    let c = ctx && findCard(ctx.k), proposta = !c;
    if (!c) { const l = coming(every()).filter(e => e.start), e = savedItems(S.saved).events.find(x => x.state !== 'conclusa') || l.find(x => x.terr.cc === 'it' && x.start > today()) || l[0]; if (!e) return null; c = findCard(cardOf(e.terr, e.trad)); }
    const ed = ctx?.ed && !proposta && findEd(ctx.ed); return { ...c, e: ed && ed.trad === c.x.id && ed.terr.id === c.t.id ? ed : migliore(c), proposta };
  }

  /* ---- ora del posto ---- */
  const FUSI = { it: 'Europe/Rome', mt: 'Europe/Malta', in: 'Asia/Kolkata', ro: 'Europe/Bucharest', jp: 'Asia/Tokyo', fr: 'Europe/Paris', de: 'Europe/Berlin', bt: 'Asia/Thimphu', es: 'Europe/Madrid', be: 'Europe/Brussels', ch: 'Europe/Zurich', pt: 'Europe/Lisbon', gb: 'Europe/London', lu: 'Europe/Luxembourg', cz: 'Europe/Prague', nl: 'Europe/Amsterdam', at: 'Europe/Vienna', pe: 'America/Lima', co: 'America/Bogota', gp: 'America/Guadeloupe', hr: 'Europe/Zagreb', ph: 'Asia/Manila', se: 'Europe/Stockholm', tw: 'Asia/Taipei', pl: 'Europe/Warsaw', nz: 'Pacific/Auckland', bj: 'Africa/Porto-Novo', bo: 'America/La_Paz', cw: 'America/Curacao', ee: 'Europe/Tallinn', fo: 'Atlantic/Faroe', gr: 'Europe/Athens', hu: 'Europe/Budapest', im: 'Europe/Isle_of_Man', mq: 'America/Martinique', pr: 'America/Puerto_Rico', re: 'Indian/Reunion', si: 'Europe/Ljubljana', tt: 'America/Port_of_Spain', uy: 'America/Montevideo' };
  const fuso = t => t.cc === 'es' && /^l0escn/.test(t.id) ? 'Atlantic/Canary' : FUSI[t.cc] || '';
  const adesso = t => { const z = fuso(t); if (!z) return { d: today(), h: nowTime(), z: '' }; const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { d: `${p.year}-${p.month}-${p.day}`, h: `${p.hour}:${p.minute}`, z }; };
  const inCorso = e => e.start && e.state !== 'annullata' && e.start <= today() && e.end >= today() && (!e.days || e.days.includes(day(today()).getDay())) && Motore.hoursOn(e, today()).state !== 'chiuso';

  /* ---- parole dei dati d'origine: umore e musica non cambiano con la lingua ---- */
  const UMORI = { sapori: [_tl('st.u-sapori'), /sagra|polent|\bcib|cucin|piatt|dolc|\bvin[oi]\b|\bpane\b|mangia/i], fuoco: [_tl('st.u-fuoco'), /fal[oò]|\bfuoc|fiaccol|torc[eh]|rogo|bracier/i], musica: [_tl('st.u-musica'), /\bband[ae]\b|music|\bcant[ioa]\b|\bcor[oi]\b|tambur|danz|\bball[oi]\b|campan|pifferi|zampogn|organetto/i], cammino: [_tl('st.u-cammino'), /procession|pellegrin|cammin|corteo|sfilat/i], devozione: [_tl('st.u-devozione'), null], mercatini: [_tl('st.u-mercatini'), null] };
  let indice = null, sessioniMus = null; const ufficiali = new Set();
  function umori() {
    if (indice || !GREZZI) return indice || {}; indice = {}; sessioniMus = {};
    for (const t of GREZZI.list) {
      for (const x of t.traditions) { const s = [x.name, x.why, ...x.do].join(' '); indice[`festa-${t.id}-${x.id}`] = Object.entries(UMORI).filter(([k, [, r]]) => r ? r.test(s) || k === 'sapori' && x.kind === 'sagra' : k === 'devozione' ? x.kind === 'religiosa' : x.kind === 'mercatino').map(([k]) => k); }
      for (const e of t.editions) for (const s of e.sources || []) if (/organizz|comune|^ente/.test(s.type)) ufficiali.add(s.url);
      for (const e of t.editions) sessioniMus[e.id] = (e.sessions || []).flatMap((z, i) => UMORI.musica[1].test(z.title) ? [z.id || 'a' + (i + 1)] : []);
    }
    return indice;
  }
  const umore = e => umori()[cardOf(e.terr, e.trad)] || [], suona = e => umore(e).includes('musica') || sessioniMus?.[e.id]?.length > 0;

  /* ---- coda dei messaggi: senza rete si tengono, con la rete si inviano a un tocco ---- */
  const coda = () => store.get('coda', []), filo = k => store.get('filo', {})[k] || [];
  const annota = (k, m) => { const f = store.get('filo', {}); f[k] = [...(f[k] || []), m].slice(-30); store.set('filo', f); };
  function manda(testo, cosa, k = '') {
    const m = { id: 'm' + Date.now().toString(36), testo, cosa: String(cosa), k, at: Date.now() };
    if (!navigator.onLine) { store.set('coda', [...coda(), m]); if (k) annota(k, { at: m.at, testo: cosa, s: 'coda', id: m.id }); toast(_t('st.in-coda')); return ridisegna(); }
    if (k) annota(k, { at: m.at, testo: cosa, s: 'aperto' }); fuori(apriWhatsApp(testo)); toast(_t('sito.testo-pronto-in-whatsapp-mammuth')); ridisegna();
  }
  function spedisci(id) { const m = coda().find(x => x.id === id); if (!m) return; if (!navigator.onLine) return toast(_t('st.ancora-senza-rete')); store.set('coda', coda().filter(x => x.id !== id)); const f = store.get('filo', {}); (f[m.k] || []).forEach(x => { if (x.id === id) x.s = 'aperto'; }); store.set('filo', f); fuori(apriWhatsApp(m.testo)); ridisegna(); }
  const codaBox = () => { const l = coda(); return l.length ? `<section class="st-coda"><h3>${_t('st.da-inviare', { n: l.length })}</h3><p>${navigator.onLine ? _t('st.rete-tornata') : _t('st.partono-quando')}</p><ul class="st-lista">${l.map(m => `<li><p><strong>${esc(m.cosa)}</strong><small>${stamp(m.at)}</small></p><button type="button" class="st-b" data-st-spedisci="${m.id}"${navigator.onLine ? '' : ' disabled'}>${_t('st.invia')}</button></li>`).join('')}</ul></section>` : ''; };

  /* ---- feste sotto osservazione ---- */
  const attese = () => store.get('attese', {}), foto = e => e ? { s: e.start || '', f: e.end || '', o: e.time || '', st: e.state, l: e.spot || '' } : null;
  function novita(k) {
    const w = attese()[k], c = w && findCard(k), e = c && migliore(c); if (!e) return []; const a = w.v, b = foto(e), l = [];
    if (!a.s && b.s) l.push(_t('st.n-data', { a: span(e) })); else if (a.s && b.s && a.s !== b.s) l.push(_t('st.n-nuova-data', { a: span(e) }));
    if (a.st !== b.st && ['annullata', 'spostata'].includes(b.st)) l.push(String(STATI[b.st][0]));
    if (a.s === b.s && a.o !== b.o && b.o) l.push(_t('st.n-orario', { a: Lingua.ora(b.o) })); if (a.s === b.s && a.l !== b.l) l.push(_t('st.n-luogo', { a: b.l })); return l;
  }
  const conNovita = () => Object.keys(attese()).filter(k => novita(k).length);

  /* ---- numeri sulle icone: solo cose vere ---- */
  let memo = { t: 0 };
  function segno(id) {
    if (!GREZZI) return 0; if (Date.now() - memo.t > 4000 || memo.l !== Lingua.codice) { const vive = once(every().filter(inCorso)); memo = { t: Date.now(), l: Lingua.codice, musica: vive.filter(suona).length, intorno: Luoghi.posizione() ? vive.filter(e => { const p = Luoghi.posto(e.terr, e.place); return p && Luoghi.km(Luoghi.posizione(), p) <= 50; }).length : 0 }; }
    return { agenda: S.saved.length, messaggi: coda().length, waitlist: conNovita().length, altro: coda().length + conNovita().length, musica: memo.musica, intorno: memo.intorno }[id] || 0;
  }
  const detto = (id, n) => ({ agenda: _t('st.b-agenda', { n }), messaggi: _t('st.da-inviare', { n }), waitlist: _t('st.b-novita', { n }), altro: _t('st.b-altro', { n }), musica: _t('st.b-musica', { n }), intorno: _t('st.b-intorno', { n }) })[id];

  /* ---- dock personale: fino a cinque strumenti, più Altro ---- */
  const BASE = ['lens', 'esplora', 'intorno', 'agenda'], MAX = 5;
  const dock = () => { const l = store.get('dock', BASE).filter(x => ORDINE.includes(x)).slice(0, MAX); return l.length ? l : BASE; };
  function fissa(id) { const l = dock(), via = l.includes(id); if (via && l.length === 1) return toast(_t('st.almeno-uno')); if (!via && l.length >= MAX) return toast(_t('st.gia-cinque')); vibra(10); store.set('dock', via ? l.filter(x => x !== id) : [...l, id]); ridisegna(); Belfort.dock(); toast(via ? _t('st.tolto-dal-dock', { a: String(NOMI[id]) }) : _t('st.fissato', { a: String(NOMI[id]) })); }

  /* ---- foglio e cronologia ---- */
  let F = null, box = null, da = null, tornaA = null, orologio;
  const mem = {}; // ultimo stato di ogni strumento in questa visita
  const nota = () => { if (!F) return; F.y = box?.querySelector('.st-corpo')?.scrollTop || 0; mem[F.id] = F.d; try { history.replaceState({ ...history.state, st: { id: F.id, d: F.d, y: F.y, n: F.n, p: F.p } }, ''); } catch { /* cronologia non disponibile */ } };
  const metti = p => { Object.assign(F.d, p); nota(); };
  function apri(id, d = {}, el) {
    vibra(10); if (id === 'lens') { nota(); location.href = '/lens'; return; }
    const r = el?.getBoundingClientRect(); da = r?.width ? r : null; if (!F) { const a = document.activeElement; tornaA = a?.dataset?.cbTool ? `[data-cb-tool=${a.dataset.cbTool}]` : a?.matches?.('[data-cb=foglio]') ? '[data-cb=foglio]' : ''; }
    nota(); const n = (F?.n || 0) + 1; ferma(); F = { id, d: { ...mem[id], ...d }, y: 0, n, p: Math.round(scrollY) }; history.pushState({ st: { id, d: F.d, y: 0, n, p: F.p } }, ''); disegna(true);
  }
  // Uscire dal foglio è sempre un passo indietro nella cronologia: così il tasto Indietro del telefono e la X fanno la stessa cosa.
  const chiudi = () => { if (F) history.go(-F.n); }, indietro = () => { if (F) history.back(); };
  // La pagina sotto torna dov'era, anche dopo un ricaricamento o al ritorno da una festa: si riprova finché è abbastanza lunga.
  function sottoA(y) { let n = 0; const va = () => { if (!F || Math.abs(scrollY - y) < 2 || n++ > 12) return; scrollTo({ top: y, behavior: 'instant' }); setTimeout(va, 60); }; va(); }
  function daCronologia() {
    const s = history.state?.st, prima = F; if (!s) { if (!F) return; ferma(); F = null; da = null; disegna(); if (!prima.via && tornaA) [...document.querySelectorAll(tornaA)].find(e => e.offsetParent !== null)?.focus({ preventScroll: true }); return; }
    ferma(); da = null; F = { id: s.id, d: s.d || {}, y: s.y || 0, n: s.n || 1, p: s.p || 0 }; mem[s.id] = F.d; disegna(true); if (!prima) sottoA(s.p || 0);
  }
  addEventListener('popstate', daCronologia);
  const sotto = si => [...document.body.children].forEach(e => { if (e !== box && !e.matches('script,#toast')) e.inert = si; });
  const LOGO = `<img src="/mammuth/img/mammuth.png" alt="">`, X = `<path d="M18 6 6 18M6 6l12 12"/>`, SX = `<path d="m15 5-7 7 7 7"/>`, STELLA = `<path d="m12 3.6 2.6 5.300 5.800.8-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L3.600 9.700l5.800-.8Z"/>`;
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  function disegna(nuovo) {
    clearInterval(orologio);
    if (!F) { if (box) { sotto(false); box.remove(); box = null; document.documentElement.removeAttribute('data-foglio'); } return Belfort.aggiorna(); }
    if (!GREZZI || !qui()) return; // appena arrivano i dati il foglio si disegna da solo
    if (!box) { box = document.createElement('div'); box.id = 'strumento'; document.body.append(box); }
    sotto(true); document.documentElement.setAttribute('data-foglio', '');
    const f = !nuovo && document.activeElement?.id, sel = f && document.activeElement.selectionStart, y = nuovo ? F.y : box.querySelector('.st-corpo')?.scrollTop || 0;
    box.innerHTML = `<div class="st-velo" data-st="chiudi"></div><div class="st-foglio" role="dialog" aria-modal="true" aria-labelledby="st-t" data-id="${F.id}">
      <div class="st-testa"><button type="button" class="st-logo" data-st="casa" aria-label="${_t('st.logo-home')}">${LOGO}</button><div><h2 id="st-t" tabindex="-1">${NOMI[F.id]}</h2><p>${CHICCHE[F.id]}</p></div>${F.n > 1 ? `<button type="button" class="st-tondo" data-st="indietro" aria-label="${_t('raccolte.indietro')}">${ico(SX)}</button>` : ''}<button type="button" class="st-tondo" data-st="chiudi" aria-label="${_t('belfort.chiudi')}">${ico(X)}</button></div>
      <div class="st-corpo"${navigator.onLine ? '' : ' data-senza-rete'}>${navigator.onLine ? '' : `<p class="st-rete" role="status">${_t('st.senza-rete')}</p>`}${CORPI[F.id](F.d)}</div></div>`;
    const c = box.querySelector('.st-corpo'); c.scrollTop = y; c.addEventListener('scroll', () => { clearTimeout(c.t); c.t = setTimeout(nota, 150); }, { passive: true });
    if (nuovo) { box.querySelector('#st-t').focus({ preventScroll: true }); cresci(); } else if (f) { const e = $(f); e?.focus({ preventScroll: true }); try { if (sel != null) e.setSelectionRange(sel, sel); } catch { /* campo senza cursore */ } }
    box.querySelectorAll('.st-scelte').forEach(g => { const x = g.querySelector('[aria-pressed=true]'); if (x) { const r = x.getBoundingClientRect(), q = g.getBoundingClientRect(); if (r.right > q.right || r.left < q.left) g.scrollLeft += r.left - q.left - (q.width - r.width) / 2; } });
    DOPO[F.id]?.(nuovo); if (F && ['programma', 'musica', 'chiama'].includes(F.id)) orologio = setInterval(() => { if (!document.hidden && !box?.querySelector('input:focus,textarea:focus,select:focus')) ridisegna(); }, 60000);
  }
  const ridisegna = () => { if (F) disegna(); else Belfort.aggiorna(); };
  // Il foglio nasce dall'icona toccata.
  function cresci() {
    const s = box.querySelector('.st-foglio'); if (fermo.matches || !s.animate) return; const r = s.getBoundingClientRect();
    if (!da) return s.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
    const x = da.left + da.width / 2 - r.left, y = da.top + da.height / 2 - r.top; s.style.transformOrigin = `${x}px ${y}px`;
    s.animate([{ opacity: .2, transform: `scale(${Math.max(.12, da.width / r.width)})`, borderRadius: '40% 55% 60% 45%' }, { opacity: 1, transform: 'scale(1)', borderRadius: getComputedStyle(s).borderRadius }], { duration: 380, easing: CSS.supports('transition-timing-function', 'linear(0, 1)') ? 'linear(0, .3 14%, .72 30%, .95 46%, 1.012 60%, 1.008 74%, 1)' : 'cubic-bezier(.2,1,.3,1)' });
  }

  /* ---- pezzi comuni ---- */
  const b = (azione, testo, cl = '', altro = '') => `<button type="button" class="st-b ${cl}" data-st="${azione}"${altro}>${testo}</button>`, a = (h, testo, cl = '', est) => `<a class="st-b ${cl}" href="${esc(h)}"${est ? ' target="_blank" rel="noopener"' : ''}>${testo}</a>`;
  const scelte = (nome, l, v, label) => `<div class="st-scelte" role="group" aria-label="${label}">${l.map(([k, n]) => `<button type="button" id="st-${nome}-${k}" data-st-scelta="${nome}" data-v="${k}" aria-pressed="${String(v) === String(k)}">${n}</button>`).join('')}</div>`;
  const riga = (e, extra = '', dopo = '') => `<li><a href="#${page(e)}"><strong>${esc(trad(e).name)}</strong><small>${esc(e.terr.name)}${e.terr.cc === 'it' ? '' : ', ' + esc(country(e.terr.cc).name)} · ${esc(short(e))}</small>${extra}</a>${dopo}</li>`;
  const lista = l => `<ul class="st-lista">${l.join('')}</ul>`, nullo = t => `<p class="st-nota">${t}</p>`;
  // Barra del contesto, uguale ovunque: quale festa, e come cambiarla.
  function barra(c) {
    return `<section class="st-ctx"><div><small>${c.proposta ? _t('st.prossima-in-catalogo') : _t('st.festa-in-uso')}</small><p><a href="#${c.e ? page(c.e) : c.key}"><strong>${esc(c.x.name)}</strong></a></p><small>${esc(c.t.name)}${c.e ? ' · ' + esc(short(c.e)) : ''}</small></div><button type="button" class="st-b" id="st-cambia" data-st="cambia" aria-expanded="${!!F.d.cambia}">${F.d.cambia ? _t('belfort.chiudi') : _t('st.cambia')}</button></section>
      ${F.d.cambia ? `<div class="st-cambia"><label for="st-q">${_t('st.cerca-una-festa')}</label><input id="st-q" type="search" autocomplete="off" value="${esc(F.d.q || '')}" placeholder="${_t('app.nazione-citta-o-festa')}"><div id="st-trovate" aria-live="polite">${trovate(F.d.q || '')}</div></div>` : ''}`;
  }
  function trovate(q) {
    const w = norm(q.trim()), l = w.length > 1 ? once(coming(every()).concat(every())).filter(e => w.split(' ').every(p => hayOf(e, trad(e)).includes(' ' + p))) : once([...savedItems(S.saved).events, ...every().filter(inCorso), ...coming(every())]);
    return l.length ? `<ul class="st-lista">${l.slice(0, 6).map(e => `<li><button type="button" data-st-festa="${cardOf(e.terr, e.trad)}"><strong>${esc(trad(e).name)}</strong><small>${esc(e.terr.name)} · ${esc(short(e))}</small></button></li>`).join('')}</ul>` : nullo(_t('st.nessuna-festa-con'));
  }
  const frase1 = s => (String(s).match(/^.{20,}?[.!?。](?=\s|$)/s) || [s])[0];

  /* ================= 1. CHIAMA, Linea del Rito ================= */
  const telefono = x => { const c = x.host?.contact || '', m = c.match(/\+?\d[\d ]{7,}\d/); return m ? { n: m[0].trim(), tel: (m[0].trim().startsWith('+') ? '' : '+39') + m[0].replace(/ /g, ''), chi: c.includes(':') ? c.split(':')[0] : x.host.name, uff: !/^(\+39 ?)?3/.test(m[0]) } : null; };
  const FASCE = [['mattina', _tl('st.mattina')], ['pomeriggio', _tl('st.pomeriggio')], ['sera', _tl('st.sera')]];
  const copione = c => _t('st.copione', { a: c.x.name, b: c.e?.start ? span(c.e) : _t('app.data-da-annunciare-2') });
  function chiama(d) {
    const c = qui(), p = telefono(c.x), o = adesso(c.t), g = day(o.d).getDay(), chiuso = p?.uff && (g === 0 || g === 6 || o.h < '08:30' || o.h > '18:00'), uff = (c.e?.sources || []).filter(s => umori() && ufficiali.has(s.url)).slice(0, 2);
    const altre = dests().flatMap(t => t.traditions.map(x => ({ t, x, p: telefono(x) }))).filter(y => y.p && !(y.t.id === c.t.id && y.x.id === c.x.id));
    return `${barra(c)}<section class="st-carta"><h3>${_t('st.scheda-pronta')}</h3><dl><div><dt>${_t('app.quando')}</dt><dd>${esc(c.e?.start ? span(c.e) : _t('app.data-da-annunciare-2'))}</dd></div><div><dt>${_t('app.dove')}</dt><dd>${esc(c.e && where(c.e) ? where(c.e) + (where(c.e).includes(c.t.name) ? '' : ', ' + c.t.name) : c.t.name)}</dd></div><div><dt>${_t('app.organizza')}</dt><dd>${esc(c.x.host?.name || _t('st.non-indicato'))}</dd></div></dl>
      <p class="st-dire"><small>${_t('st.cosa-dire')}</small>${esc(copione(c))}</p>
      ${p ? `<div class="st-az">${a('tel:' + p.tel, _t('st.chiama-numero', { a: p.n }), 'oro')}${b('copia', _t('st.copia-testo'), '', ` data-t="${esc(copione(c))}"`)}</div><p class="st-nota">${esc(p.chi)}. ${_t('st.numero-da', { a: c.x.host.src })} ${chiuso ? _t('st.ufficio-chiuso', { a: Lingua.ora(o.h) }) : _t('st.orari-non-pubblicati')}</p>` : `<p class="st-nota"><strong>${_t('st.nessun-numero')}</strong> ${_t('st.nessun-numero-perche')}</p>${uff.length ? `<div class="st-az">${uff.map(s => a(s.url, _t('st.apri-fonte', { a: esc(s.name) }), '', true)).join('')}</div>` : ''}`}</section>
      <section class="st-carta"><h3>${_t('st.richiamata')}</h3><p class="st-nota">${_t('st.richiamata-come')}</p><label for="st-fascia">${_t('st.quando-preferisci')}</label><select id="st-fascia" data-st-campo="fascia">${options(FASCE, d.fascia || 'mattina')}</select><label for="st-dom">${_t('st.cosa-vuoi-sapere')}</label><textarea id="st-dom" data-st-campo="dom" maxlength="240">${esc(d.dom || '')}</textarea><div class="st-az">${b('richiama', _t('st.chiedi-richiamata'), p && !chiuso ? '' : 'oro')}</div></section>
      ${altre.length ? `<section><h3>${_t('st.feste-con-numero', { n: altre.length })}</h3><ul class="st-lista">${altre.map(y => `<li><button type="button" data-st-festa="${cardOf(y.t, y.x.id)}"><strong>${esc(y.x.name)}</strong><small>${esc(y.t.name)} · ${esc(y.p.n)}</small></button></li>`).join('')}</ul></section>` : ''}`;
  }

  /* ================= 2. MESSAGGI, Filo della Piazza ================= */
  let FRASI = null; const PARLA = { it: 'it', mt: 'en', in: 'en', ro: 'ro', jp: 'ja', fr: 'fr', de: 'de', bt: 'en', es: 'es', be: 'fr', ch: 'de', pt: 'pt', gb: 'en', lu: 'fr', br: 'pt', cz: 'cs', nl: 'nl', mx: 'es', at: 'de', pe: 'es', co: 'es', gp: 'fr', hr: 'hr', ph: 'en', se: 'sv', tw: 'zh', pl: 'pl', nz: 'en', ca: 'en', au: 'en', bj: 'fr', bo: 'es', bq: 'nl', ck: 'en', cv: 'pt', cw: 'nl', ee: 'et', fo: 'da', gl: 'da', gr: 'el', hu: 'hu', im: 'en', mq: 'fr', pf: 'fr', pr: 'es', re: 'fr', si: 'sl', tt: 'en', us: 'en', uy: 'es' };
  const idioma = t => PARLA[t.cc] || 'en', nomeLingua = l => { try { return new Intl.DisplayNames([Lingua.tag], { type: 'language' }).of(l); } catch { return l; } };
  const DOMANDE = [_tl('st.f-1'), _tl('st.f-2'), _tl('st.f-3'), _tl('st.f-4'), _tl('st.f-5'), _tl('st.f-6')];
  function avvisi(c) {
    const e = c.e, l = []; if (!e) return ''; if (e.change) l.push([e.change.text, e.change.src, stamp(e.change.at)]);
    const s = e.sources?.[0]; l.push([`${STATI[e.state][0]}. ${e.start ? span(e) : senzaData(e)}`, s && `<a target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.name)}</a>`, _t('st.controllato-il', { a: fmt(e.checked || c.t.checked, it({ year: 'numeric' })) })]);
    (e.conflicts || []).forEach(k => l.push([_t('app.le-fonti-non-coincidono', { a: esc(k.topic.toLowerCase()) }), '', '']));
    return `<section class="st-fissati"><h3>${ico('<path d="M9 4h6l-1 6 3 3H7l3-3ZM12 13v7"/>')}${_t('st.avvisi')}</h3>${l.map(([t, f, q]) => `<div><p>${t}</p><small>${[f, q].filter(Boolean).join(' · ')}</small></div>`).join('')}</section>`;
  }
  function messaggi(d) {
    const c = qui(), l = idioma(c.t), k = c.key, serve = l !== Lingua.codice.slice(0, 2), m = filo(k), tr = serve && FRASI?.[l];
    return `${barra(c)}${avvisi(c)}${codaBox()}
      <section><h3>${_t('st.il-tuo-filo')}</h3>${m.length ? `<ul class="st-filo">${m.map(x => `<li><p>${esc(x.testo)}</p><small>${stamp(x.at)} · ${x.s === 'coda' ? _t('st.s-coda') : _t('st.s-aperto')}</small></li>`).join('')}</ul>` : nullo(_t('st.filo-vuoto'))}</section>
      <section class="st-carta"><label for="st-msg">${_t('st.scrivi-messaggio')}</label><textarea id="st-msg" data-st-campo="msg" maxlength="600">${esc(d.msg || '')}</textarea>
      <div class="st-scelte" role="group" aria-label="${_t('st.frasi-pronte')}">${DOMANDE.map((x, i) => `<button type="button" data-st-frase="${i}">${x}</button>`).join('')}</div>
      ${serve ? `<div class="st-trad" lang="${l}"><small lang="${Lingua.tag}">${_t('st.in-lingua', { a: nomeLingua(l) })}</small><p id="st-tradotto" aria-live="polite">${esc(tr && d.frase != null && d.msg === String(DOMANDE[d.frase]) ? tr[d.frase] : d.tr || '')}</p><small lang="${Lingua.tag}" id="st-trad-nota">${'Translator' in self ? _t('st.traduce-dispositivo') : _t('st.traduce-frasi')}</small></div>` : ''}
      <div class="st-az">${b('scrivi', _t('st.manda-mammuth'), 'oro')}${b('inoltra', _t('st.scegli-destinatario'))}${b('copia-msg', _t('st.copia-testo'))}</div><p class="st-nota">${_t('st.messaggi-nota')}</p></section>
      ${c.e ? `<div class="st-az">${a('#chiedi-' + c.e.id, _t('st.domanda-pubblica'))}${a('#segnala-' + c.e.id, _t('community.segnala-un-aggiornamento'))}</div>` : ''}`;
  }
  let trad1 = {}; async function traduci() { // traduttore del browser, dove c'è: lavora sul dispositivo
    const c = qui(), l = idioma(c.t), t = F?.d.msg?.trim(); if (!('Translator' in self) || !t || l === Lingua.codice.slice(0, 2)) return;
    try { const k = Lingua.codice.slice(0, 2) + l, tr = await (trad1[k] ??= Translator.create({ sourceLanguage: Lingua.codice.slice(0, 2), targetLanguage: l })), s = await tr.translate(t); if (F?.id === 'messaggi' && F.d.msg.trim() === t) { metti({ tr: s }); $('st-tradotto').textContent = s; } } catch { trad1 = {}; if ($('st-trad-nota')) $('st-trad-nota').textContent = _t('st.traduce-frasi'); }
  }
  const testoMsg = () => { const c = qui(), t = (F.d.msg || '').trim(), tr = $('st-tradotto')?.textContent.trim(); return { c, t, tutto: [`${c.x.name}, ${c.t.name}`, t, tr].filter(Boolean).join('\n\n') + (c.e ? '\n\n' + link(c.e) : '') }; };

  /* ================= 4. ESPLORA, Bussola delle Chicche ================= */
  const QUANDI = [['ora', _tl('st.q-adesso')], ['weekend', _tl('app.questo-weekend')], ['mese', _tl('app.entro-30-giorni')], ['sempre', _tl('app.in-qualsiasi-data')]];
  const nelTempo = (e, q) => { const t0 = today(), wd = day(t0).getDay(), sat = addDays(t0, wd === 0 ? -1 : 6 - wd); return q === 'ora' ? inCorso(e) : q === 'sempre' ? e.state !== 'conclusa' && listed(e) : e.start && !['conclusa', 'annullata'].includes(e.state) && (q === 'weekend' ? e.start <= addDays(sat, 1) && e.end >= sat && e.end >= t0 : e.start <= addDays(t0, 30)); };
  const daQui = () => { const p = Luoghi.posizione(); if (p) return { ...p, nome: _t('st.te') }; const c = qui(), q = c && Luoghi.posto(c.t, c.e?.place); return q && { ...q, nome: c.t.name, luogo: true }; };
  const lontano = (e, p) => { const q = p && Luoghi.posto(e.terr, e.place); return q ? { d: Luoghi.km(p, q), circa: q.circa, q } : null; };
  function esplora(d) {
    const q = d.quando || 'mese', u = d.umore || 'tutti', r = +d.km || 0, p = daQui(); let l = once(coming(every()).filter(e => nelTempo(e, q) && (u === 'tutti' || umore(e).includes(u)))).map(e => ({ e, k: lontano(e, p) }));
    if (r) l = l.filter(x => x.k && x.k.d <= r).sort((x, y) => x.k.d - y.k.d); const n = l.length, giro = (d.giro || 0) % Math.max(1, n), mostra = [...l.slice(giro), ...l.slice(0, giro)].slice(0, d.tutte ? 40 : 6);
    return `${scelte('quando', QUANDI, q, _t('app.quando'))}${scelte('umore', [['tutti', _t('st.ogni-umore')], ...Object.entries(UMORI).map(([k, [x]]) => [k, x])], u, _t('st.umore'))}${scelte('km', [[0, _t('st.ovunque')], ...[25, 50, 100, 250].map(k => [k, _t('luoghi.km', { a: k })])], r, _t('st.distanza'))}
      <p class="st-nota">${r && p ? _t('st.distanza-da', { a: esc(p.nome) }) : ''} ${Luoghi.posizione() ? '' : `<button type="button" class="st-link" data-st="posizione">${_t('st.usa-posizione')}</button>`}</p>
      <h3 class="st-conta" role="status">${_t('st.trovate', { n })}</h3>${n ? lista(mostra.map(({ e, k }) => riga(e, `<span class="st-chicca"><b>${_t('st.chicca')}</b> ${esc(frase1(trad(e).why))}</span>${k && (r || Luoghi.posizione()) ? `<small>${_t('st.a-km', { a: quanto(k) })}</small>` : ''}`))) : `<div class="st-vuoto"><p>${_t('st.nessuna-qui')}</p><div class="st-az">${r ? `<button type="button" class="st-b oro" data-st-scelta="km" data-v="0">${_t('st.cerca-ovunque')}</button>` : ''}${q !== 'sempre' ? `<button type="button" class="st-b" data-st-scelta="quando" data-v="sempre">${_t('st.togli-data')}</button>` : ''}${u !== 'tutti' ? `<button type="button" class="st-b" data-st-scelta="umore" data-v="tutti">${_t('st.ogni-umore')}</button>` : ''}</div></div>`}
      <div class="st-az">${n > 6 ? b('gira', _t('st.altre-chicche'), 'oro') : ''}${a('#cerca', _t('st.apri-atlante'))}${a('#mappa', _t('app.vedi-la-mappa'))}</div>`;
  }
  const quanto = k => k.circa ? _t('luoghi.circa-km', { a: Lingua.numero(Math.max(1, Math.round(k.d))) }) : k.d < 1 ? _t('luoghi.meno-di-1-km') : _t('luoghi.km', { a: Lingua.numero(Math.round(k.d)) });

  /* ================= 5. MUSICA LIVE, Orecchio Mammuth ================= */
  const SUONI = { banda: [_tl('st.o-banda'), ['Brass instrument', 'Trumpet', 'Trombone', 'French horn', 'Orchestra']], canto: [_tl('st.o-canto'), ['Choir', 'Chant', 'Singing', 'A capella', 'Vocal music', 'Mantra']], tamburi: [_tl('st.o-tamburi'), ['Drum', 'Snare drum', 'Bass drum', 'Percussion', 'Timpani', 'Drum kit']], campane: [_tl('st.o-campane'), ['Church bell', 'Bell']], fuochi: [_tl('st.o-fuochi'), ['Fireworks', 'Firecracker']], folla: [_tl('st.o-folla'), ['Crowd', 'Chatter', 'Cheering', 'Applause', 'Hubbub, speech noise, speech babble', 'Children shouting']] };
  let orecchio = { s: 'fermo' }, chiudiMic = null;
  const PROC = [_tl('st.o-processione'), ['banda', 'canto', 'campane']];
  function esito(p) { // la processione è un'ipotesi: canto con banda o campane insieme
    const o = Object.entries(p).sort((x, y) => y[1] - x[1]), forte = o.filter(([k, v]) => v >= .3 && k !== 'folla'), [k, v] = o[0]; if (!forte.length) return v >= .3 ? { t: _t('st.sento', { a: String(SUONI[k][0]) }), k } : { t: _t('st.non-riconosco'), k: '' };
    const proc = p.canto >= .25 && (p.banda >= .25 || p.campane >= .25); return { t: _t(forte[0][1] >= .6 ? 'st.sento' : 'st.forse', { a: String(proc ? PROC[0] : SUONI[forte[0][0]][0]) }), k: forte[0][0] };
  }
  async function ascoltaMusica() {
    if (orecchio.s === 'ascolto') { chiudiMic?.(); return ridisegna(); } if (orecchio.s === 'apro') return;
    if (!navigator.mediaDevices?.getUserMedia) { orecchio = { s: 'errore', t: _t('st.mic-assente') }; return ridisegna(); }
    orecchio = { s: 'apro' }; ridisegna(); let flusso;
    try { flusso = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); } catch (e) { orecchio = { s: 'errore', t: e?.name === 'NotAllowedError' ? _t('st.mic-negato') : _t('st.mic-assente') }; return ridisegna(); }
    try { if (typeof Orecchio === 'undefined') await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = '/mammuth/orecchio/orecchio.js'; s.onload = ok; s.onerror = ko; document.body.append(s); }); await Orecchio.carica(); } catch { flusso.getTracks().forEach(t => t.stop()); orecchio = { s: 'errore', t: _t('st.orecchio-non-si-carica') }; return ridisegna(); }
    if (F?.id !== 'musica') return flusso.getTracks().forEach(t => t.stop());
    const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), src = ac.createMediaStreamSource(flusso), nodo = ac.createScriptProcessor(4096, 1, 1), passo = ac.sampleRate / 16000; let q = new Float32Array(Orecchio.N), n = 0, resto = 0, fin = false; const punti = Object.fromEntries(Object.keys(SUONI).map(k => [k, 0])), giri = [];
    ac.resume?.(); orecchio = { s: 'ascolto', p: punti, n: 0 };
    chiudiMic = () => { if (fin) return; fin = true; nodo.disconnect(); src.disconnect(); flusso.getTracks().forEach(t => t.stop()); ac.close(); chiudiMic = null; orecchio = { ...orecchio, s: orecchio.n ? 'fatto' : 'fermo' }; };
    nodo.onaudioprocess = ev => { if (fin) return; const x = ev.inputBuffer.getChannelData(0);
      for (; resto < x.length; resto += passo) { const i = Math.floor(resto), z = Math.min(x.length, Math.max(i + 1, Math.floor(resto + passo))); let s = 0; for (let k = i; k < z; k++) s += x[k]; q[n++] = s / (z - i); if (n === q.length) { const onda = q; q = new Float32Array(Orecchio.N); n = 0; setTimeout(() => misura(onda)); } } resto -= x.length; };
    const misura = onda => { if (fin) return; const r = Orecchio.ascolta(onda); giri.push(r); if (giri.length > 6) giri.shift(); for (const k in SUONI) punti[k] = Math.max(...SUONI[k][1].map(v => giri.reduce((s, g) => s + (g[v] || 0), 0) / giri.length)); orecchio.n++; if (orecchio.n >= 12) chiudiMic(); if (F?.id === 'musica') { const e = $('st-orecchio'); if (e) e.innerHTML = orecchioBox(); } };
    src.connect(nodo); nodo.connect(ac.destination); ridisegna();
  }
  const orecchioBox = () => { const o = orecchio, va = o.s === 'ascolto';
    return `<div class="st-az">${b('orecchio', va ? _t('st.ferma') : o.s === 'apro' ? _t('st.apro-microfono') : o.s === 'fatto' ? _t('st.ascolta-ancora') : _t('st.ascolta-adesso'), 'oro', o.s === 'apro' ? ' aria-busy="true"' : '')}</div>${o.s === 'errore' ? `<p class="st-avviso" role="alert">${o.t}</p>` : ''}${o.p && o.n ? `<p class="st-esito" role="status">${esito(o.p).t}</p><ul class="st-barre">${Object.entries(SUONI).map(([k, [n]]) => `<li><span>${n}</span><i aria-hidden="true"><b style="width:${Math.round(o.p[k] * 100)}%"></b></i><em>${Lingua.numero(Math.round(o.p[k] * 100))}%</em></li>`).join('')}</ul>` : va ? nullo(_t('st.sto-ascoltando')) : ''}`; };
  function musica() {
    const vive = once(every().filter(e => inCorso(e) && suona(e))), poi = once(coming(every()).filter(e => e.start > today() && suona(e))).slice(0, 8);
    const palco = e => { const o = adesso(e.terr), z = (e.sessions || []).filter(s => sessioniMus[e.id]?.includes(s.id)), ora = z.filter(s => s.date === o.d && s.time && s.time <= o.h).at(-1), pr = inOrder(z).find(s => s.date > o.d || s.date === o.d && (!s.time || s.time > o.h)); return `<span class="st-palco">${ora ? `<span><b>${_t('st.cominciato-alle', { a: Lingua.ora(ora.time) })}</b> ${esc(ora.title)}</span>` : ''}${pr ? `<span><b>${_t('st.prossimo')}</b> ${esc(quandoZ(pr))}, ${esc(pr.title)}</span>` : ''}${ora || pr ? '' : `<span>${_t('st.scaletta-assente')}</span>`}</span>`; };
    return `<section class="st-carta"><h3>${_t('st.che-cosa-suona')}</h3><p class="st-nota">${_t('st.orecchio-nota')}</p><div id="st-orecchio">${orecchioBox()}</div></section>
      <section><h3>${_t('st.palco-live', { n: vive.length })}</h3>${vive.length ? lista(vive.map(e => riga(e, palco(e)))) : nullo(_t('st.nessun-palco'))}</section>
      <section><h3>${_t('st.prossime-musica')}</h3>${lista(poi.map(e => riga(e, palco(e))))}</section><p class="st-nota">${_t('st.brani-nota')}</p>`;
  }
  const quandoZ = z => `${fmt(z.date, { weekday: 'short', day: 'numeric', month: 'short' })}${z.time ? ', ' + Lingua.ora(z.time) : ''}`;

  /* ================= 6. LISTA D'ATTESA, Posto in Zanna ================= */
  function waitlist() {
    const c = qui(), w = attese(), k = c.key, gia = !!w[k], l = Object.keys(w).map(findCard).filter(Boolean).map(y => ({ ...y, e: migliore(y), n: novita(y.key) })).filter(y => y.e).sort((x, y) => y.n.length - x.n.length || sortKey(x.e).localeCompare(sortKey(y.e)));
    return `${barra(c)}<div class="st-az">${b('attendi', gia ? _t('st.non-avvisarmi') : _t('st.avvisami'), gia ? '' : 'oro', ` aria-pressed="${gia}"`)}</div><p class="st-nota">${_t('st.attesa-come')}</p>
      <section><h3>${_t('st.la-tua-coda', { n: l.length })}</h3>${l.length ? lista(l.map((y, i) => riga(y.e, y.n.length ? `<span class="st-nuovo">${_t('st.novita')}: ${y.n.map(esc).join('. ')}</span>` : `<small>${_t('st.nessuna-novita', { a: stamp(w[y.key].at) })}</small>`, `<button type="button" class="st-b" data-st-visto="${y.key}">${y.n.length ? _t('st.visto') : _t('raccolte.togli')}</button>`))) : nullo(_t('st.coda-vuota'))}</section>
      <section class="st-carta"><h3>${_t('st.zanna-zero')}</h3><p class="st-nota">${_t('st.zanna-zero-stato')}</p><div class="st-az">${b('zero', _t('st.scrivimi-zero'))}</div></section>`;
  }

  /* ================= 7. INTORNO A TE, Eco Vicina ================= */
  let METEO = null; const chiediMeteo = () => { if (METEO) return; METEO = { s: 'attesa' }; load('/mammuth/data/meteo.json').then(x => { METEO = x; ridisegna(); }, () => { METEO = { s: 'errore' }; }); };
  // Previsione ECMWF già calcolata per le feste dei sette giorni seguenti. Dopo 48 ore non si mostra più.
  function cielo(e) {
    if (!METEO?.luoghi || Date.now() - new Date(METEO.corsa) > 48 * 36e5) return ''; const g = METEO.luoghi[`${e.terr.id}/${e.place}`]?.giorni, d = e.start > today() ? e.start : today(), x = g?.[d]; if (!x) return '';
    const q = x.totale / METEO.scenari, neve = x.gradi[1] <= 1; return `<small>${_t('st.meteo', { a: fmt(d, { weekday: 'long' }), b: q >= .6 ? (neve ? _t('st.m-neve') : _t('st.m-pioggia')) : q >= .3 ? _t('st.m-incerto') : _t('st.m-asciutto'), c: x.gradi[0], d: x.gradi[1] })}</small>`;
  }
  const eta = () => METEO?.corsa ? Date.now() - new Date(METEO.corsa) > 48 * 36e5 ? _t('st.meteo-vecchio') : _t('st.meteo-fonte', { a: stamp(METEO.corsa) }) : '';
  // Stima dichiarata: solo il calendario, con i motivi scritti accanto.
  function folla(e) {
    if (!e.start) return ''; const d = e.start > today() ? e.start : today(), g = day(d).getDay(), m = []; if (g === 0 || g === 6) m.push(fmt(d, { weekday: 'long' })); if (civils(e.terr.cc).some(v => v.d === d)) m.push(_t('st.festivo')); if (e.start === e.end) m.push(_t('st.giorno-unico')); else if (d === e.start) m.push(_t('st.primo-giorno')); else if (d === e.end) m.push(_t('st.ultimo-giorno'));
    return `<small>${_t('st.folla', { a: m.length > 1 ? _t('st.folla-alta') : m.length ? _t('st.folla-media') : _t('st.folla-normale'), b: m.length ? ' (' + Lingua.lista(m) + ')' : '' })}</small>`;
  }
  const piedi = k => k.d <= 12 ? _t('st.a-piedi', { a: Lingua.numero(Math.max(5, Math.round(k.d * 1.3 / 4.5 * 12) * 5)) }) : _t('st.troppo-a-piedi');
  function intorno(d) {
    chiediMeteo(); const io = Luoghi.posizione(), p = daQui(), r = +d.km || 50, q = d.quando || 'mese', tutte = once(coming(every()).filter(e => nelTempo(e, q))).map(e => ({ e, k: lontano(e, p) })).filter(x => x.k).sort((x, y) => x.k.d - y.k.d), l = tutte.filter(x => x.k.d <= r), prima = tutte[0];
    const punti = {}; l.forEach(x => { const y = punti[x.e.terr.id] ??= { ...x, n: 0 }; y.n++; });
    const seg = Object.values(punti).map(x => { const la = p.lat * Math.PI / 180, dx = (x.k.q.lon - p.lon) * Math.cos(la), dy = x.k.q.lat - p.lat, h = Math.hypot(dx, dy) || 1, s = 26 + Math.min(1, x.k.d / r) * 104; return `<g><circle cx="${(150 + dx / h * s).toFixed(1)}" cy="${(150 - dy / h * s).toFixed(1)}" r="11"/><text x="${(150 + dx / h * s).toFixed(1)}" y="${(154.500 - dy / h * s).toFixed(1)}">${x.n}</text></g>`; }).join('');
    return `${io ? '' : `<section class="st-carta"><h3>${_t('st.dove-sei')}</h3><p class="st-nota">${_t('st.posizione-nota')}</p><div class="st-az">${b('posizione', _t('st.usa-posizione'), 'oro')}</div>${d.neg ? `<p class="st-avviso" role="alert">${_t('st.posizione-negata')}</p>` : ''}</section>${barra(qui())}`}
      ${scelte('quando', QUANDI, q, _t('app.quando'))}${scelte('km', [10, 25, 50, 100].map(k => [k, _t('luoghi.km', { a: k })]), r, _t('st.distanza'))}
      ${p ? `<svg class="st-radar" viewBox="0 0 300 300" role="img" aria-label="${_t('st.radar', { n: l.length, a: r, b: esc(p.nome) })}"><circle cx="150" cy="150" r="130"/><circle cx="150" cy="150" r="78"/><circle class="c" cx="150" cy="150" r="6"/><circle class="eco" cx="150" cy="150" r="130"/>${seg}</svg><h3 class="st-conta" role="status">${_t('st.entro-da', { n: l.length, a: r, b: esc(p.nome) })}</h3>
      ${l.length ? lista(l.slice(0, 20).map(({ e, k }) => riga(e, `<small>${quanto(k)} · ${piedi(k)}</small>${cielo(e)}${folla(e)}`, `<a class="st-b" target="_blank" rel="noopener" href="${esc(eventMaps(e))}">${_t('app.indicazioni')}</a>`))) : `<div class="st-vuoto"><p>${prima ? _t('st.la-piu-vicina', { a: esc(trad(prima.e).name), b: quanto(prima.k) }) : _t('st.nessuna-qui')}</p><div class="st-az">${prima ? a('#' + page(prima.e), _t('st.apri-festa'), 'oro') : ''}${q !== 'sempre' ? `<button type="button" class="st-b" data-st-scelta="quando" data-v="sempre">${_t('st.togli-data')}</button>` : ''}</div></div>`}` : nullo(_t('st.carico-distanze'))}
      <p class="st-nota">${_t('st.intorno-nota')} ${eta()}</p>`;
  }

  /* ================= 8. PROGRAMMA, Linea Viva ================= */
  function programma(d) {
    const c = qui(), e = c.e, z = e?.sessions ? inOrder(e.sessions) : [], o = adesso(c.t), mio = r => S.saved.includes(r), l = d.mio ? z.filter(s => mio(`${e.id}-${s.id}`)) : z, passato = s => (s.endDate || s.date) < o.d || s.date === o.d && s.time && s.time < o.h, ora = z.filter(s => s.date === o.d && s.time && s.time <= o.h && +o.h.slice(0, 2) - +s.time.slice(0, 2) <= 2).at(-1), pr = z.find(s => !passato(s) && s !== ora);
    const vive = once([...every().filter(y => inCorso(y) && y.sessions), ...coming(every()).filter(y => y.sessions)]).filter(y => !(y.terr.id === c.t.id && y.trad === c.x.id)).slice(0, 5);
    const manca = s => { const g = Math.round((day(s.date) - day(o.d)) / 864e5); if (g) return _t('st.tra-giorni', { n: g }); if (!s.time) return _t('st.oggi'); const m = (+s.time.slice(0, 2) - +o.h.slice(0, 2)) * 60 + +s.time.slice(3) - +o.h.slice(3); return m >= 60 ? _t('st.tra-ore', { n: Math.round(m / 60) }) : _t('st.tra-minuti', { n: m }); };
    return `${barra(c)}${e?.change ? `<p class="st-avviso"><strong>${esc(e.change.text)}</strong> ${_t('app.verificato-il-fonte', { a: stamp(e.change.at), b: esc(e.change.src) })}</p>` : ''}
      ${z.length && e.state !== 'annullata' ? `<div class="st-ora"><div><small>${_t('st.adesso', { a: Lingua.ora(o.h) })}</small><p>${ora ? `${esc(ora.title)}<br><small>${_t('st.cominciato-alle', { a: Lingua.ora(ora.time) })}</small>` : e.state === 'conclusa' ? _t('app.conclusa') : inCorso(e) ? _t('st.niente-adesso') : _t('st.non-ancora')}</p></div><div><small>${_t('st.prossimo')}</small><p>${pr ? `${esc(pr.title)}<br><small>${esc(quandoZ(pr))} · ${manca(pr)}</small>` : _t('st.nessun-prossimo')}</p></div></div>
      ${scelte('mio', [['', _t('st.tutto-programma')], ['1', _t('st.mio-percorso', { n: z.filter(s => mio(`${e.id}-${s.id}`)).length })]], d.mio || '', _t('app.programma'))}
      ${l.length ? `<ol class="st-linea">${l.map((s, i) => `${!i || l[i - 1].date !== s.date ? `<li class="g">${esc(fmt(s.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</li>` : ''}<li class="${s === ora ? 'ora' : s === pr ? 'pros' : passato(s) ? 'fatto' : ''}"${s === ora ? ' aria-current="step"' : ''}><time>${s.time ? Lingua.ora(s.time) : '–'}</time><div><strong>${esc(s.title)}</strong>${s.place ? `<small><a target="_blank" rel="noopener" href="${esc(mapsLink(`${s.place} ${city(e)}`))}">${esc(s.place)}</a></small>` : ''}</div><button type="button" class="st-tondo" id="st-s-${s.id}" data-st-salva="${e.id}-${s.id}" aria-pressed="${mio(`${e.id}-${s.id}`)}" aria-label="${_t('st.nel-percorso', { a: esc(s.title) })}">${ico(STELLA)}</button></li>`).join('')}</ol>` : nullo(_t('st.percorso-vuoto'))}` : `<p class="st-nota"><strong>${_t('st.programma-assente')}</strong> ${e?.start ? _t('st.programma-assente-data', { a: span(e) }) : _t('st.programma-assente-nd')}</p><div class="st-az">${b('attendi', attese()[c.key] ? _t('st.non-avvisarmi') : _t('st.avvisami'), 'oro', ` aria-pressed="${!!attese()[c.key]}"`)}</div>`}
      ${vive.length ? `<section><h3>${_t('st.altri-programmi')}</h3><ul class="st-lista">${vive.map(y => `<li><button type="button" data-st-festa="${cardOf(y.terr, y.trad)}"><strong>${esc(trad(y).name)}</strong><small>${esc(y.terr.name)} · ${esc(short(y))} · ${_t('st.appuntamenti', { n: y.sessions.length })}</small></button></li>`).join('')}</ul></section>` : ''}
      <p class="st-nota">${_t('st.programma-nota', { a: fmt(e?.checked || c.t.checked, it({ year: 'numeric' })) })}</p>${a('#calendario', _t('belfort.apri-il-calendario'))}`;
  }

  /* ================= 9. AGENDA, Giornata Mammuth ================= */
  const VIAGGI = [['0', _tl('st.v-0')], ['30', _tl('st.v-30')], ['60', _tl('st.v-60')], ['120', _tl('st.v-120')], ['180', _tl('st.v-180')]];
  const viaggio = e => { const v = store.get('viaggi', {})[e.id]; if (v != null) return { m: +v }; const p = Luoghi.posizione(), k = p && lontano(e, p); return k && k.d < 600 ? { m: Math.max(10, Math.round(k.d * 1.3 / 55 * 12) * 5), stima: true } : { m: 0 }; };
  function agenda() {
    const l = savedItems(S.saved).events.filter(e => e.state !== 'conclusa'), con = l.filter(e => e.start), g = {}; con.forEach(e => (g[e.start] ??= []).push(e));
    if (!l.length) return `<div class="st-vuoto"><h3>${_t('st.agenda-vuota')}</h3><p>${_t('belfort.nessuna-festa-salvata-per-ora')}</p></div><section><h3>${_t('st.prossime')}</h3>${lista(once(coming(every()).filter(e => e.start > today() && e.terr.cc === 'it')).slice(0, 5).map(e => riga(e, '', cuore(e.id, trad(e).name))))}</section>`;
    return `<div class="st-az">${con.length ? b('ics', _t('st.aggiungi-calendario', { n: con.length }), 'oro') : ''}${a('#salvate', _t('belfort.vai-alle-salvate'))}</div><p class="st-nota">${_t('st.calendario-nota')}</p>
      ${Object.keys(g).sort().map(k => `<section><h3>${esc(fmt(k, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h3><ul class="st-lista st-giornata">${g[k].sort((x, y) => (x.time || '99').localeCompare(y.time || '99')).map(e => { const v = viaggio(e); return `<li><a href="#${e.pick ? 'e-' + e.id : page(e)}"><strong>${esc(e.pick ? e.title : trad(e).name)}</strong><small>${esc(e.terr.name)} · ${esc(timeText(e))}</small></a><div><label for="st-v-${e.id}">${_t('st.viaggio')}</label><select id="st-v-${e.id}" data-st-viaggio="${e.id}">${options(VIAGGI.some(([x]) => +x === v.m) ? VIAGGI : [[String(v.m), _t('st.v-stima', { a: v.m })], ...VIAGGI], String(v.m))}</select>${b('ics', _t('st.solo-questa'), '', ` data-ed="${e.id}"`)}${cuore(e.id, e.title)}</div></li>`; }).join('')}</ul></section>`).join('')}
      ${l.length > con.length ? `<section><h3>${_t('app.data-da-annunciare-2')}</h3>${lista(l.filter(e => !e.start).map(e => riga(e)))}</section>` : ''}${Luoghi.posizione() ? '' : `<p class="st-nota"><button type="button" class="st-link" data-st="posizione">${_t('st.stima-viaggio')}</button></p>`}`;
  }
  const CUORE = `<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>`, cuore = (id, n) => `<button type="button" class="st-tondo cuore" data-st-salva="${id}" aria-pressed="${S.saved.includes(id)}" aria-label="${_t('app.salva')}: ${esc(n)}">${ico(CUORE)}</button>`;
  // Un appuntamento con l'ora finisce nel calendario all'ora del posto; una festa senza orario occupa la giornata.
  function calendario(l) {
    const p = s => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'), nudo = s => s.replace(/-/g, ''), utc = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), piega = s => { const o = []; let r = ''; for (const c of s) { if (new TextEncoder().encode(r + c).length > 73) { o.push(r); r = ' '; } r += c; } return [...o, r].join('\r\n'); };
    const in_utc = (d, h, z) => { const t = new Date(`${d}T${h}:00Z`), f = new Intl.DateTimeFormat('en-GB', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(t).reduce((o, x) => ({ ...o, [x.type]: x.value }), {}), fu = Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute) - t; return new Date(t - fu); }, st = d => d.toISOString().replace(/[-:]|\.\d+/g, '');
    const ev = l.map(e => { const h = /^\d{1,2}:\d{2}/.exec(e.time || '')?.[0].padStart(5, '0'), z = fuso(e.terr), v = viaggio(e).m, i = h && z && in_utc(e.start, h, z), quando = h ? i ? [`DTSTART:${st(i)}`, `DTEND:${st(new Date(+i + 72e5))}`] : [`DTSTART:${nudo(e.start)}T${h.replace(':', '')}00`, 'DURATION:PT2H'] : [`DTSTART;VALUE=DATE:${nudo(e.start)}`, `DTEND;VALUE=DATE:${nudo(addDays(e.end, 1))}`];
      return ['BEGIN:VEVENT', `UID:${e.id}@mammuth`, `DTSTAMP:${utc}`, ...quando, `SUMMARY:${p(e.pick ? `${e.title}, ${e.whole.title}` : e.title)}`, `LOCATION:${p(`${where(e)}, ${city(e)}`)}`, `DESCRIPTION:${p(`${STATI[e.state][0]}. ${timeText(e)}. ${e.pick ? link(e.whole) : link(e)}`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${p(e.title)}`, h ? `TRIGGER:-PT${v + 30}M` : `TRIGGER:-PT${Math.max(0, 15 * 60)}M`, 'END:VALARM', 'END:VEVENT']; });
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mammuth//Agenda//IT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...ev.flat(), 'END:VCALENDAR'].map(piega).join('\r\n') + '\r\n';
  }
  function scarica(l) { const u = URL.createObjectURL(new Blob([calendario(l)], { type: 'text/calendar;charset=utf-8' })); Object.assign(document.createElement('a'), { href: u, download: 'mammuth.ics' }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); toast(_t('st.calendario-pronto')); }

  /* ================= 10. ORGANIZZATORE, Regia Mammuth ================= */
  const regia = () => store.get('regia', {});
  function organizzatore() {
    const r = regia(), c = qui(), passi = [[_t('st.r-1'), !!r.riv], [_t('st.r-2'), !!(r.ente && r.prova)], [_t('st.r-3'), !!r.social], [_t('st.r-4'), !!r.racconto], [_t('st.r-5'), !!r.zero]], n = passi.filter(x => x[1]).length;
    const campo = (k, label, ph, tipo = 'text', max = 160) => `<label for="st-r-${k}">${label}</label><input id="st-r-${k}" type="${tipo}" data-st-regia="${k}" maxlength="${max}" value="${esc(r[k] || '')}" placeholder="${ph}">`;
    return `<section class="st-carta"><h3>${_t('st.crea-evento')}</h3><p class="st-nota">${_t('belfort.pro-loco-comitati-parrocchie-e')}</p><div class="st-az">${b('crea', _t('st.crea-a-mano'), 'oro')}${b('lens', _t('app.hai-la-locandina-scansionala'))}</div></section>
      <section><h3>${_t('st.rivendica')}</h3>${barra(c)}<p class="st-passi" role="status">${_t('st.pronti', { a: n, b: 5 })}</p><ol class="st-check">${passi.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}"><span>${t}</span><small>${ok ? _t('st.pronto') : _t('st.manca')}</small></li>`).join('')}</ol>
      <div class="st-az">${b('rivendica', r.riv === c.key ? _t('st.rivendicata') : _t('st.e-la-mia-festa'), r.riv === c.key ? '' : 'oro', ` aria-pressed="${r.riv === c.key}"`)}</div>
      <label for="st-r-ruolo">${_t('app.chi-la-propone')}</label><select id="st-r-ruolo" data-st-regia="ruolo">${options(Object.entries(RUOLI).filter(([k]) => k !== 'visitatore'), r.ruolo || 'proloco')}</select>
      ${campo('ente', _t('st.nome-ente'), _t('st.nome-ente-ph'))}${campo('prova', _t('st.prova'), _t('st.prova-ph'))}${campo('social', _t('st.social'), 'https://', 'url')}
      <label for="st-r-racconto">${_t('st.racconta-festa')}</label><textarea id="st-r-racconto" data-st-regia="racconto" maxlength="600">${esc(r.racconto || '')}</textarea>
      ${campo('zero', _t('st.zero-posti'), _t('st.zero-posti-ph'))}
      <div class="st-az">${b('regia', _t('st.manda-redazione'), 'oro')}${b('foto', _t('st.aggiungi-foto'))}</div><p class="st-nota">${_t('st.regia-nota')}</p></section>`;
  }

  /* ================= 11. RACCONTA, Capsula Memoria ================= */
  // Foto, video e voce restano nella memoria del dispositivo finché la persona non li manda.
  const cassa = () => new Promise((ok, ko) => { const r = indexedDB.open('mammuth-capsule', 1); r.onupgradeneeded = () => r.result.createObjectStore('c', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const conCassa = (modo, f) => cassa().then(db => new Promise((ok, ko) => { const t = db.transaction('c', modo), q = f(t.objectStore('c')); t.oncomplete = () => { db.close(); ok(q.result); }; t.onabort = t.onerror = () => { db.close(); ko(t.error); }; }));
  let capsule = null, allegati = [], voce = null; const leggiCapsule = () => conCassa('readonly', s => s.getAll()).then(l => { capsule = l.sort((x, y) => y.at - x.at); }, () => { capsule = []; }).then(() => { if (F?.id === 'racconta') ridisegna(); });
  const PATTI = [['mia', _tl('st.p-mia')], ['volti', _tl('st.p-volti')], ['ok', _tl('st.p-ok')]];
  const peso = n => Lingua.numero(Math.max(.1, Math.round(n / 1e5) / 10)) + ' MB';
  function racconta(d) {
    const c = qui(), anno = c.e?.year || '';
    return `${barra(c)}<section class="st-carta"><h3>${_t('st.nuova-capsula', { a: anno })}</h3><label for="st-rac">${_t('st.il-tuo-ricordo')}</label><textarea id="st-rac" data-st-campo="rac" maxlength="800" placeholder="${_t('st.ricordo-ph')}">${esc(d.rac || '')}</textarea>
      <div class="st-az"><label class="st-b" for="st-file">${_t('st.foto-video')}</label><input id="st-file" class="cb-sr" type="file" accept="image/*,video/*" multiple>${b('voce', voce ? _t('st.ferma-registrazione') : _t('st.registra-voce'), voce ? 'oro' : '', ` aria-pressed="${!!voce}"`)}</div>${voce ? `<p class="st-esito" role="status">${_t('st.registro')}</p>` : ''}
      ${allegati.length ? `<ul class="st-allegati">${allegati.map((f, i) => `<li>${/^image/.test(f.type) ? `<img src="${f.u ??= URL.createObjectURL(f.b)}" alt="">` : /^audio/.test(f.type) ? `<audio controls src="${f.u ??= URL.createObjectURL(f.b)}"></audio>` : `<video src="${f.u ??= URL.createObjectURL(f.b)}" muted playsinline controls></video>`}<small>${esc(f.nome)}, ${peso(f.b.size)}</small><button type="button" class="st-b" data-st-via="${i}">${_t('raccolte.togli')}</button></li>`).join('')}</ul>` : ''}
      <fieldset><legend>${_t('st.consenso')}</legend>${PATTI.map(([k, t]) => `<label class="st-si"><input type="checkbox" id="st-p-${k}" data-st-patto="${k}"${d['p' + k] ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset><div class="st-az">${b('capsula', _t('st.chiudi-capsula'), 'oro')}</div><p class="st-nota">${_t('st.capsula-nota')}</p></section>
      <section><h3>${_t('st.le-tue-capsule')}</h3>${!capsule ? nullo(_t('st.carico')) : capsule.length ? `<ul class="st-lista">${capsule.map(x => `<li><p><strong>${esc(x.festa)}</strong><small>${stamp(x.at)} · ${_t('st.allegati', { n: x.file.length })} · ${x.inviata ? _t('st.in-moderazione') : _t('st.solo-qui')}</small><span>${esc(x.testo)}</span></p><div>${b('manda-capsula', _t('st.manda'), x.inviata ? '' : 'oro', ` data-c="${x.id}"`)}${b('butta-capsula', _t('raccolte.elimina'), '', ` data-c="${x.id}"`)}</div></li>`).join('')}</ul>` : nullo(_t('st.nessuna-capsula'))}</section>`;
  }
  // La copia ridisegnata perde posizione e altri dati nascosti nella foto.
  const pulita = f => new Promise(ok => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, 2000 / Math.max(i.naturalWidth, i.naturalHeight)), c = Object.assign(document.createElement('canvas'), { width: Math.round(i.naturalWidth * k), height: Math.round(i.naturalHeight * k) }); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(x => ok(x), 'image/jpeg', .86); }; i.onerror = () => { URL.revokeObjectURL(u); ok(null); }; i.src = u; });
  async function allega(l) {
    for (const f of l) { if (allegati.length >= 4) { toast(_t('st.quattro-file')); break; } if (/^video/.test(f.type)) { if (f.size > 4e7) { toast(_t('st.video-grande')); continue; } allegati.push({ b: f, type: f.type, nome: _t('st.video') }); } else { const x = await pulita(f); if (!x) { toast(_t('st.foto-illeggibile')); continue; } allegati.push({ b: x, type: 'image/jpeg', nome: _t('st.foto') }); } } if (F?.id === 'racconta') ridisegna();
  }
  async function registra() {
    if (voce) return voce.stop(); if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast(_t('st.mic-assente'));
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(s), p = []; r.ondataavailable = e => p.push(e.data); r.onstop = () => { clearTimeout(r.t); s.getTracks().forEach(t => t.stop()); voce = null; const x = new Blob(p, { type: r.mimeType || 'audio/mp4' }); if (x.size && allegati.length < 4) allegati.push({ b: x, type: x.type, nome: _t('st.voce') }); if (F?.id === 'racconta') ridisegna(); }; r.start(); r.t = setTimeout(() => voce?.stop(), 120000); voce = r; ridisegna(); } catch (e) { toast(e?.name === 'NotAllowedError' ? _t('st.mic-negato') : _t('st.mic-assente')); }
  }
  async function chiudiCapsula(btn) {
    const d = F.d, c = qui(), testo = (d.rac || '').trim(); if (!testo && !allegati.length) return toast(_t('st.capsula-vuota')); if (testo) { const m = Motore.moderate(testo); if (m.outcome !== 'passa') return toast(m.outcome === 'da correggere' ? m.message : _t('sito.il-testo-contiene-parole-che')); }
    if (!PATTI.every(([k]) => d['p' + k])) { toast(_t('st.serve-consenso')); return $('st-p-' + PATTI.find(([k]) => !d['p' + k])[0]).focus(); }
    const x = { id: 'c' + Date.now().toString(36), k: c.key, ed: c.e?.id || '', festa: `${c.x.name} ${c.e?.year || ''}`.trim(), testo, at: Date.now(), consenso: Date.now(), file: allegati.map(f => ({ b: f.b, type: f.type, nome: f.nome })), inviata: 0 }; btn.disabled = true;
    try { await conCassa('readwrite', s => s.put(x)); } catch { btn.disabled = false; return toast(_t('st.memoria-piena')); } allegati = []; metti({ rac: '', pmia: 0, pvolti: 0, pok: 0 }); toast(_t('st.capsula-salvata')); leggiCapsule();
  }
  async function mandaCapsula(id) {
    const x = capsule.find(y => y.id === id), e = x.ed && findEd(x.ed), testo = _t('st.testo-capsula', { a: x.festa, b: x.testo || '–', c: e ? link(e) : '' }), est = t => ({ 'image/jpeg': 'jpg', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'audio/mp4': 'm4a', 'audio/webm': 'webm', 'video/webm': 'webm' })[t.split(';')[0]] || 'bin', file = x.file.map((f, i) => new File([f.b], `mammuth-${i + 1}.${est(f.type)}`, { type: f.type.split(';')[0] }));
    if (file.length && navigator.canShare?.({ files: file })) { try { await navigator.share({ files: file, text: testo }); } catch { return; } } else { manda(testo + (file.length ? '\n\n' + _t('st.allego-a-mano') : ''), x.festa); if (!navigator.onLine) return; }
    x.inviata = Date.now(); await conCassa('readwrite', s => s.put(x)).catch(() => {}); leggiCapsule();
  }

  /* ================= 12. ASCOLTA, Suono del Luogo ================= */
  let guida = { on: false, i: 0 }, fondo = null, sotto1 = null;
  const testiGuida = c => [c.x.name + '. ' + c.t.name + '.', c.x.why, c.x.belongs, ...(c.x.do || []), c.x.usual, ...(c.x.story || []).map(p => p.text)].flatMap(s => String(s || '').match(/[^.!?。]+[.!?。]*\s*/g) || []).map(s => s.trim()).filter(s => s.length > 1);
  function leggi() {
    const c = qui(), l = testiGuida(c); if (!('speechSynthesis' in window)) return toast(_t('belfort.su-questo-dispositivo-la-lettura')); speechSynthesis.cancel(); if (guida.i >= l.length) guida.i = 0;
    const g = guida = { ...guida, on: true, k: c.key }, u = new SpeechSynthesisUtterance(l[g.i]); u.lang = Lingua.tag; u.rate = +F?.d.vel || 1; u.onend = () => { if (guida !== g || !g.on) return; guida = { ...g, i: g.i + 1 }; if (guida.i < l.length) leggi(); else { guida = { on: false, i: 0, k: g.k }; segnaFrase(); } }; u.onerror = ev => { if (guida === g && !['canceled', 'interrupted'].includes(ev.error)) { guida = { ...g, on: false }; segnaFrase(); } }; speechSynthesis.speak(u); segnaFrase();
  }
  const zitta = () => { guida = { ...guida, on: false }; try { speechSynthesis.cancel(); } catch { /* voce non disponibile */ } };
  const segnaFrase = () => { if (F?.id !== 'ascolta') return; const t = $('st-suona'); if (t) { t.textContent = guida.on ? _t('st.pausa') : _t('st.ascolta-guida'); t.setAttribute('aria-pressed', guida.on); } box.querySelectorAll('.st-testo span').forEach((e, i) => { const q = i === guida.i; e.classList.toggle('on', q); if (q && guida.on) e.scrollIntoView({ block: 'nearest', behavior: fermo.matches ? 'auto' : 'smooth' }); }); };
  // Sottofondo generato: vento e rintocchi. Si dichiara, perché non è una registrazione del luogo.
  function sottofondo() {
    if (fondo) { fondo.close(); fondo = null; return ridisegna(); } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return toast(_t('st.audio-assente'));
    const c = fondo = new AC(), g = c.createGain(); g.gain.value = .16; g.connect(c.destination); const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), x = n.getChannelData(0); let v = 0; for (let i = 0; i < x.length; i++) { v = v * .985 + (Math.random() * 2 - 1) * .06; x[i] = v; } const s = c.createBufferSource(); s.buffer = n; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .07; lg.gain.value = 260; l.connect(lg).connect(f.frequency); l.start(); s.connect(f).connect(g); s.start();
    const suona = () => { if (fondo !== c) return; const t = c.currentTime; [1, 2, 2.4, 3, 4.2].forEach((k, i) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = 262 * k; e.gain.setValueAtTime(.22 / (i + 1), t); e.gain.exponentialRampToValueAtTime(.0001, t + 5 / (i * .5 + 1)); o.connect(e).connect(g); o.start(t); o.stop(t + 5); }); setTimeout(suona, 9000 + Math.random() * 9000); }; suona(); c.resume?.(); ridisegna();
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function sottotitoli() {
    if (sotto1) { const r = sotto1; sotto1 = null; r.stop(); return ridisegna(); } if (!SR) return toast(_t('st.sottotitoli-assenti')); zitta(); const r = sotto1 = new SR(), LL = { it: 'it-IT', en: 'en-GB', ro: 'ro-RO', ja: 'ja-JP', fr: 'fr-FR', de: 'de-DE', es: 'es-ES', pt: 'pt-PT', zh: 'zh-TW' }, l = idioma(qui().t); r.lang = LL[l] || l; r.continuous = true; r.interimResults = true; let fin = '';
    r.onresult = e => { let b = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t + ' '; else b += t; } fin = fin.slice(-600); const o = $('st-sub'); if (o) o.textContent = fin + b; if (fin && 'Translator' in self && l !== Lingua.codice.slice(0, 2)) (trad1['s' + l] ??= Translator.create({ sourceLanguage: l, targetLanguage: Lingua.codice.slice(0, 2) })).then(t => t.translate(fin)).then(s => { if ($('st-sub-tr')) $('st-sub-tr').textContent = s; }, () => {}); };
    r.onerror = e => { if (['not-allowed', 'service-not-allowed'].includes(e.error)) toast(_t('st.mic-negato')); else if (e.error === 'network') toast(_t('st.ancora-senza-rete')); }; r.onend = () => { if (sotto1 === r) { sotto1 = null; ridisegna(); } }; try { r.start(); } catch { sotto1 = null; } ridisegna();
  }
  function ascolta(d) {
    const c = qui(), l = testiGuida(c); if (guida.k && guida.k !== c.key) { zitta(); guida = { on: false, i: 0 }; }
    return `${barra(c)}<section class="st-carta"><h3>${_t('st.audioguida')}</h3><div class="st-az">${b('guida', guida.on ? _t('st.pausa') : _t('st.ascolta-guida'), 'oro', ` id="st-suona" aria-pressed="${guida.on}"`)}${b('frase-', '‹', 'q', ` aria-label="${_t('st.frase-prima')}"`)}${b('frase+', '›', 'q', ` aria-label="${_t('st.frase-dopo')}"`)}</div>${scelte('vel', [['0.8', _t('st.lenta')], ['1', _t('st.normale')], ['1.25', _t('st.svelta')]], d.vel || '1', _t('st.velocita'))}
      <p class="st-testo">${l.map((s, i) => `<span class="${i === guida.i ? 'on' : ''}">${esc(s)}</span>`).join(' ')}</p><p class="st-nota">${_t('st.guida-nota')}</p></section>
      <section class="st-carta"><h3>${_t('st.paesaggio')}</h3><p class="st-nota">${_t('st.paesaggio-nota')}</p><div class="st-az">${b('fondo', fondo ? _t('st.spegni') : _t('st.accendi'), '', ` aria-pressed="${!!fondo}"`)}</div></section>
      <section class="st-carta"><h3>${_t('st.sottotitoli')}</h3><p class="st-nota">${SR ? _t('st.sottotitoli-nota', { a: nomeLingua(idioma(c.t)) }) : _t('st.sottotitoli-assenti')}</p>${SR ? `<div class="st-az">${b('sub', sotto1 ? _t('st.ferma') : _t('st.avvia-sottotitoli'), sotto1 ? 'oro' : '', ` aria-pressed="${!!sotto1}"`)}</div>` : ''}${sotto1 ? `<p id="st-sub" class="st-sub" aria-live="polite"></p><p id="st-sub-tr" class="st-sub tr" lang="${Lingua.tag}"></p>` : ''}</section>`;
  }

  /* ================= ALTRO, Zanna Personale ================= */
  function altro(d) {
    const l = dock(); return `<div class="cb-griglia${d.scegli ? ' scegli' : ''}">${ORDINE.map(id => d.scegli ? `<button type="button" class="cb-t" data-st-fissa="${id}" aria-pressed="${l.includes(id)}" aria-label="${_t('st.fissa', { a: String(NOMI[id]) })}">${Belfort.zanna(id, l.includes(id))}<span class="cb-nome">${NOMI[id]}</span></button>` : Belfort.tasto(id)).join('')}</div>
      <div class="st-az">${b('scegli', d.scegli ? _t('st.fatto') : _t('st.personalizza'), d.scegli ? 'oro' : '', ' id="st-scegli"')}${d.scegli ? b('dock-base', _t('st.dock-base')) : ''}</div><p class="st-nota" role="status">${d.scegli ? _t('st.scegli-cinque', { a: l.length, b: MAX }) : _t('st.nel-dock', { a: Lingua.lista(l.map(x => NOMI[x])) })}</p>${codaBox()}
      <p class="st-nota">${pronta ? _t('st.pronta-offline') : _t('st.offline-dopo')}</p>`;
  }
  const lens = () => ''; // Mammuth Lens ha la sua pagina
  const CORPI = { chiama, messaggi, lens, esplora, musica, waitlist, intorno, programma, agenda, organizzatore, racconta, ascolta, altro };
  const DOPO = {
    messaggi: () => { if (!FRASI) load('/mammuth/data/frasi-piazza.json').then(x => { FRASI = x; ridisegna(); }, () => {}); },
    intorno: n => { if (n) Luoghi.coordinate().then(() => { if (F?.id === 'intorno' && !box.querySelector('.st-radar')) ridisegna(); }); }, esplora: n => { if (n) Luoghi.coordinate().then(() => { if (F?.id === 'esplora' && +F.d.km) ridisegna(); }); },
    racconta: n => { if (n) leggiCapsule(); }, waitlist: () => {}, ascolta: () => segnaFrase()
  };
  // Lasciando uno strumento si spengono microfono, voce e registrazione.
  const ferma = () => { chiudiMic?.(); if (voce) voce.stop(); if (guida.on) zitta(); if (fondo) { fondo.close(); fondo = null; } if (sotto1) { const r = sotto1; sotto1 = null; r.stop(); } };
  addEventListener('pagehide', ferma);

  /* ---- azioni ---- */
  const copia = t => navigator.clipboard?.writeText(t).then(() => toast(_t('app.copiato')), () => toast(_t('st.copia-non-riuscita')));
  function posizione(x) {
    x.setAttribute('aria-busy', 'true'); x.textContent = _t('luoghi.cerco-la-posizione');
    Luoghi.chiedi().then(() => { memo.t = 0; if (F) { metti({ neg: 0 }); ridisegna(); } }, () => { if (!F) return; metti({ neg: 1 }); ridisegna(); if (F.id !== 'intorno') toast(_t('luoghi.posizione-non-disponibile')); });
  }
  const FAI = {
    chiudi, indietro, casa: () => { F.via = true; if (location.hash === '#scopri' || !location.hash) { chiudi(); setTimeout(() => scrollTo({ top: 0, behavior: fermo.matches ? 'auto' : 'smooth' }), 60); } else location.hash = 'scopri'; },
    cambia: () => { metti({ cambia: !F.d.cambia, q: '' }); ridisegna(); if (F.d.cambia) $('st-q').focus({ preventScroll: true }); }, posizione, lens: () => apri('lens'),
    copia: x => copia(x.dataset.t), 'copia-msg': () => { const m = testoMsg(); m.t ? copia(m.tutto) : vuoto(); },
    richiama: () => { const c = qui(), f = FASCE.find(([k]) => k === (F.d.fascia || 'mattina'))[1]; manda(_t('st.testo-richiamata', { a: c.x.name, b: c.t.name, c: String(f), d: (F.d.dom || '').trim() || '–', e: c.e ? link(c.e) : '' }), _t('st.richiamata'), c.key); },
    scrivi: () => { const m = testoMsg(); if (!m.t) return vuoto(); const r = Motore.moderate(m.t); if (r.outcome !== 'passa') return toast(r.outcome === 'da correggere' ? r.message : _t('sito.il-testo-contiene-parole-che')); metti({ msg: '', tr: '', frase: null }); manda(m.tutto, m.t, m.c.key); }, inoltra: () => { const m = testoMsg(); if (!m.t) return vuoto(); annota(m.c.key, { at: Date.now(), testo: m.t, s: 'aperto' }); fuori(waLink(m.tutto)); ridisegna(); },
    gira: () => { metti({ giro: (F.d.giro || 0) + 6 }); ridisegna(); }, orecchio: ascoltaMusica,
    attendi: () => { const c = qui(), w = attese(); vibra(10); if (w[c.key]) delete w[c.key]; else w[c.key] = { v: foto(c.e), at: Date.now() }; store.set('attese', w); toast(w[c.key] ? _t('st.ti-avviso') : _t('st.tolta-attesa')); ridisegna(); }, zero: () => { const c = qui(); manda(_t('st.testo-zero', { a: c.x.name, b: c.t.name }), _t('st.zanna-zero'), c.key); },
    ics: x => { const l = savedItems(S.saved).events.filter(e => e.start && e.state !== 'conclusa' && (!x.dataset.ed || e.id === x.dataset.ed)); if (l.length) scarica(l); },
    crea: () => { S.proposeRole = regia().ruolo || 'proloco'; S.proposeCc = 'it'; S.draft = null; F.via = true; location.hash = 'proponi'; }, rivendica: () => { const r = regia(), k = qui().key; store.set('regia', { ...r, riv: r.riv === k ? '' : k }); vibra(10); ridisegna(); }, foto: () => apri('racconta'),
    regia: () => { const r = regia(), c = r.riv && findCard(r.riv); if (!c) return toast(_t('st.prima-rivendica')); if (!r.ente || !r.prova) { toast(_t('st.servono-ente')); return $(r.ente ? 'st-r-prova' : 'st-r-ente').focus(); } const m = Motore.moderate([r.ente, r.racconto].filter(Boolean).join('\n')); if (m.outcome !== 'passa') return toast(m.outcome === 'da correggere' ? m.message : _t('sito.il-testo-contiene-parole-che')); manda(_t('st.testo-regia', { a: c.x.name, b: c.t.name, c: `${RUOLI[r.ruolo || 'proloco']}, ${r.ente}`, d: r.prova, e: r.social || '–', f: r.racconto || '–', g: r.zero || '–' }), _t('st.rivendica'), c.key); },
    voce: registra, capsula: chiudiCapsula, 'manda-capsula': x => mandaCapsula(x.dataset.c), 'butta-capsula': x => { if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = _t('raccolte.tocca-ancora-per-eliminare'); return; } conCassa('readwrite', s => s.delete(x.dataset.c)).then(leggiCapsule, leggiCapsule); },
    guida: () => { if (guida.on) { zitta(); segnaFrase(); } else leggi(); }, 'frase-': () => muovi(-1), 'frase+': () => muovi(1), fondo: sottofondo, sub: sottotitoli,
    scegli: () => { metti({ scegli: !F.d.scegli }); ridisegna(); $('st-scegli').focus({ preventScroll: true }); }, 'dock-base': () => { store.set('dock', BASE); Belfort.dock(); ridisegna(); }
  };
  const vuoto = () => { toast(_t('st.scrivi-prima')); $('st-msg')?.focus(); }, muovi = n => { const l = testiGuida(qui()).length, on = guida.on; zitta(); guida.i = Math.max(0, Math.min(l - 1, guida.i + n)); if (on) leggi(); else segnaFrase(); };
  document.addEventListener('click', ev => {
    const x = ev.target.closest?.('#strumento button,#strumento a,#strumento .st-velo'); if (!x || !F) return; const d = x.dataset;
    if (x.matches('a')) { nota(); if (x.getAttribute('href')[0] === '#') F.via = true; return; }
    ev.stopImmediatePropagation(); // il foglio risponde da solo: la pagina sotto non si ridisegna
    if (d.cbTool) return apri(d.cbTool, {}, x);
    if (d.stFissa) return fissa(d.stFissa), box.querySelector(`[data-st-fissa=${d.stFissa}]`)?.focus({ preventScroll: true });
    if (d.stScelta) { vibra(6); metti({ [d.stScelta]: d.v, giro: 0 }); ridisegna(); if (d.stScelta === 'vel' && guida.on) leggi(); return $(`st-${d.stScelta}-${d.v}`)?.focus({ preventScroll: true }); }
    if (d.stFesta) { segui(d.stFesta); metti({ cambia: false, q: '' }); box.querySelector('.st-corpo').scrollTop = 0; ridisegna(); return ($('st-cambia') || $('st-t')).focus({ preventScroll: true }); }
    if (d.stFrase) { metti({ msg: String(DOMANDE[d.stFrase]), frase: +d.stFrase, tr: '' }); ridisegna(); return $('st-msg').focus({ preventScroll: true }); }
    if (d.stSalva) { const on = !S.saved.includes(d.stSalva); vibra(10); S.saved = on ? [...S.saved, d.stSalva] : S.saved.filter(i => i !== d.stSalva); store.set('saved', S.saved); toast(on ? _t('app.salvata-su-questo-dispositivo') : _t('app.tolta-dalle-salvate')); ridisegna(); return box.querySelector(`[data-st-salva="${d.stSalva}"]`)?.focus({ preventScroll: true }); }
    if (d.stVisto) { const w = attese(), c = findCard(d.stVisto); if (novita(d.stVisto).length) w[d.stVisto] = { v: foto(migliore(c)), at: Date.now() }; else delete w[d.stVisto]; store.set('attese', w); return ridisegna(); }
    if (d.stVia) { const [f] = allegati.splice(+d.stVia, 1); if (f?.u) URL.revokeObjectURL(f.u); return ridisegna(); } if (d.stSpedisci) return spedisci(d.stSpedisci);
    if (x.getAttribute('aria-busy') !== 'true') FAI[d.st]?.(x);
  }, true);
  let attesaTr; document.addEventListener('input', ev => { const e = ev.target, d = e.dataset; if (!F || !box?.contains(e)) return; ev.stopImmediatePropagation();
    if (e.id === 'st-q') { metti({ q: e.value }); $('st-trovate').innerHTML = trovate(e.value); } else if (d.stCampo) { metti({ [d.stCampo]: e.value, ...(d.stCampo === 'msg' && { tr: '' }) }); if (d.stCampo === 'msg' && $('st-tradotto')) { const i = DOMANDE.findIndex(q => String(q) === e.value); if (i < 0) $('st-tradotto').textContent = ''; clearTimeout(attesaTr); attesaTr = setTimeout(traduci, 500); } } else if (d.stRegia) store.set('regia', { ...regia(), [d.stRegia]: e.value.trim() }); }, true);
  document.addEventListener('change', ev => { const e = ev.target, d = e.dataset; if (!F || !box?.contains(e)) return; ev.stopImmediatePropagation(); if (d.stPatto) metti({ ['p' + d.stPatto]: e.checked ? 1 : 0 }); else if (d.stViaggio) { store.set('viaggi', { ...store.get('viaggi', {}), [d.stViaggio]: +e.value }); ridisegna(); } else if (e.id === 'st-file') { const l = [...e.files]; allega(l); } else if (d.stRegia) { const t = document.createElement('template'); t.innerHTML = organizzatore(); ['.st-passi', '.st-check'].forEach(q => box.querySelector(q).replaceWith(t.content.querySelector(q))); } }, true); // solo i passi: ridisegnare tutto mangerebbe il tocco che ha chiuso il campo
  document.addEventListener('submit', ev => { if (box?.contains(ev.target)) ev.preventDefault(); }, true);
  addEventListener('keydown', ev => { if (F && ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); F.d.cambia ? FAI.cambia() : indietro(); } }, true);
  addEventListener('online', () => { if (coda().length) toast(_t('st.rete-tornata')); ridisegna(); }); addEventListener('offline', () => ridisegna());
  Lingua.cambia(() => { memo.t = 0; if (F) disegna(); });

  /* ---- la pagina sotto: contesto, ripresa dopo un ricaricamento ---- */
  let ripreso = false; const pagina = draw;
  draw = top => { pagina(top); const r = route(); if (r.v === 'festa') segui(r.arg.key, r.arg.e?.id); else if (r.v === 'meta') { const e = coming(all(r.arg))[0]; if (e) segui(cardOf(e.terr, e.trad)); } if (F && !box) disegna(true); };
  function riprendi() { if (ripreso) return; ripreso = true; if (history.state?.st) daCronologia(); if (conNovita().length) toast(_t('st.b-novita', { n: conNovita().length })); }
  const attendi = setInterval(() => { if (GREZZI && qui()) { clearInterval(attendi); riprendi(); Belfort.dock(); } }, 50);

  /* ---- uso senza rete: la copia dell'app resta sul dispositivo ---- */
  let pronta = false;
  // Si aspetta che i dati siano arrivati: la copia deve contenere anche il catalogo, che è l'ultimo file a finire.
  if ('serviceWorker' in navigator && URL_APP === location.origin) {
    navigator.serviceWorker.addEventListener('message', e => { if (e.data?.pronta) { pronta = true; if (F?.id === 'altro') ridisegna(); } });
    navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(function tieni(r) { if (!GREZZI) return setTimeout(tieni, 300, r); r.active?.postMessage({ tieni: [location.pathname, '/lens', ...performance.getEntriesByType('resource').map(x => x.name).filter(u => u.startsWith(location.origin)), ...['data/indice', 'data/mondo', 'data/foto', 'data/civili', 'data/territori', 'data/tutte', 'geo/coordinate', 'data/meteo', 'data/frasi-piazza'].map(f => `/mammuth/${f}.json`)] }); }, () => {});
  }

  return { apri, segno, detto, dock, ORDINE, NOMI, COSA, get aperto() { return F?.id || ''; }, prova: { esito, calendario, novita, adesso } };
})();
