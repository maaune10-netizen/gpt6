"use client";

import * as React from "react";
import { FlipHorizontal2, RotateCcw, RotateCw } from "lucide-react";
import type { ImageGeneration } from "@ai-experience/core";
import { Button, IconButton } from "@ai-experience/primitives/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ai-experience/primitives/dialog";

export interface ImageEditorDialogProps {
  generation: ImageGeneration | null;
  onOpenChange: (open: boolean) => void;
  onSave: (dataUrl: string) => void;
}

/** Client-side rotate/flip editor that saves a new copy, never mutating the source. */
export function ImageEditorDialog({ generation, onOpenChange, onSave }: ImageEditorDialogProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const imageRef = React.useRef<HTMLImageElement | null>(null);
  const [rotation, setRotation] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const draw = React.useCallback(() => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image) return;
    const quarter = rotation % 180 !== 0;
    const width = quarter ? image.naturalHeight : image.naturalWidth;
    const height = quarter ? image.naturalWidth : image.naturalHeight;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.save();
    context.translate(width / 2, height / 2);
    context.rotate((rotation * Math.PI) / 180);
    if (flipped) context.scale(-1, 1);
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    context.restore();
  }, [flipped, rotation]);

  React.useEffect(() => {
    if (!generation) return;
    setRotation(0);
    setFlipped(false);
    setError(null);
    const url = generation.images[0]?.url;
    if (!url) return;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      imageRef.current = image;
      draw();
    };
    image.onerror = () => setError("This image could not be loaded for editing.");
    image.src = url;
  }, [generation, draw]);

  React.useEffect(() => {
    if (imageRef.current) draw();
  }, [draw]);

  const save = () => {
    try {
      const url = canvasRef.current?.toDataURL("image/png");
      if (!url) return;
      onSave(url);
      onOpenChange(false);
    } catch {
      setError("This image cannot be exported because it was loaded cross-origin.");
    }
  };

  return (
    <Dialog open={Boolean(generation)} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Edit image</DialogTitle>
          <DialogDescription>
            Rotate or flip, then save a new copy. The original stays unchanged.
          </DialogDescription>
        </DialogHeader>
        <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-ax-border bg-ax-surface p-2">
          <canvas
            ref={canvasRef}
            aria-label="Image edit preview"
            className="max-h-[52vh] max-w-full rounded-lg object-contain"
          />
        </div>
        {error ? (
          <p role="alert" className="text-ax-sm text-ax-danger-soft-fg">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-1.5">
          <IconButton
            label="Rotate left"
            size="sm"
            onClick={() => setRotation((r) => (r + 270) % 360)}
          >
            <RotateCcw className="size-4" />
          </IconButton>
          <IconButton
            label="Rotate right"
            size="sm"
            onClick={() => setRotation((r) => (r + 90) % 360)}
          >
            <RotateCw className="size-4" />
          </IconButton>
          <IconButton
            label="Flip horizontally"
            size="sm"
            aria-pressed={flipped}
            className={flipped ? "bg-ax-surface-active" : undefined}
            onClick={() => setFlipped((value) => !value)}
          >
            <FlipHorizontal2 className="size-4" />
          </IconButton>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setRotation(0);
              setFlipped(false);
            }}
          >
            Reset
          </Button>
          <div className="ms-auto flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={save} disabled={Boolean(error)}>
              Save copy
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
