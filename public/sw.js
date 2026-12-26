// 旧版の登録が更新を確認する URL。新規のページからは登録しない。
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(retire());
});

async function retire() {
  const keys = await caches.keys();
  const owned = keys.filter((key) => /^(?:opentore|repbase)-[a-f0-9]{16}$/.test(key));
  await Promise.all(owned.map((key) => caches.delete(key)));
  await self.registration.unregister();
}
