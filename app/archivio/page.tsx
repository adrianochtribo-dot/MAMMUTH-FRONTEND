import type { Metadata } from 'next'
import Cornice from '@/components/Cornice'
import { T, testo } from '@/lib/testi'

export const metadata: Metadata = { title: testo('titolo.archivio'), other: { 'mammuth-titolo': 'titolo.archivio' }, robots: { index: false } }

// I link già condivisi dalla versione precedente puntano a un archivio con date non verificate.
export default function EventoArchiviato() {
  return (
    <Cornice>
      <main>
        <div className="wrap pad">
          <h1 {...T('pagine.archivio-t')} />
          <p className="lead" {...T('pagine.archivio-p')} />
          <div className="row"><a className="btn" href="/#cerca" {...T('pagine.trova')} /><a className="btn alt" href="/#proponi" {...T('pagine.proponi')} /></div>
        </div>
      </main>
    </Cornice>
  )
}
