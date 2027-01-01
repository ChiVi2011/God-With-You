const mongoose = require("mongoose");

const liturgicalDaySchema = new mongoose.Schema(
  {
    // Ngày phụng vụ: YYYY-MM-DD
    dateKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    // Tên ngày lễ tiếng Việt
    celebrationNameVi: {
      type: String,
      required: true,
      trim: true,
    },

    // Tên ngày lễ tiếng Anh
    celebrationNameEn: {
      type: String,
      required: true,
      trim: true,
    },

    // Đường dẫn file dải lụa
    ribbonUrl: {
      type: String,
      required: true,
      trim: true,
      match: /^https?:\/\/.+/i,
    },

    // Trạng thái sử dụng
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "LiturgicalDay",
  liturgicalDaySchema
);