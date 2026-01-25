import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function MailIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Envelope body - lower portion */}
      <path
        d="M2 9v9a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V9l-10 6L2 9z"
        fill="currentColor"
        opacity="0.6"
      />

      {/* Open flap - lifted up */}
      <path
        d="M22 7.5V9l-10 6L2 9V7.5a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3z"
        fill="currentColor"
        opacity="0.9"
      />

      {/* Flap fold line - shows the crease */}
      <path
        d="M2 9l10 6 10-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.5"
      />

      {/* Inner shadow for depth */}
      <path
        d="M5 21h14a3 3 0 0 0 3-3v-3l-10 4L2 15v3a3 3 0 0 0 3 3z"
        fill="currentColor"
        opacity="0.3"
      />

      {/* Paper peeking out */}
      <rect x="6" y="11" width="12" height="8" rx="1" fill="currentColor" opacity="0.2" />
    </svg>
  );
}
