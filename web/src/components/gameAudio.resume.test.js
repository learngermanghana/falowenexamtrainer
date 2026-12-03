import {playGameSound,setMuted} from "./gameAudio";
test("first interaction schedules tones only after suspended context resumes",async()=>{
 const original=globalThis.AudioContext;
 const start=jest.fn();
 const param={setValueAtTime:jest.fn(),exponentialRampToValueAtTime:jest.fn(),value:1};
 const gain=()=>({gain:param,connect:jest.fn(),disconnect:jest.fn()});
 let resolveResume;
 class AudioMock{
  constructor(){this.state="suspended";this.currentTime=0;this.destination={};}
  createGain(){return gain();}
  createOscillator(){return {frequency:param,connect:jest.fn(),disconnect:jest.fn(),start,stop:jest.fn()};}
  resume(){return new Promise(resolve=>{resolveResume=()=>{this.state="running";resolve();};});}
 }
 globalThis.AudioContext=AudioMock;
 try{setMuted(false);playGameSound("select");expect(start).not.toHaveBeenCalled();resolveResume();await Promise.resolve();expect(start).toHaveBeenCalledTimes(2);}
 finally{globalThis.AudioContext=original;setMuted(false);}
});
