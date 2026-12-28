/* Regole dell'app pubblica, sopra il codice del prototipo.
   Senza un database attivo nessuno è redazione e nulla si finge salvato: proposte e segnalazioni partono da WhatsApp. */
const apriWhatsApp = testo => `https://wa.me/${Sito.numero}?text=${encodeURIComponent(testo)}`;
Sito.locandina = apriWhatsApp('Ciao Mammuth! Ti mando la locandina di una festa.\n\nComune e luogo:\nDa dove arriva la locandina:\n\n(allego la foto)');

connect = async () => { S.sync = 'locale'; S.curator = false; S.uid = null; };

// Le pagine della redazione e la lettura automatica delle locandine non fanno parte dell'app pubblica.
for (const v of ['verifica', 'locandina', 'atlante', 'sentinelle']) V[v] = V.scopri;

const righe = l => l.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
function testoInvio(d) {
  const giorno = d.date && fmt(d.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (d.type === 'proposta') return `Ciao Mammuth! Propongo una festa.\n\n${righe([['Festa', d.title], ['Chi propone', RUOLI[d.ruolo]], ['Dove', `${d.spot}, ${country(d.cc).name}`], ['Data', giorno], ['Perché', d.note], ['Fonte', d.src]])}`;
  if (d.type === 'scheda') return `Ciao Mammuth! Propongo una modifica a una scheda.\n\n${righe([['Scheda', findCard(d.id).x.name], ['Modifica', d.note], ['Fonte', d.src]])}\n${URL_APP}/scheda/${d.id}`;
  const e = findEd(d.id);
  if (COME[d.type]) return `Ciao Mammuth! ${d.type === 'domanda' ? 'Ho una domanda' : 'Ho un consiglio'} su ${e.title}, ${city(e)}.\n\n${d.note.trim()}\n\n${link(e)}`;
  return `Ciao Mammuth! Segnalo un cambiamento.\n\n${righe([['Festa', `${e.title}, ${city(e)}`], ['Cosa', reportText(d, e)], ['Luogo', d.type === 'programma' && d.spot], ['Lo so da', d.src], ['Mi trovo a', d.pos], ['Nota', d.note]])}\n${link(e)}`;
}
// In fase di cattura, così l'invio al database del prototipo non parte.
document.addEventListener('submit', ev => {
  if (!['report', 'voice'].includes(ev.target.id)) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  const d = S.draft, m = Motore.moderate([d.title, d.spot, d.note, d.src].filter(Boolean).join('\n'));
  if (m.outcome !== 'passa') return modNote(ev.target, { message: m.outcome === 'da correggere' ? m.message : 'Il testo contiene parole che Mammuth non accetta. Riscrivilo prima di inviarlo.' });
  open(apriWhatsApp(testoInvio(d)), '_blank', 'noopener');
  toast('Testo pronto in WhatsApp. Mammuth lo riceve solo quando lo invii.');
}, true);

// Da tastiera il comando attivo si vede sempre per intero, anche nelle file che scorrono di lato.
addEventListener('focusin', e => { if (e.target.matches('a:focus-visible,button:focus-visible,summary:focus-visible')) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
