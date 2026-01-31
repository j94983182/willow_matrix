import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Calendar body */}
      <rect x="3" y="5" width="18" height="16" rx="2.5" fill="currentColor" opacity="0.15" stroke="currentColor" strokeWidth="1.5" />
      {/* Top bar */}
      <rect x="3" y="5" width="18" height="5" rx="2.5" fill="currentColor" opacity="0.85" />
      {/* Hooks */}
      <line x1="8" y1="3" x2="8" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="16" y1="3" x2="16" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      {/* Date dots */}
      <circle cx="8" cy="14" r="1.2" fill="currentColor" opacity="0.6" />
      <circle cx="12" cy="14" r="1.2" fill="currentColor" opacity="0.6" />
      <circle cx="16" cy="14" r="1.2" fill="currentColor" opacity="0.6" />
      <circle cx="8" cy="18" r="1.2" fill="currentColor" opacity="0.4" />
      <circle cx="12" cy="18" r="1.2" fill="currentColor" opacity="0.4" />
    </svg>
  );
}
