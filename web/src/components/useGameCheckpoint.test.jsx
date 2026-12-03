import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {readGameCheckpoint,useGameCheckpoint,useSaveGameCheckpoint,boundedInteger} from "./useGameCheckpoint";
const valid=s=>s&&boundedInteger(s.step,4);
const key="test:checkpoint";
function Game(){
 const saved=useGameCheckpoint(key,valid);
 const [step,setStep]=React.useState(saved?.step??0);
 useSaveGameCheckpoint(key,{step});
 return <button onClick={()=>setStep(n=>n+1)}>{step}</button>;
}
afterEach(()=>localStorage.removeItem(key));
test("restores saved game after remount",()=>{
 const view=render(<Game/>);
 fireEvent.click(screen.getByRole("button",{name:"0"}));
 view.unmount();
 render(<Game/>);
 expect(screen.getByRole("button",{name:"1"})).toBeInTheDocument();
});
test("ignores malformed and out of range data",()=>{
 localStorage.setItem(key,"{");
 expect(readGameCheckpoint(key,valid)).toBeNull();
 localStorage.setItem(key,JSON.stringify({version:1,state:{step:99}}));
 expect(readGameCheckpoint(key,valid)).toBeNull();
 expect(readGameCheckpoint(null,valid)).toBeNull();
});
