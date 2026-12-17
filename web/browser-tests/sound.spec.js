import { expect, test } from "@playwright/test";
import { instrumentAudio, playAndMeasure, signal } from "./sound-evidence.js";

test.beforeEach(async ({ context, page }) => {
  await instrumentAudio(context);
  await context.route("**/*", route =>
    new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await page.goto("/browser-tests/sound.html");
});

test("trusted typing and delayed workbook confirmation produce native audio samples", async ({ page }, info) => {
  await expect.poll(async () => (await signal(page)).soundtrackContexts).toBe(1);
  expect((await signal(page)).contexts).toBe(0);
  const editor = page.getByRole("textbox", { name: "Example answer" });
  if (info.project.use.hasTouch) await editor.tap();
  else await editor.click();
  await editor.pressSequentially("audio", { delay: 110 });
  await expect(editor).toHaveValue("audio");
  await expect.poll(async () => (await signal(page)).starts).toBeGreaterThan(0);
  await expect.poll(async () => (await signal(page)).peak).toBeGreaterThan(.006);
  await playAndMeasure(page, info, "Save workbook", 2);
  await expect(page.locator(".toast[data-variant=success]")).toContainText("Workbook saved");
  expect((await signal(page)).contexts).toBe(1);
});

test("game object, correct, retry and completion cues share one live audio output", async ({ page }, info) => {
  await playAndMeasure(page, info, "Pick an object", 2);
  await playAndMeasure(page, info, "Correct answer", 2);
  await playAndMeasure(page, info, "Incorrect answer", 1);
  await playAndMeasure(page, info, "Finish mission", 4);
  expect((await signal(page)).contexts).toBe(1);
});

test("higher-priority game feedback interrupts a live cue and rejects a lower-priority cue", async ({ page }, info) => {
  // Unlock and measure native audio first. Wait for that cue to finish so
  // the sequence starts from a known idle state on every browser.
  await playAndMeasure(page, info, "Pick an object", 2);
  await expect.poll(() => page.evaluate(() => window.audioEvidence.activeOscillators)).toBe(0);
  const previous = await signal(page);
  // A single trusted gesture dispatches the three cues synchronously:
  // select (2 notes), complete (4 notes), select (must be suppressed).
  // Unlike separate taps, this cannot miss the overlap on slow WebKit CI.
  await playAndMeasure(page, info, "Interrupt and protect completion cue", 6);
  const current = await signal(page);
  expect(current.starts - previous.starts).toBe(6);
  expect(current.cancellations - previous.cancellations).toBe(2);
  expect(current.contexts).toBe(1);
});

test("returning from a suspended context recovers without recreating it", async ({ page }, info) => {
  await playAndMeasure(page, info, "Pick an object", 2);
  await page.evaluate(async () => {
    window.dispatchEvent(new Event("pagehide"));
    await window.audioEvidence.context.suspend();
    window.dispatchEvent(new Event("pageshow"));
  });
  await playAndMeasure(page, info, "Correct answer", 2);
  expect(await signal(page)).toMatchObject({ contexts: 1, state: "running" });
});

test("workbook and game mute agree across reload and success remains visible with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Feedback sounds" }).click();
  await expect(page.getByRole("button", { name: "Spielton" })).toHaveAttribute("aria-pressed", "false");
  await page.goto("/browser-tests/sound.html");
  await expect(page.getByRole("button", { name: "Feedback sounds" })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Correct answer", exact: true }).click();
  await page.getByRole("textbox", { name: "Example answer" }).pressSequentially("muted");
  await page.getByRole("button", { name: "Save workbook" }).click();
  const toast = page.locator(".toast[data-variant=success]");
  await expect(toast).toBeVisible();
  await expect(toast).toHaveCSS("animation-name", "none");
  expect(await signal(page)).toMatchObject({ contexts: 0, soundtrackContexts: 0, starts: 0, peak: 0 });
});
