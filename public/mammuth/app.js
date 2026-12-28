const URL_APP = location.origin;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('mammuth-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mammuth-' + k, JSON.stringify(v)); } catch { /* memoria non disponibile */ } } };

const S = { more: {},
  countries: [], themes: [], rinvii: {}, world: null, photos: {}, terre: {}, terr: {}, scope: 'mondo',
  q: '', when: 'sempre', date: '', kind: 'tutte', free: false, sure: false, order: 'data',
  place: null, month: null, day: null, box: null, dim: null,
  civil: [], civilAreas: 250, civili: {}, tipo: 'tutto', changes: {}, eds: {}, inbox: {}, reports: [], faith: '', cal: '', em: null, ed: null, uid: null, saved: store.get('saved', []), draft: null, busy: false,
  sync: 'attesa', curator: false, canUpload: false, db: null, assets: null
};

/* ---- date e stati ---- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = s => new Date(s + 'T12:00');
const today = () => iso(new Date());
const nowTime = () => new Date().toTimeString().slice(0, 5);
const fmt = (s, o) => day(s).toLocaleDateString('it-IT', o);
const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const senzaData = e => `Programma ${e.year} non ancora uscito`;
const span = e => !e.start ? senzaData(e) : e.start === e.end ? fmt(e.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  : `${fmt(e.start, { day: 'numeric', month: 'long', ...(e.start.slice(0, 4) !== e.end.slice(0, 4) && { year: 'numeric' }) })} – ${fmt(e.end, { day: 'numeric', month: 'long', year: 'numeric' })}`;
const short = e => !e.start ? `${e.year}, data da annunciare` : e.start === e.end ? fmt(e.start, { weekday: 'short', day: 'numeric', month: 'short' }) : e.start < today() && e.end >= today() ? `fino al ${fmt(e.end, { day: 'numeric', month: 'long' })}` : `${fmt(e.start, { day: 'numeric', month: 'short' })} – ${fmt(e.end, { day: 'numeric', month: 'short' })}`;
const stamp = t => new Date(t).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

const STATI = {
  confermata: ['Data confermata', 'Pubblicata da chi organizza o da un ente', '<circle cx="8" cy="8" r="7" fill="currentColor"/><path d="m4.5 8 2.5 2.6L11.6 6" stroke="var(--bg)" stroke-width="2" fill="none"/>'],
  annunciata: ['Data annunciata', 'Riportata da stampa o portali, non ancora vista alla fonte', '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor"/>'],
  attesa: ['In attesa del programma', 'Nessuna fonte locale ha ancora pubblicato il programma di questa edizione', '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.6"/>'],
  spostata: ['Spostata', 'Modifica verificata dalla redazione', '<path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" stroke-width="2.4" fill="none"/>'],
  annullata: ['Annullata', 'Annullamento verificato dalla redazione', '<path d="m3 3 10 10M13 3 3 13" stroke="currentColor" stroke-width="2.8"/>'],
  conclusa: ['Conclusa', 'Edizione passata', '<rect x="2.5" y="2.5" width="11" height="11" fill="currentColor"/>']
};
const badge = s => `<span class="st"><svg viewBox="0 0 16 16" aria-hidden="true">${STATI[s][2]}</svg>${STATI[s][0]}</span>`;

/* ---- dati: base della destinazione + modifica confermata ---- */
const KIND = { sagra: 'Sagra', religiosa: 'Festa religiosa', tradizione: 'Tradizione', mercatino: 'Mercatino di tradizione' };
const FEDI = { cattolico: 'Cattolica', ortodosso: 'Ortodossa', cristiano: 'Altre tradizioni cristiane', induista: 'Induista', islamico: 'Islamica', ebraico: 'Ebraica', bahai: 'Bahá’í', buddhista: 'Buddhista', sikh: 'Sikh', giainista: 'Giainista', shinto: 'Shintoista', indigene: 'Popoli indigeni', afro: 'Matrice africana', folklore: 'Civile e folklore' };
const CALENDARI = { fisso: 'Giorno o stagione fissi', mobile: 'Regola locale mobile', pasqua: 'Legato alla Pasqua', tempio: 'Calendario hindu del tempio', lunare: 'Luna osservata localmente', tramonto: 'Dal tramonto al tramonto' };
/* ---- territori: regione, provincia, arcipelago, isola, comune, frazione ---- */
const TERRA = { regione: 'Regione', provincia: 'Provincia', arcipelago: 'Arcipelago', isola: 'Isola', comune: 'Comune', frazione: 'Frazione', territorio: 'Territorio' };
const nodeOf = t => t.node ??= Object.keys(S.terre).find(k => S.terre[k].dest === t.id) || '';
const upOf = k => { const l = []; for (let n = S.terre[k]; n && l.length < 9; n = S.terre[n.padre]) l.push(n); return l; };
const kidsOf = k => Object.values(S.terre).filter(n => n.padre === k).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
const underOf = k => { const l = [], go = i => { const n = S.terre[i]; if (n?.dest && S.terr[n.dest]) l.push(S.terr[n.dest]); kidsOf(i).forEach(c => go(c.id)); }; go(k); return l; };
const isle = n => n.isola || n.tipo === 'isola';
const kindOf = n => isle(n) ? 'Isola' : TERRA[n.tipo];
const placeUp = t => upOf(nodeOf(t)).slice(1).filter(n => n.tipo === 'arcipelago' || n.tipo === 'provincia');
const nodeHref = n => n.dest && !kidsOf(n.id).length ? `#meta-${n.dest}` : `#terra-${n.id}`;
const nodeTile = n => { const u = underOf(n.id), k = u.flatMap(t => t.traditions).length; return `<a href="${nodeHref(n)}"><strong>${esc(n.nome)}</strong><span>${esc(kindOf(n))}, ${k ? count(k, 'festa', 'feste') : 'da censire'}</span></a>`; };
const upCrumbs = t => placeUp(t).reverse().map(n => [`#terra-${n.id}`, n.nome]);
const dipOf = cc => S.countries.filter(c => c.dip === cc);
const states = l => l.filter(c => !c.dip);
const dests = () => Object.values(S.terr);
const country = cc => S.countries.find(c => c.cc === cc);
const destsOf = cc => dests().filter(t => t.cc === cc);
const trad = e => e.terr.traditions.find(x => x.id === e.trad);
const live = e => {
  const c = S.changes[e.id], x = { ...e, ...(c?.set || {}), base: e, change: c };
  x.state = c?.state === 'annullata' ? 'annullata' : x.end && x.end < today() && !Motore.overnight(x, today(), nowTime()) ? 'conclusa' : c?.state || e.status;
  return x;
};
const guard = e => e.status === 'annunciata' && e.end >= today() ? { ...e, start: '', end: '', time: '', hours: null, sessions: null, status: 'attesa' } : e;
const withIds = e => e.sessions?.some(z => !z.id) ? { ...e, sessions: e.sessions.map((z, i) => z.id ? z : { ...z, id: 'a' + (i + 1) }) } : e;
const base = t => [...t.editions.map(e => S.eds[e.id] || e), ...Object.values(S.eds).filter(e => e.terr === t.id && !t.editions.some(x => x.id === e.id) && t.traditions.some(x => x.id === e.trad))].filter(e => !e.withdrawn).map(guard).map(withIds);
const all = t => base(t).map(e => ({ ...live(e), terr: t }));
const every = () => dests().flatMap(all);
const findEd = id => { for (const t of dests()) { const e = base(t).find(x => x.id === id); if (e) return { ...live(e), terr: t }; } };
// Un appuntamento del programma ha un codice stabile (a1, a2…) e si salva come «edizione-a1»: eredita stato e fonti dell'edizione.
const splitRef = ref => { const m = String(ref).match(/^(.+)-(a\d+)$/), e = m && !findEd(ref) && findEd(m[1]), z = e && e.sessions?.find(x => x.id === m[2]); return z ? { e, z } : null; };
const asPick = (e, z) => ({ ...e, id: `${e.id}-${z.id}`, pick: z, whole: e, title: z.title, start: z.date, end: z.endDate || z.date, time: z.time || '', timeNote: z.time ? '' : 'Orario non indicato nel programma', spot: z.place || e.spot, hours: null, sessions: null });
const findItem = ref => { const x = splitRef(ref); return x ? asPick(x.e, x.z) : findEd(ref); };
const sortKey = e => !e.start ? '9' + e.year + String((trad(e).months[0] + 12 - new Date().getMonth() - 1) % 12).padStart(2, '0') : e.start < today() ? today() + e.end : e.start;
const byDate = (a, b) => sortKey(a).localeCompare(sortKey(b));
// Le tappe senza data non affollano gli elenchi: si leggono nella scheda della tradizione.
const listed = e => e.start || !e.sub;
// Per ogni evento la data che serve: la prossima, poi quella in attesa, altrimenti l'ultima passata.
const eventsOf = l => once([...coming(l), ...l.filter(e => e.state === 'conclusa').sort((a, b) => b.start.localeCompare(a.start)), ...l]);
const coming = l => l.filter(e => e.state !== 'conclusa' && listed(e)).sort(byDate);
const dated = l => l.filter(e => e.start), waiting = l => l.filter(e => !e.start);
const cardOf = (t, id) => `festa-${t.id}-${id}`, page = e => e.start ? `e-${e.id}` : cardOf(e.terr, e.trad);
const findCard = k => { const [, tid, id] = k.match(/^festa-([a-z0-9]+)-([a-z0-9]+)$/) || [], t = S.terr[tid], x = t?.traditions.find(y => y.id === id); return x && { t, x, key: k }; };
const where = e => { const p = e.terr.places[e.place].name.split(',')[0]; return e.terr.cc !== 'it' || p === 'Centro' || p.startsWith(e.spot) ? e.spot : `${e.spot}, ${p}`; };
const city = e => [e.terr.name, ...upOf(nodeOf(e.terr)).slice(1).filter(n => n.tipo === 'arcipelago').map(n => n.nome), country(e.terr.cc).name].join(', ');
const timeText = e => e.pick && !e.time ? 'Orario non indicato' : e.time ? Motore.clock(e.time) + (e.terr.cc !== 'it' && /\d/.test(e.time) ? ' (ora locale)' : '') : e.hours ? rulesText(e) : 'Orari in aggiornamento';
const GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
// Giorni di fila si leggono «da lunedì a giovedì»; gli altri restano nominati.
const giorni = l => { const o = l.map(d => (d + 6) % 7).sort((a, b) => a - b), g = []; o.forEach(d => { const u = g.at(-1); if (u && u.at(-1) === d - 1) u.push(d); else g.push([d]); }); return g.map(u => u.length > 2 ? `da ${GG[(u[0] + 1) % 7]} a ${GG[(u.at(-1) + 1) % 7]}` : u.map(d => GG[(d + 1) % 7]).join(' e ')).join(' e '); };
const rulesText = e => e.hours.rules.map(r => (r.d ? giorni(r.d) + ' ' : 'tutti i giorni ') + r.h).join(', ');
// «Aperto oggi» solo con orario di quel giorno verificato e senza divergenze.
const dayText = (e, d) => { const h = Motore.hoursOn(e, d); return { aperto: `Aperto, ${Motore.clock(h.text)}`, chiuso: 'Chiuso', dubbio: 'Orario da confermare: le fonti divergono', ignoto: 'Orario non ancora pubblicato', fuori: 'Fuori dal periodo', annullata: 'Annullata' }[h.state]; };
const nowLine = e => { const til = Motore.overnight(e, today(), nowTime()); if (til) return `<p class="open">In corso fino alle ${til}</p>`; const h = Motore.hoursOn(e, today()); return h.state === 'aperto' ? `<p class="open">Aperto oggi, ${esc(Motore.clock(h.text))}</p>` : h.state === 'chiuso' ? '<p class="shut">Chiuso oggi</p>' : ''; };
const link = e => `${URL_APP}/scheda/${cardOf(e.terr, e.trad)}${e.start ? `#${page(e)}` : ''}`;
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ---- fotografie: una per tradizione, con autore e licenza. Senza foto resta un riquadro neutro. ---- */
const photoOf = (t, id, e) => { const all = { ...S.photos, ...t.photos }; return all[`${t.id}/${id}`] || all[`${t.id}/${id}/${e?.place}`]; };
// Una foto compare una volta sola per schermata: chi arriva dopo resta senza, non la ripete.
const shown = new Set();
const picture = (t, id, { e, big } = {}) => {
  const p = photoOf(t, id, e); if (!p || shown.has(p.src)) return ''; shown.add(p.src);
  return `<img class="ph" src="${esc(big ? p.src : p.sm || p.src)}" alt="${esc(p.alt)}" ${big ? 'fetchpriority="high"' : 'loading="lazy" width="640" height="480"'}>${p.place ? '<span class="tag">Il luogo</span>' : ''}`;
};
const credit = (t, id, e) => { const p = photoOf(t, id, e); return p ? `<p class="credit">${esc(p.caption)}. Foto: <a target="_blank" rel="noopener" href="${esc(p.page)}">${esc(p.author)}</a>, <a target="_blank" rel="noopener" href="${esc(p.licenseUrl)}">${esc(p.license)}</a></p>` : ''; };

/* ---- pezzi condivisi ---- */
const heart = id => `<button class="heart" data-save="${id}" id="h-${id}" aria-pressed="${S.saved.includes(id)}" aria-label="Salva"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/></svg></button>`;
// Un evento, una scheda: le altre date stanno dentro. L'appuntamento salvato da solo conserva il proprio titolo.
const sameEvent = (a, b) => a.terr.id === b.terr.id && a.trad === b.trad;
const groups = l => l.reduce((o, e) => { const g = o.find(x => sameEvent(x[0], e)); g ? g.push(e) : o.push([e]); return o; }, []);
const once = l => groups(l).map(g => g[0]);
const others = e => all(e.terr).filter(y => y.trad === e.trad && y.id !== e.id && y.start).length;
const card = e => { const pic = picture(e.terr, e.trad), n = e.pick ? 0 : others(e), one = e.pick || e.sub; return `<div class="card${pic ? '' : ' plain'}"><a href="#${page(e)}">${pic}<div class="body"><p class="over">${e.pick ? esc(e.whole.title) : KIND[trad(e).kind] + ' · ' + esc(city(e))}</p><h3>${esc(e.pick ? e.title : trad(e).name)}</h3><p>${esc(e.start ? short(e) + (e.start.slice(0, 4) !== today().slice(0, 4) && !/\d{4}/.test(short(e)) ? ' ' + e.start.slice(0, 4) : '') : trad(e).usual)}${e.time ? ' · ' + esc(e.time) : ''}${one && !e.pick && e.stop ? ' · ' + esc(e.stop) : ''}</p>${badge(e.state)}${nowLine(e)}${n ? `<p class="n">${count(n, 'altra data', 'altre date')}</p>` : ''}${e.state === 'conclusa' || !e.start || e.price.mode === 'nd' ? '' : `<p class="price">${esc(priceShort(e))}</p>`}</div></a>${heart(e.id)}</div>`; };
const priceShort = e => e.price.mode === 'libero' ? 'Gratis' : e.price.mode === 'biglietto' ? 'Con biglietto' : 'Prezzo non pubblicato';
const row = card;
const rail = (l, f) => `<div class="rail">${l.map(f).join('')}</div>`;
const tile = (href, pic, title, sub) => `<a class="tile" href="${href}">${pic}<h3>${esc(title)}</h3><p>${esc(sub)}</p></a>`;
const textTile = (href, title, sub) => `<a href="${href}"><strong>${esc(title)}</strong><span>${esc(sub)}</span></a>`;
const destTile = t => textTile(`#meta-${t.id}`, t.name, `${country(t.cc).name} · ${count(t.traditions.length, 'festa', 'feste')}`);
const themeTile = c => textTile(`#tema-${c.id}`, c.title, count(c.trads.length, 'festa', 'feste'));
const crumbs = l => `<nav class="crumbs" aria-label="Percorso">${l.map(([h, n]) => h ? `<a href="${h}">${esc(n)}</a>` : `<span>${esc(n)}</span>`).join('<i>›</i>')}</nav>`;
const syncLine = () => ({ attesa: 'Collego lo stato condiviso…', attivo: 'Ogni modifica confermata arriva subito a chi ha la scheda aperta.', locale: 'Stato condiviso non disponibile qui: le modifiche restano su questo dispositivo.' })[S.sync];

/* ---- mappe ---- */
function mapView({ w, h, paths, labels = [], pins, r, wide }) {
  S.dim = [w, h]; const b = S.box || [0, 0, w, h], k = b[2] / w, gap = r * 2.2 * k; let pts = pins.map(p => ({ ...p, x: p.xy[0], y: p.xy[1] }));
  const unit = k * Math.max(w / innerWidth, h / (wide ? Math.min(innerHeight * .62, 560) : Math.min(innerHeight * .44, 430)));
  // Sulla mappa del mondo i segnaposto troppo vicini diventano un gruppo: toccandolo la mappa si avvicina.
  if (wide && b[2] > w * .16) {
    const far = Math.max(r * 2.6 * k, 44 * unit);
    for (let hit = true; hit;) {
      hit = false;
      for (let i = 0; i < pts.length && !hit; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < far) {
        const all = [...(pts[i].in || [pts[i]]), ...(pts[j].in || [pts[j]])], mean = f => all.reduce((n, p) => n + f(p), 0) / all.length;
        pts.splice(j, 1); pts[i] = { in: all, x: mean(p => p.xy[0]), y: mean(p => p.xy[1]), n: all.reduce((n, p) => n + p.n, 0), label: `${all.length} Paesi vicini: ${all.map(p => p.label).join(', ')}. Avvicina la mappa` }; hit = true; break;
      }
    }
    pts.filter(p => p.in).forEach(p => {
      const X = p.in.map(q => q.xy[0]), Y = p.in.map(q => q.xy[1]), side = Math.max(w * .15, Math.min(b[2] * .6, Math.max(Math.max(...X) - Math.min(...X), (Math.max(...Y) - Math.min(...Y)) * w / h) * 1.5));
      p.box = [Math.max(0, Math.min(w - side, p.x - side / 2)), Math.max(0, Math.min(h - side * h / w, p.y - side * h / w / 2)), side, side * h / w].map(n => Math.round(n * 10) / 10);
    });
  }
  // I segnaposto vicini si allontanano quanto basta per restare leggibili.
  for (let n = 0; n < 14; n++) pts.forEach((p, i) => pts.slice(i + 1).forEach(q => { const dx = q.x - p.x || 1, dy = q.y - p.y, len = Math.hypot(dx, dy), push = (gap - len) / 2; if (push > 0) { p.x -= dx / len * push; p.y -= dy / len * push; q.x += dx / len * push; q.y += dy / len * push; } }));
  const edge = r * 1.15 * k; pts.forEach(p => { p.x = Math.max(edge, Math.min(w - edge, p.x)); p.y = Math.max(edge, Math.min(h - edge, p.y)); });
  // Bersaglio di almeno 44 punti, senza coprire il segnaposto accanto.
  const near = p => Math.min(...pts.filter(q => q !== p).map(q => Math.hypot(q.x - p.x, q.y - p.y) / 2), Infinity), touch = p => Math.max(r * k, Math.min(23 * unit, near(p)));
  // Un nome che finisce sopra un segnaposto o un altro nome si sposta; se non c'è spazio non si mostra.
  const fs = 30 * k, taken = pts.map(p => [p.x - r * k, p.y - r * k, p.x + r * k, p.y + r * k]), free = [];
  labels.slice().sort((x, y) => (y.main ? 1 : 0) - (x.main ? 1 : 0)).forEach(l => {
    const half = l.n.length * fs * .29, at = [0, 1.5, -1.5, 3, -3, 4.5].map(n => l.y + n * fs).find(y => !taken.some(q => l.x - half < q[2] && l.x + half > q[0] && y - fs < q[3] && y + fs * .3 > q[1]));
    if (at !== undefined) { free.push({ ...l, y: at }); taken.push([l.x - half, at - fs, l.x + half, at + fs * .3]); }
  });
  // I comandi stanno dove coprono meno segnaposto, a partire dall'angolo in basso a destra.
  const px = innerWidth * unit, x0 = b[0] + (b[2] - px) / 2, y0 = b[1] + b[3], over = (c, top) => pts.filter(p => (top ? p.y < b[1] + 60 * unit + r * 1.3 * k : p.y > y0 - 60 * unit - r * 1.3 * k) && Math.abs(p.x - c) < 60 * unit + r * 1.3 * k).length;
  const spots = [['', x0 + px - 62 * unit], [' left', x0 + 62 * unit], [' mid', x0 + px / 2], [' top', x0 + px - 62 * unit, 1], [' top left', x0 + 62 * unit, 1], [' top mid', x0 + px / 2, 1]], free1 = spots.find(q => !over(q[1], q[2]));
  const side = free1 ? free1[0] : ' below'; // nessun angolo libero: i comandi vanno sotto la mappa
  return `<div class="mapbox"><svg class="map${wide ? ' wide' : ''}" viewBox="${b.join(' ')}" preserveAspectRatio="xMidYMid meet">${paths.map(p => `<path class="shape${p.on ? ' main' : ''}" d="${p.d}"/>`).join('')}
    ${free.map(l => `<text class="mlab" x="${l.x}" y="${l.y}" font-size="${30 * k}">${esc(l.n)}</text>`).join('')}
    ${pts.map(p => `<a ${p.in ? `href="#mappa" role="button" data-vista="${p.box}" class="pin gruppo"` : `href="${p.href}" class="pin"`} aria-label="${esc(p.label)}"><circle class="touch" cx="${p.x}" cy="${p.y}" r="${touch(p)}"/>${p.in ? `<circle class="alone" cx="${p.x}" cy="${p.y}" r="${r * 1.28 * k}"/>` : ''}<circle cx="${p.x}" cy="${p.y}" r="${r * k}"/><text x="${p.x}" y="${p.y + r * k * (p.n > 99 ? .27 : .34)}" font-size="${r * k * (p.n > 99 ? .78 : 1)}">${p.n}</text></a>`).join('')}</svg>
    <div class="zoom${side}"><button data-zoom="0.6" id="zin" aria-label="Ingrandisci">+</button><button data-zoom="1.67" id="zout" aria-label="Riduci">−</button></div></div>`;
}
const covered = () => S.countries.filter(c => destsOf(c.cc).length);
const worldMap = () => mapView({ w: S.world.w, h: S.world.h, wide: true, r: innerWidth < 700 ? 30 : 17, paths: S.world.shapes.map(s => ({ d: s.d, on: destsOf(s.cc).length })), pins: covered().map(c => ({ xy: c.xy, href: `#paese-${c.cc}`, n: destsOf(c.cc).flatMap(t => t.traditions).length, label: c.name })) });
// La mappa di dettaglio si scarica solo quando serve: l'elenco generale resta leggero.
const MAPS = {};
const mapWait = t => {
  const m = MAPS[t.id];
  if (!m) { MAPS[t.id] = 'attesa'; load(`/mammuth/data/mappe-${t.cc}.json`).then(x => { Object.assign(MAPS, x); }, () => { MAPS[t.id] = 'errore'; }).then(refresh); }
  return `<div class="mapbox mapwait" role="status">${m === 'errore' ? `<p>La mappa non si carica.</p><button class="btn" data-mappa="${t.id}" id="mappa-riprova">Riprova</button>` : '<p>Carico la mappa…</p>'}</div>`;
};
const destMap = (t, stops) => {
  const m = t.map.altrove ? MAPS[t.id] : t.map; if (!m?.shapes) return mapWait(t);
  const groups = {}; coming(all(t)).forEach(e => t.places[e.place].xy && (groups[e.place] ??= []).push(e));
  if (stops) { for (const k in groups) delete groups[k]; stops.forEach(k => t.places[k].xy && (groups[k] = [])); }
  return mapView({ w: m.w, h: m.h, r: 40, paths: m.shapes.map(s => ({ d: s.d, on: s.main })), labels: m.shapes.filter(s => s.c[0] > 80 && s.c[0] < m.w - 80 && s.c[1] > 60 && s.c[1] < m.h - 60).map(s => ({ n: s.n, main: s.main, x: s.c[0], y: s.c[1] })), pins: Object.entries(groups).map(([p, l]) => ({ xy: t.places[p].xy, href: `#luogo-${t.id}-${p}`, n: new Set(l.map(e => e.trad)).size || '', label: t.places[p].name })) });
};

/* ---- ricerca ---- */
const MONTHS = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + i); const m = iso(d).slice(0, 7); return ['m-' + m, fmt(m + '-01', { month: 'long', year: 'numeric' })]; });
const QUANDO = [['sempre', 'In qualsiasi data'], ['weekend', 'Questo weekend'], ['mese', 'Entro 30 giorni'], ...MONTHS, ['data', 'Scegli un giorno'], ['passate', 'Edizioni passate']];
const options = (list, value) => list.map(([k, l]) => `<option value="${k}"${k === value ? ' selected' : ''}>${esc(l)}</option>`).join('');
const scopeOptions = () => `<option value="mondo"${S.scope === 'mondo' ? ' selected' : ''}>Tutto il mondo</option>` + covered().map(c => `<optgroup label="${esc(c.name)}">${options([[`paese-${c.cc}`, `Tutta: ${c.name}`], ...destsOf(c.cc).map(t => [`meta-${t.id}`, t.name])], S.scope)}</optgroup>`).join('');
const pool = scope => scope === 'mondo' ? dests() : scope.startsWith('paese-') ? destsOf(scope.slice(6)) : [S.terr[scope.slice(5)]];
const norm = Ricerca.piega;
// testo cercabile di un'edizione, composto una volta sola: con centinaia di feste rifarlo a ogni lettera rallenta
const HAY = new Map(), VOCI = new Map();
const hayOf = (e, x) => {
  const k = [e.terr.id, e.id, e.title, e.spot].join('|'); let h = HAY.get(k);
  if (!h) {
    const nomi = [e.title, x.name, x.local || '', e.spot, e.terr.places[e.place].name, e.terr.name, e.terr.prov || '', e.terr.region, ...Object.values(x.names || {}), ...Object.values(e.terr.names || {}), ...Ricerca.nazione(e.terr.cc), country(e.terr.cc).name, ...upOf(nodeOf(e.terr)).map(n => n.nome)];
    HAY.set(k, h = ` ${norm([...nomi, KIND[x.kind], ...(x.facets || []).map(f => FEDI[f.f]), x.church || '', x.why, e.stop || '', ...upOf(nodeOf(e.terr)).map(n => isle(n) ? 'isola' : '')].join(' '))} `);
    new Set(norm(nomi.join(' ')).split(' ')).forEach(w => w.length > 3 && VOCI.set(w, (VOCI.get(w) || 0) + 1));
  }
  return h;
};
const monthsOf = (e, x) => { if (!e.start) return x.months; const a = +e.start.slice(5, 7), n = Math.min(11, (e.end.slice(0, 4) - e.start.slice(0, 4)) * 12 + +e.end.slice(5, 7) - a); return Array.from({ length: n + 1 }, (_, i) => (a + i - 1) % 12 + 1); };
// parole cercate, con la correzione di una parola che non compare in nessuna festa
function asked(q) {
  const { voci, sagre } = Ricerca.parole(q), tutte = every().map(e => [hayOf(e, trad(e)), monthsOf(e, trad(e))]), hint = [];
  const prove = voci.map(w => { const c = Ricerca.criterio(w); if (tutte.some(([h, m]) => c.prova(h, m))) return c; const v = c.nota ? null : Ricerca.simile(w, [...VOCI, ...Ricerca.termini.map(t => [t, 5])]); if (!v) return c; const d = Ricerca.criterio(v); if (!tutte.some(([h, m]) => d.prova(h, m))) return c; hint.push([w, v]); return d; });
  return { prove, sagre, hint };
}
const hintLine = h => h.map(([w, v]) => `<p class="note" id="corretto">Nessuna festa per «${esc(w)}». Vedi i risultati per «${esc(v)}».</p>`).join('');
function matches() {
  const { prove, sagre, hint } = asked(S.q); S.hint = hint;
  const t0 = today(), wd = day(t0).getDay(), sat = addDays(t0, wd === 0 ? -1 : 6 - wd), sun = addDays(sat, 1);
  const open = e => !e.days || e.days.length === 7;
  return pool(S.scope).flatMap(all).filter(e => {
    const x = trad(e), hay = hayOf(e, x), mesi = monthsOf(e, x);
    if (!prove.every(c => c.prova(hay, mesi)) || sagre && x.kind !== 'sagra') return false;
    if (S.kind !== 'tutte' && x.kind !== S.kind || S.free && e.price.mode !== 'libero' || S.sure && (!e.start || !['confermata', 'spostata'].includes(e.state)) || S.faith && !(x.facets || []).some(f => f.f === S.faith) || S.cal && x.cal !== S.cal) return false;
    if (!e.start) { const m = S.when === 'data' ? S.date.slice(5, 7) : S.when.startsWith('m-') ? S.when.slice(7) : ''; return listed(e) && (S.when === 'sempre' || S.when === 'data' && !S.date || x.months.includes(+m)); }
    if (S.when === 'data' && S.date) return e.start <= S.date && e.end >= S.date && Motore.hoursOn(e, S.date).state !== 'chiuso' && (open(e) || e.days.includes(day(S.date).getDay()));
    if (S.when.startsWith('m-')) { const m = S.when.slice(2); return e.start.slice(0, 7) <= m && e.end.slice(0, 7) >= m; }
    if (S.when === 'passate') return e.state === 'conclusa';
    if (e.state === 'conclusa') return false;
    return S.when === 'weekend' ? e.start <= sun && e.end >= sat : S.when === 'mese' ? e.start <= addDays(t0, 30) : true;
  }).sort(S.order === 'nome' ? (a, b) => a.title.localeCompare(b.title, 'it') : S.when === 'passate' ? (a, b) => b.start.localeCompare(a.start) : byDate);
}
const PAGE = 24; // schede disegnate per gruppo: le altre arrivano con «Mostra altre»
const cards = (l, k) => { const n = S.more[k] || PAGE; return `<div class="grid" id="grid-${k}">${l.slice(0, n).map(card).join('')}</div>${l.length > n ? `<button class="btn alt next" data-next="${k}">Mostra altre ${Math.min(PAGE, l.length - n)} di ${l.length - n}</button>` : ''}`; };
const results = (keep) => {
  shown.clear(); if (!keep) S.more = {}; const l = once(matches());
  if (l.length) return `${hintLine(S.hint)}<p class="count">${count(l.length, 'risultato', 'risultati')}</p>${dated(l).length ? cards(dated(l), 'date') : ''}${waiting(l).length ? `<h2 class="wait">In attesa del programma</h2><p class="note">Vedi il periodo abituale. La data compare quando la pubblica una fonte locale.</p>${cards(waiting(l), 'attesa')}` : ''}`;
  return `<div class="empty"><h2>Nessuna festa trovata${S.q.trim() ? ` per «${esc(S.q.trim())}»` : ''}</h2><p>Può mancare la festa, oppure la sua fonte non è ancora in archivio.</p><div class="row"><button class="btn" id="clear" data-clear="1">Togli i filtri</button><a class="btn alt" href="#proponi">Proponi una festa</a></div></div>`;
};
function suggestions(q) {
  const w = norm(q.trim()); if (w.length < 2) return '';
  const hit = s => ` ${norm(s)}`.includes(` ${w}`);
  const cr = Ricerca.criterio(w), any = (n, o) => hit(n) || cr.nota && cr.prova(` ${norm(n)} `, []) || Object.values(o || {}).some(hit);
  const l = [...dests().filter(t => any(t.name, t.names)).map(t => [`#meta-${t.id}`, t.name, country(t.cc).name]), ...Object.values(S.terre).filter(n => !n.dest && hit(n.nome)).map(n => [`#terra-${n.id}`, n.nome, kindOf(n)]), ...S.countries.filter(c => hit(c.name) || w.length > 2 && Ricerca.nazione(c.cc).some(hit)).map(c => [`#paese-${c.cc}`, c.name, destsOf(c.cc).length ? count(destsOf(c.cc).length, 'destinazione', 'destinazioni') : 'Nessuna festa verificata']), ...dests().flatMap(t => t.traditions.filter(x => any(x.name, x.names) || hit(x.local || '')).map(x => ['#' + cardOf(t, x.id), x.name, t.name]))];
  return l.slice(0, 6).map(([h, a, b]) => `<a href="${h}"><strong>${esc(a)}</strong><span>${esc(b)}</span></a>`).join('');
}
const published = cc => Object.entries(S.changes).filter(([, c]) => c.proposal && (!cc || c.cc === cc));
/* ---- festività civili: solo voci con fonte ufficiale letta ---- */
const civils = cc => [...S.civil, ...Object.entries(S.civili).flatMap(([c, d]) => Object.values(d.voci || {}).map(v => ({ ...v, cc: c })))].filter(v => Motore.publicCivil(v) && (!cc || v.cc === cc)).sort((a, b) => a.d.localeCompare(b.d) || a.cc.localeCompare(b.cc));
const civilItem = v => `<li><p class="when">${fmt(v.d, { weekday: 'short', day: 'numeric', month: 'long' })}</p><p><strong>${esc(v.it || v.n)}</strong>${v.it && v.it !== v.n ? ` <span lang="${esc(v.l || '')}">${esc(v.n)}</span>` : ''}</p><p>${esc([country(v.cc)?.name || v.cc.toUpperCase(), ...(v.sub?.length ? [v.sub.join(', ')] : v.scope ? [v.scope] : [])].join(': '))}${v.nom ? `. Giorno di riposo spostato, la data nominale è ${fmt(v.nom, { weekday: 'long', day: 'numeric', month: 'long' })}` : ''}${v.civica ? '. Ricorrenza civile, non è un giorno festivo' : ''}</p><p class="note"><a target="_blank" rel="noopener noreferrer" href="${esc(v.src)}">${esc(v.who)}</a>, letta il ${fmt(v.checked, { day: 'numeric', month: 'long', year: 'numeric' })}</p></li>`;
const civilList = l => `<ul class="civil">${l.map(civilItem).join('')}</ul>`;
const civilOf = c => { const l = civils(c.cc); return `<section id="civili"><h2>Festività civili 2027</h2>${l.length ? civilList(l) : '<p style="margin-top:8px">In verifica. Mammuth mostra una festività solo dopo averla letta nella legge o nel calendario ufficiale.</p>'}</section>`; };
const proposals = cc => { const l = published(cc); return l.length ? `<section><h2>Proposte dalla comunità, verificate</h2>${l.map(([, c]) => `<div class="rep"><h3>${esc(c.title)}</h3><p>${c.date ? fmt(c.date, { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' : ''}${esc(c.spot)}, ${esc(country(c.cc)?.name)}</p><p style="margin-top:6px">${esc(c.why)}</p><p class="note">Fonte: ${source(c.src)}.</p></div>`).join('')}</section>` : ''; };
const source = s => /^https:\/\/\S+$/.test(s) ? `<a target="_blank" rel="noopener" href="${esc(s)}">${esc(s.split('/')[2])}</a>` : esc(s);
const mapsLink = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const osmLink = p => `https://www.openstreetmap.org/?mlat=${p.ll[0]}&mlon=${p.ll[1]}#map=15/${p.ll[0]}/${p.ll[1]}`;
const eventMaps = e => mapsLink(e.spot.split(/,| e /)[0] + ' ' + city(e));
const invite = e => !e.start ? `${e.title}\n${city(e)}\nPeriodo abituale: ${trad(e).usual}\nStato: ${senzaData(e)}\n\nLa data compare qui appena la conferma una fonte locale:\n${link(e)}` : `${e.title}\n${span(e)}\n${timeText(e)}${e.timeNote ? ` (${e.timeNote})` : ''}\n${where(e)}, ${city(e)}\nStato: ${STATI[e.state][0]}\nPer partecipare: ${e.price.text}\n\nQui trovi l’orario sempre aggiornato:\n${link(e)}`;
const waLink = text => `https://wa.me/?text=${encodeURIComponent(text)}`;
const calendarLink = e => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title + (e.state === 'attesa' ? ' (data attesa)' : ''))}&dates=${e.start.replace(/-/g, '')}/${addDays(e.end, 1).replace(/-/g, '')}&location=${encodeURIComponent(where(e) + ', ' + city(e))}&details=${encodeURIComponent(timeText(e) + '. Controlla la scheda prima di partire: ' + link(e))}`;

/* Gli elementi salvati sono eventi (id dell'edizione) o luoghi (luogo-destinazione-posto). */
const savedItems = ids => {
  const events = [], places = [];
  ids.forEach(id => { const m = id.match(/^luogo-([a-z0-9]+)-([a-z0-9]+)$/), t = m && S.terr[m[1]], e = !m && findItem(id); if (t?.places[m[2]]) places.push({ id, t, key: m[2], name: t.places[m[2]].name }); else if (e) events.push(e); });
  return { events: events.sort(byDate), places };
};
const placeRow = p => `<div class="placerow"><div><h3><a href="#${p.id}">${esc(p.name)}</a></h3><p>${count(once(coming(all(p.t)).filter(e => e.place === p.key)).length, 'evento', 'eventi')} in arrivo</p></div><a class="btn alt" target="_blank" rel="noopener" href="${esc(mapsLink(p.name + ' ' + p.t.name))}">Indicazioni</a></div>`;
const savedList = l => (l.events.length ? `<div class="grid">${l.events.map(card).join('')}</div>` : '') + (l.places.length ? `<h2 style="margin-top:28px">Luoghi</h2>${l.places.map(placeRow).join('')}` : '');

/* ---- schermate ---- */
const belongs = x => x.facets?.length ? `<section id="belongs"><h2>A quali comunità appartiene</h2><ul class="src">${x.facets.map(f => `<li><strong>${FEDI[f.f]}</strong><br><a target="_blank" rel="noopener" href="${esc(f.url)}">${esc(f.name)}</a></li>`).join('')}</ul>${x.church ? `<p style="margin-top:8px">${esc(x.church)}</p>` : ''}<p class="note">${CALENDARI[x.cal]}.</p></section>` : '';
// Calendario della singola edizione: chiusure e orari speciali prevalgono sulla regola generale.
// Programma per giornate: ogni appuntamento ha ora, sede, prenotazione, e si salva da solo.
const appRow = (e, z) => { const ref = `${e.id}-${z.id}`; return `<li id="app-${z.id}"${S.pick === z.id ? ' class="on"' : ''}><p class="ora">${esc(z.time ? Motore.clock(z.time) : 'Orario non indicato')}</p><div><h3>${esc(z.title)}</h3><p>${z.place ? `<a target="_blank" rel="noopener" href="${esc(mapsLink(`${z.place} ${city(e)}`))}">${esc(z.place)}</a>` : 'Sede non indicata'}${z.book ? '. Su prenotazione' : ''}</p>${z.sunset ? '<p>La giornata comincia al tramonto del giorno prima</p>' : ''}${z.endDate && z.endDate !== z.date ? `<p>Finisce il ${esc(fmt(z.endDate, { day: 'numeric', month: 'long' }))}, dopo mezzanotte</p>` : ''}<a class="more" href="#raccogli-${ref}">Aggiungi a una raccolta</a></div>${heart(ref)}</li>`; };
const progDays = e => [...new Set(e.sessions.map(z => z.date))].sort();
const inOrder = l => l.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.time || '99').localeCompare(b.time || '99'));
function programma(e) {
  const ds = progDays(e), picked = e.sessions.find(z => z.id === S.pick), sel = ds.includes(S.pd) ? S.pd : picked?.date || (ds.includes(today()) ? today() : ds[0]), l = inOrder(e.sessions.filter(z => z.date === sel)), sites = Object.entries(Object.groupBy ? Object.groupBy(e.sessions.filter(z => z.place), z => z.place) : e.sessions.filter(z => z.place).reduce((o, z) => ((o[z.place] ??= []).push(z), o), {})).sort((a, b) => b[1].length - a[1].length);
  return `${ds.length > 1 ? `<div class="chips" role="group" aria-label="Giornate">${ds.map(d => `<button data-pd="${d}" id="pd-${d}" aria-pressed="${d === sel}">${fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })}, ${e.sessions.filter(z => z.date === d).length}</button>`).join('')}</div>` : ''}<h3 class="year">${esc(fmt(sel, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h3><ul class="apps">${l.map(z => appRow(e, z)).join('')}</ul><div class="row"><a class="btn alt" id="tocalday" href="#calendario-${sel}">Vedi nel calendario</a></div>${sites.length > 1 ? `<h3 class="year" id="sedi">Dove si svolge</h3>${sites.map(([n, z]) => `<details class="ed"><summary><span><strong>${esc(n)}</strong><small>${count(z.length, 'appuntamento', 'appuntamenti')}</small></span><i aria-hidden="true"></i></summary><ul>${inOrder(z).map(a => `<li><button class="more" data-app="${a.id}" data-pd="${a.date}">${esc(fmt(a.date, { weekday: 'short', day: 'numeric' }))}${a.time ? ', ' + esc(a.time) : ''}</button> ${esc(a.title)}</li>`).join('')}</ul><div class="row"><a class="btn alt" target="_blank" rel="noopener" href="${esc(mapsLink(`${n} ${city(e)}`))}">Cerca in Google Maps</a></div></details>`).join('')}<p class="note">Le sedi vengono dal programma. Non abbiamo ancora coordinate verificate per ciascuna, quindi la mappa di Mammuth indica il centro storico.</p>` : ''}`;
}
function localCal(e) {
  const ms = []; for (let m = e.start.slice(0, 7); m <= e.end.slice(0, 7);) { ms.push(m); const d = day(m + '-01'); d.setMonth(d.getMonth() + 1); m = iso(d).slice(0, 7); }
  const sel = S.ed && S.ed >= e.start && S.ed <= e.end ? S.ed : today() >= e.start && today() <= e.end ? today() : e.start, m = ms.includes(S.em) ? S.em : sel.slice(0, 7), i = ms.indexOf(m), first = day(m + '-01'), off = (first.getDay() + 6) % 7, n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), x = Object.entries(e.hours.x || {});
  return `<section id="localcal"><h2>Giorni e orari</h2><p style="margin-top:8px">${esc(rulesText(e))[0].toUpperCase() + esc(rulesText(e)).slice(1)}</p><div class="months"><button data-em="${ms[i - 1] || ''}" id="eprev" aria-label="Mese precedente"${i ? '' : ' disabled'}>‹</button><h3>${fmt(m + '-01', { month: 'long', year: 'numeric' })}</h3><button data-em="${ms[i + 1] || ''}" id="enext" aria-label="Mese successivo"${ms[i + 1] ? '' : ' disabled'}>›</button></div>
    <div class="cal local">${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map(g => `<b>${g}</b>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: n }, (_, k) => { const d = `${m}-${String(k + 1).padStart(2, '0')}`, h = Motore.hoursOn(e, d); return `<button data-eday="${d}" id="ed-${d}" class="h-${h.state}${d === today() ? ' today' : ''}" aria-pressed="${sel === d}"${h.state === 'fuori' ? ' disabled' : ''} aria-label="${fmt(d, { day: 'numeric', month: 'long' })}, ${esc(dayText(e, d))}">${k + 1}<small>${{ chiuso: 'chiuso', dubbio: '?', aperto: h.special ? 'speciale' : '' }[h.state] || ''}</small></button>`; }).join('')}</div>
    <p id="eday" class="dayhour"><strong>${fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</strong><br>${esc(dayText(e, sel))}</p>${x.length ? `<details><summary>Chiusure e orari speciali</summary><ul id="special">${x.sort().map(([d, h]) => `<li>${fmt(d, { day: 'numeric', month: 'long', year: 'numeric' })}: ${esc(h)}</li>`).join('')}</ul></details>` : ''}<p class="note">Fonte degli orari: <a target="_blank" rel="noopener" href="${esc(e.hours.src.url)}">${esc(e.hours.src.name)}</a></p></section>`;
}
const posterSrc = a => /^data:image\//.test(a || '') ? a : '/_blob/' + encodeURIComponent(a || '');
const posterBox = e => { const p = e.posterRef; if (!p) return ''; return `<section id="poster"><h2>Locandina</h2>${p.state === 'pubblica' ? `<button class="thumb" id="zoomposter" aria-label="Apri la locandina a schermo intero"><img src="${esc(posterSrc(p.asset))}" alt="Locandina di ${esc(e.title)}"></button><p class="credit">${esc(p.credit)}</p>` : p.state === 'ritirata' ? '<p>L’immagine è stata ritirata. La fonte resta registrata nella scheda.</p>' : '<p>Abbiamo letto la locandina. L’immagine comparirà quando chi l’ha fatta ne autorizza l’uso.</p>'}</section>`; };
// Dalla festa al territorio: le altre tradizioni dello stesso posto, i suoi luoghi, la stessa tradizione altrove.
const around = (t, x) => { const near = t.traditions.filter(y => y.id !== x.id), th = S.themes.filter(c => c.trads.includes(`${t.id}/${x.id}`)), ps = Object.entries(t.places); return near.length || th.length ? `<section id="around"><h2>Dalla festa al territorio</h2>${near.length ? `<h3 class="year">Altre tradizioni di ${esc(t.name)}</h3><div class="nations">${near.map(y => textTile('#' + cardOf(t, y.id), y.name, y.usual)).join('')}</div>` : ''}${ps.length > 1 ? `<h3 class="year">I luoghi</h3><div class="chips">${ps.map(([k, p]) => `<a href="#luogo-${t.id}-${k}">${esc(p.name.split(',')[0])}</a>`).join('')}</div>` : ''}${th.length ? `<h3 class="year">Feste vicine per spirito</h3><div class="nations">${th.map(themeTile).join('')}</div>` : ''}</section>` : ''; };
const calMonths = () => { const l = dated(every()).flatMap(e => [e.start.slice(0, 7), e.end.slice(0, 7)]).concat(today().slice(0, 7), S.month || []).sort(), o = []; for (let d = day(l[0] + '-01'); iso(d).slice(0, 7) <= l.at(-1); d.setMonth(d.getMonth() + 1)) { const m = iso(d).slice(0, 7); o.push([m, fmt(m + '-01', { month: 'long', year: 'numeric' })]); } return o; };
const srcList = l => `<ul class="src">${l.map(s => `<li><a target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.name)}</a> <small>(${esc(s.type)})</small><br>${esc(s.says)}</li>`).join('')}</ul>`;
const clash = l => (l || []).map(k => `<div class="alert"><p><strong>Le fonti non coincidono: ${esc(k.topic.toLowerCase())}</strong></p>${k.v.map(([a, s]) => `<p>${esc(a)}, secondo <a target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.name)}</a></p>`).join('')}<p>${esc(k.note)}</p></div>`).join('');
// Il dettaglio della data scelta nella pagina dell'evento.
function scelta(e, x, at) {
  const c = e.change, b = e.base, over = ['conclusa', 'annullata'].includes(e.state), was = (k, now, old) => c?.set && k in c.set && old !== now ? `<del>${esc(old)}</del>` : '';
  const info = [...e.info, ...(over || !e.start ? [] : ['Accessibilità, parcheggio e passeggini: non verificati'])];
  return `<section id="scelta" tabindex="-1"><h2>${esc([at, e.start ? '' : e.year].filter(Boolean).join(', ') || 'La data scelta')}</h2><p style="margin-top:10px">${badge(e.state)}</p>
      ${c ? `<div class="alert" id="changed"><p><strong>${esc(c.text)}</strong></p><p>Verificato il ${stamp(c.at)}. Fonte: ${esc(c.src)}.</p></div>` : ''}
      ${e.start ? `${nowLine(e)}<dl class="facts"><div><dt>Quando</dt><dd>${b.start && was('start', e.start, b.start) ? `<del>${esc(span(b))}</del>` : ''}${esc(span(e))}</dd></div>
      <div><dt>Orario</dt><dd><span id="orario">${b.start && was('time', e.time, b.time) ? `<del>${esc(b.time || 'non pubblicato')}</del>` : ''}${esc(timeText(e))}</span>${e.timeNote && !(c?.set && 'time' in c.set) ? `<small>${esc(e.timeNote)}</small>` : ''}</dd></div>
      <div><dt>Dove</dt><dd>${b.start ? was('spot', e.spot, b.spot) : ''}${esc(where(e))}<small><a target="_blank" rel="noopener" href="${esc(eventMaps(e))}">Apri in Google Maps</a></small></dd></div>
      <div><dt>Costo</dt><dd>${esc(e.price.text)}</dd></div></dl>` : `<p style="margin-top:8px">${esc(e.statusWhy)}</p>`}
      <div class="row"><a class="btn alt" id="wa" target="_blank" rel="noopener" href="${waLink(invite(e))}">Invita su WhatsApp</a><a class="btn alt" id="collect" href="#raccogli-${e.id}">Aggiungi a una raccolta</a>${e.poster ? `<a class="btn alt" target="_blank" rel="noopener" href="${esc(e.poster)}">Locandina del Comune</a>` : ''}</div>
      ${e.hours ? localCal(e) : ''}
      ${e.start ? `<div id="program"><h3 class="year">Programma</h3>${e.sessions ? programma(e) : e.program?.length ? `<ul>${e.program.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : over ? '<p>Programma non trovato.</p>' : ''}${over ? '' : Motore.missing(e) ? `<p id="missing">${Motore.missing(e)}. Completiamo questa pagina quando una fonte ufficiale li pubblica.</p>` : ''}</div>` : ''}
      ${info.length ? `<h3 class="year">Prima di partire</h3><ul>${info.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
      ${e.toCheck?.length ? `<div id="tocheck"><h3 class="year">Ancora da verificare</h3><ul>${e.toCheck.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>` : ''}${posterBox(e)}
      <div id="sicura"><h3 class="year">Quanto è sicura questa data</h3><p>${esc(STATI[e.state][1])}.${e.start ? ' ' + esc(e.statusWhy) : ''}</p>${srcList(e.sources)}<p class="note" id="checked">Fonti controllate il ${fmt(e.checked || e.terr.checked, { day: 'numeric', month: 'long', year: 'numeric' })}. Edizione ${esc(e.id)}${e.version ? `, versione ${e.version}` : ''}.</p>${clash(e.conflicts)}</div>
      ${e.history?.length ? `<div id="history"><h3 class="year">Come è cambiata questa data</h3><ol class="log">${e.history.slice().reverse().map(h => `<li><small>${h.giorno ? `Registrata il ${fmt(h.giorno, { day: 'numeric', month: 'long', year: 'numeric' })}` : `${esc(stamp(h.at))}, versione ${h.v}`}</small><p>${esc(h.text)}. Fonte: ${source(h.src)}</p></li>`).join('')}</ol></div>` : ''}</section>`;
}
/* ---- scorciatoie, tre passi, organizzatori, lista d'attesa ---- */
// Un tocco porta alle feste del luogo. Una località per nazione, e mai una di quelle già in «Destinazioni».
const PRIME = 16;
const shortcuts = () => { const viste = new Set(); return dests().slice(PRIME).filter(t => t.traditions.length > 1).sort((a, b) => b.traditions.length - a.traditions.length).filter(t => !viste.has(t.cc) && viste.add(t.cc)).slice(0, 10).sort((a, b) => a.name.localeCompare(b.name, 'it')); };
const shortcutRow = () => { const l = shortcuts(); return l.length ? `<nav class="luoghi" aria-label="Scorciatoie per luogo"><div class="chips">${l.map(t => `<a href="#meta-${t.id}">${esc(t.name + (n => n ? ", " + n.nome : "")(upOf(nodeOf(t)).find(n => n.tipo === "arcipelago" && t.name === "Mainland")))}<small>${count(t.traditions.length, 'festa', 'feste')}</small></a>`).join('')}</div></nav>` : ''; };
const PASSI = [['Scegli', 'Cerca un luogo, una festa o un periodo. Anche in un’altra lingua.'], ['Controlla', 'Ogni festa mostra la data, chi l’ha annunciata e quando l’abbiamo verificata.'], ['Vai', 'Salva la festa, mandala a chi viene con te e racconta cosa è cambiato.']];
const stepsBox = () => `<section id="passi"><h2>Mammuth in tre passi</h2><ol class="passi">${PASSI.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol></section>`;
const RUOLI = { visitatore: 'Una persona che ci va', proloco: 'Pro Loco', comitato: 'Comitato o associazione', parrocchia: 'Parrocchia o confraternita', comune: 'Comune' };
const hostBox = () => `<section class="shoot" id="organizzi"><h2>Organizzi una festa?</h2><p style="margin-top:8px">Pro Loco, comitati, parrocchie e Comuni possono proporre la propria. Bastano nome, luogo e un link all’annuncio: la redazione controlla la fonte, poi la festa entra nel catalogo.</p><div class="row"><button class="btn" id="tohost" data-propose="it" data-ruolo="proloco">Proponi la tua festa</button></div></section>`;
const V = {
  scopri() {
    const next = once(coming(every())), withPhoto = next.filter(e => photoOf(e.terr, e.trad) && !photoOf(e.terr, e.trad).place), lead = withPhoto.find(e => `${e.terr.id}/${e.trad}` === S.cover) || withPhoto[0];
    // Ogni evento sta in una sola fila: chi è già comparso non torna più in basso.
    const used = new Set(), take = (l, n) => l.filter(e => !used.has(e.id)).slice(0, n).map(e => (used.add(e.id), e)), sure = take(dated(next), 8), first = next.filter(e => photoOf(e.terr, e.trad)), wait = take([...waiting(first), ...waiting(next)].filter((e, i, l) => l.indexOf(e) === i), 12);
    const kinds = Object.entries({ religiosa: 'Feste religiose', sagra: 'Sagre', tradizione: 'Tradizioni', mercatino: 'Mercatini di tradizione' });
    return `<div class="hero">${lead ? picture(lead.terr, lead.trad, { big: true }) : ''}<div class="wrap"><p class="claim">GLOBAL FOLK &amp; TRADITIONS - Where Communities Come Alive</p><h1>Le feste vere, dove nascono</h1><p>Sagre, feste religiose e tradizioni, con data e fonte.</p></div></div>
      <div class="wrap"><form class="find" id="find" autocomplete="off"><div class="ask"><input id="q0" type="search" placeholder="Nazione, città o festa" aria-label="Nazione, città o festa"><div id="sugg"></div></div><select id="when0" aria-label="Quando">${options(QUANDO.filter(([k]) => k !== 'data' && k !== 'passate'), 'sempre')}</select><button class="btn">Cerca</button></form>${shortcutRow()}${lead ? credit(lead.terr, lead.trad) : ''}<section><h2>Le prossime nel mondo</h2>${rail(sure, card)}<p class="note">Solo edizioni con data pubblicata da una fonte locale.</p></section>
      ${stepsBox()}
      <section><h2>In attesa del programma</h2>${rail(wait, card)}</section>
      <section><h2>Destinazioni</h2><div class="nations">${dests().slice(0, PRIME).map(destTile).join('')}</div></section>
      ${kinds.map(([k, l]) => { const rest = take(next.filter(e => trad(e).kind === k), 8); return `<section><div class="head"><h2>${l}</h2><button class="more" data-kind="${k}" id="more-${k}">Vedi tutte</button></div>${rest.length ? rail(rest, card) : ''}</section>`; }).join('')}
      <section><h2>Collezioni</h2><div class="nations">${S.themes.map(themeTile).join('')}</div></section>
      <section><h2>Per nazione</h2><div class="nations">${covered().map(c => `<a href="#paese-${c.cc}"><strong>${esc(c.name)}</strong><span>${count(destsOf(c.cc).flatMap(t => t.traditions).length, 'festa', 'feste')}</span></a>`).join('')}</div><p class="note">Mancano ancora ${states(S.countries).length - states(covered()).length} nazioni e ${S.countries.filter(c => c.dip).length - covered().filter(c => c.dip).length} territori con identità propria.</p><div class="row"><a class="btn alt" href="#mappa">Vedi la mappa</a></div></section>
      <section class="shoot"><h2>Hai visto una locandina?</h2><p style="margin-top:8px">Mandala su WhatsApp. La redazione controlla data e luogo prima di pubblicare.</p><div class="row"><a class="btn" id="toposter" target="_blank" rel="noopener" href="${Sito.locandina}">Manda la locandina</a><a class="btn alt" href="/presidia">Diventa Sentinella</a></div></section>
      ${hostBox()}
      ${proposals()}</div>`;
  },
  cerca() {
    return `<div class="wrap pad"><h1>Trova una festa</h1><form class="find one" id="find"><input id="q" type="search" value="${esc(S.q)}" placeholder="Nazione, città o festa" aria-label="Cerca"></form>
      <div class="chips" role="group" aria-label="Tipo di festa">${[['tutte', 'Tutte'], ['sagra', 'Sagre'], ['religiosa', 'Feste religiose'], ['tradizione', 'Tradizioni'], ['mercatino', 'Mercatini']].map(([k, l]) => `<button data-kindchip="${k}" id="k-${k}" aria-pressed="${S.kind === k}">${l}</button>`).join('')}</div>
      <div class="filters"><div><label for="where">Dove</label><select id="where">${scopeOptions()}</select></div><div><label for="when">Quando</label><select id="when">${options(QUANDO, S.when)}</select></div>
      <div><label for="faith">Comunità</label><select id="faith">${options([['', 'Tutte'], ...Object.entries(FEDI).map(([k, l]) => { const n = dests().flatMap(t => t.traditions).filter(x => (x.facets || []).some(f => f.f === k)).length; return [k, n ? l : l + ', nessuna ancora']; })], S.faith)}</select></div><div><label for="cal">Calendario</label><select id="cal">${options([['', 'Tutti'], ...Object.entries(CALENDARI)], S.cal)}</select></div>
      <div id="datebox"${S.when === 'data' ? '' : ' hidden'}><label for="onday">Giorno</label><input id="onday" type="date" value="${esc(S.date)}"></div></div>
      <div class="chips"><button data-flag="free" id="f-free" aria-pressed="${S.free}">Gratis</button><button data-flag="sure" id="f-sure" aria-pressed="${S.sure}">Data confermata</button><select id="order" aria-label="Ordina per">${options([['data', 'Per data'], ['nome', 'Per nome']], S.order)}</select></div><div id="results" aria-live="polite">${results()}</div></div>`;
  },
  mappa() {
    const areas = ['Europa', 'Americhe', 'Asia', 'Africa', 'Oceania', 'Antartide'], on = covered();
    return `${worldMap()}<div class="wrap pad"><h1>Mammuth nel mondo</h1><p class="lead">${states(on).length} nazioni su ${states(S.countries).length} hanno almeno una festa in catalogo. Mammuth conta a parte ${S.countries.filter(c => c.dip).length} territori d’oltremare e dipendenze.</p><div class="nations">${on.map(c => `<a href="#paese-${c.cc}"><strong>${esc(c.name)}</strong><span>${count(destsOf(c.cc).flatMap(t => t.traditions).length, 'festa', 'feste')}</span></a>`).join('')}</div>
      <section><h2>Ancora da coprire</h2>${areas.map(a => { const l = S.countries.filter(c => c.area === a && !destsOf(c.cc).length); return `<details><summary>${a}, ${count(l.length, 'nazione o territorio', 'nazioni e territori')}</summary><p class="names">${l.map(c => `<a href="#paese-${c.cc}">${esc(c.name)}${c.dip ? ' <small>territorio</small>' : ''}</a>`).join(' ')}</p></details>`; }).join('')}</section><p class="note">Confini Natural Earth, pubblico dominio.</p></div>`;
  },
  paese(c) {
    const l = destsOf(c.cc), ev = once(coming(l.flatMap(all))), own = c.dip && country(c.dip), dep = dipOf(c.cc), arc = Object.values(S.terre).filter(n => n.cc === c.cc && (n.tipo === 'arcipelago' || isle(n) && S.terre[n.padre]?.tipo !== 'arcipelago'));
    const status = c.dip ? `<p class="note" id="dip">${c.cc === 'eh' ? 'Territorio non autonomo per le Nazioni Unite' : own ? `Territorio legato a: <a href="#paese-${c.dip}">${esc(own.name)}</a>` : 'Territorio senza uno Stato sovrano riconosciuto'}. Ha identità, calendario e fonti propri.${c.vuoto ? ' Non ha una popolazione stabile.' : ''}</p>` : '';
    const tree = `${kidsOf(c.cc).length ? `<section id="terre"><h2>Per territorio</h2><div class="nations">${kidsOf(c.cc).map(nodeTile).join('')}</div></section>` : ''}${arc.length ? `<section id="isole"><h2>Isole e arcipelaghi</h2><div class="nations">${arc.sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map(nodeTile).join('')}</div></section>` : ''}${dep.length ? `<section id="dep"><h2>Territori con identità propria</h2><div class="nations">${dep.map(d => `<a href="#paese-${d.cc}"><strong>${esc(d.name)}</strong><span>${destsOf(d.cc).length ? count(destsOf(d.cc).flatMap(t => t.traditions).length, 'festa', 'feste') : 'da censire'}</span></a>`).join('')}</div></section>` : ''}`;
    if (!l.length) return `<div class="wrap pad">${crumbs([['#mappa', 'Mondo'], [null, c.name]])}<h1>${esc(c.name)}</h1><p class="lead">Nessuna festa verificata, per ora. Mammuth pubblica una festa solo quando ha una fonte controllabile.</p>${status}${tree}${proposals(c.cc)}${civilOf(c)}<div class="row"><button class="btn" data-propose="${c.cc}">Proponi una festa</button><a class="btn alt" href="#mappa">Torna alla mappa</a></div></div>`;
    return `<div class="wrap pad">${crumbs([['#mappa', 'Mondo'], [null, c.name]])}<h1>${esc(c.name)}</h1><p class="lead">${count(l.flatMap(t => t.traditions).length, 'festa', 'feste')} in ${count(l.length, 'destinazione', 'destinazioni')}</p>${status}<section><h2>Destinazioni</h2><div class="nations">${l.map(destTile).join('')}</div></section><section><h2>In arrivo</h2><div class="grid">${ev.slice(0, 24).map(card).join('')}</div></section>${tree}${proposals(c.cc)}${civilOf(c)}<div class="row"><button class="btn alt" data-propose="${c.cc}">Proponi una festa che manca</button></div></div>`;
  },
  terra(n) {
    const up = upOf(n.id).slice(1).reverse(), kids = kidsOf(n.id), u = underOf(n.id), ev = eventsOf(u.flatMap(all));
    return `<div class="wrap pad">${crumbs([['#mappa', 'Mondo'], [`#paese-${n.cc}`, country(n.cc).name], ...up.map(x => [`#terra-${x.id}`, x.nome]), [null, n.nome]])}<p class="over">${esc(kindOf(n))}</p><h1>${esc(n.nome)}</h1><p class="lead">${u.length ? `${count(u.flatMap(t => t.traditions).length, 'festa', 'feste')} in ${count(u.length, 'località', 'località')}` : 'Ancora da censire. Resta nell’elenco finché non troviamo una fonte.'}</p>${kids.length ? `<section id="terre"><h2>${n.tipo === 'arcipelago' ? 'Le isole' : 'I territori'}</h2><div class="nations">${kids.map(nodeTile).join('')}</div></section>` : ''}${ev.length ? `<section><h2>Le feste</h2><div class="grid">${ev.slice(0, 40).map(card).join('')}</div></section>` : ''}<div class="row"><button class="btn alt" data-propose="${n.cc}">Proponi una festa che manca</button></div></div>`;
  },
  meta(t) {
    const c = country(t.cc), ev = eventsOf(all(t));
    const shot = t.traditions.find(x => photoOf(t, x.id));
    return `${shot ? `<div class="shot">${picture(t, shot.id, { big: true })}</div><div class="wrap">${credit(t, shot.id)}</div>` : ''}<div class="wrap${shot ? '' : ' pad'}">${crumbs([['#mappa', 'Mondo'], [`#paese-${t.cc}`, c.name], ...upCrumbs(t), [null, t.name]])}<h1>${esc(t.name)}</h1><p class="lead">${esc(t.line)}</p><section><h2>Le feste</h2><div class="grid">${ev.map(card).join('')}</div></section></div>
      ${t.incerta ? `<div class="wrap"><p class="alert" id="incerta">${esc(t.incerta)}</p></div>` : t.map.altrove || t.map.shapes.length ? `<section>${destMap(t)}<div class="wrap"><p class="note">${esc(t.mapSource)} ${Object.values(t.places).some(p => p.xy) ? 'I segnaposto sono approssimati.' : 'Posizione delle feste non ancora verificata: nessun segnaposto.'}</p></div></section>` : ''}`;
  },
  luogo({ t, key }) {
    const id = `luogo-${t.id}-${key}`, place = t.places[key];
    return `<div class="wrap pad">${crumbs([[`#paese-${t.cc}`, country(t.cc).name], ...upCrumbs(t), [`#meta-${t.id}`, t.name], [null, t.places[key].name.split(',')[0]]])}<h1>${esc(t.places[key].name)}</h1><div class="row"><button class="btn alt" id="saveplace" data-save="${id}">${S.saved.includes(id) ? 'Luogo salvato' : 'Salva questo luogo'}</button><a class="btn alt" href="#raccogli-${id}">Aggiungi a una raccolta</a><a class="btn alt" target="_blank" rel="noopener" href="${esc(mapsLink(t.places[key].name + ' ' + t.name))}">Indicazioni</a></div>${place.ll ? `<p class="note">Posizione da Wikidata${place.wikidata ? `, <a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/${place.wikidata}">${place.wikidata}</a>` : ''}. <a target="_blank" rel="noopener" href="${esc(osmLink(place))}">Vedi su OpenStreetMap</a></p>` : ''}<section><h2>Feste in questo luogo</h2><div class="grid">${eventsOf(all(t).filter(e => e.place === key)).map(card).join('')}</div></section></div>`;
  },
  tema(c) {
    return `<div class="wrap pad">${crumbs([['#scopri', 'Scopri'], [null, 'Collezione']])}<h1>${esc(c.title)}</h1><p class="lead">${esc(c.why)}</p>${c.trads.map(k => { const [tid, id] = k.split('/'), t = S.terr[tid], x = t.traditions.find(y => y.id === id), eds = all(t).filter(e => e.trad === id); return `<section>${eventsOf(eds).map(card).join('')}<p style="margin-top:8px">${esc(x.why)}</p></section>`; }).join('')}</div>`;
  },
  calendario(want) {
    if (want && S.want !== want) { S.want = S.day = want; S.month = want.slice(0, 7); }
    const m = S.month ||= (e => e && e.start && e.start > today() ? e.start : today())(coming(every())[0]).slice(0, 7), first = day(m + '-01'), off = (first.getDay() + 6) % 7, n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const civ = S.tipo === 'feste' ? [] : civils(S.scope.startsWith('paese-') ? S.scope.slice(6) : S.scope.startsWith('meta-') ? S.terr[S.scope.slice(5)].cc : '').filter(v => v.d.startsWith(m)), evs = S.tipo === 'civili' ? [] : dated(pool(S.scope).flatMap(all)), on = d => evs.filter(e => e.start <= d && e.end >= d && e.state !== 'annullata' && (!e.days || e.days.includes(day(d).getDay())) && Motore.hoursOn(e, d).state !== 'chiuso'), shut = d => evs.filter(e => Motore.hoursOn(e, d).state === 'chiuso'), sel = S.day?.startsWith(m) ? S.day : null;
    const list = sel ? on(sel) : evs.filter(e => e.start.slice(0, 7) <= m && e.end.slice(0, 7) >= m).sort((a, b) => a.start.localeCompare(b.start));
    return `<div class="wrap pad"><h1>Calendario</h1><label for="calscope">Dove</label><select id="calscope">${scopeOptions()}</select><label for="caltipo">Tipo</label><select id="caltipo">${options([['tutto', 'Feste e festività civili'], ['feste', 'Solo sagre, feste e tradizioni'], ['civili', 'Solo festività civili']], S.tipo)}</select><div class="months"><button data-month="-1" id="mprev" aria-label="Mese precedente">‹</button><h2>${fmt(m + '-01', { month: 'long', year: 'numeric' })}</h2><button data-month="1" id="mnext" aria-label="Mese successivo">›</button></div><label for="calmese">Vai a un mese</label><select id="calmese">${options(calMonths(), m)}</select>
      <div class="cal">${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map(x => `<b>${x}</b>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: n }, (_, i) => { const d = `${m}-${String(i + 1).padStart(2, '0')}`, l = on(d); return `<button data-day="${d}" id="d-${d}" class="${d === today() ? 'today' : ''}" aria-pressed="${sel === d}" aria-label="${fmt(d, { day: 'numeric', month: 'long' })}, ${groups(l).length} eventi${civ.some(v => v.d === d) ? ', festività civile' : ''}">${i + 1}<span class="dots">${once(l).slice(0, 4).map(e => `<i class="k-${trad(e).kind}"></i>`).join('')}${civ.some(v => v.d === d) ? '<i class="k-civile"></i>' : ''}</span></button>`; }).join('')}</div>
      <p class="legend"><i class="k-sagra"></i>Sagre <i class="k-religiosa"></i>Feste religiose <i class="k-tradizione"></i>Tradizioni <i class="k-mercatino"></i>Mercatini <i class="k-civile"></i>Festività civili</p><section><h2>${sel ? fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Nel mese'}</h2>${S.tipo === 'civili' ? '' : `<div class="grid">${groups(list).map(g => { const e = g[0]; if (g.length > 1) return `<div>${card(e)}<ul class="mini" data-dates="${e.trad}">${g.map(y => `<li><a href="#e-${y.id}"><b>${esc(short(y))}</b> ${esc([y.stop, y.time && Motore.clock(y.time)].filter(Boolean).join(', '))}</a></li>`).join('')}</ul></div>`; const z = sel && e.sessions ? inOrder(e.sessions.filter(y => y.date === sel)) : []; return z.length ? `<div>${card(e)}${e.change?.set && 'time' in e.change.set ? `<p class="dayhour">Nuovo orario: ${esc(timeText(e))}</p>` : ''}<ul class="mini" data-dayapps="${e.id}">${z.map(y => `<li><a href="#e-${e.id}-${y.id}"><b>${esc(y.time ? Motore.clock(y.time) : 'Orario non indicato')}</b> ${esc(y.title)}</a></li>`).join('')}</ul></div>` : sel && (e.hours || Motore.missing(e)) ? `<div>${card(e)}<p class="dayhour" data-dayhour="${e.id}">${esc(e.hours ? dayText(e, sel) : Motore.missing(e))}</p></div>` : card(e); }).join('') || '<p class="empty">Nessun evento in archivio per questo periodo. Le feste senza programma non compaiono nel calendario.</p>'}</div>`}${(l => l.length ? `<h3 style="margin-top:26px">Festività civili</h3>${civilList(l)}` : S.tipo === 'civili' ? '<p class="empty">Nessuna festività con fonte ufficiale letta in questo periodo.</p>' : '')(sel ? civ.filter(v => v.d === sel) : civ)}${S.tipo === 'feste' ? '' : `<p class="note" id="civcover">Festività civili 2027 lette su fonti ufficiali in ${new Set(civils().map(v => v.cc)).size} Paesi o aree su ${S.civilAreas}. Gli altri sono in verifica.</p>`}${sel && shut(sel).length ? `<h3 style="margin-top:22px">Chiusi questo giorno</h3><ul id="shut">${shut(sel).map(e => `<li><a href="#e-${e.id}">${esc(e.title)}</a></li>`).join('')}</ul>` : ''}</section></div>`;
  },
  salvate() {
    const l = savedItems(S.saved), url = `${URL_APP}/#lista-${[...l.events, ...l.places].map(x => x.id).join('--')}`;
    const text = `Il mio weekend nei borghi\n${l.events.map(e => `\n${e.title} (${city(e)})\n${span(e)}, ${timeText(e)}\n${STATI[e.state][0]}`).join('\n')}${l.places.length ? '\n\nLuoghi: ' + l.places.map(p => p.name).join('; ') : ''}\n\nLista con orari aggiornati:\n${url}`;
    return `<div class="wrap pad"><h1>Il mio weekend nei borghi</h1>${savedList(l) || '<p class="empty">Tocca il cuore su una festa per metterla qui. Poi mandi la lista a chi viene con te.</p>'}${l.events.length || l.places.length ? `<div class="row"><a class="btn" id="walist" target="_blank" rel="noopener" href="${waLink(text)}">Manda su WhatsApp</a><button class="btn alt" id="copylist" data-copy="${esc(text)}">Copia la lista</button></div>` : '<div class="row"><a class="btn" href="#cerca">Trova una festa</a></div>'}</div>`;
  },
  lista(ids) {
    const l = savedItems(ids), missing = [...l.events, ...l.places].filter(x => !S.saved.includes(x.id)).map(x => x.id);
    return `<div class="wrap pad"><h1>Un weekend nei borghi</h1><p class="lead">Lista ricevuta. Date e orari sono quelli aggiornati.</p>${savedList(l) || '<p class="empty">Questa lista non contiene più elementi disponibili.</p>'}${missing.length ? `<div class="row"><button class="btn" id="savelist" data-savelist="${esc(missing.join('--'))}">Aggiungi alle mie</button></div>` : ''}</div>`;
  },
  partecipa(e) {
    const x = trad(e), host = e.host || x.host, off = ['annullata', 'conclusa'].includes(e.state);
    if (off) return `<div class="wrap" style="padding-top:12px"><a class="back" href="#e-${e.id}">‹ Torna alla scheda</a><h1>${e.state === 'annullata' ? 'Questa edizione è annullata' : 'Questa edizione è conclusa'}</h1><div class="row"><a class="btn" href="#cerca">Trova un’altra festa</a></div></div>`;
    const sure = ['confermata', 'spostata'].includes(e.state);
    return `<div class="wrap" style="padding-top:12px"><a class="back" href="#e-${e.id}">‹ Torna alla scheda</a><h1>Come partecipare</h1><p style="margin-top:8px">${esc(e.title)}</p><ol class="steps">
      <li><h2>Controlla la data</h2><p>${badge(e.state)}</p><p><strong>${esc(span(e))}</strong></p><p>${sure ? esc(e.statusWhy) : 'Aspetta la conferma prima di prenotare viaggio o alloggio. ' + esc(e.statusWhy)}</p>${host.contact ? `<p>Chiedi a ${esc(host.name)}: ${esc(host.contact)}</p>` : `<p>Chi organizza: ${esc(host.name)}. Nessun recapito verificato.</p>`}</li>
      <li><h2>Prevedi il costo</h2><p><strong>${esc(e.price.text)}</strong></p>${e.price.url ? `<a class="btn" id="tickets" target="_blank" rel="noopener" href="${esc(e.price.url)}">Biglietti dall’organizzatore</a>` : '<p>Mammuth non vende biglietti e non prende prenotazioni.</p>'}</li>
      <li><h2>Arriva sul posto</h2><p><strong>${esc(timeText(e))}</strong>${e.timeNote && !(e.change?.set && 'time' in e.change.set) ? '. ' + esc(e.timeNote) : ''}</p><p>${esc(where(e))}</p>${e.info.map(i => `<p>${esc(i)}</p>`).join('')}<a class="btn alt" target="_blank" rel="noopener" href="${esc(eventMaps(e))}">Indicazioni</a></li>
      <li><h2>Porta qualcuno</h2><p>Il messaggio contiene luogo, orario, stato e istruzioni.</p><div class="row"><a class="btn" target="_blank" rel="noopener" href="${waLink(invite(e))}">Invita su WhatsApp</a><button class="btn alt" id="copy" data-copy="${esc(invite(e))}">Copia invito</button><a class="btn alt" id="gcal" target="_blank" rel="noopener" href="${esc(calendarLink(e))}">Aggiungi a Google Calendar</a></div></li></ol></div>`;
  },
  segnala(e) {
    const d = S.draft?.id === e.id ? S.draft : (S.draft = { id: e.id, type: e.start ? 'orario' : 'programma', pos: '', time: '', date: '', spot: e.start ? '' : e.spot, note: '', src: '' });
    const types = !e.start ? [['programma', `Programma ${e.year}`]] : [['orario', 'Nuovo orario'], ['data', 'Rinviata'], ['luogo', 'Spostata di luogo'], ['annullata', 'Annullata']];
    return `<div class="wrap" style="padding-top:12px"><a class="back" href="#${page(e)}">‹ Torna alla scheda</a><h1>${e.start ? 'Cosa è cambiato?' : 'Hai il programma?'}</h1><p style="margin-top:8px">${esc(e.title)}</p>
      <div class="chips">${types.map(([k, l]) => `<button data-type="${k}" id="type-${k}" aria-pressed="${d.type === k}">${l}</button>`).join('')}</div>
      <form id="report">${d.type === 'programma' ? `<label for="date">Giorno</label><input id="date" type="date" required min="${today()}" value="${esc(d.date)}"><label for="time">Orario di inizio</label><input id="time" type="time" required value="${esc(d.time)}"><label for="spot">Luogo</label><input id="spot" required maxlength="80" value="${esc(d.spot)}">` : ''}${d.type === 'orario' ? `<label for="time">Nuovo orario</label><input id="time" type="time" required value="${esc(d.time)}">` : ''}${d.type === 'data' ? `<label for="date">Nuova data di inizio</label><input id="date" type="date" required min="${today()}" value="${esc(d.date)}">` : ''}${d.type === 'luogo' ? `<label for="spot">Nuovo luogo</label><input id="spot" required maxlength="80" placeholder="Per esempio: Loggia dei Mercanti" value="${esc(d.spot)}">` : ''}
      <label for="src">Da chi lo sai?</label><select id="src" required><option value="">Scegli</option>${['Organizzatore, di persona', 'Organizzatore, al telefono', 'Cartello sul posto', 'Pagina ufficiale'].map(o => `<option${d.src === o ? ' selected' : ''}>${o}</option>`).join('')}</select>
      <label for="pos">Dove ti trovi?</label><select id="pos">${options([['', 'Non sono sul posto'], ...Object.values(e.terr.places).map(p => [p.name, p.name])], d.pos)}</select>
      <label for="note">Nota breve</label><textarea id="note" maxlength="240" placeholder="Cosa hai visto o sentito">${esc(d.note)}</textarea>
      ${S.canUpload ? '<label for="photo">Foto del cartello, facoltativa</label><input id="photo" type="file" accept="image/*">' : ''}
      <div class="row"><button class="btn" id="send"${S.busy ? ' disabled' : ''}>Invia segnalazione</button></div><p class="note">Si apre WhatsApp con il testo pronto: lo invii tu. Non inserire dati personali.</p></form></div>`;
  },
  /* ---- la pagina unica dell'evento: tutte le date dentro, una sola immagine. L'indirizzo di ogni edizione apre qui la sua data. ---- */
  festa({ t, x, key, e: asked }) {
    const eds = all(t).filter(e => e.trad === x.id), soon = coming(eds), e = asked || eventsOf(eds)[0], host = e?.host || x.host, tc = S.changes[key];
    const datesUp = eds.filter(y => y.start && y.state !== 'conclusa').sort(byDate), waits = eds.filter(y => !y.start && y.state !== 'conclusa'), gone = eds.filter(y => y.state === 'conclusa').sort((a, b) => b.start.localeCompare(a.start));
    const at = y => y.stop || (eds.some(z => z.stop) ? t.places[y.place].name.split(',')[0] : ''), when = y => y.start === y.end ? fmt(y.start, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : span(y);
    const dateRow = y => `<li><a href="#e-${y.id}" data-date="${y.id}"${y.id === e.id ? ' aria-current="true"' : ''}><strong>${esc(when(y))}</strong><span>${esc([at(y), y.time && Motore.clock(y.time), ['annullata', 'spostata'].includes(y.state) && STATI[y.state][0]].filter(Boolean).join(', '))}</span></a></li>`;
    const waitRow = Object.entries(waits.reduce((o, y) => ((o[y.year] ??= []).push(y), o), {})).map(([y, l]) => `<li class="wait-date"><strong>${y}, data da annunciare</strong><span>${l.map(z => `<a href="#e-${z.id}" data-date="${z.id}"${z.id === e.id ? ' aria-current="true"' : ''}>${esc(at(z) || x.usual)}</a>`).join('')}</span></li>`).join('');
    const names = [...new Set(Object.values(x.names || {}))].filter(n => n !== x.name), stopsAt = [...new Set(eds.filter(y => y.stop && t.places[y.place].wikidata || y.sub).map(y => y.place))];
    const own = new Set((e?.sources || []).map(z => z.url)), srcs = Object.values(Object.fromEntries([...(x.story || []).map(p => ({ ...p.src, says: 'Storia della tradizione' })), ...eds.flatMap(y => y.sources)].map(z => [z.url, z]))).filter(z => !own.has(z.url));
    const log = [...(tc?.history || []).map(h => ({ when: stamp(h.at), text: h.text, src: h.src })).reverse(), ...x.log.map(l => ({ when: fmt(l.date, { day: 'numeric', month: 'long', year: 'numeric' }), text: l.text, link: l.src })).reverse()];
    const similar = once(coming(every()).filter(y => y.terr.id !== t.id && trad(y).kind === x.kind)).slice(0, 6), pic = picture(t, x.id, { e, big: true }), over = !e || ['conclusa', 'annullata'].includes(e.state);
    return `${pic ? `<div class="shot">${pic}${e ? heart(e.id) : ''}</div>` : ''}<div class="wrap${pic ? '' : ' pad nophoto'}">${pic ? credit(t, x.id, e) : ''}${crumbs([['#mappa', 'Mondo'], [`#paese-${t.cc}`, country(t.cc).name], ...upCrumbs(t), [`#meta-${t.id}`, t.name]])}
      <div class="head"><div><p class="over">${KIND[x.kind]}${x.local && x.local !== x.name ? ' · ' + esc(x.local) : ''}</p><h1>${esc(x.name)}</h1></div>${!pic && e ? heart(e.id) : ''}</div><p class="lead">${esc(x.usual)}</p>
      ${eds.length ? `<section id="ledate"><h2>Date</h2><ul class="dates">${datesUp.map(dateRow).join('')}${waitRow}</ul>${gone.length ? `<details id="passate"${gone.some(y => y.id === e.id) ? ' open' : ''}><summary>Date passate, ${gone.length}</summary><ul class="dates">${gone.map(dateRow).join('')}</ul></details>` : ''}</section>` : ''}
      ${e ? scelta(e, x, at(e)) : ''}
      <section><h2>Perché vale la visita</h2><p class="why">${esc(x.why)}</p><p style="margin-top:10px">${esc(x.belongs)}</p></section>
      ${x.do.length ? `<section><h2>Cosa farai</h2><ul>${x.do.map(d => `<li>${esc(d)}</li>`).join('')}</ul></section>` : ''}
      ${x.join ? `<section id="join"><h2>Come si partecipa</h2><ul>${x.join.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>` : ''}
      ${stopsAt.length > 1 ? `<section><h2>Dove si festeggia</h2></section></div>${destMap(t, stopsAt)}<div class="wrap"><div class="chips">${stopsAt.map(k => `<a href="#luogo-${t.id}-${k}">${esc(t.places[k].name.split(',')[0])}</a>`).join('')}</div><p class="note">Posizioni approssimate, in gran parte da Wikidata (CC0).${stopsAt.some(k => !t.places[k].xy) ? ' ' + esc(stopsAt.filter(k => !t.places[k].xy).map(k => t.places[k].name).join(', ')) + ' non ha ancora una posizione verificata.' : ''} ${esc(t.mapSource)}</p>` : ''}
      ${x.story ? `<section><h2>La storia</h2>${x.story.map(p => `<p style="margin-top:10px">${esc(p.text)} <a class="ref" target="_blank" rel="noopener" href="${esc(p.src.url)}">${esc(p.src.name)}</a></p>`).join('')}</section>` : ''}
      <section><h2>${x.keep ? 'Chi la custodisce' : 'Chi ti accoglie'}</h2><dl class="facts">${(x.keep ? [['Chi', x.keep.who], ['Dove', x.keep.where], ['Come si tramanda', x.keep.how], ['Organizza', host.name]] : [['Chi', [host.name, host.who].filter(Boolean).join('. ')]]).map(([a, b]) => `<div><dt>${a}</dt><dd class="txt">${esc(b)}</dd></div>`).join('')}${host.contact ? `<div><dt>Contatto</dt><dd class="txt">${esc(host.contact)}</dd></div>` : ''}</dl><p class="note">Da ${esc(host.src)}</p></section>
      ${x.videos ? `<section id="video"><h2>Guarda la tradizione</h2>${x.videos.map(v => `<a class="video" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${v.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="m10 8 6 4-6 4z"/></svg><span><strong>${esc(v.title)}</strong><small>${esc(v.channel)} su YouTube</small><small>${esc(v.note)}</small></span></a>`).join('')}</section>` : ''}
      ${e ? community(e, eds) : ''}${around(t, x)}${x.toFind ? `<section id="tofind"><h2>Cosa stiamo ancora cercando</h2><ul>${x.toFind.map(i => `<li>${esc(i)}</li>`).join('')}</ul><div class="row"><a class="btn alt" href="#modifica-${key.slice(6)}">Racconta quello che sai</a></div></section>` : ''}
      ${belongs(x)}${srcs.length || x.conflicts ? `<section><h2>Fonti della tradizione e delle altre date</h2>${srcs.length ? `<details><summary>${count(srcs.length, 'fonte', 'fonti')}</summary>${srcList(srcs)}</details>` : ''}${clash(x.conflicts)}</section>` : ''}
      <section id="log"><h2>Come è cambiata questa pagina</h2><ol class="log">${log.map(l => `<li><small>${esc(l.when)}</small><p>${esc(l.text)}${l.src ? `. Fonte: ${source(l.src)}` : l.link ? `. Fonte: <a target="_blank" rel="noopener" href="${esc(l.link.url)}">${esc(l.link.name)}</a>` : ''}</p></li>`).join('')}</ol><div class="row"><a class="btn alt" id="edit" href="#modifica-${key.slice(6)}">Proponi una modifica</a></div></section>
      <section><h2>Identità</h2><p style="margin-top:8px">${names.length ? `Conosciuta anche come ${esc(names.slice(0, 6).join(', '))}. ` : ''}${x.wikidata ? `<a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/${x.wikidata}">Tradizione su Wikidata</a>. ` : 'La tradizione non è ancora collegata a Wikidata. '}${t.wikidata ? `<a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/${t.wikidata}">${esc(t.name)} su Wikidata</a>.` : ''}</p><p class="note">Testo originale di Mammuth. Nomi da Wikidata, CC0.</p></section>
      ${similar.length ? `<section><h2>${x.kind === 'mercatino' ? 'Altri' : 'Altre'} ${{ sagra: 'sagre', religiosa: 'feste religiose', tradizione: 'tradizioni', mercatino: 'mercatini di tradizione' }[x.kind]} nel mondo</h2>${rail(similar, card)}</section>` : ''}</div>
      ${e ? `<div class="cta"><div class="wrap"><div><strong>${e.start ? esc(priceShort(e)) : e.year}</strong><span>${e.start ? esc(short(e)) : 'Data da annunciare'}</span></div>${over ? (soon[0]?.start ? `<a class="btn" id="next" data-date="${soon[0].id}" href="#e-${soon[0].id}">Vai alla prossima</a>` : '<a class="btn" href="#cerca">Altre feste</a>') : e.start ? `<a class="btn" id="go" href="#partecipa-${e.id}">Come partecipare</a>` : `<a class="btn" id="go" href="#segnala-${e.id}">Hai il programma?</a>`}</div></div>` : ''}`;
  },
  modifica({ x, key }) {
    const d = S.draft?.id === key ? S.draft : (S.draft = { id: key, type: 'scheda', note: '', src: '' });
    return `<div class="wrap pad"><a class="back" href="#${key}">‹ Torna alla scheda</a><h1>Proponi una modifica</h1><p class="lead">${esc(x.name)}. Ogni modifica passa dalla redazione e resta nella cronologia.</p><form id="report">
      <label for="note">Cosa va aggiunto o corretto?</label><textarea id="note" required maxlength="240">${esc(d.note)}</textarea><label for="src">Da quale fonte?</label><input id="src" required maxlength="200" placeholder="Link, libro o persona del posto" value="${esc(d.src)}"><div class="row"><button class="btn" id="send">Invia modifica</button></div><p class="note">Si apre WhatsApp con il testo pronto: lo invii tu. Scrivi con parole tue. Non inserire dati personali.</p></form></div>`;
  },
  proponi() {
    const d = S.draft?.id === 'proposta' ? S.draft : (S.draft = { id: 'proposta', type: 'proposta', cc: S.proposeCc || 'it', title: '', date: '', spot: '', note: '', src: '', ruolo: S.proposeRole || 'visitatore' });
    return `<div class="wrap pad"><a class="back" href="#scopri">‹ Scopri</a><h1>Proponi una festa</h1><p class="lead">Solo sagre, feste religiose e tradizioni. Compare in Mammuth dopo la verifica della fonte.</p><form id="report">
      <label for="ruolo">Chi la propone?</label><select id="ruolo">${options(Object.entries(RUOLI), d.ruolo || 'visitatore')}</select><label for="cc">Nazione</label><select id="cc">${options(S.countries.map(c => [c.cc, c.name]), d.cc)}</select><label for="title">Come si chiama?</label><input id="title" required maxlength="80" value="${esc(d.title)}"><label for="spot">Dove si tiene?</label><input id="spot" required maxlength="80" value="${esc(d.spot)}">
      <label for="date">Data, se la conosci</label><input id="date" type="date" value="${esc(d.date)}"><label for="note">Perché merita una visita?</label><textarea id="note" required maxlength="240">${esc(d.note)}</textarea>
      <label for="src">Da dove arriva l’informazione?</label><input id="src" required maxlength="200" placeholder="Link, manifesto o associazione" value="${esc(d.src)}"><div class="row"><button class="btn" id="send">Invia proposta</button></div><p class="note">Si apre WhatsApp con il testo pronto: lo invii tu. Non inserire dati personali.</p></form></div>`;
  },
  verifica() {
    const l = S.reports.slice().sort((a, b) => b.at - a.at), todo = r => ['da verificare', 'riesame chiesto'].includes(r.status), open = l.filter(todo), done = l.filter(r => !todo(r));
    const card = (r, act) => { const prop = r.type === 'proposta', sch = r.type === 'scheda' && findCard(r.ed), e = sch ? null : findEd(r.ed), on = sch ? S.changes[r.ed]?.history?.some(h => h.report === r.id) : S.changes[r.ed]?.report === r.id; return e || prop || sch ? `<div class="rep"><h3>${esc(r.text)}</h3><p style="margin-top:6px">${prop ? `Proposta per ${esc(country(r.cc)?.name)}: ${esc(r.spot)}${r.value ? ', ' + esc(fmt(r.value, { day: 'numeric', month: 'long', year: 'numeric' })) : ''}` : sch ? `<a href="#${sch.key}">${esc(sch.x.name)}</a>` : `<a href="#${page(e)}">${esc(e.title)}</a>`}</p><p>Fonte: ${prop || sch ? source(r.src) : esc(r.src)}, ${stamp(r.at)}</p>${prop && RUOLI[r.ruolo] ? `<p>Proposta da: ${esc(RUOLI[r.ruolo])}${r.ruolo === 'visitatore' ? '' : ', dichiarato e da verificare'}</p>` : ''}${r.pos ? `<p>Posizione dichiarata: ${esc(r.pos)}</p>` : ''}${r.note ? `<p>«${esc(r.note)}»</p>` : ''}${/^[\w-]+$/.test(r.photo || '') ? `<img src="/_blob/${r.photo}" alt="Foto allegata">` : ''}${act ? (S.curator ? `${sentBox(r)}<label for="fs-${esc(r.id)}">Fonte controllata</label><input id="fs-${esc(r.id)}" maxlength="200" value="${esc(r.src)}"><div class="row"><button class="btn" data-ok="${esc(r.id)}">${prop ? 'Conferma e pubblica' : 'Conferma e aggiorna'}</button><button class="btn alt" data-no="${esc(r.id)}">Respingi</button></div>` : '<p class="note">Solo la redazione può confermare.</p>') : `<p><strong>${esc(r.status)}</strong></p>${appealBox(r)}${S.curator && r.status === 'confermata' && on ? `<div class="row"><button class="btn alt" data-undo="${esc(r.ed)}" data-rep="${esc(r.id)}">${prop ? 'Togli dalla home' : 'Ripristina i dati di partenza'}</button></div>` : ''}`}</div>` : ''; };
    return `<div class="wrap" style="padding-top:22px"><h1>Segnalazioni</h1><p style="margin-top:8px">${syncLine()}</p><section><h2>Da verificare</h2>${open.map(r => card(r, true)).join('') || '<p class="empty">Nessuna segnalazione in attesa. Aprine una dalla scheda di un evento.</p>'}</section>${done.length ? `<section><h2>Già valutate</h2>${done.map(r => card(r)).join('')}</section>` : ''}</div>`;
  }
};

/* ---- disegno e percorso ---- */
const route = () => {
  const raw = decodeURIComponent(location.hash.slice(1)) || 'scopri', h = S.rinvii[raw] || raw, rv = h.match(/^revisiona-(.+)~(r[a-z0-9]+)$/), m = h.match(/^(e|segnala|chiedi|consiglio|partecipa|paese|meta|tema|terra)-(.+)$/), pl = h.match(/^luogo-([a-z0-9]+)-([a-z0-9]+)$/);
  if (rv) return { v: 'revisiona', arg: { uid: rv[1], id: rv[2] } };
  if (/^calendario-\d{4}-\d{2}-\d{2}$/.test(h)) return { v: 'calendario', arg: h.slice(11) };
  if (/^atlante-[A-Z]{2}$/.test(h)) return { v: 'area', arg: h.slice(8) };
  const br = boardRoute(h); if (br) return br;
  if (h.startsWith('lista-')) return { v: 'lista', arg: h.slice(6).split('--') };
  const fc = findCard(h), mod = h.startsWith('modifica-') && findCard('festa-' + h.slice(9));
  if (fc) return { v: 'festa', arg: fc, ed: { id: h } };
  if (mod) return { v: 'modifica', arg: mod };
  if (pl && S.terr[pl[1]]?.places[pl[2]]) return { v: 'luogo', arg: { t: S.terr[pl[1]], key: pl[2] } };
  if (m) {
    const [, k, id] = m, pk = ['e', 'segnala', 'chiedi', 'consiglio', 'partecipa'].includes(k) && splitRef(id), arg = pk ? (k === 'e' && !S.pick && (S.pick = pk.z.id), pk.e) : k === 'paese' ? country(id) : k === 'terra' ? S.terre[id] : k === 'meta' ? S.terr[id] : k === 'tema' ? S.themes.find(x => x.id === id) : findEd(id);
    if (arg && (k === 'e' || k === 'partecipa' && !arg.start)) return { v: 'festa', arg: { ...findCard(cardOf(arg.terr, arg.trad)), e: arg }, ed: arg };
    if (arg) return { v: k, arg, ed: ['segnala', 'partecipa'].includes(k) ? arg : null };
  }
  return { v: ['scopri', 'cerca', 'mappa', 'calendario', 'salvate', 'sentinelle', 'proponi', 'verifica', 'locandina', 'atlante'].includes(h) ? h : h === 'weekend' ? 'salvate' : 'scopri' };
};
const ICON = { scopri: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', cerca: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>', mappa: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17-5-5-5-12 0-17z"/>', calendario: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', salvate: '<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>' };
const PARENT = { atlante: 'scopri', area: 'scopri', locandina: 'scopri', revisiona: 'scopri', festa: 'cerca', modifica: 'cerca', paese: 'mappa', meta: 'mappa', terra: 'mappa', luogo: 'mappa', tema: 'scopri', lista: 'salvate', raccolta: 'salvate', raccogli: 'salvate', chiedi: 'cerca', consiglio: 'cerca', sentinelle: 'scopri', partecipa: 'cerca' };
let draw = function (top) {
  const { v, arg } = route(), at = PARENT[v] || v;
  $('tabs').innerHTML = Object.keys(ICON).map(k => `<a href="#${k}"${at === k ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${k[0].toUpperCase() + k.slice(1)}</a>`).join('');
  document.body.dataset.view = v;
  shown.clear(); $('view').innerHTML = V[v](arg);
  if (top) { scrollTo(0, 0); $('view').classList.remove('enter'); void $('view').offsetWidth; $('view').classList.add('enter'); }
};
let tt; const toast = m => { $('toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('toast').textContent = '', 4500); };
const refresh = () => { const v = route().v; if (!['segnala', 'chiedi', 'consiglio', 'cerca', 'proponi', 'modifica', 'locandina', 'raccogli'].includes(v) && document.activeElement?.id !== 'pref' && !(['atlante', 'area'].includes(v) && document.querySelector('#areas, [data-voce]')) && !(v === 'revisiona' && document.querySelector('#view form')) && !(['verifica', 'sentinelle'].includes(v) && document.activeElement?.closest?.('#view') && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) && document.activeElement?.id !== 'q0') { const y = scrollY; draw(); scrollTo(0, y); } };

/* ---- stato condiviso ---- */
// Ogni invio sta nella casella privata di chi lo manda: la leggono solo il mittente e la redazione. Solo la redazione scrive ciò che è pubblico.
const localPut = () => { store.set('changes', S.changes); store.set('eds', S.eds); store.set('inbox', S.inbox); spread(); refresh(); };
const spread = () => { S.reports = Object.entries(S.inbox).flatMap(([uid, d]) => Object.entries(d.items || {}).map(([id, r]) => ({ ...r, id, uid }))); };
const recent = uid => Object.values(S.inbox[uid]?.items || {}).filter(r => r.held && r.at > Date.now() - 864e5).length;
const backend = {
  async addReport(r) {
    if (!S.uid) throw Error('sola lettura');
    const { id, ...body } = r, ref = S.db?.doc('invii/' + S.uid);
    if (!S.db) { (S.inbox[S.uid] ??= { items: {} }).items[id] = body; return localPut(); }
    if (!(await ref.get()).exists) await ref.set({ items: { [id]: body } }); else await ref.update({ items: { [id]: body } });
    const back = (await ref.get()).data()?.items?.[id]; if (!back) throw Error('non riletto'); return back;
  },
  async patch(uid, id, p) { if (S.db) await S.db.doc('invii/' + uid).update({ items: { [id]: p } }); else { Object.assign(S.inbox[uid].items[id], p); localPut(); } },
  async setReport(id, status) { const r = S.reports.find(x => x.id === id); await backend.patch(r.uid, id, { status }); },
  async setChange(ed, c) { if (S.db) await S.db.doc('changes/' + ed).set(c); else { S.changes[ed] = c; localPut(); } },
  async clearChange(ed) { if (S.db) await S.db.doc('changes/' + ed).delete(); else { delete S.changes[ed]; localPut(); } },
  // Una scrittura alla volta per edizione: prenota, rilegge, controlla la versione, scrive, rilegge.
  async setEdition(id, expected, make) {
    if (!S.db) { const cur = S.eds[id]; if ((cur?.version || 0) !== expected) throw Error('versione'); S.eds[id] = make(cur); localPut(); return S.eds[id]; }
    const lock = await S.db.doc('blocchi/' + id).acquire({ holder: S.uid + Math.random().toString(36).slice(2, 7), ttlMs: 5000 }); if (!lock.acquired) throw Error('versione');
    const ref = S.db.doc('edizioni/' + id), cur = (await ref.get()).data(); if ((cur?.version || 0) !== expected) throw Error('versione');
    await ref.set(make(cur)); return (await ref.get()).data();
  }
};
async function connect() {
  const goLocal = () => { S.sync = 'locale'; S.curator = true; S.uid = 'locale'; S.changes = store.get('changes', {}); S.eds = store.get('eds', {}); S.inbox = store.get('inbox', {}); spread(); refresh(); };
  const db = await window.claude?.use?.('db').catch(() => null);
  if (!db) return goLocal();
  S.db = db;
  const [user, assets] = await Promise.all(['user', 'assets'].map(n => window.claude.use(n).catch(() => null)));
  S.assets = assets; S.canUpload = !!assets; S.curator = (await user?.canEdit?.().catch(() => false)) ?? false; S.uid = await user?.id?.().catch(() => null) ?? null;
  const slow = setTimeout(() => { if (S.sync === 'attesa') toast('Lo stato condiviso non risponde ancora. Vedi i dati di partenza.'); }, 10000);
  let first = true;
  db.collection('changes').onSnapshot(s => {
    clearTimeout(slow); const old = S.changes; S.changes = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); S.sync = 'attivo';
    const r = route(); if (!first && r.ed && JSON.stringify(old[r.ed.id]) !== JSON.stringify(S.changes[r.ed.id])) toast(S.changes[r.ed.id] ? 'Scheda aggiornata: ' + S.changes[r.ed.id].text : 'Scheda tornata ai dati di partenza.');
    first = false; refresh();
  }, () => { clearTimeout(slow); toast('Stato condiviso interrotto. I dati potrebbero non essere aggiornati.'); });
  db.collection('edizioni').onSnapshot(s => { S.eds = Object.fromEntries(s.docs.map(d => [d.id, { ...d.data(), id: d.id }])); refresh(); }, () => {});
  // I lotti importati: la copia nel database prevale su quella dei file, a parità di codice.
  db.collection('lotti').onSnapshot(s => { s.docs.forEach(d => { const x = d.data(); Object.assign(S.terre, x.luoghi || {}); (x.schede || []).forEach(t => { S.terr[t.id] = t; }); }); refresh(); }, () => {});
  db.collection('civili').onSnapshot(s => { S.civili = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); refresh(); }, () => {});
  boardsLive(db); communityLive(db);
  const box = s => { S.inbox = Object.fromEntries((s.docs || (s.exists ? [s] : [])).map(d => [d.id, d.data()])); spread(); refresh(); };
  if (S.curator) db.collection('invii').onSnapshot(box, () => {}); else if (S.uid) db.doc('invii/' + S.uid).onSnapshot(box, () => {});
}

/* ---- azioni ---- */
const heldAs = m => m.outcome === 'passa' ? { status: 'da verificare' } : { status: m.outcome, held: { outcome: m.outcome, reason: m.reason, language: m.language } };
const modNote = (form, m) => { form.querySelector('.mod')?.remove(); form.insertAdjacentHTML('beforeend', `<div class="alert mod" role="alert" tabindex="-1"><p><strong>Non ancora inviato</strong></p><p>${esc(m.message)}</p></div>`); form.querySelector('.mod').focus(); };
const reportText = (d, e) => d.type === 'programma' ? `Programma ${e.year}: ${fmt(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}, ore ${d.time}` : d.type === 'orario' ? `Nuovo orario ${d.time}, era ${e.time || 'non pubblicato'}` : d.type === 'data' ? `Rinviata a ${fmt(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}` : d.type === 'luogo' ? `Spostata: ${d.spot}` : 'Annullata';
async function confirmReport(id, src) {
  const r0 = S.reports.find(x => x.id === id), r = { ...r0, src: src || r0.src };
  if (r.type === 'proposta') {
    await backend.setChange(r.ed, { proposal: true, cc: r.cc, title: r.text, date: r.value, spot: r.spot, why: r.note, src: r.src, at: Date.now(), report: id });
    return backend.setReport(id, 'confermata');
  }
  if (r.type === 'scheda') {
    const prev = S.changes[r.ed], one = { at: Date.now(), text: r.note, src: r.src, report: id };
    await backend.setChange(r.ed, { card: true, at: one.at, text: 'Integrazione alla scheda', src: r.src, report: id, history: [...(prev?.history || []), one].slice(-20) });
    return backend.setReport(id, 'confermata');
  }
  const e = findEd(r.ed), prev = S.changes[r.ed], set = { ...(prev?.set || {}) }; let state = prev?.state || null;
  if (r.type === 'programma') { Object.assign(set, { start: r.value, end: r.value, time: r.time, spot: r.spot, statusWhy: `Programma verificato dalla redazione. Fonte: ${r.src}.` }); state = 'confermata'; }
  if (r.type === 'orario') { set.time = r.value; set.hours = null; }
  if (r.type === 'data') { const len = Math.round((day(e.end) - day(e.start)) / 864e5); set.start = r.value; set.end = addDays(r.value, len); state = 'spostata'; }
  if (r.type === 'luogo') { set.spot = r.value; state = 'spostata'; }
  if (r.type === 'annullata') state = 'annullata';
  const at = Date.now();
  await backend.setChange(r.ed, { set, state, text: r.text, src: r.src, at, report: id, history: [...(prev?.history || []), { at, text: r.text, src: r.src, report: id }].slice(-20) });
  await backend.setReport(id, 'confermata'); if (S.db && S.coda[id]) await S.db.doc('coda/' + id).delete();
}
const act = async (b, f, ok) => { if (S.busy) return; S.busy = true; b.disabled = true; try { await f(); if (ok) toast(ok); } catch { toast('Operazione non riuscita. Controlla la connessione e riprova.'); } finally { S.busy = false; b.disabled = false; } };

// Da tastiera, la scheda attiva di una fila entra tutta nello schermo.
document.addEventListener('focusin', ev => { if (ev.target.matches?.(':focus-visible') && ev.target.closest('.rail')) ev.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
document.addEventListener('click', ev => {
  const dt = ev.target.closest('a[data-date]'); if (dt && !ev.metaKey && !ev.ctrlKey) { ev.preventDefault(); lastCard = cardKey(); location.replace(dt.getAttribute('href')); return; }
  const b = ev.target.closest('button, [data-vista]'); if (!b) return; const d = b.dataset;
  if (d.kindchip) { S.kind = d.kindchip; document.querySelectorAll('[data-kindchip]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('results').innerHTML = results(); }
  else if (d.next) { const n = S.more[d.next] || PAGE; S.more[d.next] = n + PAGE; $('results').innerHTML = results(true); $('grid-' + d.next).children[n]?.querySelector('a')?.focus({ preventScroll: true }); }
  else if (d.flag) { S[d.flag] = !S[d.flag]; b.setAttribute('aria-pressed', S[d.flag]); $('results').innerHTML = results(); }
  else if (d.kind) { Object.assign(S, { kind: d.kind, q: '', when: 'sempre', scope: 'mondo', free: false, sure: false, faith: '', cal: '' }); location.hash = 'cerca'; }
  else if (d.propose) { S.proposeRole = d.ruolo; S.proposeCc = d.propose; S.draft = null; location.hash = 'proponi'; }
  else if (d.mappa) { delete MAPS[d.mappa]; draw(); }
  else if (d.clear) { Object.assign(S, { q: '', when: 'sempre', kind: 'tutte', scope: 'mondo', free: false, sure: false, faith: '', cal: '' }); draw(); }
  else if (d.savelist) { S.saved = [...new Set([...S.saved, ...d.savelist.split('--')])]; store.set('saved', S.saved); location.hash = 'salvate'; toast('Lista aggiunta alle tue.'); }
  else if (d.vista) { ev.preventDefault(); S.box = d.vista.split(',').map(Number); refresh(); $('zout')?.focus({ preventScroll: true }); }
  else if (d.zoom) { const [W, H] = S.dim, o = S.box || [0, 0, W, H], w = Math.max(W * .15, Math.min(W, o[2] * d.zoom)), h = w * H / W, c = [o[0] + o[2] / 2, o[1] + o[3] / 2], f = !S.box && route().v === 'mappa' ? [490, 190] : c; S.box = [Math.max(0, Math.min(W - w, f[0] - w / 2)), Math.max(0, Math.min(H - h, f[1] - h / 2)), w, h]; refresh(); }
  else if (d.month) { const x = day(S.month + '-01'); x.setMonth(x.getMonth() + +d.month); S.month = iso(x).slice(0, 7); S.day = null; draw(); }
  else if (d.day) { S.day = S.day === d.day ? null : d.day; refresh(); }
  else if (d.pd) { S.pd = d.pd; S.pick = d.app || null; refresh(); if (d.app) toPick(); }
  else if (d.em) { S.em = d.em; S.ed = null; refresh(); }
  else if (d.eday) { S.ed = d.eday; S.em = d.eday.slice(0, 7); refresh(); }
  else if (d.save) { const on = !S.saved.includes(d.save); S.saved = on ? [...S.saved, d.save] : S.saved.filter(x => x !== d.save); store.set('saved', S.saved); if (b.classList.contains('heart') && route().v !== 'salvate') document.querySelectorAll(`[data-save="${d.save}"]`).forEach(x => x.setAttribute('aria-pressed', on)); else draw(); toast(on ? 'Salvata su questo dispositivo.' : 'Tolta dalle salvate.'); }
  else if (d.copy) navigator.clipboard.writeText(d.copy).then(() => toast('Copiato.'), () => toast('Copia non riuscita: usa WhatsApp.'));
  else if (d.type) { S.draft.type = d.type; draw(); }
  else if (d.ok) { const f = $('fs-' + d.ok), src = f?.value.trim(); if (f && !src) { toast('Indica la fonte che hai controllato.'); return f.focus(); } act(b, () => confirmReport(d.ok, src), 'Confermato e aggiornato per tutti.'); }
  else if (d.no) act(b, async () => { await backend.setReport(d.no, 'respinta'); if (S.db && S.coda[d.no]) await S.db.doc('coda/' + d.no).delete(); }, 'Segnalazione respinta. La scheda non cambia.');
  else if (d.undo) act(b, async () => { const c = S.changes[d.undo], rep = c?.card ? d.rep : c?.report, left = c?.card ? c.history.filter(h => h.report !== rep) : []; await (left.length ? backend.setChange(d.undo, { ...c, history: left }) : backend.clearChange(d.undo)); if (rep) await backend.setReport(rep, 'annullata dalla redazione'); }, 'Dati di partenza ripristinati.');
});
document.addEventListener('input', ev => {
  const { id, value } = ev.target;
  if (id === 'q0') $('sugg').innerHTML = suggestions(value);
  else if (id === 'q') { S.q = value; $('results').innerHTML = results(); }
  else if (id === 'onday') { S.date = value; $('results').innerHTML = results(); }
  else if (S.draft && ['cc', 'title', 'pos', 'time', 'date', 'spot', 'note', 'src', 'ruolo'].includes(id)) S.draft[id] = value;
});
document.addEventListener('change', ev => {
  const { id, value } = ev.target;
  if (id === 'calmese') { S.month = value; S.day = null; draw(); return; }
  if (id === 'calscope' || id === 'caltipo') { S[id === 'calscope' ? 'scope' : 'tipo'] = value; draw(); return; }
  const key = { where: 'scope', when: 'when', order: 'order', faith: 'faith', cal: 'cal' }[id]; if (!key) return;
  S[key] = value; $('datebox').hidden = S.when !== 'data'; $('results').innerHTML = results();
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id === 'find') { const i = ev.target.querySelector('input'); S.q = i.value; if (i.id === 'q0') { Object.assign(S, { when: $('when0').value, kind: 'tutte', scope: 'mondo', free: false, sure: false, faith: '', cal: '' }); location.hash = 'cerca'; } else i.blur(); return; }
  if (ev.target.id !== 'report') return;
  const d = S.draft, prop = d.type === 'proposta', edit = d.type === 'scheda', e = edit ? null : findEd(d.id), id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), file = $('photo')?.files[0];
  const mod = Motore.moderate([d.title, d.spot, d.note, d.src].filter(Boolean).join('\n'), { recent: recent(S.uid) });
  if (mod.outcome === 'da correggere' || mod.reason === 'ripetuto') { modNote(ev.target, mod); return; }
  act($('send'), async () => {
    const photo = file ? (await S.assets.upload(toBlob(await shrink(file)))).id : null; // la copia non porta con sé posizione e altri dati della foto
    await backend.addReport(edit ? { id, ed: d.id, type: 'scheda', value: '', text: 'Modifica alla scheda: ' + findCard(d.id).x.name, src: d.src.trim(), note: d.note.trim(), photo: null, ...heldAs(mod), at: Date.now() } : prop ? { id, ed: 'proposta-' + id, cc: d.cc, type: 'proposta', ruolo: d.ruolo || 'visitatore', value: d.date, text: d.title.trim(), spot: d.spot.trim(), src: d.src.trim(), note: d.note.trim(), photo: null, ...heldAs(mod), at: Date.now() } : { id, ed: d.id, pos: d.pos, type: d.type, ...(d.type === 'programma' && { time: d.time, spot: d.spot.trim() }), value: { programma: d.date, orario: d.time, data: d.date, luogo: d.spot.trim(), annullata: '' }[d.type], text: reportText(d, e), src: d.src, note: d.note.trim(), photo, ...heldAs(mod), at: Date.now() });
    S.draft = null; location.hash = 'verifica';
  }, prop ? 'Proposta inviata. Sarà visibile dopo la verifica.' : 'Segnalazione inviata. La scheda non cambia finché non viene verificata.');
});
const toPick = () => { if (S.pick && route().v === 'festa') { const el = $('app-' + S.pick); if (el) { el.scrollIntoView({ block: 'center' }); } } };
// Cambiare data non apre un'altra pagina: resta il punto di lettura e il tasto Indietro esce dall'evento.
let lastCard = '';
const cardKey = () => { const r = route(); return r.v === 'festa' ? r.arg.key : ''; };
addEventListener('hashchange', () => { const k = cardKey(), same = k && k === lastCard; lastCard = k; S.box = null; S.ed = S.em = S.pd = S.pick = S.want = null; draw(!same); if (same && !S.pick) $('scelta')?.scrollIntoView({ block: 'start' }); toPick(); });

const load = async path => { const r = await fetch(path, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw Error(path); return r.json(); };
const WAIT = $('view').innerHTML;
async function start(saved) {
  if (saved?.draft) S.draft = saved.draft;
  try {
    const [idx, world, photos, civ, terre, list] = await Promise.all(['indice', 'mondo', 'foto', 'civili', 'territori', 'tutte'].map(f => load(`/mammuth/data/${f}.json`)));
    Object.assign(S, { countries: idx.countries, themes: idx.themes, rinvii: idx.rinvii || {}, world, photos, civil: civ.voci, civilAreas: civ.aree, cover: idx.cover });
    list.forEach(t => { S.terr[t.id] = t; }); S.terre = terre;
    draw(); toPick(); connect();
  } catch {
    $('view').innerHTML = '<div class="wrap empty"><h1>Gli eventi non si caricano</h1><p style="margin-top:10px">Controlla la connessione e riprova. Le feste salvate restano su questo dispositivo.</p><div class="row"><button class="btn" id="retry">Riprova</button></div></div>';
    $('retry').onclick = () => { $('view').innerHTML = WAIT; start(saved); };
  }
}
window.claude?.hot?.snapshot?.(() => ({ draft: S.draft }));
const avvio = () => { if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data); };
// Si parte quando sono arrivati anche i file che seguono: su rete lenta la community poteva mancare.
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', avvio, { once: true }); else avvio();
