import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function analyze(page: import("@playwright/test").Page) {
  return new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
}

test("welcome screen has no serious accessibility violations", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const results = await analyze(page);
  const serious = results.violations.filter((violation) =>
    ["critical", "serious"].includes(violation.impact ?? ""),
  );
  expect(serious.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
});

test("conversation and settings have no serious violations", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Message composer" }).fill("Accessibility check");
  await page.keyboard.press("Enter");
  await page.getByText("Here is a concise answer.").waitFor();
  const chatResults = await analyze(page);
  expect(
    chatResults.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? "")),
  ).toEqual([]);

  await page.goto("/settings/appearance");
  const settingsResults = await analyze(page);
  expect(
    settingsResults.violations.filter((v) => ["critical", "serious"].includes(v.impact ?? "")),
  ).toEqual([]);
});
