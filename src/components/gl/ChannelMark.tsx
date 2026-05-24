/**
 * Restrained brand marks for WhatsApp and Telegram. Monochrome by default
 * so they read as channel signals, not loud third-party logos. Pass
 * `tone="brand"` for the official colour when you want the brand to land
 * (used sparingly on the landing-page channel strip).
 */
import { cn } from "@/lib/utils";

export type ChannelName = "WhatsApp" | "Telegram";

interface Props {
  channel: ChannelName;
  className?: string;
  tone?: "mono" | "brand";
}

const BRAND_COLOR: Record<ChannelName, string> = {
  WhatsApp: "#25D366",
  Telegram: "#229ED9",
};

export function ChannelMark({ channel, className, tone = "mono" }: Props) {
  const color = tone === "brand" ? BRAND_COLOR[channel] : "currentColor";
  if (channel === "WhatsApp") {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className={cn("h-4 w-4", className)}
        fill={color}
      >
        <path d="M19.05 4.91A10 10 0 0 0 2.16 16.07L1 22l6.07-1.13A10 10 0 0 0 22 12a9.94 9.94 0 0 0-2.95-7.09Zm-2.4 11.36c-.3.83-1.74 1.6-2.42 1.66-.65.05-1.46.08-2.36-.15a13.4 13.4 0 0 1-4.27-2.32 9.5 9.5 0 0 1-2.84-3.94 4.06 4.06 0 0 1 .85-4.32 1.2 1.2 0 0 1 .87-.4c.22 0 .43 0 .62.01.2.01.46-.07.72.55.27.66.92 2.27 1 2.43.08.16.14.36.03.58-.11.22-.16.36-.32.55-.16.19-.33.42-.47.56-.16.16-.32.33-.14.65.18.32.8 1.32 1.71 2.13 1.17 1.04 2.16 1.36 2.48 1.52.32.16.5.13.69-.08.18-.22.79-.92.99-1.24.21-.32.41-.27.69-.16.27.11 1.74.82 2.04.97.3.15.5.22.57.34.07.12.07.7-.22 1.53Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("h-4 w-4", className)}
      fill={color}
    >
      <path d="M22 3.4 18.6 20a1.2 1.2 0 0 1-1.93.6l-4.5-3.32-2.17 2.09a.6.6 0 0 1-1.02-.4l-.05-3.92 7.95-7.18c.34-.31-.07-.46-.52-.18l-9.83 6.19-4.24-1.33c-.92-.29-.94-.93.2-1.38L20.6 2.45c.77-.3 1.6.15 1.4.95Z" />
    </svg>
  );
}
