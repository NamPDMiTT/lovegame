// Service worker: lưu sẵn toàn bộ game để mở như app và chơi được khi không có mạng.
// Sửa game xong thì tăng VERSION để máy người chơi tải bản mới.
const VERSION = "love-v1";
const FILES = [
  "./", "index.html", "config.js", "manifest.webmanifest", "css/style.css",
  "js/effects.js", "js/main.js", "js/characters.js",
  "js/scenes/intro.js", "js/scenes/catchHearts.js", "js/scenes/quiz.js", "js/scenes/memories.js",
  "js/scenes/puzzle.js", "js/scenes/rescue.js", "js/scenes/confess.js",
  "assets/photos/1.jpg", "assets/photos/2.jpg", "assets/photos/3.jpg", "assets/photos/4.jpg",
  "assets/photos/5.jpg", "assets/photos/6.jpg", "assets/photos/catch.jpg", "assets/photos/puzzle.jpg",
  "assets/photos/final.jpg", "assets/music/in-love.mp3",
  "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/apple-touch-icon.png", "assets/icons/favicon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c =>
    // từng file một: thiếu file nào (vd chưa có nhạc) thì bỏ qua, không làm hỏng cả bộ
    Promise.all(FILES.map(f => c.add(f).catch(() => {})))
  ).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // font Google: dùng bản đã lưu, cập nhật ngầm
  if (url.hostname.endsWith("googleapis.com") || url.hostname.endsWith("gstatic.com")) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.headers.has("range")) return;                  // nhạc phát theo đoạn: để trình duyệt tự lo
  // file của game: lấy bản đã lưu trước, không có thì tải mạng rồi lưu lại
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => req.mode === "navigate" ? caches.match("index.html") : undefined)));
});
