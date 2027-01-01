import { MAX_INPUT_LENGTH } from "../constants";

/* Form chia sẻ nội dung.
 * - Người dùng nhập tự do, không cần chọn chủ đề.
 * - Chỉ có 1 textarea + 1 nút gửi, tối giản cho điện thoại và iPad.
 */
export default function ShareForm({
  t,
  value,
  onChange,
  onSubmit,
  errorKey,
}) {
  const errorMessage = errorKey ? t.errors[errorKey] : "";

  return (
    <form className="share-card" onSubmit={onSubmit} noValidate>
      {/* Thông báo lỗi (nếu có) */}
      {errorMessage ? (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      ) : null}

      <label className="sr-only" htmlFor="sharing-input">
        {t.inputLabel}
      </label>

      <textarea
        id="sharing-input"
        className="sharing-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t.placeholder}
        maxLength={MAX_INPUT_LENGTH}
        rows={5}
        autoComplete="off"
        autoCorrect="on"
        spellCheck="true"
        aria-describedby="privacy-note char-count"
      />

      <div className="input-meta">
        <span id="char-count" className="char-count" aria-live="off">
          {value.length} / {MAX_INPUT_LENGTH}
        </span>
      </div>

      <button type="submit" className="primary-btn">
        <span>{t.submit}</span>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5 12h14m-6-6 6 6-6 6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Ghi chú riêng tư: nội dung không được lưu */}
      <p id="privacy-note" className="privacy-note">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="5"
            y="10.5"
            width="14"
            height="9.5"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <path
            d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
        <span>{t.privacy}</span>
      </p>
    </form>
  );
}
