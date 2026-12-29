/* Regole dell'app pubblica, sopra il codice del prototipo.
   Senza un database attivo nessuno è redazione e nulla si finge salvato: proposte e segnalazioni partono da WhatsApp. */
const apriWhatsApp = testo => `https://wa.me/${Sito.numero}?text=${encodeURIComponent(testo)}`;

connect = async () => { S.sync = 'locale'; S.curator = false; S.uid = null; };

// Le pagine della redazione non fanno parte dell'app pubblica. La lettura delle locandine ha una pagina sua, /lens.
for (const v of ['verifica', 'locandina', 'atlante', 'area', 'sentinelle']) V[v] = V.scopri;

const righe = l => l.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
function testoInvio(d) {
  const giorno = d.date && fmt(d.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (d.type === 'proposta') return `${_t('sito.ciao-mammuth-propongo-una-festa', { a: righe([[_t('sito.festa'), d.title], [_t('sito.chi-propone'), RUOLI[d.ruolo]], [_t('app.dove'), `${d.spot}, ${country(d.cc).name}`], [_t('sito.data'), giorno], [_t('sito.perche'), d.note], [_t('sito.fonte'), d.src]]) })}`;
  if (d.type === 'scheda') return `${_t('sito.ciao-mammuth-propongo-una-modifica', { a: righe([[_t('sito.scheda'), findCard(d.id).x.name], [_t('sito.modifica'), d.note], [_t('sito.fonte'), d.src]]), b: URL_APP, c: d.id })}`;
  const e = findEd(d.id);
  if (COME[d.type]) return `${_t('sito.ciao-mammuth', { a: d.type === 'domanda' ? _t('sito.ho-una-domanda-su', { a: e.title, b: city(e) }) : _t('sito.ho-un-consiglio-su', { a: e.title, b: city(e) }), b: d.note.trim(), c: link(e) })}`;
  return `${_t('sito.ciao-mammuth-segnalo-un-cambiamento', { a: righe([[_t('sito.festa'), `${e.title}, ${city(e)}`], [_t('sito.cosa'), reportText(d, e)], [_t('atlante.luogo'), d.type === 'programma' && d.spot], [_t('sito.lo-so-da'), d.src], [_t('sito.mi-trovo-a'), d.pos], [_t('sito.nota'), d.note]]), b: link(e) })}`;
}
// In fase di cattura, così l'invio al database del prototipo non parte.
document.addEventListener('submit', ev => {
  if (!['report', 'voice'].includes(ev.target.id)) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  const d = S.draft, m = Motore.moderate([d.title, d.spot, d.note, d.src].filter(Boolean).join('\n'));
  if (m.outcome !== 'passa') return modNote(ev.target, { message: m.outcome === 'da correggere' ? m.message : _t('sito.il-testo-contiene-parole-che') });
  open(apriWhatsApp(testoInvio(d)), '_blank', 'noopener');
  toast(_t('sito.testo-pronto-in-whatsapp-mammuth'));
}, true);

// Da tastiera il comando attivo si vede sempre per intero, anche nelle file che scorrono di lato.
addEventListener('focusin', e => { if (e.target.matches('a:focus-visible,button:focus-visible,summary:focus-visible')) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
