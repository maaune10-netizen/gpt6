"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  X,
} from "lucide-react";
import type { RichBlock } from "@ai-experience/core";
import {
  Badge,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Progress,
} from "@ai-experience/primitives/display";
import { Button } from "@ai-experience/primitives/button";
import { Dialog, DialogContent, DialogTitle } from "@ai-experience/primitives/dialog";
import { FileCard, ImageCard } from "@ai-experience/primitives/states";
import { cn } from "@ai-experience/primitives/utils";
import { Markdown } from "./markdown";
import { CodeBlock } from "./code-block";
import { Chart } from "./chart";

export type CustomBlockRenderer = React.ComponentType<{
  block: RichBlock;
  props?: Record<string, unknown>;
}>;

export interface RichContentProps {
  blocks: RichBlock[];
  onAction?: (action: string, block: RichBlock) => void;
  onFormSubmit?: (formId: string, values: Record<string, string | number | boolean>) => void;
  components?: Record<string, CustomBlockRenderer>;
  className?: string;
  /** Skip the surrounding markdown wrapper (used by message text). */
  bare?: boolean;
}

/** Maps every Rich Content Protocol block to a component. Never executes markup. */
export function RichContent({
  blocks,
  onAction,
  onFormSubmit,
  components,
  className,
  bare,
}: RichContentProps) {
  const content = (
    <div className={cn("space-y-1", className)}>
      {blocks.map((block, index) => (
        <RichBlockView
          key={`${block.type}-${index}`}
          block={block}
          onAction={onAction}
          onFormSubmit={onFormSubmit}
          components={components}
        />
      ))}
    </div>
  );
  return bare ? content : <div className="my-3">{content}</div>;
}

function RichBlockView({
  block,
  onAction,
  onFormSubmit,
  components,
}: {
  block: RichBlock;
  onAction?: RichContentProps["onAction"];
  onFormSubmit?: RichContentProps["onFormSubmit"];
  components?: Record<string, CustomBlockRenderer>;
}) {
  switch (block.type) {
    case "markdown":
      return <Markdown content={block.markdown} />;
    case "code":
      return <CodeBlock code={block.code} language={block.language} filename={block.filename} />;
    case "table":
      return (
        <figure className="my-4">
          <div className="ax-scrollbar overflow-x-auto rounded-xl border border-ax-border">
            <table className="w-full border-collapse text-ax-base">
              <thead>
                <tr>
                  {block.columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      style={{ textAlign: column.align }}
                      className="border-b border-ax-border bg-ax-surface px-3 py-2 text-start text-ax-sm font-semibold"
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-ax-surface/60">
                    {block.columns.map((column) => (
                      <td
                        key={column.key}
                        style={{ textAlign: column.align }}
                        className="border-b border-ax-border px-3 py-2 align-top"
                      >
                        {row[column.key] ?? ""}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption ? (
            <figcaption className="mt-2 text-ax-sm text-ax-muted">{block.caption}</figcaption>
          ) : null}
        </figure>
      );
    case "chart":
      return (
        <Chart
          kind={block.kind}
          series={block.series}
          caption={block.caption}
          xLabel={block.xLabel}
          yLabel={block.yLabel}
        />
      );
    case "image":
      return <SingleImage block={block} />;
    case "image-group":
      return <ImageGroup block={block} />;
    case "sources":
      return <Sources block={block} />;
    case "file":
      return (
        <div className="my-3">
          <FileCard name={block.name} mimeType={block.mimeType} size={block.size} url={block.url} />
          {block.description ? (
            <p className="mt-1 text-ax-sm text-ax-muted">{block.description}</p>
          ) : null}
          {block.url ? (
            <a
              href={block.url}
              download
              className="mt-2 inline-flex items-center gap-1 text-ax-sm text-ax-link hover:underline"
            >
              <Download className="size-3.5" /> Download
            </a>
          ) : null}
        </div>
      );
    case "card":
      return (
        <div className="my-3 overflow-hidden rounded-xl border border-ax-border bg-ax-bg-elevated">
          {block.image ? (
            <img src={block.image} alt="" className="max-h-56 w-full object-cover" loading="lazy" />
          ) : null}
          <div className="p-3.5">
            <p className="text-ax-md font-semibold">{block.title}</p>
            {block.body ? <p className="mt-1 text-ax-base text-ax-muted">{block.body}</p> : null}
            {block.actions?.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {block.actions.map((action) =>
                  action.href ? (
                    <Button
                      key={action.label}
                      asChild
                      size="sm"
                      variant={action.variant === "primary" ? "primary" : "secondary"}
                    >
                      <a href={action.href} target="_blank" rel="noopener noreferrer">
                        {action.label} <ExternalLink className="size-3.5" />
                      </a>
                    </Button>
                  ) : (
                    <Button
                      key={action.label}
                      size="sm"
                      variant={action.variant === "primary" ? "primary" : "secondary"}
                      onClick={() => onAction?.(action.action ?? action.label, block)}
                    >
                      {action.label}
                    </Button>
                  ),
                )}
              </div>
            ) : null}
          </div>
        </div>
      );
    case "form":
      return <FormBlock block={block} onSubmit={onFormSubmit} />;
    case "progress":
      return (
        <div className="my-3 rounded-xl border border-ax-border p-3">
          <div className="flex items-center justify-between gap-2 text-ax-sm">
            <span className="flex items-center gap-2 font-medium">
              {block.status === "complete" ? (
                <CheckCircle2 className="size-4 text-ax-success" />
              ) : block.status === "error" ? (
                <AlertTriangle className="size-4 text-ax-danger" />
              ) : (
                <Loader2 className="size-4 animate-spin text-ax-muted" />
              )}
              {block.label}
            </span>
            <span className="text-ax-muted">{Math.round(block.value)}%</span>
          </div>
          <Progress value={block.value} className="mt-2" />
          {block.detail ? <p className="mt-1.5 text-[11px] text-ax-muted">{block.detail}</p> : null}
        </div>
      );
    case "search-results":
      return (
        <div className="my-3 rounded-xl border border-ax-border p-3">
          <p className="mb-2 flex items-center gap-1.5 text-ax-sm font-medium">
            <Globe className="size-4 text-ax-muted" /> Results for “{block.query}”
          </p>
          <ul className="space-y-2.5">
            {block.results.map((result) => (
              <li key={result.url}>
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block"
                >
                  <span className="block text-ax-base font-medium text-ax-link group-hover:underline">
                    {result.title}
                  </span>
                  <span className="block text-[11px] text-ax-subtle">{safeHost(result.url)}</span>
                  {result.snippet ? (
                    <span className="mt-0.5 block text-ax-sm text-ax-muted">{result.snippet}</span>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </div>
      );
    case "collapsible":
      return (
        <Collapsible
          defaultOpen={block.defaultOpen}
          className="my-3 rounded-xl border border-ax-border"
        >
          <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 px-3 py-2 text-ax-base font-medium">
            {block.title}
            <ChevronDown className="size-4 text-ax-muted transition-transform data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="border-t border-ax-border p-3">
              <RichContent
                blocks={block.blocks}
                onAction={onAction}
                onFormSubmit={onFormSubmit}
                components={components}
                bare
              />
            </div>
          </CollapsibleContent>
        </Collapsible>
      );
    case "tool-result":
      return (
        <div className="my-3 rounded-xl border border-ax-border">
          <div className="flex items-center gap-2 border-b border-ax-border px-3 py-1.5 text-ax-sm">
            <span
              className={cn(
                "size-1.5 rounded-full",
                block.status === "success"
                  ? "bg-ax-success"
                  : block.status === "error"
                    ? "bg-ax-danger"
                    : "bg-ax-warning",
              )}
              aria-hidden
            />
            <span className="font-medium">{block.name}</span>
            {block.summary ? <span className="truncate text-ax-muted">{block.summary}</span> : null}
            <Badge variant="outline" className="ms-auto capitalize">
              {block.status}
            </Badge>
          </div>
          {block.blocks?.length ? (
            <div className="p-3">
              <RichContent
                blocks={block.blocks}
                onAction={onAction}
                onFormSubmit={onFormSubmit}
                components={components}
                bare
              />
            </div>
          ) : null}
        </div>
      );
    case "diagram":
      return <DiagramBlock block={block} />;
    case "custom": {
      const Renderer = components?.[block.name];
      if (Renderer) return <Renderer block={block} props={block.props} />;
      return (
        <div className="my-3 rounded-xl border border-dashed border-ax-border p-3 text-ax-sm text-ax-muted">
          Unsupported block “{block.name}”. Register a renderer via <code>components</code>.
        </div>
      );
    }
    default:
      return null;
  }
}

function safeHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function SingleImage({ block }: { block: Extract<RichBlock, { type: "image" }> }) {
  const [open, setOpen] = React.useState(false);
  return (
    <figure className="my-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block overflow-hidden rounded-xl border border-ax-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus"
      >
        <img
          src={block.url}
          alt={block.alt ?? block.caption ?? "Generated image"}
          style={{ maxWidth: block.width ? Math.min(block.width, 640) : undefined }}
          className="max-h-[420px] w-full object-contain"
          loading="lazy"
        />
      </button>
      {block.caption ? (
        <figcaption className="mt-1.5 text-ax-sm text-ax-muted">{block.caption}</figcaption>
      ) : null}
      <Lightbox
        open={open}
        onOpenChange={setOpen}
        src={block.url}
        alt={block.alt ?? block.caption ?? "Image"}
      />
    </figure>
  );
}

function ImageGroup({ block }: { block: Extract<RichBlock, { type: "image-group" }> }) {
  const scroller = React.useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = React.useState<string | null>(null);

  const scrollBy = (direction: 1 | -1) => {
    scroller.current?.scrollBy({ left: direction * 280, behavior: "smooth" });
  };

  return (
    <div className="group/images relative my-3">
      <div
        ref={scroller}
        className={cn(
          "ax-scrollbar flex gap-2 overflow-x-auto pb-1",
          block.layout === "grid"
            ? "grid grid-cols-2 overflow-visible sm:grid-cols-3"
            : "snap-x snap-mandatory",
        )}
      >
        {block.images.map((image) => (
          <div
            key={image.url}
            className={cn(block.layout === "grid" ? "" : "w-[260px] shrink-0 snap-start")}
          >
            <ImageCard
              src={image.url}
              alt={image.alt ?? image.caption ?? "Image"}
              onClick={() => setLightbox(image.url)}
            />
          </div>
        ))}
      </div>
      {block.layout !== "grid" && block.images.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous image"
            onClick={() => scrollBy(-1)}
            className="absolute -left-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-ax-border bg-ax-bg-elevated opacity-0 shadow-sm transition-opacity group-hover/images:opacity-100"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            onClick={() => scrollBy(1)}
            className="absolute -right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-ax-border bg-ax-bg-elevated opacity-0 shadow-sm transition-opacity group-hover/images:opacity-100"
          >
            <ChevronRight className="size-4" />
          </button>
        </>
      ) : null}
      <Lightbox
        open={Boolean(lightbox)}
        onOpenChange={() => setLightbox(null)}
        src={lightbox ?? ""}
        alt="Image"
      />
    </div>
  );
}

export function Lightbox({
  open,
  onOpenChange,
  src,
  alt,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  src: string;
  alt: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showClose={false}
        size="lg"
        className="max-w-4xl border-0 bg-transparent p-0 shadow-none"
      >
        <DialogTitle className="sr-only">{alt}</DialogTitle>
        <div className="relative">
          <img src={src} alt={alt} className="max-h-[85vh] w-full rounded-xl object-contain" />
          <button
            type="button"
            aria-label="Close image"
            onClick={() => onOpenChange(false)}
            className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-black/60 text-white"
          >
            <X className="size-4" />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Sources({ block }: { block: Extract<RichBlock, { type: "sources" }> }) {
  return (
    <div className="my-3">
      <p className="mb-1.5 text-ax-sm font-medium">{block.title ?? "Sources"}</p>
      <ol className="space-y-1.5">
        {block.sources.map((source, index) => (
          <li key={source.id} className="flex items-start gap-2 text-ax-sm">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-ax-surface text-[10px] text-ax-muted">
              {index + 1}
            </span>
            {source.favicon ? (
              <img src={source.favicon} alt="" className="mt-0.5 size-4 rounded-sm" />
            ) : null}
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 text-ax-link hover:underline"
            >
              <span className="block truncate">{source.title}</span>
              {source.url ? (
                <span className="block text-[11px] text-ax-subtle">{safeHost(source.url)}</span>
              ) : null}
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

function FormBlock({
  block,
  onSubmit,
}: {
  block: Extract<RichBlock, { type: "form" }>;
  onSubmit?: RichContentProps["onFormSubmit"];
}) {
  const initial = React.useMemo(() => {
    const values: Record<string, string | number | boolean> = {};
    for (const field of block.fields) {
      if (field.defaultValue !== undefined) values[field.name] = field.defaultValue;
      else values[field.name] = field.type === "checkbox" ? false : "";
    }
    return values;
  }, [block.fields]);
  const [values, setValues] = React.useState(initial);
  const [submitted, setSubmitted] = React.useState(false);

  const setValue = (name: string, value: string | number | boolean) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  return (
    <form
      className="my-3 space-y-3 rounded-xl border border-ax-border p-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        onSubmit?.(block.id ?? block.title ?? "form", values);
      }}
    >
      {block.title ? <p className="text-ax-md font-semibold">{block.title}</p> : null}
      {block.description ? <p className="text-ax-sm text-ax-muted">{block.description}</p> : null}
      {block.fields.map((field) => (
        <label key={field.name} className="block space-y-1">
          <span className="text-ax-sm font-medium">{field.label}</span>
          {field.type === "textarea" ? (
            <textarea
              value={String(values[field.name] ?? "")}
              placeholder={field.placeholder}
              required={field.required}
              onChange={(event) => setValue(field.name, event.target.value)}
              className="min-h-[72px] w-full rounded-lg border border-ax-border bg-ax-bg px-2.5 py-2 text-ax-base focus:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus"
            />
          ) : field.type === "select" ? (
            <select
              value={String(values[field.name] ?? "")}
              required={field.required}
              onChange={(event) => setValue(field.name, event.target.value)}
              className="h-9 w-full rounded-lg border border-ax-border bg-ax-bg px-2 text-ax-base"
            >
              <option value="">Select…</option>
              {field.options?.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : field.type === "checkbox" ? (
            <input
              type="checkbox"
              checked={Boolean(values[field.name])}
              onChange={(event) => setValue(field.name, event.target.checked)}
              className="size-4 accent-ax-accent"
            />
          ) : (
            <input
              type={field.type === "number" ? "number" : "text"}
              value={String(values[field.name] ?? "")}
              placeholder={field.placeholder}
              required={field.required}
              onChange={(event) =>
                setValue(
                  field.name,
                  field.type === "number" ? Number(event.target.value) : event.target.value,
                )
              }
              className="h-9 w-full rounded-lg border border-ax-border bg-ax-bg px-2.5 text-ax-base focus:outline-none focus-visible:ring-2 focus-visible:ring-ax-focus"
            />
          )}
        </label>
      ))}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" variant="primary">
          {block.submitLabel ?? "Submit"}
        </Button>
        {submitted ? <span className="text-ax-sm text-ax-success">Submitted</span> : null}
      </div>
    </form>
  );
}

function DiagramBlock({ block }: { block: Extract<RichBlock, { type: "diagram" }> }) {
  if (block.syntax === "svg") {
    const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(block.source)}`;
    return (
      <figure className="my-3">
        <img
          src={src}
          alt={block.title ?? "Diagram"}
          className="mx-auto max-h-[420px] max-w-full"
        />
        {block.title ? (
          <figcaption className="mt-1.5 text-center text-ax-sm text-ax-muted">
            {block.title}
          </figcaption>
        ) : null}
      </figure>
    );
  }
  return (
    <Collapsible className="my-3 rounded-xl border border-ax-border">
      <CollapsibleTrigger className="flex w-full items-center justify-between px-3 py-2 text-ax-sm font-medium">
        {block.title ?? "Diagram"} <Badge variant="outline">Mermaid source</Badge>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <pre className="ax-scrollbar overflow-x-auto border-t border-ax-border p-3 text-[12px] text-ax-muted">
          <code>{block.source}</code>
        </pre>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** File helper re-exported for renderer consumers. */
export { FileText };
