"use client";

import * as React from "react";
import { Brain } from "lucide-react";
import { Button } from "@ai-experience/primitives/button";
import { useExperience, useRegistryItems } from "../hooks";
import { MenuRenderer } from "../menus/menu-renderer";

export interface ReasoningSelectorProps {
  modelId?: string;
  value?: string;
  onChange: (level: string) => void;
  disabled?: boolean;
  className?: string;
}

/** Compact reasoning-level control for the composer. Hidden when the model has no levels. */
export function ReasoningSelector({
  modelId,
  value,
  onChange,
  disabled,
  className,
}: ReasoningSelectorProps) {
  const experience = useExperience();
  const models = useRegistryItems(experience.models);
  const current = models.find((model) => model.id === modelId) ?? models[0];
  const levels = current?.reasoningLevels ?? [];
  if (!levels.length) return null;
  const selected = value ?? current?.defaultReasoningLevel ?? levels[0]!.id;
  const level = levels.find((candidate) => candidate.id === selected) ?? levels[0]!;

  return (
    <MenuRenderer
      align="start"
      side="top"
      items={levels.map((candidate) => ({
        id: candidate.id,
        label: candidate.description
          ? `${candidate.name} — ${candidate.description}`
          : candidate.name,
        icon: candidate.id === level.id ? "check" : undefined,
        onSelect: () => onChange(candidate.id),
      }))}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled}
        aria-label={`Reasoning: ${level.name}`}
        className={className}
      >
        <Brain className="size-3.5" />
        {level.name}
      </Button>
    </MenuRenderer>
  );
}
