import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const result = {
  version: 1, language: "german", level: "C1", day: 3, assignmentKey: "C1-1.3", topic: "Fake News und Algorithmen",
  materials: {
    original: [{ claim: "Informationsquellen prüfen", reason: "Ein Quellenvergleich stärkt die Glaubwürdigkeit.", example: "Eine Behauptung anhand des Originalberichts prüfen." }],
    suggested: [
      { claim: "Meinungsfreiheit schützen", reason: "Pauschale Eingriffe können legitime Kritik unterdrücken.", example: "Satire im Netz kennzeichnen." },
      { claim: "Medienkompetenz stärken", reason: "Übung hilft dabei, Desinformation zu erkennen.", example: "Mit fiktiven Nachrichten einen Faktencheck durchführen." },
    ],
    vocabulary: [{ term: "die Glaubwürdigkeit", meaning: "credibility" }, { term: "Maßstäbe setzen", meaning: "to set standards" }],
    phrases: ["Vor diesem Hintergrund vertrete ich die Auffassung, dass …"],
    mistakes: [{ wrong: "ein Frage", correct: "eine Frage", reason: "Frage ist feminin." }],
  },
};
const draft = "Meiner Auffassung nach müssen wir Quellen sorgfältig prüfen. Das ist ein Frage der Medienkompetenz.";
const marking = {
  score: 18, maxScore: 25, rubric: { task: 4, coherence: 4, grammar: 3, lexis: 3, overall: 18 },
  summary: "Your argument is relevant. Fix the article before Frage.",
  corrections: [{ wrong: "ein Frage", correct: "eine Frage", reason: "Frage is feminine." }],
  referenceMaterials: result,
};

async function setup(page, { omitAppendix = false, failFirstSave = false } = {}) {
  const requests = [];
  await page.route("**/src/context/AuthContext.js*", route => route.fulfill({
    contentType: "text/javascript",
    body: `
      const level = new URLSearchParams(location.search).get("level") || "C1";
      const auth = { idToken: "browser-fixture", user: { uid: "browser-fixture" }, studentProfile: { level, program: "german" } };
      export const useAuth = () => auth;
      export const AuthProvider = ({children}) => children;
    `,
  }));
  await page.route("**/src/services/referenceBank.js*", route => route.fulfill({
    contentType: "text/javascript",
    body: `
      const entries = new Map();
      let failNextSave = ${JSON.stringify(failFirstSave)};
      export const saveReferenceEntry = async (user, entry) => {
        if (failNextSave) { failNextSave = false; throw Object.assign(new Error("Offline"), { code: "unavailable" }); }
        const exists = entries.has(entry.assignmentKey);
        entries.set(entry.assignmentKey, { ...entry, uid: user.uid, revision: { step: 0, dueAt: Date.now() - 1000 } });
        return exists ? "updated" : "saved";
      };
      export const loadReferenceBank = async (uid) => [...entries.values()].filter(entry => entry.uid === uid);
      export const savePersonalNotes = async (user, entry, notes) => {
        const current = entries.get(entry.assignmentKey);
        if (!current || current.uid !== user.uid) throw new Error("Saved entry not found.");
        const personalNotes = notes.trim();
        entries.set(entry.assignmentKey, { ...current, personalNotes });
        return personalNotes;
      };
      export const reviewReferenceEntry = async (user, entry) => {
        const revision = { step: 1, dueAt: Date.now() + 3 * 86400000 };
        entries.set(entry.assignmentKey, { ...entry, revision });
        return revision;
      };
    `,
  }));
  await page.route("**/writing/mark", async route => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    requests.push(route.request().postDataJSON());
    const response = { ...marking };
    if (omitAppendix) delete response.referenceMaterials;
    else if (requests.length > 1) {
      response.referenceMaterials = structuredClone(result);
      response.referenceMaterials.materials.phrases.push("Dabei ist zu berücksichtigen, dass …");
    }
    await route.fulfill({ json: response, headers });
  });
  return requests;
}

test("Day 3 marking, replacement, recall, transfer and PDF", async ({ page }, testInfo) => {
  const requests = await setup(page);
  await page.goto("/browser-tests/reference-bank.html");
  await page.getByRole("textbox", { name: "Your opinion essay" }).fill(draft);
  await page.getByRole("button", { name: "Analyse my text" }).click();
  await expect(page.getByText(marking.summary, { exact: false }).first()).toBeVisible();
  expect(requests[0].referenceBank.day).toBe(3);
  // Successful marking automatically saves the reference entry.
  await expect(page.getByText("Reference Bank entry saved.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Reference Bank" })).toBeVisible();
  await page.getByRole("button", { name: "Analyse again" }).click();
  await expect(page.getByText("Reference Bank entry updated.")).toBeVisible();
  expect(requests).toHaveLength(2);
  await page.getByRole("link", { name: "Open Reference Bank" }).click();
  await expect(page.getByRole("navigation", { name: "C1 Course Book sections" }).getByRole("button", { name: "Reference Bank" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: result.topic })).toHaveCount(1);
  await page.getByRole("button", { name: "Edit personal notes" }).click();
  await page.getByRole("textbox", { name: "Personal notes" }).fill("Quellen kritisch prüfen.");
  await page.getByRole("button", { name: "Save notes" }).click();
  await expect(page.getByText("Personal notes saved.")).toBeVisible();
  await expect(page.getByText("Quellen kritisch prüfen.", { exact: true })).toBeVisible();
  await expect(page.getByRole("article").getByText(/Due for revision/)).toBeVisible();
  await page.getByRole("button", { name: "Test my memory" }).click();
  await expect(page.getByText("Informationsquellen prüfen", { exact: false })).toHaveCount(0);
  const reveal = page.getByRole("button", { name: "Reveal reference arguments" });
  await expect(reveal).toBeDisabled();
  await page.getByRole("textbox", { name: /Recall at least one/ }).fill("Quellen prüfen, um Behauptungen zu vergleichen.");
  await reveal.click();
  await expect(page.getByRole("heading", { name: "Ergänzende Argumente der KI" })).toBeVisible();
  await page.getByRole("button", { name: "I remembered it" }).click();
  await expect(page.getByText(/Learning · 1\/4 reviews/)).toBeVisible();
  await page.getByRole("button", { name: "Test my memory" }).click();
  await page.getByRole("button", { name: "Practise on a new topic" }).click();
  await expect(page.getByText(/öffentliche Bibliotheken/)).toBeVisible();
  await page.getByRole("button", { name: "Try another topic" }).click();
  await expect(page.getByText(/Vier-Tage-Woche/)).toBeVisible();
  await page.getByRole("button", { name: "Close practice" }).click();
  await page.getByText("View revision materials").click();
  await expect(page.getByText("Dabei ist zu berücksichtigen, dass …", { exact: true }).first()).toBeVisible();
  await page.getByRole("searchbox", { name: "Search" }).fill("glaubwurdigkeit");
  await expect(page.getByRole("heading", { name: result.topic })).toBeVisible();
  await page.getByRole("combobox", { name: "Topic" }).selectOption(result.topic);
  await page.getByRole("checkbox", { name: "Select Day 3" }).check();

  expect(await page.locator(".reference-bank").evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("c1-reference-bank.png"), fullPage: true });
  for (const name of ["Export Day 3", "Export selected topics (1)", "Export complete bank"]) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name, exact: true }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("Falowen-C1-Reference-Bank.pdf");
    const path = testInfo.outputPath(`${name.split(" ")[1]}.pdf`);
    await download.saveAs(path);
    const pdf = await readFile(path);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.toString("latin1")).toMatch(/\/Count 2\b/);
  }
  await page.getByRole("button", { name: "Lessons", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Course Book", exact: true })).toBeVisible();
});

test("missing materials leave C1 assessment and rubric visible", async ({ page }) => {
  const requests = await setup(page, { omitAppendix: true });
  await page.goto("/browser-tests/reference-bank.html");
  await page.getByRole("textbox", { name: "Your opinion essay" }).fill(draft);
  await page.getByRole("button", { name: "Analyse my text" }).click();
  await expect(page.getByText(marking.summary, { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Save to Reference Bank" })).toHaveCount(0);
  expect(requests).toHaveLength(1);
});


test("a lower-level Course Book does not expose the German C1 Reference Bank", async ({ page }) => {
  const requests = await setup(page);
  await page.goto("/browser-tests/reference-bank.html?course=1&level=B2");
  await expect(page.getByRole("heading", { name: "Course Book", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reference Bank", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reference Bank", exact: true })).toHaveCount(0);
  expect(requests).toHaveLength(0);
});


test("automatic Reference Bank save failure exposes a working retry", async ({ page }) => {
  await setup(page, { failFirstSave: true });
  await page.goto("/browser-tests/reference-bank.html");
  await page.getByRole("textbox", { name: "Your opinion essay" }).fill(draft);
  await page.getByRole("button", { name: "Analyse my text" }).click();
  await expect(page.getByText("Reconnect to save this entry.")).toBeVisible();
  await page.getByRole("button", { name: "Save to Reference Bank" }).click();
  await expect(page.getByText("Reference Bank entry saved.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Reference Bank" })).toBeVisible();
});
