import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import RailwayJourney,{readRailBest} from "./RailwayJourney";
beforeEach(()=>localStorage.clear());
test("selects an affordable journey, changes platforms and saves completion for one account",()=>{
 render(<RailwayJourney storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click("Zug IC 40");expect(screen.getByRole("status")).toHaveTextContent("Budget");
 click("Zug RE 21");click("Gleis 1");expect(screen.getByRole("status")).toHaveTextContent("Gleisangabe");
 click("Gleis 2");click("Zug RE 8");expect(screen.getByRole("status")).toHaveTextContent("Abfahrt");
 click("Zug RE 7");click("Gleis 5");expect(screen.getByRole("status")).toHaveTextContent("Gleisangabe");
 click("Gleis 6");expect(screen.getByText("Gute Reise! Du bist angekommen.")).toBeVisible();
 expect(readRailBest("one")).toBe(true);expect(readRailBest("two")).toBe(false);
 click("Neue Reise");expect(screen.getByText(/Fahre über Leipzig nach Dresden/)).toBeVisible();
 click("Zug RE 15");click("Gleis 3");click("Zug RE 54");click("Gleis 7");
 expect(readRailBest("one")).toBe(true);
});
