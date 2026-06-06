import { STATUS_LABELS, type ItemStatus } from "@/lib/constants";

interface StatusBadgeProps {
  status: string;
  className?: string;
  size?: "sm" | "md";
}

const STATUS_STYLES: Record<ItemStatus, { bg: string; color: string; dot: string }> = {
  "on-sale":  { bg: "hsl(218 91% 48% / 0.12)", color: "hsl(218 91% 36%)", dot: "hsl(218 91% 48%)" },
  "sold":     { bg: "hsl(38 92% 50% / 0.14)",  color: "hsl(38 92% 28%)",  dot: "hsl(38 92% 50%)" },
  "finished": { bg: "hsl(142 56% 38% / 0.12)", color: "hsl(142 56% 26%)", dot: "hsl(142 56% 38%)" },
};

export function StatusBadge({ status, className = "", size = "sm" }: StatusBadgeProps) {
  const label  = STATUS_LABELS[status as ItemStatus] ?? status;
  const styles = STATUS_STYLES[status as ItemStatus] ?? { bg: "hsl(220 20% 92%)", color: "hsl(220 20% 38%)", dot: "hsl(220 20% 58%)" };

  return (
    <span
      data-testid={`status-badge-${status}`}
      className={`md-chip ${size === "md" ? "text-[13px] py-1.5 px-4" : ""} ${className}`}
      style={{ background: styles.bg, color: styles.color }}
    >
      <span
        className="inline-block rounded-full flex-shrink-0"
        style={{ width: 6, height: 6, background: styles.dot }}
      />
      {label}
    </span>
  );
}
