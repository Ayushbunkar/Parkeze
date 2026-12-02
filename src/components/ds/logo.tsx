import * as React from "react";
import { cn } from "@/lib/utils";

export function ParkEazyLogo({
  showWordmark = true,
  className,
}: {
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill="#2563EB" />
        <path
          d="M11 25V11H18.5C22.09 11 24.5 13.01 24.5 16C24.5 18.99 22.09 21 18.5 21H14.5V25H11ZM14.5 18H18.2C19.86 18 20.9 17.2 20.9 16C20.9 14.8 19.86 14 18.2 14H14.5V18Z"
          fill="#FFFFFF"
        />
        <circle cx="26" cy="25" r="3" fill="#14B8A6" />
      </svg>
      {showWordmark && (
        <span className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
          Park<span className="text-[var(--brand-primary)]">Eazy</span>
        </span>
      )}
    </span>
  );
}
