"use client";

import * as React from "react";
import { Briefcase, Code2, FlaskConical, Folder, Palette, BookOpen } from "lucide-react";
import { Button } from "@ai-experience/primitives/button";
import { Checkbox } from "@ai-experience/primitives/controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ai-experience/primitives/dialog";
import { Input, Label, Textarea } from "@ai-experience/primitives/input";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";
import type { Project } from "@ai-experience/core";
import { useExperience } from "../hooks";

const COLORS = ["#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#64748b"];
const ICONS = [
  { id: "folder", icon: Folder },
  { id: "briefcase", icon: Briefcase },
  { id: "code", icon: Code2 },
  { id: "flask", icon: FlaskConical },
  { id: "palette", icon: Palette },
  { id: "book", icon: BookOpen },
] as const;

export interface NewProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (project: Project) => void;
}

/** Standalone New Project experience — importable without the full shell. */
export function NewProjectDialog({ open, onOpenChange, onCreated }: NewProjectDialogProps) {
  const experience = useExperience();
  const { toast } = useToast();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [color, setColor] = React.useState(COLORS[0]!);
  const [icon, setIcon] = React.useState<string>("folder");
  const [useFiles, setUseFiles] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      setColor(COLORS[0]!);
      setIcon("folder");
      setUseFiles(true);
      setError(null);
    }
  }, [open]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Project name is required");
      return;
    }
    setSubmitting(true);
    try {
      const project = experience.projects.create({ name, description, color, icon });
      onCreated?.(project);
      onOpenChange(false);
      toast({ title: "Project created", description: project.name, variant: "success" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create project");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
          <DialogDescription>
            Group chats, files and instructions so every conversation in the project shares context.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="project-name">Name</Label>
            <Input
              id="project-name"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Product launch"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "project-name-error" : undefined}
            />
            {error ? (
              <p id="project-name-error" role="alert" className="text-ax-sm text-ax-danger">
                {error}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-description">Description</Label>
            <Textarea
              id="project-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What is this project about?"
              rows={2}
              className="min-h-[64px]"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-ax-sm font-medium">Color</legend>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-label={`Use color ${option}`}
                  aria-pressed={color === option}
                  onClick={() => setColor(option)}
                  className={cn(
                    "size-7 rounded-full ring-offset-2 ring-offset-ax-bg transition-transform",
                    color === option ? "ring-2 ring-ax-fg" : "hover:scale-105",
                  )}
                  style={{ backgroundColor: option }}
                />
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-ax-sm font-medium">Icon</legend>
            <div className="flex flex-wrap gap-2">
              {ICONS.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`Use icon ${id}`}
                  aria-pressed={icon === id}
                  onClick={() => setIcon(id)}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-lg border border-ax-border text-ax-muted hover:bg-ax-surface-hover",
                    icon === id && "border-ax-accent bg-ax-surface-active text-ax-fg",
                  )}
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex items-start gap-2 rounded-lg border border-ax-border p-3">
            <Checkbox
              checked={useFiles}
              onCheckedChange={(checked) => setUseFiles(checked === true)}
            />
            <span className="text-ax-sm">
              <span className="block font-medium">Use project files as context</span>
              <span className="block text-ax-muted">
                Instructions and files are added to every conversation in this project.
              </span>
            </span>
          </label>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting} disabled={!name.trim()}>
              Create project
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
