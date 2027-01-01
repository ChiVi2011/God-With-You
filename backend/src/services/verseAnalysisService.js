/* Service phân tích nội dung người dùng bằng Gemini.
 *
 * Nhiệm vụ:
 *   1. Kiểm tra nội dung đầu vào.
 *   2. Lấy danh mục chủ đề đang hoạt động từ MongoDB (BibleTopic).
 *   3. Gửi prompt cho Gemini, yêu cầu chọn tối đa 3 chủ đề (topicId + score).
 *   4. Kiểm tra lại kết quả Gemini trả về so với danh mục trong DB.
 *
 * Nguyên tắc:
 * - Gemini CHỈ phân tích nội dung, không tạo câu Kinh Thánh, không tư vấn.
 * - topicId Gemini trả về bắt buộc phải có trong BibleTopic đang hoạt động.
 * - Không lưu nội dung người dùng.
 */

const { ai, GEMINI_MODEL } = require("../config/ai");
const BibleTopic = require("../models/BibleTopic");

const {
  SYSTEM_INSTRUCTION,
  RESPONSE_SCHEMA,
  MAX_INPUT_LENGTH,
  MAX_TOPICS,
  buildVerseAnalysisPrompt,
} = require("../prompt/verseAnalysisPrompt");

const VALID_STATUSES = ["IN_SCOPE", "OUT_OF_SCOPE", "UNCERTAIN"];
const VALID_LANGUAGES = ["vi", "en"];

/**
 * Phân tích nội dung người dùng, trả về chủ đề Kinh Thánh phù hợp.
 *
 * @param {string} message - Nội dung người dùng nhập
 * @returns {Promise<Object>} {
 *   status: "IN_SCOPE" | "OUT_OF_SCOPE" | "UNCERTAIN",
 *   language: "vi" | "en",
 *   summary: string,
 *   keywords: string[],
 *   topics: [{ topicId, topicNameVi, topicNameEn, score }]
 * }
 */
const analyzeUserMessage = async (message) => {
  // ------------------------------------------------------------
  // Bước 1. Validation đầu vào
  // ------------------------------------------------------------
  const text = typeof message === "string" ? message.trim() : "";

  if (!text) {
    throw new Error("Nội dung không được để trống");
  }

  if (text.length > MAX_INPUT_LENGTH) {
    throw new Error(`Nội dung không được vượt quá ${MAX_INPUT_LENGTH} ký tự.`);
  }

  // ------------------------------------------------------------
  // Bước 2. Lấy danh mục chủ đề đang hoạt động từ MongoDB
  // ------------------------------------------------------------
  const topics = await BibleTopic.find({ isActive: true })
    .select(
      "topicId topicNameVi topicNameEn descriptionVi descriptionEn keywords",
    )
    .lean();

  if (!topics.length) {
    throw new Error("Không tìm thấy danh mục chủ đề.");
  }

  // ------------------------------------------------------------
  // Bước 3. Build prompt + schema động
  // ------------------------------------------------------------
  const prompt = buildVerseAnalysisPrompt(text, topics);

  // Clone RESPONSE_SCHEMA để mỗi request có bản sao riêng;
  // nếu sửa trực tiếp schema gốc, request sau sẽ dùng chung enum cũ.
  const responseSchema = structuredClone(RESPONSE_SCHEMA);

  // Giới hạn topicId Gemini được phép trả về = đúng các topicId đang có trong DB
  responseSchema.properties.topics.items.properties.topicId.enum = topics.map(
    (topic) => topic.topicId,
  );

  // ------------------------------------------------------------
  // Bước 4. Gọi Gemini (chỉ 1 lần cho toàn bộ luồng phân tích)
  // ------------------------------------------------------------
  let response;
  try {
    response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.3,
      },
    });
  } catch (err) {
    console.error("Gemini error:", err.message || err);
    throw new Error("Không thể kết nối dịch vụ phân tích. Vui lòng thử lại.");
  }

  if (!response.text) {
    throw new Error("Gemini không trả về kết quả phân tích.");
  }

  // ------------------------------------------------------------
  // Bước 5. Parse JSON
  // ------------------------------------------------------------
  let analysis;
  try {
    analysis = JSON.parse(response.text);
  } catch (err) {
    throw new Error("Gemini trả về dữ liệu JSON không hợp lệ.");
  }

  // ------------------------------------------------------------
  // Bước 6. Validate cấu trúc kết quả
  // ------------------------------------------------------------
  if (
    !analysis ||
    typeof analysis !== "object" ||
    Array.isArray(analysis) ||
    !VALID_STATUSES.includes(analysis.status) ||
    !VALID_LANGUAGES.includes(analysis.language) ||
    typeof analysis.summary !== "string" ||
    !Array.isArray(analysis.keywords) ||
    !Array.isArray(analysis.topics)
  ) {
    throw new Error("Kết quả phân tích Gemini không hợp lệ.");
  }

  const base = {
    status: analysis.status,
    language: analysis.language,
    summary: analysis.summary,
    keywords: analysis.keywords,
  };

  // Ngoài phạm vi hoặc chưa đủ dữ liệu: trả sớm, không có chủ đề
  if (analysis.status !== "IN_SCOPE") {
    return { ...base, topics: [] };
  }

  // ------------------------------------------------------------
  // Bước 7. Đối chiếu topicId với MongoDB (bỏ item sai, không fail cả request)
  // ------------------------------------------------------------
  const topicMap = new Map(topics.map((topic) => [topic.topicId, topic]));
  const seen = new Set();
  const selectedTopics = [];

  for (const item of analysis.topics) {
    if (
      !item ||
      typeof item.topicId !== "string" ||
      !topicMap.has(item.topicId) ||
      seen.has(item.topicId) ||
      typeof item.score !== "number" ||
      !Number.isFinite(item.score) ||
      item.score < 0 ||
      item.score > 1
    ) {
      continue;
    }

    seen.add(item.topicId);
    const topic = topicMap.get(item.topicId);

    selectedTopics.push({
      topicId: topic.topicId,
      topicNameVi: topic.topicNameVi,
      topicNameEn: topic.topicNameEn,
      score: Math.round(item.score * 100) / 100,
    });
  }

  if (selectedTopics.length === 0) {
    throw new Error("Gemini không xác định được chủ đề hợp lệ.");
  }

  selectedTopics.sort((a, b) => b.score - a.score);

  return { ...base, topics: selectedTopics.slice(0, MAX_TOPICS) };
};

module.exports = {
  analyzeUserMessage,
};
