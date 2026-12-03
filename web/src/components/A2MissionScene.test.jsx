import React from "react";
import {render,screen} from "@testing-library/react";
import A2MissionScene from "./A2MissionScene";

test("scene preview becomes a committed prop only after the caller confirms",()=>{
 const {container,rerender}=render(<A2MissionScene id="A2:9" title="Hotel-Rezeption" preview={["Einzelzimmer","🛏️"]}/>);
 expect(container.querySelector(".a2-stage-preview")).toHaveTextContent("Einzelzimmer");
 rerender(<A2MissionScene id="A2:9" title="Hotel-Rezeption" items={[["Einzelzimmer","🛏️"]]} complete/>);
 expect(container.querySelector(".a2-stage-preview")).toBeNull();
 expect(container.querySelector(".a2-stage-prop")).toHaveTextContent("Einzelzimmer");
 expect(container.querySelector(".a2-mission-stage")).toHaveAttribute("data-complete","true");
 expect(screen.getByText("Hotel-Rezeption")).toBeInTheDocument();
});
