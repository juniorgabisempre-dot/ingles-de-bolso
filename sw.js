// Gerado por ferramentas/build.py. Guarda o app no aparelho para abrir sem internet.
const V = 'app-191cf28082', AUDIO = 'audios-v1', FILES = ["./", "index.html", "app.js", "estilo.css", "licoes.json", "manifest.webmanifest", "fontes/titulo.woff2", "icone-180.png", "icone-512.png"];
self.addEventListener('install', e => e.waitUntil(
  caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('app-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.ics')) return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(e.request); }
    catch (err) { if (e.request.mode === 'navigate') return caches.match('./'); throw err; }
  })());
});
