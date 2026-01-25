import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function AlertsIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {/* Bell shadow/back layer - wider */}
      <path
        d="M12 2a7 7 0 0 0-7 7c0 4-1.5 6.5-2.5 8-.3.4-.5.8-.5 1.2 0 .5.4.8 1 .8h18c.6 0 1-.3 1-.8 0-.4-.2-.8-.5-1.2-1-1.5-2.5-4-2.5-8a7 7 0 0 0-7-7z"
        fill="currentColor"
        opacity="0.5"
      />

      {/* Bell body - main */}
      <path
        d="M12 3a6 6 0 0 0-6 6c0 3.5-1 6-2 7.5h16c-1-1.5-2-4-2-7.5a6 6 0 0 0-6-6z"
        fill="currentColor"
        opacity="0.8"
      />

      {/* Bell highlight - left side */}
      <path
        d="M12 3a6 6 0 0 0-5 2.7c-.6 1-1 2.1-1 3.3 0 2.5-.5 4.5-1.2 6h5.2V3z"
        fill="currentColor"
      />

      {/* Clapper */}
      <path
        d="M9 19.5a3 3 0 0 0 6 0"
        fill="currentColor"
      />

      {/* Top knob */}
      <circle cx="12" cy="2" r="2" fill="currentColor" />
    </svg>
  );
}
