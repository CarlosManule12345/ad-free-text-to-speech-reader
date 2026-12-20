/* Service worker: hace la app instalable, la abre aunque no haya conexión y activa el aislamiento
   (COOP/COEP) que el navegador exige para usar varios núcleos del procesador (SharedArrayBuffer).
   GitHub Pages no permite poner esas cabeceras, así que se añaden aquí a las respuestas propias.
   Siempre intenta primero la red, para que las actualizaciones se vean al instante. */
const CACHE = 'lector-ia-v2';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']).catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

// "credentialless" aísla la página sin romper lo que viene de otros sitios (Analytics, fuentes, CDN).
// Los navegadores que no lo entienden (Safari) lo ignoran y la app sigue con un solo hilo, como antes.
function isolate(res) {
  if (!res || res.status === 0 || res.type === 'opaque' || res.type === 'opaqueredirect') return res;
  const h = new Headers(res.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'credentialless');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;
  e.respondWith(
    fetch(r)
      .then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return isolate(res); })
      .catch(() => caches.match(r).then(m => isolate(m) || caches.match('index.html').then(isolate)))
  );
});
