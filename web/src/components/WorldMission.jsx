import React,{useState,useEffect} from "react";
import "./CurriculumGames.css";
import GameListen from "./GameListen";
import GameScene,{sceneKind} from "./GameScene";
import {saveGameStars,starsForErrors} from "../data/gameRewards";

export const WORLDS={
 "A2:17":{title:"Apotheken-Mission",setting:"Apotheke",icon:"✚",rounds:[
 {ask:"Guten Tag. Ich habe Halsschmerzen. Wo kann ich mich beraten lassen?",items:["Beratungstheke","Kasse","Ausgang"],answer:0,feedback:"An der Beratungstheke können wir über Ihre Beschwerden sprechen."},
 {ask:"Seit wann haben Sie Beschwerden?",items:["Seit zwei Tagen.","Um zwei Euro.","In der Apotheke."],answer:0,feedback:"Danke für die Information."},
 {ask:"Was steht auf dem Schild: Bei Fragen bitte das Fachpersonal fragen?",items:["Das Fachpersonal um Rat bitten","Einfach etwas einnehmen","Die Hinweise ignorieren"],answer:0,feedback:"Richtig. Lassen Sie sich beraten."}]},
 "A2:18":{title:"Bank Challenge",setting:"Bank",icon:"€",rounds:[
 {ask:"Ich möchte ein Konto eröffnen. Was brauche ich?",items:["Kinokarte","Ausweis","Speisekarte"],answer:1,feedback:"Der Ausweis gehört zur fiktiven Kontoeröffnung."},
 {ask:"Auf Ihrem Spielkonto sind 80 Euro. Sie zahlen 20 Euro ein.",items:["60 Euro","80 Euro","100 Euro"],answer:2,feedback:"Jetzt sind 100 Euro auf dem Konto."},
 {ask:"Sie möchten 30 Euro abheben. Wie viel bleibt auf dem Spielkonto?",items:["70 Euro","130 Euro","30 Euro"],answer:0,feedback:"Die Abhebung ist abgeschlossen. Noch 70 Euro."}]}
};
export function readWorldBest(storageKey,id){
 if(!storageKey)return false;
 try{return localStorage.getItem(storageKey+":world:"+id+":best")==="true";}catch{return false;}
}
export default function WorldMission({id,storageKey}){
 const world=WORLDS[id];
 const [step,setStep]=useState(0),[choice,setChoice]=useState(null),[mistakes,setMistakes]=useState(0),[hint,setHint]=useState(false),[saveError,setSaveError]=useState(false);
 const done=step===world.rounds.length,r=world.rounds[step],correct=choice!==null&&choice===r?.answer;
 useEffect(()=>{if(done&&storageKey)saveGameStars(storageKey,id,starsForErrors(mistakes,3));},[done,storageKey,mistakes,id]);
 useEffect(()=>{if(done&&storageKey)try{localStorage.setItem(storageKey+":world:"+id+":best","true");}catch{setSaveError(true);}},[done,storageKey,id]);
 return <section className="world-mission" aria-label={world.title}>
 <header><small>A2 · {world.setting}</small><h2>{world.title}</h2><progress aria-label="Mission progress" value={step} max={world.rounds.length}/></header>
 <GameScene kind={sceneKind(id)} active={correct||done}/>
 {done?<div role="status"><h3>Mission geschafft!</h3><p>{mistakes===0?"★★★":mistakes<3?"★★☆":"★☆☆"} · 100 XP (best completion)</p><button onClick={()=>{setStep(0);setChoice(null);setMistakes(0);setHint(false);}}>Erneut spielen</button></div>:<>
 <div className="interview-dialogue"><p>{r.ask}</p><GameListen text={r.ask}/></div>
 <div className="world-options">{r.items.map((item,i)=><button type="button" key={item} aria-pressed={choice===i} disabled={correct} onClick={()=>{setChoice(i);if(i!==r.answer)setMistakes(n=>n+1);}}>{item}</button>)}</div>
 {choice!==null&&<p role="status">{correct?r.feedback:"Versuch es noch einmal."}</p>}
 {!correct&&<button type="button" onClick={()=>setHint(v=>!v)}>{hint?"Hinweis ausblenden":"Hinweis"}</button>}
 {hint&&!correct&&<p>Suche: {r.items[r.answer]}</p>}
 {correct&&<button type="button" onClick={()=>{setStep(n=>n+1);setChoice(null);setHint(false);}}>Weiter</button>}</>}
 {saveError&&<p role="status">Progress could not be saved on this device.</p>}
 <small>Fiktive Übung · freiwillig · keine Bewertung</small></section>;
}
