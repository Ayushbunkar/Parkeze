import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type IconSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_MAP: Record<IconSize, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
};

export interface IconProps extends React.SVGAttributes<SVGElement> {
  icon: LucideIcon;
  size?: IconSize;
  strokeWidth?: number;
}

/** Standardized ParkEazy icon wrapper (Lucide, 1.75px stroke, fixed size scale). */
export function Icon({
  icon: LucideComponent,
  size = "md",
  strokeWidth = 1.75,
  className,
  ...props
}: IconProps) {
  const px = SIZE_MAP[size];
  return (
    <LucideComponent
      size={px}
      strokeWidth={strokeWidth}
      className={cn("shrink-0", className)}
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    />
  );
}
