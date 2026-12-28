const unite = require('./lib/reindirizzi.json')

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Le foto hanno già una versione leggera: il servizio di ridimensionamento resta spento.
  images: { unoptimized: true },
  // Gli indirizzi della versione precedente continuano a funzionare. Temporanei, così un ritorno indietro resta possibile.
  async redirects() {
    return [
      { source: '/mappa', destination: '/#mappa', permanent: false },
      { source: '/eventi', destination: '/#cerca', permanent: false },
      { source: '/app', destination: '/#scopri', permanent: false },
      { source: '/evento/:id', destination: '/archivio', permanent: false },
      { source: '/community', destination: '/presidia', permanent: false },
      // Una pagina per festa: edizioni e appuntamenti aprono la loro data dentro quella pagina.
      ...Object.entries(unite).map(([codice, festa]) => ({ source: `/scheda/${codice}`, destination: `/scheda/${festa}#${codice}`, permanent: false })),
    ]
  },
}

module.exports = nextConfig
