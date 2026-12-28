import type { ReactNode } from 'react'
import Tasto from './Tasto'

// La cornice comune: intestazione, contenuto, tasto di navigazione. #view e #toast li riempie public/mammuth/app.js, la scelta dell'aspetto la gestisce tema.js.
export default function Cornice({ children }: { children: ReactNode }) {
  return (
    <>
      <header>
        <div className="wrap">
          <a className="logo" href="/#scopri"><img src="/mammuth/img/mammuth.png" alt="" />Mammuth</a>
          <div className="tools-top">
            <a href="/#proponi">Proponi una festa</a>
            <div className="aspetto">
              <button id="aspetto" type="button" aria-label="Aspetto: automatico, chiaro o scuro" aria-haspopup="menu" aria-expanded="false" aria-controls="aspetti">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" /></svg>
              </button>
              <div id="aspetti" role="menu" aria-label="Aspetto" hidden>
                <button type="button" role="menuitemradio" data-aspetto="auto" aria-checked suppressHydrationWarning>Automatico<small>Come il dispositivo</small></button>
                <button type="button" role="menuitemradio" data-aspetto="chiaro" aria-checked={false} suppressHydrationWarning>Chiaro</button>
                <button type="button" role="menuitemradio" data-aspetto="scuro" aria-checked={false} suppressHydrationWarning>Scuro</button>
              </div>
            </div>
          </div>
        </div>
      </header>
      {children}
      <footer className="piede">
        <div className="wrap">
          <p>MAMMUTH™ e MAMMUTH•EVENTS™ sono marchi di Leonardo Adriano Chelariu. Tutti i diritti riservati.</p>
          <p>KREATIO UNIVERSAL SYSTEM™ Code 3620. Le foto appartengono agli autori indicati in ogni scheda.</p>
          <p><a href="/privacy">Privacy</a></p>
        </div>
      </footer>
      <Tasto />
    </>
  )
}
