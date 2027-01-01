/* Nghiệp vụ:
 * Service trung tâm điều phối toàn bộ quy trình đề xuất câu Kinh Thánh:
 *
 *   Nội dung người dùng
 *     -> analyzeUserMessage()       : Gemini phân tích, chọn chủ đề (verseAnalysisService)
 *     -> resolveTopics()            : xác thực chủ đề trong MongoDB (topicMatchingService)
 *     -> findCandidateVerses()      : lấy các câu Kinh Thánh ứng viên từ MongoDB
 *     -> rankVerses()               : xếp hạng câu theo điểm phù hợp
 *     -> recommendVerse()           : chọn câu phù hợp nhất, trả kết quả
 *
 * Nguyên tắc:
 * - Gemini CHỈ phân tích nội dung, không tạo câu Kinh Thánh.
 * - Mọi nội dung Kinh Thánh đều lấy từ MongoDB.
 * - Các collection liên kết bằng mã nghiệp vụ (không phải ObjectId):
 *     BibleVerseTopic.topicRef -> BibleTopic.topicId
 *     BibleVerseTopic.verseRef -> BibleVerse.verseId
 *     BibleVerse.bookId        -> BibleBook.bookId
 * - Không lưu nội dung người dùng.
 */

// Khai báo Model
const BibleVerse = require("../models/BibleVerse");
const BibleVerseTopic = require("../models/BibleVerseTopic");
const BibleBook = require("../models/BibleBook");

// Service phân tích nội dung (Gemini) + Service đối chiếu chủ đề
const { analyzeUserMessage } = require("./verseAnalysisService");
const { resolveTopics } = require("./topicMatchingService");

// ========================================
// TÌM CÂU KINH THÁNH ỨNG VIÊN TỪ MONGODB
// ========================================

/**
 * Lấy danh sách câu Kinh Thánh ứng viên theo các chủ đề đã được xác thực.
 *
 * Công thức điểm cho từng câu (nối tiếp TopicScore):
 *   VerseScore = TopicScore × BibleVerseTopic.relevanceScore
 * - Một câu có thể thuộc nhiều chủ đề -> lấy điểm CAO NHẤT.
 *
 * @param {Array} topics - Danh sách chủ đề từ resolveTopics()
 *   (mỗi phần tử có topicId và relevanceScore = TopicScore)
 * @returns {Array} Danh sách câu ứng viên (chưa sắp xếp)
 */
const findCandidateVerses = async (topics) => {
  // Bước 1. Kiểm tra input, tạo Map topicId -> topic
  if (!Array.isArray(topics) || topics.length === 0) {
    return [];
  }

  const topicMap = new Map();
  for (const topic of topics) {
    if (!topic || typeof topic.topicId !== "string" || !topic.topicId.trim()) {
      continue;
    }
    if (
      !Number.isFinite(topic.relevanceScore) ||
      topic.relevanceScore < 0 ||
      topic.relevanceScore > 1
    ) {
      continue;
    }
    topicMap.set(topic.topicId, topic);
  }

  if (topicMap.size === 0) {
    return [];
  }

  // Bước 2. Lấy các liên kết câu Kinh Thánh - chủ đề đang hoạt động
  // topicRef lưu mã chủ đề (trùng BibleTopic.topicId), ví dụ "PEACE"
  const verseTopicRelations = await BibleVerseTopic.find({
    topicRef: { $in: [...topicMap.keys()] },
    isActive: true,
  })
    .select("verseRef topicRef relevanceScore matchKeywords")
    .lean();

  if (verseTopicRelations.length === 0) {
    return [];
  }

  // Bước 3. Gom điểm theo từng câu Kinh Thánh
  // verseMap: verseRef (mã câu, ví dụ "MAT-11-28") -> thông tin tạm
  const verseMap = new Map();

  for (const relation of verseTopicRelations) {
    const topic = topicMap.get(relation.topicRef);
    const verseRef = relation.verseRef;
    const linkScore = relation.relevanceScore;

    if (!topic || typeof verseRef !== "string" || !verseRef.trim()) continue;

    // Bỏ qua liên kết có relevanceScore không hợp lệ
    if (!Number.isFinite(linkScore) || linkScore < 0 || linkScore > 1) {
      continue;
    }

    // VerseScore = TopicScore × RelevanceScore của quan hệ câu - chủ đề
    const verseScore = topic.relevanceScore * linkScore;

    let candidate = verseMap.get(verseRef);
    if (!candidate) {
      candidate = {
        verseRef,
        score: 0,
        matchedTopics: [],
        matchKeywords: new Set(),
      };
      verseMap.set(verseRef, candidate);
    }

    // Giữ điểm cao nhất nếu câu thuộc nhiều chủ đề
    if (verseScore > candidate.score) {
      candidate.score = verseScore;
    }

    // Ghi lại chủ đề đã góp điểm cho câu này
    candidate.matchedTopics.push({
      topicId: topic.topicId,
      topicNameVi: topic.topicNameVi,
      topicNameEn: topic.topicNameEn,
      topicScore: topic.relevanceScore, // TopicScore
      relevanceScore: linkScore, // RelevanceScore của quan hệ câu - chủ đề
      contribution: verseScore,
    });

    // Gom từ khóa liên quan của câu (nếu có) để tham khảo/hiển thị
    for (const keyword of Array.isArray(relation.matchKeywords)
      ? relation.matchKeywords
      : []) {
      if (typeof keyword === "string" && keyword.trim()) {
        candidate.matchKeywords.add(keyword.trim());
      }
    }
  }

  if (verseMap.size === 0) {
    return [];
  }

  // Bước 4. Lấy nội dung câu Kinh Thánh từ BibleVerse theo mã câu (verseId)
  const verses = await BibleVerse.find({
    verseId: { $in: [...verseMap.keys()] },
  })
    .select(
      "verseId bookId chapter verse contentVi contentEn translationVi translationEn",
    )
    .lean();

  if (verses.length === 0) {
    return [];
  }

  // Bước 5. Lấy tên sách từ BibleBook (chỉ sách đang hoạt động)
  // BibleVerse.bookId lưu mã sách (trùng BibleBook.bookId), ví dụ "MAT"
  const bookCodes = [
    ...new Set(
      verses
        .map((verse) =>
          typeof verse.bookId === "string" ? verse.bookId.trim() : "",
        )
        .filter(Boolean),
    ),
  ];

  const books = await BibleBook.find({
    bookId: { $in: bookCodes },
    isActive: true,
  })
    .select("bookId bookNameVi bookNameEn bookOrder")
    .lean();

  const bookMap = new Map(books.map((book) => [book.bookId, book]));

  // Bước 6. Ghép nội dung câu + tên sách thành đối tượng ứng viên
  const candidates = [];

  for (const verse of verses) {
    const extra = verseMap.get(verse.verseId);
    const book =
      typeof verse.bookId === "string"
        ? bookMap.get(verse.bookId.trim())
        : null;

    // Thiếu dữ liệu điểm hoặc thiếu sách -> bỏ qua, không trả dữ liệu dở dang
    if (!extra || !book) continue;

    candidates.push({
      verseId: verse.verseId,
      bookId: book.bookId,
      bookNameVi: book.bookNameVi,
      bookNameEn: book.bookNameEn,
      bookOrder: book.bookOrder, // dùng để sắp xếp ổn định khi bằng điểm
      chapter: verse.chapter,
      verse: verse.verse,
      contentVi: verse.contentVi,
      contentEn: verse.contentEn,
      translationVi: verse.translationVi,
      translationEn: verse.translationEn,
      score: extra.score,
      matchedTopics: extra.matchedTopics.sort(
        (a, b) => b.contribution - a.contribution,
      ),
      matchKeywords: [...extra.matchKeywords],
    });
  }

  return candidates;
};

// ========================================
// XẾP HẠNG CÂU KINH THÁNH
// ========================================

/**
 * Sắp xếp các câu ứng viên theo điểm phù hợp giảm dần.
 * Nếu bằng điểm: xếp theo thứ tự sách -> chương -> câu để kết quả ổn định.
 *
 * @param {Array} candidates - Kết quả từ findCandidateVerses()
 * @returns {Array} Danh sách câu đã sắp xếp (không sửa mảng gốc)
 */
const rankVerses = (candidates) => {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return [];
  }

  return candidates
    .filter((verse) => verse && Number.isFinite(verse.score))
    .slice()
    .sort((a, b) => {
      // 1. Điểm phù hợp cao hơn đứng trước
      if (b.score !== a.score) return b.score - a.score;

      // 2. Cùng điểm: theo thứ tự sách trong Kinh Thánh
      const orderA = a.bookOrder ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.bookOrder ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;

      // 3. Cùng sách: theo chương rồi đến câu
      if (a.chapter !== b.chapter) return a.chapter - b.chapter;
      if (a.verse !== b.verse) return a.verse - b.verse;

      // 4. Cuối cùng: theo verseId để luôn ổn định
      return String(a.verseId).localeCompare(String(b.verseId));
    });
};

// ========================================
// ĐIỀU PHỐI TOÀN BỘ QUY TRÌNH ĐỀ XUẤT
// ========================================

/**
 * Nhận nội dung người dùng và trả về câu Kinh Thánh phù hợp nhất.
 *
 * Các trạng thái trả về:
 * - OUT_OF_SCOPE : nội dung ngoài phạm vi ứng dụng -> không đề xuất Kinh Thánh
 * - UNCERTAIN    : nội dung quá mơ hồ -> không đề xuất Kinh Thánh
 * - NO_MATCH     : trong phạm vi nhưng không tìm thấy chủ đề / câu phù hợp
 * - MATCHED      : tìm thấy câu Kinh Thánh phù hợp nhất
 *
 * @param {string} message - Nội dung người dùng nhập
 * @returns {Object} Kết quả đề xuất
 */
const recommendVerse = async (message) => {
  // Bước 1-2. Phân tích nội dung bằng Gemini (kèm validate đầu vào)
  const analysis = await analyzeUserMessage(message);

  // Bước 3. Xử lý theo trạng thái phân tích
  // OUT_OF_SCOPE / UNCERTAIN: dừng ngay, không truy vấn Kinh Thánh
  if (analysis.status !== "IN_SCOPE") {
    return {
      status: analysis.status, // OUT_OF_SCOPE hoặc UNCERTAIN
      language: analysis.language,
    };
  }

  // Bước 4. Xác thực chủ đề Gemini đã chọn với MongoDB
  const topics = await resolveTopics(analysis.topics);
  if (topics.length === 0) {
    return {
      status: "NO_MATCH",
      language: analysis.language,
    };
  }

  // Bước 5-6. Tìm câu ứng viên và xếp hạng theo điểm phù hợp
  const candidates = await findCandidateVerses(topics);
  const rankedVerses = rankVerses(candidates);

  if (rankedVerses.length === 0) {
    return {
      status: "NO_MATCH",
      language: analysis.language,
    };
  }

  // Bước 7. Chọn câu phù hợp nhất (đứng đầu sau khi xếp hạng)
  const best = rankedVerses[0];

  // Bước 8. Trả kết quả cho Controller
  return {
    status: "MATCHED",
    language: analysis.language,
    verse: {
      verseId: best.verseId,
      bookId: best.bookId,
      bookNameVi: best.bookNameVi,
      bookNameEn: best.bookNameEn,
      chapter: best.chapter,
      verse: best.verse,
      contentVi: best.contentVi,
      contentEn: best.contentEn,
      translationVi: best.translationVi,
      translationEn: best.translationEn,
    },
  };
};

module.exports = {
  // Re-export để code/tài liệu cũ vẫn dùng được
  analyzeUserMessage,
  userAnalyzeMessage: analyzeUserMessage, // alias tương thích ngược
  findCandidateVerses,
  rankVerses,
  recommendVerse,
};
