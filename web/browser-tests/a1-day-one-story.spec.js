import {expect, test} from "@playwright/test";

test("A1 Day 1 moves Lukas after a correct answer and completes with touch or keyboard controls", async ({page, context}, info) => {
  await context.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1"
    ? route.continue()
    : route.abort());
  await page.goto("/browser-tests/audit.html");
  await page.waitForFunction(() => window.gameAudit);
  await page.evaluate(() => window.gameAudit.open("A1-0.1"));

  const game = page.locator("[data-a1-day-one]");
  const heading = name => game.getByRole("heading", {name, exact: true});
  const choose = async name => {
    const button = game.getByRole("button", {name});
    if (info.project.use.hasTouch) await button.tap();
    else await button.press("Enter");
  };

  await expect(heading("Guten Morgen!")).toBeVisible();
  const actor = game.locator(".lukas");
  const start = await actor.boundingBox();
  await choose("Gute Nacht!");
  await expect(heading("Versuch es noch einmal")).toBeFocused();
  expect((await actor.boundingBox()).x).toBeCloseTo(start.x);
  await choose("Noch einmal versuchen");
  await choose("Guten Morgen!");
  await expect(heading("Richtig!")).toBeFocused();
  await expect.poll(async () => (await actor.boundingBox()).x - start.x).toBeGreaterThan(25);

  await choose("Weiter");
  await choose("English help");
  await expect(game.getByText(/You’re Lukas Weber/)).toBeVisible();
  await choose(/Ich heiße Lukas Weber/);
  await choose(/^Weiter/);
  await choose(/Gut, danke. Wie heißt du/);
  await choose(/Abenteuer abschließen/);
  await expect(heading("Geschafft, Lukas!")).toBeVisible();
  await expect(game.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");
  await expect(game.getByRole("list", {name:"Deine Sätze"}).getByRole("listitem")).toHaveCount(3);
  await expect(game.locator("input, textarea, details")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
  await expect(game.getByRole("link", {name:"Next level"})).toHaveAttribute("href", "/campus/games?chapter=A1-0.2_1.1");
  await choose(/Noch einmal spielen/);
  await expect(heading("Guten Morgen!")).toBeFocused();
});
