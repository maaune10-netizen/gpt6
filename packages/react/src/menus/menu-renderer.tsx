"use client";

import * as React from "react";
import {
  Archive,
  Clock,
  ArchiveRestore,
  ArrowUpRight,
  Bot,
  Check,
  Copy,
  Download,
  Flag,
  FolderInput,
  FolderMinus,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Link2,
  LogOut,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  RefreshCw,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Telescope,
  Volume2,
  PencilRuler,
  Settings,
  Plus,
  Search,
  PanelLeft,
} from "lucide-react";
import type { MenuItem } from "@ai-experience/core";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@ai-experience/primitives/menu";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  archive: Archive,
  "archive-restore": ArchiveRestore,
  "arrow-up-right": ArrowUpRight,
  bot: Bot,
  clock: Clock,
  check: Check,
  copy: Copy,
  download: Download,
  flag: Flag,
  "folder-input": FolderInput,
  "folder-minus": FolderMinus,
  globe: Globe,
  "graduation-cap": GraduationCap,
  image: ImageIcon,
  link: Link2,
  logout: LogOut,
  "more-horizontal": MoreHorizontal,
  pencil: Pencil,
  "pencil-ruler": PencilRuler,
  pin: Pin,
  "pin-off": PinOff,
  plus: Plus,
  refresh: RefreshCw,
  search: Search,
  settings: Settings,
  share: Share2,
  telescope: Telescope,
  "thumbs-down": ThumbsDown,
  "thumbs-up": ThumbsUp,
  trash: Trash2,
  volume: Volume2,
  "panel-left": PanelLeft,
};

export function MenuIcon({ name, className }: { name?: string; className?: string }) {
  if (!name) return null;
  const Icon = ICONS[name];
  return Icon ? <Icon className={className} /> : null;
}

export interface MenuRendererProps {
  items: MenuItem[];
  children: React.ReactNode;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  contentClassName?: string;
}

/** Renders a three-dot menu from engine-provided menu items. */
export function MenuRenderer({
  items,
  children,
  align = "start",
  side,
  open,
  onOpenChange,
  contentClassName,
}: MenuRendererProps) {
  if (items.length === 0) return <>{children}</>;
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        side={side}
        className={contentClassName}
        onClick={(event) => event.stopPropagation()}
      >
        {items.map((item) => {
          const separator = item.separatorBefore ? (
            <DropdownMenuSeparator key={`sep-${item.id}`} />
          ) : null;
          if (item.submenu?.length) {
            return (
              <React.Fragment key={item.id}>
                {separator}
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger disabled={item.disabled}>
                    <MenuIcon name={item.icon} />
                    {item.label}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>{renderSubmenu(item.submenu)}</DropdownMenuSubContent>
                </DropdownMenuSub>
              </React.Fragment>
            );
          }
          return (
            <React.Fragment key={item.id}>
              {separator}
              <DropdownMenuItem
                disabled={item.disabled}
                destructive={item.variant === "danger"}
                icon={<MenuIcon name={item.icon} />}
                onSelect={() => {
                  void item.onSelect?.();
                }}
              >
                {item.label}
                {item.shortcut ? (
                  <span className="ml-auto pl-4 text-[11px] text-ax-subtle">{item.shortcut}</span>
                ) : null}
              </DropdownMenuItem>
            </React.Fragment>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function renderSubmenu(items: MenuItem[]): React.ReactNode {
  return items.map((item) => (
    <React.Fragment key={item.id}>
      {item.separatorBefore ? <DropdownMenuSeparator /> : null}
      <DropdownMenuItem
        disabled={item.disabled}
        destructive={item.variant === "danger"}
        icon={<MenuIcon name={item.icon} />}
        onSelect={() => {
          void item.onSelect?.();
        }}
      >
        {item.label}
      </DropdownMenuItem>
    </React.Fragment>
  ));
}

/** Right-click surface that uses the exact same menu items. */
export function ContextMenuArea({
  items,
  children,
  className,
}: {
  items: MenuItem[];
  children: React.ReactNode;
  className?: string;
}) {
  if (items.length === 0) return <div className={className}>{children}</div>;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className={className}>{children}</div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        {items.map((item) => (
          <React.Fragment key={item.id}>
            {item.separatorBefore ? <ContextMenuSeparator /> : null}
            <ContextMenuItem
              disabled={item.disabled}
              destructive={item.variant === "danger"}
              icon={<MenuIcon name={item.icon} />}
              onSelect={() => {
                void item.onSelect?.();
              }}
            >
              {item.label}
            </ContextMenuItem>
          </React.Fragment>
        ))}
      </ContextMenuContent>
    </ContextMenu>
  );
}
