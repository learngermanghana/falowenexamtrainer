import { getGuidedWritingTemplate } from "./guidedWritingTemplates";
import {
  B2_WRITE_DAYS,
  B2_WRITING_TASKS,
  getB2WritingTask,
} from "./b2WritingTasks";

describe("B2 Goethe-style writing tasks", () => {
  test("only the seven rotating Write days have B2 writing tasks", () => {
    expect(B2_WRITE_DAYS).toEqual([4, 8, 12, 16, 20, 24, 28]);
    expect(Object.keys(B2_WRITING_TASKS).map(Number)).toEqual(B2_WRITE_DAYS);
  });

  test("every B2 Write day has exactly four concise content points", () => {
    B2_WRITE_DAYS.forEach((day) => {
      const task = getB2WritingTask(day);
      expect(task.bullets).toHaveLength(4);
      task.bullets.forEach((bullet) => {
        expect(bullet.length).toBeGreaterThan(20);
        expect(bullet.length).toBeLessThan(120);
        expect(bullet).toMatch(/\.$/);
      });
    });
  });

  test("opinion and formal tasks use the correct minimum word counts", () => {
    [4, 8, 12, 20].forEach((day) => {
      const task = getB2WritingTask(day);
      expect(task.type).toBe("opinion");
      expect(task.minimumWords).toBe(150);
      expect(task.note).toContain("mindestens 150 Wörter");
    });

    [16, 24, 28].forEach((day) => {
      const task = getB2WritingTask(day);
      expect(task.type).toBe("formal");
      expect(task.minimumWords).toBe(100);
      expect(task.note).toContain("mindestens 100 Wörter");
    });
  });

  test("the opinion editor uses the English-guided B2 scaffold", () => {
    const template = getB2WritingTask(4).starterTemplate;
    expect(template).toBe(getGuidedWritingTemplate("B2", "opinion"));
    expect(template.split(/\n\n/)).toHaveLength(5);
    expect(template).toContain("[explain why you take this position");
    expect(template).toContain("[describe a specific alternative using zu + infinitive]");
    expect(template).toContain("Zusammenfassend lässt sich sagen");
  });

  test("the formal editor prompts for all four task points", () => {
    const template = getB2WritingTask(28).starterTemplate;
    expect(template).toBe(getGuidedWritingTemplate("B2", "formal"));
    expect(template).toContain("Betreff: [name the issue briefly]");
    for (const point of ["first", "second", "third", "fourth"]) {
      expect(template).toContain(`address the ${point} task point`);
    }
    expect(template).toContain("Mit freundlichen Grüßen");
  });

  test("Day 4 and Day 28 keep the requested exam wording", () => {
    expect(getB2WritingTask(4).bullets).toEqual([
      "Äußern Sie Ihre Meinung zu Plastikverpackungen im Alltag.",
      "Nennen Sie Gründe, warum Plastikverpackungen so verbreitet sind.",
      "Nennen Sie andere Möglichkeiten, Dinge im Alltag zu verpacken.",
      "Nennen Sie Vorteile der anderen Verpackungen.",
    ]);

    expect(getB2WritingTask(28).bullets).toEqual([
      "Bitten Sie um Verständnis für Ihre Situation.",
      "Beschreiben Sie, womit Sie beschäftigt sind.",
      "Machen Sie einen Vorschlag für die kommenden Tage.",
      "Zeigen Sie Verständnis für die Arbeitssituation in der Firma.",
    ]);
  });
});
