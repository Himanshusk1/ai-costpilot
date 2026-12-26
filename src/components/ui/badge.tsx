import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium tracking-[0.01em] transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-muted text-foreground",
        success:
          "bg-[#e8f4ee] text-[#0b5a40] dark:bg-[#0f2e24] dark:text-[#4ade9e]",
        warning:
          "bg-[#fef5e4] text-[#8a5700] dark:bg-[#2b210d] dark:text-[#f5c451]",
        info:
          "bg-[#eef2f6] text-[#334155] dark:bg-[#1e2631] dark:text-[#cbd5e1]",
        outline: "border border-border text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
