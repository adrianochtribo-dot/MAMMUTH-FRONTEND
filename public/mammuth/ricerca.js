/* Ricerca tollerante: accenti, parole simili, altre lingue e piccoli errori di battitura.
   Nessun servizio esterno: tutto avviene nel telefono di chi cerca. */
const Ricerca = (() => {
  const LETTERE = { 'ł': 'l', 'ħ': 'h', 'ß': 'ss', 'ø': 'o', 'đ': 'd', 'ı': 'i', 'æ': 'ae', 'œ': 'oe', 'þ': 'th', 'ð': 'd' };
  const piega = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[łħßøđıæœþð]/g, c => LETTERE[c]).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const radice = w => w.length > 4 ? w.replace(/[aeio]$/, '') : w;

  // Ogni riga raccoglie parole che portano alle stesse feste. La prima è quella mostrata a chi cerca.
  const GRUPPI = `
carnevale|carnival|carnaval|carnavales|karneval|fasching|fastnacht|fasnacht|masopust|fasank|farsang|mardi gras|carnavalul
natale|christmas|navidad|noel|weihnachten|weihnacht|craciun|natal|avvento|advent
pasqua|easter|pascua|paques|ostern|pascoa
settimana santa|holy week|semana santa|semaine sainte|karwoche|saptamana mare
mercatino|mercatini|market|markets|weihnachtsmarkt|christkindlmarkt|mercadillo|mercado|markt|targ
processione|procession|procesion|prozession|procesiune|procissao
corteo|sfilata|parata|parade|desfile|parada|umzug
fuoco|falo|fire|bonfire|hoguera|hogueras|fogueira|feu|feuer|fuochi|fackel
torce|torcia|fiaccole|fiaccolata|torch|torches|torchlight
palio|giostra|joust|jousting|quintana|turnier
cavallo|cavalli|horse|horses|caballo|caballos|cheval|chevaux|pferd|pferde|cavalieri|riders
maschera|maschere|mask|masks|masque|masques|mascara|mascaras|maske|masken
danza|danze|ballo|balli|dance|dances|dancing|danse|baile|tanz|dansuri
musica|music|musique|musik|muzica|banda|bande
lirica|opera|melodramma|oper
canto|canti|song|songs|singing|chant|colinde
tamburi|tamburo|drum|drums|tambor|tambores|tambour|trommel|tobe
polenta|cornmeal|mamaliga
vino|wine|vin|wein|vinho|vendemmia|harvest|uva|grape
pesce|fish|pescado|poisson|fisch
pescatori|pescatore|fishermen|fisherman|pescadores|pecheurs|fischer
castagne|castagna|chestnut|chestnuts|castana|chataigne|kastanie
pane|bread|pain|brot|paine
fiori|fiore|flower|flowers|flores|fleurs|blumen
infiorata|infiorate|corso fiorito|corsi fioriti|flower carpet|bloemencorso
capodanno|new year|ano nuevo|nouvel an|neujahr|silvester|anul nou|revelion
epifania|befana|epiphany|three kings|reyes magos|dreikonig|boboteaza|re magi
neve|snow|nieve|neige|schnee|zapada|ghiaccio|ice
orso|orsi|bear|bears|oso|ours|ursul|ursi
barca|barche|boat|boats|barco|bateau|regata|regatta|vichinghi|viking|vikings
pellegrinaggio|pilgrimage|peregrinacion|pelerinage|wallfahrt|pelerinaj|romeria
patrono|patrona|patronale|patron saint|patronal|hram
madonna|vergine|virgin mary|our lady|virgen|vierge|jungfrau|marija|fecioara
antenati|defunti|ancestors|dead|muertos|morts
raccolto|harvest festival|erntedank|cosecha
vigilia|eve|heiligabend|ajun
costumi|costume|costumes|trajes|trachten
artigiani|artigianato|crafts|craft|artesania|artisanat|mestesugari
bambini|children|kids|ninos|enfants|kinder|copii
medievale|medieval|mittelalter
venezia|venice|venise|venedig|venecia|venetia
sicilia|sicily|sicile|sizilien
sardegna|sardinia|sardaigne|sardinien|cerdena
andalusia|andalucia|andalousie|andalusien
transilvania|transylvania|siebenburgen|ardeal
lisbona|lisbon|lisboa|lisbonne
firenze|florence|florencia|florenz
roma|rome|rom
new orleans|nuova orleans|nola
isola|isole|island|islands|isla|islas|iles|insel|insula`.trim().split('\n').map(r => r.split('|').map(piega));
  const DOVE = new Map();
  GRUPPI.forEach((g, i) => g.forEach(t => { const k = radice(t); DOVE.set(k, [...(DOVE.get(k) || []), i]); }));
  const FRASI = GRUPPI.flat().filter(t => t.includes(' ')).sort((a, b) => b.length - a.length);

  const MESI = `gennaio january enero janvier januar janeiro ianuarie|febbraio february febrero fevrier februar fevereiro februarie|marzo march mars marz marco martie|aprile april abril avril aprilie|maggio may mayo mai maio|giugno june junio juin juni junho iunie|luglio july julio juillet juli julho iulie|agosto august aout|settembre september septiembre septembre setembro septembrie|ottobre october octubre octobre oktober outubro octombrie|novembre november noviembre novembro noiembrie|dicembre december diciembre decembre dezember dezembro decembrie`.split('|').map(r => r.split(' '));
  const SAGRA = ['sagra', 'sagre', 'food festival'];
  const VUOTE = new Set(piega('vicino vicina del della dei delle dello degli dal dalla per una uno nel nella nelle con che dove quando festa feste festival festivals festivals sagra sagre evento eventi event events tradizione tradizioni the and near for from fiesta fiestas fest feste fete fetes los las les des der die das und den sarbatoare sarbatori traditions tradition').split(' '));

  const parole = q => {
    let t = ` ${piega(q)} `; const out = [];
    FRASI.forEach(f => { if (t.includes(` ${f} `)) { out.push(f); t = t.replace(` ${f} `, ' '); } });
    return { sagre: /\ssagr[ae]\s/.test(t), voci: [...out, ...t.trim().split(' ').filter(w => (w.length > 2 || /[^\x00-\x7f]/.test(w)) && !VUOTE.has(w))] };
  };
  // «carniv» vale già «carnival»: chi scrive vede i risultati prima di finire la parola
  const inizio = w => { if (w.length < 5) return null; const l = GRUPPI.flatMap((g, i) => g.some(t => t.startsWith(w)) ? [i] : []); return l.length ? l : null; };
  const RE = new Map();
  const intera = t => { let r = RE.get(t); if (!r) RE.set(t, r = new RegExp(` ${radice(t)}[a-z]{0,2} `)); return r; };
  // Una parola trovata tale e quale all'inizio di un termine vale sempre; i sinonimi valgono solo a parola intera.
  const criterio = w => {
    const g = DOVE.get(radice(w)) || inizio(w), altri = g ? [...new Set(g.flatMap(i => GRUPPI[i]))] : [], m = MESI.findIndex(l => l.includes(w)), latina = /^[\x00-\x7f]+$/.test(w), r = radice(w);
    return { w, nota: !!g, prova: (hay, mesi) => (g && altri.some(t => intera(t).test(hay)) ? true : g && DOVE.has(r) ? false : latina ? hay.includes(' ' + r) : hay.includes(w)) || m >= 0 && mesi.includes(m + 1) };
  };

  // distanza di battitura: lettera mancante, in più, sbagliata o scambiata con la vicina
  const distanza = (a, b, max) => {
    if (Math.abs(a.length - b.length) > max) return 9;
    let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const r = [i];
      for (let j = 1; j <= b.length; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1); }
      p2 = p; p = r;
    }
    return p[b.length];
  };
  const simile = (w, vocabolario) => {
    if (w.length < 4 || /[^a-z]/.test(w)) return null;
    const max = w.length > 7 ? 2 : 1; let best = null;
    for (const [v, n] of vocabolario) { const d = distanza(w, v, max); if (d && d <= max) { const k = d * 10 + (v[0] === w[0] ? 0 : 5) - Math.min(n, 40) / 10; if (!best || k < best.k) best = { v, k }; } }
    return best?.v || null;
  };
  const termini = GRUPPI.flat().filter(t => !t.includes(' ') && t.length > 3);

  const LINGUE = ['it', 'en', 'es', 'fr', 'de', 'pt', 'ro', 'ko', 'ja', 'zh', 'ar'], NOMI = new Map();
  const nazione = cc => { if (!NOMI.has(cc)) NOMI.set(cc, LINGUE.map(l => { try { return new Intl.DisplayNames([l], { type: 'region', fallback: 'none' }).of(cc.toUpperCase()) || ''; } catch { return ''; } }).filter(Boolean)); return NOMI.get(cc); };
  return { piega, parole, criterio, simile, termini, nazione };
})();
if (typeof module !== 'undefined') module.exports = Ricerca;
