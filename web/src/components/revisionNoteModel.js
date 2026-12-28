export const noteLevels = ["A1","A2","B1","B2","C1"];
export const sections = ["Grammar","Speaking","Writing","Vocabulary","Corrections","Personal"];

export function validDay(level, day) {
  return noteLevels.includes(level) && Number.isInteger(day) && day > 0 && day <= 28;
}

export function cleanText(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

export function matchSource(notes, item) {
  if (!item.source) return undefined;
  return notes.find(n => n.day === item.day && n.level === item.level &&
    n.section === item.section && cleanText(n.source) === cleanText(item.source));
}

// A fresh read inside each transaction keeps independent edits from overwriting each other.
export function changeDay(notes, before, after) {
  const next = [...notes];
  if (before) {
    const index = next.findIndex(n => n.id === before.id);
    if (index < 0 || next[index].version !== before.version) throw Error("changed");
    if (after) next[index] = {...after, version:before.version+1};
    else next.splice(index,1);
  } else {
    if (matchSource(next,after)) throw Error("duplicate");
    next.push({...after,version:1});
  }
  return next;
}

export function filterNotes(notes, query, section) {
  const term = cleanText(query).toLowerCase();
  return notes.filter(n => (!section || n.section === section) &&
    cleanText([n.title,n.text,n.extra,n.source,n.section,"Day "+n.day].join(" ")).toLowerCase().includes(term))
    .sort((a,b) => a.day-b.day);
}

export function noteSection(node, view) {
  if (node.matches("[data-note-correction]")) return "Corrections";
  if (node.closest("[data-writing-feedback-card],.lesson-feedback")) return null;
  if (node.closest("[data-note-vocabulary]")) return "Vocabulary";
  const panel = node.closest("[data-workbook-panel]")?.dataset.workbookPanel;
  const key = node.closest("[data-workbook-section]")?.dataset.workbookSection || panel || view;
  if (node.closest("[data-a2-b1-legacy-grammar-panel]") || ["grammar","learn"].includes(key)) return "Grammar";
  if (["speak","sprechen","teil-1"].includes(key)) return "Speaking";
  if (["write","schreiben"].includes(key)) return "Writing";
  if (key === "dictionary") return "Vocabulary";
  if (["assignment","workbook","teil-2","teil-3","teil-4"].includes(key)) return "Personal";
  return null;
}
