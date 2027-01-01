/* Gọi API đề xuất câu Kinh Thánh.
 * Dev: Vite proxy chuyển `/api/...` sang backend http://localhost:5000
 * (cấu hình trong vite.config.js). Có thể đặt VITE_API_BASE_URL nếu cần.
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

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
