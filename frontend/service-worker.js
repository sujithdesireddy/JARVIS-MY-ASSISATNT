"use strict";
const CACHE = "jarvis-shell-v15";
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/css/styles.css",
  "./assets/images/theme-ironman.svg",
  "./assets/images/theme-jarvis.svg",
  "./assets/images/theme-emerald.svg",
  "./assets/images/theme-daylight.svg",
  "./assets/images/theme-obsidian.svg",
  "./assets/images/theme-arc-reactor.svg",
  "./assets/js/core/notes-storage.js",
  "./assets/js/core/command-registry.js",
  "./assets/js/core/calculator.js",
  "./assets/js/app.js",
  "./assets/icons/jarvis.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    caches.match(request).then((cached) =>
      cached ||
      fetch(request)
        .then((response) => {
          if (response.ok && request.destination !== "document") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match("./index.html"))
    )
  );
});
