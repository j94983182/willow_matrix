import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function TeamsIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Chat bubble - back layer */}
      <path
        d="M22 11c0 4.5-4.5 8-10 8-1.1 0-2.2-.1-3.2-.4L3 22v-5C1.8 15.3 1 13.2 1 11 1 6.5 5.5 3 12 3s10 3.5 10 8z"
        fill="currentColor"
        opacity="0.5"
      />

      {/* Chat bubble - main */}
      <path
        d="M21 11c0 4-4 7-9 7-1 0-2-.1-2.8-.3L4 21v-4.5C2.8 15 2 13.1 2 11c0-4 4-7 9-7s10 3 10 7z"
        fill="currentColor"
        opacity="0.8"
      />

      {/* Chat bubble - highlight */}
      <path
        d="M19 10c0 3-3 5.5-7 5.5-.7 0-1.4-.1-2-.2L6 17v-3C5 12.8 4.5 11.5 4.5 10c0-3 3-5.5 7-5.5s7.5 2.5 7.5 5.5z"
        fill="currentColor"
      />
    </svg>
  );
}
