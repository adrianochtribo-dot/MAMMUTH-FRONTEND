'use client'

import { useEffect, useState } from 'react'
import { WHATSAPP } from '@/lib/contatti'
import { T } from '@/lib/testi'

// L'ordine conta: sito.js corregge ciò che gli altri definiscono e deve arrivare prima dell'avvio.
const FILE = ['motore', 'ricerca', 'app', 'raccolte', 'community', 'luoghi', 'atlante', 'belfort', 'strumenti', 'regia', 'porte', ...(process.env.VIVO ? ['vivo'] : []), 'festa', 'sito']
let avviata = false

const carica = (nome: string) =>
  new Promise<void>((ok, ko) => {
    const s = document.createElement('script')
    s.src = `/mammuth/${nome}.js`
    s.async = false
    s.onload = () => ok()
    s.onerror = () => ko(new Error(nome))
    document.body.append(s)
  })

// Disegna l'app dentro #view. `scheda` apre direttamente la festa di un link condiviso.
export default function Mammuth({ scheda }: { scheda?: string }) {
  const [guasto, setGuasto] = useState(false)

  useEffect(() => {
    if (avviata) return
    avviata = true
    // Safari su iPhone mostra lo stato premuto solo se la pagina ascolta il tocco.
    document.addEventListener('touchstart', () => {}, { passive: true })
    // Dentro l'app i passaggi usano il frammento: l'indirizzo della scheda diventa /#e-… senza ricaricare.
    if (scheda) history.replaceState(null, '', `/${location.hash || `#${scheda}`}`)
    ;(window as unknown as { Sito: { numero: string; vivo: boolean } }).Sito = { numero: WHATSAPP, vivo: !!process.env.VIVO }
    Promise.all(FILE.map(carica)).catch(() => setGuasto(true))
  }, [scheda])

  return guasto ? (
    <div className="wrap empty" role="alert">
      <h2 {...T('pagine.guasto')} />
      <p {...T('pagine.guasto-perche')} />
    </div>
  ) : null
}
