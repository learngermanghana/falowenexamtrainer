import { groupFeedback, improved } from "./lessonFeedback";
import { lessonView, lessonTabs } from "../data/advancedLessonTabs";

test("four primary tabs and legacy routes", () => {
  expect(lessonTabs.map(item => item.label)).toEqual(["Learn", "Speak", "Write", "My Notes", "Resources"]);
  expect(lessonView("finish", "C1")).toBe("write");
  expect(lessonView("review", "B2")).toBe("learn");
  expect(lessonView("review", "C1")).toBe("revision");
});

test("latest marked attempt per assignment across pages, isolated by learner and level", () => {
  const records = Array.from({ length: 60 }, (_, id) => ({
    userId: "one", level: "C1", day: 6, writingTaskId: "a", createdAt: id + 1, score: id, maxScore: 100, id,
  }));
  const latest = records[59];
  const result = groupFeedback([...records,
    { ...latest, id: 62, createdAt: 65, score: null },
    { ...latest, id: 63, createdAt: 66, userId: "two" },
    { ...latest, id: 64, createdAt: 67, level: "B2" },
    { ...latest, id: 65, createdAt: 68, writingTaskId: "b" },
  ], "one", "C1");
  expect(result.length).toBe(2);
  expect(result[1].attempts.length).toBe(60);
  expect(result[1].attempts[0]).toBe(latest);
  expect(improved(result[1].attempts)).toBe(true);
  expect(improved([{ score: 60, maxScore: 100 }, { score: 7, maxScore: 10 }])).toBe(false);
});
