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
    ]
  },
}

module.exports = nextConfig
