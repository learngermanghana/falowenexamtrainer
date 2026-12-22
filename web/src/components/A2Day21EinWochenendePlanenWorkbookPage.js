import React from "react";
import A2StandardTabbedWorkbookPage from "./A2StandardTabbedWorkbookPage";

export default function A2Day21EinWochenendePlanenWorkbookPage() {
  return (
    <A2StandardTabbedWorkbookPage
      day={21}
      title="Termine vereinbaren, verschieben und absagen"
      chapter="8.21"
      workbookId="A2Day21EinWochenendePlanen"
      schreibenTask="E-Mail an die Zahnarztpraxis: Termin verschieben"
      schreibenPlaceholder={"Sehr geehrte Damen und Herren,\n\nleider ..."}
    />
  );
}
