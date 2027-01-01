/* Trạng thái đang chờ phản hồi: một quầng sáng thở nhẹ, không giật mạnh. */
export default function LoadingView({ t }) {
  return (
    <div className="loading-view" role="status" aria-live="polite">
      <div className="halo" aria-hidden="true">
        <span className="halo-core" />
      </div>
      <p className="loading-title">{t.loadingTitle}</p>
      <p className="loading-sub">{t.loadingSub}</p>
    </div>
  );
}
