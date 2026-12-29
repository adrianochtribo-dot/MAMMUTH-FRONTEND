/* Uso senza rete. Con la rete vale sempre la versione nuova; la copia sul dispositivo serve quando la rete manca o tarda.
   Si tengono solo file di Mammuth: nessuna richiesta verso altri siti, nessuna risposta delle API. */
const COPIA = 'mammuth-1', ATTESA = 4000;
const mia = u => u.origin === location.origin && !u.pathname.startsWith('/api/') && !/\/(ocr|orecchio)\/.*\.(bin|wasm|json|wasm\.js)$/.test(u.pathname);
const chiave = u => u.origin + u.pathname;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('mammuth-') && k !== COPIA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const metti = async (k, r) => { if (r.ok && r.type === 'basic' && !r.redirected) try { await (await caches.open(COPIA)).put(k, r.clone()); } catch { /* spazio finito: si va avanti con la rete */ } return r; };
self.addEventListener('message', e => { const l = [...new Set((e.data?.tieni || []).map(u => chiave(new URL(u, location.origin))))].map(u => new URL(u)).filter(mia); e.waitUntil(caches.open(COPIA).then(async c => { let ok = true; for (const u of l) if (!await c.match(u.href)) ok = await fetch(u).then(async r => { await metti(u.href, r); return r.ok; }, () => false) && ok; if (ok) e.source?.postMessage({ pronta: true }); })); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || !mia(u) || q.headers.has('range')) return; const k = chiave(u);
  // I file con l'impronta nel nome non cambiano mai, le foto quasi mai: prima la copia.
  if (/^\/_next\/static\/|\.(jpe?g|png|webp|woff2)$/.test(u.pathname)) return e.respondWith(caches.match(k).then(r => r || fetch(q).then(x => metti(k, x))));
  const rete = fetch(q).then(r => metti(k, r)); e.waitUntil(rete.catch(() => {}));
  e.respondWith(caches.match(k).then(c => c ? Promise.race([rete.catch(() => c), new Promise(ok => setTimeout(() => ok(c), ATTESA))]) : rete.catch(async err => { if (q.mode !== 'navigate') throw err; const casa = await caches.match(location.origin + '/'); if (!casa) throw err; return casa; })));
});

// Avvisi dell'organizzatore: si mostrano sempre, come chiede Safari, e aprono la pagina della festa.
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { /* messaggio illeggibile */ } e.waitUntil(self.registration.showNotification(d.titolo || 'Mammuth', { body: d.testo || '', icon: '/icone/icona-192.png', data: d.ed, tag: d.ed && `${d.ed}-${Date.now()}` })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const u = new URL(e.notification.data ? `/#e-${e.notification.data}` : '/', location.origin).href; e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].navigate(u).then(c => c?.focus()) : clients.openWindow(u))); });
