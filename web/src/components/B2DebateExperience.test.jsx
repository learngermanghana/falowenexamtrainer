import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import {getDecisionWorld} from "../data/curriculumGameMetadata";
import {B2Argument,B2Evidence,B2Comparison,counterargument} from "./B2DebateExperience";
test("all first twenty B2 chapters have three simulation rounds",()=>{
 for(let day=1;day<=20;day++){const world=getDecisionWorld("B2:"+day);expect(world).toBeTruthy();expect(world.rounds).toHaveLength(3);for(const round of world.rounds){expect(round.choices.length).toBeGreaterThanOrEqual(2);for(const choice of round.choices)expect(choice[1]).toHaveLength(world.labels.length);}}
});
test("structured argument uses confirmed choices",()=>{
 const world=getDecisionWorld("B2:4");
 render(<B2Argument world={world} history={[world.rounds[0].choices[0]]}/>);
 expect(screen.getByText("Dein Schlussplädoyer")).toBeInTheDocument();
 expect(screen.getByText(world.rounds[0].choices[0][0])).toBeInTheDocument();
 expect(screen.queryByText(world.rounds[0].choices[1][0])).not.toBeInTheDocument();
});

test("evidence cards distinguish open questions and can be toggled",()=>{
 const world=getDecisionWorld("B2:16"),toggle=jest.fn();
 const {rerender}=render(<B2Evidence world={world} chosen={[]} onToggle={toggle}/>);
 const question=screen.getByRole("button",{name:/Offene Frage/});
 fireEvent.click(question);expect(toggle).toHaveBeenCalledWith(world.evidence[1]);
 rerender(<B2Evidence world={world} chosen={[world.evidence[1]]} onToggle={toggle}/>);
 expect(screen.getByRole("button",{name:/Offene Frage/})).toHaveAttribute("aria-pressed","true");
});
test("strategy comparison does not mutate selected choice",()=>{
 const world=getDecisionWorld("B2:4"),round=world.rounds[0],selected=round.choices[0];
 const before=JSON.stringify(selected);
 render(<B2Comparison world={world} round={round} selected={selected}/>);
 fireEvent.click(screen.getByRole("button",{name:round.choices[1][0]}));
 expect(screen.getByText(round.choices[1][2])).toBeInTheDocument();
 expect(JSON.stringify(selected)).toBe(before);
 expect(counterargument(["A","B"],["Wahl",[3,0],"Folge"])).toContain("B");
});
