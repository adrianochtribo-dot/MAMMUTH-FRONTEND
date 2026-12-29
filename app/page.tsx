import Cornice from '@/components/Cornice'
import { etichetta } from '@/lib/testi'
import Mammuth from '@/components/Mammuth'

export default function Home() {
  return (
    <Cornice>
      <main id="view">
        <div className="wrap wait" role="status" {...etichetta('pagine.carico')}>
          <i style={{ height: 230 }} /><i style={{ height: 28, width: '60%' }} /><i style={{ height: 180 }} />
        </div>
      </main>
      <Mammuth />
      <div id="toast" role="status" />
    </Cornice>
  )
}
