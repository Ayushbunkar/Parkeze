"use client";

import * as React from "react";
import { Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PickerProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const DatePicker = React.forwardRef<HTMLInputElement, PickerProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        <span className="pointer-events-none absolute left-3 inline-flex items-center text-[var(--text-muted)]">
          <Calendar className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <input
          ref={ref}
          type="date"
          className={cn(
            "flex h-11 min-h-[44px] sm:h-10 sm:min-h-[40px] w-full rounded-[var(--radius-md)] border bg-[var(--bg-surface)] pl-10 pr-3.5 py-2 text-sm text-[var(--text-primary)] transition-colors",
            "focus-visible:outline-none focus-visible:border-[var(--brand-primary)] focus-visible:shadow-[var(--shadow-focus)]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            hasError
              ? "border-[var(--status-danger)]"
              : "border-[var(--border-default)] hover:border-[var(--border-strong)]",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
DatePicker.displayName = "DatePicker";

export const TimePicker = React.forwardRef<HTMLInputElement, PickerProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        <span className="pointer-events-none absolute left-3 inline-flex items-center text-[var(--text-muted)]">
          <Clock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <input
          ref={ref}
          type="time"
          className={cn(
            "flex h-11 min-h-[44px] sm:h-10 sm:min-h-[40px] w-full rounded-[var(--radius-md)] border bg-[var(--bg-surface)] pl-10 pr-3.5 py-2 text-sm text-[var(--text-primary)] transition-colors",
            "focus-visible:outline-none focus-visible:border-[var(--brand-primary)] focus-visible:shadow-[var(--shadow-focus)]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            hasError
              ? "border-[var(--status-danger)]"
              : "border-[var(--border-default)] hover:border-[var(--border-strong)]",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
TimePicker.displayName = "TimePicker";
