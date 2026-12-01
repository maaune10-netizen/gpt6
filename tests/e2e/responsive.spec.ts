import { expect, test } from "@playwright/test";

const WIDTHS = [360, 390, 768, 1024, 1440, 1920];

for (const width of WIDTHS) {
  test(`layout has no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page.getByRole("textbox", { name: "Message composer" })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    if (width < 768) {
      await expect(page.locator("aside").first()).toBeHidden();
      await expect(page.getByRole("button", { name: "Open sidebar" })).toBeVisible();
    } else {
      await expect(page.locator("aside").first()).toBeVisible();
    }
  });
}

test("Arabic switches the experience to RTL and persists", async ({ page }) => {
  await page.goto("/settings/general");
  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "العربية" }).click();
  await expect(page.locator(".ax-root")).toHaveAttribute("dir", "rtl");
  await page.reload();
  await expect(page.locator(".ax-root")).toHaveAttribute("dir", "rtl");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
