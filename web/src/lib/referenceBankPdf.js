import { jsPDF } from "jspdf";
import regularFont from "../assets/reference-bank/NotoSans-Regular.ttf?inline";
import boldFont from "../assets/reference-bank/NotoSans-Bold.ttf?inline";
import { referenceSections, quickReferenceSections } from "./referenceBank";

const pdfText = text => text.normalize("NFC");

export function buildReferenceBankPdf(entries, { detailed = false } = {}) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  for (const [style, source] of [["normal", regularFont], ["bold", boldFont]]) {
    const filename = `NotoSans-${style}.ttf`;
    pdf.addFileToVFS(filename, source.split(",")[1]);
    pdf.addFont(filename, "NotoSans", style);
  }
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 48;
  const footerSpace = 55;
  const lineHeight = 15;
  let y;

  function header(title) {
    y = 54;
    pdf.setTextColor(30, 64, 175);
    pdf.setFont("NotoSans", "bold");
    pdf.setFontSize(12);
    pdf.text("FALOWEN   /   DEUTSCH C1", margin, y);
    y += 27;
    write(title, { size: 20, bold: true, gap: 13 });
  }

  function write(text, { size = 11, bold = false, gap = 6 } = {}) {
    pdf.setFont("NotoSans", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(15, 23, 42);
    for (const line of pdf.splitTextToSize(pdfText(text), width - margin * 2)) {
      if (y > height - footerSpace) {
        pdf.addPage();
        y = margin;
      }
      pdf.text(line, margin, y);
      y += Math.max(lineHeight, size + 4);
    }
    y += gap;
  }

  const sorted = [...entries].sort((a, b) => a.day - b.day);
  const toc = [];
  header("Reference Bank");
  write("Revisionsbuch   /   Inhaltsverzeichnis", { size: 14, bold: true, gap: 16 });
  for (const entry of sorted) {
    if (y > height - footerSpace - 40) {
      pdf.addPage();
      header("Inhaltsverzeichnis");
    }
    pdf.setFont("NotoSans", "normal");
    pdf.setFontSize(11);
    const lines = pdf.splitTextToSize(pdfText(`Tag ${entry.day}   ${entry.topic}`), width - margin * 2 - 36);
    const start = y;
    write(lines.join("\n"), { gap: 4 });
    toc.push({ tocPage: pdf.getNumberOfPages(), start, height: y - start });
  }

  sorted.forEach((entry, index) => {
    pdf.addPage();
    toc[index].destination = pdf.getNumberOfPages();
    header(`Tag ${entry.day}   /   ${entry.topic}`);
    if (entry.recovered) write("Auszüge aus deinem bewerteten Text (keine KI-Zusammenfassung).");
    for (const [heading, lines] of (detailed ? referenceSections(entry.materials) : quickReferenceSections(entry.materials)).filter(([heading]) => heading !== "Typische Fehler")) {
      if (y > height - footerSpace - 55) {
        pdf.addPage();
        y = margin;
      }
      write(heading, { bold: true });
      for (const line of lines.length ? lines : ["Keine Einträge."]) write(line);
      y += 6;
    }
    if (entry.personalNotes) { write("Eigene Notizen", { bold: true }); write(entry.personalNotes); }
  });

  for (const { tocPage, start, height: rowHeight, destination } of toc) {
    pdf.setPage(tocPage);
    pdf.setFont("NotoSans", "normal");
    pdf.setFontSize(11);
    pdf.text(String(destination), width - margin, start, { align: "right" });
    pdf.link(margin, start - 12, width - 2 * margin, rowHeight, { pageNumber: destination });
  }

  for (let page = 1; page <= pdf.getNumberOfPages(); page += 1) {
    pdf.setPage(page);
    pdf.setFont("NotoSans", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(71, 85, 105);
    pdf.text("Falowen  /  Reference Bank", margin, height - 30);
    pdf.text(String(page), width - margin, height - 30, { align: "right" });
  }
  pdf.setProperties({ title: "Falowen C1 Reference Bank", author: "Falowen" });
  return pdf;
}
