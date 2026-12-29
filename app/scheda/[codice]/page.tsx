import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Cornice from '@/components/Cornice'
import { T } from '@/lib/testi'
import Mammuth from '@/components/Mammuth'
import { schede } from '@/lib/schede'

type Props = { params: { codice: string } }

export const dynamicParams = false
export const generateStaticParams = () => [...schede().keys()].map(codice => ({ codice }))

export function generateMetadata({ params }: Props): Metadata {
  const s = schede().get(params.codice)
  if (!s) return {}
  const description = `${s.quando}. ${s.dove}. ${s.perche}`
  return {
    title: s.titolo,
    description,
    alternates: { canonical: `/scheda/${s.codice}` },
    // Nell'anteprima di un link non si può scrivere «Foto illustrativa»: una foto che non mostra la festa resta fuori.
    openGraph: { siteName: 'Mammuth', locale: 'it_IT', type: 'article', title: s.titolo, description, images: s.foto && !s.foto.place ? [{ url: s.foto.src, alt: s.foto.alt }] : [] },
  }
}

// Il testo è già nella pagina: si legge anche prima che parta l'app, e lo leggono WhatsApp e i motori di ricerca.
export default function PaginaScheda({ params }: Props) {
  const s = schede().get(params.codice)
  if (!s) notFound()
  return (
    <Cornice>
      {s.eventi.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s.eventi).replace(/</g, '\\u003c') }} />}
      <main id="view" data-originale>
        <div className="wrap pad">
          <h1>{s.titolo}</h1>
          <p className="lead">{s.quando}</p>
          <p>{s.dove}</p>
          <section><h2 {...T('pagine.perche')} /><p className="why">{s.perche}</p></section>
          {s.date.length > 0 && <section><h2 {...T('pagine.date')} /><ul>{s.date.map(d => <li key={d.codice} id={d.codice}><b>{d.quando}</b>, {d.titolo}. {d.dove}</li>)}</ul></section>}
          <section><h2 {...T('pagine.fonti')} /><ul className="src">{s.fonti.map(f => <li key={f.url}><a href={f.url}>{f.name}</a></li>)}</ul></section>
        </div>
      </main>
      <Mammuth scheda={s.codice} />
      <div id="toast" role="status" />
    </Cornice>
  )
}
