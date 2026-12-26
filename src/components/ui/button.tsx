import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#060d24] text-white hover:bg-[#0f1f4b] dark:bg-[#1e5eff] dark:text-white dark:hover:bg-[#3b72ff] shadow-sm",
        accent:
          "bg-gradient-to-r from-[#1e5eff] to-[#155dfc] text-white hover:brightness-110 shadow-[0_2px_12px_rgba(30,94,255,0.28)] active:scale-[0.99]",
        outline:
          "border border-border bg-card text-foreground hover:bg-muted/80 hover:border-[#1e5eff]/40",
        secondary:
          "bg-muted text-foreground hover:bg-muted/75",
        ghost: "hover:bg-muted text-muted-foreground hover:text-foreground",
        destructive:
          "bg-red-600 text-white hover:bg-red-700 dark:bg-red-500/90 dark:hover:bg-red-500",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-5 text-sm font-semibold",
        icon: "h-8 w-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
