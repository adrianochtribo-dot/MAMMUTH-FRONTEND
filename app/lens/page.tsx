import type { Metadata } from 'next'
import Cornice from '@/components/Cornice'
import { testo } from '@/lib/testi'
import { WHATSAPP } from '@/lib/contatti'
import '../../public/mammuth/lens/lens.css'

export const metadata: Metadata = { title: testo('titolo.lens'), other: { 'mammuth-titolo': 'titolo.lens' }, description: testo('titolo.lens-descrizione') }

// L'ordine conta: ogni file usa quelli prima di lui.
const FILE = ['motore', 'lens/lettura', 'lens/regole', 'lens/motori', 'lens/riquadri', 'lens/scatto', 'lens/lens', 'lens/avvio']

// La pagina la disegna public/mammuth/lens/lens.js. Le parti pesanti della lettura si scaricano solo alla prima foto.
export default function Lens() {
  return (
    <Cornice>
      <main id="lens" className="lettore" data-numero={WHATSAPP} data-motore={process.env.VERCEL_ENV === 'production' ? undefined : '1'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '<div class="wrap pad"><h1 data-t="titolo.lens">Scansiona locandina</h1></div>' }} />
      {FILE.map(f => <script key={f} defer src={`/mammuth/${f}.js`} />)}
    </Cornice>
  )
}
