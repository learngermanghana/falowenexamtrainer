export const B1_DAY2_LISTENING_MARKER = "B1-1.2-HOEREN-V2";
const isDay2 = key => String(key || "").trim().toUpperCase() === "B1-1.2";
const hasMarker = text => String(text || "").split(/\r?\n/).some(line=>line.trim()===B1_DAY2_LISTENING_MARKER);
export function stampB1Day2Listening(key,text="") {
  if (!isDay2(key) || !text.trim() || hasMarker(text)) return text;
  return B1_DAY2_LISTENING_MARKER+"\n"+text;
}
export function migrateB1Day2Draft(key,text="") {
  if (!isDay2(key) || !text.trim() || hasMarker(text)) return text;
  // Legacy free-form drafts are not silently reinterpreted as the new answers.
  return text.replace(/^[ \t]*(?:teil|part)[ \t]*4\b[^\n]*(?:\n[\s\S]*|$)/im,"TEIL 4").trim();
}
