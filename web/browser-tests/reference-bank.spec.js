import { expect, test } from "@playwright/test";

const draft = "Meiner Auffassung nach müssen wir Quellen sorgfältig prüfen. Das ist ein Frage der Medienkompetenz.";
const marking = {
  score: 18, maxScore: 25, rubric: { task: 4, coherence: 4, grammar: 3, lexis: 3, overall: 18 },
  summary: "Your argument is relevant. Fix the article before Frage.",
  corrections: [{ wrong: "ein Frage", correct: "eine Frage", reason: "Frage is feminine." }],
};

async function setup(page, { failFirstSave = false } = {}) {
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
      export const loadReferenceBank = async () => [];
      export const saveReferenceEntry = async () => { throw Error("Unexpected Reference Bank write"); };
      export const savePersonalNotes = async () => {};
      export const reviewReferenceEntry = async () => {};
    `,
  }));
  await page.route("**/src/services/writingProgressService.js*", route => route.fulfill({
    contentType: "text/javascript",
    body: `
      export const loadWritingAttempts = async () => [];
      export const courseWritingDraftVersion = () => null;
      export const watchCourseWritingDraft = () => () => {};
      export const saveCourseWritingDraft = async () => true;
      export const saveWritingAttempt = async () => true;
    `,
  }));
  await page.route("**/src/components/revisionNoteStore.js*", route => route.fulfill({
    contentType: "text/javascript",
    body: `
      const notes = new Map();
      let fail = ${JSON.stringify(failFirstSave)};
      export function watchNotes(uid, level, day, receive) {
        receive([...notes.values()].filter(note => note.level === level && (!day || note.day === day)));
        return () => {};
      }
      export async function saveNote(uid, before, after) {
        if (fail) { fail = false; throw Error("offline"); }
        notes.set(after.id, after);
      }
    `,
  }));
  await page.route("**/writing/mark", async route => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    requests.push(route.request().postDataJSON());
    await route.fulfill({ json: marking, headers });
  });
  return requests;
}

test("C1 marking saves no note automatically; the learner can save and edit the complete attempt", async ({ page }) => {
  const requests = await setup(page);
  const longDraft = draft + "\n\n" + "Eine weitere Überlegung. ".repeat(135).trim();
  await page.goto("/browser-tests/reference-bank.html");
  await page.getByRole("textbox", { name: "Your opinion essay" }).fill(longDraft);
  await page.getByRole("button", { name: "Analyse my text" }).click();
  await expect(page.getByText(marking.summary, { exact: false }).first()).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0]).not.toHaveProperty("referenceBank");
  await expect(page.getByRole("link", { name: "Open Reference Bank" })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "My Notes" })).toHaveCount(0);
  const bookmark = page.getByRole("button", { name: "Save full attempt to My Notes" });
  await bookmark.click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  await expect(note).toHaveValue(longDraft);
  await note.press("ControlOrMeta+End");
  await note.pressSequentially(" Noch ein Satz.");
  await expect(note).toHaveValue(longDraft + " Noch ein Satz.");
  await page.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(page.getByText("Saved to Day 3")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await bookmark.click();
  await expect(note).toHaveValue(longDraft + " Noch ein Satz.");
  expect(requests).toHaveLength(1);
});

test("the learner can retry a manual note save without remarking", async ({ page }) => {
  const requests = await setup(page, { failFirstSave: true });
  await page.goto("/browser-tests/reference-bank.html");
  await page.getByRole("textbox", { name: "Your opinion essay" }).fill(draft);
  await page.getByRole("button", { name: "Analyse my text" }).click();
  await page.getByRole("button", { name: "Save full attempt to My Notes" }).click();
  const save = page.getByRole("button", { name: "Save note", exact: true });
  await save.click();
  await expect(page.getByText("Could not save. Check your connection and try again.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Note", exact: true })).toHaveValue(draft);
  await save.click();
  await expect(page.getByText("Saved to Day 3")).toBeVisible();
  expect(requests).toHaveLength(1);
});

test("the legacy Reference Bank remains reachable only from the C1 Course Book", async ({ page }) => {
  await setup(page);
  await page.goto("/browser-tests/reference-bank.html?course=1&level=B2");
  await expect(page.getByRole("heading", { name: "Course Book", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reference Bank", exact: true })).toHaveCount(0);
  await page.goto("/browser-tests/reference-bank.html?course=1&level=C1");
  await expect(page.getByRole("heading", { name: "Reference Bank", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lessons", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Course Book", exact: true })).toBeVisible();
});

test("C1 Day 29 keeps the targeted speaking revision exercise", async ({ page }) => {
  await setup(page);
  await page.goto("/browser-tests/reference-bank.html?exam=1");
  const picker = page.getByRole("combobox", { name: "Gezielt üben" });
  const speakingDay = await picker.locator('optgroup[label="Sprechen"] option').first().getAttribute("value");
  await picker.selectOption(speakingDay);
  await expect(page.getByRole("heading", { name: /Sprechen · Teil .* · Prüfungstraining/ })).toBeVisible();
});
