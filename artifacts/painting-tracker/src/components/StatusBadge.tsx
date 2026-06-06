import { STATUS_LABELS, STATUS_COLORS, type ItemStatus } from "@/lib/constants";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const label = STATUS_LABELS[status as ItemStatus] ?? status;
  const color = STATUS_COLORS[status as ItemStatus] ?? "bg-gray-100 text-gray-700";
  return (
    <span
      data-testid={`status-badge-${status}`}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${color} ${className}`}
    >
      {label}
    </span>
  );
}
