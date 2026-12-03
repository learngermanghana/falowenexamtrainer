import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import C1AcademicDefense,{defenseQuestions} from "./C1AcademicDefense";
import {getDecisionWorld} from "../data/curriculumGameMetadata";
jest.mock("./GameListen",()=>()=>null);
const world=getDecisionWorld("C1:3");
const props={id:"C1:3",world,history:[world.rounds[0].choices[0]],claim:"Meine These",links:{0:"supports",1:"limits"},response:"Ich revidiere meine These."};
test("panel uses actual research claim, source relations and fictional finding",()=>{
 const q=defenseQuestions(props);
 expect(q).toHaveLength(4);
 expect(q[0].context).toBe("Meine These");
 expect(q[1].question).toContain("Einschränkung");
 expect(q[2].context).toContain("ohne die Reform");
 expect(q[3].context).toBe(props.history[0][2]);
});
test("optional defense supports skipping, notes, revisiting and replay",()=>{
 render(<C1AcademicDefense {...props}/>);
 fireEvent.change(screen.getByLabelText("Meine Stichpunkte"),{target:{value:"Beobachtung und Ursache trennen"}});
 fireEvent.click(screen.getByRole("button",{name:"Antwort vorbereitet · weiter"}));
 fireEvent.click(screen.getByRole("button",{name:"Vorherige Frage"}));
 expect(screen.getByLabelText("Meine Stichpunkte")).toHaveValue("Beobachtung und Ursache trennen");
 fireEvent.click(screen.getByRole("button",{name:"Antwort vorbereitet · weiter"}));
 for(let i=0;i<3;i++)fireEvent.click(screen.getByRole("button",{name:"Frage überspringen"}));
 expect(screen.getByText(/1 von 4 Fragen als vorbereitet/)).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Verteidigung wiederholen"}));
 expect(screen.getByLabelText("Meine Stichpunkte")).toHaveValue("");
});
