import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function WallStreetIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Area fill under the line - gradient effect */}
      <path
        d="M3 20l5-8 4 4 9-12v16H3z"
        fill="currentColor"
        opacity="0.25"
      />
      <path
        d="M3 20l5-8 4 4 9-12v8l-9 4-4-2-5 6z"
        fill="currentColor"
        opacity="0.15"
      />
      {/* Main trend line */}
      <path
        d="M3 18l5-7 4 4 9-11"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Arrow head */}
      <path
        d="M17 4h4v4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
