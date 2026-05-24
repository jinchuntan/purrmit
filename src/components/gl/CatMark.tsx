interface CatMarkProps {
  className?: string;
  accent?: boolean;
  title?: string;
}

/** Minimal line-art cat mark for Tabby. Single-stroke, charcoal by default. */
export function CatMark({ className, accent = false, title = "Tabby" }: CatMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      {/* Head outline with two ears */}
      <path d="M6 14 L8.5 6 L13 11 M26 14 L23.5 6 L19 11" />
      <path d="M6 14 C 6 22, 10 26, 16 26 C 22 26, 26 22, 26 14" />
      {/* Eyes */}
      <circle cx="12.5" cy="16" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="19.5" cy="16" r="0.9" fill="currentColor" stroke="none" />
      {/* Nose + smile */}
      <path d="M15.4 19 L16 19.7 L16.6 19" stroke={accent ? "var(--signal)" : "currentColor"} />
      <path d="M14 21 C 15 22, 17 22, 18 21" />
      {/* Whiskers */}
      <path d="M9 19 L11.5 19.4 M9 20.5 L11.5 20.4 M23 19 L20.5 19.4 M23 20.5 L20.5 20.4" opacity="0.55" />
    </svg>
  );
}

/** Tiny paw mark used for the settle animation when a case clears. */
export function PawMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <ellipse cx="12" cy="15" rx="4.5" ry="3.6" />
      <ellipse cx="5" cy="10" rx="1.6" ry="2.1" />
      <ellipse cx="9" cy="6.5" rx="1.6" ry="2.1" />
      <ellipse cx="15" cy="6.5" rx="1.6" ry="2.1" />
      <ellipse cx="19" cy="10" rx="1.6" ry="2.1" />
    </svg>
  );
}
