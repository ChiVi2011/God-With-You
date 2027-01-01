const { GoogleGenAI } = require("@google/genai");

//Kiểm tra xem .evn key AI
// Lưu ý: tên biến phải khớp với .env (GEMINI_API_KEY)
const apiKey = process.env.GEMINI_API_KEY?.trim();
if (!apiKey) {
  throw new Error("Missing GEMINI_API_KEY in .env");
}

//Khởi tạo Gemini
// Tạo 1 client dùng chung cho toàn bộ app (không tạo lại mỗi request)
const ai = new GoogleGenAI({ apiKey });

// Tên model lấy từ .env, nếu không khai báo thì dùng model mặc định
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim();

// Log để biết Gemini đã khởi tạo với model nào (không in key ra console)
console.log(`[AI] Gemini initialized | model: ${GEMINI_MODEL}`);

module.exports = {
  ai,
  GEMINI_MODEL,
};
