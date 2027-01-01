/* Controller cho nghiệp vụ phân tích nội dung người dùng (bước 1 của luồng).
 *
 * Controller CHỈ làm 4 việc:
 *   1. Nhận nội dung người dùng (trường `message`).
 *   2. Kiểm tra dữ liệu đầu vào.
 *   3. Gọi Service phân tích (verseAnalysisService).
 *   4. Chuẩn hóa HTTP Response và xử lý lỗi.
 */

const verseAnalysisService = require("../services/verseAnalysisService");
const { MAX_INPUT_LENGTH } = require("../prompt/verseAnalysisPrompt");

// Hàm dùng chung để trả lỗi theo đúng một định dạng
const sendError = (res, statusCode, message) => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

/**
 * POST /api/verses/analyze
 * Body: { "message": "Nội dung người dùng muốn chia sẻ" }
 *
 * Thành công (HTTP 200):
 *   {
 *     success: true,
 *     data: {
 *       status: "IN_SCOPE" | "OUT_OF_SCOPE" | "UNCERTAIN",
 *       language: "vi" | "en",
 *       summary: "...",
 *       keywords: [...],
 *       topics: [{ topicId, topicNameVi, topicNameEn, score }]
 *     }
 *   }
 *
 * Lỗi đầu vào (HTTP 400):
 *   { success: false, message: "..." }
 *
 * Lỗi hệ thống (HTTP 500):
 *   { success: false, message: "..." }
 */
const analyzeMessage = async (req, res) => {
  try {
    // ------------------------------------------------------------
    // Bước 1. Nhận dữ liệu đầu vào
    // ------------------------------------------------------------
    // Chỉ đọc đúng trường `message`; mọi trường khác do client gửi lên đều bị bỏ qua.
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
    // Bước 3. Gọi Service phân tích (Gemini)
    // ------------------------------------------------------------
    const analysis = await verseAnalysisService.analyzeUserMessage(message);

    // ------------------------------------------------------------
    // Bước 4. Trả kết quả
    // ------------------------------------------------------------
    // IN_SCOPE / OUT_OF_SCOPE / UNCERTAIN đều là kết quả hợp lệ -> HTTP 200
    return res.status(200).json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    // Không trả chi tiết lỗi nội bộ ra ngoài, không log nội dung người dùng
    console.error(
      "[verseAnalysisController] analyzeMessage error:",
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
  analyzeMessage,
};
