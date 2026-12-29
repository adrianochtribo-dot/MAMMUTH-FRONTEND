// Notifiche web secondo gli standard aperti (RFC 8291, 8188, 8292), senza servizi intermedi né librerie: il messaggio parte cifrato verso il telefono.
import { createCipheriv, createECDH, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from 'crypto'

export type Iscrizione = { endpoint: string; p256dh: string; auth: string }
export type Chiavi = { pubblica: string; privata: string }
const b64 = (b: Buffer | ArrayBuffer) => Buffer.from(b as ArrayBuffer).toString('base64url')

// Solo i servizi di notifica dei browser: un indirizzo qualunque farebbe del server un tramite verso terzi.
const SERVIZI = [/^[a-z0-9-]+\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^([a-z0-9-]+\.)?push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/]
export const servizioNoto = (u: string) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && !x.username && SERVIZI.some(r => r.test(x.hostname)) } catch { return false } }

export function nuoveChiavi(): Chiavi {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), j = privateKey.export({ format: 'jwk' })
  return { pubblica: b64(Buffer.concat([Buffer.from([4]), Buffer.from(j.x!, 'base64url'), Buffer.from(j.y!, 'base64url')])), privata: j.d! }
}

export function firma(endpoint: string, k: Chiavi, sito: string, ora = Date.now()) {
  const p = Buffer.from(k.pubblica, 'base64url'), chiave = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(p.subarray(1, 33)), y: b64(p.subarray(33, 65)), d: k.privata } })
  const testa = b64(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), corpo = b64(Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(ora / 1000) + 12 * 3600, sub: sito })))
  return `vapid t=${testa}.${corpo}.${b64(sign('sha256', Buffer.from(`${testa}.${corpo}`), { key: chiave, dsaEncoding: 'ieee-p1363' }))}, k=${k.pubblica}`
}

export function cifra(testo: string, i: Iscrizione, prova?: { sale: Buffer; privata: Buffer }) {
  const loro = Buffer.from(i.p256dh, 'base64url'), segreto = Buffer.from(i.auth, 'base64url'), sale = prova?.sale ?? randomBytes(16), e = createECDH('prime256v1')
  if (prova) e.setPrivateKey(prova.privata); else e.generateKeys()
  const mia = e.getPublicKey(), h = (chiave: Buffer, s: Buffer, info: Buffer, n: number) => Buffer.from(hkdfSync('sha256', chiave, s, info, n))
  const ikm = h(e.computeSecret(loro), segreto, Buffer.concat([Buffer.from('WebPush: info\0'), loro, mia]), 32)
  const c = createCipheriv('aes-128-gcm', h(ikm, sale, Buffer.from('Content-Encoding: aes128gcm\0'), 16), h(ikm, sale, Buffer.from('Content-Encoding: nonce\0'), 12))
  const misura = Buffer.alloc(4); misura.writeUInt32BE(4096)
  return Buffer.concat([sale, misura, Buffer.from([mia.length]), mia, c.update(Buffer.concat([Buffer.from(testo), Buffer.from([2])])), c.final(), c.getAuthTag()])
}

// Risponde «finita» quando il telefono ha tolto il permesso: l'iscrizione si cancella.
export async function manda(i: Iscrizione, dati: unknown, k: Chiavi, sito: string): Promise<'ok' | 'finita' | 'errore'> {
  if (!servizioNoto(i.endpoint)) return 'finita'
  try {
    const r = await fetch(i.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000), headers: { authorization: firma(i.endpoint, k, sito), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'normal' }, body: new Uint8Array(cifra(JSON.stringify(dati), i)) })
    return r.ok ? 'ok' : r.status === 404 || r.status === 410 ? 'finita' : 'errore'
  } catch { return 'errore' }
}
