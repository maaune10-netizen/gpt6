"use client";

import * as React from "react";
import { useExperience, useEngineState, ExperienceContext } from "./hooks";
import { createExperience } from "@ai-experience/core/experience";
import type { Experience, ExperienceConfig, UserSettings } from "@ai-experience/core";

export interface ThemeOverrides {
  colors?: Record<string, string>;
  radius?: string;
  fontFamily?: string;
}

export type ThemeInput =
  | "light"
  | "dark"
  | "system"
  | {
      mode?: "light" | "dark" | "system";
      colors?: Record<string, string>;
      radius?: string;
      fontFamily?: string;
    };

export interface ExperienceFeatures {
  sidebar?: boolean;
  search?: boolean;
  projects?: boolean;
  images?: boolean;
  apps?: boolean;
  voice?: boolean;
  attachments?: boolean;
  modelSelector?: boolean;
  settings?: boolean;
}

export const ALL_FEATURES: Required<ExperienceFeatures> = {
  sidebar: true,
  search: true,
  projects: true,
  images: true,
  apps: true,
  voice: true,
  attachments: true,
  modelSelector: true,
  settings: true,
};

export interface ExperienceProviderProps {
  experience?: Experience;
  config?: ExperienceConfig;
  theme?: ThemeInput;
  features?: ExperienceFeatures;
  direction?: "ltr" | "rtl";
  children: React.ReactNode;
  onNavigate?: (path: string) => void;
}

interface ExperienceUiContextValue {
  features: Required<ExperienceFeatures>;
  direction: "ltr" | "rtl";
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark" | "system") => void;
  navigate: (path: string) => void;
  path: string;
  setPathFromHistory: (path: string) => void;
  onNavigate?: (path: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const ExperienceUiContext = React.createContext<ExperienceUiContextValue | null>(null);

export function useExperienceUi(): ExperienceUiContextValue {
  const value = React.useContext(ExperienceUiContext);
  if (!value) throw new Error("useExperienceUi must be used inside <ExperienceProvider>");
  return value;
}

function resolveSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ExperienceProvider({
  experience: provided,
  config,
  theme = "system",
  features,
  direction,
  children,
  onNavigate,
}: ExperienceProviderProps) {
  const [fallback] = React.useState(() => (config ? createExperienceFromConfig(config) : null));
  const experience = provided ?? fallback;

  if (!experience) {
    throw new Error(
      "ExperienceProvider requires either an `experience` instance or a `config` prop",
    );
  }

  const settings = useEngineState(experience.settings);
  const [systemTheme, setSystemTheme] = React.useState<"light" | "dark">("light");
  // Start at "/" so server and client markup match; sync the real URL after
  // hydration to avoid a route-level hydration mismatch on deep links.
  const [path, setPath] = React.useState<string>("/");
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  const themeMode: "light" | "dark" | "system" =
    typeof theme === "string"
      ? theme === "system"
        ? settings.theme
        : theme
      : theme.mode === "system"
        ? settings.theme
        : (theme.mode ?? settings.theme);
  const overrides: ThemeOverrides = typeof theme === "string" ? {} : theme;

  React.useEffect(() => {
    setSystemTheme(resolveSystemTheme());
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => setSystemTheme(resolveSystemTheme());
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  React.useEffect(() => {
    void experience.hydrate();
  }, [experience]);

  const resolvedTheme = themeMode === "system" ? systemTheme : themeMode;

  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.classList.toggle("light", resolvedTheme === "light");
    root.style.colorScheme = resolvedTheme;
    const entries = Object.entries(overrides.colors ?? {});
    for (const [key, value] of entries) {
      root.style.setProperty(key.startsWith("--") ? key : `--ax-${key}`, value);
    }
    if (overrides.fontFamily) root.style.setProperty("--ax-font-sans", overrides.fontFamily);
    if (overrides.radius) root.style.setProperty("--ax-radius-md", overrides.radius);
    return () => {
      for (const [key] of entries)
        root.style.removeProperty(key.startsWith("--") ? key : `--ax-${key}`);
    };
  }, [resolvedTheme, overrides.colors, overrides.fontFamily, overrides.radius]);

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.history) return;
    if (window.location.pathname !== "/") setPath(window.location.pathname);
    const onPopState = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = React.useCallback(
    (next: string) => {
      setPath(next);
      onNavigate?.(next);
      if (typeof window !== "undefined" && window.location.pathname !== next) {
        window.history.pushState({}, "", next);
      }
    },
    [onNavigate],
  );

  const setTheme = React.useCallback(
    (next: "light" | "dark" | "system") => {
      experience.settings.update({ theme: next });
    },
    [experience],
  );

  const value = React.useMemo<ExperienceUiContextValue>(
    () => ({
      features: { ...ALL_FEATURES, ...features },
      direction:
        direction ?? (settings.direction === "rtl" || settings.language === "ar" ? "rtl" : "ltr"),
      theme: resolvedTheme,
      setTheme,
      navigate,
      path,
      setPathFromHistory: setPath,
      onNavigate,
      sidebarOpen,
      setSidebarOpen,
    }),
    [
      features,
      direction,
      settings.direction,
      settings.language,
      resolvedTheme,
      setTheme,
      navigate,
      path,
      onNavigate,
      sidebarOpen,
    ],
  );

  return (
    <ExperienceContext.Provider value={experience}>
      <ExperienceUiContext.Provider value={value}>
        <div
          dir={value.direction}
          data-theme={resolvedTheme}
          className={[
            "ax-root h-full w-full bg-ax-bg font-sans text-ax-fg antialiased",
            settings.accessibility.reduceMotion ? "ax-reduce-motion" : "",
            settings.accessibility.highContrast ? "ax-contrast" : "",
            `ax-text-${settings.accessibility.fontSize}`,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {children}
        </div>
      </ExperienceUiContext.Provider>
    </ExperienceContext.Provider>
  );
}

function createExperienceFromConfig(config: ExperienceConfig): Experience {
  return createExperience(config);
}

export function useCurrentTheme(): "light" | "dark" {
  return useExperienceUi().theme;
}

export function useChatSettings(): UserSettings {
  return useEngineState(useExperience().settings);
}
