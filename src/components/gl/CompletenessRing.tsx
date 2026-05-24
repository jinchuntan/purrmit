import { cn } from "@/lib/utils";

/**
 * Small circular progress indicator. Shows "present of needed" and
 * shifts from signal (crimson) to calm (sage) when full. Animation is
 * pure CSS transition so it eases on the same curve as the rest of the
 * UI without any JS tweening.
 */
export function CompletenessRing({
  present,
  needed,
  size = 28,
  className,
}: {
  present: number;
  needed: number;
  size?: number;
  className?: string;
}) {
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = needed === 0 ? 1 : Math.min(1, present / needed);
  const offset = c * (1 - ratio);
  const full = ratio >= 1;
  const colorVar = full ? "var(--calm)" : "var(--signal)";

  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      aria-label={`${present} of ${needed} required documents present`}
      role="img"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
          opacity={0.7}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colorVar}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{
            transition:
              "stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1), stroke 600ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </svg>
      <span
        className="absolute font-mono text-[9px] font-medium tabular-nums"
        style={{
          color: colorVar,
          transition: "color 600ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {present}/{needed}
      </span>
    </span>
  );
}
