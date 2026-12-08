export function Sprout({ className = "", size }: { className?: string; size?: number }) {
  const small = size !== undefined && size < 24;
  return (
    <svg
      className={`km-sprout ${className}`}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable={false}
    >
      {small ? (
        <>
          <g fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21.5 C16 18.5 16 16.5 16 14" />
            <path d="M16 14 C13.5 12.8 11 12.4 9.2 12.4" />
            <path d="M16 14 C18.5 12.8 21 12.4 22.8 12.4" />
          </g>
          <circle cx={16} cy={25} r={3.5} fill="currentColor" />
          <circle cx={7.5} cy={10} r={4.5} fill="currentColor" />
          <circle cx={24.5} cy={10} r={4.5} fill="currentColor" />
        </>
      ) : (
        <>
          <g fill="none" stroke="var(--accent)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21.5 C16 18.5 16 16.5 16 14" />
            <path d="M16 14 C13 12.8 10.8 12.6 9 12.4" />
            <path d="M16 14 C19 12.8 21.2 12.6 23 12.4" />
            <path d="M16 14 C16 11.8 16 10.2 16 9" />
          </g>
          <circle cx={7.5} cy={10} r={4.5} fill="var(--accent)" opacity={0.38} />
          <circle cx={24.5} cy={10} r={4.5} fill="var(--accent)" opacity={0.38} />
          <ellipse cx={16} cy={6.5} rx={3.4} ry={4.2} fill="var(--accent)" transform="rotate(-8 16 6.5)" />
          <circle cx={16} cy={25} r={3.5} fill="var(--accent)" />
        </>
      )}
    </svg>
  );
}
