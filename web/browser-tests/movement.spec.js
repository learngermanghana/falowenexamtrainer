import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, page }) => {
  // The fixture uses local game source and browser-side state only.
  await context.route(/^https?:\/\/(?!127\.0\.0\.1:4185\/)/, route => route.abort());
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

const button = (page, name) => page.getByRole("button", { name, exact: true });

async function trackWalk(actors, action, { requireViewport = true, reducedMotion = false } = {}) {
  const label = await action.innerText();
  await action.scrollIntoViewIfNeeded();
  await actors.evaluateAll(nodes => {
    const positions = nodes.map(svg => svg.closest(".game-motion-position"));
    const sample = () => positions.map(position => {
      const svg = position.querySelector("svg");
      const rect = svg.getBoundingClientRect();
      const scene = svg.closest(".game-motion-track, .advanced-scene-view").getBoundingClientRect();
      const legs = [...svg.querySelectorAll(".city-leg-left, .city-leg-right")];
      return {
        x: rect.x + rect.width / 2 - scene.x,
        visible: svg.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
          rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth &&
          rect.left >= scene.left && rect.right <= scene.right && rect.top >= scene.top && rect.bottom <= scene.bottom,
        stride: legs.map(leg => leg.getScreenCTM().b / leg.getScreenCTM().a),
      };
    });
    const frames = [sample()];
    let request;
    const capture = () => {
      frames.push(sample());
      request = requestAnimationFrame(capture);
    };
    request = requestAnimationFrame(capture);
    window.stopMovementCapture = () => {
      cancelAnimationFrame(request);
      return frames;
    };
  });

  await action.click();
  await actors.first().evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  ));
  // Wait for the settled endpoint after CSS travel.
  await expect.poll(() => actors.evaluateAll(nodes => nodes.some(svg =>
    svg.closest(".game-motion-position").getAnimations().some(animation => animation.playState === "running"),
  ))).toBe(false);
  // Allow the browser to dispatch transitionend and paint the resting pose.
  await actors.first().evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  ));
  const frames = await actors.first().evaluate(() => window.stopMovementCapture());
  expect(frames[0].length).toBeGreaterThan(0);

  for (const [index, first] of frames[0].entries()) {
    const last = frames.at(-1)[index];
    expect(Math.abs(last.x - first.x)).toBeGreaterThan(8);
    const low = Math.min(first.x, last.x);
    const high = Math.max(first.x, last.x);
    const traveling = frames.map(frame => frame[index]).filter(({ x }) => x > low + 2 && x < high - 2);
    if (reducedMotion) {
      expect(traveling).toHaveLength(0);
    } else {
      const seen = requireViewport ? traveling.filter(frame => frame.visible) : traveling;
      expect(new Set(seen.map(frame => Math.round(frame.x))).size).toBeGreaterThan(3);
      const angles = seen.filter(({ stride }) => stride[0] * stride[1] < 0).map(({ stride }) => stride[0]);
      expect(Math.max(...angles) - Math.min(...angles), `${label}: opposing legs must change angle while traveling (${JSON.stringify(seen.map(frame=>frame.stride))})`).toBeGreaterThan(0.25);
    }
    expect(last.stride).toEqual([]);
  }
}

async function startShopping(page) {
  await page.goto("/browser-tests/movement.html");
  await button(page, "Abenteuer starten").click();
  await button(page, "5 Euro").click();
  await button(page, "Weiter zur Mission").click();
  await button(page, "Abenteuer starten").click();
  await page.getByRole("button", { name: /Supermarkt betreten/ }).click();
  await button(page, "Guten Tag! Wo finde ich die Milch, bitte?").click();
  return page.locator(".game-motion-scene .game-motion-position svg");
}

test("supermarket avatar walks in view from entrance to shelves, checkout, payment and exit", async ({ page }) => {
  const actor = await startShopping(page);
  for (const name of ["Zum Regal gehen", "Brot hinzufügen", "Milch hinzufügen"]) {
    await trackWalk(actor, button(page, name));
  }
  await button(page, "Milch hinzufügen").click();
  await trackWalk(actor, button(page, "Äpfel hinzufügen"));
  await trackWalk(actor, button(page, "Zur Kasse gehen"));
  await button(page, "Ja, danke. Das ist alles.").click();
  await trackWalk(actor, button(page, "Bezahlen"));
  await button(page, "11,50 Euro").click();
  await trackWalk(actor, button(page, "Finish shopping"));
  await expect(page.getByRole("heading", { name: "Kassenbon" })).toBeVisible();
});

test("reduced motion keeps the avatar at each destination without intermediate frames", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const actor = await startShopping(page);
  await trackWalk(actor, button(page, "Zum Regal gehen"), { reducedMotion: true });
  await trackWalk(actor, button(page, "Milch hinzufügen"), { reducedMotion: true });
});

test("advanced German and Kiswahili scenes animate even on a neutral progress update", async ({ page }) => {
  await page.goto("/browser-tests/movement.html?advanced");
  const actors = page.locator(".advanced-scene-view .game-motion-position svg");
  await expect(actors).toHaveCount(5);
  await trackWalk(actors, button(page, "Advance scenes"), { requireViewport: false });
});
