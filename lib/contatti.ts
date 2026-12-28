// Numero WhatsApp pubblico di Mammuth, formato internazionale senza +.
export const WHATSAPP = '393209712872'

export const whatsapp = (testo: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(testo)}`
