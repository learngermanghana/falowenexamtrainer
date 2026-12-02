import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import PilotMission, { PilotMissionLauncher, PILOT_IDS } from "./PilotMission";

const click = name => fireEvent.click(screen.getByRole("button", { name }));
test("A1 visual mission moves a found object and distinguishes Wo and Wohin", () => {
 render(<PilotMission id="A1-12.1" />);
 click(/Handy ·/);
 expect(screen.getByRole("status")).toHaveTextContent("Suche");
 click(/Schlüssel ·/);
 click("Weiter");
 click("auf dem Sofa");
 click("Weiter");
 click("unter den Stuhl");
 expect(screen.getByRole("button",{name:"Schlüssel · unter dem Stuhl"})).toBeInTheDocument();
 click("Weiter");
 click("unter dem Stuhl");
 click("Fertig");
 expect(screen.getByText("Mission abgeschlossen!")).toBeVisible();
 click("Erneut spielen");
 expect(screen.getByRole("heading",{name:"Finde das Handy."})).toBeVisible();
});
test("A2 checks budget, repairs an incorrect order and finishes with the chosen total", () => {
 render(<PilotMission id="A2-3.8" />);
 click(/Pasta ·/); click(/Saft ·/); click("Bestellung prüfen");
 expect(screen.getByRole("status")).toHaveTextContent("zu teuer");
 click(/Wasser ·/); click("Bestellung prüfen");
 click("Ich hätte gern Pasta und Wasser, bitte."); click("Weiter");
 click("Das ist genau meine Bestellung.");
 expect(screen.getByRole("status")).toHaveTextContent("richtige Gericht");
 click("Entschuldigung, ich hatte Pasta bestellt."); click("Weiter");
 click("Könnte ich bitte die Rechnung bekommen?"); click("Bezahlen");
 expect(screen.getByText(/Bestellung: Pasta und Wasser/)).toBeVisible();
});
test.each(["A","B"])("B1 accepts initial Wohnung %s and reevaluates changed requirements", first => {
 render(<PilotMission id="B1-2.4" />);
 click("Wohnung C wählen"); expect(screen.getByRole("status")).toHaveTextContent("über dem Budget");
 click("Wohnung "+first+" wählen"); click("Weiter");
 click("Wohnung B wählen"); expect(screen.getByRole("status")).toHaveTextContent("neue Bedingung");
 click("Wohnung A wählen"); click("Weiter");
 click("Ich würde A wählen, weil der Weg zum Bahnhof kürzer ist."); click("Fertig");
 expect(screen.getByText(/Erste Wahl: Wohnung/)).toHaveTextContent("Neue Wahl: Wohnung A");
});
test("only exact pilot assignment IDs offer a launcher", () => {
 const {rerender}=render(<PilotMissionLauncher id="A1-12.2"/>);
 expect(screen.queryByRole("button")).not.toBeInTheDocument();
 for (const id of PILOT_IDS) {
  rerender(<PilotMissionLauncher key={id} id={id} teacher/>);
  click(/spielen$/); expect(screen.getByText(/Klassenmodus/)).toBeVisible();
  click("Spiel schließen");
 }
});
