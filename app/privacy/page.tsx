import type { Metadata } from 'next'
import Cornice from '@/components/Cornice'

export const metadata: Metadata = { title: 'Privacy', description: 'Quali dati tratta Mammuth, perché e come chiederne la cancellazione.' }

const EMAIL = 'mammuth.ev@gmail.com'

export default function Privacy() {
  return (
    <Cornice>
      <main>
        <div className="wrap pad">
          <h1>Privacy</h1>
          <p className="lead">Per usare Mammuth non serve un account e non usiamo cookie. Riceviamo i tuoi dati solo se ci scrivi.</p>
          <section>
            <h2>Chi tratta i dati</h2>
            <p style={{ marginTop: 8 }}>Leonardo Adriano Chelariu, KREATIO UNIVERSAL SYSTEM™ Code 3620. Per ogni richiesta: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
          </section>
          <section>
            <h2>Quando ci scrivi su WhatsApp</h2>
            <ul>
              <li>Riceviamo il numero, il nome del profilo, il testo e le foto che scegli di mandare.</li>
              <li>Li usiamo per risponderti e per verificare la festa, sulla base del consenso che dai inviando il messaggio.</li>
              <li>Il tuo numero non viene pubblicato e i dati non vengono venduti.</li>
              <li>Nome della festa, data, luogo e fonte possono entrare nella scheda pubblica.</li>
              <li>Conserviamo i messaggi finché servono alla verifica. Puoi chiederne prima la cancellazione.</li>
              <li>Il messaggio passa da WhatsApp, che applica la propria informativa.</li>
            </ul>
          </section>
          <section>
            <h2>Quando usi il sito</h2>
            <ul>
              <li>Feste salvate, raccolte e aspetto chiaro o scuro restano sul tuo dispositivo. Li cancelli svuotando i dati del sito.</li>
              <li>La posizione si usa solo se tocchi «Vicino a me» e dai il permesso. Serve a calcolare le distanze sul tuo dispositivo, arrotondata a circa un chilometro: non la riceviamo e non la conserviamo.</li>
              <li>Quando scansioni una locandina, la foto viene letta sul tuo dispositivo: non la riceviamo. Foto, scheda e correzioni restano lì finché elimini la bozza. Riceviamo solo il messaggio che decidi di mandare su WhatsApp.</li>
              {process.env.VERCEL_ENV !== 'production' && <li>Solo nella versione di prova, quando la pagina di scansione dice che il motore è attivo, la foto va a Mistral, un fornitore europeo, che la legge. Mammuth non la conserva: tiene titolo, data, luogo, fonte e correzioni, senza persone né contatti. Per cercare la fonte invia a Mistral anche titolo, comune e anno.</li>}
              <li>Le ultime cinque ricerche restano sul tuo dispositivo. Le cancelli dalla pagina Cerca.</li>
              <li>Chi riceve il link di una raccolta ne legge il titolo e le tappe: non scriverci dati personali.</li>
              <li>Il sito è ospitato da Vercel, che per farlo funzionare tratta dati tecnici come l’indirizzo IP.</li>
              <li>I link verso mappe, calendario e fonti aprono siti con regole proprie.</li>
            </ul>
          </section>
          <section>
            <h2>I tuoi diritti</h2>
            <p style={{ marginTop: 8 }}>Puoi chiedere di vedere, correggere, cancellare o ricevere i tuoi dati, opporti al loro uso e ritirare il consenso. Scrivi a <a href={`mailto:${EMAIL}`}>{EMAIL}</a>: rispondiamo entro 30 giorni. Puoi anche presentare reclamo al <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener">Garante per la protezione dei dati personali</a>.</p>
          </section>
          <p className="note">Ultimo aggiornamento: 28 dicembre 2026.</p>
        </div>
      </main>
    </Cornice>
  )
}
