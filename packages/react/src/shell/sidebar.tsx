"use client";

import * as React from "react";
import {
  Settings,
  PanelLeftClose,
  PanelLeft,
  LogOut,
  Moon,
  Sun,
  UserRound,
  CircleHelp,
  Compass,
  MoreHorizontal,
  ArrowUpDown,
} from "lucide-react";
import type { Conversation, Project } from "@ai-experience/core";
import { Avatar, AvatarFallback, AvatarImage, Badge } from "@ai-experience/primitives/display";
import { IconButton } from "@ai-experience/primitives/button";
import { ConfirmDialog } from "@ai-experience/primitives/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ai-experience/primitives/menu";
import { Input } from "@ai-experience/primitives/input";
import { ScrollArea, SimpleTooltip } from "@ai-experience/primitives/overlays";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";
import { useEngineState, useExperience } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";
import { MenuRenderer } from "../menus/menu-renderer";
import { conversationMenuItems, projectMenuItems } from "../menus/definitions";
import { NewProjectDialog } from "../projects/new-project-dialog";
import { OnboardingTour } from "../onboarding/onboarding-tour";
import { NewChatButton, SidebarNav } from "./sidebar-nav";

export interface ChatSidebarProps {
  className?: string;
  onNavigate?: () => void;
  /** Renders even when the persisted sidebar state is closed (mobile sheet). */
  forceVisible?: boolean;
}

type ConversationGroup = { label: string; items: Conversation[] };

function groupConversations(conversations: Conversation[], now = new Date()): ConversationGroup[] {
  const pinned = conversations.filter((conversation) => conversation.pinned);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const buckets: Record<string, Conversation[]> = {
    Today: [],
    Yesterday: [],
    "Previous 7 days": [],
    "Previous 30 days": [],
    Older: [],
  };

  for (const conversation of conversations) {
    if (conversation.pinned) continue;
    const time = new Date(conversation.updatedAt).getTime();
    const days = Math.floor((startOfToday - time) / 86_400_000);
    if (days <= 0) buckets.Today!.push(conversation);
    else if (days === 1) buckets.Yesterday!.push(conversation);
    else if (days < 7) buckets["Previous 7 days"]!.push(conversation);
    else if (days < 30) buckets["Previous 30 days"]!.push(conversation);
    else buckets.Older!.push(conversation);
  }

  const groups: ConversationGroup[] = [];
  if (pinned.length) groups.push({ label: "Pinned", items: pinned });
  for (const [label, items] of Object.entries(buckets)) {
    if (items.length) groups.push({ label, items });
  }
  return groups;
}

export function ChatSidebar({ className, onNavigate, forceVisible }: ChatSidebarProps) {
  const experience = useExperience();
  const { navigate, path, sidebarOpen, setSidebarOpen, features, setTheme, theme } =
    useExperienceUi();
  const chat = useEngineState(experience.chat);
  const projects = useEngineState(experience.projects);
  const profile = useEngineState(experience);
  const settings = useEngineState(experience.settings);
  const { toast } = useToast();

  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameValue, setRenameValue] = React.useState("");
  const [deleting, setDeleting] = React.useState<Conversation | Project | null>(null);
  const [newProjectOpen, setNewProjectOpen] = React.useState(false);
  const [projectsOpen, setProjectsOpen] = React.useState(true);
  const [tourOpen, setTourOpen] = React.useState(false);

  const projectList = projects.order
    .map((id) => projects.projects[id])
    .filter((project): project is Project => Boolean(project) && !project?.archived);

  const sortMode = settings.conversationSort ?? "recent";
  const baseList = chat.order
    .map((id) => chat.conversations[id])
    .filter(
      (conversation): conversation is Conversation =>
        Boolean(conversation) && !conversation?.archived,
    );
  const sorted = React.useMemo(() => {
    if (sortMode === "oldest") {
      return [...baseList].sort(
        (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
      );
    }
    if (sortMode === "title") {
      return [...baseList].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...baseList].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [baseList, sortMode]);
  const groups = React.useMemo(
    () =>
      sortMode === "recent"
        ? groupConversations(sorted)
        : [{ label: sortMode === "title" ? "A–Z" : "Oldest first", items: sorted }],
    [sorted, sortMode],
  );

  const closeIfMobile = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) setSidebarOpen(false);
    onNavigate?.();
  };

  const startRename = (conversation: Conversation) => {
    setRenamingId(conversation.id);
    setRenameValue(conversation.title);
  };

  const commitRename = () => {
    if (!renamingId) return;
    experience.chat.renameConversation(renamingId, renameValue);
    setRenamingId(null);
  };

  const shareConversation = async (conversation: Conversation) => {
    try {
      const url = await experience.shareConversation(conversation.id);
      if (!url) {
        toast({
          title: "Sharing is not configured",
          description: "Provide a ShareProvider to enable public links.",
          variant: "error",
        });
        return;
      }
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      toast({ title: "Share link copied", description: url, variant: "success" });
    } catch (error) {
      toast({
        title: "Could not share",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "error",
      });
    }
  };

  if (!sidebarOpen && !forceVisible) return null;

  return (
    <aside
      data-onboarding="sidebar"
      className={cn(
        "flex h-full w-[var(--ax-sidebar-width)] shrink-0 flex-col border-e border-ax-border bg-ax-surface",
        className,
      )}
      aria-label="Chat history and navigation"
    >
      <div className="flex items-center justify-between gap-1 px-2.5 pb-1 pt-2.5">
        <div className="flex items-center gap-2 px-1">
          <span className="flex size-6 items-center justify-center rounded-md bg-ax-accent text-[11px] font-bold text-ax-accent-fg">
            AI
          </span>
          <span className="text-ax-base font-semibold">Experience</span>
          <Badge variant="outline" className="ms-1">
            v0.1
          </Badge>
        </div>
        <SimpleTooltip label="Close sidebar">
          <IconButton
            label="Close sidebar"
            size="sm"
            onClick={() => setSidebarOpen(false)}
            className="text-ax-muted"
          >
            <PanelLeftClose />
          </IconButton>
        </SimpleTooltip>
      </div>

      <div className="flex items-center gap-1 px-2 pt-1">
        <div className="min-w-0 flex-1">
          <NewChatButton
            onClick={() => {
              experience.chat.selectConversation(null);
              experience.chat.setDraft("new", "");
              navigate(routes.chat());
              closeIfMobile();
            }}
          />
        </div>
        <MenuRenderer
          align="end"
          items={[
            {
              id: "new",
              label: "New chat",
              icon: "plus",
              onSelect: () => {
                experience.chat.selectConversation(null);
                navigate(routes.chat());
                closeIfMobile();
              },
            },
            {
              id: "temporary",
              label: "Temporary chat",
              icon: "clock",
              onSelect: () => {
                const conversation = experience.chat.createConversation({ temporary: true });
                navigate(routes.chat(conversation.id));
                closeIfMobile();
              },
            },
          ]}
        >
          <IconButton label="New chat options" size="sm" className="text-ax-muted">
            <MoreHorizontal />
          </IconButton>
        </MenuRenderer>
      </div>

      <SidebarNav
        onNavigate={(next) => {
          navigate(next);
          closeIfMobile();
        }}
        onOpenSearch={() => {
          const event = new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true });
          window.dispatchEvent(event);
        }}
        onNewProject={() => setNewProjectOpen(true)}
      />

      {features.projects && projectList.length > 0 ? (
        <section className="px-2 pb-1" aria-label="Projects">
          <button
            type="button"
            onClick={() => setProjectsOpen((open) => !open)}
            className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[11px] font-medium uppercase tracking-wide text-ax-muted hover:bg-ax-surface-hover"
            aria-expanded={projectsOpen}
          >
            Projects
            <span className="text-[10px]">{projectsOpen ? "−" : "+"}</span>
          </button>
          {projectsOpen ? (
            <ul className="space-y-0.5">
              {projectList.map((project) => {
                const active = path === routes.project(project.id);
                return (
                  <li key={project.id}>
                    <div
                      className={cn(
                        "group flex items-center gap-2 rounded-lg px-2 py-1.5 text-ax-base hover:bg-ax-surface-hover",
                        active && "bg-ax-surface-active",
                      )}
                    >
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-center gap-2 text-start"
                        onClick={() => {
                          navigate(routes.project(project.id));
                          closeIfMobile();
                        }}
                      >
                        <span
                          aria-hidden
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: project.color ?? "#8b5cf6" }}
                        />
                        <span className="truncate">{project.name}</span>
                      </button>
                      <MenuRenderer
                        align="end"
                        items={projectMenuItems(project, {
                          onOpen: () => navigate(routes.project(project.id)),
                          onRename: () => {},
                          onDelete: () => setDeleting(project),
                        })}
                      >
                        <IconButton
                          size="sm"
                          label={`More options for ${project.name}`}
                          className="opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
                        >
                          <span className="text-lg leading-none">⋯</span>
                        </IconButton>
                      </MenuRenderer>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      ) : null}

      <div className="mt-1 flex items-center justify-between px-3">
        <h2 className="text-[11px] font-medium uppercase tracking-wide text-ax-muted">Chats</h2>
        <div className="flex items-center gap-1">
          <span className="text-[11px] text-ax-subtle">{sorted.length}</span>
          <MenuRenderer
            align="end"
            items={[
              {
                id: "recent",
                label: "Newest first",
                checked: sortMode === "recent",
                onSelect: () => experience.settings.update({ conversationSort: "recent" }),
              },
              {
                id: "oldest",
                label: "Oldest first",
                checked: sortMode === "oldest",
                onSelect: () => experience.settings.update({ conversationSort: "oldest" }),
              },
              {
                id: "title",
                label: "Title A–Z",
                checked: sortMode === "title",
                onSelect: () => experience.settings.update({ conversationSort: "title" }),
              },
            ]}
          >
            <IconButton label="Sort chats" size="sm" className="text-ax-muted">
              <ArrowUpDown className="size-3.5" />
            </IconButton>
          </MenuRenderer>
        </div>
      </div>

      <ScrollArea className="ax-scrollbar mt-1 min-h-0 flex-1 px-2">
        {groups.length === 0 ? (
          <p className="px-2 py-6 text-ax-sm text-ax-muted">Your conversations will appear here.</p>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="mb-2">
              <h3 className="px-2 pb-1 pt-2 text-[11px] font-medium text-ax-subtle">
                {group.label}
              </h3>
              <ul className="space-y-0.5">
                {group.items.map((conversation) => {
                  const active =
                    chat.activeId === conversation.id || path === routes.chat(conversation.id);
                  return (
                    <li key={conversation.id} className="group/item relative">
                      {renamingId === conversation.id ? (
                        <form
                          className="px-1 py-0.5"
                          onSubmit={(event) => {
                            event.preventDefault();
                            commitRename();
                          }}
                        >
                          <Input
                            autoFocus
                            value={renameValue}
                            onChange={(event) => setRenameValue(event.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(event) => {
                              if (event.key === "Escape") setRenamingId(null);
                            }}
                            aria-label="Conversation title"
                            className="h-8 text-ax-sm"
                          />
                        </form>
                      ) : (
                        <div
                          className={cn(
                            "flex items-center rounded-lg hover:bg-ax-surface-hover",
                            active && "bg-ax-surface-active",
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              experience.chat.selectConversation(conversation.id);
                              navigate(routes.chat(conversation.id));
                              closeIfMobile();
                            }}
                            className="min-w-0 flex-1 truncate px-2 py-[7px] text-start text-ax-base"
                            title={conversation.title}
                          >
                            {conversation.title}
                          </button>
                          <MenuRenderer
                            align="end"
                            items={conversationMenuItems(conversation, {
                              onRename: () => startRename(conversation),
                              onShare: () => void shareConversation(conversation),
                              onPin: () =>
                                experience.chat.setPinned(conversation.id, !conversation.pinned),
                              onArchive: () => {
                                experience.chat.setArchived(
                                  conversation.id,
                                  !conversation.archived,
                                );
                                toast({
                                  title: conversation.archived
                                    ? "Chat unarchived"
                                    : "Chat archived",
                                });
                              },
                              onDelete: () => setDeleting(conversation),
                              onMoveToProject: (projectId) =>
                                experience.chat.moveToProject(
                                  conversation.id,
                                  projectId || undefined,
                                ),
                              projects: projectList,
                            })}
                          >
                            <button
                              type="button"
                              aria-label={`More options for ${conversation.title}`}
                              className="me-1 flex size-7 shrink-0 items-center justify-center rounded-md text-ax-muted opacity-0 transition-opacity hover:bg-ax-surface-active group-hover/item:opacity-100 data-[state=open]:opacity-100"
                            >
                              ⋯
                            </button>
                          </MenuRenderer>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </ScrollArea>

      <div className="border-t border-ax-border p-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-start hover:bg-ax-surface-hover"
            >
              <Avatar className="size-8">
                {profile.profile.avatarUrl ? (
                  <AvatarImage src={profile.profile.avatarUrl} alt="" />
                ) : null}
                <AvatarFallback>{profile.profile.name.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-ax-base font-medium">
                  {profile.profile.name}
                </span>
                <span className="block truncate text-[11px] capitalize text-ax-muted">
                  {profile.profile.plan} plan
                </span>
              </span>
              <Settings className="size-4 text-ax-muted" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            side="top"
            className="w-[--radix-dropdown-menu-trigger-width] min-w-[240px]"
          >
            <DropdownMenuLabel>{profile.profile.name}</DropdownMenuLabel>
            <DropdownMenuItem
              icon={<UserRound />}
              onSelect={() => navigate(routes.settings("account"))}
            >
              Account settings
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<Settings />}
              onSelect={() => navigate(routes.settings("general"))}
            >
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Theme</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={theme === "dark" ? "dark" : "light"}
              onValueChange={(value) => setTheme(value as "light" | "dark")}
            >
              <DropdownMenuRadioItem value="light">
                <Sun className="me-2 size-4" /> Light
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <Moon className="me-2 size-4" /> Dark
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem icon={<Compass />} onSelect={() => setTourOpen(true)}>
              Take a tour
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<CircleHelp />}
              onSelect={() => navigate(routes.settings("help"))}
            >
              Help & release notes
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<LogOut />}
              onSelect={() => {
                void experience.providers.auth?.signOut();
                toast({ title: "Signed out" });
              }}
            >
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <OnboardingTour
        open={tourOpen}
        onOpenChange={setTourOpen}
        steps={[
          {
            title: "Write your first message",
            description:
              "The composer accepts text, files, tools, apps, dictation and a reasoning level. Enter sends, Shift+Enter adds a line.",
            target: '[data-onboarding="composer"]',
          },
          {
            title: "Your workspace",
            description:
              "Chats, projects, images, apps and settings live in the sidebar. Pin or archive conversations from their menu.",
            target: '[data-onboarding="sidebar"]',
          },
          {
            title: "Find anything",
            description:
              "Press ⌘K or Ctrl+K to search chats and projects or run commands such as Temporary chat.",
          },
        ]}
      />

      <NewProjectDialog
        open={newProjectOpen}
        onOpenChange={setNewProjectOpen}
        onCreated={(project) => {
          navigate(routes.project(project.id));
          closeIfMobile();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting && "title" in deleting ? "Delete chat?" : "Delete project?"}
        description="This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleting) return;
          if ("messages" in deleting) experience.chat.removeConversation(deleting.id);
          else {
            experience.projects.remove(deleting.id);
            for (const conversation of sorted) {
              if (conversation.projectId === deleting.id) {
                experience.chat.moveToProject(conversation.id, undefined);
              }
            }
          }
          setDeleting(null);
          toast({ title: "Deleted" });
        }}
      />
    </aside>
  );
}

export function SidebarToggle({ className }: { className?: string }) {
  const { sidebarOpen, setSidebarOpen } = useExperienceUi();
  const Icon = sidebarOpen ? PanelLeftClose : PanelLeft;
  return (
    <IconButton
      label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
      size="sm"
      className={className}
      onClick={() => setSidebarOpen(!sidebarOpen)}
    >
      <Icon />
    </IconButton>
  );
}

export { groupConversations };
