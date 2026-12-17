// Only schedule identities are returned; never pass class membership or meeting credentials to the picker.
export function ownerTestingClassOptions(documents, { program, level } = {}) {
  if (!["german", "swahili"].includes(program)) return [];
  return documents.flatMap(snapshot => {
    const klass = snapshot.data() || {};
    const id = String(snapshot.id || "").trim();
    const name = String(klass.name || klass.className || "").trim();
    const status = String(klass.status || "").trim().toLowerCase();
    if (!id || !name || klass.archived || klass.isArchived ||
        ["archived", "deleted", "cancelled", "canceled"].includes(status) ||
        klass.isSelfLearning || klass.availability === "always") return [];

    const language = String(klass.language || klass.program || "").trim().toLowerCase();
    const isSwahili = /swahili|kiswahili/.test(language || name.toLowerCase());
    const recordProgram = isSwahili ? "swahili" : (!language || /^(german|de|deutsch|de-de)$/.test(language) ? "german" : "");
    const recordLevel = [klass.levelId, klass.level, name]
      .map(value => String(value || "").toUpperCase().match(/\b[ABC][12]\b/)?.[0])
      .find(Boolean);
    if (recordProgram !== program || !recordLevel || (level && recordLevel !== level)) return [];

    return [{ id, name, level: recordLevel }];
  }).sort((a, b) => a.level.localeCompare(b.level) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
