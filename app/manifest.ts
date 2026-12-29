import type { MetadataRoute } from 'next'
import { testo } from '@/lib/testi'

// Le altre lingue hanno il loro manifesto, scritto da scripts/lingue/compila.mjs: lingua.js lo mette al posto di questo.
// Permette di installare Mammuth su Android, Windows, Mac e iPhone senza passare da uno store.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: testo('titolo.home'),
    short_name: 'Mammuth',
    description: testo('titolo.descrizione'),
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
      { name: testo('manifesto.cerca'), url: '/#cerca' },
      { name: testo('titolo.lens'), url: '/lens' },
      { name: testo('manifesto.calendario'), url: '/#calendario' },
      { name: testo('manifesto.mappa'), url: '/#mappa' },
    ],
  }
}
