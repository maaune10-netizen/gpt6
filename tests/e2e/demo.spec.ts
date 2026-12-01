import { expect, test } from "@playwright/test";

test("new chat streams a response and updates the URL", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "What can I help with?" })).toBeVisible();
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Show me a table of the design layers");
  await composer.press("Enter");
  await expect(page.getByText("Here is a concise answer.")).toBeVisible();
  await expect(page).toHaveURL(/\/c\/conv_/);
  await expect(page.getByText("Tokens", { exact: true })).toBeVisible();
});

test("creates a project and restores it after reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Launch plan");
  await page.getByLabel("Description").fill("Grouped launch work");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/\/projects\/proj_/);
  await expect(page.getByRole("heading", { name: "Launch plan" })).toBeVisible();
  await page.locator('input[type="file"][aria-label="Add project files"]').setInputFiles({
    name: "brief.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("project brief"),
  });
  await expect(page.getByText("brief.txt")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const stored = JSON.parse(window.localStorage.getItem("ai-experience-demo:v1") ?? "{}") as {
          projects?: Record<string, { files?: { content?: string }[] }>;
        };
        return stored.projects ? Object.values(stored.projects)[0]?.files?.[0]?.content : undefined;
      }),
    )
    .toBe("project brief");
  await page.getByRole("button", { name: "File options for brief.txt" }).click();
  await page.getByRole("menuitem", { name: "Remove from project" }).click();
  await expect(page.getByText("No files yet")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Launch plan" })).toBeVisible();
  await page.getByRole("button", { name: "All projects" }).click();
  await expect(
    page.getByRole("main").getByRole("button", { name: "Launch plan", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Search chats and commands" }).fill("Launch plan");
  await expect(page.getByRole("option", { name: /Launch plan/ })).toBeVisible();
  await page.getByRole("option", { name: /Launch plan/ }).click();
  await expect(page).toHaveURL(/\/projects\/proj_/);
});

test("switches theme and persists it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /You/ }).click();
  await page.getByRole("menuitem", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("radio", { name: "dark" }).check();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("search finds conversations", async ({ page }) => {
  await page.goto("/");
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Quarterly roadmap planning notes");
  await composer.press("Enter");
  await expect(page.getByText("Here is a concise answer.")).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByRole("textbox", { name: "Search chats and commands" }).fill("roadmap");
  await expect(page.getByRole("option").first()).toContainText("Quarterly roadmap");
});

test("tool selection runs a tool and feeds the result back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add files and tools" }).click();
  await page.getByRole("menuitem", { name: /Web search/ }).click();
  await page.keyboard.press("Escape");
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Search the web for design tokens");
  await composer.press("Enter");
  await expect(page.getByText(/I ran/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/web_search/).first()).toBeVisible();
  await expect(page.getByText(/tool result/i)).toBeVisible();
});

test("images page accepts references, generates and deletes via the menu", async ({ page }) => {
  await page.goto("/images");
  await page.getByLabel("Reference images").setInputFiles({
    name: "reference.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    ),
  });
  await expect(page.getByRole("img", { name: "reference.png" })).toBeVisible();
  await page
    .getByPlaceholder("A cinematic photo of a lighthouse at dusk")
    .fill("A calm ocean at sunrise");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByRole("img", { name: /A calm ocean at sunrise/ }).first()).toBeVisible({
    timeout: 20_000,
  });
  await page.getByRole("button", { name: /Options for A calm ocean at sunrise/ }).click();
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No images yet")).toBeVisible();
});

test("share link opens a read-only conversation", async ({ page }) => {
  await page.goto("/");
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Share this conversation");
  await composer.press("Enter");
  await expect(page.getByText("Here is a concise answer.")).toBeVisible();
  await page.getByRole("button", { name: "Share conversation" }).click();
  await expect(page.getByText("Share link copied", { exact: true })).toBeVisible();
  const token = await page.evaluate(() => {
    const shares = JSON.parse(
      window.localStorage.getItem("ai-experience-demo:shares") ?? "{}",
    ) as Record<string, unknown>;
    return Object.keys(shares)[0];
  });
  expect(token).toBeTruthy();
  await page.goto(`/share/${token}`);
  await expect(page.getByText("Shared · read-only")).toBeVisible();
  await expect(
    page.getByRole("log", { name: "Shared conversation" }).getByText("Share this conversation"),
  ).toBeVisible();
});

test("archives, lists and restores a conversation", async ({ page }) => {
  await page.goto("/");
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Archive this chat");
  await composer.press("Enter");
  await expect(page.getByText("Here is a concise answer.")).toBeVisible();

  await page.getByRole("button", { name: "More options for Archive this chat" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await page.goto("/archived");
  await expect(page.getByRole("heading", { name: "Archived chats" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Archive this chat", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Restore Archive this chat" }).click();
  await expect(page.getByText("No archived chats")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Archive this chat", exact: true })).toBeVisible();
});

test("memory can be added, injected scope toggled and removed", async ({ page }) => {
  await page.goto("/settings/personalization");
  await page.getByRole("switch", { name: "Enable memory" }).click();
  await page.getByRole("textbox", { name: "New memory" }).fill("Prefers concise answers");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Prefers concise answers")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Prefers concise answers")).toBeVisible();
  await page.getByRole("button", { name: "Forget Prefers concise answers" }).click();
  await expect(page.getByText("No memories yet.")).toBeVisible();
});

test("second tab sees conversations and cross-tab archive updates", async ({ page, context }) => {
  await page.goto("/");
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Cross tab chat");
  await composer.press("Enter");
  await expect(page.getByText("Here is a concise answer.")).toBeVisible();

  const second = await context.newPage();
  await second.goto("/");
  await expect(second.getByRole("button", { name: "Cross tab chat", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "More options for Cross tab chat" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(second.getByRole("button", { name: "Cross tab chat", exact: true })).toBeHidden({
    timeout: 10_000,
  });
  await second.reload();
  await expect(second.getByRole("button", { name: "Cross tab chat", exact: true })).toHaveCount(0);
});

test("security exports data and subscription never fakes billing", async ({ page }) => {
  await page.goto("/settings/security");
  await expect(page.getByRole("heading", { name: "Security" })).toBeVisible();
  await expect(page.getByText("Current session")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("ai-experience-data.json");

  await page.goto("/settings/subscription");
  await expect(page.getByRole("heading", { name: "Subscription" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Upgrade" })).toBeDisabled();
});

test("composer attaches a file through session storage", async ({ page }) => {
  await page.goto("/");
  await page.locator('input[type="file"][aria-label="Attach files"]').setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello attachment"),
  });
  await expect(page.getByText("notes.txt")).toBeVisible();
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Summarize this file");
  await composer.press("Enter");
  const log = page.getByRole("log", { name: "Conversation" });
  await expect(log.getByText("Summarize this file")).toBeVisible();
  await expect(log.getByText("notes.txt")).toBeVisible();
});

test("temporary chats are ephemeral and stay out of history", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New chat options" }).click();
  await page.getByRole("menuitem", { name: "Temporary chat" }).click();
  await expect(page.getByText("Temporary", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Share conversation" })).toHaveCount(0);
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Temporary secret");
  await composer.press("Enter");
  const log = page.getByRole("log", { name: "Conversation" });
  await expect(log.getByText("Temporary secret")).toBeVisible();
  await expect(page.locator("aside").getByText("Temporary secret")).toHaveCount(0);
  const url = page.url();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(page.getByText("Temporary secret")).toHaveCount(0);
});

test("long transcripts defer offscreen rendering", async ({ page }) => {
  await page.addInitScript(() => {
    const messages = Array.from({ length: 800 }, (_, index) => ({
      id: `msg_${index}`,
      conversationId: "conv_scale",
      role: index % 2 === 0 ? "user" : "assistant",
      content: `Message ${index}: a compact line used to validate long transcripts.`,
      status: "complete",
      parentId: index === 0 ? null : `msg_${index - 1}`,
      createdAt: new Date(2026, 0, 1, 0, 0, index).toISOString(),
      updatedAt: new Date(2026, 0, 1, 0, 0, index).toISOString(),
    }));
    window.localStorage.setItem(
      "ai-experience-demo:v1",
      JSON.stringify({
        version: 1,
        conversations: {
          conv_scale: {
            id: "conv_scale",
            title: "Scale test",
            createdAt: messages[0].createdAt,
            updatedAt: messages.at(-1).updatedAt,
            messages,
            activeLeafId: "msg_799",
          },
        },
        conversationOrder: ["conv_scale"],
        projects: {},
        projectOrder: [],
        images: [],
      }),
    );
  });
  await page.goto("/c/conv_scale");
  const log = page.getByRole("log", { name: "Conversation" });
  await expect(log.getByText("Message 0:", { exact: false })).toBeAttached();
  const metrics = await page.evaluate(() => {
    const rows = [...document.querySelectorAll("[data-ax-message]")];
    const style = rows[0] ? getComputedStyle(rows[0]) : null;
    const scroller = document.querySelector('[aria-label="Conversation"]');
    return {
      rows: rows.length,
      contentVisibility: style?.contentVisibility,
      scrollHeight: scroller?.scrollHeight ?? 0,
    };
  });
  expect(metrics.rows).toBeGreaterThan(300);
  expect(metrics.contentVisibility).toBe("auto");
  expect(metrics.scrollHeight).toBeGreaterThan(50_000);
  const last = log.getByText("Message 799:", { exact: false });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeVisible();
});

test("sorts chats by title and persists the choice", async ({ page }) => {
  await page.addInitScript(() => {
    const conversation = (id: string, title: string, hoursAgo: number) => ({
      id,
      title,
      createdAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(),
      updatedAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(),
      messages: [],
      activeLeafId: null,
    });
    if (window.localStorage.getItem("ai-experience-demo:v1")) return;
    window.localStorage.setItem(
      "ai-experience-demo:v1",
      JSON.stringify({
        version: 1,
        conversations: {
          c_zebra: conversation("c_zebra", "Zebra", 1),
          c_middle: conversation("c_middle", "Middle", 2),
          c_alpha: conversation("c_alpha", "Alpha", 3),
        },
        conversationOrder: ["c_zebra", "c_middle", "c_alpha"],
        projects: {},
        projectOrder: [],
        images: [],
      }),
    );
  });
  await page.goto("/");
  const items = page.locator("aside ul li");
  await expect(items.first()).toContainText("Zebra");
  await page.getByRole("button", { name: "Sort chats" }).click();
  await page.getByRole("menuitem", { name: "Title A–Z" }).click();
  await expect(items.first()).toContainText("Alpha");
  await expect(items.last()).toContainText("Zebra");
  await page.reload();
  await expect(page.locator("aside ul li").first()).toContainText("Alpha");
});

test("app options menu opens details without faking a connection", async ({ page }) => {
  await page.goto("/apps");
  await expect(page.getByRole("heading", { name: "Apps" })).toBeVisible();
  await page.getByRole("button", { name: "Options for GitHub" }).click();
  await page.getByRole("menuitem", { name: "Details" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("GitHub");
  await expect(dialog).toContainText("repo:read");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Requires an ApplicationsProvider.").first()).toBeVisible();
});

test("command palette opens a temporary chat", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("option", { name: /Temporary chat/ })).toBeVisible();
  await page.getByRole("option", { name: /Temporary chat/ }).click();
  await expect(page.getByText("Temporary", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/c\/conv_/);
});

test("composer exposes model reasoning levels", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Reasoning: Auto" }).click();
  await page.getByRole("menuitem", { name: /Deep/ }).click();
  await expect(page.getByRole("button", { name: "Reasoning: Deep" })).toBeVisible();
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Reason carefully");
  await composer.press("Enter");
  await expect(page.getByText("Here is a concise answer.")).toBeVisible();
});

test("edits a generated image into a saved copy", async ({ page }) => {
  await page.goto("/images");
  await page
    .getByPlaceholder("A cinematic photo of a lighthouse at dusk")
    .fill("Editable landscape");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByRole("img", { name: /Editable landscape/ }).first()).toBeVisible({
    timeout: 20_000,
  });
  await page.getByRole("button", { name: /Options for Editable landscape/ }).click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Edit image");
  await dialog.getByRole("button", { name: "Rotate right" }).click();
  await dialog.getByRole("button", { name: "Save copy" }).click();
  await expect(page.getByText("Edited copy saved", { exact: true })).toBeVisible();
  await expect(page.getByText(/\(edited\)/).first()).toBeVisible();
});

test("reopens the product tour from the account menu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /You/ }).click();
  await page.getByRole("menuitem", { name: "Take a tour" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Step 1 of 3");
  await expect(dialog).toContainText("Write your first message");
  await dialog.getByRole("button", { name: "Next" }).click();
  await expect(dialog).toContainText("Step 2 of 3");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
