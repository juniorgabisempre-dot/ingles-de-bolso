// Gerado por ferramentas/build.py. Guarda o app no aparelho para abrir sem internet.
const V = 'ingles-app-0dfc09f8b2', AUDIO = 'audios-v1', FILES = ["./", "index.html", "app.js", "estilo.css", "licoes.json", "modulos.json", "etapas.json", "manifest.webmanifest", "fontes/titulo.woff2", "icone-180.png", "icone-512.png", "escudo.png"];
// O endereço github.io é dividido com outros projetos da mesma conta: só mexe nos caches deste app.
self.addEventListener('install', e => e.waitUntil(
  caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('ingles-app-') || /^app-[0-9a-f]{10}$/.test(k)) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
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
