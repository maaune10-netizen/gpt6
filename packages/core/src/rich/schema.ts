import { z } from "zod";

/**
 * Rich Content Protocol (RCP) v1.
 *
 * Providers return `RichBlock[]` next to (or instead of) markdown text.
 * The renderer never executes markup: every block maps to a component.
 */

export const sourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string().optional(),
  snippet: z.string().optional(),
  favicon: z.string().optional(),
  publishedAt: z.string().optional(),
});

export type RichSource = {
  id: string;
  title: string;
  url?: string;
  snippet?: string;
  favicon?: string;
  publishedAt?: string;
};

export const formFieldSchema = z.object({
  name: z.string(),
  label: z.string(),
  type: z.enum(["text", "textarea", "number", "select", "checkbox"]),
  placeholder: z.string().optional(),
  options: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  required: z.boolean().optional(),
  defaultValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
});

export type FormField = z.infer<typeof formFieldSchema>;

export type ChartSeries =
  | { label: string; value: number; color?: string }
  | { label: string; data: number[]; color?: string };

export type RichBlock =
  | { type: "markdown"; markdown: string }
  | { type: "code"; code: string; language?: string; filename?: string }
  | {
      type: "table";
      columns: { key: string; label: string; align?: "left" | "center" | "right" }[];
      rows: Record<string, string | number | null>[];
      caption?: string;
    }
  | {
      type: "chart";
      kind: "bar" | "line" | "area" | "pie";
      series: ChartSeries[];
      caption?: string;
      xLabel?: string;
      yLabel?: string;
    }
  | {
      type: "image";
      url: string;
      alt?: string;
      caption?: string;
      width?: number;
      height?: number;
      href?: string;
    }
  | {
      type: "image-group";
      images: { url: string; alt?: string; caption?: string }[];
      layout?: "grid" | "carousel";
    }
  | { type: "sources"; title?: string; sources: RichSource[] }
  | {
      type: "file";
      name: string;
      mimeType: string;
      size: number;
      url?: string;
      description?: string;
    }
  | {
      type: "card";
      title: string;
      body?: string;
      image?: string;
      actions?: {
        label: string;
        href?: string;
        action?: string;
        variant?: "primary" | "secondary";
      }[];
    }
  | {
      type: "form";
      id?: string;
      title?: string;
      description?: string;
      fields: FormField[];
      submitLabel?: string;
    }
  | {
      type: "progress";
      label: string;
      value: number;
      status?: "active" | "complete" | "error";
      detail?: string;
    }
  | {
      type: "search-results";
      query: string;
      results: { title: string; url: string; snippet?: string; source?: string }[];
    }
  | { type: "diagram"; syntax: "mermaid" | "svg"; source: string; title?: string }
  | {
      type: "collapsible";
      title: string;
      blocks: RichBlock[];
      defaultOpen?: boolean;
    }
  | {
      type: "tool-result";
      name: string;
      status: "running" | "success" | "error";
      summary?: string;
      blocks?: RichBlock[];
    }
  | { type: "custom"; name: string; props?: Record<string, unknown> };

export type RichBlockType = RichBlock["type"];

const chartSeriesSchema = z.union([
  z.object({ label: z.string(), value: z.number(), color: z.string().optional() }),
  z.object({ label: z.string(), data: z.array(z.number()), color: z.string().optional() }),
]);

const plainSchemas = [
  z.object({ type: z.literal("markdown"), markdown: z.string() }),
  z.object({
    type: z.literal("code"),
    code: z.string(),
    language: z.string().optional(),
    filename: z.string().optional(),
  }),
  z.object({
    type: z.literal("table"),
    columns: z.array(
      z.object({
        key: z.string(),
        label: z.string(),
        align: z.enum(["left", "center", "right"]).optional(),
      }),
    ),
    rows: z.array(z.record(z.string(), z.union([z.string(), z.number(), z.null()]))),
    caption: z.string().optional(),
  }),
  z.object({
    type: z.literal("chart"),
    kind: z.enum(["bar", "line", "area", "pie"]),
    series: z.array(chartSeriesSchema),
    caption: z.string().optional(),
    xLabel: z.string().optional(),
    yLabel: z.string().optional(),
  }),
  z.object({
    type: z.literal("image"),
    url: z.string(),
    alt: z.string().optional(),
    caption: z.string().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    href: z.string().optional(),
  }),
  z.object({
    type: z.literal("image-group"),
    images: z.array(
      z.object({ url: z.string(), alt: z.string().optional(), caption: z.string().optional() }),
    ),
    layout: z.enum(["grid", "carousel"]).optional(),
  }),
  z.object({
    type: z.literal("sources"),
    title: z.string().optional(),
    sources: z.array(sourceSchema),
  }),
  z.object({
    type: z.literal("file"),
    name: z.string(),
    mimeType: z.string(),
    size: z.number(),
    url: z.string().optional(),
    description: z.string().optional(),
  }),
  z.object({
    type: z.literal("card"),
    title: z.string(),
    body: z.string().optional(),
    image: z.string().optional(),
    actions: z
      .array(
        z.object({
          label: z.string(),
          href: z.string().optional(),
          action: z.string().optional(),
          variant: z.enum(["primary", "secondary"]).optional(),
        }),
      )
      .optional(),
  }),
  z.object({
    type: z.literal("form"),
    id: z.string().optional(),
    title: z.string().optional(),
    description: z.string().optional(),
    fields: z.array(formFieldSchema),
    submitLabel: z.string().optional(),
  }),
  z.object({
    type: z.literal("progress"),
    label: z.string(),
    value: z.number(),
    status: z.enum(["active", "complete", "error"]).optional(),
    detail: z.string().optional(),
  }),
  z.object({
    type: z.literal("search-results"),
    query: z.string(),
    results: z.array(
      z.object({
        title: z.string(),
        url: z.string(),
        snippet: z.string().optional(),
        source: z.string().optional(),
      }),
    ),
  }),
  z.object({
    type: z.literal("diagram"),
    syntax: z.enum(["mermaid", "svg"]),
    source: z.string(),
    title: z.string().optional(),
  }),
  z.object({
    type: z.literal("custom"),
    name: z.string(),
    props: z.record(z.string(), z.unknown()).optional(),
  }),
] as const;

export const richBlockSchema: z.ZodType<RichBlock> = z.lazy(() =>
  z.union([
    ...plainSchemas,
    z.object({
      type: z.literal("collapsible"),
      title: z.string(),
      blocks: z.array(richBlockSchema),
      defaultOpen: z.boolean().optional(),
    }),
    z.object({
      type: z.literal("tool-result"),
      name: z.string(),
      status: z.enum(["running", "success", "error"]),
      summary: z.string().optional(),
      blocks: z.array(richBlockSchema).optional(),
    }),
  ]),
) as unknown as z.ZodType<RichBlock>;

export interface RichContentDocument {
  version: 1;
  blocks: RichBlock[];
}

export interface ParseRichContentResult {
  blocks: RichBlock[];
  invalid: { index: number; error: string }[];
}

/** Parses untrusted provider output into safe blocks. */
export function parseRichContent(input: unknown): ParseRichContentResult {
  const blocks: RichBlock[] = [];
  const invalid: { index: number; error: string }[] = [];
  const raw = Array.isArray(input) ? input : [];

  raw.forEach((candidate, index) => {
    const result = richBlockSchema.safeParse(candidate);
    if (result.success) blocks.push(result.data);
    else invalid.push({ index, error: result.error.issues.map((i) => i.message).join("; ") });
  });

  return { blocks, invalid };
}

export function isRichBlock(value: unknown): value is RichBlock {
  return richBlockSchema.safeParse(value).success;
}
