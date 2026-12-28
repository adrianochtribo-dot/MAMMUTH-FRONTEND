import type { ReactNode } from 'react'

// La cornice comune: intestazione, contenuto, barra delle sezioni. #view, #tabs e #toast li riempie public/mammuth/app.js.
export default function Cornice({ children }: { children: ReactNode }) {
  return (
    <>
      <header>
        <div className="wrap">
          <a className="logo" href="/#scopri"><img src="/mammuth/img/mammuth.png" alt="" />Mammuth</a>
          <a href="/#proponi">Proponi una festa</a>
        </div>
      </header>
      {children}
      <footer className="piede">
        <div className="wrap">
          <p>MAMMUTH™ e MAMMUTH•EVENTS™ sono marchi di Leonardo Adriano Chelariu. Tutti i diritti riservati.</p>
          <p>KREATIO UNIVERSAL SYSTEM™ Code 3620. Le foto appartengono agli autori indicati in ogni scheda.</p>
        </div>
      </footer>
    </>
  )
}
