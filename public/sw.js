// Catarina staff service worker: shows push notifications even when the app is closed.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Catarina", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Catarina";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      requireInteraction: true,
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      vibrate: [200, 100, 200, 100, 200],
      timestamp: Date.now(),
      data: { url: data.url || "/staff" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/staff", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const win of windows) {
        if (new URL(win.url).pathname.startsWith("/staff") && "focus" in win) {
          win.navigate(url).catch(() => {});
          return win.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
