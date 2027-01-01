/* Biểu tượng trang trí tối giản: thánh giá trong vòng tròn.
 * Chỉ là SVG trang trí, không chứa nội dung Kinh Thánh.
 */
export default function Emblem({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="36" cy="36" r="34.5" stroke="currentColor" strokeOpacity="0.32" />
      <circle cx="36" cy="36" r="28" stroke="currentColor" strokeOpacity="0.14" />
      <path
        d="M36 16v40M21 30h30"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
