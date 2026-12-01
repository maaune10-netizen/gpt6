"use client";

import * as React from "react";
import {
  Check,
  Plus,
  Search,
  Image,
  Telescope,
  Bot,
  GraduationCap,
  PencilRuler,
  Paperclip,
  Boxes,
  Blocks,
} from "lucide-react";
import type { AppDefinition, ToolDefinition } from "@ai-experience/core";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ai-experience/primitives/menu";
import { IconButton } from "@ai-experience/primitives/button";
import { SimpleTooltip } from "@ai-experience/primitives/overlays";
import { cn } from "@ai-experience/primitives/utils";

const TOOL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  web: Search,
  image: Image,
  research: Telescope,
  agent: Bot,
  study: GraduationCap,
  document: PencilRuler,
  custom: Paperclip,
};

export interface PlusMenuProps {
  tools: ToolDefinition[];
  selectedToolIds: string[];
  onToggleTool: (toolId: string, enabled: boolean) => void;
  onPickFiles: () => void;
  /** Connected applications the composer may invoke. Never pass disconnected apps. */
  apps?: AppDefinition[];
  selectedAppIds?: string[];
  onToggleApp?: (appId: string, enabled: boolean) => void;
  disabled?: boolean;
}

/** Composer "+" menu. Driven entirely by the tool registry. */
export function PlusMenu({
  tools,
  selectedToolIds,
  onToggleTool,
  onPickFiles,
  apps = [],
  selectedAppIds = [],
  onToggleApp,
  disabled,
}: PlusMenuProps) {
  const pickerTools = tools.filter((tool) => tool.picker);
  const groups = React.useMemo(() => {
    const map = new Map<string, ToolDefinition[]>();
    for (const tool of pickerTools) {
      const key = tool.category ?? "custom";
      map.set(key, [...(map.get(key) ?? []), tool]);
    }
    return [...map.entries()];
  }, [pickerTools]);

  return (
    <DropdownMenu>
      <SimpleTooltip label="Add files and tools">
        <DropdownMenuTrigger asChild>
          <IconButton
            label="Add files and tools"
            size="sm"
            disabled={disabled}
            className="rounded-full border border-ax-border bg-ax-bg text-ax-fg hover:bg-ax-surface-hover"
          >
            <Plus className="size-4" />
          </IconButton>
        </DropdownMenuTrigger>
      </SimpleTooltip>
      <DropdownMenuContent align="start" side="top" className="w-[260px]">
        <DropdownMenuItem icon={<Paperclip />} onSelect={onPickFiles}>
          Add photos &amp; files
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {groups.length === 0 ? (
          <p className="px-2 py-1.5 text-ax-sm text-ax-muted">No tools registered.</p>
        ) : null}
        {apps.length > 0 && onToggleApp ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="flex items-center gap-1.5">
              <Boxes className="size-3.5" /> Apps
            </DropdownMenuLabel>
            {apps.map((app) => {
              const selected = selectedAppIds.includes(app.id);
              return (
                <DropdownMenuItem
                  key={app.id}
                  icon={<Blocks />}
                  onSelect={() => onToggleApp(app.id, !selected)}
                >
                  <span className="flex w-full items-center gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{app.name}</span>
                      <span className="block truncate text-[11px] text-ax-muted">
                        {app.description}
                      </span>
                    </span>
                    {selected ? <Check className="size-4 text-ax-accent" /> : null}
                  </span>
                </DropdownMenuItem>
              );
            })}
          </>
        ) : null}
        {groups.map(([category, items], index) => (
          <React.Fragment key={category}>
            {index > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel className="capitalize">{category}</DropdownMenuLabel>
            {items.map((tool) => {
              const Icon = TOOL_ICONS[category] ?? Paperclip;
              const selected = selectedToolIds.includes(tool.id);
              const available = Boolean(tool.execute);
              return (
                <DropdownMenuItem
                  key={tool.id}
                  icon={<Icon />}
                  onSelect={() => onToggleTool(tool.id, !selected)}
                  className={cn(!available && "opacity-60")}
                >
                  <span className="flex w-full items-center gap-2">
                    <span className="flex-1">
                      <span className="block">{tool.name}</span>
                      {!available ? (
                        <span className="block text-[11px] text-ax-muted">
                          Requires host integration
                        </span>
                      ) : null}
                    </span>
                    {selected ? <Check className="size-4 text-ax-accent" /> : null}
                  </span>
                </DropdownMenuItem>
              );
            })}
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
