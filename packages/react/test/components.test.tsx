import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider, TooltipProvider } from "@ai-experience/primitives";
import { cn } from "@ai-experience/primitives";
import { ChatComposer } from "../src/composer/composer";
import { ChatMessage } from "../src/chat/message";
import { RichContent } from "../src/rich/renderer";
import { MenuRenderer } from "../src/menus/menu-renderer";
import type { Message, RichBlock } from "@ai-experience/core";

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <TooltipProvider>{children}</TooltipProvider>
    </ToastProvider>
  );
}

describe("class merging", () => {
  it("keeps a text color when a custom font size follows it", () => {
    expect(cn("text-ax-accent-fg", "text-ax-base")).toContain("text-ax-accent-fg");
    expect(cn("text-ax-danger-fg", "text-ax-lg")).toContain("text-ax-danger-fg");
    expect(cn("text-ax-sm", "text-ax-lg")).not.toContain("text-ax-sm");
  });
});

describe("ChatComposer", () => {
  it("submits on Enter and keeps drafts on Shift+Enter", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Providers>
        <ChatComposer
          onSubmit={onSubmit}
          showTools={false}
          showDictation={false}
          showVoiceMode={false}
        />
      </Providers>,
    );
    const textbox = screen.getByRole("textbox", { name: "Message composer" });
    await user.type(textbox, "Hello");
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(textbox).toHaveValue("Hello\n");
    await user.clear(textbox);
    await user.type(textbox, "Ship it{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({
      text: "Ship it",
      toolIds: [],
      attachments: [],
    });
  });

  it("swaps send for stop while streaming", async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();
    render(
      <Providers>
        <ChatComposer
          onSubmit={vi.fn()}
          onStop={onStop}
          streaming
          showTools={false}
          showDictation={false}
          showVoiceMode={false}
        />
      </Providers>,
    );
    await user.click(screen.getByRole("button", { name: "Stop generating" }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("disables sending when empty", () => {
    render(
      <Providers>
        <ChatComposer
          onSubmit={vi.fn()}
          showTools={false}
          showDictation={false}
          showVoiceMode={false}
        />
      </Providers>,
    );
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  });
});

const assistantMessage: Message = {
  id: "m1",
  conversationId: "c1",
  role: "assistant",
  content: "### Answer\n\nSome **bold** text.\n\n```ts\nconst x = 1;\n```",
  status: "complete",
  parentId: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("ChatMessage", () => {
  it("renders markdown, code and actions", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    render(
      <Providers>
        <ChatMessage message={assistantMessage} onRegenerate={vi.fn()} />
      </Providers>,
    );
    expect(screen.getByText("Answer")).toBeInTheDocument();
    expect(screen.getByText("bold")).toBeInTheDocument();
    expect(screen.getByText(/const x = 1/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy response" }));
    expect(writeText).toHaveBeenCalledWith(assistantMessage.content);
  });

  it("shows an inline error with retry", () => {
    const failed = { ...assistantMessage, status: "error" as const, error: "boom", content: "" };
    render(
      <Providers>
        <ChatMessage message={failed} onRegenerate={vi.fn()} />
      </Providers>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Generation failed");
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("shows branch controls for regenerated responses", () => {
    const siblings = [assistantMessage, { ...assistantMessage, id: "m2" }];
    render(
      <Providers>
        <ChatMessage
          message={assistantMessage}
          branch={{ index: 0, total: 2, siblings }}
          onSelectBranch={vi.fn()}
        />
      </Providers>,
    );
    expect(screen.getByText("1/2")).toBeInTheDocument();
  });
});

describe("RichContent", () => {
  const blocks: RichBlock[] = [
    { type: "markdown", markdown: "Intro" },
    {
      type: "table",
      columns: [{ key: "a", label: "Alpha" }],
      rows: [{ a: "one" }],
      caption: "Rows",
    },
    { type: "sources", sources: [{ id: "1", title: "Example", url: "https://example.com" }] },
    { type: "chart", kind: "bar", series: [{ label: "A", value: 3 }], caption: "Chart caption" },
  ];

  it("renders each block type with accessible labels", () => {
    render(
      <Providers>
        <RichContent blocks={blocks} />
      </Providers>,
    );
    expect(screen.getByText("Intro")).toBeInTheDocument();
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Rows")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Example/ })).toHaveAttribute(
      "href",
      "https://example.com",
    );
    expect(screen.getByRole("img", { name: "Chart caption" })).toBeInTheDocument();
  });

  it("falls back safely for unknown custom blocks", () => {
    render(
      <Providers>
        <RichContent blocks={[{ type: "custom", name: "missing-widget" }]} />
      </Providers>,
    );
    expect(screen.getByText(/Unsupported block/)).toBeInTheDocument();
  });
});

describe("MenuRenderer", () => {
  it("runs menu actions", async () => {
    const user = userEvent.setup();
    const onRename = vi.fn();
    render(
      <Providers>
        <MenuRenderer
          items={[
            { id: "rename", label: "Rename", icon: "pencil", onSelect: onRename },
            { id: "delete", label: "Delete", icon: "trash", variant: "danger", onSelect: vi.fn() },
          ]}
        >
          <button type="button">Open</button>
        </MenuRenderer>
      </Providers>,
    );
    await user.click(screen.getByRole("button", { name: "Open" }));
    await waitFor(() =>
      expect(screen.getByRole("menuitem", { name: /Rename/ })).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("menuitem", { name: /Rename/ }));
    expect(onRename).toHaveBeenCalledTimes(1);
  });
});

describe("ChatComposer apps", () => {
  it("selects a connected app and includes it in the submit payload", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Providers>
        <ChatComposer
          onSubmit={onSubmit}
          apps={[
            {
              id: "calendar",
              name: "Calendar",
              description: "Schedule events",
              tools: ["calendar.create"],
            },
          ]}
          showDictation={false}
          showVoiceMode={false}
        />
      </Providers>,
    );
    await user.click(screen.getByRole("button", { name: "Add files and tools" }));
    await user.click(screen.getByRole("menuitem", { name: /Calendar/ }));
    await user.type(screen.getByRole("textbox", { name: "Message composer" }), "Book lunch{Enter}");
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ appIds: ["calendar"], text: "Book lunch" }),
    );
  });
});

describe("ChatComposer uploads", () => {
  const file = new File(["report"], "report.txt", { type: "text/plain" });

  it("aborts an in-flight upload when the attachment is removed", async () => {
    const user = userEvent.setup();
    let signal: AbortSignal | undefined;
    const upload = vi.fn(
      (
        _file: File | Blob,
        options?: { signal?: AbortSignal; onProgress?: (value: number) => void },
      ) => {
        signal = options?.signal;
        options?.onProgress?.(20);
        return new Promise<never>((_resolve, reject) => {
          options?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        });
      },
    );
    render(
      <Providers>
        <ChatComposer
          onSubmit={vi.fn()}
          storage={{ id: "test", upload, remove: vi.fn(), getUrl: vi.fn() }}
          showTools={false}
          showDictation={false}
          showVoiceMode={false}
        />
      </Providers>,
    );
    const input = screen.getByLabelText("Attach files", { selector: "input" });
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    fireEvent.change(input);
    await screen.findByText("report.txt");
    await user.click(screen.getByRole("button", { name: "Remove report.txt" }));
    await waitFor(() => expect(screen.queryByText("report.txt")).not.toBeInTheDocument());
    expect(signal?.aborted).toBe(true);
  });

  it("retries a failed upload and enables sending once it is ready", async () => {
    const user = userEvent.setup();
    const upload = vi.fn().mockRejectedValueOnce(new Error("Network down")).mockResolvedValueOnce({
      key: "files/report.txt",
      url: "blob:report",
      name: "report.txt",
      size: file.size,
      mimeType: file.type,
    });
    render(
      <Providers>
        <ChatComposer
          onSubmit={vi.fn()}
          storage={{ id: "test", upload, remove: vi.fn(), getUrl: vi.fn() }}
          showTools={false}
          showDictation={false}
          showVoiceMode={false}
        />
      </Providers>,
    );
    const input = screen.getByLabelText("Attach files", { selector: "input" });
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    fireEvent.change(input);
    expect(await screen.findByText("Network down", { selector: "p[role='alert']" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() =>
      expect(
        screen.queryByText("Network down", { selector: "p[role='alert']" }),
      ).not.toBeInTheDocument(),
    );
    expect(upload).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
  });
});
