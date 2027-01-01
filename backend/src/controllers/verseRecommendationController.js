/* Controller cho nghiệp vụ đề xuất câu Kinh Thánh hoàn chỉnh.
 *
 * Controller CHỈ làm 4 việc:
 *   1. Nhận dữ liệu người dùng gửi lên (chỉ trường `message`).
 *   2. Kiểm tra dữ liệu đầu vào.
 *   3. Gọi verseRecommendationService.recommendVerse().
 *   4. Chuẩn hóa HTTP Response và xử lý lỗi.
 *
 * KHÔNG đặt logic AI, xác thực chủ đề hay chọn câu Kinh Thánh ở đây;
 * toàn bộ nghiệp vụ (phân tích -> xác thực chủ đề -> tìm câu -> xếp hạng)
 * nằm trong verseRecommendationService.
 */

const verseRecommendationService = require("../services/verseRecommendationService");
const { MAX_INPUT_LENGTH } = require("../prompt/verseAnalysisPrompt");

// Hàm dùng chung để trả lỗi theo đúng một định dạng
const sendError = (res, statusCode, message) => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

/**
 * POST /api/verses/recommend
 * Body: { "message": "Nội dung người dùng muốn chia sẻ" }
 *
 * Thành công (HTTP 200):
 *   {
 *     success: true,
 *     data: {
 *       status: "MATCHED" | "NO_MATCH" | "OUT_OF_SCOPE" | "UNCERTAIN",
 *       language: "vi" | "en",
 *       verse?: { verseId, bookId, bookNameVi, bookNameEn, chapter, verse,
 *                 contentVi, contentEn, translationVi, translationEn }
 *     }
 *   }
 *
 * Lỗi đầu vào (HTTP 400):
 *   { success: false, message: "..." }
 *
 * Lỗi hệ thống (HTTP 500):
 *   { success: false, message: "..." }
 */
const recommendVerse = async (req, res) => {
  try {
    // ------------------------------------------------------------
    // Bước 1. Nhận dữ liệu đầu vào
    // ------------------------------------------------------------
    // Chỉ đọc đúng trường `message`.
    // Mọi trường khác do client tự gửi lên (topic, verseId, status, ...)
    // đều bị bỏ qua -> không tin tưởng dữ liệu do client cung cấp.
    const rawMessage = req.body?.message;

    // ------------------------------------------------------------
    // Bước 2. Kiểm tra dữ liệu đầu vào
    // ------------------------------------------------------------
    if (typeof rawMessage !== "string") {
      return sendError(res, 400, "Nội dung chia sẻ phải là chuỗi ký tự.");
    }

    const message = rawMessage.trim();

    if (!message) {
      return sendError(res, 400, "Nội dung không được để trống.");
    }

    if (message.length > MAX_INPUT_LENGTH) {
      return sendError(
        res,
        400,
        `Nội dung không được vượt quá ${MAX_INPUT_LENGTH} ký tự.`,
      );
    }

    // ------------------------------------------------------------
    // Bước 3. Gọi Service (toàn bộ nghiệp vụ nằm trong Service)
    // ------------------------------------------------------------
    const result = await verseRecommendationService.recommendVerse(message);

    // ------------------------------------------------------------
    // Bước 4. Trả kết quả
    // ------------------------------------------------------------
    // MATCHED / NO_MATCH / OUT_OF_SCOPE / UNCERTAIN đều là kết quả
    // xử lý hợp lệ của nghiệp vụ -> HTTP 200.
    // Frontend căn cứ vào `data.status` để hiển thị phù hợp.
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    // Không trả chi tiết lỗi nội bộ (Gemini, database, stack trace...) ra ngoài.
    // Không log nội dung người dùng để bảo đảm nguyên tắc không lưu tâm sự.
    console.error(
      "[verseRecommendationController] recommendVerse error:",
      error?.message || error,
    );

    return sendError(
      res,
      500,
      "Không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau.",
    );
  }
};

module.exports = {
  recommendVerse,
};
