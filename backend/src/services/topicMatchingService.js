/* Nghiệp vụ:
 * Xác thực và chấm điểm danh sách chủ đề do Gemini chọn dựa trên danh mục
 * chủ đề Kinh Thánh trong MongoDB (BibleTopic).
 *
 * Luồng dữ liệu:
 *   topics (kết quả phân tích của Gemini: [{ topicId, score }])
 *     -> đối chiếu BibleTopic đang hoạt động (isActive = true) theo topicId
 *     -> chuẩn hóa dữ liệu, lọc theo ngưỡng điểm, sắp xếp, giới hạn số lượng
 *
 * Công thức tính điểm:
 *   TopicScore = score do Gemini chấm cho chủ đề (0..1)
 * - Chỉ giữ chủ đề có TopicScore >= MIN_TOPIC_SCORE.
 * - Sắp xếp giảm dần theo TopicScore, lấy tối đa MAX_TOPICS chủ đề.
 * - Không tin dữ liệu tên/mô tả do client gửi lên: mọi thông tin chủ đề đều
 *   được lấy lại từ MongoDB.
 */

const BibleTopic = require("../models/BibleTopic");

// Cấu hình giới hạn kết quả
const MAX_TOPICS = 3;
const MIN_TOPIC_SCORE = 0.3;

// Chuẩn hóa keywords: DB có thể lưu mảng hoặc chuỗi ngăn cách bởi dấu phẩy
const normalizeKeywords = (keywords) => {
  if (Array.isArray(keywords)) {
    return keywords
      .filter((keyword) => typeof keyword === "string")
      .map((keyword) => keyword.trim())
      .filter(Boolean);
  }

  if (typeof keywords === "string") {
    return keywords
      .split(",")
      .map((keyword) => keyword.trim())
      .filter(Boolean);
  }

  return [];
};

/**
 * Xác thực danh sách chủ đề Gemini đã chọn với dữ liệu trong MongoDB.
 *
 * @param {Array} selectedTopics - [{ topicId, score }] từ verseAnalysisService
 * @returns {Array} Danh sách BibleTopic đã được xác thực, mỗi phần tử có thêm:
 *   - keywords: string[] (đã chuẩn hóa)
 *   - relevanceScore: TopicScore dùng để tính điểm câu Kinh Thánh
 */
const resolveTopics = async (selectedTopics) => {
  // ============================================================
  // Bước 1: Kiểm tra input, gom điểm cao nhất theo từng topicId
  // ============================================================
  if (!Array.isArray(selectedTopics) || selectedTopics.length === 0) {
    return [];
  }

  const scoreByTopicId = new Map();

  for (const item of selectedTopics) {
    if (!item || typeof item !== "object") continue;

    const topicId = typeof item.topicId === "string" ? item.topicId.trim() : "";
    const score = item.score;

    if (!topicId) continue;
    if (typeof score !== "number" || !Number.isFinite(score)) continue;
    if (score < 0 || score > 1) continue;

    // Cùng một chủ đề xuất hiện nhiều lần -> giữ điểm cao nhất
    const existing = scoreByTopicId.get(topicId);
    if (existing === undefined || score > existing) {
      scoreByTopicId.set(topicId, score);
    }
  }

  if (scoreByTopicId.size === 0) {
    return [];
  }

  // ============================================================
  // Bước 2: Lấy BibleTopic đang hoạt động theo danh sách topicId
  // ============================================================
  const topics = await BibleTopic.find({
    topicId: { $in: [...scoreByTopicId.keys()] },
    isActive: true,
  }).lean();

  if (topics.length === 0) {
    return [];
  }

  // ============================================================
  // Bước 3: Gắn TopicScore, lọc theo ngưỡng, sắp xếp, cắt MAX_TOPICS
  // ============================================================
  const matchedTopics = topics
    .map((topic) => {
      const score = scoreByTopicId.get(topic.topicId);
      if (score === undefined) return null;

      return {
        ...topic,
        keywords: normalizeKeywords(topic.keywords),
        // TopicScore của chủ đề (dùng để tính VerseScore ở bước sau)
        relevanceScore: score,
      };
    })
    .filter(
      (topic) =>
        topic &&
        typeof topic.relevanceScore === "number" &&
        topic.relevanceScore >= MIN_TOPIC_SCORE,
    )
    // Giảm dần theo điểm; cùng điểm thì theo topicId để kết quả ổn định
    .sort(
      (a, b) =>
        b.relevanceScore - a.relevanceScore ||
        String(a.topicId).localeCompare(String(b.topicId)),
    )
    // Giới hạn số lượng chủ đề trả về
    .slice(0, MAX_TOPICS);

  return matchedTopics;
};

module.exports = {
  resolveTopics,
  MAX_TOPICS,
  MIN_TOPIC_SCORE,
};
