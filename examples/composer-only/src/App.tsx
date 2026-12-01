import * as React from "react";
import { ChatComposer } from "@ai-experience/react/composer";
import { RichContent } from "@ai-experience/react/rich-content";
import type { RichBlock } from "@ai-experience/core/types";

const blocks: RichBlock[] = [
  {
    type: "markdown",
    markdown:
      "### Composer-only example\n\nNo shell, no chat engine. Import one component and theme it with CSS custom properties.",
  },
  {
    type: "card",
    title: "What this proves",
    body: "ChatComposer renders outside AIExperience, with attachments, tools and keyboard handling intact.",
    actions: [{ label: "Documentation", href: "https://example.com", variant: "primary" }],
  },
];

export function App() {
  const [sent, setSent] = React.useState<string[]>([]);
  return (
    <main
      style={{
        minHeight: "100dvh",
        background: "linear-gradient(160deg, #fdf6ec, #f5f7ff 60%)",
        color: "#241c15",
        fontFamily: "Georgia, 'Times New Roman', serif",
        padding: "64px 20px",
      }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <h1 style={{ fontSize: 40, lineHeight: 1.1, margin: 0 }}>A composer, not an app.</h1>
        <p style={{ fontSize: 18, opacity: 0.7, marginTop: 12 }}>
          This example imports exactly two components and supplies its own visual language.
        </p>
        <div
          style={{
            marginTop: 28,
            ["--ax-accent" as string]: "#7c3aed",
            ["--ax-content-width" as string]: "720px",
          }}
        >
          <ChatComposer
            onSubmit={({ text }) => setSent((prev) => [text, ...prev].slice(0, 3))}
            placeholder="Write something…"
          />
        </div>
        <ul style={{ marginTop: 16, fontSize: 14, opacity: 0.65 }}>
          {sent.map((text) => (
            <li key={text}>submitted: {text}</li>
          ))}
        </ul>
        <div style={{ marginTop: 36 }}>
          <RichContent blocks={blocks} />
        </div>
      </div>
    </main>
  );
}
