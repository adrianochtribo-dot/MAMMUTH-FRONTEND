import type { Metadata } from 'next'
import Cornice from '@/components/Cornice'
import { whatsapp } from '@/lib/contatti'

export const metadata: Metadata = {
  title: 'Diventa Sentinella',
  description: 'Una Sentinella segnala le feste del proprio borgo e i cambi di data o di orario.',
}

const candidatura = whatsapp('Ciao Mammuth! Vorrei diventare Sentinella del mio borgo.\n\nNome:\nBorgo o comune:\nFeste che conosco bene:')

export default function Presidia() {
  return (
    <Cornice>
      <main>
        <div className="wrap pad">
          <h1>Diventa Sentinella del tuo borgo</h1>
          <p className="lead">Conosci le feste del tuo paese meglio di qualsiasi archivio. Aiutaci a tenerle vere e aggiornate.</p>
          <section>
            <h2>Cosa fa una Sentinella</h2>
            <ul>
              <li>Segnala sagre, feste religiose e tradizioni che mancano.</li>
              <li>Avvisa quando una festa è rinviata, spostata o annullata.</li>
              <li>Indica la fonte: il manifesto, il Comune, la Pro Loco, la parrocchia.</li>
            </ul>
          </section>
          <section>
            <h2>Come candidarti</h2>
            <p style={{ marginTop: 8 }}>Si apre WhatsApp con un messaggio da completare. Lo invii tu. Leggi <a href="/privacy">come trattiamo i tuoi dati</a>.</p>
            <div className="row"><a className="btn" target="_blank" rel="noopener" href={candidatura}>Scrivi su WhatsApp</a><a className="btn alt" href="/#scopri">Torna alle feste</a></div>
          </section>
        </div>
      </main>
    </Cornice>
  )
}
