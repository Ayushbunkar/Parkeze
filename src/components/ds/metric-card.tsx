import * as React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "./card";

export interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: string;
    direction: "up" | "down" | "neutral";
  };
  icon?: React.ReactNode;
  accent?: "blue" | "teal" | "neutral";
  className?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  trend,
  icon,
  accent = "blue",
  className,
}: MetricCardProps) {
  return (
    <Card variant="elevated" className={cn("p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
          {title}
        </span>
        {icon && (
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]",
              accent === "teal"
                ? "bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]"
                : accent === "blue"
                ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
            )}
          >
            {icon}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2.5">
        <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {value}
        </span>
        {trend && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-[var(--radius-full)] px-2 py-0.5 text-xs font-semibold",
              trend.direction === "up"
                ? "bg-[var(--status-success-soft)] text-[var(--status-success)]"
                : trend.direction === "down"
                ? "bg-[var(--status-danger-soft)] text-[var(--status-danger)]"
                : "bg-[var(--bg-surface-muted)] text-[var(--text-muted)]"
            )}
          >
            {trend.direction === "up" && <ArrowUpRight className="h-3 w-3" />}
            {trend.direction === "down" && <ArrowDownRight className="h-3 w-3" />}
            {trend.value}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1.5 text-xs text-[var(--text-muted)]">{subtitle}</p>
      )}
    </Card>
  );
}
