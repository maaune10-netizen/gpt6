"use client";

import * as React from "react";
import { Check, ChevronDown, Sparkles } from "lucide-react";
import type { ModelDefinition } from "@ai-experience/core";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@ai-experience/primitives/menu";
import { cn } from "@ai-experience/primitives/utils";
import { useEngineState, useExperience, useRegistryItems } from "../hooks";

export interface ModelSelectorProps {
  modelId?: string;
  onModelChange?: (modelId: string) => void;
  reasoningLevel?: string;
  onReasoningLevelChange?: (level: string) => void;
  disabled?: boolean;
  className?: string;
}

export function ModelSelector({
  modelId,
  onModelChange,
  reasoningLevel,
  onReasoningLevelChange,
  disabled,
  className,
}: ModelSelectorProps) {
  const experience = useExperience();
  const models = useRegistryItems(experience.models);
  const fallback = useEngineState(experience.settings).defaultModelId;
  const current =
    models.find((model) => model.id === modelId) ??
    models.find((model) => model.id === fallback) ??
    models[0];

  const select = (model: ModelDefinition) => {
    onModelChange?.(model.id);
  };

  if (models.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-2 py-1 text-ax-lg font-semibold text-ax-fg hover:bg-ax-surface-hover disabled:opacity-50",
            className,
          )}
          aria-label={`Model: ${current?.name ?? "Default"}`}
        >
          {current?.name ?? "Model"}
          {current?.badge ? (
            <span className="rounded-full bg-ax-surface-active px-1.5 py-0.5 text-[10px] font-medium">
              {current.badge}
            </span>
          ) : null}
          <ChevronDown className="size-4 text-ax-muted" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[320px]">
        <DropdownMenuLabel>Models</DropdownMenuLabel>
        {models.map((model) => (
          <div key={model.id}>
            <DropdownMenuItem
              disabled={model.disabled}
              icon={<Sparkles />}
              onSelect={() => select(model)}
            >
              <span className="flex w-full items-start gap-2">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="font-medium">{model.name}</span>
                    {model.badge ? (
                      <span className="rounded-full bg-ax-surface-active px-1.5 text-[10px]">
                        {model.badge}
                      </span>
                    ) : null}
                  </span>
                  {model.description ? (
                    <span className="mt-0.5 block text-[11px] leading-4 text-ax-muted">
                      {model.description}
                    </span>
                  ) : null}
                </span>
                {model.id === current?.id ? <Check className="mt-1 size-4 text-ax-accent" /> : null}
              </span>
            </DropdownMenuItem>
            {model.id === current?.id && model.reasoningLevels?.length ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="ms-6 text-ax-sm">
                  Reasoning: {reasoningLevel ?? model.defaultReasoningLevel ?? "default"}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {model.reasoningLevels.map((level) => (
                    <DropdownMenuItem
                      key={level.id}
                      onSelect={() => onReasoningLevelChange?.(level.id)}
                      icon={
                        level.id === (reasoningLevel ?? model.defaultReasoningLevel) ? (
                          <Check />
                        ) : undefined
                      }
                    >
                      <span>
                        <span className="block">{level.name}</span>
                        {level.description ? (
                          <span className="block text-[11px] text-ax-muted">
                            {level.description}
                          </span>
                        ) : null}
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : null}
          </div>
        ))}
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-[11px] text-ax-muted">
          Models come from the <code>models</code> prop or the provider&apos;s registry.
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
