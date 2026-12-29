import it from '@/lingue/it.json'

// Le pagine nascono in italiano sul server; public/mammuth/lingua.js sostituisce i testi prima che si vedano, usando la stessa chiave.
type Chiave = keyof typeof it
export const testo = (k: Chiave): string => it[k]
export const T = (k: Chiave) => ({ 'data-t': k, suppressHydrationWarning: true, dangerouslySetInnerHTML: { __html: it[k] } })
export const etichetta = (k: Chiave) => ({ 'data-t-label': k, 'aria-label': it[k], suppressHydrationWarning: true })

// Il nome di ogni lingua è scritto nella lingua stessa e non si traduce.
export const LINGUE = [['it', 'Italiano'], ['en', 'English'], ['ko', '한국어']]
