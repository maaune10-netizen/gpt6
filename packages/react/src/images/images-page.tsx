"use client";

import * as React from "react";
import { Download, Image as ImageIcon, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import type { ImageGeneration } from "@ai-experience/core";
import { Badge } from "@ai-experience/primitives/display";
import { Button, IconButton } from "@ai-experience/primitives/button";
import { EmptyState } from "@ai-experience/primitives/states";
import { SimpleTooltip } from "@ai-experience/primitives/overlays";
import { cn } from "@ai-experience/primitives/utils";
import { useToast } from "@ai-experience/primitives/toast";
import { useEngineState, useExperience } from "../hooks";
import { Lightbox } from "../rich/renderer";

const STYLES = ["Photo", "Illustration", "3D", "Minimal", "Watercolor"];

export function ImagesPage() {
  const experience = useExperience();
  const images = useEngineState(experience.images);
  const { toast } = useToast();
  const [prompt, setPrompt] = React.useState("");
  const [style, setStyle] = React.useState(STYLES[0]!);
  const [lightbox, setLightbox] = React.useState<string | null>(null);

  const generate = async () => {
    if (!prompt.trim()) return;
    const generation = await experience.images.generate({
      prompt: `${prompt.trim()} — ${style.toLowerCase()} style`,
      count: 1,
    });
    if (generation.status === "error" && generation.error) {
      toast({ title: "Image generation failed", description: generation.error, variant: "error" });
    }
    setPrompt("");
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
                  <div className="flex shrink-0 items-center">
                    <SimpleTooltip label="Download">
                      <IconButton
                        label="Download image"
                        size="sm"
                        disabled={!generation.images[0]}
                        onClick={() => {
                          const url = generation.images[0]?.url;
                          if (!url) return;
                          const link = document.createElement("a");
                          link.href = url;
                          link.download = `image-${generation.id}.png`;
                          link.click();
                        }}
                      >
                        <Download className="size-3.5" />
                      </IconButton>
                    </SimpleTooltip>
                    <SimpleTooltip label="Regenerate">
                      <IconButton
                        label="Regenerate image"
                        size="sm"
                        onClick={() => void experience.images.retry(generation.id)}
                      >
                        <RefreshCw className="size-3.5" />
                      </IconButton>
                    </SimpleTooltip>
                    <SimpleTooltip label="Delete">
                      <IconButton
                        label="Delete image"
                        size="sm"
                        onClick={() => experience.images.remove(generation.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </IconButton>
                    </SimpleTooltip>
                  </div>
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
    </div>
  );
}
