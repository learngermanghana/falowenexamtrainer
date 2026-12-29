import { b2WritingIdeas } from "./b2WritingIdeas";
import { c1PreparedDay18WritingIdeas, c1WritingIdeas } from "./c1WritingIdeas";

const byLevel = { B2: b2WritingIdeas, C1: c1WritingIdeas };

export const getWritingIdeas = (level, day, promptPoints) => {
  const sourceDay = Number(day);
  // The production content preparation standardizes C1 Day 18 to four points.
  // The source workbook also supports its original five-point practice prompt.
  const preparedDay18 = level === "C1" && sourceDay === 18 &&
    /^Erklären Sie, welche Bedeutung gesellschaftlicher Zusammenhalt/.test(promptPoints?.[0] ?? "");
  const groups = preparedDay18 ? c1PreparedDay18WritingIdeas : byLevel[level]?.[sourceDay];
  if (!Array.isArray(groups) || !Array.isArray(promptPoints)) return [];
  let points = promptPoints.filter(Boolean);
  // B2 opinion practice sometimes wraps the four required content points in
  // generic opening and closing instructions already covered by Cheat Sheet.
  if (level === "B2" && points.length === 6 && groups.length === 4 &&
      /^Einleitung:/i.test(points[0]) && /^Schluss:/i.test(points[5])) {
    points = points.slice(1, -1);
  }
  if (points.length !== groups.length) return [];
  return points.map((heading, index) => ({ heading, options: groups[index] }));
};
