import React, {useState} from "react";
import { ExamLibraryHeader, ExamLibraryCard, examLibraryListStyle } from "./ExamLibraryLayout";
import { styles } from "../styles";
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
  return <section style={examLibraryListStyle} lang="de">
    <ExamLibraryHeader eyebrow="FALOWEN / ÖSD ZERTIFIKAT B1" title="8 Modellsätze"
      description="Lesen 65 Min. · Schreiben 75 Min. · Sprechen ca. 15 Min. · Hören ist nicht enthalten." />
    {mocks.map(({title},index)=>{
      const count=skills.filter(s=>attempts[s][index]?.result).length;
      return <ExamLibraryCard key={title} title={title}
        badge={"MODELLSATZ "+(index+1)+" · "+(count===3?"✓ Abgeschlossen":count+" / 3")}
        actions={skills.map(section=>{
          const attempt=attempts[section][index];
          return <button type="button" style={attempt?.result ? styles.secondaryButton : styles.primaryButton} key={section} onClick={()=>setActive({section,index})}>
            {modules[section].label}{attempt?.result ? " ✓" : attempt ? " · Weiter" : ""}
          </button>;
        })} />;
    })}
  </section>;
}
