import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function CrmIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Connection lines - triangle */}
      <line x1="12" y1="4" x2="4" y2="18" stroke="currentColor" strokeWidth="2" opacity="0.35" />
      <line x1="12" y1="4" x2="20" y2="18" stroke="currentColor" strokeWidth="2" opacity="0.35" />
      <line x1="4" y1="18" x2="20" y2="18" stroke="currentColor" strokeWidth="2" opacity="0.35" />

      {/* Node - top */}
      <circle cx="12" cy="4" r="4" fill="currentColor" />

      {/* Node - bottom left */}
      <circle cx="4" cy="18" r="4" fill="currentColor" opacity="0.5" />

      {/* Node - bottom right */}
      <circle cx="20" cy="18" r="4" fill="currentColor" opacity="0.7" />
    </svg>
  );
}
