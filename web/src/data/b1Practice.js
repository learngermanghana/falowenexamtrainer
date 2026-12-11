import { getB1Story } from "./b1StoryCatalog";

export function getB1PracticePath(topic) {
  if (topic?.level !== "B1" || !getB1Story("B1:" + topic.day)) return null;
  const params = new URLSearchParams({ level: "B1", day: String(topic.day), mode: "practice" });
  return "/campus/games?" + params;
}
