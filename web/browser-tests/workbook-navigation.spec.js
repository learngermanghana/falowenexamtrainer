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
