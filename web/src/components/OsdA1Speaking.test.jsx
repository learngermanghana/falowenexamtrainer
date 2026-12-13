import React from "react";
import {render,fireEvent,screen} from "@testing-library/react";
import OsdRoom from "./OsdRoom";
const click=text=>fireEvent.click(screen.getByText(text));
const score=value=>fireEvent.change(screen.getByRole("combobox"),{target:{value}});
test("full speaking run carries the chosen picture into the dialogue",()=>{
 render(<OsdRoom section="speaking" uid="practice" level="A1"/>);
 click(/Start full speaking exam/);
 expect(screen.queryByRole("combobox")).toBeNull();
 ["Name","Herkunft","Sprachen","Familie & Hobbys"].forEach(click);
 expect(screen.getByText("Wohnort / Wohnen").disabled).toBe(true);
 score("6");click("Weiter zu Teil 2");
 expect(screen.getAllByRole("img")).toHaveLength(3);
 click("Am Bahnhof");
 score("9");click("Weiter zu Teil 3");
 expect(screen.getByText(/Kaufen Sie eine Fahrkarte/)).toBeTruthy();
 click(/Nächste Frage/);expect(screen.getByText(/Einfach oder hin/)).toBeTruthy();
 click(/Nächste Frage/);score("10");click("Finish practice");
 expect(screen.getByText("25 / 25 Punkte")).toBeTruthy();
 click("Back to speaking practice");
 expect(screen.getAllByText(/1 tasks practised/)).toHaveLength(3);
});
test("standalone role play can choose a new set of pictures",()=>{
 render(<OsdRoom section="speaking" uid="individual" level="A1"/>);
 click(/Teil 3 · Miteinander/);click(/Practise selected/);click(/Andere Bilder/);click("Nach dem Weg fragen");
 expect(screen.getByText(/nächsten Apotheke/)).toBeTruthy();
});
