"use client";

import * as React from "react";
import { ToastProvider } from "@ai-experience/primitives/toast";
import { TooltipProvider } from "@ai-experience/primitives/overlays";
import type {
  AppDefinition,
  ModelDefinition,
  ToolDefinition,
  UserSettings,
} from "@ai-experience/core";
import type { ExperienceProviders } from "@ai-experience/core";
import { ExperienceProvider, type ExperienceFeatures, type ThemeInput } from "./provider";
import { AppShell } from "./shell/app-shell";

export interface AIExperienceProps {
  providers: ExperienceProviders;
  models?: ModelDefinition[];
  tools?: ToolDefinition[];
  apps?: AppDefinition[];
  settings?: Partial<UserSettings>;
  systemPrompt?: string;
  theme?: ThemeInput;
  features?: ExperienceFeatures;
  direction?: "ltr" | "rtl";
  onNavigate?: (path: string) => void;
  className?: string;
}

/**
 * Complete AI experience: shell, sidebar, chat, composer, rich content,
 * projects, apps, images, voice, search and settings.
 *
 *   <AIExperience providers={{ llm }} theme="system" />
 */
export function AIExperience({
  providers,
  models,
  tools,
  apps,
  settings,
  systemPrompt,
  theme,
  features,
  direction,
  onNavigate,
  className,
}: AIExperienceProps) {
  const config = React.useMemo(
    () => ({ providers, models, tools, apps, settings, systemPrompt }),
    [providers, models, tools, apps, settings, systemPrompt],
  );

  return (
    <ToastProvider>
      <TooltipProvider delayDuration={220} skipDelayDuration={80}>
        <ExperienceProvider
          config={config}
          theme={theme}
          features={features}
          direction={direction}
          onNavigate={onNavigate}
        >
          <AppShell className={className} />
        </ExperienceProvider>
      </TooltipProvider>
    </ToastProvider>
  );
}
