import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function ResourcesIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Book 1 - left (full opacity) */}
      <rect x="2" y="2" width="5" height="20" rx="1" fill="currentColor" />

      {/* Book 2 - middle */}
      <rect x="9" y="4" width="5" height="18" rx="1" fill="currentColor" opacity="0.7" />

      {/* Book 3 - right (lightest) */}
      <rect x="16" y="2" width="5" height="20" rx="1" fill="currentColor" opacity="0.5" />
    </svg>
  );
}
