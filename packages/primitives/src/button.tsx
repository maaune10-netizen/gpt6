import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "./utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "outline" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
  loading?: boolean;
}

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-[var(--ax-duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus focus-visible:ring-offset-2 focus-visible:ring-offset-ax-bg disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0 [&_svg]:size-[18px]";

const variants: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-ax-accent text-ax-accent-fg shadow-[var(--ax-button-shadow)] hover:bg-ax-accent-hover active:bg-ax-accent-active",
  secondary: "bg-ax-surface text-ax-fg hover:bg-ax-surface-hover border border-ax-border",
  ghost: "bg-transparent text-ax-fg hover:bg-ax-surface-hover",
  outline: "border border-ax-border bg-transparent text-ax-fg hover:bg-ax-surface-hover",
  danger:
    "border border-transparent bg-ax-danger text-ax-danger-fg shadow-[var(--ax-button-shadow)] hover:bg-ax-danger-hover active:bg-ax-danger-active",
  link: "bg-transparent text-ax-link underline-offset-4 hover:underline p-0 h-auto",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 rounded-md px-3 text-ax-sm",
  md: "h-10 rounded-lg px-4 text-ax-base",
  lg: "h-12 rounded-xl px-6 text-ax-lg",
  icon: "size-10 rounded-lg p-0",
  "icon-sm": "size-8 rounded-md p-0",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", size = "md", asChild, loading, children, disabled, ...props },
  ref,
) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {children}
    </Comp>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, "size" | "variant"> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  label: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, variant = "ghost", size = "md", label, children, ...props },
  ref,
) {
  const sizeClass =
    size === "sm"
      ? "size-8 rounded-md"
      : size === "lg"
        ? "size-12 rounded-xl"
        : "size-9 rounded-lg";
  return (
    <Button
      ref={ref}
      variant={variant}
      aria-label={label}
      title={label}
      className={cn("p-0", sizeClass, className)}
      {...props}
    >
      {children}
    </Button>
  );
});
