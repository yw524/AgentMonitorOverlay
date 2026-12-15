import { expect, test } from "@playwright/test";
import { launchStudio, studioRoot } from "../support/studio.js";

test("English title bar keeps Close reachable at maximum zoom", async () => {
  const studio = await launchStudio({ home: "list", env: { AMO_STUDIO_LANGUAGE: "en" } });
  const { page, app } = studio;
  try {
    const close = page.getByTestId("win-controls").getByRole("button", { name: "Close" });
    await expect(page.getByTestId("topbar-marks")).toBeVisible();
    const win = await app.browserWindow(page);
    await win.evaluate(w => {
      w.setSize(960, 600);
      w.webContents.setZoomFactor(1.4);
    });
    await expect.poll(() => page.evaluate(() => innerWidth)).toBeLessThan(700);
    await expect(close).toBeInViewport({ ratio: 1 });
    await close.click({ trial: true });
    await page.locator(".topbar").screenshot({ path: studioRoot + "/screenshots/studio/english-titlebar.png" });
  } finally {
    await studio.close();
  }
});

test("English Studio preserves user text through task creation and chat", async () => {
  const studio = await launchStudio({ home: "list", env: { AMO_STUDIO_LANGUAGE: "en" } });
  const { page } = studio;
  try {
    const shot = async (name: string) => {
      await page.screenshot({ path: studioRoot + "/screenshots/studio/english-" + name + ".png" });
      await expect(page.locator(".view-tabs")).not.toContainText(/[一-龥]/);
    };
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    await expect(button("Board")).toBeEnabled();
    await expect(page.locator("body")).not.toContainText(/[一-龥]/);
    await shot("list");
    await button("Board").click();
    await expect(page.getByText("In progress", { exact: true })).toBeVisible();
    await shot("board");
    await button("+ New task").click();
    await shot("task");
    await page.getByLabel("Task name", { exact: true }).fill("项目");
    await expect(page.getByLabel("Task name", { exact: true })).toHaveValue("项目");
    await button("Settings").click();
    await shot("settings");
    await page.getByRole("tab", { name: "Model", exact: true }).click();
    await expect(page.getByText("Providers", { exact: true })).toBeVisible();
    await shot("models");
    await page.keyboard.press("Escape");
    await page.getByLabel("First message", { exact: true }).fill("Hello Studio");
    await expect(page.getByText("Workspace write", { exact: true }).first()).toBeVisible();
    await shot("draft");
    await page.getByTestId("draft-start").click();
    await expect(page.getByText("MOCK: Hello Studio", { exact: true })).toBeVisible();
    await expect(page.getByText("项目", { exact: true }).first()).toBeVisible();
    await shot("chat");
  } finally {
    await studio.close();
  }
});
