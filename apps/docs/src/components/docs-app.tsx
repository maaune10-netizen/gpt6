"use client";

import * as React from "react";
import { ArrowRight, Check, Moon, Sun } from "lucide-react";
import {
  AIExperience,
  ChatComposer,
  ChatMessage,
  ExperienceProvider,
  MenuRenderer,
  RichContent,
  useEngineState,
  useExperience,
} from "@ai-experience/react";
import { visibleMessages } from "@ai-experience/core/branches";
import {
  Badge,
  Button,
  ButtonGroup,
  Checkbox,
  Dialog,
  Drawer,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  EmptyState,
  ErrorState,
  FileCard,
  Input,
  Label,
  Progress,
  RadioGroup,
  RadioGroupItem,
  SearchInput,
  SegmentedControl,
  Skeleton,
  Spinner,
  Switch,
  ToggleGroup,
  ToggleGroupItem,
  Textarea,
  ToastProvider,
  TooltipProvider,
  cn,
  useToast,
} from "@ai-experience/primitives";
import {
  createTestProvider,
  textEvents,
  type ModelDefinition,
  type RichBlock,
} from "@ai-experience/core";

const MODELS: ModelDefinition[] = [
  {
    id: "docs-model",
    name: "Docs model",
    description: "Deterministic provider used by the playground.",
  },
];

const NAV = [
  {
    title: "Getting started",
    items: [
      ["overview", "Overview"],
      ["install", "Installation"],
      ["providers", "Providers"],
    ],
  },
  {
    title: "Components",
    items: [
      ["button", "Button"],
      ["primitives", "Primitives"],
      ["composer", "Chat composer"],
      ["rich-content", "Rich content"],
      ["menus", "Context menus"],
      ["chat", "Chat UI"],
    ],
  },
  {
    title: "Systems",
    items: [
      ["engine", "Chat engine"],
      ["projects", "Projects"],
      ["voice", "Voice"],
      ["search", "Search"],
    ],
  },
  {
    title: "Playground",
    items: [
      ["theme", "Theme lab"],
      ["full", "Full experience"],
    ],
  },
] as const;

type Slug = (typeof NAV)[number]["items"][number][0];

function CodeSample({ code, language = "tsx" }: { code: string; language?: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <div className="my-3 overflow-hidden rounded-xl border border-ax-border bg-[#0d0d0d]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase text-white/50">{language}</span>
        <button
          type="button"
          className="text-[11px] text-white/60 hover:text-white"
          onClick={() => {
            void navigator.clipboard.writeText(code);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1400);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="ax-scrollbar overflow-x-auto p-3 text-[12px] leading-6 text-white/90">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <h2 className="text-ax-xl font-semibold">{title}</h2>
      {description ? <p className="mt-1 text-ax-base text-ax-muted">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Example({
  title,
  children,
  surface = true,
}: {
  title: string;
  children: React.ReactNode;
  surface?: boolean;
}) {
  return (
    <div className="mb-4">
      <p className="mb-1.5 text-ax-sm font-medium text-ax-muted">{title}</p>
      <div className={cn("rounded-xl p-4", surface && "border border-ax-border bg-ax-bg")}>
        {children}
      </div>
    </div>
  );
}

const RICH_BLOCKS: RichBlock[] = [
  {
    type: "markdown",
    markdown:
      "### Structured answer\n\nMarkdown, **tables**, `code`, math ($E = mc^2$) and blocks render together.",
  },
  {
    type: "table",
    columns: [
      { key: "layer", label: "Layer", align: "left" },
      { key: "owns", label: "Owns" },
      { key: "pkg", label: "Package" },
    ],
    rows: [
      { layer: "Tokens", owns: "Colors, spacing, motion", pkg: "@ai-experience/tokens" },
      { layer: "Core", owns: "Engines and providers", pkg: "@ai-experience/core" },
      { layer: "React", owns: "Experience components", pkg: "@ai-experience/react" },
    ],
  },
  {
    type: "chart",
    kind: "bar",
    series: [
      { label: "Components", value: 24 },
      { label: "Engines", value: 8 },
      { label: "Providers", value: 6 },
    ],
    caption: "Library surface by category",
  },
  {
    type: "sources",
    sources: [
      { id: "s1", title: "Rich Content Protocol", url: "https://example.com/rcp" },
      { id: "s2", title: "Provider guide", url: "https://example.com/providers" },
    ],
  },
  {
    type: "card",
    title: "Try the composer",
    body: "Every block is a component. Register custom blocks with the components prop.",
    actions: [{ label: "Open composer", action: "open-composer", variant: "primary" }],
  },
  {
    type: "progress",
    label: "Generating",
    value: 62,
    status: "active",
    detail: "Streaming partial content is supported.",
  },
  {
    type: "collapsible",
    title: "Show raw block",
    blocks: [{ type: "code", language: "json", code: '{ "type": "collapsible", "blocks": [] }' }],
  },
];

function ComposerDemo() {
  const experience = useExperience();
  const chat = useEngineState(experience.chat);
  const conversation = chat.activeId ? chat.conversations[chat.activeId] : undefined;
  const messages = conversation ? visibleMessages(conversation) : [];
  const [log, setLog] = React.useState<string[]>([]);
  return (
    <div>
      <div className="mx-auto max-w-[640px]">
        <ChatComposer
          onSubmit={async (payload) => {
            setLog((prev) => [`sent: ${payload.text}`, ...prev].slice(0, 3));
            await experience.chat.send({ text: payload.text });
          }}
          streaming={Boolean(chat.activeId && chat.streaming[chat.activeId])}
          onStop={() => experience.chat.stop()}
          placeholder="Try the composer…"
        />
      </div>
      {log.length ? (
        <ul className="mx-auto mt-3 max-w-[640px] space-y-1 text-ax-sm text-ax-muted">
          {log.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
      ) : null}
      <div className="mx-auto mt-4 max-w-[640px] rounded-xl border border-ax-border">
        {messages.length === 0 ? (
          <p className="p-4 text-ax-sm text-ax-muted">
            Messages from the engine render here, using ChatMessage.
          </p>
        ) : (
          messages.map((message) => <ChatMessage key={message.id} message={message} />)
        )}
      </div>
    </div>
  );
}

function ThemeLab() {
  const [colors, setColors] = React.useState({ accent: "#2563eb", bg: "#ffffff", fg: "#171717" });
  const [radius, setRadius] = React.useState(12);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-3">
        {(["accent", "bg", "fg"] as const).map((key) => (
          <label
            key={key}
            className="flex items-center justify-between gap-3 rounded-lg border border-ax-border px-3 py-2"
          >
            <span className="text-ax-sm capitalize">{key}</span>
            <input
              type="color"
              value={colors[key]}
              onChange={(event) => setColors((prev) => ({ ...prev, [key]: event.target.value }))}
              aria-label={`${key} color`}
              className="h-7 w-12 rounded border border-ax-border bg-transparent"
            />
          </label>
        ))}
        <label className="flex items-center justify-between gap-3 rounded-lg border border-ax-border px-3 py-2">
          <span className="text-ax-sm">Radius ({radius}px)</span>
          <input
            type="range"
            min={0}
            max={28}
            value={radius}
            onChange={(event) => setRadius(Number(event.target.value))}
            aria-label="Radius"
          />
        </label>
        <p className="text-[11px] text-ax-muted">
          Components read CSS custom properties, so theme overrides need no rebuild.
        </p>
      </div>
      <div
        className="rounded-xl border border-ax-border p-5"
        style={{
          ["--ax-accent" as string]: colors.accent,
          ["--ax-accent-fg" as string]: "#ffffff",
          ["--ax-bg" as string]: colors.bg,
          ["--ax-fg" as string]: colors.fg,
          ["--ax-surface" as string]: colors.bg,
          ["--ax-radius-md" as string]: `${radius}px`,
          background: "var(--ax-bg)",
          color: "var(--ax-fg)",
        }}
      >
        <p className="text-ax-lg font-semibold">Live preview</p>
        <p className="mt-1 text-ax-sm opacity-70">Buttons and panels use the overridden tokens.</p>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            className="px-3 py-2 text-sm font-medium text-white"
            style={{ background: "var(--ax-accent)", borderRadius: `${radius}px` }}
          >
            Primary
          </button>
          <button
            type="button"
            className="px-3 py-2 text-sm"
            style={{
              border: "1px solid var(--ax-border)",
              borderRadius: `${radius}px`,
              color: "var(--ax-fg)",
            }}
          >
            Secondary
          </button>
        </div>
        <div
          className="mt-4 rounded-lg border p-3 text-sm"
          style={{ borderColor: "var(--ax-border)", borderRadius: `${radius}px` }}
        >
          Panel content inherits the same surface.
        </div>
      </div>
    </div>
  );
}

const MENU_ITEMS = [
  { id: "rename", label: "Rename", icon: "pencil", onSelect: () => undefined },
  { id: "share", label: "Share", icon: "share", onSelect: () => undefined },
  { id: "pin", label: "Pin", icon: "pin", onSelect: () => undefined },
  {
    id: "move",
    label: "Move to project",
    icon: "folder-input",
    submenu: [
      { id: "p1", label: "Launch plan", onSelect: () => undefined },
      { id: "p2", label: "Research", onSelect: () => undefined },
    ],
  },
  {
    id: "delete",
    label: "Delete",
    icon: "trash",
    variant: "danger" as const,
    separatorBefore: true,
    onSelect: () => undefined,
  },
];

function PrimitivesGallery() {
  const { toast } = useToast();
  const [checked, setChecked] = React.useState(true);
  const [radio, setRadio] = React.useState("balanced");
  const [enabled, setEnabled] = React.useState(true);
  const [progress, setProgress] = React.useState(40);
  const [failed, setFailed] = React.useState(true);
  const [rtl, setRtl] = React.useState(false);
  const [segment, setSegment] = React.useState("grid");
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  return (
    <div>
      <h1 className="text-ax-2xl font-semibold">Primitives</h1>
      <p className="mt-1 text-ax-base text-ax-muted">
        The visual layer every system composes. Each control below is live.
      </p>

      <Section title="Button" description="Variants, sizes, loading and disabled.">
        <Example title="Variants">
          <div className="flex flex-wrap gap-2">
            {(["primary", "secondary", "outline", "ghost", "danger", "link"] as const).map(
              (variant) => (
                <Button key={variant} variant={variant}>
                  {variant}
                </Button>
              ),
            )}
          </div>
        </Example>
        <Example title="Sizes and states">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </div>
        </Example>
      </Section>

      <Section title="Inputs" description="Text, textarea, checkbox, radio, switch.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="docs-input">Input</Label>
            <Input id="docs-input" placeholder="Type here…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="docs-search">Search input</Label>
            <SearchInput placeholder="Search…" aria-label="Search components" />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="docs-textarea">Textarea</Label>
            <Textarea id="docs-textarea" placeholder="Longer text…" rows={3} />
          </div>
          <label className="flex items-center gap-2 text-ax-sm">
            <Checkbox checked={checked} onCheckedChange={(value) => setChecked(value === true)} />
            Checkbox ({checked ? "checked" : "unchecked"})
          </label>
          <label className="flex items-center gap-2 text-ax-sm">
            <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Enable feature" />
            Switch ({enabled ? "on" : "off"})
          </label>
          <div className="md:col-span-2">
            <p className="mb-2 text-ax-sm font-medium">Radio group</p>
            <RadioGroup value={radio} onValueChange={setRadio} className="flex gap-4">
              {["fast", "balanced", "thorough"].map((value) => (
                <label key={value} className="flex items-center gap-2 text-ax-sm capitalize">
                  <RadioGroupItem value={value} />
                  {value}
                </label>
              ))}
            </RadioGroup>
          </div>
        </div>
      </Section>

      <Section
        title="Grouping & overlays"
        description="Button groups, segmented controls and drawers."
      >
        <Example title="Grouped controls">
          <div className="flex flex-wrap items-center gap-4">
            <ButtonGroup>
              <Button variant="secondary">Day</Button>
              <Button variant="secondary">Week</Button>
              <Button variant="secondary">Month</Button>
            </ButtonGroup>
            <SegmentedControl
              ariaLabel="Layout"
              value={segment}
              onValueChange={setSegment}
              options={[
                { value: "grid", label: "Grid" },
                { value: "list", label: "List" },
              ]}
            />
            <ToggleGroup type="multiple" defaultValue={["bold"]} aria-label="Formatting">
              <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
              <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
            </ToggleGroup>
            <Button variant="outline" onClick={() => setDrawerOpen(true)}>
              Open drawer
            </Button>
          </div>
          <p className="mt-2 text-ax-sm text-ax-muted">Layout: {segment}</p>
          <Drawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            title="Filters"
            description="A reusable edge drawer built on the dialog primitive."
            footer={<Button onClick={() => setDrawerOpen(false)}>Apply</Button>}
          >
            <p className="text-ax-base">Drawer content scrolls independently from the page.</p>
          </Drawer>
        </Example>
      </Section>

      <Section title="Feedback" description="Badges, spinners, skeletons, progress, toasts.">
        <Example title="Inline">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Default</Badge>
            <Badge variant="accent">Accent</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="danger">Danger</Badge>
            <Spinner label="Loading example" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Progress value={progress} className="w-40" />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setProgress((value) => (value >= 100 ? 0 : value + 20))}
            >
              {progress}%
            </Button>
            <Button
              size="sm"
              onClick={() =>
                toast({
                  title: "Saved",
                  description: "Toast from the playground",
                  variant: "success",
                })
              }
            >
              Show toast
            </Button>
          </div>
        </Example>
      </Section>

      <Section title="Overlays" description="Dialog with focus trap and escape handling.">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary">Open dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Example dialog</DialogTitle>
              <DialogDescription>
                Radix manages focus, aria attributes and escape. Content is projected into a portal.
              </DialogDescription>
            </DialogHeader>
            <p className="text-ax-sm text-ax-muted">Try Tab, Shift+Tab and Escape.</p>
          </DialogContent>
        </Dialog>
      </Section>

      <Section title="States" description="Empty, error and file cards.">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-ax-border">
            <EmptyState title="Nothing here" description="Empty state with a next action." />
          </div>
          <div className="rounded-xl border border-ax-border p-3">
            {failed ? (
              <ErrorState
                title="Could not load"
                description="Retry toggles this state."
                onRetry={() => setFailed(false)}
              />
            ) : (
              <Button variant="secondary" onClick={() => setFailed(true)}>
                Show error
              </Button>
            )}
          </div>
          <div className="rounded-xl border border-ax-border p-3">
            <FileCard name="brief.pdf" mimeType="application/pdf" size={148_000} />
          </div>
        </div>
      </Section>

      <Section title="RTL" description="Logical properties mirror the layout.">
        <div className="mb-2 flex items-center gap-2">
          <Switch checked={rtl} onCheckedChange={setRtl} aria-label="Preview RTL" />
          <span className="text-ax-sm">Preview RTL</span>
        </div>
        <div dir={rtl ? "rtl" : "ltr"} className="rounded-xl border border-ax-border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary">Primary</Button>
            <Input placeholder="اسم" aria-label="RTL input" className="w-40" />
            <Badge variant="success">تم</Badge>
          </div>
        </div>
      </Section>
    </div>
  );
}

export function DocsApp() {
  const [slug, setSlug] = React.useState<Slug>("overview");
  const [dark, setDark] = React.useState(true);
  const [query, setQuery] = React.useState("");
  const [fullExperience, setFullExperience] = React.useState(false);

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const config = React.useMemo(
    () => ({
      providers: {
        llm: createTestProvider({
          scripts: [
            {
              events: textEvents(
                "Live response from the docs provider.\n\n- Streaming works\n- Rich blocks render\n- Composer resets after send",
              ),
            },
          ],
        }),
      },
      models: MODELS,
    }),
    [],
  );

  return (
    <ToastProvider>
      <TooltipProvider>
        <ExperienceProvider config={config} theme={dark ? "dark" : "light"}>
          <div className="flex min-h-dvh bg-ax-bg text-ax-fg">
            <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 overflow-y-auto border-e border-ax-border bg-ax-surface p-4 md:block">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-ax-base font-semibold">AI Experience</p>
                  <p className="text-[11px] text-ax-muted">Docs & playground · v0.1</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Toggle theme"
                  onClick={() => setDark((value) => !value)}
                >
                  {dark ? <Sun /> : <Moon />}
                </Button>
              </div>
              <div className="mb-4">
                <SearchInput
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onClear={() => setQuery("")}
                  placeholder="Filter docs"
                  aria-label="Filter documentation"
                  className="h-9"
                />
              </div>
              {NAV.map((group) => {
                const items = group.items.filter(([, label]) =>
                  label.toLowerCase().includes(query.toLowerCase()),
                );
                if (!items.length) return null;
                return (
                  <div key={group.title} className="mb-5">
                    <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-ax-muted">
                      {group.title}
                    </p>
                    <ul className="space-y-0.5">
                      {items.map(([id, label]) => (
                        <li key={id}>
                          <button
                            type="button"
                            onClick={() => setSlug(id)}
                            className={cn(
                              "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-start text-ax-base hover:bg-ax-surface-hover",
                              slug === id && "bg-ax-surface-active font-medium",
                            )}
                          >
                            {label}
                            {slug === id ? <ArrowRight className="size-3.5 text-ax-muted" /> : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </aside>

            <main className="ax-scrollbar min-w-0 flex-1 overflow-y-auto p-5 md:p-10">
              <div className="mx-auto max-w-4xl">
                {slug === "overview" ? (
                  <>
                    <h1 className="text-ax-3xl font-semibold">AI Experience</h1>
                    <p className="mt-2 max-w-2xl text-ax-lg text-ax-muted">
                      A reusable library for building AI interfaces: design tokens, headless
                      engines, providers and composed experience components. Build once, reuse
                      everywhere.
                    </p>
                    <div className="mt-6 grid gap-3 sm:grid-cols-3">
                      {[
                        [
                          "Headless engines",
                          "Chat, projects, tools, search and voice without UI coupling.",
                        ],
                        ["Composable UI", "Import the full experience or a single composer."],
                        ["Provider agnostic", "Swap models, storage, images and speech."],
                      ].map(([title, body]) => (
                        <div key={title} className="rounded-xl border border-ax-border p-3">
                          <p className="text-ax-base font-medium">{title}</p>
                          <p className="mt-1 text-ax-sm text-ax-muted">{body}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-8">
                      <Section title="Full experience" description="One component, every system.">
                        <CodeSample
                          code={`import { AIExperience } from "@ai-experience/react";

<AIExperience
  providers={{ llm, persistence }}
  theme="system"
  features={{ projects: true, images: true, apps: true, voice: true }}
/>`}
                        />
                      </Section>
                    </div>
                  </>
                ) : null}

                {slug === "install" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Installation</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Workspace packages are published as ESM with full types.
                    </p>
                    <Section title="Package install">
                      <CodeSample
                        language="bash"
                        code={`pnpm add @ai-experience/react @ai-experience/core\n\n# styles once, at the app root\nimport "@ai-experience/react/styles.css";`}
                      />
                    </Section>
                    <Section title="CLI">
                      <CodeSample
                        language="bash"
                        code={`npx ai-experience init\nnpx ai-experience add composer\nnpx ai-experience add full`}
                      />
                      <p className="text-ax-sm text-ax-muted">
                        The CLI writes configuration and installs the packages a component needs. It
                        never copies demo application code.
                      </p>
                    </Section>
                  </>
                ) : null}

                {slug === "providers" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Providers</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Four layers, each replaceable: tokens → engines → components → providers.
                    </p>
                    <Section title="LLM streaming contract">
                      <CodeSample
                        code={`interface LLMProvider {\n  id: string;\n  stream(request: LLMRequest): AsyncIterable<LLMEvent>;\n}\n\n// events: delta, reasoning, tool-call, sources, rich, usage, done, error`}
                      />
                    </Section>
                    <Section title="Included adapters">
                      <ul className="space-y-1.5 text-ax-base">
                        {[
                          "createDemoProvider — deterministic offline provider (clearly labelled demo).",
                          "createOpenAICompatibleProvider — SSE streaming from any compatible gateway.",
                          "createLocalStoragePersistence — SSR-safe persistence with cross-tab events.",
                          "createBrowserSTT / createBrowserTTS — Web Speech API adapters.",
                          "createDemoImageProvider — offline SVG renderer for visual tests.",
                        ].map((item) => (
                          <li key={item} className="flex gap-2">
                            <Check className="mt-1 size-4 shrink-0 text-ax-success" /> {item}
                          </li>
                        ))}
                      </ul>
                    </Section>
                  </>
                ) : null}

                {slug === "button" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Button</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Variants, sizes, loading and disabled states.
                    </p>
                    <Example title="Variants">
                      <div className="flex flex-wrap gap-2">
                        <Button variant="primary">Primary</Button>
                        <Button variant="secondary">Secondary</Button>
                        <Button variant="outline">Outline</Button>
                        <Button variant="ghost">Ghost</Button>
                        <Button variant="danger">Danger</Button>
                        <Button variant="link">Link</Button>
                      </div>
                    </Example>
                    <Example title="Sizes & states">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm">Small</Button>
                        <Button size="md">Medium</Button>
                        <Button size="lg">Large</Button>
                        <Button loading>Loading</Button>
                        <Button disabled>Disabled</Button>
                      </div>
                    </Example>
                    <Section title="Install">
                      <CodeSample language="bash" code="npx ai-experience add button" />
                    </Section>
                  </>
                ) : null}

                {slug === "primitives" ? <PrimitivesGallery /> : null}

                {slug === "composer" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Chat composer</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Standalone composer with auto-resize, attachments, tools, dictation and
                      drafts.
                    </p>
                    <Example title="Live">
                      <ComposerDemo />
                    </Example>
                    <Section title="Usage">
                      <CodeSample
                        code={`import { ChatComposer } from "@ai-experience/react";\n\n<ChatComposer\n  onSubmit={({ text, attachments, toolIds }) => send({ text, attachments, toolIds })}\n  streaming={streaming}\n  onStop={stop}\n/>`}
                      />
                    </Section>
                    <Section title="Props">
                      <table className="w-full text-ax-sm">
                        <thead>
                          <tr className="border-b border-ax-border text-start">
                            <th className="py-1.5 text-start">Prop</th>
                            <th className="text-start">Type</th>
                            <th className="text-start">Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            [
                              "onSubmit",
                              "(payload) => void",
                              "Receives text, ready attachments and selected tool ids.",
                            ],
                            ["value / onChange", "string", "Optional controlled text."],
                            [
                              "attachments",
                              "Attachment[]",
                              "Controlled attachments with upload progress.",
                            ],
                            ["streaming / onStop", "boolean / () => void", "Swaps send for stop."],
                            ["showTools", "boolean", "Renders the registry-driven plus menu."],
                          ].map(([prop, type, notes]) => (
                            <tr key={prop} className="border-b border-ax-border">
                              <td className="py-1.5 font-mono text-[12px]">{prop}</td>
                              <td className="font-mono text-[12px] text-ax-muted">{type}</td>
                              <td>{notes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </Section>
                  </>
                ) : null}

                {slug === "rich-content" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Rich content</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      The Rich Content Protocol renders validated blocks; raw HTML is never
                      executed.
                    </p>
                    <Example title="Blocks">
                      <RichContent blocks={RICH_BLOCKS} />
                    </Example>
                    <Section title="Protocol">
                      <CodeSample
                        code={`const blocks: RichBlock[] = [\n  { type: "table", columns: [], rows: [] },\n  { type: "sources", sources: [] },\n  { type: "custom", name: "my-widget", props: {} },\n];`}
                      />
                    </Section>
                  </>
                ) : null}

                {slug === "menus" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Context menus</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      One declarative model drives three-dot menus, right-click menus and nested
                      actions.
                    </p>
                    <Example title="Three-dot menu">
                      <MenuRenderer items={MENU_ITEMS}>
                        <Button variant="secondary">Open menu</Button>
                      </MenuRenderer>
                    </Example>
                    <Section title="Accordion menu items">
                      <CodeSample
                        code={`const items: MenuItem[] = [\n  { id: "rename", label: "Rename", icon: "pencil", onSelect: rename },\n  { id: "delete", label: "Delete", variant: "danger", onSelect: remove },\n];`}
                      />
                    </Section>
                  </>
                ) : null}

                {slug === "chat" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Chat UI</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Message tree with branches, regeneration, edit and feedback, rendered from
                      engine state.
                    </p>
                    <ul className="mt-4 space-y-1.5 text-ax-base">
                      {[
                        "Branch navigation exposes sibling responses.",
                        "Streaming updates preserve partial content on stop.",
                        "Errors render inline with retry.",
                        "Feedback persists through the persistence adapter.",
                      ].map((item) => (
                        <li key={item} className="flex gap-2">
                          <Check className="mt-1 size-4 shrink-0 text-ax-success" /> {item}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}

                {slug === "engine" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Chat engine</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Framework-agnostic, observable and abortable.
                    </p>
                    <CodeSample
                      code={`const engine = createChatEngine({ provider, tools, models });\nconst off = engine.subscribe((state) => render(state));\nawait engine.send({ text: "Hello" });\nengine.stop();\nawait engine.regenerate(messageId);\nengine.selectBranch(conversationId, siblingId);`}
                    />
                  </>
                ) : null}

                {slug === "projects" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Projects</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Projects carry instructions, files and colour into every chat in the project.
                    </p>
                    <CodeSample
                      code={`const project = experience.projects.create({ name: "Launch plan", color: "#8b5cf6" });\nexperience.chat.moveToProject(conversationId, project.id);\n// instructions + files are injected by buildContextMessages()`}
                    />
                  </>
                ) : null}

                {slug === "voice" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Voice</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Engine state machine: idle → connecting → listening → thinking → speaking,
                      with interrupt.
                    </p>
                    <CodeSample
                      code={`const voice = new VoiceEngine({ stt, tts, realtime });\nvoice.startDictation();\nvoice.speak(text);\nvoice.interrupt();`}
                    />
                    <p className="mt-3 rounded-lg border border-ax-border bg-ax-surface p-3 text-ax-sm text-ax-muted">
                      Without providers, mic and voice buttons surface an explicit “not configured”
                      toast instead of pretending to record.
                    </p>
                  </>
                ) : null}

                {slug === "search" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Search</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Local provider ranks title matches above content, returns snippets and
                      supports archived filters.
                    </p>
                    <CodeSample
                      code={`const hits = await search.search({ text: "tokens", limit: 10 });\n// { conversationId, title, snippet, score, updatedAt }`}
                    />
                  </>
                ) : null}

                {slug === "theme" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Theme lab</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      Override tokens live. Production consumers pass the same values through the
                      theme prop.
                    </p>
                    <ThemeLab />
                    <Section title="Custom theme">
                      <CodeSample
                        code={`<AIExperience\n  providers={{ llm }}\n  theme={{ colors: { accent: "#2563eb", bg: "#ffffff" }, radius: "12px" }}\n/>`}
                      />
                    </Section>
                  </>
                ) : null}

                {slug === "full" ? (
                  <>
                    <h1 className="text-ax-2xl font-semibold">Full experience</h1>
                    <p className="mt-1 text-ax-base text-ax-muted">
                      The same library used by the demo application. Launch it in place or open the
                      dedicated demo.
                    </p>
                    <div className="mt-4 flex gap-2">
                      <Button variant="primary" onClick={() => setFullExperience(true)}>
                        Launch here
                      </Button>
                      <Button variant="secondary" asChild>
                        <a href="http://127.0.0.1:3188" target="_blank" rel="noreferrer">
                          Open demo app
                        </a>
                      </Button>
                    </div>
                    {fullExperience ? (
                      <div className="mt-4 h-[70vh] overflow-hidden rounded-xl border border-ax-border">
                        <FullExperienceEmbed />
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            </main>
          </div>
        </ExperienceProvider>
      </TooltipProvider>
    </ToastProvider>
  );
}

function FullExperienceEmbed() {
  const config = React.useMemo(
    () => ({
      providers: {
        llm: createTestProvider({
          scripts: [{ events: textEvents("Embedded experience is live.") }],
        }),
      },
      models: MODELS,
    }),
    [],
  );
  return (
    <div className="h-full">
      <AIExperience providers={config.providers} models={MODELS} theme="dark" />
    </div>
  );
}
