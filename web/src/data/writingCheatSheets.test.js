import { A2_WRITING_CHEAT_SHEET, B1_WRITING_CHEAT_SHEET, B2_WRITING_CHEAT_SHEET, C1_WRITING_CHEAT_SHEET, getWritingCheatSheet } from "./writingCheatSheets";

test("C1 retains its vocabulary groups and both writing formats", () => {
  const vocabulary = C1_WRITING_CHEAT_SHEET.filter(({ layout }) => layout !== "template");
  expect(vocabulary).toHaveLength(4);
  for (const { items } of vocabulary) {
    expect(new Set(items.map(({ phrase }) => phrase)).size).toBe(items.length);
    expect(items.every(({ phrase, meaning }) => phrase && meaning)).toBe(true);
  }
  expect(C1_WRITING_CHEAT_SHEET.filter(({ layout }) => layout === "template").map(({ id }) => id))
    .toEqual(["c1-opinion-essay-template", "c1-formal-letter-template"]);
});

test("getWritingCheatSheet returns the C1 sheet for days 1 through 28 only", () => {
  for (let day = 1; day <= 28; day += 1) {
    expect(getWritingCheatSheet("C1", day)).toBe(C1_WRITING_CHEAT_SHEET);
  }

  expect(getWritingCheatSheet("C1", 0)).toEqual([]);
  expect(getWritingCheatSheet("C1", 29)).toEqual([]);
});

test("getWritingCheatSheet returns level-specific A2, B1, B2, and C1 sheets for days 1 through 28", () => {
  const expectedByLevel = {
    A2: A2_WRITING_CHEAT_SHEET,
    B1: B1_WRITING_CHEAT_SHEET,
    B2: B2_WRITING_CHEAT_SHEET,
    C1: C1_WRITING_CHEAT_SHEET,
  };

  Object.entries(expectedByLevel).forEach(([level, expectedSheet]) => {
    for (let day = 1; day <= 28; day += 1) {
      expect(getWritingCheatSheet(level, day)).toBe(expectedSheet);
    }

    expect(getWritingCheatSheet(level, 0)).toEqual([]);
    expect(getWritingCheatSheet(level, 29)).toEqual([]);
  });
});

test("lower levels use separate cheat sheet arrays", () => {
  expect(A2_WRITING_CHEAT_SHEET).not.toBe(B1_WRITING_CHEAT_SHEET);
  expect(B1_WRITING_CHEAT_SHEET).not.toBe(B2_WRITING_CHEAT_SHEET);
  expect(B2_WRITING_CHEAT_SHEET).not.toBe(C1_WRITING_CHEAT_SHEET);
  expect(A2_WRITING_CHEAT_SHEET[0].title).toBe("A2 vocabulary group · Basic connectors");
  expect(B1_WRITING_CHEAT_SHEET[0].title).toBe("B1 vocabulary group · Connectors and structure");
  expect(B2_WRITING_CHEAT_SHEET[0].title).toBe("B2 vocabulary group · Opinion and argument");
});

test("B1 cheat sheet includes the corrected opinion text template", () => {
  const template = B1_WRITING_CHEAT_SHEET.find(
    (section) => section.id === "b1-opinion-text-template",
  );
  const templateText = template.items.map((item) => item.meaning).join(" ");

  expect(template).toEqual(expect.objectContaining({ layout: "template" }));
  expect(templateText).toContain(
    "Heutzutage ist das Thema [name the topic] für viele Menschen wichtig.",
  );
  expect(templateText).toContain(
    "Zusammenfassend lässt sich sagen, dass [sum up your view or recommend something;",
  );
  expect(templateText).not.toContain("Mit freundlichen Grüßen");
});

test("B2 cheat sheet upgrades the opinion template with B2 vocabulary", () => {
  const template = B2_WRITING_CHEAT_SHEET.find(
    (section) => section.id === "b2-opinion-text-template",
  );
  const templateText = template.items.map((item) => item.meaning).join(" ");

  expect(template).toEqual(expect.objectContaining({ layout: "template" }));
  expect(templateText).toContain("gewinnt heutzutage zunehmend an Bedeutung");
  expect(templateText).toContain("darf nicht außer Acht gelassen werden");
  expect(templateText).toContain("[describe a specific alternative using zu + infinitive]");
  expect(template.items.every(({example}) => example && !example.includes("["))).toBe(true);
});

test("getWritingCheatSheet returns no sheet for unsupported levels", () => {
  ["A1", "C2", ""].forEach((level) => {
    expect(getWritingCheatSheet(level, 3)).toEqual([]);
  });
});