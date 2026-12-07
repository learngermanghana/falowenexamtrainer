import React, {useEffect,useRef,useState} from "react";
import AdvancedGameScene from "./AdvancedGameScene";
import GameProgress from "./GameProgress";
import {sceneKind} from "./GameScene";
import {GameStars} from "./GameCompletion";
import {playAnswer,playAdvance} from "./gameAudio";
import {saveGameStars} from "../data/gameRewards";
import "./C1FocusedGame.css";

const strength = choice => choice[1].reduce((sum,n)=>sum+n,0);
export function isStrongDecision(round, choice) {
 const maximum=Math.max(...round.choices.map(strength));
 return strength(choice)===maximum;
}
export default function C1FocusedGame({id,world,storageKey}) {
 const level=id.split(":")[0];
 const [step,setStep]=useState(0);
 const [selected,setSelected]=useState(null);
 const [confirmed,setConfirmed]=useState(false);
 const [history,setHistory]=useState([]);
 const [saveFailed,setSaveFailed]=useState(false);
 const heading=useRef(null);
 const feedback=useRef(null);
 const interacted=useRef(false);
 const done=step===world.rounds.length;
 const round=world.rounds[step];
 const points=history.reduce((sum,choice,index)=>sum+Number(isStrongDecision(world.rounds[index],choice)),0);
 useEffect(()=>{
   if(done&&storageKey) setSaveFailed(!saveGameStars(storageKey,id,1));
 },[done,storageKey,id]);
 useEffect(()=>{
   if(!interacted.current)return;
   const target=confirmed&&!done?feedback.current:heading.current;
   target?.focus({preventScroll:true});
   target?.scrollIntoView?.({block:"nearest"});
 },[step,confirmed,done]);
 function mainAction(){
   interacted.current=true;
   if(done){setStep(0);setHistory([]);setSelected(null);setConfirmed(false);setSaveFailed(false);return;}
   if(selected===null)return;
   if(!confirmed){playAnswer(isStrongDecision(round,selected));setConfirmed(true);return;}
   playAdvance(step+1===world.rounds.length);
   setHistory(old=>[...old,selected]);setSelected(null);setConfirmed(false);setStep(old=>old+1);
 }
 return <section className="world-mission decision-world c1-focused-game" data-c1-focused={level==="C1"?"true":undefined} data-b2-focused={level==="B2"?"true":undefined} data-advanced-focused="true" data-screen={done?"results":step+1} aria-label={world.title} lang="de">
   <header>
     <div className="c1-focus-meta"><small>{level} · Tag {id.split(":")[1]}</small><small>Seite {step+1}/{world.rounds.length+1}</small></div>
     <h2>{world.title}</h2>
     <GameProgress label="Spielrunde" value={step} max={world.rounds.length}/>
   </header>
   <AdvancedGameScene kind={world.scene||sceneKind(id+" "+world.title)} level={level} step={step} total={world.rounds.length} phase={done?"done":confirmed?"selected":"ready"}/>
   {done?<div className="c1-focus-result">
     <h3 ref={heading} tabIndex={-1}>Mission abgeschlossen!</h3>
     <GameStars stars={1}/>
     <p className="c1-focus-score">{points}/{world.rounds.length} Spielpunkte</p>
     <p>Du hast alle Entscheidungen getroffen.</p>
     <ul className="c1-focus-recap">{world.rounds.map((item,i)=><li key={i}>{item.title} · {isStrongDecision(item,history[i])?"★":"✓"}</li>)}</ul>
     <small>Spielpunkte beziehen sich auf die simulierten Folgen, nicht auf eine Kursnote.</small>
     {saveFailed&&<p role="status">Der Spielstand konnte nicht gespeichert werden.</p>}
   </div>:<div className="c1-focus-task" key={step}>
     <h3 ref={heading} tabIndex={-1}>{round.title}</h3>
     {step===0&&<p>{world.intro}</p>}
     {step===0&&world.objective&&<p>{world.objective}</p>}
     {!confirmed&&world.evidence?.length>0&&<div className="c1-focus-evidence"><strong>Fallakte</strong><ul>{world.evidence.filter(item=>step!==0||item!==world.intro).map(item=><li key={item}>{item}</li>)}</ul></div>}
     <p className="c1-focus-question">{round.prompt}</p>
     {!confirmed?<div className="decision-options c1-focus-choices" role="group" aria-label="Wähle eine Antwort">{round.choices.map(choice=><button key={choice[0]} type="button" aria-pressed={selected===choice} onClick={()=>setSelected(choice)}>{choice[0]}</button>)}</div>
     :<div className="c1-focus-feedback" role="status" aria-label="Folge deiner Entscheidung" ref={feedback} tabIndex={-1}>
       <strong>{isStrongDecision(round,selected)?"Starke Entscheidung!":"Eine andere Perspektive"}</strong><p>{selected[0]}</p><p>{selected[2]}</p>
     </div>}
   </div>}
   <button className="c1-focus-primary" type="button" disabled={!done&&selected===null} onClick={mainAction}>{done?"Erneut spielen":!confirmed?"Antwort bestätigen":step+1===world.rounds.length?"Bilanz ansehen":"Weiter"}</button>
 </section>;
}
