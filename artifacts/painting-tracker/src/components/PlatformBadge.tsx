import { PLATFORM_LABELS, type Platform } from "@/lib/constants";

interface PlatformBadgeProps {
  platform: string;
  className?: string;
  active?: boolean;
}

const PLATFORM_STYLES: Record<Platform, { bg: string; color: string }> = {
  avito:     { bg: "hsl(153 56% 42% / 0.14)", color: "hsl(153 56% 28%)" },
  artmajeur: { bg: "hsl(265 56% 52% / 0.14)", color: "hsl(265 56% 36%)" },
  vk:        { bg: "hsl(218 91% 48% / 0.14)", color: "hsl(218 91% 34%)" },
  telegram:  { bg: "hsl(200 80% 42% / 0.14)", color: "hsl(200 80% 26%)" },
  instagram: { bg: "hsl(320 70% 52% / 0.14)", color: "hsl(320 70% 34%)" },
  facebook:  { bg: "hsl(220 68% 48% / 0.14)", color: "hsl(220 68% 32%)" },
};

export function PlatformBadge({ platform, className = "", active = true }: PlatformBadgeProps) {
  const label  = PLATFORM_LABELS[platform as Platform] ?? platform;
  const styles = PLATFORM_STYLES[platform as Platform] ?? { bg: "hsl(220 20% 92%)", color: "hsl(220 20% 38%)" };

  return (
    <span
      className={`md-chip ${className}`}
      style={{
        background: active ? styles.bg : "hsl(var(--md-surface-variant))",
        color: active ? styles.color : "hsl(var(--md-on-surface-variant))",
        opacity: active ? 1 : 0.7,
      }}
    >
      {label}
    </span>
  );
}
