import React from "react";
import {render,screen} from "@testing-library/react";
import {getDecisionWorld} from "../data/curriculumGameMetadata";
import {B2Argument} from "./B2DebateExperience";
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
