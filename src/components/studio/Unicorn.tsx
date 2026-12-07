export function Unicorn({ className = "" }: { className?: string }) {
  return (
    <svg className={`km-uni ${className}`} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 1.5l2.6 6h-5.2z" fill="#ffd98a" />
      <path d="M6.5 12c-3.5 3-3 9 0 12 .6-3.5 1.6-6 3.4-8z" fill="#c4b5fd" />
      <circle cx="16" cy="19" r="11" fill="#8fe3cf" />
      <circle cx="12.3" cy="18.5" r="1.5" fill="#0b0b0b" />
      <circle cx="19.7" cy="18.5" r="1.5" fill="#0b0b0b" />
      <ellipse cx="9.6" cy="22.4" rx="2.2" ry="1.5" fill="#ffb3c7" />
      <ellipse cx="22.4" cy="22.4" rx="2.2" ry="1.5" fill="#ffb3c7" />
      <path d="M14.2 23.2q1.8 1.8 3.6 0" stroke="#0b0b0b" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
