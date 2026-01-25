import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function AgentsIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-5 w-5 shrink-0", className)}
    >
      <defs>
        {/* AI gradient - cyan to pink */}
        <linearGradient id="aiGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <linearGradient id="aiGradient2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>

      {/* Main 4-point star (sparkle) - large */}
      <path
        d="M12 0l2.5 8.5L23 11l-8.5 2.5L12 22l-2.5-8.5L1 11l8.5-2.5L12 0z"
        fill="url(#aiGradient)"
      />

      {/* Small sparkle - top right */}
      <path
        d="M19 2l0.5 1.5L21 4l-1.5 0.5L19 6l-0.5-1.5L17 4l1.5-0.5L19 2z"
        fill="#ec4899"
      />

      {/* Small sparkle - bottom left */}
      <path
        d="M5 17l0.5 1.5L7 19l-1.5 0.5L5 21l-0.5-1.5L3 19l1.5-0.5L5 17z"
        fill="#06b6d4"
      />

      {/* Glow effect behind main star */}
      <circle cx="12" cy="10" r="5" fill="url(#aiGradient)" opacity="0.15" />
    </svg>
  );
}
