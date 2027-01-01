const mongoose = require("mongoose");

const bibleEmotionSchema = new mongoose.Schema(
  {
    //Mã định danh
    emotionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    // Tên cảm xúc tiếng Việt
    emotionNameVi: {
      type: String,
      required: true,
      trim: true,
    },
    // Tên cảm xúc tiếng Anh
    emotionNameEn: {
      type: String,
      required: true,
      trim: true,
    },
    // Mô tả cảm xúc tiếng Việt
    descriptionVi: {
      type: String,
      default: "",
      trim: true,
    },
    // Mô tả cảm xúc tiếng Anh
    descriptionEn: {
      type: String,
      default: "",
      trim: true,
    },
    // Từ khóa hỗ trợ nhận diện cảm xúc
    keywords: {
      type: [String],
      default: [],
    },
    // Trạng thái hoạt động
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const BibleEmotion =
  mongoose.models.BibleEmotion ||
  mongoose.model("BibleEmotion", bibleEmotionSchema);

module.exports = BibleEmotion;
