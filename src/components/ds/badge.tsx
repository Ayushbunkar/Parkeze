import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "primary"
  | "teal"
  | "success"
  | "warning"
  | "danger"
  | "outline";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default:
    "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-transparent",
  primary:
    "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] border-[var(--brand-primary-border)]",
  teal:
    "bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] border-[var(--brand-teal-border)]",
  success:
    "bg-[var(--status-success-soft)] text-[var(--status-success)] border-transparent",
  warning:
    "bg-[var(--status-warning-soft)] text-[var(--status-warning)] border-transparent",
  danger:
    "bg-[var(--status-danger-soft)] text-[var(--status-danger)] border-transparent",
  outline:
    "bg-transparent text-[var(--text-secondary)] border-[var(--border-default)]",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

export function Badge({
  className,
  variant = "default",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full bg-current shrink-0"
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
