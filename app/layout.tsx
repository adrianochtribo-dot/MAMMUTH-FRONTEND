import { testo } from '@/lib/testi'
import type { Metadata, Viewport } from 'next'
import { Anton, Archivo, Figtree } from 'next/font/google'
import '../public/mammuth/app.css'
import '../public/mammuth/tasto.css'
import '../public/mammuth/luoghi.css'
import '../public/mammuth/belfort.css'
import '../public/mammuth/strumenti.css'
import '../public/mammuth/regia.css'
import '../public/mammuth/porte.css'
import '../public/mammuth/vivo.css'
import '../public/mammuth/tocco.css'
import '../public/mammuth/festa.css'
import '../public/mammuth/home.css'
import '../public/mammuth/pagine.css'
import '../public/mammuth/lingua.css'
import './sito.css'

const figtree = Figtree({ subsets: ['latin', 'latin-ext'], variable: '--figtree', display: 'swap' })
// I caratteri dell'apertura Castel Belfort.
const archivo = Archivo({ subsets: ['latin', 'latin-ext'], variable: '--archivo', style: ['normal', 'italic'], display: 'swap' })
const anton = Anton({ weight: '400', subsets: ['latin', 'latin-ext'], variable: '--anton', display: 'swap' })

const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'mammuth-frontend.vercel.app'
const descrizione = testo('titolo.descrizione')

export const metadata: Metadata = {
  metadataBase: new URL(`https://${dominio}`),
  title: { default: testo('titolo.home'), template: '%s | Mammuth' },
  description: descrizione,
  icons: { icon: '/icone/icona-192.png', apple: '/icone/icona-180.png' },
  appleWebApp: { capable: true, title: 'Mammuth', statusBarStyle: 'default' },
  other: { 'mobile-web-app-capable': 'yes', 'mammuth-titolo': 'titolo.home' },
  openGraph: { siteName: 'Mammuth', locale: 'it_IT', type: 'website', title: testo('titolo.home'), description: descrizione },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${figtree.variable} ${archivo.variable} ${anton.variable}`} suppressHydrationWarning>
      {/* Prima dello stile e senza attesa, così la pagina non lampeggia. */}
      <head><script src="/mammuth/lingua.js" /><script src="/mammuth/tema.js" /><script defer src="/mammuth/tasto.js" /></head>
      {/* data-luce: l'aspetto di pagine.css. Le pagine fisse lo tengono, app.js lo toglie a Scopri e alla pagina di una festa. */}
      <body data-luce="" suppressHydrationWarning>{children}</body>
    </html>
  )
}
