"use client";

import * as React from "react";
import {
  Archive,
  Images,
  LayoutGrid,
  PencilLine,
  Plus,
  Search,
  SquarePen,
  FolderPlus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@ai-experience/primitives/utils";
import { useExperienceUi, type ExperienceFeatures } from "../provider";
import { routes } from "../routes";
import { useEngineState, useExperience } from "../hooks";

export function NewChatButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2 text-ax-base font-medium hover:bg-ax-surface-hover"
    >
      <span className="flex size-6 items-center justify-center rounded-full bg-ax-accent text-ax-accent-fg">
        <SquarePen className="size-3.5" />
      </span>
      New chat
      <span className="ms-auto text-[11px] text-ax-subtle">⌘⇧O</span>
    </button>
  );
}

interface NavEntry {
  id: string;
  label: string;
  icon: LucideIcon;
  path: string;
  feature?: keyof ExperienceFeatures;
}

export function SidebarNav({
  onNavigate,
  onOpenSearch,
  onNewProject,
}: {
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
  onNewProject: () => void;
}) {
  const { features, path } = useExperienceUi();
  const experience = useExperience();
  const settings = useEngineState(experience.settings);

  const entries: NavEntry[] = [
    { id: "images", label: "Images", icon: Images, path: routes.images(), feature: "images" },
    { id: "apps", label: "Apps", icon: LayoutGrid, path: routes.apps(), feature: "apps" },
    {
      id: "projects",
      label: "Projects",
      icon: PencilLine,
      path: routes.projects(),
      feature: "projects",
    },
    ...(settings.archivedChatsEnabled
      ? [
          {
            id: "archived",
            label: "Archived",
            icon: Archive,
            path: routes.archived(),
            feature: "settings" as const,
          },
        ]
      : []),
  ];

  return (
    <nav className="px-2 py-1" aria-label="Primary">
      <button
        type="button"
        onClick={onOpenSearch}
        className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-ax-base hover:bg-ax-surface-hover"
      >
        <Search className="size-4 text-ax-muted" />
        Search chats
        <span className="ms-auto text-[11px] text-ax-subtle">⌘K</span>
      </button>
      {entries
        .filter((entry) => !entry.feature || features[entry.feature])
        .map((entry) => {
          const Icon = entry.icon;
          const active = path === entry.path;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => onNavigate(entry.path)}
              className={cn(
                "flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-ax-base hover:bg-ax-surface-hover",
                active && "bg-ax-surface-active",
              )}
            >
              <Icon className="size-4 text-ax-muted" />
              {entry.label}
            </button>
          );
        })}
      {features.projects ? (
        <button
          type="button"
          onClick={onNewProject}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-ax-base text-ax-muted hover:bg-ax-surface-hover hover:text-ax-fg"
        >
          <FolderPlus className="size-4" />
          New project
          <Plus className="ms-auto size-3.5" />
        </button>
      ) : null}
    </nav>
  );
}
