import React from "react";
import { fireEvent, render, screen, act } from "@testing-library/react";
import WorkbookSelection from "./WorkbookSelection";
import FalowenLive from "./FalowenLive";
import { liveCall, requestLive } from "./liveCall";
import {
  currentSentence,
  workbookContext,
  selectedLessonText,
} from "../services/workbookHelp";
import { registerAssessmentRestriction } from "../utils/assessmentRestrictions";
import { requestStudyBuddyReply } from "../services/studyBuddyService";
import { callAI } from "../services/aiClient";
jest.mock("../services/aiClient", () => ({ callAI: jest.fn() }));
jest.mock("../firebase", () => ({}));
jest.mock("./liveCall", () => ({
  liveCall: jest.fn(),
  requestLive: jest.fn(),
}));

const location = {
  pathname: "/campus/course/a2-day-21-ein-wochenende-planen-workbook",
  search: "?secret=private",
};
beforeEach(() => {
  process.env.REACT_APP_STUDY_BUDDY_WORKBOOK = "1";
});
afterEach(() => {
  delete process.env.REACT_APP_STUDY_BUDDY_WORKBOOK;
  window.getSelection().removeAllRanges();
});

test("only the requested stem reaches chat, without adjacent personal details", async () => {
  render(
    <section data-buddy-section="lesen">
      <h2>private name</h2>
      <strong data-buddy-number="3" data-buddy-stem="Wann ist der Termin?" />
      <strong data-buddy-number="4" data-buddy-stem="Other question" />
      <textarea defaultValue="private draft" />
    </section>,
  );
  const message = "Explain question 3";
  const lessonContext = workbookContext(location, message);
  expect(lessonContext.activeView).toBe("lesen");
  callAI.mockResolvedValue({ reply: "Hint" });
  await requestStudyBuddyReply({
    message,
    level: "A2",
    idToken: "test",
    lessonContext,
  });
  const payload = JSON.stringify(callAI.mock.calls[0][0].payload);
  expect(payload).toContain("Wann ist der Termin?");
  expect(payload).not.toMatch(/private|Other question/);
  delete process.env.REACT_APP_STUDY_BUDDY_WORKBOOK;
  expect(workbookContext(location, message)).toBeUndefined();
});

test.each(["A1", "A2", "B1", "B2", "C1", "C2"])(
  "recognises %s lesson without progress",
  (level) => {
    const data = workbookContext(
      {
        pathname: "/campus/course/lesson/" + level + "/3",
        search: "?view=lesen",
      },
      "help",
    );
    expect(data.level).toBe(level);
    expect(data.day).toBe(3);
    expect(data.progress).toBeUndefined();
  },
);

test("selected lesson text is queued for editing and restricted outside lessons and during tests", () => {
  const compose = jest.fn();
  render(
    <>
      <div data-buddy-lesson="">
        <p>einen Termin</p>
      </div>
      <aside>private</aside>
      <WorkbookSelection location={location} compose={compose} />
    </>,
  );
  const select = (node) => {
    window.getSelection().selectAllChildren(node);
    fireEvent(document, new Event("selectionchange"));
  };
  select(screen.getByText("private"));
  expect(selectedLessonText(location)).toBe("");
  select(screen.getByText("einen Termin"));
  expect(compose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Explain grammar"));
  expect(compose).toHaveBeenCalledWith(
    "Explain the German grammar “einen Termin”",
  );
  let release;
  act(() => {
    release = registerAssessmentRestriction();
  });
  expect(selectedLessonText(location)).toBe("");
  expect(screen.queryByText("Translate")).toBeNull();
  act(() => release());
});

test("sentence respects the caret, selected text and 300 character cap", () => {
  const field = document.createElement("textarea");
  field.value = "Hallo! Ich komme. Bis morgen.";
  field.setSelectionRange(11, 11);
  expect(currentSentence(field)).toBe("Ich komme.");
  field.setSelectionRange(7, 10);
  expect(currentSentence(field)).toBe("Ich");
  field.value = "x".repeat(400);
  expect(currentSentence(field)).toHaveLength(300);
});

test("write during the same call, preview locally and send only the approved edit", async () => {
  const proto = HTMLDialogElement.prototype;
  proto.show = proto.showModal = function () {
    this.open = true;
  };
  proto.close = function () {
    this.open = false;
  };
  const ask = jest.fn(() => true),
    end = jest.fn();
  requestLive.mockResolvedValue({ mock: false, seconds: 120 });
  liveCall.mockImplementation(({ update }) => ({
    start: () => update({ connected: true }),
    ask,
    end,
  }));
  render(
    <>
      <section data-buddy-section="schreiben">
        <textarea aria-label="A2 German writing draft" />
      </section>
      <FalowenLive location={location} token="test" />
    </>,
  );
  fireEvent.click(await screen.findByText("Start live practice"));
  fireEvent.click(screen.getByText("Write while talking"));
  const field = screen.getByLabelText("A2 German writing draft");
  fireEvent.change(field, { target: { value: "Private. Ich komme." } });
  fireEvent.click(screen.getByText("Return to tutor"));
  fireEvent.click(screen.getByText("Preview current sentence"));
  const input = screen.getByLabelText("Question for Study Buddy");
  expect(input.value).toBe("Ich komme.");
  expect(ask).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "Ich komme heute." } });
  fireEvent.click(screen.getByText("Ask Study Buddy"));
  expect(ask).toHaveBeenCalledWith("Ich komme heute.");
  expect(liveCall).toHaveBeenCalledTimes(1);
  expect(end).not.toHaveBeenCalled();
});
