import React from "react";
import {render} from "@testing-library/react";
import {B1ConsequenceMeter} from "./B1DecisionExperience";
test("preview stays distinct from confirmed values and clears on reconsideration",()=>{
 const {container,rerender}=render(<B1ConsequenceMeter value={0} preview={3} min={-3} max={9}/>);
 expect(container.querySelector(".b1-confirmed-fill").style.width).toBe("0%");
 expect(container.querySelector(".b1-preview-fill").style.width).toBe("25%");
 rerender(<B1ConsequenceMeter value={3} preview={3} min={-3} max={9}/>);
 expect(container.querySelector(".b1-confirmed-fill").style.width).toBe("25%");
 expect(container.querySelector(".b1-preview-fill").style.width).toBe("0%");
});
