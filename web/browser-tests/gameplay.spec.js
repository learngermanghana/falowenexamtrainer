import { expect, test } from "@playwright/test";
import { enterMission } from "./enter-mission.js";

async function openGame(page, context, id, { story = false } = {}) {
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.hostname === "127.0.0.1" ? route.continue() : route.abort();
  });
  await page.goto("/browser-tests/audit.html");
  await page.waitForFunction(() => window.gameAudit);
  await page.evaluate(game => window.gameAudit.open(game), id);
  if (!story) await enterMission(page,id);
}

async function walk(page, selector, click) {
  const actor = page.locator(selector).first();
  const sample = await actor.evaluate(element => {
    const frames = [];
    let frame;
    const capture = () => {
      const bounds = element.getBoundingClientRect();
      frames.push({ x: bounds.x, y: bounds.y, visible: bounds.top >= 0 && bounds.bottom <= innerHeight });
      frame = requestAnimationFrame(capture);
    };
    capture();
    window.stopWalk = () => { cancelAnimationFrame(frame); return frames; };
    return frames[0];
  });
  await click();
  await expect.poll(async () => {
    const bounds = await actor.boundingBox();
    return bounds ? Math.hypot(bounds.x - sample.x, bounds.y - sample.y) : 0;
  }).toBeGreaterThan(5);
  await expect.poll(() => actor.evaluate(element =>
    element.getAnimations().some(animation => animation.playState === "running"),
  )).toBe(false);
  const frames = await page.evaluate(() => window.stopWalk());
  expect(new Set(frames.filter(frame => frame.visible).map(frame => Math.round(frame.x))).size).toBeGreaterThan(2);
}

test("parcel delivery walks to the requested door without scrolling to feedback", async ({ page, context }) => {
  await openGame(page, context, "A1-2");
  const door = page.getByRole("button", { name: "Door 27" });
  await door.scrollIntoViewIfNeeded();
  await page.locator(".a1-scene-road").scrollIntoViewIfNeeded();
  await walk(page, ".a1-scene-road .game-motion-position", () => door.click());
  await expect(page.getByRole("button", { name: "Next round" })).toBeFocused();
});

test("map avatar walks along the road and reduced motion skips travel", async ({ page, context }) => {
  await openGame(page, context, "A1-11");
  const left = page.getByRole("button", { name: "Links", exact: true });
  await left.scrollIntoViewIfNeeded();
  await walk(page, ".city-walker", () => left.click());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await left.click();
  await expect(page.locator(".city-walker")).toHaveCSS("transition-duration", "0s");
  await expect(page.getByRole("img", { name: /column 2, row 3/ })).toBeVisible();
});

for (const [id, name, control] of [
  ["A2:6", "room object placement", /Neben dem Sofa/],
  ["A2:11", "rail ticket", /RE 21/],
  ["A2:13", "interview document", /Lebenslauf/],
]) {
  test(name + " produces visible travel", async ({ page, context }) => {
    await openGame(page, context, id);
    const choice = page.getByRole("button", { name: control }).first();
    await choice.scrollIntoViewIfNeeded();
    await walk(page, ".advanced-scene-view .game-motion-position", () => choice.click());
  });
}

for (const id of ["B1:4", "sw:A1:general", "sw:A2:general", "sw:B1:general", "sw:B2:general"]) {
  test(id + " decision keeps the avatar in view while it walks", async ({ page, context }) => {
    await openGame(page, context, id);
    const choice = page.locator(".decision-options button").first();
    await choice.scrollIntoViewIfNeeded();
    await walk(page, ".advanced-scene-view .game-motion-position", () => choice.click());
    await expect(page.locator(".advanced-game-scene")).toHaveAttribute("data-phase", "selected");
    await expect(page.locator(".advanced-game-scene .avatar-art")).toHaveAttribute("data-expression", "neutral");
  });
}

test("C1 Day 3 keeps decisions and completion accessible with the dossier and recap collapsed", async ({ page, context }) => {
  await openGame(page, context, "C1:3");
  await expect(page.getByText(/Prüfe die Belege/)).toBeVisible();
  const dossier = page.getByText("Belegakte · fiktive Informationen", { exact: true });
  await expect(page.getByRole("region", { name: "Quellenanalyse" })).toBeHidden();
  await dossier.click();
  await expect(page.getByRole("region", { name: "Quellenanalyse" })).toBeVisible();
  await dossier.click();
  const choices = page.getByRole("group", { name: "Wähle eine Antwort" });
  await choices.getByRole("button").first().click();
  await expect(page.getByRole("status", { name: "Folge deiner Entscheidung" })).toBeFocused();
  await page.getByRole("button", { name: "Andere Entscheidung ausprobieren" }).click();
  await expect(choices).toBeVisible();

  for (const action of ["Weiter", "Weiter", "Bilanz ansehen"]) {
    await choices.getByRole("button").first().click();
    const button = page.getByRole("button", { name: action, exact: true });
    await expect(button).toBeInViewport();
    await button.click();
  }
  await expect(page.getByRole("heading", { name: "Deine Bilanz" })).toBeFocused();
  await expect(page.getByText("Mission abgeschlossen · 1 Teilnahmestern")).toBeVisible();
  await expect(page.getByRole("button", { name: "Erneut spielen" })).toBeInViewport();
  await expect(page.getByRole("region", { name: "Akademische Abschlusspräsentation" })).toBeHidden();
  await page.getByText("Entscheidungen und Auswertung", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Akademische Abschlusspräsentation" })).toBeVisible();
});

test("station dialogue sends the learner to the timetable", async ({ page, context }) => {
  await openGame(page, context, "A1-8");
  await page.locator(".city-dialogue .city-option").filter({ hasText: /nach Berlin/ }).first().click();
  const next = page.getByRole("button", { name: "Fahrplan öffnen" });
  await next.scrollIntoViewIfNeeded();
  await walk(page, ".game-motion-scene .game-motion-position", () => next.click());
  await expect(page.locator(".city-timetable")).toBeVisible();
});

test("café pickup takes the avatar to the ordered item", async ({ page, context }) => {
  await openGame(page, context, "A1-10");
  const choice = page.locator(".a1-scene-menu").getByRole("button", { name: "Wasser", exact: true });
  await choice.scrollIntoViewIfNeeded();
  await walk(page, ".a1-cafe-motion-lane .game-motion-position", () => choice.click());
  await expect(page.getByLabel("Order tray").getByLabel("Wasser")).toBeVisible();
});

test("the restaurant server walks to the table after serving the order", async ({ page, context }) => {
  await openGame(page, context, "A2:8");
  await page.getByRole("button", { name: "Tomatensuppe hinzufügen" }).click();
  await page.getByRole("button", { name: "Wasser hinzufügen" }).click();
  await page.getByRole("button", { name: "Wasser hinzufügen" }).click();
  const serve = page.getByRole("button", { name: "Bestellung servieren", exact: true });
  await serve.scrollIntoViewIfNeeded();
  await walk(page, ".advanced-scene-view .game-motion-position", () => serve.click());
});

test("planning puts the selected prop into the mission scene", async ({ page, context }) => {
  await openGame(page, context, "A2:9");
  const choice = page.getByRole("button", { name: /Einzelzimmer/ });
  await choice.scrollIntoViewIfNeeded();
  await walk(page, ".advanced-scene-view .game-motion-position", () => choice.click());
  await expect(page.locator(".a2-stage-preview")).toContainText("Einzelzimmer");
});

test("the park dog walks to the next landmark after the case answer", async ({ page, context }) => {
  await openGame(page, context, "A1-5");
  const tile = page.getByRole("button", { name: "Der", exact: true });
  await tile.scrollIntoViewIfNeeded();
  await walk(page, ".kasus-dog", () => tile.click());
});

test("the room clue moves the avatar to the lamp", async ({ page, context }) => {
  await openGame(page, context, "A1-6");
  const lamp = page.getByRole("button", { name: "Lampe, rot" });
  await lamp.scrollIntoViewIfNeeded();
  await walk(page, ".a1-scene-room .game-motion-position", () => lamp.click());
});

test("the visual room game moves to the selected key", async ({ page, context }) => {
  await openGame(page, context, "A1-12.1");
  const key = page.getByRole("button", { name: "Select Schlüssel" });
  await page.locator(".a1-room-scene").scrollIntoViewIfNeeded();
  await key.scrollIntoViewIfNeeded();
  await walk(page, ".a1-visual-game .game-motion-position", () => key.click());
});

test("the clock practice updates the rendered hand", async ({ page, context }) => {
  await openGame(page, context, "A1-7");
  const hand = page.locator(".a1-clock-hand").first();
  const start = await hand.evaluate(node => node.getScreenCTM().a);
  await page.getByRole("button", { name: "Previous hour" }).click();
  await expect.poll(() => hand.evaluate(node => Math.abs(node.getScreenCTM().a))).not.toBe(Math.abs(start));
});

test("planning dialogue changes expression on retry without moving to the next stop", async ({ page, context }) => {
  await openGame(page, context, "A2:9");
  const npc = page.locator(".game-npc-dialogue .avatar-art");
  await expect(npc).toHaveAttribute("data-expression", "neutral");
  await page.getByRole("button", { name: /Komfortzimmer/ }).click();
  await page.getByRole("button", { name: "Zum Plan hinzufügen" }).click();
  await expect(npc).toHaveAttribute("data-expression", "retry");
});

test("scenario feedback walks to completion and shows the happy expression", async ({ page, context }) => {
  await openGame(page, context, "B2:22");
  const answer = page.getByRole("button", { name: /Könnten Sie mir bis Freitag mitteilen/ });
  await answer.scrollIntoViewIfNeeded();
  await walk(page, ".advanced-scene-view .game-motion-position", () => answer.click());
  await expect(page.locator(".advanced-game-scene .avatar-art")).toHaveAttribute("data-expression", "happy");
});

test("world mission walks to the information counter", async ({ page, context }) => {
  await openGame(page, context, "A2:17");
  const answer = page.getByRole("button", { name: "Beratungstheke", exact: true });
  await answer.scrollIntoViewIfNeeded();
  await walk(page, ".advanced-scene-view .game-motion-position", () => answer.click());
});

test("speaking studio changes prompts without requesting a microphone", async ({ page, context }) => {
  await openGame(page, context, "A1-4.7");
  await page.getByRole("button", { name: "Keyword mode" }).click();
  await expect(page.locator(".a1-speaking-keywords")).toContainText("Wohnort");
  await page.getByRole("button", { name: "Start speaking timer" }).click();
  await expect(page.getByRole("button", { name: "Finish speaking" })).toBeVisible();
  await page.getByRole("button", { name: "Finish speaking" }).click();
  await expect(page.getByRole("button", { name: "Start speaking timer" })).toBeVisible();
});

test("A2 and B1 offer one task audio control and show the choices within the tablet screen", async ({ page, context }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.addInitScript(() => {
    Object.defineProperty(window.speechSynthesis, "getVoices", {
      value: () => [{ lang: "de-DE", localService: true }],
    });
  });

  await openGame(page, context, "A2:1");
  await expect(page.getByRole("button", { name: "Anhören", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Musik abspielen" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Leon/ })).toBeInViewport();

  await page.evaluate(() => window.gameAudit.open("B1:1"));
  const choice = page.getByRole("group", { name: "Wähle eine Antwort" }).getByRole("button").first();
  await expect(choice).toBeInViewport();
  await expect(page.getByRole("button", { name: "Aufgabe anhören" })).toHaveCount(1);
  await expect(page.getByLabel("Dein Spielverlauf")).toBeHidden();
  await page.getByText("Materialien und freiwillige Vertiefung").click();
  await expect(page.getByLabel("Dein Spielverlauf")).toBeVisible();
  await expect(page.getByRole("button", { name: /anhören/i })).toHaveCount(1);
  await page.getByText("Materialien und freiwillige Vertiefung").click();
  await choice.click();
  await page.getByRole("button", { name: "Weiter", exact: true }).click();
  await expect(page.getByText("B1 · Runde 2 von 3")).toBeInViewport();
});

async function dragToDestination(page, target) {
  const handle = page.locator(".destination-walk").filter({ has: target }).locator(".destination-walk-handle").first();
  await handle.scrollIntoViewIfNeeded();
  const from = await handle.boundingBox();
  const to = await target.boundingBox();
  const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
    for (let i = 1; i <= 8; i += 1) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{
        x: start.x + (end.x - start.x) * i / 8,
        y: start.y + (end.y - start.y) * i / 8,
      }] });
    }
    await expect(page.locator(".destination-walk-ghost svg")).toBeVisible();
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await touch.detach();
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await expect(page.locator(".destination-walk-ghost svg")).toBeVisible();
    await page.mouse.up();
  }
}

test("A1 supermarket entrance accepts drag and opens the shop", async ({ page, context }) => {
  await openGame(page, context, "A1-3", {story:true});
  await page.getByRole("button", { name: "Abenteuer starten", exact: true }).click();
  await page.getByRole("button", { name: "5 Euro", exact: true }).click();
  await page.getByRole("button", { name: "Weiter zur Mission" }).click();
  await page.getByRole("button", { name: "Abenteuer starten", exact: true }).click();
  await dragToDestination(page, page.getByRole("button", { name: /Supermarkt betreten/ }));
  await expect(page.getByText("Guten Tag! Kann ich Ihnen helfen?")).toBeVisible();
});

for (const [id, target, feedback] of [
  ["A2:1", /^Leon/, /Auftrag erfüllt/],
  ["B1:4", /^Wohnung A:/, /730 € Warmmiete/],
  ["B2:4", /^3\.000 € monatlich/, /konkreter Weg/],
]) {
  test(id + " dragging to a destination uses the normal gameplay result", async ({ page, context }) => {
    await openGame(page, context, id);
    await dragToDestination(page, page.getByRole("button", { name: target }));
    await expect(page.getByRole("status").filter({ hasText: feedback })).toBeVisible();
  });
}

test("C1 newsroom opens evidence on drop and supports keyboard submission", async ({ page, context }) => {
  await openGame(page, context, "C1:3");
  await dragToDestination(page, page.getByText("Belegakte · fiktive Informationen", { exact: true }));
  await expect(page.getByRole("region", { name: "Quellenanalyse" })).toBeVisible();
  const answer = page.getByRole("button", { name: "Datengrundlage, Zeitraum und alternative Erklärungen." });
  await answer.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Weiter", exact: true })).toBeVisible();
});

test("A2 railway accepts keyboard platform selection", async ({ page, context }) => {
  await openGame(page, context, "A2:11");
  await page.getByRole("button", { name: "Zug RE 21" }).click();
  await expect(page.getByText(/Zieh die Figur zum Ziel/)).toBeVisible();
  await page.getByRole("button", { name: "Gleis 2", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Du bist eingestiegen.");
});


test("Sokoni Day 10 completes shopping, bargaining, payment and replay", async ({page,context}) => {
  await openGame(page,context,"sw:A1:10");
  const market=page.locator(".sw-immersive");
  await expect(market.getByText("SOKONI",{exact:true})).toHaveCount(1);
  await market.getByRole("button",{name:"Kagua kikapu"}).click();
  await expect(market.getByText("Kagua idadi ya bidhaa kwenye orodha.")).toBeVisible();
  const orange=market.getByRole("button",{name:"Ongeza machungwa",exact:true});
  const greens=market.getByRole("button",{name:"Ongeza mafungu ya mchicha",exact:true});
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await orange.tap();
  else await orange.click();
  await expect(market.locator(".advanced-scene-view .game-motion-position")).toHaveAttribute("style",/left: 24%/);
  for(let i=0;i<3;i++)await orange.click();
  for(let i=0;i<2;i++)await market.getByRole("button",{name:"Ongeza maparachichi"}).click();
  for(let i=0;i<4;i++)await greens.click();
  await expect(market.locator(".advanced-scene-view .game-motion-position")).toHaveAttribute("style",/left: 69%/);
  await market.getByRole("button",{name:"Kagua kikapu"}).click();
  await market.getByRole("button",{name:"Sitakulipa!"}).click();
  await expect(market.getByText("Omba punguzo kwa heshima.")).toBeVisible();
  await market.getByRole("button",{name:"Unaweza kupunguza bei kidogo, tafadhali?"}).click();
  await market.getByRole("spinbutton").fill("8000");
  await market.getByRole("button",{name:"Lipa",exact:true}).click();
  await expect(market.getByText("Kagua jumla ya bili.")).toBeVisible();
  await market.getByRole("spinbutton").fill("7500");
  await market.getByRole("button",{name:"Lipa",exact:true}).click();
  await expect(market.getByRole("heading",{name:"Hongera! Umelipa."})).toBeVisible();
  await expect(market.getByText(/Risiti: 7,500 TSh/)).toBeVisible();
  await market.getByRole("button",{name:"Cheza tena"}).click();
  await expect(market.getByRole("button",{name:"Kagua kikapu"})).toBeVisible();
});
