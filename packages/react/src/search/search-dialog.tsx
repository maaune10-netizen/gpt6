"use client";

import * as React from "react";
import {
  Archive,
  Clock,
  CornerDownLeft,
  FolderClosed,
  Images,
  LayoutGrid,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from "lucide-react";
import type { Project, SearchHit } from "@ai-experience/core";
import { Badge } from "@ai-experience/primitives/display";
import { Dialog, DialogContent, DialogTitle } from "@ai-experience/primitives/dialog";
import { IconButton } from "@ai-experience/primitives/button";
import { cn } from "@ai-experience/primitives/utils";
import { useEngineState, useExperience } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";

export interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const experience = useExperience();
  const projects = useEngineState(experience.projects);
  const { navigate, features, theme, setTheme } = useExperienceUi();
  const [query, setQuery] = React.useState("");
  const [hits, setHits] = React.useState<SearchHit[]>([]);
  const [active, setActive] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const commands = React.useMemo(() => {
    const entries = [
      {
        id: "new-chat",
        label: "New chat",
        keywords: "new chat start",
        icon: Plus,
        run: () => {
          experience.chat.selectConversation(null);
          experience.chat.setDraft("new", "");
          navigate(routes.chat());
        },
      },
      {
        id: "temporary-chat",
        label: "Temporary chat",
        keywords: "temporary ephemeral private",
        icon: Clock,
        run: () => {
          const conversation = experience.chat.createConversation({ temporary: true });
          navigate(routes.chat(conversation.id));
        },
      },
      ...(features.images
        ? [
            {
              id: "images",
              label: "Open Images",
              keywords: "images generate",
              icon: Images,
              run: () => navigate(routes.images()),
            },
          ]
        : []),
      ...(features.apps
        ? [
            {
              id: "apps",
              label: "Open Apps",
              keywords: "apps integrations",
              icon: LayoutGrid,
              run: () => navigate(routes.apps()),
            },
          ]
        : []),
      ...(features.projects
        ? [
            {
              id: "projects",
              label: "Open Projects",
              keywords: "projects folders",
              icon: FolderClosed,
              run: () => navigate(routes.projects()),
            },
          ]
        : []),
      ...(features.settings
        ? [
            {
              id: "settings",
              label: "Open Settings",
              keywords: "settings preferences",
              icon: Settings,
              run: () => navigate(routes.settings()),
            },
            {
              id: "archived",
              label: "Open Archived chats",
              keywords: "archive archived",
              icon: Archive,
              run: () => navigate(routes.archived()),
            },
          ]
        : []),
      {
        id: "theme",
        label: theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        keywords: "theme dark light appearance",
        icon: theme === "dark" ? Sun : Moon,
        run: () => setTheme(theme === "dark" ? "light" : "dark"),
      },
    ];
    return entries;
  }, [experience, features, navigate, setTheme, theme]);

  const visibleCommands = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.keywords}`.toLowerCase().includes(needle),
    );
  }, [commands, query]);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      setHits([]);
      setActive(0);
    } else {
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    if (!query.trim()) {
      setHits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await experience.search.search({ text: query, limit: 20 });
        setHits(results);
        setActive(0);
      } finally {
        setLoading(false);
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [query, open, experience]);

  const projectMatches = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return projects.order
      .map((id) => projects.projects[id])
      .filter((project): project is Project => Boolean(project) && !project?.archived)
      .filter((project) =>
        `${project.name} ${project.description ?? ""}`.toLowerCase().includes(needle),
      )
      .slice(0, 5);
  }, [projects, query]);

  const entries: (
    | { kind: "command"; command: (typeof commands)[number] }
    | { kind: "hit"; hit: SearchHit }
    | { kind: "project"; project: Project }
  )[] = [
    ...visibleCommands.map((command) => ({ kind: "command" as const, command })),
    ...projectMatches.map((project) => ({ kind: "project" as const, project })),
    ...hits.map((hit) => ({ kind: "hit" as const, hit })),
  ];

  React.useEffect(() => setActive(0), [query]);
  React.useEffect(() => {
    setActive((index) => Math.min(index, Math.max(0, entries.length - 1)));
  }, [visibleCommands.length, hits.length, entries.length]);

  const runEntry = (entry: (typeof entries)[number]) => {
    if (entry.kind === "command") entry.command.run();
    else if (entry.kind === "project") navigate(routes.project(entry.project.id));
    else openHit(entry.hit);
    onOpenChange(false);
  };

  const openHit = (hit: SearchHit) => {
    experience.chat.selectConversation(hit.conversationId);
    navigate(routes.chat(hit.conversationId));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" className="top-[20%] translate-y-0 p-0" showClose={false}>
        <DialogTitle className="sr-only">Search chats</DialogTitle>
        <div className="flex items-center gap-2 border-b border-ax-border px-3">
          <Search className="size-4 text-ax-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((index) => Math.min(index + 1, Math.max(0, entries.length - 1)));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((index) => Math.max(0, index - 1));
              } else if (event.key === "Enter" && entries[active]) {
                event.preventDefault();
                runEntry(entries[active]!);
              }
            }}
            placeholder="Search chats or run a command"
            aria-label="Search chats and commands"
            className="h-12 min-w-0 flex-1 bg-transparent text-ax-lg placeholder:text-ax-muted focus:outline-none"
          />
          {query ? (
            <IconButton label="Clear search" size="sm" onClick={() => setQuery("")}>
              <X className="size-3.5" />
            </IconButton>
          ) : (
            <kbd className="rounded border border-ax-border px-1.5 py-0.5 font-mono text-[11px] text-ax-subtle">
              Esc
            </kbd>
          )}
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-2">
          {entries.length === 0 ? (
            <div className="px-2 py-6 text-center text-ax-sm text-ax-muted">
              {loading
                ? "Searching…"
                : query
                  ? `No results for “${query}”`
                  : "No commands available."}
            </div>
          ) : (
            <>
              {visibleCommands.length ? (
                <p className="px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wide text-ax-subtle">
                  Commands
                </p>
              ) : null}
              <ul role="listbox" aria-label="Commands and search results">
                {entries.map((entry, index) => {
                  if (entry.kind === "command") {
                    const Icon = entry.command.icon;
                    return (
                      <li key={`command-${entry.command.id}`}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={index === active}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => runEntry(entry)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-start text-ax-base",
                            index === active && "bg-ax-surface-hover",
                          )}
                        >
                          <Icon className="size-4 shrink-0 text-ax-muted" />
                          <span className="min-w-0 flex-1 truncate">{entry.command.label}</span>
                          {index === active ? (
                            <CornerDownLeft className="size-3.5 text-ax-subtle" />
                          ) : null}
                        </button>
                      </li>
                    );
                  }
                  if (entry.kind === "project") {
                    return (
                      <li key={`project-${entry.project.id}`}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={index === active}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => runEntry(entry)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-start",
                            index === active && "bg-ax-surface-hover",
                          )}
                        >
                          <FolderClosed className="size-4 shrink-0 text-ax-muted" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-ax-base font-medium">
                              {entry.project.name}
                            </span>
                            {entry.project.description ? (
                              <span className="block truncate text-[12px] text-ax-muted">
                                {entry.project.description}
                              </span>
                            ) : null}
                          </span>
                          <Badge variant="outline">project</Badge>
                          {index === active ? (
                            <CornerDownLeft className="size-3.5 text-ax-subtle" />
                          ) : null}
                        </button>
                      </li>
                    );
                  }
                  const hit = entry.hit;
                  return (
                    <li key={`hit-${hit.conversationId}`}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={index === active}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => runEntry(entry)}
                        className={cn(
                          "flex w-full items-start gap-2 rounded-lg px-2 py-2 text-start",
                          index === active && "bg-ax-surface-hover",
                        )}
                      >
                        <MessageSquare className="mt-0.5 size-4 shrink-0 text-ax-muted" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-ax-base font-medium">{hit.title}</span>
                            {hit.projectId ? <Badge variant="outline">project</Badge> : null}
                          </span>
                          {hit.snippet ? (
                            <span className="mt-0.5 line-clamp-2 block text-[12px] text-ax-muted">
                              {hit.snippet}
                            </span>
                          ) : null}
                        </span>
                        {index === active ? (
                          <CornerDownLeft className="mt-1 size-3.5 text-ax-subtle" />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
