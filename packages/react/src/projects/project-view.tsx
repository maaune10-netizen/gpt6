"use client";

import * as React from "react";
import { ArrowLeft, FilePlus2, MoreHorizontal, Plus, Settings2, Share2 } from "lucide-react";
import { Badge } from "@ai-experience/primitives/display";
import { Button, IconButton } from "@ai-experience/primitives/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ai-experience/primitives/dialog";
import { EmptyState, FileCard } from "@ai-experience/primitives/states";
import { Textarea } from "@ai-experience/primitives/input";
import { useToast } from "@ai-experience/primitives/toast";
import { useEngineState, useExperience } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";
import { MenuRenderer } from "../menus/menu-renderer";
import { projectMenuItems } from "../menus/definitions";

export interface ProjectViewProps {
  projectId: string;
}

export function ProjectView({ projectId }: ProjectViewProps) {
  const experience = useExperience();
  const { navigate } = useExperienceUi();
  const projects = useEngineState(experience.projects);
  const chat = useEngineState(experience.chat);
  const { toast } = useToast();
  const project = projects.projects[projectId];

  const [instructionsOpen, setInstructionsOpen] = React.useState(false);
  const [instructions, setInstructions] = React.useState(project?.instructions ?? "");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setInstructions(project?.instructions ?? "");
  }, [project?.id, project?.instructions]);

  if (!project) {
    return (
      <EmptyState
        icon={<Settings2 />}
        title="Project not found"
        description="It may have been deleted."
        action={<Button onClick={() => navigate(routes.projects())}>Back to projects</Button>}
      />
    );
  }

  const conversations = chat.order
    .map((id) => chat.conversations[id])
    .filter(
      (conversation): conversation is NonNullable<typeof conversation> =>
        conversation?.projectId === projectId,
    );

  const addFiles = async (files: File[]) => {
    const storage = experience.providers.storage;
    for (const file of files) {
      try {
        const stored = storage ? await storage.upload(file) : null;
        const textLike =
          file.type.startsWith("text/") ||
          ["application/json", "application/xml", "application/csv"].includes(file.type) ||
          /\.(md|txt|csv|json|xml)$/i.test(file.name);
        const content = textLike ? (await file.text()).slice(0, 8_000) : undefined;
        experience.projects.addFile(project.id, {
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          storageKey: stored?.key,
          url: stored?.url,
          content,
        });
      } catch (error) {
        toast({
          title: `Could not add ${file.name}`,
          description: error instanceof Error ? error.message : undefined,
          variant: "error",
        });
      }
    }
  };

  return (
    <div className="ax-scrollbar h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-5 py-6">
        <button
          type="button"
          onClick={() => navigate(routes.projects())}
          className="mb-5 flex items-center gap-1 text-ax-sm text-ax-muted hover:text-ax-fg"
        >
          <ArrowLeft className="size-3.5" /> All projects
        </button>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: project.color ?? "#8b5cf6" }}
              aria-hidden
            >
              <Settings2 className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-ax-2xl font-semibold">{project.name}</h1>
              {project.description ? (
                <p className="mt-1 text-ax-base text-ax-muted">{project.description}</p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <IconButton
              label="Share project"
              size="sm"
              onClick={() =>
                toast({ title: "Project sharing requires a ShareProvider", variant: "error" })
              }
            >
              <Share2 />
            </IconButton>
            <MenuRenderer
              align="end"
              items={projectMenuItems(project, {
                onOpen: () => {},
                onRename: () => {},
                onDelete: () => {
                  experience.projects.remove(project.id);
                  navigate(routes.projects());
                },
              })}
            >
              <IconButton label="Project options" size="sm">
                <MoreHorizontal />
              </IconButton>
            </MenuRenderer>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() => {
              const conversation = experience.chat.createConversation({ projectId: project.id });
              navigate(routes.chat(conversation.id));
            }}
          >
            <Plus className="size-4" /> New chat in project
          </Button>
          <Button variant="secondary" onClick={() => setInstructionsOpen(true)}>
            <Settings2 className="size-4" /> Project instructions
          </Button>
        </div>

        <section className="mt-8" aria-labelledby="project-instructions">
          <div className="flex items-center justify-between gap-2">
            <h2 id="project-instructions" className="text-ax-md font-semibold">
              Instructions
            </h2>
            <Badge variant="outline">{project.instructions ? "Set" : "Empty"}</Badge>
          </div>
          <div className="mt-2 rounded-xl border border-ax-border bg-ax-surface p-3 text-ax-sm">
            {project.instructions ? (
              <p className="whitespace-pre-wrap">{project.instructions}</p>
            ) : (
              <p className="text-ax-muted">
                Instructions are added to every chat in this project. Add tone, audience, or rules
                the assistant should follow.
              </p>
            )}
          </div>
        </section>

        <section className="mt-8" aria-labelledby="project-files">
          <div className="flex items-center justify-between gap-2">
            <h2 id="project-files" className="text-ax-md font-semibold">
              Files
            </h2>
            <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
              <FilePlus2 className="size-4" /> Add files
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              aria-label="Add project files"
              className="sr-only"
              onChange={(event) => {
                void addFiles([...(event.target.files ?? [])]);
                event.target.value = "";
              }}
            />
          </div>
          {project.files.length === 0 ? (
            <p className="mt-2 rounded-xl border border-dashed border-ax-border p-4 text-ax-sm text-ax-muted">
              No files yet. Add reference documents so the project can cite them.
            </p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {project.files.map((file) => (
                <li key={file.id} className="flex items-center gap-1">
                  <FileCard
                    name={file.name}
                    mimeType={file.mimeType}
                    size={file.size}
                    url={file.url}
                  />
                  <MenuRenderer
                    align="end"
                    items={[
                      ...(file.url
                        ? [
                            {
                              id: "open",
                              label: "Open",
                              icon: "arrow-up-right",
                              onSelect: () =>
                                window.open(file.url, "_blank", "noopener,noreferrer"),
                            },
                            {
                              id: "download",
                              label: "Download",
                              icon: "download",
                              onSelect: () => {
                                if (!file.url) return;
                                const link = document.createElement("a");
                                link.href = file.url;
                                link.download = file.name;
                                link.click();
                              },
                            },
                          ]
                        : []),
                      {
                        id: "copy-name",
                        label: "Copy file name",
                        icon: "copy",
                        onSelect: () => {
                          void navigator.clipboard?.writeText(file.name).catch(() => undefined);
                          toast({ title: "File name copied", description: file.name });
                        },
                      },
                      {
                        id: "remove",
                        label: "Remove from project",
                        icon: "trash",
                        variant: "danger" as const,
                        separatorBefore: true,
                        onSelect: () => experience.projects.removeFile(project.id, file.id),
                      },
                    ]}
                  >
                    <IconButton label={`File options for ${file.name}`} size="sm">
                      <MoreHorizontal className="size-4" />
                    </IconButton>
                  </MenuRenderer>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-8" aria-labelledby="project-chats">
          <div className="flex items-center justify-between gap-2">
            <h2 id="project-chats" className="text-ax-md font-semibold">
              Chats
            </h2>
            <span className="text-ax-sm text-ax-muted">{conversations.length}</span>
          </div>
          {conversations.length === 0 ? (
            <p className="mt-2 rounded-xl border border-dashed border-ax-border p-4 text-ax-sm text-ax-muted">
              No chats in this project yet.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-ax-border rounded-xl border border-ax-border">
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => {
                      experience.chat.selectConversation(conversation.id);
                      navigate(routes.chat(conversation.id));
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-start hover:bg-ax-surface-hover"
                  >
                    <span className="min-w-0 flex-1 truncate text-ax-base">
                      {conversation.title}
                    </span>
                    <span className="text-[11px] text-ax-muted">
                      {new Date(conversation.updatedAt).toLocaleDateString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Dialog open={instructionsOpen} onOpenChange={setInstructionsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Project instructions</DialogTitle>
            <DialogDescription>
              These instructions are sent with every chat in this project.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            rows={6}
            placeholder="e.g. Answer in Arabic, keep responses under 200 words, cite project files."
            aria-label="Project instructions"
          />
          <DialogFooter>
            <Button variant="secondary" onClick={() => setInstructionsOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                experience.projects.setInstructions(project.id, instructions);
                setInstructionsOpen(false);
                toast({ title: "Instructions saved", variant: "success" });
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
