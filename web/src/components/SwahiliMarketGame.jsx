import React,{useState,useRef} from "react";
import AdvancedGameScene from "./AdvancedGameScene";
import GameProgress from "./GameProgress";
import GameConversation from "./GameConversation";
import GameCompletion from "./GameCompletion";
import "./SwahiliMarketGame.css";
export const SOKONI_MISSION = {title:"Sokoni · Kikapu na bajeti",scene:"shop",intro:"Una shilingi 10,000. Nunua matunda na mboga. Bei ni za mchezo.",budget:10000,products:[{id:"orange",label:"machungwa",icon:"🍊",price:500},{id:"avocado",label:"maparachichi",icon:"🥑",price:1000},{id:"greens",label:"mafungu ya mchicha",icon:"🥬",price:1000}],target:{orange:4,avocado:2,greens:4},discount:500,reflection:"Eleza ulichonunua, jumla ya bei na punguzo."};

const dragType="application/x-falowen-swahili-product";
import {playAnswer,playAdvance} from "./gameAudio";

export const marketTotal=(products,quantities)=>products.reduce((sum,p)=>sum+p.price*(quantities[p.id]||0),0);
export const marketMatches=(products,quantities,target)=>products.every(p=>(quantities[p.id]||0)===(target[p.id]||0));
export default function SwahiliMarketGame({mission=SOKONI_MISSION,day=10}){
 const [quantities,setQuantities]=useState({}),[phase,setPhase]=useState("basket"),[discount,setDiscount]=useState(0),[payment,setPayment]=useState(""),[feedback,setFeedback]=useState("");
 const [lastProduct,setLastProduct]=useState(null);
 const locked=useRef(false);

 const total=marketTotal(mission.products,quantities),due=total-discount;
 const correctCount=mission.products.filter(p=>(quantities[p.id]||0)===(mission.target[p.id]||0)).length;
 const stages=mission.discount?["basket","bargain","pay","done"]:["basket","pay","done"];
 const step=stages.indexOf(phase);
 function fail(message){setFeedback(message);playAnswer(false);}
 function move(next){if(locked.current)return;locked.current=true;setFeedback("");setPhase(next);playAdvance(next==="done");}
 React.useEffect(()=>{locked.current=false;},[phase]);
 function change(product,amount){
  if(phase!=="basket"||locked.current)return;
  const quantity=(quantities[product.id]||0)+amount;
  if(quantity<0||quantity>20||total+product.price*amount>mission.budget)return;
  setLastProduct(product);
  setFeedback("");
  setQuantities(old=>{const next=Math.max(0,Math.min(20,(old[product.id]||0)+amount));const updated={...old,[product.id]:next};return marketTotal(mission.products,updated)>mission.budget?old:updated;});
 }
 function checkout(){if(locked.current)return;if(!marketMatches(mission.products,quantities,mission.target)){fail("Kagua idadi ya bidhaa kwenye orodha.");return;}move(mission.discount?"bargain":"pay");}
 function bargain(polite){if(locked.current)return;if(!polite){fail("Omba punguzo kwa heshima.");return;}setDiscount(mission.discount);move("pay");}
 function pay(){if(locked.current)return;if(!payment.trim()||Number(payment)!==due){fail("Kagua jumla ya bili.");return;}move("done");}
 function restart(){locked.current=false;setQuantities({});setLastProduct(null);setDiscount(0);setPayment("");setFeedback("");setPhase("basket");}
 return <section className="world-mission sw-immersive" lang="sw" aria-label={mission.title}>
 <header><small>A1 · Somo la {day}</small><h2>{mission.title}</h2><p>{mission.intro}</p><GameProgress label="Hatua za mchezo" value={step} max={stages.length-1}/></header>
 <AdvancedGameScene kind="shop" level="A1" language="sw" step={step} total={stages.length-1}
  stop={phase==="basket"?(lastProduct?24+45*mission.products.indexOf(lastProduct)/Math.max(1,mission.products.length-1):14):({bargain:76,pay:83,done:90})[phase]}
  item={phase==="basket"?lastProduct?.icon:undefined}
  phase={phase==="done"?"done":feedback?"retry":phase==="basket"&&lastProduct?"selected":"ready"}
  location={{basket:"Kikapu",bargain:"Punguzo",pay:"Malipo",done:"Risiti"}[phase]}/>
 <div className="sw-immersive-layout"><div className="sw-immersive-stage"><h3>🧺 Kikapu</h3>
 <div className="sw-stage-items" aria-label="Kikapu cha ununuzi" data-drop-ready={phase==="basket"} onDragOver={e=>{if(phase==="basket"&&e.dataTransfer.types.includes(dragType))e.preventDefault();}} onDrop={e=>{e.preventDefault();const p=mission.products.find(p=>p.id===e.dataTransfer.getData(dragType));if(p)change(p,1);}}>{mission.products.filter(p=>quantities[p.id]>0).map(p=><div key={p.id} className="sw-stage-item"><span aria-hidden="true">{p.icon}</span><strong>{quantities[p.id]} × {p.label}</strong></div>)}</div>
 <dl className="sw-market-ledger"><div><dt>Bajeti</dt><dd>{mission.budget.toLocaleString("en")} TSh</dd></div><div><dt>Jumla</dt><dd>{total.toLocaleString("en")} TSh</dd></div>{discount>0&&<div><dt>Punguzo</dt><dd>−{discount} TSh</dd></div>}<div><dt>Pesa inayobaki</dt><dd>{(mission.budget-due).toLocaleString("en")} TSh</dd></div></dl>
 </div><div className="sw-immersive-task">
 {phase==="basket"&&<><h3>Orodha ya ununuzi</h3><p className="sw-market-help">Gusa + kuongeza bidhaa au − kupunguza. · Tap + to add or − to remove.</p><p>{mission.products.filter(p=>mission.target[p.id]>0).map(p=>mission.target[p.id]+" × "+p.label).join(" · ")}</p><GameProgress label="Bidhaa zinazolingana na orodha" value={correctCount} max={mission.products.length}/>
 <div className="sw-market-products">{mission.products.map(p=><div className="sw-market-product" key={p.id}><span aria-hidden="true" draggable={total+p.price<=mission.budget} onDragStart={e=>{e.dataTransfer.effectAllowed="copy";e.dataTransfer.setData(dragType,p.id);}}>{p.icon}</span><div><strong>{p.label}</strong><small>{p.price.toLocaleString("en")} TSh</small></div><button type="button" aria-label={"Punguza "+p.label} disabled={!quantities[p.id]} onClick={()=>change(p,-1)}>−</button><output aria-label={"Idadi ya "+p.label}>{quantities[p.id]||0}</output><button type="button" aria-label={"Ongeza "+p.label} disabled={total+p.price>mission.budget||(quantities[p.id]||0)>=20} onClick={()=>change(p,1)}>+</button></div>)}</div><button type="button" onClick={checkout}>Kagua kikapu · Check basket</button></>}
 {phase==="bargain"&&<><GameConversation language="sw" speaker="Muuzaji" text="Unaweza kusema nini ili kupata punguzo?" reaction={feedback?"retry":"neutral"}/><button type="button" onClick={()=>bargain(true)}>Unaweza kupunguza bei kidogo, tafadhali?</button><button type="button" onClick={()=>bargain(false)}>Sitakulipa!</button></>}
 {phase==="pay"&&<><GameConversation language="sw" speaker="Muuzaji" text="Jumla ni shilingi ngapi?" reaction={feedback?"retry":"neutral"}/>{discount>0&&<p>Muuzaji: Sawa, punguzo la shilingi {discount}.</p>}<label>Andika kiasi cha kulipa (TSh)<input type="number" min="0" inputMode="numeric" value={payment} onChange={e=>setPayment(e.target.value)}/></label><button type="button" onClick={pay}>Lipa</button></>}
 {phase==="done"&&<div role="status"><h3>Hongera! Umelipa.</h3><p>Risiti: {due.toLocaleString("en")} TSh</p><p>{mission.reflection}</p><button type="button" onClick={restart}>Cheza tena</button><GameCompletion participation /></div>}
 {feedback&&<p role="status" className="sw-immersive-feedback">{feedback}</p>}
 </div></div><small>Zoezi la hiari · Bei za kubuni · Halina alama za kozi</small></section>;
}
