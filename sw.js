/* =============================== 
   🌐 Service Worker - Story App (Submission 2)
   Fitur:
   - Cache shell (file statis)
   - Cache runtime (navigasi & assets)
   - Cache API (data stories Dicoding)
   - Push notification handler
================================== */

const CACHE_NAME = "story-app-shell-v3";
const RUNTIME_CACHE = "story-app-runtime-v3";
const API_CACHE = "story-app-api-v3";

const OFFLINE_URL = "./index.html";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./styles/styles.css",
  "./manifest.json",
  "./icons/icon-72x72.png",
  "./icons/icon-96x96.png",
  "./icons/icon-128x128.png",
  "./icons/icon-144x144.png",
  "./icons/icon-152x152.png",
  "./icons/icon-192x192.png",
  "./icons/icon-384x384.png",
  "./icons/icon-512x512.png",
];

// ===============================
// 📦 Install - simpan shell awal
// ===============================
self.addEventListener("install", (event) => {
  console.log("⚙️ Service Worker: Installing...");
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log("📦 Service Worker: Caching app shell");
        return cache.addAll(PRECACHE_URLS);
      })
      .then(() => self.skipWaiting())
      .catch((err) => console.error("❌ Cache error:", err))
  );
});

// ===============================
// ♻️ Activate - hapus cache lama
// ===============================
self.addEventListener("activate", (event) => {
  console.log("✅ Service Worker: Activating...");
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter(
              (name) =>
                name !== CACHE_NAME &&
                name !== RUNTIME_CACHE &&
                name !== API_CACHE
            )
            .map((name) => {
              console.log("🗑️ Deleting old cache:", name);
              return caches.delete(name);
            })
        );
      })
      .then(() => self.clients.claim())
  );
});

// ===============================
// 🚀 Fetch - intercept semua request
// ===============================
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // ========== 1️⃣ Caching untuk API Dicoding ==========
  if (url.origin === "https://story-api.dicoding.dev") {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        try {
          const res = await fetch(req);
          cache.put(req, res.clone());
          console.log("📡 API fetched from network:", req.url);
          return res;
        } catch (error) {
          const cachedRes = await cache.match(req);
          if (cachedRes) {
            console.log("📦 API served from cache:", req.url);
            return cachedRes;
          }
          return new Response(
            JSON.stringify({
              error: true,
              message: "Offline - tidak ada data di cache",
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        }
      })
    );
    return;
  }

  // ========== 2️⃣ Navigasi halaman (reload) ==========
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req)
            .then((res) => {
              return caches.open(RUNTIME_CACHE).then((cache) => {
                cache.put(req, res.clone());
                return res;
              });
            })
            .catch(() => caches.match(OFFLINE_URL))
      )
    );
    return;
  }

  // ========== 3️⃣ Aset lokal (CSS, JS, gambar, ikon, dll) ==========
  if (url.origin === location.origin) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req)
            .then((res) => {
              return caches.open(RUNTIME_CACHE).then((cache) => {
                cache.put(req, res.clone());
                return res;
              });
            })
            .catch(() => {
              console.warn("⚠️ Failed to fetch:", req.url);
            })
      )
    );
  }
});

// ===============================
// 🔔 Push Notification Handler
// ===============================
self.addEventListener("push", (event) => {
  console.log("🔔 Push notification received");

  let data = {
    title: "Dicoding Story",
    options: {
      body: "Ada cerita baru!",
      icon: "./icons/icon-192x192.png",
      badge: "./icons/icon-72x72.png",
      vibrate: [200, 100, 200],
      data: { url: "./index.html#/stories" },
    },
  };

  if (event.data) {
    try {
      const pushData = event.data.json();
      data.title = pushData.title || data.title;
      data.options.body = pushData.options?.body || data.options.body;
      console.log("📬 Push data:", pushData);
    } catch (e) {
      console.warn("⚠️ Failed to parse push data, using defaults");
    }
  }

  event.waitUntil(self.registration.showNotification(data.title, data.options));
});

// ===============================
// 🖱️ Notification Click Handler
// ===============================
self.addEventListener("notificationclick", (event) => {
  console.log("👆 Notification clicked");
  event.notification.close();

  const urlToOpen = event.notification.data?.url || "./index.html#/stories";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        // Cek apakah ada window yang sudah terbuka
        for (let client of windowClients) {
          if (client.url.includes(urlToOpen) && "focus" in client) {
            return client.focus();
          }
        }
        // Jika tidak ada, buka window baru
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});
