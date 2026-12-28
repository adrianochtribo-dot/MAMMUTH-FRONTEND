import Cornice from '@/components/Cornice'
import Mammuth from '@/components/Mammuth'

export default function Home() {
  return (
    <Cornice>
      <main id="view">
        <div className="wrap wait" role="status" aria-label="Carico le feste">
          <i style={{ height: 230 }} /><i style={{ height: 28, width: '60%' }} /><i style={{ height: 180 }} />
        </div>
      </main>
      <Mammuth />
      <nav className="tabs" aria-label="Sezioni"><div className="wrap" id="tabs" /></nav>
      <div id="toast" role="status" />
    </Cornice>
  )
}
