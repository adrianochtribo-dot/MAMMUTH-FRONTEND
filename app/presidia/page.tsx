import type { Metadata } from 'next'
import Cornice from '@/components/Cornice'
import { T, testo } from '@/lib/testi'
import { whatsapp } from '@/lib/contatti'

export const metadata: Metadata = {
  title: testo('titolo.presidia'), other: { 'mammuth-titolo': 'titolo.presidia' },
  description: testo('titolo.presidia-descrizione'),
}

const candidatura = whatsapp(testo('pagine.sentinella-testo'))

export default function Presidia() {
  return (
    <Cornice>
      <main>
        <div className="wrap pad">
          <h1 {...T('pagine.sentinella-t')} />
          <p className="lead" {...T('pagine.sentinella-p')} />
          <section>
            <h2 {...T('pagine.sentinella-cosa')} />
            <ul>
              <li {...T('pagine.sentinella-1')} />
              <li {...T('pagine.sentinella-2')} />
              <li {...T('pagine.sentinella-3')} />
            </ul>
          </section>
          <section>
            <h2 {...T('pagine.sentinella-come')} />
            <p style={{ marginTop: 8 }} {...T('pagine.sentinella-wa')} />
            <div className="row"><a className="btn" target="_blank" rel="noopener" href={candidatura} data-t-wa="pagine.sentinella-testo" {...T('pagine.scrivi-wa')} /><a className="btn alt" href="/#scopri" {...T('pagine.torna-feste')} /></div>
          </section>
        </div>
      </main>
    </Cornice>
  )
}
