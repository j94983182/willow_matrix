import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function TicketsIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Kanban columns with stacked cards look */}
      <rect x="2" y="3" width="6" height="18" rx="2" fill="currentColor" />
      <rect x="9" y="3" width="6" height="14" rx="2" fill="currentColor" opacity="0.7" />
      <rect x="16" y="3" width="6" height="10" rx="2" fill="currentColor" opacity="0.5" />
      {/* Card lines on first column */}
      <rect x="3.5" y="6" width="3" height="1" rx="0.5" fill="currentColor" opacity="0.3" />
      <rect x="3.5" y="9" width="3" height="1" rx="0.5" fill="currentColor" opacity="0.3" />
      <rect x="3.5" y="12" width="3" height="1" rx="0.5" fill="currentColor" opacity="0.3" />
    </svg>
  );
}
