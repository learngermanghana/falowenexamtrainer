import { __TESTING__ } from "./B1WorkbookWritingCheatSheetInjector";

const buildWritingRoot = () => {
  const root = document.createElement("div");
  root.innerHTML = `
    <section>
      <h2>Teil 2 · Schreiben (Assignment)</h2>
      <div data-writing-task>Writing task</div>
      <div data-course-inline-practice="writing">Writing workspace</div>
    </section>
  `;
  return root;
};

describe("B1 Day 20 Teil 2 Schreiben video", () => {
  test("removes a legacy injected card without affecting the writing workspace", () => {
    const root = buildWritingRoot();
    const writingSection = root.querySelector("section");
    const staleCard = document.createElement("section");
    staleCard.setAttribute(__TESTING__.WRITING_VIDEO_CARD_ATTRIBUTE, "true");
    writingSection.appendChild(staleCard);

    expect(__TESTING__.ensureWritingVideoCard(root, 20)).toEqual({
      mounted: false,
      reason: "unmapped",
      day: 20,
    });
    expect(root.querySelector(`[${__TESTING__.WRITING_VIDEO_CARD_ATTRIBUTE}]`)).toBeNull();
    expect(root.querySelector('[data-course-inline-practice="writing"]')).toHaveTextContent("Writing workspace");
  });
});
