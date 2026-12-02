import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import GameListen,{getLocalGermanVoice} from "./GameListen";
import {sceneKind} from "./GameScene";
test("never selects remote or non-German voices",()=>{
 const remote={lang:"de-DE",localService:false},english={lang:"en-US",localService:true},local={lang:"de-AT",localService:true};
 expect(getLocalGermanVoice([remote,english])).toBeNull();
 expect(getLocalGermanVoice([remote,english,local])).toBe(local);
});
test("unavailable speech preserves a readable fallback",()=>{
 render(<GameListen text="Guten Tag"/>);
 if(!window.speechSynthesis)expect(screen.getByRole("button",{name:/Anhören/})).toBeDisabled();
 expect(screen.getByText(/Keine lokale deutsche Stimme/)).toBeVisible();
});
test("speaks only with a local voice and cancels when the prompt changes",()=>{
 const original=Object.getOwnPropertyDescriptor(window,"speechSynthesis"),originalUtterance=Object.getOwnPropertyDescriptor(window,"SpeechSynthesisUtterance");
 const voice={lang:"de-DE",localService:true},synth={getVoices:()=>[voice],cancel:jest.fn(),speak:jest.fn(),addEventListener:jest.fn(),removeEventListener:jest.fn()};
 Object.defineProperty(window,"speechSynthesis",{configurable:true,value:synth});
 Object.defineProperty(window,"SpeechSynthesisUtterance",{configurable:true,value:function(text){this.text=text;}});
 try{
 const view=render(<GameListen text="Guten Tag"/>);
 fireEvent.click(screen.getByRole("button",{name:/Anhören/}));
 expect(synth.speak).toHaveBeenCalledWith(expect.objectContaining({text:"Guten Tag",voice}));
 synth.cancel.mockClear();view.rerender(<GameListen text="Auf Wiedersehen"/>);expect(synth.cancel).toHaveBeenCalled();
 view.unmount();
 }finally{if(original)Object.defineProperty(window,"speechSynthesis",original);else delete window.speechSynthesis;if(originalUtterance)Object.defineProperty(window,"SpeechSynthesisUtterance",originalUtterance);else delete window.SpeechSynthesisUtterance;}
});
test("chapter identifiers choose relevant original scenes",()=>{
 expect(sceneKind("A2:8")).toBe("restaurant");expect(sceneKind("C1:3")).toBe("media");expect(sceneKind("B2:10")).toBe("river");
});
