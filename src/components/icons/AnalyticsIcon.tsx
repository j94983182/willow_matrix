import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function AnalyticsIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Bar 1 - shortest (lightest) */}
      <rect x="2" y="14" width="6" height="7" rx="2" fill="currentColor" opacity="0.5" />

      {/* Bar 2 - medium */}
      <rect x="9" y="7" width="6" height="14" rx="2" fill="currentColor" opacity="0.7" />

      {/* Bar 3 - tallest (full opacity) */}
      <rect x="16" y="3" width="6" height="18" rx="2" fill="currentColor" />
    </svg>
  );
}
