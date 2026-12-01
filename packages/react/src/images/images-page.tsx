"use client";

import * as React from "react";
import { Image as ImageIcon, ImagePlus, MoreHorizontal, Sparkles, X } from "lucide-react";
import type { Attachment, ImageGeneration, MenuItem } from "@ai-experience/core";
import { createId, nowIso } from "@ai-experience/core/utils";
import { Badge } from "@ai-experience/primitives/display";
import { Button, IconButton } from "@ai-experience/primitives/button";
import { EmptyState } from "@ai-experience/primitives/states";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";
import { useEngineState, useExperience } from "../hooks";
import { Lightbox } from "../rich/renderer";
import { MenuRenderer } from "../menus/menu-renderer";
import { ImageEditorDialog } from "./image-editor";

const STYLES = ["Photo", "Illustration", "3D", "Minimal", "Watercolor"];

export function ImagesPage() {
  const experience = useExperience();
  const images = useEngineState(experience.images);
  const { toast } = useToast();
  const [prompt, setPrompt] = React.useState("");
  const [style, setStyle] = React.useState(STYLES[0]!);
  const [lightbox, setLightbox] = React.useState<string | null>(null);
  const [references, setReferences] = React.useState<Attachment[]>([]);
  const [editing, setEditing] = React.useState<ImageGeneration | null>(null);
  const referenceInput = React.useRef<HTMLInputElement>(null);

  const addReferences = (files: File[]) => {
    const next = files
      .filter((file) => file.type.startsWith("image/"))
      .map<Attachment>((file) => ({
        id: createId("ref"),
        kind: "image",
        name: file.name,
        mimeType: file.type,
        size: file.size,
        url: URL.createObjectURL(file),
        status: "ready",
        progress: 100,
        createdAt: nowIso(),
      }));
    if (next.length) setReferences((current) => [...current, ...next].slice(0, 4));
  };

  const generate = async () => {
    if (!prompt.trim()) return;
    const generation = await experience.images.generate({
      prompt: `${prompt.trim()} — ${style.toLowerCase()} style`,
      count: 1,
      references,
    });
    if (generation.status === "error" && generation.error) {
      toast({ title: "Image generation failed", description: generation.error, variant: "error" });
    }
    setPrompt("");
    setReferences([]);
  };

  const generationMenu = (generation: ImageGeneration): MenuItem[] => {
    const url = generation.images[0]?.url;
    return [
      {
        id: "open",
        label: "Open",
        icon: "image",
        disabled: !url,
        onSelect: () => {
          if (url) setLightbox(url);
        },
      },
      {
        id: "download",
        label: "Download",
        icon: "download",
        disabled: !url,
        onSelect: () => {
          if (!url) return;
          const link = document.createElement("a");
          link.href = url;
          link.download = `image-${generation.id}.png`;
          link.click();
        },
      },
      {
        id: "share",
        label: "Copy image link",
        icon: "link",
        disabled: !url,
        onSelect: () => {
          if (!url) return;
          void navigator.clipboard?.writeText(url).catch(() => undefined);
          toast({ title: "Image link copied" });
        },
      },
      {
        id: "edit",
        label: "Edit",
        icon: "pencil",
        disabled: !url,
        onSelect: () => setEditing(generation),
      },
      {
        id: "regenerate",
        label: "Regenerate",
        icon: "refresh",
        onSelect: () => void experience.images.retry(generation.id),
      },
      {
        id: "delete",
        label: "Delete",
        icon: "trash",
        variant: "danger",
        separatorBefore: true,
        onSelect: () => experience.images.remove(generation.id),
      },
    ];
  };

  const list = images.order
    .map((id) => images.generations[id])
    .filter((generation): generation is ImageGeneration => Boolean(generation));

  return (
    <div className="ax-scrollbar h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-5 py-8">
        <header>
          <h1 className="text-ax-2xl font-semibold">Images</h1>
          <p className="mt-1 text-ax-base text-ax-muted">
            Describe an image and generate variations you can reuse in chats.
          </p>
        </header>

        <div className="mt-5 rounded-2xl border border-ax-border bg-ax-surface p-3">
          <label className="block">
            <span className="sr-only">Image prompt</span>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void generate();
                }
              }}
              rows={2}
              placeholder="A cinematic photo of a lighthouse at dusk"
              className="w-full resize-none bg-transparent px-1 py-1.5 text-ax-lg placeholder:text-ax-muted focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2 px-1 pb-2">
            <input
              ref={referenceInput}
              type="file"
              accept="image/*"
              multiple
              aria-label="Reference images"
              className="sr-only"
              onChange={(event) => {
                addReferences([...(event.target.files ?? [])]);
                event.target.value = "";
              }}
            />
            <Button size="sm" variant="ghost" onClick={() => referenceInput.current?.click()}>
              <ImagePlus className="size-3.5" /> Reference
              {references.length ? (
                <span className="ms-1 text-ax-muted">{references.length}</span>
              ) : null}
            </Button>
            {references.map((reference) => (
              <span key={reference.id} className="relative inline-flex">
                <img
                  src={reference.url}
                  alt={reference.name}
                  className="size-8 rounded-md border border-ax-border object-cover"
                />
                <button
                  type="button"
                  aria-label={`Remove reference ${reference.name}`}
                  onClick={() =>
                    setReferences((current) => current.filter((item) => item.id !== reference.id))
                  }
                  className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-ax-accent text-ax-accent-fg"
                >
                  <X className="size-2.5" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-ax-border pt-2">
            {STYLES.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setStyle(option)}
                aria-pressed={style === option}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px]",
                  style === option
                    ? "border-ax-accent bg-ax-accent text-ax-accent-fg"
                    : "border-ax-border text-ax-muted hover:bg-ax-surface-hover",
                )}
              >
                {option}
              </button>
            ))}
            <Button
              variant="primary"
              size="sm"
              className="ms-auto"
              onClick={() => void generate()}
              disabled={!prompt.trim()}
            >
              <Sparkles className="size-3.5" /> Generate
            </Button>
          </div>
        </div>

        {!experience.providers.images ? (
          <p className="mt-3 rounded-xl border border-ax-warning/30 bg-ax-warning/5 px-3 py-2 text-ax-sm text-ax-warning">
            No image provider is configured. Register an <code>ImageProvider</code> to enable
            generation.
          </p>
        ) : null}

        {list.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-ax-border">
            <EmptyState
              icon={<ImageIcon />}
              title="No images yet"
              description="Generated images appear here and stay available across sessions."
            />
          </div>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((generation) => (
              <li
                key={generation.id}
                className="group relative overflow-hidden rounded-2xl border border-ax-border bg-ax-surface"
              >
                {generation.status === "complete" && generation.images[0] ? (
                  <button
                    type="button"
                    onClick={() => setLightbox(generation.images[0]!.url)}
                    className="block w-full"
                  >
                    <img
                      src={generation.images[0].url}
                      alt={generation.prompt}
                      className="aspect-square w-full object-cover"
                      loading="lazy"
                    />
                  </button>
                ) : (
                  <div className="flex aspect-square items-center justify-center bg-ax-surface-hover">
                    <div className="flex flex-col items-center gap-2 text-ax-sm text-ax-muted">
                      {generation.status === "error" ? (
                        <>
                          <span className="text-ax-danger">Generation failed</span>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => void experience.images.retry(generation.id)}
                          >
                            Retry
                          </Button>
                        </>
                      ) : (
                        <>
                          <span className="size-6 animate-spin rounded-full border-2 border-ax-muted border-t-transparent" />
                          Generating…
                        </>
                      )}
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-1 p-2">
                  <p className="line-clamp-2 min-w-0 flex-1 text-ax-sm text-ax-muted">
                    {generation.prompt}
                  </p>
                  <MenuRenderer align="end" items={generationMenu(generation)}>
                    <IconButton label={`Options for ${generation.prompt}`} size="sm">
                      <MoreHorizontal className="size-4" />
                    </IconButton>
                  </MenuRenderer>
                </div>
                <div className="absolute left-2 top-2">
                  <Badge
                    variant={
                      generation.status === "complete"
                        ? "success"
                        : generation.status === "error"
                          ? "danger"
                          : "outline"
                    }
                  >
                    {generation.status}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Lightbox
        open={Boolean(lightbox)}
        onOpenChange={() => setLightbox(null)}
        src={lightbox ?? ""}
        alt="Generated image"
      />
      <ImageEditorDialog
        generation={editing}
        onOpenChange={(open) => !open && setEditing(null)}
        onSave={(url) => {
          if (!editing) return;
          experience.images.addEdited(editing.id, url);
          setEditing(null);
          toast({ title: "Edited copy saved" });
        }}
      />
    </div>
  );
}
