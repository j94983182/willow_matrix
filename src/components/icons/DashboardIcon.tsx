import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function DashboardIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Asymmetric bento grid - filled with depth */}
      <rect x="3" y="3" width="9" height="9" rx="2.5" fill="currentColor" />
      <rect x="14" y="3" width="7" height="5" rx="2" fill="currentColor" opacity="0.7" />
      <rect x="14" y="10" width="7" height="11" rx="2" fill="currentColor" opacity="0.85" />
      <rect x="3" y="14" width="9" height="7" rx="2.5" fill="currentColor" opacity="0.6" />
    </svg>
  );
}
