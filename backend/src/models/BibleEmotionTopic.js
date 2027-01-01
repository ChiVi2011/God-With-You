const mongoose = require("mongoose");

const bibleEmotionTopicSchema = new mongoose.Schema(
  {
    // Tham chiếu đến danh mục cảm xúc
    emotionRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BibleEmotion",
      required: true,
    },
    // Tham chiếu đến danh mục chủ đề Kinh Thánh
    topicRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BibleTopic",
      required: true,
    },
    // Mức độ liên quan giữa cảm xúc và chủ đề
    relevanceScore: {
      type: Number,
      min: 0,
      max: 1,
      default: 1,
    },
    // Từ khóa thể hiện mối liên hệ
    matchKeywords: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);
// ========================================
// INDEX
// Đảm bảo một cặp cảm xúc - chủ đề không bị trùng
// ========================================
bibleEmotionTopicSchema.index(
  { emotionRef: 1, topicRef: 1 },
  { unique: true },
);
module.exports = mongoose.model("BibleEmotionTopic", bibleEmotionTopicSchema);
