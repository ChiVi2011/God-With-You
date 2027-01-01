const express = require("express");
const verseRoutes = require("./routes/verseRoutes");

const app = express();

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
