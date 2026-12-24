// Minimal offline-friendly service worker: network-first for the app shell, never caches API calls.
const CACHE = "arogyatrack-shell-v3";
const SHELL = [
  "./",
  "index.html",
  "privacy.html",
  "manifest.json",
  "css/styles.css",
  "js/translations.js",
  "js/utils.js",
  "js/supabaseClient.js",
  "js/patient.js",
  "js/app.js",
  "vendor/lucide.min.js",
  "vendor/supabase.js",
  "assets/icon.svg",
  "assets/icon-192.png",
  "assets/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // Only handle our own static files; everything else (Supabase, fonts) goes straight to the network.
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("index.html")))
  );
});
