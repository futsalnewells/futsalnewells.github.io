'use strict';
/* Guarda la app en el dispositivo para que abra rápido y se pueda instalar. Los datos van siempre por Firebase. */
const V = 'futsal-v14';
const SHELL = ["./", "index.html", "manifest.webmanifest", "css/app.css", "css/avance.css", "css/carpeta-doc.css", "css/carpeta.css", "css/estadio.css", "css/mercado.css", "css/nube.css", "css/tablero.css", "css/vistas.css", "js/avance.js", "js/carpeta-base.js", "js/carpeta.js", "js/config.js", "js/core.js", "js/estadio.js", "js/nube.js", "js/pdf.js", "js/prop.js", "js/ui.js", "fonts/barlow-400.woff2", "fonts/barlow-500.woff2", "fonts/barlow-600.woff2", "fonts/barlow-700.woff2", "fonts/big-shoulders-display-700.woff2", "fonts/big-shoulders-display-800.woff2", "fonts/big-shoulders-display-900.woff2", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put('index.html', cp)); return r; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(e.request).then(hit => { const net = fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; }).catch(() => hit); return hit || net; }));
});
