import { test, expect } from "@playwright/test";

test("phone lesson tabs fit their cards and Study Buddy clears both campus rows", async ({ page }) => {
  await page.goto("/browser-tests/workbook-navigation.html");
  await expect(page.locator(".lesson-activity-primary")).toHaveCount(4);
  for (const width of [320, 360, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 812 });
    await expect.poll(() => page.evaluate(() => {
      const nav = document.querySelector(".campus-mobile-bottom-nav");
      return nav.getBoundingClientRect().top - document.querySelector(".study-buddy-reopen").getBoundingClientRect().bottom;
    })).toBeGreaterThanOrEqual(8);
    const failures = await page.evaluate(() => {
      const errors = [];
      for (const row of document.querySelectorAll('.lesson-activity-row, [role="tablist"], .campus-mobile-bottom-nav')) {
        if (row.scrollWidth > row.clientWidth + 1) errors.push(row.getAttribute("aria-label"));
        for (const button of row.querySelectorAll("button")) {
          const rect = button.getBoundingClientRect();
          if (rect.height < 44 || rect.left < -1 || rect.right > innerWidth + 1 ||
              button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1)
            errors.push(button.textContent);
        }
      }
      return errors;
    });
    expect(failures, "width " + width).toEqual([]);
  }
});

test("German A1–B1 workbook controls stay compact on tablets and open the correct notebook", async ({ page, context }) => {
  // The notebook preview must not access Firebase or any external data.
  await context.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1"
    ? route.continue() : route.abort());
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/browser-tests/workbook-navigation.html");
  for (const level of ["A1", "A2", "B1"]) {
    const nav = page.getByRole("navigation", { name: level, exact: true });
    const primary = nav.getByRole("group", { name: level, exact: true });
    const notes = primary.getByRole("button", { name: /^My Notes/ });
    const selected = primary.locator('button[aria-pressed="true"]');
    const oldTab = await selected.textContent();
    await expect(nav.getByRole("button", { name: "Feedback sounds" })).toHaveCount(0);
    const heights = await primary.getByRole("button").evaluateAll(buttons =>
      buttons.map(button => button.getBoundingClientRect().height));
    expect(heights.every(height => height >= 44 && height <= 54), heights.join(", ")).toBe(true);
    await notes.click();
    const sheet = page.getByRole("dialog", { name: "My Notes" });
    await expect(sheet.getByRole("heading", { name: `${level} · Day 1` })).toBeVisible();
    await sheet.getByRole("button", { name: "Close" }).click();
    await expect(selected).toHaveText(oldTab);
  }
  await expect(page.getByRole("navigation", { name: "Kiswahili", exact: true })
    .getByRole("button", { name: "Feedback sounds" })).toBeVisible();
});
