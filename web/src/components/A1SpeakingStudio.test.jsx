import React from "react";
import {act,fireEvent,render,screen,waitFor} from "@testing-library/react";
import A1SpeakingStudio,{localGermanVoice} from "./A1SpeakingStudio";
import {A1_GAME_MISSIONS} from "../data/a1ChapterGames";

const step=A1_GAME_MISSIONS.find(m=>m.id==="A1-4.7").steps[0];
const click=name=>fireEvent.click(screen.getByRole("button",{name}));
const descriptors={};
let stopTrack,request,createUrl,revokeUrl,engine;
function mock(obj,key,value){
 const id=(obj===window?"window":obj===navigator?"navigator":"URL")+":"+key;
 if(!descriptors[id])descriptors[id]={obj,key,descriptor:Object.getOwnPropertyDescriptor(obj,key)};
 Object.defineProperty(obj,key,{configurable:true,writable:true,value});
}
beforeEach(()=>{
 stopTrack=jest.fn();
 request=jest.fn().mockResolvedValue({getTracks:()=>[{stop:stopTrack}]});
 createUrl=jest.fn(()=> "blob:local-speaking");
 revokeUrl=jest.fn();
 mock(navigator,"mediaDevices",{getUserMedia:request});
 mock(URL,"createObjectURL",createUrl);mock(URL,"revokeObjectURL",revokeUrl);
 mock(window,"MediaRecorder",class {
  constructor(){this.state="inactive";this.mimeType="audio/webm";}
  start(){this.state="recording";}
  stop(){this.state="inactive";this.ondataavailable?.({data:new Blob(["audio"],{type:"audio/webm"})});this.onstop?.();}
 });
 engine={getVoices:jest.fn(()=>[]),speak:jest.fn(),cancel:jest.fn(),addEventListener:jest.fn(),removeEventListener:jest.fn()};
 mock(window,"speechSynthesis",engine);
 mock(window,"SpeechSynthesisUtterance",function(text){this.text=text;});
});
afterEach(()=>{
 jest.useRealTimers();
 for(const [key,d] of Object.entries(descriptors)){if(d.descriptor)Object.defineProperty(d.obj,d.key,d.descriptor);else delete d.obj[d.key];delete descriptors[key];}
});
test("all oral challenges have German guiding questions and bounded durations",()=>{
 const oral=A1_GAME_MISSIONS.flatMap(m=>m.steps.filter(s=>s.type==="oral"));
 expect(oral).toHaveLength(7);
 for(const s of oral){expect(s.speaking.questions.length).toBeGreaterThanOrEqual(2);expect(s.speaking.keywords.length).toBe(s.speaking.questions.length);expect([30,60]).toContain(s.speaking.seconds);}
});
test("guiding and keyword modes, optional timer and model answer require no microphone",()=>{
 jest.useFakeTimers();
 const next=jest.fn();render(<A1SpeakingStudio step={step} onNext={next}/>);
 expect(screen.getByText("Wie heißen Sie?")).toBeInTheDocument();
 click("Keyword mode");expect(screen.queryByText("Wie heißen Sie?")).not.toBeInTheDocument();
 expect(screen.getByText("Name")).toBeInTheDocument();
 click("Guiding questions");click("Start speaking timer");
 act(()=>jest.advanceTimersByTime(60000));
 expect(screen.getByRole("timer")).toHaveTextContent("0:00");
 click("Show example answer");expect(screen.getByText(step.model)).toBeInTheDocument();
 click("I practised · Continue");expect(next).toHaveBeenCalledWith(true);expect(request).not.toHaveBeenCalled();
});
test("only explicitly local German voices play; remote voices never selected",()=>{
 const remote={lang:"de-DE",localService:false},local={lang:"de-DE",localService:true};
 expect(localGermanVoice([remote])).toBeNull();
 engine.getVoices.mockReturnValue([remote,local]);
 const view=render(<A1SpeakingStudio step={step} onNext={jest.fn()}/>);
 click("Listen in German");expect(engine.speak).toHaveBeenCalledWith(expect.objectContaining({voice:local,lang:"de-DE"}));
 view.unmount();expect(engine.cancel).toHaveBeenCalled();
});
test("local record, stop, playback and deletion release tracks and revoke URL",async()=>{
 const view=render(<A1SpeakingStudio step={step} onNext={jest.fn()}/>);
 click("Record locally");
 await screen.findByText(/Recording locally/);
 expect(request).toHaveBeenCalledWith({audio:true});
 click("Stop recording");
 await screen.findByText("Your recording");
 expect(stopTrack).toHaveBeenCalled();
 expect(view.container.querySelector("audio")).toHaveAttribute("src","blob:local-speaking");
 click("Delete recording");expect(revokeUrl).toHaveBeenCalledWith("blob:local-speaking");
 expect(view.container.querySelector("audio")).toBeNull();
});
test("leaving with pending microphone permission stops a late stream",async()=>{
 let resolve;request.mockReturnValue(new Promise(r=>{resolve=r;}));
 const view=render(<A1SpeakingStudio step={step} onNext={jest.fn()}/>);
 click("Record locally");view.unmount();
 await act(async()=>resolve({getTracks:()=>[{stop:stopTrack}]}));
 expect(stopTrack).toHaveBeenCalled();expect(createUrl).not.toHaveBeenCalled();
});
test("permission refusal falls back to unrecorded practice",async()=>{
 request.mockRejectedValue(new Error("denied"));
 render(<A1SpeakingStudio step={step} onNext={jest.fn()}/>);
 click("Record locally");
 await waitFor(()=>expect(screen.getByText(/Microphone unavailable or permission declined/)).toBeInTheDocument());
 click("Show example answer");expect(screen.getByText(step.model)).toBeInTheDocument();
});
test("pagehide drops temporary playback",async()=>{
 const view=render(<A1SpeakingStudio step={step} onNext={jest.fn()}/>);
 click("Record locally");await screen.findByText(/Recording locally/);
 click("Stop recording");await screen.findByText("Your recording");
 fireEvent(window,new Event("pagehide"));
 expect(revokeUrl).toHaveBeenCalledWith("blob:local-speaking");
 expect(view.container.querySelector("audio")).toBeNull();
});
