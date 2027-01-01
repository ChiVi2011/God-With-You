/* Router khai báo các API endpoint của luồng đề xuất câu Kinh Thánh
 * và nối với Controller tương ứng.
 *
 * Router chỉ định tuyến URL -> Controller, không chứa logic nghiệp vụ.
 */

const express = require("express");
const verseAnalysisController = require("../controllers/verseAnalysisController");
const topicMatchingController = require("../controllers/topicMatchingController");
const verseRecommendationController = require("../controllers/verseRecommendationController");

const router = express.Router();

// Bước 1 - Phân tích nội dung người dùng (Gemini chọn chủ đề)
// POST /api/verses/analyze
// Body: { "message": "..." }
router.post("/analyze", verseAnalysisController.analyzeMessage);

// Bước 2 - Xác thực chủ đề Gemini đã chọn với MongoDB (chỉ nhận topicId + score)
// POST /api/verses/topics
// Body: { "topics": [{ "topicId": "PEACE", "score": 0.9 }] }
router.post("/topics", topicMatchingController.matchTopics);

// Bước 3 - Đề xuất câu Kinh Thánh hoàn chỉnh (server tự làm toàn bộ luồng)
// POST /api/verses/recommend
// Body: { "message": "..." }
router.post("/recommend", verseRecommendationController.recommendVerse);

module.exports = router;
