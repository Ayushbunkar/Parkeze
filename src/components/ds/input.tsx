import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, leftElement, rightElement, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        {leftElement && (
          <span className="pointer-events-none absolute left-3 inline-flex items-center text-[var(--text-muted)]">
            {leftElement}
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            "flex h-11 min-h-[44px] sm:h-10 sm:min-h-[40px] w-full rounded-[var(--radius-md)] border bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] transition-colors",
            "focus-visible:outline-none focus-visible:border-[var(--brand-primary)] focus-visible:shadow-[var(--shadow-focus)]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            hasError
              ? "border-[var(--status-danger)] focus-visible:border-[var(--status-danger)]"
              : "border-[var(--border-default)] hover:border-[var(--border-strong)]",
            leftElement && "pl-10",
            rightElement && "pr-10",
            className
          )}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-3 inline-flex items-center text-[var(--text-muted)]">
            {rightElement}
          </span>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[96px] w-full rounded-[var(--radius-md)] border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] transition-colors",
          "focus-visible:outline-none focus-visible:border-[var(--brand-primary)] focus-visible:shadow-[var(--shadow-focus)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          hasError
            ? "border-[var(--status-danger)]"
            : "border-[var(--border-default)] hover:border-[var(--border-strong)]",
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  helperText,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="text-sm font-medium text-[var(--text-primary)]"
      >
        {label}
        {required && (
          <span className="ml-1 text-[var(--status-danger)]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-[var(--status-danger)]" role="alert">
          {error}
        </p>
      ) : (
        helperText && (
          <p className="text-xs text-[var(--text-muted)]">{helperText}</p>
        )
      )}
    </div>
  );
}

export function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "grid grid-cols-1 gap-6 border-b border-[var(--border-subtle)] pb-8 last:border-b-0 last:pb-0 lg:grid-cols-12",
        className
      )}
    >
      <div className="lg:col-span-4">
        <h3 className="text-base font-semibold text-[var(--text-primary)]">
          {title}
        </h3>
        {description && (
          <p className="mt-1 text-sm text-[var(--text-muted)]">{description}</p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
        {children}
      </div>
    </section>
  );
}
