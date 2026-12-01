import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "./utils";

export const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(function Label({ className, ...props }, ref) {
  return (
    <LabelPrimitive.Root
      ref={ref}
      className={cn("text-ax-sm font-medium text-ax-fg leading-none", className)}
      {...props}
    />
  );
});

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, type = "text", ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        "flex h-10 w-full rounded-lg border border-ax-border bg-ax-bg px-3 py-2 text-ax-base text-ax-fg placeholder:text-ax-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { autoResize?: boolean; maxRows?: number }
>(function Textarea({ className, autoResize, maxRows = 10, onInput, ...props }, forwardedRef) {
  const innerRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useImperativeHandle(forwardedRef, () => innerRef.current as HTMLTextAreaElement);

  const resize = React.useCallback(() => {
    const node = innerRef.current;
    if (!node || !autoResize) return;
    node.style.height = "auto";
    const lineHeight = Number.parseFloat(getComputedStyle(node).lineHeight) || 24;
    const max = lineHeight * maxRows;
    node.style.height = `${Math.min(node.scrollHeight, max)}px`;
    node.style.overflowY = node.scrollHeight > max ? "auto" : "hidden";
  }, [autoResize, maxRows]);

  React.useLayoutEffect(resize, [resize, props.value]);

  return (
    <textarea
      ref={innerRef}
      onInput={(event) => {
        resize();
        onInput?.(event);
      }}
      className={cn(
        "flex min-h-[44px] w-full resize-none rounded-xl border border-ax-border bg-ax-bg px-3 py-2.5 text-ax-base text-ax-fg placeholder:text-ax-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});
