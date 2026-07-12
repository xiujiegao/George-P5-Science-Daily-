const CACHE_NAME = "p5-science-field-ops-v4";
const ASSETS = [
  "/",
  "/index.html",
  "/styles.css",
  "/science-data.js",
  "/app.js",
  "/manifest.json",
  "/icon.svg",
  "/assets/pages/day1_acsj_eoy_p2.jpg",
  "/assets/pages/day2_nanhua_eoy_p2.jpg",
  "/assets/pages/day3_rulang_eoy_p2.jpg",
  "/assets/pages/day4_acsj_wa3_p2.jpg",
  "/assets/pages/day5_aitong_wa3_p2.jpg",
  "/assets/pages/day6_nanhua_wa3_p2.jpg",
  "/assets/pages/day7_sthilda_wa3_p2.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
