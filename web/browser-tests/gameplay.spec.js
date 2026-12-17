import { expect, test } from "@playwright/test";
import { enterGame } from "./enter-game.js";

async function openGame(page, context, id) {
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.hostname === "127.0.0.1" ? route.continue() : route.abort();
  });
  await page.goto("/browser-tests/audit.html");
  await page.waitForFunction(() => window.gameAudit);
  const practice = id.startsWith("A1-") || id.startsWith("B1:") || id.startsWith("A2:");
  await page.evaluate(({game, practice}) => window.gameAudit.open(game, practice), {game:id, practice});
  await enterGame(page.locator(`article[data-game=${JSON.stringify(id)}]`), id, practice);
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

test("B1 apartment story walks between listings and completes a budget mission", async ({page,context}) => {
  await openGame(page,context,"B1:4");
  const story=page.locator(".b1-story-adventure");
  const world=story.locator(".b1-story-world");
  const actor=world.locator(".game-motion-scene .game-motion-position");
  const hotspots=world.locator(".b1-story-hotspots button");
  const inspect=story.getByRole("button",{name:/^Untersuchen:/});
  await inspect.click();
  await expect(story.getByText("1 / 3 entdeckt",{exact:true})).toBeVisible();
  await world.scrollIntoViewIfNeeded();
  await actor.scrollIntoViewIfNeeded();
  await expect(actor).toBeInViewport({ratio:1});
  await expect(hotspots.nth(1)).toBeInViewport({ratio:1});
  await walk(page,".b1-story-world .game-motion-scene .game-motion-position",()=>hotspots.nth(1).click());
  await expect(hotspots.nth(1)).toHaveAttribute("aria-pressed","true");
  await inspect.click();
  await hotspots.nth(2).click();
  await inspect.click();
  await expect(story.getByText("3 / 3 entdeckt",{exact:true})).toBeVisible();
  await story.getByRole("button",{name:"Zum Gespräch",exact:true}).click();
  await story.locator(".story-options button").nth(1).click();
  await expect(story.getByText("Dann stelle ich Ihnen die Mitbewohner vor.",{exact:true})).toBeVisible();
  await story.getByRole("button",{name:"Weiter zur Mission",exact:true}).click();
  const plan=story.locator(".b1-story-plan").first();
  await plan.getByRole("button").nth(0).click();
  await plan.getByRole("button").nth(1).click();
  const finish=story.getByRole("button",{name:"Mission abschließen",exact:true});
  await expect(finish).toBeDisabled();
  await story.getByRole("button",{name:/Große Wohnung · 850/}).click();
  await expect(finish).toBeDisabled();
  await expect(story.getByText(/überschreitet dein Budget/)).toBeVisible();
  await story.getByRole("button",{name:/WG-Zimmer · 430/}).click();
  await expect(finish).toBeEnabled();
  await finish.click();
  await expect(story.getByRole("heading",{name:"Mission abgeschlossen!"})).toBeVisible();
  await expect(story.getByText(/Fortsetzung folgt: Folge 5/)).toBeVisible();
  await story.getByRole("button",{name:"Abenteuer erneut spielen"}).click();
  await expect(story.getByRole("button",{name:"Abenteuer starten",exact:true})).toBeVisible();
});

for (const id of ["sw:A1:general", "sw:A2:general", "sw:B1:general", "sw:B2:general"]) {
  test(id + " decision shows a response without moving the avatar", async ({ page, context }) => {
    await openGame(page, context, id);
    const choice = page.locator(".decision-options button").first();
    await choice.scrollIntoViewIfNeeded();
    const actor = page.locator(".advanced-scene-view .game-motion-position");
    const initial = await actor.evaluate(el => el.style.left);
    await choice.click();
    await expect(page.locator(".advanced-game-scene")).toHaveAttribute("data-phase", "selected");
    await expect(page.locator(".advanced-scene-view [data-story-outcome=dialogue]")).toBeVisible();
    expect(await actor.evaluate(el => el.style.left)).toBe(initial);
    await expect(page.locator(".advanced-game-scene .avatar-art")).toHaveAttribute("data-expression", "neutral");
  });
}

test("C1 Day 3 has four focused screens and no expandable panels or text inputs", async ({ page, context }) => {
  await openGame(page, context, "C1:3");
  const game=page.locator("[data-c1-focused]");
  await expect(game.getByText(/Prüfe die Belege/)).toBeVisible();
  await expect(game.getByText(/Keine Vergleichsgruppe; alternative Erklärungen/)).toBeVisible();
  for(const action of ["Weiter","Weiter","Bilanz ansehen"]){
    await expect(game.locator("details,textarea,input,select")).toHaveCount(0);
    await game.getByRole("group",{name:"Wähle eine Antwort"}).getByRole("button").first().click();
    await game.getByRole("button",{name:"Antwort bestätigen"}).click();
    await expect(game.getByRole("status",{name:"Folge deiner Entscheidung"})).toBeFocused();
    await expect(game.locator(".actions .command-primary")).toHaveCount(1);
    await game.getByRole("button",{name:action,exact:true}).click();
  }
  await expect(game.getByRole("heading",{name:"Mission abgeschlossen!"})).toBeFocused();
  await expect(game.getByRole("button",{name:"Erneut spielen"})).toBeVisible();
  await expect(game.locator("details,textarea,input,select")).toHaveCount(0);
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
  const room = page.locator(".a1-scene-room");
  const lamp = room.getByRole("button", { name: "Lampe, rot" });
  const actor = room.locator(".game-motion-position");
  // The story header makes the room taller than the old standalone game.
  // Bring the whole scene into view, not just the target button, before
  // recording motion. Otherwise the avatar can start below the viewport.
  await room.scrollIntoViewIfNeeded();
  await actor.scrollIntoViewIfNeeded();
  await expect(actor).toBeInViewport({ ratio: 1 });
  await expect(lamp).toBeInViewport({ ratio: 1 });
  await walk(page, ".a1-scene-room .game-motion-position", () => lamp.click());
  await expect(lamp).toHaveAttribute("data-found", "true");
  await expect(page.getByRole("button", { name: "Next round" })).toBeFocused();
});

test("the visual room game moves to the selected key", async ({ page, context }) => {
  await openGame(page, context, "A1-12.1");
  const key = page.getByRole("button", { name: "Select Schlüssel" });
  await page.locator(".a1-room-scene").scrollIntoViewIfNeeded();
  await key.scrollIntoViewIfNeeded();
  // A visible icon must also be reachable by a real tap, including on narrow screens.
  await expect.poll(() => key.evaluate(button => {
    const box = button.getBoundingClientRect();
    const stack = document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    if (button.contains(stack[0])) return "reachable";
    const css = getComputedStyle(button);
    return JSON.stringify({ box, pointer: css.pointerEvents, position: css.position, clip: css.clipPath,
      hits: stack.slice(0, 4).map(node => node.tagName + "." + node.className) });
  })).toBe("reachable");
  await walk(page, ".a1-visual-game .game-motion-position", () => key.click());
  await expect(key).toHaveAttribute("aria-pressed", "true");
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

test("B2 Day 22 records three decisions without walking during discussion", async ({ page, context }) => {
  await openGame(page, context, "B2:22");
  const game=page.locator("[data-b2-focused]");
  const answer=game.getByRole("button", {name:/Könnten Sie mir bis Freitag mitteilen/});
  await answer.click();
  const world=game.locator(".world");
  const initial=await world.getAttribute("style");
  const chosen=await answer.locator(".command-label").textContent();
  await game.getByRole("button",{name:"Antwort bestätigen"}).click();
  await expect(world).toHaveAttribute("style",initial);
  await expect(world).not.toHaveClass(/walking/);
  await expect(world.locator("[data-story-outcome=decision]")).toBeVisible();
  await expect(game.getByRole("button",{name:"Weiter",exact:true})).toBeVisible();
  await game.getByRole("button",{name:"Weiter",exact:true}).click();
  await expect(world.locator(".story-scene-trail")).toContainText(chosen);
  for(const action of ["Weiter","Bilanz ansehen"]){
    await game.getByRole("group",{name:"Wähle eine Antwort"}).getByRole("button").first().click();
    await game.getByRole("button",{name:"Antwort bestätigen"}).click();
    await expect(game.locator(".actions .command-primary")).toHaveCount(1);
    await game.getByRole("button",{name:action,exact:true}).click();
  }
  await expect(game.getByRole("heading",{name:"Mission abgeschlossen!"})).toBeVisible();
  await expect(game.locator(".world")).toHaveClass(/arrived/);
  await expect(game.locator("details,textarea,input,select")).toHaveCount(0);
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

  await page.evaluate(() => window.gameAudit.open("B1:1", true));
  const story=page.locator(".b1-story-adventure");
  const begin=story.getByRole("button",{name:"Abenteuer starten",exact:true});
  await expect(begin).toBeInViewport();
  await expect(story.getByRole("button",{name:/anhören/i})).toHaveCount(1);
  await begin.click();
  const objects=story.locator(".b1-story-hotspots button");
  for(let i=0;i<3;i++){
    await objects.nth(i).click();
    await story.getByRole("button",{name:/^Untersuchen:/}).click();
  }
  await story.getByRole("button",{name:"Zum Gespräch",exact:true}).click();
  const choice=story.getByRole("group",{name:"Wähle eine Antwort"}).getByRole("button").first();
  await expect(choice).toBeInViewport();
  await expect(story.getByRole("button",{name:/anhören/i})).toHaveCount(1);
  await choice.click();
  await expect(story.getByRole("button",{name:/anhören/i})).toHaveCount(1);
  await story.getByRole("button",{name:"Weiter zur Mission",exact:true}).click();
  await expect(story.getByRole("heading",{name:"Meine Zukunft"})).toBeVisible();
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
  await openGame(page, context, "A1-3");
  await dragToDestination(page, page.getByRole("button", { name: /Supermarkt betreten/ }));
  await expect(page.getByText("Guten Tag! Kann ich Ihnen helfen?")).toBeVisible();
});

for (const [id, target, feedback] of [
  ["A2:1", /^Leon/, /Auftrag erfüllt/],
]) {
  test(id + " dragging to a destination uses the normal gameplay result", async ({ page, context }) => {
    await openGame(page, context, id);
    await dragToDestination(page, page.getByRole("button", { name: target }));
    await expect(page.getByRole("status").filter({ hasText: feedback })).toBeVisible();
  });
}

test("B1 dragging to a story object uses the normal discovery path",async ({page,context})=>{
  await openGame(page,context,"B1:4");
  const story=page.locator(".b1-story-adventure");
  const target=page.getByRole("button",{name:"WG",exact:true});
  await expect(target).toBeVisible();
  await expect(target).toHaveAttribute("aria-pressed","false");
  await dragToDestination(page,target);
  await expect(target).toHaveAttribute("aria-pressed","true");
  await story.getByRole("button",{name:/^Untersuchen:/}).click();
  await expect(story.getByText("430 € warm, gemeinsames Bad und Küche.",{exact:true})).toBeVisible();
  await expect(story.getByText("1 / 3 entdeckt",{exact:true})).toBeVisible();
});

test("C1 newsroom supports keyboard selection and the single confirmation action", async ({ page, context }) => {
  await openGame(page, context, "C1:3");
  const game=page.locator("[data-c1-focused]");
  const answer=game.getByRole("button",{name:"Datengrundlage, Zeitraum und alternative Erklärungen."});
  await answer.focus();
  await page.keyboard.press("Enter");
  await expect(answer).toHaveAttribute("aria-pressed","true");
  await game.getByRole("button",{name:"Antwort bestätigen"}).focus();
  await page.keyboard.press("Enter");
  await expect(game.getByRole("button",{name:"Weiter",exact:true})).toBeVisible();
});

test("A2 railway accepts keyboard platform selection", async ({ page, context }) => {
  await openGame(page, context, "A2:11");
  await page.getByRole("button", { name: "Zug RE 21" }).click();
  await expect(page.getByText(/Zieh die Figur zum Ziel/)).toBeVisible();
  await page.getByRole("button", { name: "Gleis 2", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: /^Du bist eingestiegen\.$/ })).toHaveText("Du bist eingestiegen.");
});

 test("B2 career decision supports keyboard tap and one confirm action",async ({page,context})=>{
 await openGame(page,context,"B2:4");
 const game=page.locator("[data-b2-focused]");
 await game.getByRole("group",{name:"Wähle eine Antwort"}).getByRole("button").first().click();
 await game.getByRole("button",{name:"Antwort bestätigen"}).focus();
 await page.keyboard.press("Enter");
 await expect(game.getByRole("status",{name:"Folge deiner Entscheidung"})).toBeFocused();
 await expect(game.getByRole("button",{name:"Weiter"})).toBeVisible();
 });
