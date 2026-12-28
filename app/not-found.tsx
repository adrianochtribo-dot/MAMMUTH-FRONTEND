import Cornice from '@/components/Cornice'

export default function NonTrovata() {
  return (
    <Cornice>
      <main>
        <div className="wrap pad">
          <h1>Pagina non trovata</h1>
          <p className="lead">Il link è incompleto, oppure la festa ha cambiato indirizzo.</p>
          <div className="row"><a className="btn" href="/#cerca">Trova una festa</a></div>
        </div>
      </main>
    </Cornice>
  )
}
