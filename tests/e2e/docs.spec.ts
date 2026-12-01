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

function channel(value: number) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb: [number, number, number]) {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

function parseRgb(value: string): [number, number, number] {
  const match = value.match(/\d+(\.\d+)?/g) ?? [];
  return [Number(match[0] ?? 0), Number(match[1] ?? 0), Number(match[2] ?? 0)];
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(parseRgb(a)), luminance(parseRgb(b))].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

test("primary and danger buttons keep accessible, distinct light/dark colors", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Button", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Button" })).toBeVisible();

  const sample = (name: string) =>
    page.evaluate((label) => {
      const button = [...document.querySelectorAll("button")].find(
        (candidate) => candidate.textContent?.trim() === label,
      );
      if (!button) throw new Error(`missing ${label}`);
      const style = getComputedStyle(button);
      return { background: style.backgroundColor, foreground: style.color };
    }, name);

  for (const dark of [true, false]) {
    if (!dark) {
      await page.getByRole("button", { name: "Toggle theme" }).click();
      await expect(page.locator("html")).toHaveClass(/light/);
      // Buttons transition colors; measure after the 120ms transition settles.
      await page.waitForTimeout(250);
    }
    const primary = await sample("Primary");
    const danger = await sample("Danger");
    expect(
      contrast(primary.background, primary.foreground),
      `primary ${dark ? "dark" : "light"}`,
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(danger.background, danger.foreground),
      `danger ${dark ? "dark" : "light"}`,
    ).toBeGreaterThanOrEqual(4.5);
    expect(primary.background).not.toBe(danger.background);
    expect(luminance(parseRgb(primary.background)) < 0.15).toBe(!dark);
  }
});

test("grouped controls and drawer work in the playground", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Primitives" }).click();
  await page.getByRole("button", { name: "Open drawer" }).click();
  await expect(page.getByRole("dialog")).toContainText("Filters");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "List" }).click();
  await expect(page.getByText("Layout: list")).toBeVisible();
});
