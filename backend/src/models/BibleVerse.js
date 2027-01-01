const mongoose = require("mongoose");

const bibleVerseSchema = new mongoose.Schema(
  {
    // Mã định danh câu
    verseId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    // Mã sách Kinh Thánh (trùng với BibleBook.bookId), ví dụ: "MAT"
    // [SỬA] Dữ liệu thật lưu mã sách (chuỗi) thay vì ObjectId tham chiếu BibleBook
    bookId: {
      type: String,
      required: true,
      trim: true,
    },
    // Số chương
    chapter: {
      type: Number,
      required: true,
      min: 1,
    },
    // Số câu
    verse: {
      type: Number,
      required: true,
      min: 1,
    },

    // Nội dung tiếng Việt
    contentVi: {
      type: String,
      required: true,
      trim: true,
    },

    // Nội dung tiếng Anh
    contentEn: {
      type: String,
      required: true,
      trim: true,
    },

    // Mã bản dịch tiếng Việt
    translationVi: {
      type: String,
      required: true,
      trim: true,
    },

    // Mã bản dịch tiếng Anh
    translationEn: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

bibleVerseSchema.index({ bookId: 1, chapter: 1, verse: 1 }, { unique: true });

module.exports = mongoose.model("BibleVerse", bibleVerseSchema);
