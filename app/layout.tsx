import type { Metadata, Viewport } from 'next'
import { Anton, Archivo, Figtree } from 'next/font/google'
import '../public/mammuth/app.css'
import '../public/mammuth/tasto.css'
import '../public/mammuth/luoghi.css'
import '../public/mammuth/belfort.css'
import './sito.css'

const figtree = Figtree({ subsets: ['latin', 'latin-ext'], variable: '--figtree', display: 'swap' })
// I caratteri dell'apertura Castel Belfort.
const archivo = Archivo({ subsets: ['latin', 'latin-ext'], variable: '--archivo', style: ['normal', 'italic'], display: 'swap' })
const anton = Anton({ weight: '400', subsets: ['latin', 'latin-ext'], variable: '--anton', display: 'swap' })

const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'mammuth-frontend.vercel.app'
const descrizione = 'Sagre, feste religiose e tradizioni nel mondo, con data, luogo e fonte controllabile.'

export const metadata: Metadata = {
  metadataBase: new URL(`https://${dominio}`),
  title: { default: 'Mammuth, sagre e tradizioni', template: '%s | Mammuth' },
  description: descrizione,
  icons: { icon: '/icone/icona-192.png', apple: '/icone/icona-180.png' },
  appleWebApp: { capable: true, title: 'Mammuth', statusBarStyle: 'default' },
  other: { 'mobile-web-app-capable': 'yes' },
  openGraph: { siteName: 'Mammuth', locale: 'it_IT', type: 'website', title: 'Mammuth, sagre e tradizioni', description: descrizione },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${figtree.variable} ${archivo.variable} ${anton.variable}`} suppressHydrationWarning>
      {/* Prima dello stile e senza attesa, così la pagina non lampeggia. */}
      <head><script src="/mammuth/tema.js" /><script defer src="/mammuth/tasto.js" /></head>
      <body>{children}</body>
    </html>
  )
}
