import React from "react";
import {render,screen,fireEvent,act} from "@testing-library/react";
import GameNpcDialogue from "./GameNpcDialogue";

const originalSynth=Object.getOwnPropertyDescriptor(window,"speechSynthesis");
const originalUtterance=Object.getOwnPropertyDescriptor(window,"SpeechSynthesisUtterance");
function configure(voices){
 const synth={getVoices:jest.fn(()=>voices),cancel:jest.fn(),speak:jest.fn(),addEventListener:jest.fn(),removeEventListener:jest.fn()};
 Object.defineProperty(window,"speechSynthesis",{configurable:true,value:synth});
 Object.defineProperty(window,"SpeechSynthesisUtterance",{configurable:true,value:function(text){this.text=text;}});
 return synth;
}
afterEach(()=>{
 if(originalSynth)Object.defineProperty(window,"speechSynthesis",originalSynth);else delete window.speechSynthesis;
 if(originalUtterance)Object.defineProperty(window,"SpeechSynthesisUtterance",originalUtterance);else delete window.SpeechSynthesisUtterance;
});
test("remote voices are not used; dialogue remains readable",()=>{
 const synth=configure([{lang:"de-DE",localService:false}]);
 render(<GameNpcDialogue speaker="Kellner" line="Guten Tag!"/>);
 expect(screen.getByText("Guten Tag!")).toBeInTheDocument();
 expect(screen.getByText("Keine lokale Stimme – lies den Text oder aktiviere eine deutsche Systemstimme.")).toBeInTheDocument();
 expect(screen.queryByRole("button",{name:"Anhören"})).not.toBeInTheDocument();
 expect(synth.speak).not.toHaveBeenCalled();
});
test("new NPC playback stops the previous animation and completion resets the speaking state",()=>{
 const synth=configure([{lang:"de-DE",localService:true}]);
 const {container}=render(<><GameNpcDialogue speaker="Kellner" line="Guten Tag!"/><GameNpcDialogue speaker="Kellner" line="Guten Appetit!" reply/></>);
 fireEvent.click(screen.getAllByRole("button",{name:"Anhören"})[0]);
 expect(container.querySelectorAll('[data-speaking="true"]')).toHaveLength(1);
 fireEvent.click(screen.getByRole("button",{name:"Anhören"}));
 expect(container.querySelectorAll('[data-speaking="true"]')).toHaveLength(1);
 expect(synth.speak).toHaveBeenCalledTimes(2);
 const second=synth.speak.mock.calls[1][0];
 act(()=>second.onend());
 expect(container.querySelectorAll('[data-speaking="true"]')).toHaveLength(0);
});
