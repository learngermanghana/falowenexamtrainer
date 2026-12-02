export const friendSongKey = "music/a1/day-09/Mein Bester Freund.mp3";

export const friendGrammar = {
  nominative: { label: "Nominative complement", color: "#9cf0b0" },
  verb: { label: "Verb", color: "#a8d6ff" },
  accusative: { label: "Accusative object", color: "#ffbc80" },
};

export function friendGrammarParts(line) {
  // These patterns are specific to the supplied Day 9 lyrics. Match the whole
  // phrase so that articles and adjectives keep the color of their noun.
  const patterns = {
    nominative: /\b(?:mein(?: bester)? (?:Freund|Hund|Bruder)|ein guter (?:Koch|Freund|Mann)|dein Freund|ein Bus)\b/gi,
    verb: /\b(?:ist|wird|bleibt|treffe|liebe|habe|brauche|kaufe|suche|finde|sehe|besuche|mag|nehme|bin|werde|bleibe)\b/gi,
    accusative: /\b(?:meinen (?:Freund|Hund|Schlüssel|Bruder)|einen (?:Hund|Tisch|Stuhl|Bus)|diesen Tag|dich)\b/gi,
  };
  const matches = Object.entries(patterns).flatMap(([role, pattern]) =>
    Array.from(line.matchAll(pattern), match => ({ role, text: match[0], index: match.index }))
  ).sort((a, b) => a.index - b.index);

  const parts = [];
  let offset = 0;
  for (const { role, text, index } of matches) {
    if (index > offset) parts.push({ text: line.slice(offset, index) });
    parts.push({ role, text });
    offset = index + text.length;
  }
  if (offset < line.length) parts.push({ text: line.slice(offset) });
  return parts;
}
