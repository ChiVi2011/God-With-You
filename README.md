# God With You

Ứng dụng Kinh Thánh Công giáo: người dùng chia sẻ tâm trạng, cảm xúc hoặc hoàn cảnh cá nhân, hệ thống phân tích cảm xúc và đề xuất những câu Kinh Thánh phù hợp.

> Toàn bộ nội dung câu Kinh Thánh được lấy từ MongoDB. AI không được tự sáng tác hay trích dẫn câu Kinh Thánh.

## Tính năng

- Nhận lời tâm sự của người dùng (tiếng Việt hoặc tiếng Anh).
- Phân tích cảm xúc, hoàn cảnh và chọn chủ đề Kinh Thánh bằng Google Gemini.
- Xác thực chủ đề với MongoDB, truy vấn câu Kinh Thánh theo chủ đề.
- Đề xuất câu Kinh Thánh phù hợp nhất, xếp hạng bằng điểm số.

## Công nghệ

| Thành phần    | Công nghệ                              |
| ------------- | -------------------------------------- |
| Frontend      | React + Vite                           |
| Backend       | Node.js + Express (Python bổ sung sau) |
| Cơ sở dữ liệu | MongoDB Atlas                          |
| ODM           | Mongoose                               |
| AI            | Gemini API (package `@google/genai`)   |

## Kiến trúc xử lý

Người dùng nhập lời tâm sự
→ Backend kiểm tra đầu vào
→ Lấy danh mục chủ đề đang hoạt động từ MongoDB (`BibleTopic`)
→ Tạo prompt
→ Gemini phân tích cảm xúc/hoàn cảnh và chọn tối đa 3 chủ đề (1 lần gọi duy nhất)
→ Backend kiểm tra kết quả, xác thực `topicId` với `BibleTopic`
→ Truy vấn câu Kinh Thánh: `BibleVerseTopic` → `BibleVerse` → `BibleBook`
→ Xếp hạng và trả câu phù hợp nhất cho người dùng

### Phân vai

**Gemini** chỉ làm các việc sau:

- Xác định trạng thái nội dung: `IN_SCOPE`, `OUT_OF_SCOPE` hoặc `UNCERTAIN`.
- Xác định ngôn ngữ: `vi` hoặc `en`.
- Tóm tắt hoàn cảnh và trích xuất từ khóa.
- Chọn tối đa 3 chủ đề từ danh mục `BibleTopic` trong MongoDB, kèm `score` từ 0 đến 1.

**Gemini không được:** tự tạo `topicId`, chọn chủ đề ngoài danh mục, tạo hoặc trích dẫn câu Kinh Thánh, viết lời cầu nguyện hay lời khuyên.

**Backend** chịu trách nhiệm xác thực chủ đề, truy vấn, xếp hạng và lấy nội dung Kinh Thánh từ MongoDB.

`score` là mức phù hợp theo đánh giá của Gemini, không phải xác suất thống kê đã hiệu chuẩn. Backend dùng nó để sắp xếp.

> **Ghi chú về hướng tiếp cận:** dữ liệu thực tế trong database `god_with_you` được tổ chức theo hướng chủ đề (`bibletopics` ↔ `bibleversetopics` ↔ `bibleverses` ↔ `biblebooks`); hai collection `bibleemotions` và `bibleemotiontopics` đang rỗng. Vì vậy luồng hiện tại để Gemini chọn trực tiếp chủ đề từ `BibleTopic` (không đi qua bảng cảm xúc trung gian). Hai model `BibleEmotion`, `BibleEmotionTopic` vẫn được giữ lại nhưng chưa tham gia luồng xử lý.

## Mô hình dữ liệu

| Model               | Vai trò                  |
| ------------------- | ------------------------ |
| `BibleBook`         | Danh mục sách Kinh Thánh |
| `BibleVerse`        | Nội dung từng câu        |
| `BibleTopic`        | Danh mục chủ đề          |
| `BibleVerseTopic`   | Quan hệ câu ↔ chủ đề     |
| `BibleEmotion`      | Danh mục cảm xúc         |
| `BibleEmotionTopic` | Quan hệ cảm xúc ↔ chủ đề |
| `LiturgicalDay`     | Dữ liệu lịch phụng vụ    |

Quan hệ truy vấn hiện tại (liên kết bằng **mã nghiệp vụ**, không phải ObjectId):

```
BibleTopic (topicId)
  → BibleVerseTopic.topicRef  (mã chủ đề, ví dụ "PEACE")
  → BibleVerseTopic.verseRef  (mã câu, ví dụ "MAT-11-28")
  → BibleVerse (verseId)
  → BibleVerse.bookId         (mã sách, ví dụ "MAT")
  → BibleBook (bookId)
```

- `BibleVerseTopic.isActive = true`: chỉ dùng liên kết câu ↔ chủ đề đang hoạt động.
- `BibleTopic.isActive = true`, `BibleBook.isActive = true`: chỉ dùng chủ đề và sách đang hoạt động.
- `BibleTopic.keywords` trong database là chuỗi ngăn cách bởi dấu phẩy (ví dụ `"bình an,an tâm,peace"`); backend tự tách thành mảng khi dùng cho prompt và API.
- `bibleversetopics` có 1 bản ghi cũ dạng `{ verseId, topicId }` (không có `isActive`, `verseRef`, `topicRef`) nên bị bỏ qua khi truy vấn.
- `BibleEmotion`, `BibleEmotionTopic`, `LiturgicalDay`: chưa dùng trong luồng hiện tại.

## Cấu trúc mã nguồn

```
src/
├── app.js                    # Khởi tạo Express, gắn route, xử lý 404/lỗi chung
├── server.js                 # Kết nối MongoDB rồi chạy server
├── config/
│   ├── ai.js                 # Khởi tạo Gemini client
│   └── database.js           # Kết nối MongoDB Atlas
├── controllers/
│   ├── verseAnalysisController.js       # Phân tích nội dung bằng Gemini
│   ├── topicMatchingController.js       # Xác thực chủ đề với MongoDB
│   └── verseRecommendationController.js # Đề xuất câu Kinh Thánh hoàn chỉnh
├── routes/
│   └── verseRoutes.js        # /api/verses/analyze, /topics, /recommend
├── prompt/
│   └── verseAnalysisPrompt.js
├── services/
│   ├── verseAnalysisService.js       # Gọi Gemini, chọn chủ đề
│   ├── topicMatchingService.js       # Xác thực & chấm điểm chủ đề
│   └── verseRecommendationService.js # Tìm câu + xếp hạng + điều phối đề xuất
└── models/                   # 7 Model (xem bảng phía trên)
```

### Cấu trúc `frontend/`

```
frontend/
├── index.html               # Viewport cho điện thoại / iPad (safe-area, apple-mobile-web-app)
├── vite.config.js           # Proxy /api -> http://localhost:5000, host: true
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx
    ├── App.jsx              # Trạng thái: nhập -> đang chờ -> kết quả; đổi ngôn ngữ VI/EN
    ├── api.js               # Gọi POST /api/verses/recommend (chỉ gửi `message`)
    ├── i18n.js              # Chuỗi giao diện VI / EN
    ├── constants.js         # MAX_INPUT_LENGTH, REQUEST_TIMEOUT_MS
    ├── styles.css           # Mobile-first, breakpoint 768px cho iPad 11"
    └── components/
        ├── Emblem.jsx       # Biểu tượng trang trí
        ├── ShareForm.jsx    # Ô nhập + nút gửi + đếm ký tự + ghi chú riêng tư
        ├── LoadingView.jsx  # Trạng thái đang chờ
        └── ResultView.jsx   # Hiển thị câu Kinh Thánh hoặc thông báo theo `status`
```

### `verseAnalysisPrompt.js`

- `SYSTEM_INSTRUCTION`, `RESPONSE_SCHEMA` (export để Service dùng).
- `MAX_INPUT_LENGTH = 10000`, `MAX_TOPICS = 3`.
- `buildVerseAnalysisPrompt(userInput, topics)`: đóng gói `{ availableTopics, userInput }` bằng `JSON.stringify()`; `availableTopics` gồm `topicId`, tên Việt/Anh, mô tả Việt/Anh, `keywords` (đã chuẩn hóa thành mảng).

Schema phản hồi của Gemini: `status`, `language`, `summary`, `keywords`, `topics[]` (mỗi phần tử gồm `topicId` và `score`).

### `verseAnalysisService.js`

- `analyzeUserMessage(message)`:
  1. **Validation:** phải là chuỗi, trim, không rỗng, không vượt `MAX_INPUT_LENGTH`.
  2. **Load data:** lấy chủ đề đang hoạt động (`BibleTopic.find({ isActive: true })`). Nếu rỗng → lỗi "Không tìm thấy danh mục chủ đề.".
  3. **Build prompt:** `structuredClone(RESPONSE_SCHEMA)` rồi giới hạn `topicId` bằng `enum` lấy từ MongoDB.
  4. **Gemini analysis:** gọi `ai.models.generateContent()` một lần (`temperature: 0.3`, JSON schema), parse và kiểm tra kết quả, loại `topicId` không tồn tại, trùng hoặc `score` không hợp lệ, sắp xếp giảm dần, lấy tối đa 3 chủ đề. Nếu `status` khác `IN_SCOPE` thì trả kết quả sớm với danh sách chủ đề rỗng.

### `topicMatchingService.js`

- `resolveTopics(selectedTopics)`: nhận `[{ topicId, score }]`, gom điểm cao nhất theo từng `topicId`, đối chiếu `BibleTopic` đang hoạt động, lọc `score >= 0.3`, sắp xếp giảm dần, tối đa 3 chủ đề; trả về topic kèm `relevanceScore` (= TopicScore) và `keywords` đã chuẩn hóa.

### `verseRecommendationService.js`

- `findCandidateVerses(topics)`: từ các chủ đề đã xác thực → `BibleVerseTopic` (`topicRef` = `topicId`, `isActive = true`) → `BibleVerse` (`verseId` = `verseRef`) → `BibleBook` (`bookId` = `verse.bookId`, `isActive = true`). Câu thiếu sách bị bỏ qua.
- `rankVerses(candidates)`: sắp xếp câu theo điểm giảm dần, bằng điểm thì theo thứ tự sách → chương → câu → `verseId`.
- `recommendVerse(message)`: điều phối toàn bộ luồng (gọi `analyzeUserMessage` → `resolveTopics` → `findCandidateVerses` → `rankVerses`), trả về `status` cuối cùng.
- Re-export `analyzeUserMessage` (alias `userAnalyzeMessage`) để tương thích với code/tài liệu cũ.

## Cách tính điểm

- `TopicScore = score` do Gemini chấm cho chủ đề (0..1)
  - Cùng một chủ đề xuất hiện nhiều lần → lấy điểm cao nhất.
  - Giữ chủ đề có `TopicScore >= 0.3`, sắp xếp giảm dần, tối đa 3 chủ đề (`MAX_TOPICS = 3`, `MIN_TOPIC_SCORE = 0.3`).
- `VerseScore = TopicScore × BibleVerseTopic.relevanceScore`
  - Một câu thuộc nhiều chủ đề → lấy điểm cao nhất.
  - Xếp hạng giảm dần theo `VerseScore`; bằng điểm xếp theo `bookOrder` → `chapter` → `verse` → `verseId`.
  - Chỉ lấy liên kết `BibleVerseTopic.isActive = true`, chủ đề `isActive = true`, sách `isActive = true`.

## API

### `POST /api/verses/analyze` — `verseAnalysisController`

Body: `{ "message": "Nội dung người dùng muốn chia sẻ" }`

- Trả kết quả phân tích: `{ success: true, data: { status, language, summary, keywords, topics } }`
  - `topics`: `[{ topicId, topicNameVi, topicNameEn, score }]` (tối đa 3, đã đối chiếu DB).
- `status`: `IN_SCOPE` | `OUT_OF_SCOPE` | `UNCERTAIN`.

### `POST /api/verses/topics` — `topicMatchingController`

Body: `{ "topics": [{ "topicId": "PEACE", "score": 0.9 }] }`

- Trả danh sách chủ đề đã xác thực từ MongoDB: `{ success: true, data: { topics: [{ topicId, topicNameVi, topicNameEn, descriptionVi, descriptionEn, keywords, relevanceScore }] } }`
- Chỉ nhận `topicId` + `score`; tên/mô tả/từ khóa luôn lấy từ DB. Chủ đề có `score < 0.3` hoặc không tồn tại/không hoạt động bị loại. Không trả câu Kinh Thánh.

### `POST /api/verses/recommend` — `verseRecommendationController`

Body:

```json
{ "message": "Nội dung người dùng muốn chia sẻ" }
```

- Thành công (HTTP 200): `{ "success": true, "data": { "status": "...", "language": "vi" | "en", "verse"?: { ... } } }`
  - `status`: `MATCHED` (có câu Kinh Thánh), `NO_MATCH` (trong phạm vi nhưng không có chủ đề/câu phù hợp), `OUT_OF_SCOPE`, `UNCERTAIN`.
- Lỗi đầu vào (HTTP 400) / lỗi hệ thống (HTTP 500): `{ "success": false, "message": "..." }`
- Controller chỉ đọc trường `message`; dữ liệu client tự gửi thêm (`topic`, `verseId`, ...) đều bị bỏ qua.

## Frontend (React + Vite)

Giao diện mẫu tối giản, mobile-first, dùng tốt trên điện thoại và iPad 11" (dọc/ngang):

- Một ô nhập nội dung + một nút gửi; không bắt người dùng chọn chủ đề.
- Chỉ gọi `POST /api/verses/recommend` với đúng trường `message` (không gửi `topic`, `verseId`, ...).
- Hiển thị theo `data.status`:
  - `MATCHED`: thẻ câu Kinh Thánh (nội dung, sách chương câu, bản dịch).
  - `NO_MATCH`, `OUT_OF_SCOPE`, `UNCERTAIN`: thông báo tương ứng + nút "Chia sẻ điều khác".
- Chuyển ngôn ngữ VI/EN cho toàn bộ giao diện và câu Kinh Thánh (ưu tiên ngôn ngữ đang chọn, fallback ngôn ngữ còn lại nếu thiếu).
- Không lưu nội dung người dùng; chỉ lưu lựa chọn ngôn ngữ trong `localStorage` (`gwy_lang`).
- Có timeout 45 giây, kiểm tra rỗng/độ dài phía client (backend vẫn kiểm tra lại), hỗ trợ `prefers-reduced-motion`, cỡ chữ ≥ 16px để iOS không tự phóng to, hỗ trợ safe-area.

## Cài đặt và chạy

```bash
# 1) Backend — cần backend/.env (MONGO_URL, GEMINI_API_KEY, GEMINI_MODEL, PORT=5000)
cd backend
npm install
node src/server.js

# 2) Frontend — mở cửa sổ terminal khác
cd frontend
npm install
npm run dev        # http://localhost:5173
```

- Khi chạy dev, Vite proxy `/api/...` sang `http://localhost:5000` (cấu hình trong `frontend/vite.config.js`).
- Mở trên iPad/điện thoại cùng mạng Wi-Fi: chạy `npm run dev` (đã bật `host: true`) rồi mở `http://<IP-máy-tính>:5173`. Thiết bị chỉ cần truy cập được máy tính ở cổng 5173; proxy gọi backend ở `localhost:5000` trên máy tính.
- Build production: `npm run build` trong `frontend/`. Khi build, frontend mặc định gọi backend đã deploy tại `https://god-with-you-h8gr.onrender.com` (khai báo trong `frontend/src/api.js`); có thể ghi đè bằng biến `VITE_API_BASE_URL` lúc build.
- Icon khi lưu trang ra màn hình chính điện thoại (PWA): `frontend/public/manifest.webmanifest`, icon PNG trong `frontend/public/icons/` (192, 512, maskable, `apple-touch-icon` 180), service worker tối giản `frontend/public/sw.js` (không cache) đăng ký trong `frontend/src/main.jsx`. Trên iOS dùng Safari → Chia sẻ → "Thêm vào MH chính"; trên Android dùng Chrome → menu → "Thêm vào màn hình chính" / "Cài đặt ứng dụng".

### Deploy lên Render

- **Backend (Web Service):** Root Directory `backend`, Build Command `npm install`, Start Command `node src/server.js`; đặt biến môi trường `MONGO_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`.
- **Frontend (Static Site):** Root Directory `frontend`, Build Command `npm install && npm run build`, Publish Directory `dist`. Không cần đặt biến môi trường vì đã mặc định gọi backend Render; muốn đổi backend thì đặt `VITE_API_BASE_URL`.
- **CORS:** backend trả header CORS cho mọi origin theo mặc định (`CLIENT_URL` không đặt). Nếu muốn giới hạn, đặt `CLIENT_URL` trên backend thành danh sách origin cách nhau bởi dấu phẩy (ví dụ `https://god-with-you-frontend.onrender.com`).
- URL backend: `https://god-with-you-h8gr.onrender.com` — chỉ là API (không có giao diện). Giao diện nằm ở Static Site của frontend.

Biến môi trường backend cần có (trong `backend/.env`):

- `MONGO_URL`: chuỗi kết nối MongoDB Atlas.
- `GEMINI_API_KEY`: API key của Google Gemini.
- `GEMINI_MODEL`: tên model Gemini sử dụng (ví dụ `gemini-3.1-flash-lite`).
- `PORT`: cổng backend (mặc định `5000`).
- `CLIENT_URL` (tùy chọn): danh sách origin frontend được phép gọi API, cách nhau bởi dấu phẩy. Không đặt = cho phép mọi origin.

## Tiến độ

- [x] Kết nối MongoDB Atlas (database `god_with_you`): 73 sách, 20 chủ đề, 60 câu Kinh Thánh, 135 liên kết câu ↔ chủ đề đang hoạt động.
- [x] Prompt và schema phân tích (`verseAnalysisPrompt.js`): Gemini chọn chủ đề từ `BibleTopic`.
- [x] `verseAnalysisService.analyzeUserMessage()`: phân tích nội dung bằng Gemini.
- [x] `topicMatchingService.resolveTopics()`: xác thực và chấm điểm chủ đề.
- [x] Truy vấn câu: `BibleTopic` → `BibleVerseTopic` → `BibleVerse` → `BibleBook` (theo mã nghiệp vụ).
- [x] Lấy tên sách từ `BibleBook` và trả kết quả đề xuất hoàn chỉnh (`recommendVerse()`).
- [x] 3 Controller + Router: `POST /api/verses/analyze`, `POST /api/verses/topics`, `POST /api/verses/recommend`.
- [x] Frontend React + Vite (mẫu): giao diện điện thoại/iPad, VI/EN, gọi `POST /api/verses/recommend`.
- [x] Kiểm thử end-to-end thật (Gemini + MongoDB + frontend).

Kết quả kiểm thử thật (31/12/2026, model `gemini-3.1-flash-lite`):

| Nội dung gửi | Kết quả |
| --- | --- |
| "Con đang rất lo lắng về kỳ thi sắp tới." | `MATCHED` → 1 Phê-rô 5,7 (chủ đề Lo âu 0.95, Bình an 0.7, Đức tin 0.6) |
| "Con tạ ơn Chúa vì hôm nay gia đình con được bình an." | `MATCHED` → 1 Thê-xa-lô-ni-ca 5,18 (Biết ơn, Gia đình, Bình an) |
| "Con vừa mất đi người thân yêu nhất, con thấy cô đơn và đau buồn quá." | `MATCHED` → Khải Huyền 21,4 |
| "I feel hopeless and afraid about my future." | `MATCHED`, `language: en` → Giê-rê-mi-a 29,11 |
| "Viết giúp tôi đoạn code Python sắp xếp mảng." | `OUT_OF_SCOPE` |
| "ừm" | `UNCERTAIN` |

> Đã kiểm thử cả API thật (Gemini + MongoDB) và giao diện frontend gọi API thật. Lưu ý: dữ liệu hiện có chỉ gồm 60 câu Kinh Thánh / 20 chủ đề / 73 sách; `bibleemotions`, `bibleemotiontopics`, `liturgicaldays` đang trống và chưa dùng.

## Quyết định nghiệp vụ

- Không triển khai `needsUrgentHelp` và các cơ chế cảnh báo hỗ trợ khẩn cấp.
- Chỉ gọi Gemini một lần trong luồng phân tích, không gọi lần hai để xếp hạng câu.
- Python chưa tham gia luồng xử lý hiện tại, sẽ bổ sung ở backend sau.
- Không triển khai Dataset, Machine Learning Evaluation hay Fine-tuning ở giai đoạn này.
- Nội dung Kinh Thánh chỉ lấy từ MongoDB.
- Trạng thái kết quả cuối của `recommendVerse()`: `MATCHED`, `NO_MATCH`, `OUT_OF_SCOPE`, `UNCERTAIN`. `IN_SCOPE` là trạng thái phân tích nội bộ của `analyzeUserMessage()`.
- Controller không chứa logic AI/matching/chọn câu; `analyze`/`recommend` chỉ đọc trường `message`, `topics` chỉ đọc `topicId` + `score` từ client.
- Luồng hiện tại là **chủ đề trực tiếp** (Gemini chọn từ `BibleTopic`), không qua bảng cảm xúc, vì dữ liệu thực tế không có `bibleemotions`/`bibleemotiontopics`; các model cảm xúc vẫn giữ nguyên, không xóa.
- Các tham chiếu giữa collection dùng mã nghiệp vụ (`bookId`, `verseId`, `topicId`) đúng theo dữ liệu đã seed; model `BibleVerse.bookId` và `BibleVerseTopic.verseRef/topicRef` đã được sửa sang kiểu `String` cho khớp.
