import { test, expect } from "@playwright/test";

test("phone lesson tabs fit their cards and Study Buddy clears the single campus row", async ({ page }) => {
  await page.goto("/browser-tests/workbook-navigation.html");
  await expect(page.locator(".lesson-activity-primary")).toHaveCount(4);
  for (const width of [320, 360, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 812 });
    await expect.poll(() => page.evaluate(() => {
      const nav = document.querySelector(".campus-mobile-bottom-nav");
      return nav.getBoundingClientRect().top - document.querySelector(".study-buddy-reopen").getBoundingClientRect().bottom;
    })).toBeGreaterThanOrEqual(8);
    const launcher = page.locator(".study-buddy-reopen");
    await expect(launcher).toBeVisible();
    const box = await launcher.boundingBox();
    expect(box.height, "launcher height at " + width).toBe(44);
    expect(box.width).toBe(44);
    const nav = page.locator(".campus-mobile-bottom-nav");
    const buttons = nav.getByRole("button");
    await expect(buttons).toHaveCount(5);
    expect(await buttons.evaluateAll(nodes => new Set(nodes.map(node => node.offsetTop)).size)).toBe(1);
    await nav.getByRole("button", { name: "More" }).click();
    const sheet = page.getByRole("dialog", { name: "More campus options" });
    for (const name of ["Exams Room", "Attendance", "Vocab", "Books", "Account", "Falowen Home"]) {
      await expect(sheet.getByRole("button", { name })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    expect(box.x + box.width).toBeLessThanOrEqual(width);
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
    await expect(sheet.getByRole("heading", { name: `${level} · All days` })).toBeVisible();
    await sheet.getByRole("button", { name: "Close" }).click();
    await expect(selected).toHaveText(oldTab);
  }
  await expect(page.getByRole("navigation", { name: "Kiswahili", exact: true })
    .getByRole("button", { name: "Feedback sounds" })).toBeVisible();
});

for (const level of ["A2", "B1"]) {
  test(`${level} Overview stays directly below navigation on phone, iPad and desktop`, async ({ page, context }) => {
    await context.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue() : route.abort());

    await page.goto(`/browser-tests/workbook-navigation.html?overview=${level}`);
    const nav = page.getByRole("navigation", { name: `${level} Day 1 workbook sections` });
    const overview = page.getByRole("region", { name: "Lesson overview" });
    for (const [width, height] of [[390, 844], [820, 1180], [1180, 820], [1440, 980]]) {
      await page.setViewportSize({ width, height });
      await expect(nav.getByRole("button", { name: "Overview" })).toHaveAttribute("aria-pressed", "true");
      await expect(overview.getByRole("heading", { name: width <= 600 ? "What to do today" : "How to use this lesson" })).toBeVisible();

      const labelsReady = page.getByText(/0 of \d+ required parts ready/);
      await expect(labelsReady).toBeVisible();
      const navRect = await nav.boundingBox();
      const overviewRect = await overview.boundingBox();
      const progressRect = await labelsReady.boundingBox();
      const navBottom = navRect.y + navRect.height;
      if (width <= 600) {
        expect(overviewRect.y - navBottom, `parent gap at ${width}px`).toBeLessThanOrEqual(24);
      } else {
        expect(progressRect.y - navBottom, `nav to progress at ${width}px`).toBeLessThanOrEqual(24);
        expect(overviewRect.y - progressRect.y - progressRect.height, `progress to card at ${width}px`).toBeLessThanOrEqual(24);
      }
      expect(overviewRect.y).toBeGreaterThanOrEqual(navBottom);
      expect(overviewRect.x + overviewRect.width).toBeLessThanOrEqual(width + 1);
    }

    // The layout fix only packs Overview. Switching through Assignment still works.
    await nav.getByRole("button", { name: "Assignment" }).click();
    await expect(nav.getByRole("group", { name: "Assignment sections" })).toBeVisible();
    await nav.getByRole("button", { name: "Overview" }).click();
    await expect(page.getByRole("region", { name: "Lesson overview" })).toBeVisible();
  });
}

test("Study Buddy stays compact under page button rules and retains a dragged position", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/browser-tests/workbook-navigation.html");
  const launcher = page.locator(".study-buddy-reopen");
  const nav = page.locator(".campus-mobile-bottom-nav");
  await expect(nav).toBeVisible();
  await page.addStyleTag({ content: "body > button { height: 40vh; min-height: 30vh; width: 100%; top: 35vh; }" });
  const initial = await launcher.boundingBox();
  const bottomNav = await nav.boundingBox();
  expect(initial.height).toBe(44);
  expect(initial.width).toBeLessThan(180);
  expect(bottomNav.y - initial.y - initial.height).toBeGreaterThanOrEqual(8);
  expect(bottomNav.y - initial.y - initial.height).toBeLessThanOrEqual(12);
  await launcher.evaluate(button => Object.assign(button.style, {
    top: "120px", left: "20px", right: "auto", bottom: "auto",
  }));
  expect(await launcher.boundingBox()).toMatchObject({ x: 20, y: 120, height: 44 });
});

test("Study Buddy keeps typed text and caret visible over lesson input styles", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/browser-tests/workbook-navigation.html");
  await page.addStyleTag({ content: 'input[type="text"] { color: #111 !important; -webkit-text-fill-color: #111 !important; }' });
  await page.evaluate(() => {
    const bar = document.createElement("section");
    bar.className = "study-buddy-bar is-collapsed";
    bar.innerHTML = '<div class="study-buddy-inner"><form class="study-buddy-qa-form"><input type="text" class="study-buddy-qa-input"></form></div>';
    document.body.append(bar);
  });
  const bar = page.locator(".study-buddy-bar").last();
  const field = bar.locator("input");
  for (const expanded of [false, true]) {
    if (expanded) await bar.evaluate(el => el.className = "study-buddy-bar is-high-contrast");
    await field.fill("Warum ist Werbung wichtig?");
    await expect(field).toHaveValue("Warum ist Werbung wichtig?");
    for (const property of ["color", "-webkit-text-fill-color", "caret-color"]) {
      await expect(field).toHaveCSS(property, "rgb(255, 255, 255)");
    }
    await expect(field).toHaveCSS("background-color", "rgb(11, 18, 32)");
  }
});
