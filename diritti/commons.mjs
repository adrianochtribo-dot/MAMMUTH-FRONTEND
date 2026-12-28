// Wikimedia Commons: poche richieste, una alla volta, con la pausa che il servizio chiede.
// Commons chiede ai programmi un recapito. Si aggiunge solo con il consenso di chi lo possiede: CONTATTO_COMMONS=… node diritti/cerca.mjs
const AGENTE = 'photo-rights-check/1.0' + (process.env.CONTATTO_COMMONS ? ` (${process.env.CONTATTO_COMMONS})` : ''), API = 'https://commons.wikimedia.org/w/api.php', attesa = ms => new Promise(r => setTimeout(r, ms))
export const testo = h => String(h ?? '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim()
export const pagina = titolo => 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(titolo.replace(/ /g, '_')).replace(/%3A/g, ':').replace(/%2C/g, ',').replace(/%2F/g, '/')
export const titolo = url => decodeURIComponent(url.split('/wiki/')[1]).replace(/_/g, ' ')

export async function chiedi(parametri, { tentativi = 6 } = {}) {
  const corpo = new URLSearchParams({ format: 'json', formatversion: '2', ...parametri })
  for (let n = 1; ; n++) {
    let r; try { r = await fetch(API, { method: 'POST', body: corpo, headers: { 'user-agent': AGENTE }, signal: AbortSignal.timeout(30000) }) } catch (e) { if (n >= tentativi) throw e; await attesa(10000 * n); continue }
    if (r.ok) { const j = await r.json(); if (!j.error) return j; if (!/ratelimit|maxlag|busy/i.test(j.error.code) || n >= tentativi) throw Error(`Commons: ${j.error.info}`); await attesa(15000 * n); continue }
    if (![429, 503].includes(r.status) || n >= tentativi) throw Error(`Commons risponde ${r.status}`)
    await attesa(Math.max(Number(r.headers.get('retry-after')) || 0, 15 * n) * 1000)
  }
}

// Ciò che la pagina del file dichiara oggi, con la versione esatta della pagina come prova.
export function letto(p, quando) {
  const i = p?.imageinfo?.[0]; if (!i) return null
  const m = Object.fromEntries(Object.entries(i.extmetadata).map(([k, v]) => [k, testo(v.value)])), cat = m.Categories || ''
  return {
    titolo: p.title, autore: m.Attribution || m.Artist || null, licenza: m.LicenseShortName || null, licenza_url: m.LicenseUrl || null, sha1: i.sha1, larghezza: i.width, altezza: i.height, scatto: m.DateTimeOriginal || null, descrizione: m.ImageDescription || '', file: i.url,
    avvisi: [...(/personality/i.test(m.Restrictions || '') || /Personality rights warning/.test(cat) ? ['persone'] : []), ...(/trademark/i.test(m.Restrictions || '') || /trademarked/i.test(cat) ? ['marchio'] : []), ...(/Cultural heritage monuments in Italy/.test(cat) ? ['bene_culturale'] : [])],
    prova: p.revisions?.[0] ? { pagina: `https://commons.wikimedia.org/w/index.php?oldid=${p.revisions[0].revid}`, versione: p.revisions[0].revid, letta: quando } : null
  }
}

export async function leggi(titoli, quando) {
  const out = {}
  for (let i = 0; i < titoli.length; i += 40) {
    if (i) await attesa(15000)
    const { query: q } = await chiedi({ action: 'query', titles: titoli.slice(i, i + 40).join('|'), redirects: '1', prop: 'imageinfo|revisions', iiprop: 'extmetadata|url|size|sha1', iiextmetadatalanguage: 'en', rvprop: 'ids' })
    const nomi = Object.fromEntries([...(q.normalized || []), ...(q.redirects || [])].map(n => [n.from, n.to])), pagine = Object.fromEntries(q.pages.map(p => [p.title, p]))
    for (const t of titoli.slice(i, i + 40)) { const a = nomi[t] || t; out[t] = letto(pagine[nomi[a] || a], quando) }
  }
  return out
}
