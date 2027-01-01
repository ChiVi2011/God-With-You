/* [SỬA] Service worker tối giản cho God With You.
 *
 * Mục đích: giúp trình duyệt (đặc biệt Chrome/Android) coi trang là ứng dụng
 * cài được, nhờ đó "Thêm vào màn hình chính" hiện icon và mở dạng app riêng.
 *
 * Cố ý KHÔNG cache gì để tránh trả nội dung cũ sau mỗi lần deploy;
 * mọi request vẫn đi thẳng ra mạng như bình thường.
 */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Không gọi respondWith -> trình duyệt tự xử lý request như khi không có service worker.
});
