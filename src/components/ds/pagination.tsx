"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize = 10,
  onPageChange,
  className,
}: PaginationProps) {
  const start = totalItems ? (page - 1) * pageSize + 1 : undefined;
  const end = totalItems ? Math.min(page * pageSize, totalItems) : undefined;

  const pages = React.useMemo(() => {
    const list: (number | "...")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) list.push(i);
    } else {
      list.push(1);
      if (page > 3) list.push("...");
      for (
        let i = Math.max(2, page - 1);
        i <= Math.min(totalPages - 1, page + 1);
        i++
      ) {
        list.push(i);
      }
      if (page < totalPages - 2) list.push("...");
      list.push(totalPages);
    }
    return list;
  }, [page, totalPages]);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      {totalItems !== undefined ? (
        <p className="text-xs text-[var(--text-muted)]">
          Showing <span className="font-medium text-[var(--text-primary)]">{start}</span>–
          <span className="font-medium text-[var(--text-primary)]">{end}</span> of{" "}
          <span className="font-medium text-[var(--text-primary)]">{totalItems}</span> results
        </p>
      ) : (
        <span />
      )}

      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
        >
          <span className="hidden sm:inline">Prev</span>
        </Button>

        <div className="hidden sm:flex items-center gap-1">
          {pages.map((p, idx) =>
            p === "..." ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-2 text-xs text-[var(--text-muted)]"
              >
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={p === page ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-[var(--radius-sm)] px-2.5 text-xs font-medium transition-colors cursor-pointer",
                  p === page
                    ? "bg-[var(--brand-primary)] text-white"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]"
                )}
              >
                {p}
              </button>
            )
          )}
        </div>

        <span className="px-2 text-xs font-medium text-[var(--text-secondary)] sm:hidden">
          {page} / {totalPages}
        </span>

        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
        >
          <span className="hidden sm:inline">Next</span>
        </Button>
      </div>
    </div>
  );
}
