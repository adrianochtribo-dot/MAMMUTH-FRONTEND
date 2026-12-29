// Un numero di cellulare può essere di una persona: resta fuori finché non risulta il recapito ufficiale di chi organizza.
const numeri = c => (c.match(/\+?\d[\d .]{7,}\d/g) || []).map(n => n.replace(/[ .]/g, ''))
const cellulare = c => numeri(c).some(n => /^(\+39)?3\d{8,9}$/.test(n) || /^\+407\d{8}$/.test(n))
export const senzaCellulare = x => cellulare(x.host?.contact || '') ? { ...x, host: { ...x.host, contact: '' } } : x
