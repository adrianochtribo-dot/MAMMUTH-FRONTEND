import type { ReactNode } from 'react'
import Tasto from './Tasto'
import { LINGUE, T, etichetta } from '@/lib/testi'

// La cornice comune: intestazione, contenuto, barra delle sezioni. Indietro e la barra li governa tasto.js. #view e #toast li riempie public/mammuth/app.js, i menu di lingua e aspetto li gestisce tema.js.
export default function Cornice({ children }: { children: ReactNode }) {
  return (
    <>
      <header>
        <div className="wrap">
          <div className="capo">
            <a id="indietro" href="/#scopri" {...etichetta('rg.indietro')} hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></a>
            <a className="logo" href="/#scopri"><img src="/mammuth/img/mammuth.png" alt="" />Mammuth</a>
          </div>
          <div className="tools-top">
            <div className="aspetto">
              <button id="lingua" type="button" {...etichetta('pagine.lingua')} aria-haspopup="menu" aria-expanded="false" aria-controls="lingue"><span suppressHydrationWarning>IT</span></button>
              <div id="lingue" role="menu" {...etichetta('pagine.lingua')} hidden>
                {LINGUE.map(([c, nome]) => <button key={c} type="button" role="menuitemradio" lang={c} data-lingua-scelta={c} aria-checked={c === 'it'} suppressHydrationWarning>{nome}</button>)}
              </div>
            </div>
            <div className="aspetto">
              <button id="aspetto" type="button" {...etichetta('pagine.aspetto-lungo')} aria-haspopup="menu" aria-expanded="false" aria-controls="aspetti">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" /></svg>
              </button>
              <div id="aspetti" role="menu" {...etichetta('pagine.aspetto')} hidden>
                <button type="button" role="menuitemradio" data-aspetto="auto" aria-checked {...T('pagine.automatico')} />
                <button type="button" role="menuitemradio" data-aspetto="chiaro" aria-checked={false} {...T('pagine.chiaro')} />
                <button type="button" role="menuitemradio" data-aspetto="scuro" aria-checked={false} {...T('pagine.scuro')} />
              </div>
            </div>
          </div>
        </div>
      </header>
      {children}
      <footer className="piede">
        <div className="wrap">
          <p {...T('pagine.marchi')} />
          <p {...T('pagine.foto')} />
          <p><a href="/privacy" {...T('pagine.privacy')} /></p>
          <div className="lingue" role="radiogroup" {...etichetta('pagine.lingua')}>{LINGUE.map(([c, nome]) => <button key={c} type="button" role="radio" lang={c} data-lingua-scelta={c} aria-checked={c === 'it'} suppressHydrationWarning>{nome}</button>)}</div>
        </div>
      </footer>
      <Tasto />
    </>
  )
}
