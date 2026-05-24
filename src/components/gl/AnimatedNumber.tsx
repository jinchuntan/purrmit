import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Eased count animation. Tween matches the rest of the app's curve
 * (cubic-bezier(0.22, 1, 0.36, 1) ≈ ease-out cubic), kept short and
 * rounded so numbers never look like a slot machine or show floats.
 */
export function AnimatedNumber({
  value,
  duration = 700,
  format,
  className,
}: {
  value: number;
  duration?: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const [display, setDisplay] = useState<number>(value);
  const fromRef = useRef<number>(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = fromRef.current;
    if (from === value) return;
    let start: number | null = null;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const tick = (ts: number) => {
      if (start === null) start = ts;
      const t = Math.min(1, (ts - start) / duration);
      const v = from + (value - from) * ease(t);
      setDisplay(v);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  const rounded = Math.round(display);
  return (
    <span className={cn("tabular-nums", className)}>
      {format ? format(rounded) : rounded.toString()}
    </span>
  );
}

/**
 * Count-up that only fires the first time it scrolls into view.
 * Decoration is fine here because this lives only on marketing surfaces.
 */
export function CountUpOnView({
  to,
  duration = 1400,
  className,
  format,
}: {
  to: number;
  duration?: number;
  className?: string;
  format?: (n: number) => string;
}) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || firedRef.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && !firedRef.current) {
            firedRef.current = true;
            setValue(to);
            io.disconnect();
          }
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [to]);

  return (
    <span ref={ref} className={className}>
      <AnimatedNumber value={value} duration={duration} format={format} />
    </span>
  );
}
