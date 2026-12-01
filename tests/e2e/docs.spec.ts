import { expect, test } from "@playwright/test";

test("documentation pages render", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "AI Experience" })).toBeVisible();
  await page.getByRole("button", { name: "Chat composer" }).click();
  await expect(page.getByRole("heading", { name: "Chat composer" })).toBeVisible();
  await page.getByRole("button", { name: "Rich content" }).click();
  await expect(page.getByText("Structured answer")).toBeVisible();
  await expect(page.getByRole("link", { name: /Rich Content Protocol/ })).toBeVisible();
});

test("live composer streams through the test provider", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Chat composer" }).click();
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Hello docs");
  await composer.press("Enter");
  await expect(page.getByText("sent: Hello docs")).toBeVisible();
  await expect(page.getByText("Live response from the docs provider.")).toBeVisible({
    timeout: 15_000,
  });
});

test("theme lab applies overrides", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Theme lab" }).click();
  await page.getByLabel("accent color").fill("#ff0000");
  await expect(page.getByText("Live preview")).toBeVisible();
});

test("primitives playground renders live controls", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Primitives" }).click();
  await expect(page.getByRole("heading", { name: "Primitives" })).toBeVisible();
  await page.getByRole("button", { name: "Open dialog" }).click();
  await expect(page.getByRole("dialog")).toContainText("Example dialog");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Show toast" }).click();
  await expect(page.getByText("Toast from the playground", { exact: true })).toBeVisible();
  await page.getByRole("switch", { name: "Preview RTL" }).click();
  await expect(page.getByLabel("RTL input")).toBeVisible();
});
