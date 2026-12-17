import {expect, test} from "@playwright/test";
import {getB1Story} from "../src/data/b1StoryCatalog.js";

test("B1 focused chapters keep movement, feedback and the diary available on mobile", async ({page, context}, info) => {
  await context.route("**/*", route => new URL(route.request().url()).origin === new URL(info.project.use.baseURL).origin
    ? route.continue() : route.abort());
  await page.goto("/browser-tests/audit.html");
  await page.waitForFunction(() => window.gameAudit);
  for (const id of ["B1:1","B1:4","B1:28"]) {
    await page.evaluate(episode => window.gameAudit.open(episode), id);
    const episode = getB1Story(id);
    const game = page.locator(`[data-focused-b1="${id}"]`);
    const choose = async name => {
      const decision = game.getByRole("button",{name,exact:true});
      if (info.project.use.hasTouch) await decision.tap();
      else await decision.press("Enter");
    };

    await expect(game.getByRole("heading",{name:episode.title,exact:true})).toBeVisible();
    const actor = game.locator(".lukas");
    const start = await actor.boundingBox();
    await choose(episode.objects[0].label);
    await expect(game.getByText(episode.objects[0].detail, {exact:true})).toBeVisible();
    await expect.poll(async () => (await actor.boundingBox()).x - start.x).toBeGreaterThan(15);
    await choose("Weiter");

    await choose("English help");
    await expect(game.locator(".english-copy")).toBeVisible();
    await expect(game.locator(".command-help")).toHaveCount(3);
    await choose("English help");
    await choose(episode.choices[1].text);
    await expect(game.locator(".story").getByText(episode.choices[1].outcome,{exact:false})).toBeVisible();
    await choose("Weiter");
    await choose(episode.plan[1]);
    await choose("Zum Tagebuch");

    const diary = game.getByRole("list",{name:"Deine Entscheidungen"});
    await expect(diary).toContainText(episode.choices[1].text);
    await expect(diary).toContainText(episode.plan[1]);
    await expect(game.getByRole("progressbar")).toHaveAttribute("aria-valuenow","3");
    await expect(game.locator("input, textarea, details")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
    await choose("Noch einmal spielen");
    await expect(game.getByRole("heading",{name:"Sieh dich um"})).toBeFocused();
  }
});
