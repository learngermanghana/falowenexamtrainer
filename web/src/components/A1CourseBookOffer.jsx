import React from "react";
import bookSharePages from "../data/bookSharePages.json";

// Workbook lessons and tutor-marked assignments remain available without buying.
// This compact optional book offer is shown outside interactive tablists.
export default function CourseBookOffer({ level = "A1", compact = false }) {
  const book = bookSharePages[`${level.toLowerCase()}-course-workbook`];
  const isA1 = level === "A1";
  if (compact && !isA1) return <a className="a2-b1-resource-book" href={book.href} aria-label="Buy book">Buy the Book</a>;
  return (
    <aside
      aria-label={`Complete ${level} course book`}
      data-a1-course-book-offer={isA1 ? "true" : undefined}
      data-pdf-exclude={`${level.toLowerCase()}-course-book-offer`}
      style={{
        display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12,
        border: "1px solid #bfdbfe", borderRadius: 12, padding: "10px 12px",
        background: "#f8fbff",
      }}
    >
      <img
        src={book.cover}
        alt={`Falowen ${book.title} cover`}
        width="44"
        height="62"
        loading="lazy"
        style={{ width: 44, height: 62, objectFit: "contain", borderRadius: 4 }}
      />
      <div style={{ display: "grid", gap: 4, flex: "1 1 180px", minWidth: 0 }}>
        <strong style={{ fontSize: 13, color: "#172554" }}>Complete {level} Course & Workbook</strong>
        <span style={{ fontSize: 12, color: "#475569", lineHeight: 1.45 }}>
          {isA1 ? "Optional 250-page offline book · Digital GH₵100 · Printed on demand GH₵800" : "Optional book · Digital or printed on demand"}
        </span>
        <a
          href={book.href}
          style={{ color: "#1d4ed8", fontWeight: 800, fontSize: 13, width: "fit-content" }}
        >
          {isA1 ? "View complete A1 book →" : "Buy book →"}
        </a>
      </div>
      <style>{`@media print { [data-pdf-exclude$="-course-book-offer"] { display: none !important; } }`}</style>
    </aside>
  );
}
