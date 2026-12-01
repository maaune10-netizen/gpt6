"use client";

import * as React from "react";
import { Folder, MoreHorizontal, Plus } from "lucide-react";
import type { Project } from "@ai-experience/core";
import { Button, IconButton } from "@ai-experience/primitives/button";
import { EmptyState } from "@ai-experience/primitives/states";
import { cn } from "@ai-experience/primitives/utils";
import { useEngineState, useExperience } from "../hooks";
import { useExperienceUi } from "../provider";
import { routes } from "../routes";
import { MenuRenderer } from "../menus/menu-renderer";
import { projectMenuItems } from "../menus/definitions";
import { NewProjectDialog } from "./new-project-dialog";

export function ProjectsPage() {
  const experience = useExperience();
  const { navigate } = useExperienceUi();
  const projects = useEngineState(experience.projects);
  const chat = useEngineState(experience.chat);
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const list = projects.order
    .map((id) => projects.projects[id])
    .filter((project): project is Project => Boolean(project) && !project?.archived);

  const conversationCount = (projectId: string) =>
    chat.order.filter((id) => chat.conversations[id]?.projectId === projectId).length;

  return (
    <div className="ax-scrollbar h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-5 py-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-ax-2xl font-semibold">Projects</h1>
            <p className="mt-1 text-ax-base text-ax-muted">
              Keep chats, files and instructions together so every conversation shares the same
              context.
            </p>
          </div>
          <Button variant="primary" onClick={() => setDialogOpen(true)}>
            <Plus className="size-4" /> New project
          </Button>
        </div>

        {list.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-ax-border">
            <EmptyState
              icon={<Folder />}
              title="No projects yet"
              description="Create a project to group related conversations and give them shared instructions."
              action={
                <Button variant="primary" onClick={() => setDialogOpen(true)}>
                  Create a project
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((project) => (
              <li key={project.id}>
                <div
                  className={cn(
                    "group relative flex h-full flex-col rounded-2xl border border-ax-border bg-ax-bg p-4 transition-colors hover:bg-ax-surface",
                  )}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className="flex size-9 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: project.color ?? "#8b5cf6" }}
                      aria-hidden
                    >
                      <Folder className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => navigate(routes.project(project.id))}
                        className="block max-w-full truncate text-start text-ax-md font-semibold hover:underline"
                      >
                        {project.name}
                      </button>
                      <p className="text-[11px] text-ax-muted">
                        {conversationCount(project.id)} chats · {project.files.length} files
                      </p>
                    </div>
                    <MenuRenderer
                      align="end"
                      items={projectMenuItems(project, {
                        onOpen: () => navigate(routes.project(project.id)),
                        onRename: () => {},
                        onDelete: () => experience.projects.remove(project.id),
                      })}
                    >
                      <IconButton
                        label={`Options for ${project.name}`}
                        size="sm"
                        className="opacity-0 group-hover:opacity-100"
                      >
                        <MoreHorizontal />
                      </IconButton>
                    </MenuRenderer>
                  </div>
                  {project.description ? (
                    <p className="mt-3 line-clamp-2 text-ax-sm text-ax-muted">
                      {project.description}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <NewProjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={(project) => navigate(routes.project(project.id))}
      />
    </div>
  );
}
