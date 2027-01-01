import { useEffect, useRef, useState } from "react";
import { translations } from "./i18n";
import { fetchRecommendation } from "./api";
import { MAX_INPUT_LENGTH, REQUEST_TIMEOUT_MS } from "./constants";
import Emblem from "./components/Emblem";
import ShareForm from "./components/ShareForm";
import LoadingView from "./components/LoadingView";
import ResultView from "./components/ResultView";

// Chỉ lưu lựa chọn ngôn ngữ giao diện — KHÔNG lưu nội dung người dùng chia sẻ
const LANG_STORAGE_KEY = "gwy_lang";

const getInitialLanguage = () => {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "vi" || saved === "en") return saved;
  } catch {
    // Trình duyệt chặn localStorage (chế độ riêng tư) -> dùng tiếng Việt mặc định
  }
  return "vi";
};

export default function App() {
  const [lang, setLang] = useState(getInitialLanguage);
  const [draft, setDraft] = useState("");
  // phase: "idle" (đang nhập) | "loading" (đang chờ) | "result" (đã có kết quả)
  const [phase, setPhase] = useState("idle");
  const [result, setResult] = useState(null);
  // Lưu KEY của thông báo lỗi (không lưu câu chữ) để đổi ngôn ngữ vẫn dịch đúng
  const [errorKey, setErrorKey] = useState("");
  const resultRef = useRef(null);

  const t = translations[lang];

  // Cập nhật thuộc tính ngôn ngữ cho trình duyệt / trình đọc màn hình
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.pageTitle;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Bỏ qua nếu không ghi được localStorage
    }
  }, [lang, t.pageTitle]);

  // Khi có kết quả, đưa focus tới vùng kết quả để người dùng bàn phím / VoiceOver
  // nhận biết nội dung mới mà không cần cuộn thủ công
  useEffect(() => {
    if (phase === "result" && resultRef.current) {
      resultRef.current.focus();
    }
  }, [phase]);

  const handleChangeLanguage = (nextLang) => {
    if (nextLang !== lang) setLang(nextLang);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (phase === "loading") return;

    const message = draft.trim();

    // Kiểm tra đầu vào phía client (backend vẫn tự kiểm tra lại)
    if (!message) {
      setErrorKey("empty");
      return;
    }

    if (message.length > MAX_INPUT_LENGTH) {
      setErrorKey("tooLong");
      return;
    }

    setErrorKey("");
    setPhase("loading");

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS,
    );

    try {
      // Chỉ gửi nội dung người dùng nhập; backend tự phân tích & chọn câu Kinh Thánh
      const data = await fetchRecommendation(message, controller.signal);

      setResult(data);
      setDraft(""); // Xoá nội dung đã nhập sau khi có kết quả
      setPhase("result");
    } catch (error) {
      setPhase("idle");
      if (error?.name === "AbortError") {
        setErrorKey("timeout");
      } else {
        setErrorKey("generic");
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const handleReset = () => {
    setResult(null);
    setErrorKey("");
    setPhase("idle");
  };

  return (
    <div className="app">
      {/* Thanh trên cùng: tên ứng dụng + chuyển ngôn ngữ VI/EN */}
      <header className="topbar">
        <span className="topbar-brand">{t.brand}</span>
        <div
          className="lang-switch"
          role="group"
          aria-label={t.langSwitchLabel}
        >
          <button
            type="button"
            className={`lang-btn ${lang === "vi" ? "is-active" : ""}`}
            aria-pressed={lang === "vi"}
            onClick={() => handleChangeLanguage("vi")}
          >
            VI
          </button>
          <button
            type="button"
            className={`lang-btn ${lang === "en" ? "is-active" : ""}`}
            aria-pressed={lang === "en"}
            onClick={() => handleChangeLanguage("en")}
          >
            EN
          </button>
        </div>
      </header>

      <main className="main">
        <div className="shell">
          <Emblem className="emblem" />

          <h1 className="title">{t.title}</h1>
          <p className="subtitle">{t.subtitle}</p>

          {phase === "result" && result ? (
            <div className="result-focus" ref={resultRef} tabIndex={-1}>
              <ResultView
                result={result}
                t={t}
                lang={lang}
                onReset={handleReset}
              />
            </div>
          ) : phase === "loading" ? (
            <LoadingView t={t} />
          ) : (
            <ShareForm
              t={t}
              value={draft}
              onChange={(value) => {
                setDraft(value);
                if (errorKey) setErrorKey("");
              }}
              onSubmit={handleSubmit}
              errorKey={errorKey}
            />
          )}
        </div>
      </main>

      <footer className="footer">{t.footer}</footer>
    </div>
  );
}
