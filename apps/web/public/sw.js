async function visitorLang() {
  try {
    const saved = await (await caches.open("alertyy-prefs")).match("/__lang");
    if (saved) return await saved.text();
  } catch (_) {}
  const base = (self.navigator.language || "en").slice(0, 2).toLowerCase();
  return ["en", "es", "ru"].includes(base) ? base : "en";
}

const FALLBACK_BODY = { en: "There is a new signal.", es: "Hay una nueva señal.", ru: "Появился новый сигнал." };

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data.json() || {}; } catch (_) {}
  event.waitUntil(visitorLang().then((lang) => {
    const text = (payload.i18n && (payload.i18n[lang] || payload.i18n.en)) || payload;
    return self.registration.showNotification(text.title || "Alertyy", {
      body: text.body || FALLBACK_BODY[lang] || FALLBACK_BODY.en,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: payload.tag || "release-radar",
      renotify: true,
      data: { url: payload.url || "/now" },
    });
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/now", self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        client.navigate(target);
        return client.focus();
      }
    }
    return clients.openWindow(target);
  }));
});
