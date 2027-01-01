import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // host: true để có thể mở thử trên điện thoại / iPad cùng mạng Wi-Fi
    host: true,
    port: 5173,
    proxy: {
      // Chuyển các request /api/... sang backend Express (PORT=5000)
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
