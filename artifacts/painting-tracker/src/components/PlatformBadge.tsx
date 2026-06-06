import { PLATFORM_LABELS, PLATFORM_COLORS, type Platform } from "@/lib/constants";

interface PlatformBadgeProps {
  platform: string;
  className?: string;
}

export function PlatformBadge({ platform, className = "" }: PlatformBadgeProps) {
  const label = PLATFORM_LABELS[platform as Platform] ?? platform;
  const color = PLATFORM_COLORS[platform as Platform] ?? "bg-gray-100 text-gray-700";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${color} ${className}`}>
      {label}
    </span>
  );
}
