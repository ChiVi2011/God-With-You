const mongoose = require("mongoose");

const bibleVerseTopicSchema = new mongoose.Schema(
  {
    // Mã câu Kinh Thánh (trùng với BibleVerse.verseId), ví dụ: "MAT-11-28"
    // [SỬA] Dữ liệu thật lưu mã câu (chuỗi) thay vì ObjectId tham chiếu BibleVerse
    verseRef: {
      type: String,
      required: true,
      trim: true,
    },

    // Mã chủ đề (trùng với BibleTopic.topicId), ví dụ: "PEACE"
    // [SỬA] Dữ liệu thật lưu mã chủ đề (chuỗi) thay vì ObjectId tham chiếu BibleTopic
    topicRef: {
      type: String,
      required: true,
      trim: true,
    },

    // Mức độ phù hợp của câu Kinh Thánh với chủ đề
    relevanceScore: {
      type: Number,
      min: 0,
      max: 1,
      default: 1,
    },

    // Từ khóa liên quan riêng đến câu Kinh Thánh
    matchKeywords: {
      type: [String],
      default: [],
    },

    // Trạng thái sử dụng liên kết
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

// Ngăn liên kết trùng giữa câu Kinh Thánh và chủ đề
bibleVerseTopicSchema.index({ verseRef: 1, topicRef: 1 }, { unique: true });

module.exports = mongoose.model("BibleVerseTopic", bibleVerseTopicSchema);
