"use client";

import * as React from "react";
import { BookOpen, Code2, Image, Lightbulb, PenLine, Search } from "lucide-react";
import { cn } from "@ai-experience/primitives/utils";

export interface Suggestion {
  id: string;
  label: string;
  prompt: string;
  icon?: "image" | "code" | "search" | "book" | "idea" | "write";
}

const DEFAULT_SUGGESTIONS: Suggestion[] = [
  {
    id: "image",
    label: "Create an image",
    prompt: "Create an illustration of a calm coastal town at sunrise",
    icon: "image",
  },
  {
    id: "write",
    label: "Help me write",
    prompt: "Help me write a friendly product update email",
    icon: "write",
  },
  {
    id: "code",
    label: "Code",
    prompt: "Explain how to debounce a React event handler",
    icon: "code",
  },
  {
    id: "search",
    label: "Research",
    prompt: "Research the latest approaches to design tokens in component libraries",
    icon: "search",
  },
  {
    id: "learn",
    label: "Learn something",
    prompt: "Teach me how streaming responses work in web apps",
    icon: "book",
  },
  {
    id: "idea",
    label: "Brainstorm",
    prompt: "Give me five ideas for an AI onboarding experience",
    icon: "idea",
  },
];

const ICONS = {
  image: Image,
  code: Code2,
  search: Search,
  book: BookOpen,
  idea: Lightbulb,
  write: PenLine,
};

export interface WelcomeScreenProps {
  title?: string;
  subtitle?: string;
  suggestions?: Suggestion[];
  onSuggestion?: (suggestion: Suggestion) => void;
  children?: React.ReactNode;
  className?: string;
}

export function WelcomeScreen({
  title = "What can I help with?",
  subtitle,
  suggestions = DEFAULT_SUGGESTIONS.slice(0, 4),
  onSuggestion,
  children,
  className,
}: WelcomeScreenProps) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[var(--ax-content-width)] flex-col items-center px-4 pt-10 sm:pt-16",
        className,
      )}
    >
      <h1 className="text-center text-[26px] font-semibold tracking-tight sm:text-[32px]">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-2 max-w-lg text-center text-ax-base text-ax-muted">{subtitle}</p>
      ) : null}
      {children ? <div className="mt-8 w-full">{children}</div> : null}
      <div className="mt-8 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {suggestions.map((suggestion) => {
          const Icon = ICONS[suggestion.icon ?? "idea"];
          return (
            <button
              key={suggestion.id}
              type="button"
              onClick={() => onSuggestion?.(suggestion)}
              className="flex items-start gap-2.5 rounded-xl border border-ax-border bg-ax-bg p-3 text-start transition-colors hover:bg-ax-surface-hover"
            >
              <Icon className="mt-0.5 size-4 shrink-0 text-ax-muted" />
              <span className="min-w-0">
                <span className="block text-ax-base font-medium">{suggestion.label}</span>
                <span className="block truncate text-[11px] text-ax-muted">
                  {suggestion.prompt}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
