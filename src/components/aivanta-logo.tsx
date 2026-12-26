import * as React from "react";

export function AivantaMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#060D24" />
      <path
        d="M16 6L25.5 24H21L16 14L11 24H6.5L16 6Z"
        fill="url(#aivanta_logo_grad)"
      />
      <circle cx="16" cy="22.5" r="2.2" fill="#10B981" />
      <defs>
        <linearGradient
          id="aivanta_logo_grad"
          x1="6.5"
          y1="6"
          x2="25.5"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#60A5FA" />
          <stop offset="1" stopColor="#1E5EFF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function AivantaWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <AivantaMark className="h-6 w-6 shrink-0" />
      <span className="text-[16px] font-semibold tracking-[-0.03em] text-foreground">
        Aivanta
      </span>
    </span>
  );
}
