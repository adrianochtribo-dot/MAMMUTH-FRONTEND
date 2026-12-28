import type { Metadata } from 'next'
import Cornice from '@/components/Cornice'

export const metadata: Metadata = { title: 'Scheda del vecchio archivio', robots: { index: false } }

// I link già condivisi dalla versione precedente puntano a un archivio con date non verificate.
export default function EventoArchiviato() {
  return (
    <Cornice>
      <main>
        <div className="wrap pad">
          <h1>Questa scheda non è più disponibile</h1>
          <p className="lead">Veniva dal vecchio archivio, con date che non abbiamo potuto verificare. Cerca la festa per nome o per comune: se ha una fonte controllabile, la trovi nella nuova Mammuth.</p>
          <div className="row"><a className="btn" href="/#cerca">Trova una festa</a><a className="btn alt" href="/#proponi">Proponi una festa</a></div>
        </div>
      </main>
    </Cornice>
  )
}
