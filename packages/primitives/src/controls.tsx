import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { Check, Minus } from "lucide-react";
import { cn } from "./utils";

export const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(function Checkbox({ className, ...props }, ref) {
  return (
    <CheckboxPrimitive.Root
      ref={ref}
      className={cn(
        "peer size-[18px] shrink-0 rounded-[5px] border border-ax-border-strong bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-ax-accent data-[state=checked]:border-ax-accent data-[state=indeterminate]:bg-ax-accent data-[state=indeterminate]:border-ax-accent",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-ax-accent-fg">
        {props.checked === "indeterminate" ? (
          <Minus className="size-3.5" />
        ) : (
          <Check className="size-3.5" />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
});

export const RadioGroup = RadioGroupPrimitive.Root;

export const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(function RadioGroupItem({ className, ...props }, ref) {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "size-[18px] shrink-0 rounded-full border border-ax-border-strong bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-ax-accent",
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <span className="size-2.5 rounded-full bg-ax-accent" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
});

export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(function Switch({ className, ...props }, ref) {
  return (
    <SwitchPrimitive.Root
      ref={ref}
      className={cn(
        "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-ax-accent data-[state=unchecked]:bg-ax-surface-active",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0" />
    </SwitchPrimitive.Root>
  );
});

export const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(function Slider({ className, ...props }, ref) {
  return (
    <SliderPrimitive.Root
      ref={ref}
      className={cn("relative flex w-full touch-none select-none items-center", className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-ax-surface-active">
        <SliderPrimitive.Range className="absolute h-full bg-ax-accent" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block size-4 rounded-full border border-ax-border bg-ax-bg shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus disabled:pointer-events-none" />
    </SliderPrimitive.Root>
  );
});

export interface ButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  attached?: boolean;
}

/** Groups related buttons; attached mode collapses the shared border radius. */
export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  { className, attached = true, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      role="group"
      className={cn(
        "inline-flex items-stretch",
        attached &&
          "[&>*]:rounded-none [&>*:first-child]:rounded-s-md [&>*:last-child]:rounded-e-md [&>*+*]:-ms-px",
        className,
      )}
      {...props}
    />
  );
});

export type ToggleVariant = "default" | "outline";
export type ToggleSize = "sm" | "md" | "lg";

export interface ToggleProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  pressed?: boolean;
  variant?: ToggleVariant;
  size?: ToggleSize;
}

export const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
  { className, pressed = false, variant = "default", size = "md", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={pressed}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium text-ax-fg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus focus-visible:ring-offset-2 focus-visible:ring-offset-ax-bg disabled:pointer-events-none disabled:opacity-50",
        variant === "outline" && "border border-ax-border bg-transparent",
        variant === "default" && "bg-transparent",
        pressed
          ? "bg-ax-surface-active text-ax-fg"
          : variant === "default"
            ? "hover:bg-ax-surface-hover"
            : "hover:bg-ax-surface-hover",
        size === "sm" && "h-8 px-2.5 text-ax-sm",
        size === "md" && "h-9 px-3 text-ax-base",
        size === "lg" && "h-10 px-4 text-ax-base",
        className,
      )}
      {...props}
    />
  );
});

interface ToggleGroupContextValue {
  values: string[];
  toggle: (value: string) => void;
  type: "single" | "multiple";
}

const ToggleGroupContext = React.createContext<ToggleGroupContextValue | null>(null);

export interface ToggleGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  type?: "single" | "multiple";
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: (value: string | string[]) => void;
}

/** Accessible toggle group with roving arrow-key focus. */
export function ToggleGroup({
  type = "single",
  value,
  defaultValue,
  onValueChange,
  className,
  children,
  ...props
}: ToggleGroupProps) {
  const toArray = (input: string | string[] | undefined): string[] =>
    input === undefined ? [] : Array.isArray(input) ? input : input ? [input] : [];
  const [internal, setInternal] = React.useState<string[]>(toArray(defaultValue));
  const values = value === undefined ? internal : toArray(value);

  const toggle = (next: string) => {
    const resolved =
      type === "single"
        ? values.includes(next)
          ? []
          : [next]
        : values.includes(next)
          ? values.filter((item) => item !== next)
          : [...values, next];
    if (value === undefined) setInternal(resolved);
    onValueChange?.(type === "single" ? (resolved[0] ?? "") : resolved);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
      return;
    const buttons = [
      ...(event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-ax-toggle]") ?? []),
    ];
    if (!buttons.length) return;
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : (current + delta + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[next]?.focus();
  };

  return (
    <ToggleGroupContext.Provider value={{ values, toggle, type }}>
      <div
        role="group"
        className={cn("inline-flex items-center gap-1", className)}
        onKeyDown={onKeyDown}
        {...props}
      >
        {children}
      </div>
    </ToggleGroupContext.Provider>
  );
}

export interface ToggleGroupItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  size?: ToggleSize;
}

export function ToggleGroupItem({
  value,
  className,
  size = "md",
  children,
  ...props
}: ToggleGroupItemProps) {
  const context = React.useContext(ToggleGroupContext);
  const pressed = context?.values.includes(value) ?? false;
  return (
    <Toggle
      data-ax-toggle
      pressed={pressed}
      size={size}
      onClick={() => context?.toggle(value)}
      className={cn(pressed && "shadow-[var(--ax-button-shadow)]", className)}
      {...props}
    >
      {children}
    </Toggle>
  );
}

export interface SegmentedControlProps {
  options: { value: string; label: React.ReactNode; disabled?: boolean }[];
  value: string;
  onValueChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
}

/** Single-choice segmented control built on the toggle group. */
export function SegmentedControl({
  options,
  value,
  onValueChange,
  ariaLabel,
  className,
}: SegmentedControlProps) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => typeof next === "string" && next && onValueChange(next)}
      aria-label={ariaLabel}
      className={cn("rounded-lg border border-ax-border bg-ax-surface p-0.5", className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          size="sm"
          disabled={option.disabled}
          className="rounded-md aria-pressed:bg-ax-bg aria-pressed:shadow-[var(--ax-button-shadow)]"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
