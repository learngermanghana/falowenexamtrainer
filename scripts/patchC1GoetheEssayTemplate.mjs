import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workspace = fs.readFileSync(path.join(root, "web/src/components/GuidedWritingWorkspace.js"), "utf8");
const shared = fs.readFileSync(path.join(root, "web/src/data/c1ApprovedOpinionEssayTemplate.js"), "utf8");

// The shared module is now the single source of truth. Never rewrite it during builds.
if (!workspace.includes("export const C1_OPINION_ESSAY_TEMPLATE = C1_APPROVED_OPINION_ESSAY_TEMPLATE;")) {
  throw new Error("C1 workspace must use the shared approved opinion template.");
}
for (const marker of ["C1_OPINION_TEMPLATE_SECTIONS", "öffentlichen Diskurs", "In Anbetracht", "am Beispiel", "Ungeachtet", "Eine erfolgversprechende Möglichkeit", "C1_OPINION_TEMPLATE_CHEAT_SHEET_ITEMS"]) {
  if (!shared.includes(marker)) throw new Error(`C1 shared template marker missing: ${marker}`);
}
console.log("Shared four-point C1 opinion template verified.");
