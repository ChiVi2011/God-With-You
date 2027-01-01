const mongoose = require("mongoose");

const bibleTopicSchema = new mongoose.Schema(
  {
    //Mã định danh duy nhất của chủ đề
    topicId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    //Tên chủ đề tiếng Việt
    topicNameVi: {
      type: String,
      required: true,
      trim: true,
    },
    //Tên chủ đề tiếng Anh
    topicNameEn: {
      type: String,
      required: true,
      trim: true,
    },
    //Mô tả chủ đề bằng tiếng Việt
    descriptionVi: {
      type: String,
      trim: true,
    },
    //Mô tả chủ đề bằng tiếng Anh
    descriptionEn: {
      type: String,
      trim: true,
    },

    // Từ khóa nhận diện chủ đề
    keywords: {
      type: [String],
      default: [],
    },
    //Xác định chủ đề có đang được sử dụng hay không
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("BibleTopic", bibleTopicSchema);
