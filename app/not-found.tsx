import Cornice from '@/components/Cornice'
import { T } from '@/lib/testi'

export default function NonTrovata() {
  return (
    <Cornice>
      <main>
        <div className="wrap pad">
          <h1 {...T('pagine.404-t')} />
          <p className="lead" {...T('pagine.404-p')} />
          <div className="row"><a className="btn" href="/#cerca" {...T('pagine.trova')} /></div>
        </div>
      </main>
    </Cornice>
  )
}
