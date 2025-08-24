const CACHE_NAME = "sansu-game-v1"
const urlsToCache = [
  "/",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/sounds/correct.mp3",
  "/sounds/incorrect.mp3",
  "/images/happy-character.png",
]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache)
    }),
  )
})

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // キャッシュにあればそれを返す、なければネットワークから取得
      if (response) {
        return response
      }
      return fetch(event.request)
    }),
  )
})

// PWAインストールプロンプトの処理
self.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault()
  // インストールプロンプトを保存
  window.deferredPrompt = event
})
