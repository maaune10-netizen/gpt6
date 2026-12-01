export interface RegistryFile {
  /** Path relative to the project root. */
  path: string;
  content: string;
  /** Skip if the file already exists. */
  skipIfExists?: boolean;
}

export interface RegistryEntry {
  name: string;
  title: string;
  description: string;
  packages: string[];
  files: RegistryFile[];
  /** Other registry entries pulled in automatically. */
  includes?: string[];
}

export const REGISTRY: RegistryEntry[] = [
  {
    name: "button",
    title: "Button",
    description: "Accessible button and icon button with variants and loading states.",
    packages: ["@ai-experience/primitives", "@ai-experience/tokens"],
    files: [
      {
        path: "src/ai-experience/button-example.tsx",
        skipIfExists: true,
        content: `import { Button, IconButton } from "@ai-experience/primitives";\nimport { Settings } from "lucide-react";\n\nexport function ButtonExample() {\n  return (\n    <div style={{ display: "flex", gap: 8 }}>\n      <Button variant="primary">Primary</Button>\n      <Button variant="secondary">Secondary</Button>\n      <IconButton label="Settings">\n        <Settings />\n      </IconButton>\n    </div>\n  );\n}\n`,
      },
    ],
  },
  {
    name: "composer",
    title: "Chat composer",
    description: "Standalone message composer with attachments, tools and dictation.",
    packages: ["@ai-experience/react", "@ai-experience/core"],
    files: [
      {
        path: "src/ai-experience/composer-example.tsx",
        skipIfExists: true,
        content: `import { ChatComposer } from "@ai-experience/react";\n\nexport function ComposerExample() {\n  return (\n    <ChatComposer\n      onSubmit={({ text, attachments, toolIds }) => {\n        console.log({ text, attachments, toolIds });\n      }}\n    />\n  );\n}\n`,
      },
    ],
  },
  {
    name: "projects",
    title: "Projects system",
    description: "Projects with instructions, files, colours and project-scoped chats.",
    packages: ["@ai-experience/react", "@ai-experience/core"],
    files: [
      {
        path: "src/ai-experience/projects-example.tsx",
        skipIfExists: true,
        content: `import { AIExperience } from "@ai-experience/react";\nimport type { ExperienceProviders } from "@ai-experience/core";\n\nexport function ProjectsExample({ providers }: { providers: ExperienceProviders }) {\n  return <AIExperience providers={providers} features={{ projects: true, images: false, apps: false, voice: false }} />;\n}\n`,
      },
    ],
  },
  {
    name: "context-menu",
    title: "Context menus",
    description: "Declarative three-dot and right-click menus with submenus.",
    packages: ["@ai-experience/react", "@ai-experience/core"],
    files: [
      {
        path: "src/ai-experience/menu-example.tsx",
        skipIfExists: true,
        content: `import { MenuRenderer, type MenuItem } from "@ai-experience/react";\nimport { Button } from "@ai-experience/primitives";\n\nconst items: MenuItem[] = [\n  { id: "rename", label: "Rename", icon: "pencil", onSelect: () => console.log("rename") },\n  { id: "delete", label: "Delete", icon: "trash", variant: "danger", onSelect: () => console.log("delete") },\n];\n\nexport function MenuExample() {\n  return (\n    <MenuRenderer items={items}>\n      <Button>Open menu</Button>\n    </MenuRenderer>\n  );\n}\n`,
      },
    ],
  },
  {
    name: "rich-renderer",
    title: "Rich content renderer",
    description: "Markdown, tables, charts, sources, cards, forms and custom blocks.",
    packages: ["@ai-experience/react", "@ai-experience/core"],
    files: [
      {
        path: "src/ai-experience/rich-example.tsx",
        skipIfExists: true,
        content: `import { RichContent } from "@ai-experience/react";\nimport type { RichBlock } from "@ai-experience/core";\n\nconst blocks: RichBlock[] = [\n  { type: "markdown", markdown: "**Hello** from a rich block." },\n  { type: "sources", sources: [{ id: "1", title: "Example", url: "https://example.com" }] },\n];\n\nexport function RichExample() {\n  return <RichContent blocks={blocks} />;\n}\n`,
      },
    ],
  },
  {
    name: "voice",
    title: "Voice experience",
    description: "Dictation, speech synthesis and realtime voice UI with provider interfaces.",
    packages: ["@ai-experience/react", "@ai-experience/core"],
    includes: ["composer"],
    files: [],
  },
  {
    name: "full",
    title: "Full experience",
    description: "The complete shell, chat, projects, images, apps, voice, search and settings.",
    packages: ["@ai-experience/react", "@ai-experience/core", "@ai-experience/adapters"],
    files: [
      {
        path: "src/ai-experience/AIExperienceApp.tsx",
        skipIfExists: true,
        content: `import { AIExperience } from "@ai-experience/react";\nimport { createDemoProvider, createLocalStoragePersistence } from "@ai-experience/adapters";\n\nexport function AIExperienceApp() {\n  return (\n    <AIExperience\n      providers={{\n        llm: createDemoProvider(),\n        persistence: createLocalStoragePersistence({ key: "ai-experience" }),\n      }}\n    />\n  );\n}\n`,
      },
    ],
  },
];

export function findEntry(name: string): RegistryEntry | undefined {
  return REGISTRY.find((entry) => entry.name === name);
}

export function resolveEntry(name: string): RegistryEntry[] {
  const entry = findEntry(name);
  if (!entry) return [];
  const dependencies = (entry.includes ?? []).flatMap((included) => resolveEntry(included));
  const seen = new Set<string>();
  return [...dependencies, entry].filter((candidate) => {
    if (seen.has(candidate.name)) return false;
    seen.add(candidate.name);
    return true;
  });
}
