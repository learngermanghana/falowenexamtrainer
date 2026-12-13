import React, {useState} from "react";
import OsdB1Practice, {modules, recordKey, readRecords} from "./OsdB1Practice";
import mocks from "../data/osdB1Mocks.json";

export default function OsdB1Mocks({uid,idToken,onComplete}) {
  const [active,setActive] = useState(null);
  const [records,refresh] = useState({});
  const skills = Object.keys(modules);
  const attempts = Object.fromEntries(skills.map(s=>[s,records[s] || readRecords(recordKey(uid,s,true))]));
  if (active) {
    const {section,index} = active;
    const next = skills.find(s=>s!==section && !attempts[s][index]?.result);
    return <OsdB1Practice key={section+index} section={section} uid={uid} idToken={idToken}
      initialRecords={attempts[section]} mockIndex={index} mockSets={mocks} onBack={()=>setActive(null)}
      onSave={value=>refresh({...records,[section]:value})}
      onComplete={()=>onComplete(section)}
      next={next && {label:modules[next].label,open:()=>setActive({section:next,index})}}/>;
  }
  return <section className="osd-room za" lang="de">
    <header><small>FALOWEN / ÖSD ZERTIFIKAT B1</small>
      <h2>8 Modellsätze</h2>
      <p>Lesen 65 Min. · Schreiben 75 Min. · Sprechen ca. 15 Min.</p>
    </header>
    <div className="za-grid">{mocks.map(({title},index)=>{
      const count=skills.filter(s=>attempts[s][index]?.result).length;
      return <article key={title}>
        <small>MODELLSATZ {index+1} · {count===3?"✓ Abgeschlossen":count+" / 3"}</small>
        <h3>{title}</h3>
        <div className="za-actions">{skills.map(section=>{
          const attempt=attempts[section][index];
          return <button key={section} onClick={()=>setActive({section,index})}>
            {modules[section].label}{attempt?.result ? " ✓" : attempt ? " · Weiter" : ""}
          </button>;
        })}</div>
      </article>;
    })}</div>
  </section>;
}
