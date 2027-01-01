const mongoose = require("mongoose");

const bibleBookSchema = new mongoose.Schema(
  {
    //Mã định danh sách
    bookId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    //Tên sách tiếng Việt
    bookNameVi: {
      type: String,
      required: true,
      trim: true,
    },
    //Tên sách tiếng Anh
    bookNameEn: {
      type: String,
      required: true,
      trim: true,
    },
    //Cựu Ước / Tân Ước
    testament: {
      type: String,
      enum: ["OLD", "NEW"],
      required: true,
    },
    //Nhóm sách
    category: {
      type: String,
      required: true,
    },
    //Tổng số chương
    chapterCount: {
      type: Number,
      required: true,
      min: 1,
    },
    //Thứ tự sách
    bookOrder: {
      type: Number,
      required: true,
      unique: true,
    },
    //
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("BibleBook", bibleBookSchema);
