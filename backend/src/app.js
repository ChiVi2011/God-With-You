const express = require("express");
const verseRoutes = require("./routes/verseRoutes");

const app = express();

// ========================================
// CORS
// ========================================
// [SỬA] Frontend có thể được deploy ở domain khác (ví dụ Render Static Site)
// nên backend phải trả header CORS, nếu không trình duyệt sẽ chặn request.
// - CLIENT_URL: danh sách origin được phép, cách nhau bởi dấu phẩy.
//   Không đặt -> cho phép mọi origin ("*"); API không dùng cookie/session.
const ALLOWED_ORIGINS = (process.env.CLIENT_URL || "*")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (ALLOWED_ORIGINS.includes("*")) {
    res.setHeader("Access-Control-Allow-Origin", "*");
  } else if (origin && ALLOWED_ORIGINS.includes(origin.replace(/\/+$/, ""))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }

  // Trình duyệt gửi request OPTIONS (preflight) trước POST JSON khác origin
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

// ========================================
// HEALTH CHECK
// ========================================
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "God With You API is running",
  });
});

// ========================================
// API NGHIỆP VỤ
// ========================================
// POST /api/verses/recommend
app.use("/api/verses", verseRoutes);

// ========================================
// XỬ LÝ LỖI CHUNG
// ========================================

// Đường dẫn API không tồn tại -> trả JSON thống nhất thay vì HTML mặc định
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Không tìm thấy đường dẫn API.",
  });
});

// Middleware xử lý lỗi (đủ 4 tham số để Express nhận diện).
// Ví dụ: body gửi lên không phải JSON hợp lệ -> express.json() ném lỗi vào đây.
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Dữ liệu gửi lên không phải JSON hợp lệ.",
    });
  }

  console.error("[app] Unhandled error:", err?.message || err);

  if (res.headersSent) {
    return next(err);
  }

  return res.status(500).json({
    success: false,
    message: "Lỗi máy chủ.",
  });
});

module.exports = app;
