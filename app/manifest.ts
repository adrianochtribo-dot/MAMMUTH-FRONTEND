import type { MetadataRoute } from 'next'

// Permette di installare Mammuth su Android, Windows, Mac e iPhone senza passare da uno store.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Mammuth, sagre e tradizioni',
    short_name: 'Mammuth',
    description: 'GLOBAL FOLK & TRADITIONS - Where Communities Come Alive',
    lang: 'it',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/icone/icona-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icone/icona-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icone/icona-512-ritagliabile.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Cerca una festa', url: '/#cerca' },
      { name: 'Scansiona locandina', url: '/lens' },
      { name: 'Calendario', url: '/#calendario' },
      { name: 'Mappa', url: '/#mappa' },
    ],
  }
}
