import { cn } from '@/lib/utils';

interface IconProps {
  className?: string;
}

export function SIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("h-6 w-6 shrink-0", className)}
    >
      {/* Circle border */}
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none" />

      {/* Serif S letter */}
      <text
        x="12"
        y="17.5"
        textAnchor="middle"
        fill="currentColor"
        fontSize="17"
        fontFamily="Georgia, Times, serif"
        fontWeight="500"
      >
        S
      </text>
    </svg>
  );
}
