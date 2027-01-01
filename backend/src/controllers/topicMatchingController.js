/* Controller cho nghiệp vụ xác thực chủ đề Kinh Thánh (bước 2 của luồng).
 *
 * Controller CHỈ làm 4 việc:
 *   1. Nhận danh sách chủ đề đã phân tích (topicId + score).
 *   2. Kiểm tra dữ liệu đầu vào.
 *   3. Gọi topicMatchingService.resolveTopics().
 *   4. Chuẩn hóa HTTP Response và xử lý lỗi.
 *
 * Nguyên tắc bảo mật:
 * - KHÔNG nhận tên chủ đề, mô tả, từ khóa hay dữ liệu Kinh Thánh do client gửi.
 * - Chỉ nhận `topicId` + `score`; thông tin chủ đề trả về LUÔN được lấy lại
 *   từ MongoDB (BibleTopic đang hoạt động), không tin dữ liệu client.
 * - Endpoint này chỉ trả chủ đề; câu Kinh Thánh cuối cùng chỉ được chọn
 *   ở POST /api/verses/recommend (server tự phân tích lại từ `message`).
 */

const topicMatchingService = require("../services/topicMatchingService");

// Số chủ đề tối đa được nhận (bằng giới hạn MAX_TOPICS của phân tích)
const MAX_TOPICS = 3;

// Hàm dùng chung để trả lỗi theo đúng một định dạng
const sendError = (res, statusCode, message) => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

/**
 * POST /api/verses/topics
 * Body: {
 *   "topics": [
 *     { "topicId": "PEACE", "score": 0.9 }
 *   ]
 * }
 *
 * Thành công (HTTP 200):
 *   {
 *     success: true,
 *     data: {
 *       topics: [
 *         {
 *           topicId, topicNameVi, topicNameEn, descriptionVi, descriptionEn,
 *           keywords, relevanceScore
 *         }
 *       ]
 *     }
 *   }
 *
 * Lỗi đầu vào (HTTP 400) / lỗi hệ thống (HTTP 500):
 *   { success: false, message: "..." }
 */
const matchTopics = async (req, res) => {
  try {
    // ------------------------------------------------------------
    // Bước 1. Nhận dữ liệu đầu vào (chỉ đúng trường `topics`)
    // ------------------------------------------------------------
    const rawTopics = req.body?.topics;

    // ------------------------------------------------------------
    // Bước 2. Kiểm tra dữ liệu đầu vào
    // ------------------------------------------------------------
    if (!Array.isArray(rawTopics) || rawTopics.length === 0) {
      return sendError(res, 400, "Danh sách chủ đề phải là mảng không rỗng.");
    }

    if (rawTopics.length > MAX_TOPICS) {
      return sendError(res, 400, `Chỉ chấp nhận tối đa ${MAX_TOPICS} chủ đề.`);
    }

    // Chỉ giữ lại đúng 2 trường cần thiết, bỏ mọi trường client gửi thêm
    const selectedTopics = [];

    for (const item of rawTopics) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return sendError(res, 400, "Dữ liệu chủ đề không hợp lệ.");
      }

      const { topicId, score } = item;

      if (typeof topicId !== "string" || !topicId.trim()) {
        return sendError(res, 400, "topicId không hợp lệ.");
      }

      if (
        typeof score !== "number" ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 1
      ) {
        return sendError(res, 400, "score phải là số trong khoảng 0 đến 1.");
      }

      selectedTopics.push({
        topicId: topicId.trim(),
        score,
      });
    }

    // ------------------------------------------------------------
    // Bước 3. Gọi Service xác thực chủ đề trong MongoDB
    // ------------------------------------------------------------
    const matchedTopics = await topicMatchingService.resolveTopics(
      selectedTopics,
    );

    // ------------------------------------------------------------
    // Bước 4. Chuẩn hóa dữ liệu trả về (bỏ các trường nội bộ của DB)
    // ------------------------------------------------------------
    const topics = matchedTopics.map((topic) => ({
      topicId: topic.topicId,
      topicNameVi: topic.topicNameVi,
      topicNameEn: topic.topicNameEn,
      descriptionVi: topic.descriptionVi || "",
      descriptionEn: topic.descriptionEn || "",
      keywords: Array.isArray(topic.keywords) ? topic.keywords : [],
      // relevanceScore ở đây là TopicScore tổng hợp của chủ đề
      relevanceScore: topic.relevanceScore,
    }));

    return res.status(200).json({
      success: true,
      data: { topics },
    });
  } catch (error) {
    console.error(
      "[topicMatchingController] matchTopics error:",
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
  matchTopics,
};
