import type { Metadata } from 'next'
import Cornice from '@/components/Cornice'
import { T, testo } from '@/lib/testi'

export const metadata: Metadata = { title: testo('titolo.privacy'), other: { 'mammuth-titolo': 'titolo.privacy' }, description: testo('titolo.privacy-descrizione') }

export default function Privacy() {
  return (
    <Cornice>
      <main>
        <div className="wrap pad">
          <h1 {...T('pagine.privacy-1')} />
          <p className="lead" {...T('pagine.privacy-2')} />
          <section>
            <h2 {...T('pagine.privacy-3')} />
            <p style={{ marginTop: 8 }} {...T('pagine.privacy-4')} />
          </section>
          <section>
            <h2 {...T('pagine.privacy-5')} />
            <ul>
              <li {...T('pagine.privacy-6')} />
              <li {...T('pagine.privacy-7')} />
              <li {...T('pagine.privacy-8')} />
              <li {...T('pagine.privacy-9')} />
              <li {...T('pagine.privacy-10')} />
              <li {...T('pagine.privacy-11')} />
            </ul>
          </section>
          <section>
            <h2 {...T('pagine.privacy-12')} />
            <ul>
              <li {...T('pagine.privacy-13')} />
              <li {...T('pagine.privacy-14')} />
              <li {...T('pagine.privacy-15')} />
              {process.env.VERCEL_ENV !== 'production' && <li {...T('pagine.privacy-16')} />}
              {process.env.VERCEL_ENV !== 'production' && <li {...T('pagine.privacy-26')} />}
              <li {...T('pagine.privacy-24')} />
              <li {...T('pagine.privacy-25')} />
              <li {...T('pagine.privacy-17')} />
              <li {...T('pagine.privacy-18')} />
              <li {...T('pagine.privacy-19')} />
              <li {...T('pagine.privacy-29')} />
              <li {...T('pagine.privacy-20')} />
            </ul>
          </section>
          <section>
            <h2 {...T('pagine.privacy-21')} />
            <p style={{ marginTop: 8 }} {...T('pagine.privacy-22')} />
            <p style={{ marginTop: 8 }} {...T('pagine.privacy-27')} />
            <p style={{ marginTop: 8 }} {...T('pagine.privacy-28')} />
          </section>
          <p className="note" {...T('pagine.privacy-23')} />
        </div>
      </main>
    </Cornice>
  )
}
