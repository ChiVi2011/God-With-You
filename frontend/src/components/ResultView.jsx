/* Hiển thị kết quả trả về từ backend:
 * - MATCHED 			: câu Kinh Thánh (lấy 100% từ MongoDB qua backend)
 * - NO_MATCH 			: trong phạm vi nhưng chưa tìm được câu phù hợp
 * - OUT_OF_SCOPE 	: nội dung ngoài phạm vi ứng dụng
 * - UNCERTAIN 		: nội dung chưa đủ rõ
 * - Trạng thái khác: thông báo lỗi chung
 *
 * Lưu ý: Không hiển thị nội dung Kinh Thánh nếu không có trong kết quả backend.
 */

const NOTE_STATUSES = ["NO_MATCH", "OUT_OF_SCOPE", "UNCERTAIN"];

export default function ResultView({ result, t, lang, onReset }) {
  const isMatched = result?.status === "MATCHED" && result.verse;

  // ---------- Các trạng thái không có câu Kinh Thánh ----------
  if (!isMatched) {
    const status = NOTE_STATUSES.includes(result?.status)
      ? result.status
      : null;
    const title = status ? t.status[status].title : t.errors.generic;
    const description = status ? t.status[status].description : "";

    return (
      <div className="result-view">
        <div className="note-card">
          <span className="card-label">{t.brand}</span>
          <h2 className="note-title">{title}</h2>
          {description ? <p className="note-desc">{description}</p> : null}

          <button type="button" className="secondary-btn" onClick={onReset}>
            {t.again}
          </button>
        </div>
      </div>
    );
  }

  // ---------- MATCHED: hiển thị câu Kinh Thánh ----------
  const { verse } = result;

  // Hiển thị theo ngôn ngữ giao diện đang chọn; fallback sang ngôn ngữ còn lại nếu thiếu
  const content =
    lang === "en"
      ? verse.contentEn || verse.contentVi
      : verse.contentVi || verse.contentEn;
  const bookName =
    lang === "en"
      ? verse.bookNameEn || verse.bookNameVi
      : verse.bookNameVi || verse.bookNameEn;
  const translation =
    lang === "en"
      ? verse.translationEn || verse.translationVi
      : verse.translationVi || verse.translationEn;

  return (
    <div className="result-view">
      <article className="verse-card">
        <span className="card-label">{t.verseLabel}</span>

        {/* <div className="verse-divider" aria-hidden="true">
          <span />
        </div> */}

        <blockquote className="verse-quote">
          <p className="verse-text">{content}</p>
          <footer className="verse-footer">
            <cite className="verse-cite">
              {bookName} {verse.chapter},{verse.verse}
            </cite>
            {translation ? (
              <span className="verse-translation">
                {t.translationLabel}: {translation}
              </span>
            ) : null}
          </footer>
        </blockquote>
      </article>

      <div className="result-actions">
        <button type="button" className="secondary-btn" onClick={onReset}>
          {t.again}
        </button>
      </div>
    </div>
  );
}
