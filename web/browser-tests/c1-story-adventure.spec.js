import {expect, test} from "@playwright/test";

test("Lukas moves and choices reach an ending on desktop and mobile", async ({page, context}) => {
  await context.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1"
    ? route.continue()
    : route.abort());
  await page.goto("/browser-tests/audit.html");
  await page.waitForFunction(() => window.gameAudit);
  await page.evaluate(() => window.gameAudit.openC1Story());

  const adventure = page.getByRole("region", {name: "Die zweite Seite"});
  const button = name => adventure.getByRole("button", {name});
  const heading = name => adventure.getByRole("heading", {name, exact: true});
  const actor = adventure.locator(".lukas");
  await expect(heading("Ein Gerücht macht die Runde")).toBeVisible();
  const start = await actor.boundingBox();
  await button("Zu Frau Demir gehen").click();
  await expect(heading("Was weiß sie wirklich?")).toBeFocused();
  expect((await actor.boundingBox()).x - start.x).toBeGreaterThan(25);
  await expect(actor.locator("img")).toHaveJSProperty("complete", true);
  await expect.poll(() => actor.locator("img").evaluate(img => img.naturalWidth)).toBeGreaterThan(0);

  await button("English help").click();
  await expect(adventure.getByText(/May I quote you/)).toBeVisible();
  await button(/Schließung stehe fest/).click();
  await expect(heading("Kein Zitat für den Chat")).toBeFocused();
  await button(/Weiter zur nächsten Szene/).click();
  await button(/Zum Protokoll gehen/).click();
  await button(/lässt sich daraus nichts ableiten/).click();
  await expect(heading("Die Frist geht unter")).toBeVisible();
  await button(/Weiter zur nächsten Szene/).click();
  await button(/Zum Mikrofon gehen/).click();
  await button(/Haushaltslage sollten wir/).click();
  await expect(heading("Die Initiative wartet auf Zahlen")).toBeVisible();
  await button(/Zum Spielende/).click();

  await expect(heading("Eine Frage bleibt offen")).toBeVisible();
  await expect(adventure.getByRole("list", {name: "Deine Entscheidungen"}).getByRole("listitem")).toHaveCount(3);
  await expect(adventure.locator("input, textarea, details")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
  await button(/Noch einmal spielen/).click();
  await expect(heading("Ein Gerücht macht die Runde")).toBeFocused();
});
