/* Gọi API đề xuất câu Kinh Thánh.
 *
 * - Dev (npm run dev): API_BASE rỗng -> gọi đường dẫn tương đối `/api/...`,
 *   Vite proxy chuyển sang backend http://localhost:5000 (vite.config.js).
 * - Production (npm run build): gọi thẳng backend đã deploy trên Render.
 * - Có thể ghi đè địa chỉ backend lúc build bằng biến môi trường VITE_API_BASE_URL.
 */

// [SỬA] Địa chỉ backend production (Render) để frontend deploy riêng gọi được API
// mà không cần cấu hình thêm biến môi trường trên trang tĩnh.
const PROD_API_BASE = "https://god-with-you-f133.onrender.com";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "" : PROD_API_BASE)
).replace(/\/+$/, "");

/**
 * Gửi nội dung người dùng tới backend và nhận kết quả đề xuất.
 *
 * Chỉ gửi đúng `message`. Không gửi topic / verseId / bất kỳ dữ liệu nào khác
 * — backend tự phân tích, tự chọn câu Kinh Thánh từ MongoDB.
 *
 * @param {string} message
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ status: string, language: string, verse?: object }>}
 */
export async function fetchRecommendation(message, signal) {
  const response = await fetch(`${API_BASE}/api/verses/recommend`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message }),
    signal,
  });

  // Đọc JSON an toàn (phòng khi server trả về không phải JSON)
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    const error = new Error(payload?.message || "Request failed");
    error.status = response.status;
    throw error;
  }

  return payload.data;
}
