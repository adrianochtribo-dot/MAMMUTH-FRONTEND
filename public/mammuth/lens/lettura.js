/* Dal testo letto alla struttura chiesta ai motori (schema-motore 1.0.1). Serve ai motori che leggono solo testo, come Tesseract.
   Regola di fondo: qui si riconosce ciò che è stampato. Ciò che manca resta null. */
const Lettura = (() => {
  const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/[–—]/g, '-');
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const GG = { lunedi: 'MO', martedi: 'TU', mercoledi: 'WE', giovedi: 'TH', venerdi: 'FR', sabato: 'SA', sabati: 'SA', domenica: 'SU', domeniche: 'SU' }, GD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const M = MESI.join('|'), G = Object.keys(GG).join('|'), pad = n => String(n).padStart(2, '0');
  const iso = (y, m, d) => { if (!y) return null; const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null; };
  const giorno = s => GD[new Date(s + 'T12:00Z').getUTCDay()], piu = (s, n) => new Date(Date.parse(s + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);

  // Dall'alto in basso; i pezzi della stessa riga da sinistra a destra, anche se la foto è un po' storta.
  const inRiga = l => { const cy = b => b.box.y + b.box.h / 2, file = []; for (const b of [...l].sort((p, q) => cy(p) - cy(q))) { const u = file.at(-1), a = u?.at(-1); if (a && cy(b) - cy(a) < Math.min(a.box.h, b.box.h) * .5 && u.every(o => o.box.x + o.box.w <= b.box.x + .01 || b.box.x + b.box.w <= o.box.x + .01)) u.push(b); else file.push([b]); } return file.flatMap(f => f.sort((p, q) => p.box.x - q.box.x)); };
  // Unisce due letture della stessa foto, scarta i segni che non sono parole, ordina dall'alto in basso.
  function pulisci(a, b) {
    const buona = l => l.confidence >= .5 && (l.text.match(/\p{L}{3,}|\d{1,2}[:.]\d{2}|\d{4}/gu) || []).join('').length >= 4 && (l.text.match(/[^\p{L}\p{N}\s]/gu) || []).length <= l.text.length * .35;
    const sopra = (p, q) => { const x = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x), y = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y); return x > 0 && y > Math.min(p.h, q.h) * .4; };
    const out = a.filter(buona);
    for (const l of b.filter(l => buona(l) && l.confidence >= .75 && l.text.length > 5)) if (!out.some(o => sopra(o.box, l.box))) out.push(l);
    return inRiga(out).map(l => ({ ...l, text: l.text.replace(/^[\s|\]\[{}()~_*«»"'.,;:-]+(?=\S)/, '').replace(/[\s|\]\[{}~_*]+$/, '').replace(/\s+/g, ' ').replace(/^ll (?=\p{Lu})/u, 'Il ') }));
  }

  function date(t) {
    const p = plain(t), out = [], re = new RegExp(`(?:(${G}),?\\s+)?\\b(\\d{1,2})[°º]?((?:\\s*(?:-|,|\\bal\\b|\\be\\b)\\s*(?:(?:${G}),?\\s+)?\\d{1,2}[°º]?)*)\\s+(${M})(?:\\s+(\\d{4}))?`, 'g'); let m;
    while ((m = re.exec(p))) {
      const mm = MESI.indexOf(m[4]) + 1, y = m[5] ? +m[5] : null; let at = m.index, gg = [+m[2], ...(m[3].match(/\d{1,2}/g) || []).map(Number)];
      // «Ore 17, 5 maggio» e «Via Roma 12, 14 agosto»: il primo numero non è un giorno. Vale solo l'ultimo.
      if (gg.length > 1 && (/(\b(ore|ora|h|alle|dalle)|\d[.:])\s*$/.test(p.slice(0, at)) || gg.some((d, i) => i && d <= gg[i - 1]) || !/-|\bal\b|\be\b/.test(m[3]) && gg.some((d, i) => i && d !== gg[i - 1] + 1))) { gg = gg.slice(-1); at += m[0].search(new RegExp(`\\d{1,2}[°º]?\\s+(?:${M})`)); }
      const raw = t.slice(at, m.index + m[0].length), solo = at !== m.index; if (gg.some(d => d < 1 || d > 31)) continue;
      const uno = (d, d2 = null) => out.push({ raw, at, w: d === gg[0] && m[1] && !solo ? GG[m[1]] : null, d, d2, m: mm, y, value: iso(y, mm, d), fine: d2 ? iso(y, mm, d2) : null });
      // «28-29-30» e «12-14» sono un periodo. «12, 19 e 26» sono date staccate: unirle inventerebbe i giorni in mezzo.
      const fila = gg.every((d, i) => !i || d === gg[i - 1] + 1), tratto = gg.length === 2 && /-|\bal\b/.test(m[3]) && gg[1] > gg[0];
      if (gg.length === 1) uno(gg[0]); else if (fila || tratto) uno(gg[0], gg.at(-1)); else gg.forEach(d => uno(d));
    }
    for (const x of p.matchAll(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/g)) out.push({ raw: t.slice(x.index, x.index + x[0].length), at: x.index, w: null, d: +x[1], d2: null, m: +x[2], y: +x[3], value: iso(+x[3], +x[2], +x[1]), fine: null });
    // «dal 3 aprile al 2 maggio 2027»: l'anno stampato alla fine vale per tutto l'intervallo.
    // Lo stesso per «30-31 ottobre 1 novembre 2027», quando i giorni si toccano a cavallo del mese.
    const u = out.at(-1), tocca = () => { const a = out[0], f = a.d2 || a.d, y = u.m < a.m ? u.y - 1 : u.y; return u.d === 1 && u.m === a.m % 12 + 1 && /^[\s,e-]*$/.test(p.slice(a.at + a.raw.length, u.at)) && f === new Date(Date.UTC(y, a.m, 0)).getUTCDate(); };
    if (out.length === 2 && u.at > out[0].at && u.y && (/\bal\b|-/.test(p.slice(out[0].at + out[0].raw.length, u.at)) || tocca())) { const a = out[0]; if (!a.y) { a.y = a.m > u.m ? u.y - 1 : u.y; a.value = iso(a.y, a.m, a.d); a.raw = t.slice(a.at, u.at + u.raw.length); } a.fine = u.fine || u.value; a.fineRaw = u.raw; out.length = 1; }
    return out;
  }
  const ora = (h, n) => +h < 24 && +(n || 0) < 60 ? `${pad(+h)}:${pad(+(n || 0))}` : null;
  function ore(t) {
    const p = plain(t), out = []; for (const m of p.matchAll(/\b(?:(?:dalle |alle )?(?:ore|ora|h)\s*|dalle\s+|alle\s+)(\d{1,2})(?:[:.,](\d{2}))?\b|\b(\d{1,2})[:.](\d{2})\b(?![./]\d)/g)) { const v = ora(m[1] ?? m[3], m[2] ?? m[4]); if (v) out.push({ raw: t.slice(m.index, m.index + m[0].length), value: v, at: m.index }); } return out;
  }
  const fasce = t => [...plain(t).matchAll(/(\d{1,2})(?:[:.](\d{2}))?\s*-\s*(\d{1,2})(?:[:.](\d{2}))?(?!\s*(?:\d{1,2}|[a-z]{3,}))/g)].map(m => ({ from: ora(m[1], m[2]), to: ora(m[3], m[4]) })).filter(f => f.from && f.to);

  const VIA = /\b(piazza|piazzale|piazzetta|largo|via|viale|corso|vicolo|contrada|localita|loc\.|strada)\s+\p{L}/u;
  const SEDE = /\b(palazzo|chiesa|santuario|cattedrale|basilica|castello|teatro|auditorium|museo|parco|centro storico|campo sportivo|oratorio|convento|abbazia|sala|villa|arena|stadio|biblioteca)\b/;
  const FESTA = /\b(sagra|festa|feste|festival|mercatin[oi]|palio|processione|fiera|carnevale|rievocazione|mostra|concerto|opera|spettacolo)\b/;
  const TIPI = ['sagra', 'palio', 'carnevale', 'rievocazione', 'processione', 'mercatino', 'mostra', 'concerto', 'opera', 'spettacolo', 'festival', 'fiera', 'festa'];
  const ORG = /^\s*(?:organizzat[oai] da(?:l|lla|ll')?|organizza(?:no|zione)?|a cura d(?:i|el|ella|ell'))\s*:?\s*/, SOST = /^\s*(?:con il |con la |in )?(?:contributo|patrocinio|sostegno|collaborazione|sponsor)\s*(?:d(?:i|el|ella|ell'|egli)|con)?\s*:?\s*/;
  const RUOLO = /^\s*(?:il |la |l')?(sindac[oa]|vicesindac[oa]|assessor[ea]|president[ea]|direttor[ea]|direttrice|parroco|curator[ea]|curatrice|relator[ea]|regia|maestro|priore|delegat[oa])\b/;
  const NOME = /^(?:(?:don|dott|prof|ing|avv|arch)\.?(?:ssa)?\s+)?\p{Lu}[\p{L}'’]+(?:\s+(?:de|di|del|della|d')?\s*\p{Lu}[\p{L}'’]+){1,3}$/u;
  const riga = s => s.trim().replace(/\s*[-–—,:]\s*$/, ''), campo = (raw = null, value = raw) => ({ raw, value: raw === null ? null : value }), frase = v => v && v === v.toUpperCase() ? v.toLowerCase().replace(/^\P{L}*\p{L}/u, x => x.toUpperCase()) : v;

  const PICCOLE = new Set('a ad al allo alla ai agli alle con da dal dallo dalla dai dagli dalle di del dello della dei degli delle e ed fra i il in la le lo gli nel nello nella nei negli nelle o per su sul sullo sulla sui sugli sulle tra un una uno'.split(' '));
  const titolo = v => v === v.toUpperCase() ? v.toLowerCase().split(' ').map((w, i) => i && PICCOLE.has(w) ? w : w.replace(/(^|['’])\p{L}/gu, x => x.toUpperCase())).join(' ') : v;
  // Comuni italiani dell'elenco aperto: nomi → [provincia, lat, lon, codice].
  let COMUNI = new Map(); const comuni = l => { COMUNI = new Map(); for (const [n, p, la, lo, c] of l) { const k = plain(n); COMUNI.set(k, [...(COMUNI.get(k) || []), { nome: n, prov: p, lat: la, lon: lo, codice: c }]); } };
  const cercaComune = n => COMUNI.get(plain(n).trim()) || [];
  // La città si accetta solo dove il testo la indica: dopo l'indirizzo, con la provincia, o in «Comune di».
  function citta(righe) {
    const voti = []; for (const [i, t] of righe.entries()) {
      const pr = t.match(/([\p{L}'’ ]+?)\s*\(\s*([A-Z]{2})\s*\)/u); if (pr) { const w = pr[1].trim().split(/\s+/); for (let n = Math.min(5, w.length); n; n--) { const x = w.slice(-n).join(' '); if (cercaComune(x).some(c => c.prov === pr[2])) { voti.push({ raw: x, prov: pr[2], i, p: 5 }); break; } } }
      const dopo = VIA.test(plain(t)) || SEDE.test(plain(t)) ? t.split(/\s+[-–—]\s+|,\s*/).slice(1).at(-1)?.replace(/\(.*$/, '').replace(/^\d{5}\s*/, '').trim() : ''; if (dopo && cercaComune(dopo).length) voti.push({ raw: dopo, i, p: 4 });
      const di = t.match(/\b(?:comune|citt[àa]|municipio|pro ?loco)\s+di\s+([\p{L}'’ ]+)/iu); if (di) { const w = di[1].trim().split(/\s+/); for (let n = Math.min(4, w.length); n; n--) { const x = w.slice(0, n).join(' '); if (cercaComune(x).length) { voti.push({ raw: x, i, p: 2 }); break; } } }
      if (cercaComune(t).length && t.length > 3) voti.push({ raw: t, i, p: 3 });
    }
    return voti.sort((a, b) => b.p - a.p)[0] || null;
  }

  function ricorrenze(righe, anno) {
    const out = []; let usa = new Set();
    for (let i = 0; i < righe.length; i++) {
      const p = plain(righe[i]); if (usa.has(i) || !/\b(tutti i|tutte le|ogni|aperta tutti|aperto tutti)\b/.test(p)) continue;
      const id = [i]; let raw = righe[i], j = i + 1;
      while (j < righe.length && j - i <= 3 && (/^\s*(e |i |le |di |del |orari|dalle|ore|domeniche|sabati|\d)/.test(plain(righe[j])) || fasce(righe[j]).length)) { raw += ' ' + righe[j]; id.push(j++); }
      const q = plain(raw), byDay = [...new Set([...q.matchAll(new RegExp(`\\b(${G})\\b`, 'g'))].map(m => GG[m[1]]))], ogni = /tutti i giorni|ogni giorno/.test(q), mese = q.match(new RegExp(`\\b(?:di|del mese di|a|in)\\s+(${M})\\b(?:\\s+(\\d{4}))?`)), tra = date(raw)[0], openings = fasce(raw);
      if (!byDay.length && !ogni) continue;
      let from = null, until = null; const y = mese?.[2] ? +mese[2] : anno;
      if (tra?.fine) { from = tra.value; until = tra.fine; } else if (mese && y) { const m = MESI.indexOf(mese[1]) + 1; from = iso(y, m, 1); until = piu(m === 12 ? iso(y + 1, 1, 1) : iso(y, m + 1, 1), -1); }
      out.push({ raw, byDay: ogni ? ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] : byDay, from, until, openings, ambiguous: !from || !until || !openings.length }); id.forEach(k => usa.add(k));
    }
    return { lista: out, usa };
  }

  function evento(key, parentKey = null) { const v = () => campo(); return { key, parentKey, title: v(), subtitle: v(), description: v(), eventType: v(), startDate: v(), startTime: v(), endDate: v(), endTime: v(), recurrences: [], venue: v(), addressRaw: v(), city: v(), province: v(), postalCode: v(), organizers: [], supporters: [], people: [], priceRaw: null, menuRaw: null, freeEntryRaw: null, bookingRaw: null, capacityRaw: null, phones: [], emails: [], websites: [], socials: [] }; }

  function struttura(blocks) {
    const R = blocks.map(b => b.text), H = blocks.map(b => b.box.h / Math.max(1, Math.ceil(b.text.length / 60))), P = R.map(plain), e = evento('evento'), usate = new Set(), usa = (...i) => i.forEach(x => usate.add(x)), D = [], prog = [];
    // L'anno stampato da solo nella riga sotto, o seguito dall'ora, appartiene alla data che lo precede.
    P.forEach((t, i) => { if (/^\s*20\d{2}(?:\s*$|\s+(?:dalle |alle )?ore\b)/.test(P[i + 1] || '') && new RegExp(`(?:${M})\\s*$`).test(t)) { R[i] += ' ' + R[i + 1].trim(); P[i] = plain(R[i]); usa(i + 1); R[i + 1] = P[i + 1] = ''; } });
    // «Dal 29 gennaio» e sotto «al 30 aprile 2027»: un periodo solo, su due righe.
    P.forEach((t, i) => { if (!usate.has(i) && new RegExp(`\\d[°º]?\\s+(?:${M})\\s*$`).test(t) && new RegExp(`^\\s*(?:al|-)\\s*(?:(?:${G}),?\\s+)?\\d{1,2}[°º]?\\s+(?:${M})`).test(P[i + 1] || '')) { R[i] += ' ' + R[i + 1].trim(); P[i] = plain(R[i]); usa(i + 1); R[i + 1] = P[i + 1] = ''; } });
    const anno = R.flatMap(date).find(d => d.y)?.y || null, ric = ricorrenze(R, anno); e.recurrences = ric.lista; usa(...ric.usa);
    R.forEach((t, i) => {
      if (/esempio di prova/.test(P[i])) { if (P[i].trim() === 'esempio di prova') return usa(i); }
      for (const m of t.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) { e.emails.push(m[0].replace(/\.$/, '')); usa(i); }
      for (const m of t.matchAll(/(?:https?:\/\/)?(?:www\.)[\w.-]+\.[a-z]{2,}(?:\/\S*)?|https?:\/\/\S+/gi)) { e.websites.push(m[0]); usa(i); }
      for (const m of t.matchAll(/(?:^|\s)(@[\w.]{3,})/g)) { e.socials.push(m[1]); usa(i); }
      for (const m of t.matchAll(/(?:\+39\s?)?\b(?:0\d{1,3}|3\d{2})[\s./-]?\d{2,4}(?:[\s.-]?\d{2,4}){0,2}\b/g)) if (m[0].replace(/\D/g, '').length >= 8) { e.phones.push(m[0].trim()); usa(i); }
      if (ric.usa.has(i)) return;
      const d = date(t), o = ore(t);
      if (d.length) { d.forEach(x => D.push({ ...x, i, ore: o, resto: riga(t.replace(x.raw, '').replace(o[0]?.raw || '\0', '')) })); return usa(i); }
      if (/\bingresso (libero|gratuito)|entrata libera|\bgratuito\b/.test(p = P[i])) { e.freeEntryRaw ??= t; usa(i); }
      else if (/(€|\beuro\b)/.test(p) && /\d/.test(p)) { e.priceRaw ??= t; usa(i); }
      if (/\bprenota(zion[ei]|re|rsi)\b/.test(p)) { e.bookingRaw ??= t; usa(i); }
      if (/\b(capienza|posti (disponibili|limitati)|max \d+ (posti|persone))\b/.test(p)) { e.capacityRaw ??= t; usa(i); }
      if (ORG.test(p) || SOST.test(p) && /(contributo|patrocinio|sostegno|collaborazione|sponsor)/.test(p)) {
        const s = !ORG.test(p), m = p.match(s ? SOST : ORG)[0].length; let n = riga(t.slice(m).replace(/\s*ESEMPIO DI PROVA$/, '')), ruolo = t.slice(0, m).trim(); if (!n && R[i + 1]) { n = R[i + 1]; usa(i + 1); }
        if (n) (s ? e.supporters : e.organizers).push({ name: n, roleRaw: ruolo }); return usa(i);
      }
      if (RUOLO.test(p)) { let j = i + 1, r = t; while (R[j] && !NOME.test(R[j]) && j - i < 2 && !RUOLO.test(P[j])) r += ' ' + R[j++]; if (R[j] && NOME.test(R[j])) { e.people.push({ name: R[j], roleRaw: r }); for (let k = i; k <= j; k++) usa(k); } return; }
      if (/^\s*(interviene|intervengono|interventi|saluti|orari e programma)/.test(p)) return usa(i);
      const pr = o.length && o[0].at < 3 && riga(t.slice(o[0].at + o[0].raw.length)).replace(/^[-–:\s]+/, ''); if (pr && pr.length > 3 && !/^(alle|ore)/i.test(pr)) { prog.push({ ...o[0], testo: pr, t, i }); return usa(i); }
      if (o.length) { D.ore ??= { o, i }; return usa(i); }
      if (usate.has(i)) return;
      if (VIA.test(p) && !FESTA.test(p.split(/\s-\s/)[0].replace(VIA, ''))) { const parti = t.split(/\s+[-–—]+\s+/), c = parti.at(-1).replace(/\(.*$/, '').trim(); if (!e.addressRaw.raw) e.addressRaw = campo(t, riga(parti.length > 1 && cercaComune(c).length ? parti.slice(0, -1).join(' - ') : t)); return usa(i); }
      if (SEDE.test(p) && !FESTA.test(p) && (H[i] < Math.max(...H) * .7 || /\s[-–—]+\s/.test(t) && cercaComune(t.split(/\s+[-–—]+\s+/).at(-1).replace(/\(.*$/, '').trim()).length)) { const parti = t.split(/\s+[-–—]+\s+/); if (!e.venue.raw) e.venue = campo(parti[0]); return usa(i); }
    }); var p;
    const c = citta(R); if (c) { e.city = campo(c.raw, cercaComune(c.raw)[0].nome); if (c.prov) e.province = campo(`(${c.prov})`, c.prov); if (R[c.i].trim() === c.raw) usa(c.i); }
    const cap = R.map(t => t.match(/\b(\d{5})\s+\p{Lu}/u)?.[1]).find(Boolean); if (cap) e.postalCode = campo(cap);
    // Titolo: le righe più grandi, una sotto l'altra. Il resto vicino è il sottotitolo.
    const lib = R.map((t, i) => i).filter(i => !usate.has(i) && /\p{L}{3}/u.test(R[i]) && !/^(comune|citta|provincia|regione) /.test(P[i])), max = Math.max(0, ...lib.map(i => H[i])), g = lib.filter(i => H[i] >= max * .6), maiu = i => R[i] === R[i].toUpperCase(), primo0 = g.find(i => H[i] === max), gruppo = []; for (const i of g.filter(i => maiu(i) === maiu(primo0) && !/^inaugurazione/.test(P[i]))) { if (gruppo.length && i - gruppo.at(-1) > 1) { if (gruppo.some(k => H[k] === max)) break; gruppo.length = 0; } gruppo.push(i); }
    if (gruppo.length) { const v = gruppo.map(i => R[i]).join(' '); e.title = campo(v, titolo(v)); usa(...gruppo); const s = lib.find(i => i > gruppo.at(-1) && i <= gruppo.at(-1) + 2 && !usate.has(i) && !FESTA.test(P[i].replace(/rievocazione|festa/, ''))); if (s !== undefined && !/^inaugurazione/.test(P[s])) { e.subtitle = campo(R[s], frase(R[s])); usa(s); } }
    const espo = P.findIndex(q => /inaugurazione (della )?mostra|\bla mostra\b/.test(q)), tipo = espo >= 0 ? ['mostra', espo] : TIPI.map(x => [x, R.findIndex((t, i) => (gruppo.includes(i)) && new RegExp(`\\b${x}\\b`).test(P[i]))]).find(x => x[1] >= 0) || TIPI.map(x => [x, P.findIndex(q => new RegExp(`\\b${x}\\b`).test(q))]).find(x => x[1] >= 0); if (tipo) { const w = R[tipo[1]].match(/[\p{L}]+/gu).find(x => plain(x) === tipo[0]); e.eventType = campo(w, tipo[0]); }
    // Date. Un'inaugurazione dentro una mostra o una ricorrenza è un appuntamento a sé: padre e sottoevento restano distinti.
    const eventi = [e], apre = P.findIndex(q => /^inaugurazione\b|^cerimonia di apertura/.test(q)), metti = (x, d) => { x.startDate = campo(d.raw, d.value); if (d.fine || d.d2) x.endDate = campo(d.fineRaw || d.raw, d.fine); if (d.ore?.[0]) x.startTime = campo(d.ore[0].raw, d.ore[0].value); if (d.ore?.[1]) x.endTime = campo(d.ore[1].raw, d.ore[1].value); };
    const primo = D[0];
    if (primo && apre >= 0 && e.recurrences.length) { const s = evento('inaugurazione', 'evento'); s.title = campo(R[apre], frase(R[apre])); usa(apre); metti(s, primo); for (const k of ['venue', 'addressRaw', 'city', 'province', 'postalCode']) s[k] = structuredClone(e[k]); s.people = e.people; e.people = []; eventi.push(s); }
    else if (primo) metti(e, primo);
    if (D.ore && !eventi.at(-1).startTime.raw) { const [a, b] = D.ore.o, x = eventi.at(-1); x.startTime = campo(a.raw, a.value); if (b) x.endTime = campo(b.raw, b.value); }
    else if (!eventi.at(-1).startTime.raw && prog[0]) eventi.at(-1).startTime = campo(prog[0].raw, prog[0].value);
    // Altre date con un nome proprio diventano appuntamenti collegati, nella stessa pagina.
    D.slice(1).filter(d => (d.i !== primo.i || d.raw === primo.raw) && !(d.d === primo.d && d.m === primo.m)).forEach((d, n) => { const nome = d.resto.length > 4 ? d.resto : R[d.i + 1] && !usate.has(d.i + 1) ? R[d.i + 1] : null; if (nome && usate.has(d.i + 1) === false && nome === R[d.i + 1]) usa(d.i + 1); const s = evento('data' + (n + 2), 'evento'); if (nome) s.title = campo(nome, frase(nome)); if (!d.y && primo.y) { d.annoDaAltraRiga = true; } metti(s, d); for (const k of ['venue', 'addressRaw', 'city', 'province', 'postalCode']) s[k] = structuredClone(e[k]); eventi.push(s); });
    const testo = [...prog.map(x => x.t), ...R.filter((t, i) => !usate.has(i) && t.length > 12 && blocks[i].confidence > .8)]; if (testo.length) e.description = campo(testo.join('\n'), testo.join('\n'));
    return { events: eventi, logos: [] };
  }
  return { FESTA, pulisci, struttura, comuni, cercaComune, plain, date, ore, fasce, evento, giorno, piu, iso, MESI };
})();
if (typeof module !== 'undefined') module.exports = Lettura;
