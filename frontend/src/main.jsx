import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

// [SỬA] Đăng ký service worker ở bản production để trình duyệt coi trang là app
// cài được (icon khi lưu ra màn hình chính, mở dạng app riêng). Không dùng ở dev.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Đăng ký lỗi không ảnh hưởng chức năng chính của trang
    });
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
