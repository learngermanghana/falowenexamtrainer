import React from "react";
import {render,screen} from "@testing-library/react";
import GameProgress from "./GameProgress";

test("progress updates without remounting the accessible bar",()=>{
 const {rerender}=render(<GameProgress value={1} max={4} label="Journey"/>);
 const bar=screen.getByRole("progressbar",{name:"Journey"});
 expect(bar).toHaveAttribute("aria-valuenow","1");
 rerender(<GameProgress value={3} max={4} label="Journey"/>);
 expect(screen.getByRole("progressbar",{name:"Journey"})).toBe(bar);
 expect(bar).toHaveAttribute("aria-valuenow","3");
});
test("progress bounds invalid or excessive input",()=>{
 const {rerender}=render(<GameProgress value={7} max={4} label="Journey"/>);
 expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","4");
 rerender(<GameProgress value={NaN} max={0} label="Journey"/>);
 expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","0");
 expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax","1");
});
