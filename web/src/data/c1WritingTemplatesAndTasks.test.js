import { C1_FORMAL_EMAIL_TEMPLATE } from "./c1FormalEmailTemplate";
import { C1_WRITING_CHEAT_SHEET } from "./writingCheatSheets";
import { C1_APPROVED_OPINION_ESSAY_TEMPLATE } from "./c1ApprovedOpinionEssayTemplate";
import { EXAM_WRITING_MODULES } from "./examWritingWorkspace";

describe("C1 writing practice template consistency", () => {
  test("formal email template is shared between Course Book cheat sheet and Exams Room", () => {
    const section = C1_WRITING_CHEAT_SHEET.find(({ id }) => id === "c1-formal-letter-template");
    expect(section).toBeDefined();
    expect(section.items).toBe(C1_FORMAL_EMAIL_TEMPLATE);
    expect(section.items).toHaveLength(7);
    expect(section.items[0].meaning).toContain("Betreff:");
    expect(section.items[1].meaning).toContain("Sehr geehrte Damen und Herren,");
    expect(section.items[2].meaning).toContain("Eingangs möchte ich betonen");
    expect(section.items[2].meaning).toContain("mein Anliegen bezüglich");
    expect(section.items[5].meaning).toContain("Als tragfähigen Kompromiss");
    expect(section.items[5].meaning).toContain("Dadurch ließe sich");
    expect(section.items[6].meaning).toContain("Mit freundlichen Grüßen");
  });

  test("C1 opinion template shares six English-guided paragraphs and German examples with the cheat sheet", () => {
    const paragraphs = C1_APPROVED_OPINION_ESSAY_TEMPLATE.split(/\n\n+/);
    const section = C1_WRITING_CHEAT_SHEET.find(({id}) => id === "c1-opinion-essay-template");
    expect(paragraphs).toHaveLength(6);
    expect(section.items.map(item => item.meaning)).toEqual(paragraphs);
    expect(section.items.slice(1).every(item => item.grammar && item.example)).toBe(true);
    expect(paragraphs[1]).toContain("In Anbetracht");
    expect(paragraphs[2]).toContain("am Beispiel");
    expect(paragraphs[3]).toContain("Ungeachtet");
    expect(paragraphs[4]).toContain("Eine erfolgversprechende Möglichkeit");
    expect(paragraphs[5]).toMatch(/^Zusammenfassend lässt sich sagen/);
    expect(paragraphs[1]).toContain("[state what you think is essential");
    expect(paragraphs[3]).toContain("in the accusative");
    expect(paragraphs[5]).toContain("using a plural subject");
    expect(section.items.every(item => item.example && !item.example.includes("["))).toBe(true);
    expect(section.items[5].example).toContain("Weiterbildung ist von großer Bedeutung.");
    expect(C1_APPROVED_OPINION_ESSAY_TEMPLATE).not.toContain("Nichtsdestoweniger");
  });

  test("C1 Exams Room has 10 unique four-point tasks in each of two parts", () => {
    const [discussion, email] = EXAM_WRITING_MODULES.C1.parts;
    expect(discussion.tasks).toHaveLength(10);
    expect(email.tasks).toHaveLength(10);
    expect(discussion.tasks.every(t => t.points.length === 4)).toBe(true);
    expect(email.tasks.every(t => t.points.length === 4 && t.register === "formal")).toBe(true);
    expect(new Set([...discussion.tasks, ...email.tasks].map(t => t.id)).size).toBe(20);
    expect(discussion.description).toMatch(/50 minutes/);
    expect(email.description).toMatch(/25 minutes/);
  });
});
