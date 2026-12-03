import React from "react";
import {render,screen} from "@testing-library/react";
import A2Consequence from "./A2Consequence";
test("confirmed items appear and disappear with mission state",()=>{
 const {rerender,container}=render(<A2Consequence kind="desk" title="Unterlagen"/>);
 expect(container.querySelectorAll(".a2-consequence-item")).toHaveLength(0);
 rerender(<A2Consequence kind="desk" title="Unterlagen" items={[{id:"cv",label:"Lebenslauf",icon:"📄"}]}/>);
 expect(screen.getByText("Lebenslauf")).toBeInTheDocument();
 rerender(<A2Consequence kind="desk" title="Unterlagen"/>);
 expect(screen.queryByText("Lebenslauf")).not.toBeInTheDocument();
});
