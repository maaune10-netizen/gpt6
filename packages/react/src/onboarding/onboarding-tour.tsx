"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Button, IconButton } from "@ai-experience/primitives/button";

export interface OnboardingStep {
  title: string;
  description: string;
  /** CSS selector of the element to highlight. Missing targets centre the card. */
  target?: string;
}

export interface OnboardingTourProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  steps: OnboardingStep[];
  onComplete?: () => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Reopenable product tour with a spotlight on each target and keyboard dismissal. */
export function OnboardingTour({ open, onOpenChange, steps, onComplete }: OnboardingTourProps) {
  const [index, setIndex] = React.useState(0);
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  const nextRef = React.useRef<HTMLButtonElement>(null);
  const step = steps[index];

  React.useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  React.useEffect(() => {
    if (!open || !step) return;
    const measure = () => {
      const target = step.target ? document.querySelector(step.target) : null;
      setRect(target ? target.getBoundingClientRect() : null);
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step]);

  React.useEffect(() => {
    if (!open) return;
    nextRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, index, onOpenChange]);

  if (!open || !step) return null;

  const last = index === steps.length - 1;
  const finish = () => {
    onComplete?.();
    onOpenChange(false);
  };
  const cardTop = rect
    ? clamp(rect.bottom + 14, 16, window.innerHeight - 220)
    : Math.max(16, window.innerHeight / 2 - 110);
  const cardLeft = rect
    ? clamp(rect.left, 16, Math.max(16, window.innerWidth - 360))
    : Math.max(16, window.innerWidth / 2 - 180);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ax-tour-title"
      className="fixed inset-0 z-[var(--ax-z-modal)]"
    >
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none fixed rounded-xl shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] ring-2 ring-ax-accent transition-all duration-200"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        />
      ) : (
        <div aria-hidden className="fixed inset-0 bg-black/55" />
      )}
      <div
        className="fixed w-[min(92vw,340px)] rounded-2xl border border-ax-border bg-ax-bg-elevated p-4 shadow-dialog"
        style={{ top: cardTop, left: cardLeft }}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wide text-ax-muted">
            Step {index + 1} of {steps.length}
          </p>
          <IconButton label="Skip tour" size="sm" onClick={() => onOpenChange(false)}>
            <X className="size-3.5" />
          </IconButton>
        </div>
        <h2 id="ax-tour-title" className="mt-1 text-ax-lg font-semibold">
          {step.title}
        </h2>
        <p className="mt-1 text-ax-sm text-ax-muted">{step.description}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={index === 0}
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
          >
            <ArrowLeft className="size-3.5" /> Back
          </Button>
          <div className="flex items-center gap-1.5">
            {steps.map((_, dot) => (
              <span
                key={dot}
                className={`size-1.5 rounded-full ${dot === index ? "bg-ax-accent" : "bg-ax-border-strong"}`}
              />
            ))}
            <Button
              ref={nextRef}
              size="sm"
              variant="primary"
              onClick={() => (last ? finish() : setIndex((value) => value + 1))}
            >
              {last ? "Finish" : "Next"}
              {last ? null : <ArrowRight className="size-3.5" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
