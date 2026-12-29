// La navigazione è una sola, in tutte le pagine. La riempie e la governa public/mammuth/tasto.js, lo stile è in tasto.css.
import { etichetta } from '@/lib/testi'

export default function Tasto() {
  return <nav id="tasto" className="tasto" {...etichetta('tasto.sezioni')} dangerouslySetInnerHTML={{ __html: '' }} />
}
