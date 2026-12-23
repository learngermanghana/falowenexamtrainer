import {
  getA2B1LessonProfile,
  getA2B1LessonProfiles,
} from "./a2B1LessonProfile";
import { isA2WritingRequired } from "./a2WritingSchedule";
import { isB1WritingRequired } from "./b1WritingSchedule";
import {
  A2_LISTENING_MODES,
  getA2ListeningTask,
} from "./a2ListeningTasks";
import { getB1ListeningTask } from "./b1ListeningTasks";

describe("canonical A2/B1 lesson profiles", () => {
  test.each(["A2", "B1"])("%s has one profile for every course day", (level) => {
    const profiles = getA2B1LessonProfiles(level);
    expect(profiles).toHaveLength(28);
    profiles.forEach((profile, index) => {
      expect(profile.day).toBe(index + 1);
      expect(profile.level).toBe(level);
      expect(profile.sections.reading.visible).toBe(true);
      expect(profile.sections.reading.submitRequired).toBe(true);
      expect(profile.sections.speaking.mode).toBe("practice");
    });
  });

  test("writing visibility and grading come from the canonical writing schedules", () => {
    for (let day = 1; day <= 28; day += 1) {
      const a2 = getA2B1LessonProfile("A2", day);
      const b1 = getA2B1LessonProfile("B1", day);
      expect(a2.sections.writing.visible).toBe(isA2WritingRequired(day));
      expect(a2.sections.writing.submitRequired).toBe(isA2WritingRequired(day));
      expect(b1.sections.writing.visible).toBe(isB1WritingRequired(day));
      expect(b1.sections.writing.submitRequired).toBe(isB1WritingRequired(day));
    }
  });

  test("A2 Teil 4 follows the canonical listening registry", () => {
    for (let day = 1; day <= 28; day += 1) {
      const task = getA2ListeningTask(day);
      const part4 = getA2B1LessonProfile("A2", day).sections.part4;

      if (!task || task.mode === A2_LISTENING_MODES.NONE) {
        expect(part4).toMatchObject({ visible: false, mode: "none", submitRequired: false, contentType: null });
      } else if (task.mode === A2_LISTENING_MODES.SELF_CHECK) {
        expect(part4).toMatchObject({ visible: true, mode: "self-check", submitRequired: false, contentType: "listening" });
      } else {
        expect(part4).toMatchObject({ visible: true, mode: "graded", submitRequired: true, contentType: "listening" });
      }
    }
  });

  test("B1 Teil 4 follows availability, reading fallback and submit semantics", () => {
    for (let day = 1; day <= 28; day += 1) {
      const task = getB1ListeningTask(day);
      const part4 = getA2B1LessonProfile("B1", day).sections.part4;

      if (!task || task.status === "unavailable") {
        expect(part4.visible).toBe(false);
        expect(part4.submitRequired).toBe(false);
      } else if (task.mode === "reading-fallback") {
        expect(part4).toMatchObject({ visible: true, contentType: "reading", sourceMode: "reading-fallback" });
        expect(part4.submitRequired).toBe(Boolean(task.submitRequired));
      } else {
        expect(part4.visible).toBe(true);
        expect(part4.contentType).toBe("listening");
        expect(part4.submitRequired).toBe(Boolean(task.submitRequired));
      }
    }
  });

  test("required submission parts are generated from the same section states", () => {
    for (const level of ["A2", "B1"]) {
      for (let day = 1; day <= 28; day += 1) {
        const profile = getA2B1LessonProfile(level, day);
        const expected = [
          profile.sections.writing,
          profile.sections.reading,
          profile.sections.part4,
        ]
          .filter((section) => section.visible && section.submitRequired)
          .map((section) => `teil${section.partNumber}`);

        expect(profile.requiredSubmissionParts.map((part) => part.partId)).toEqual(expected);
        expect(profile.grading.tutorMarkedParts).toEqual(expected);
      }
    }
  });

  test("assignment identity and timer rules live in the canonical profile", () => {
    expect(getA2B1LessonProfile("A2", 21)).toMatchObject({
      assignmentKey: "A2-8.21",
      timer: {
        level: "A2",
        durationMinutes: 30,
        timedTabs: ["schreiben", "lesen", "hoeren"],
      },
    });
    expect(getA2B1LessonProfile("A2", 25)).toMatchObject({
      assignmentKey: "A2-9.25",
      timer: {
        durationMinutes: 10,
        timedTabs: ["lesen"],
        source: "lesson-profile",
      },
    });
    expect(getA2B1LessonProfile("B1", 22)).toMatchObject({
      assignmentKey: "B1-7.22",
      timer: {
        durationMinutes: 20,
        timedTabs: ["lesen", "hoeren"],
        source: "lesson-profile",
      },
    });
    expect(getA2B1LessonProfile("A2", 24).timer.timedTabs).toEqual(["schreiben", "lesen", "hoeren"]);
    expect(getA2B1LessonProfile("A2", 24).timer.durationMinutes).toBe(30);
    expect(getA2B1LessonProfile("A2", 27).timer.durationMinutes).toBe(45); // Mock exception
    expect(getA2B1LessonProfile("A2", 27).timer.timedTabs).toEqual(["schreiben", "lesen", "hoeren"]);
    expect(getA2B1LessonProfile("B1", 25).timer.timedTabs).toEqual(["schreiben", "lesen", "hoeren"]);

    for (const day of [27, 28]) {
      expect(getA2B1LessonProfile("B1", day)).toMatchObject({
        assignmentKey: `B1-10.${day}`,
        timer: {
          durationMinutes: 30,
          mode: "practice",
          timedTabs: ["schreiben", "lesen", "hoeren"],
        },
      });
    }
    expect(getA2B1LessonProfile("A2", 15).timer).toBeNull();
  });

  test("all timed B1 workbook profiles use 10 minutes per required assessed tab", () => {
    const profiles = getA2B1LessonProfiles("B1");
    const timed = profiles.filter((profile) => profile.timer);
    expect(timed.map((profile) => profile.day)).toEqual([18, 19, 21, 22, 23, 24, 25, 26, 27, 28]);
    for (const profile of timed) {
      const tabs = profile.requiredSubmissionParts.map((part) => part.sectionKey);
      expect(profile.timer.mode).toBe("practice");
      expect(profile.timer.timedTabs).toHaveLength(tabs.length);
      expect(profile.timer.durationMinutes).toBe(tabs.length * 10);
      expect(profile.timer.durationMinutes).toBeGreaterThanOrEqual(10);
    }
  });

  test("critical late-course profiles no longer drift from lesson data", () => {
    expect(getA2B1LessonProfile("A2", 21).sections.part4).toMatchObject({ mode: "graded", submitRequired: true });
    expect(getA2B1LessonProfile("A2", 21).requiredSubmissionParts.map((part) => part.partId)).toEqual(["teil2", "teil3", "teil4"]);
    expect(getA2B1LessonProfile("A2", 24).sections.part4.mode).toBe("graded");
    expect(getA2B1LessonProfile("A2", 25).sections.part4.visible).toBe(false);
    expect(getA2B1LessonProfile("A2", 26).sections.part4.mode).toBe("graded");
    expect(getA2B1LessonProfile("A2", 28).sections.part4.submitRequired).toBe(true);

    expect(getA2B1LessonProfile("B1", 21).sections.part4.visible).toBe(false);
    expect(getA2B1LessonProfile("B1", 22).sections.part4).toMatchObject({
      visible: true,
      contentType: "reading",
      submitRequired: true,
    });
    expect(getA2B1LessonProfile("B1", 23).sections.part4.visible).toBe(false);
  });
});
