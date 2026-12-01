import { expect, test } from "@playwright/test";

test("mobile layout opens the sidebar sheet and sends a message", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "What can I help with?" })).toBeVisible();
  await expect(page.locator("aside").first()).toBeHidden();
  await page.getByRole("button", { name: "Open sidebar" }).click();
  await expect(page.getByRole("button", { name: /^New chat ⌘/ })).toBeVisible();
  await page.getByRole("button", { name: "Close navigation" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const composer = page.getByRole("textbox", { name: "Message composer" });
  await composer.fill("Mobile message");
  await composer.press("Enter");
  await expect(
    page.getByRole("log", { name: "Conversation" }).getByText("Mobile message"),
  ).toBeVisible();
});
