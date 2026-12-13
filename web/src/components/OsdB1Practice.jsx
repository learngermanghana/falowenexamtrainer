import { ExamLibraryHeader, ExamLibraryCard, examLibraryListStyle } from "./ExamLibraryLayout";
import { styles } from "../styles";
import React, {useRef, useState} from "react";
import {Timer} from "./OsdA1";
import lesen from "../data/osdB1Lesen.json";
import writing from "../data/osdB1Schreiben.json";
import speaking from "../data/osdB1Sprechen.json";

export const modules = {
  lesen: {sets:lesen, label:"Lesen", minutes:65},
  writing: {sets:writing, label:"Schreiben", minutes:75},
  speaking: {sets:speaking, label:"Sprechen", minutes:15},
};
const tips = {
  writing: ["Liebe/r …, danke für deine E-Mail! Ich wollte dir unbedingt erzählen, dass …",
    "Meiner Meinung nach … Einerseits …, andererseits …",
    "Sehr geehrte Damen und Herren, ich schreibe Ihnen, weil … Mit freundlichen Grüßen"],
  speaking: ["Wie wäre es mit …? Das ist eine gute Idee! Gut, dann machen wir das so.",
    "Mein Thema lautet … Ich persönlich habe die Erfahrung gemacht, dass … In meinem Heimatland …",
    "Mir hat besonders gut gefallen, dass … Wie denkst du über …? Danke für die Frage."],
};

export const recordKey = (uid, section, mock, level = "B1") =>
  uid && "falowen:osd:" + level + ":" + (mock ? "mock:" : "") + section + ":v1:" + uid;

export function readRecords(key) {
  try { return (key && JSON.parse(localStorage.getItem(key))) || {}; }
  catch { return {}; }
}

export default function OsdB1Practice({uid, section, idToken, onComplete, mockIndex, mockSets, onBack, onSave, next, initialRecords, variant}) {
  const mock = Number.isInteger(mockIndex);
  const {sets,label,minutes} = (variant?.modules || modules)[section];
  const reading = section === "lesen";
  const oral = section === "speaking";
  const key = recordKey(uid,section,mock,variant?.level);
  const [records,setRecords] = useState(() => initialRecords || readRecords(key));
  const [index,select] = useState(mock ? mockIndex : null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const [unsaved,warn] = useState(false);
  const header = useRef(null);
  const paper = mock ? {title:mockSets[index].title, parts:mockSets[index][section]} : sets[index];
  const record = records[index] || {};
  const {answers=[],result,part=0} = record;
  const current = paper?.parts[part];
  const offset = n => paper.parts.slice(0,n).reduce((sum,p)=>sum+(reading?p.questions.length:1),0);
  const filled = value => oral ? value === true : Boolean(value?.trim());
  function save(n,value) {
    const next = {...records,[n]:value};
    setRecords(next);
    onSave?.(next);
    try { if(key) localStorage.setItem(key,JSON.stringify(next)); }
    catch { warn(true); }
  }
  React.useEffect(()=>{
    if (mock && !records[index]) save(index,{start:Date.now(),part:0,answers:[]});
  },[mock,index]);
  function open(n,reset=false) {
    if(n !== null && (reset || !records[n])) save(n,{start:Date.now(),part:0,answers:[]});
    setError(false);
    select(n);
    header.current?.focus();
  }
  function change(i,value) {
    const next=answers.slice();
    next[i]=value;
    save(index,{...record,answers:next});
  }
  function go(n) {
    save(index,{...record,part:n});
    header.current?.focus();
  }
  async function finish() {
    setBusy(true);
    setError(false);
    try {
      const response=await fetch(variant?.endpoint || "/api/osd-b1/review",{
        method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+idToken},
        body:JSON.stringify({index,section:mock ? "mock-"+section : section,answers:reading?answers:[]}),
      });
      if(!response.ok) throw new Error();
      const feedback=await response.json();
      save(index,{...record,part:0,result:feedback});
      onComplete?.();
      header.current?.focus();
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  const count=answers.filter(filled).length;
  const total=paper ? offset(paper.parts.length) : 0;
  const title = (mock ? (variant ? "Übungsprüfung " : "Modellsatz ") + (index+1) + " · " : "") + label + " · " + (paper ? paper.title : "8 Einzelübungen");
  const description = minutes + " Minuten " + (variant?.details[section] || (oral ? "Vorbereitung · ca. 15 Minuten Gespräch" : reading ? "· 5 Teile · 29 Antworten · 30 Übungspunkte" : "· 3 Aufgaben · Selbstkontrolle"));
  const eyebrow = "FALOWEN / " + (variant ? "ÖSD B2 TRAINING" : "ÖSD ZERTIFIKAT B1");
  return <section className={paper ? "osd-room za" : undefined} style={paper ? undefined : examLibraryListStyle} lang="de">
    {paper ? <header ref={header} tabIndex={-1}>
      <small>{eyebrow}</small>
      <h2>{title}</h2>
      <p>{description}</p>
    </header> : <ExamLibraryHeader ref={header} tabIndex={-1} eyebrow={eyebrow} title={title} description={description} />}
    {unsaved && <p role="alert">Fortschritt konnte nicht gespeichert werden.</p>}
    {!paper ? <div style={examLibraryListStyle}>{sets.map((set,n)=>
      <ExamLibraryCard key={n} title={set.title} badge={"ÜBUNG " + (n+1)}
        actions={<button type="button" style={records[n]?.result ? styles.secondaryButton : styles.primaryButton} onClick={()=>open(n)}>{records[n]?.result ? "✓ Auswertung" : records[n] ? "Weiter" : label+" starten"}</button>} />)}</div> : <>
      <div className="za-actions">
        <button disabled={busy} onClick={mock ? onBack : ()=>open(null)}>← {variant ? "Zur Übersicht" : mock ? "Alle Modellsätze" : "Alle Übungen"}</button>
        {!result && record.start && <Timer start={record.start} minutes={minutes}/>}
      </div>
      {result && <article role="status">{reading ?
        result.correct+" von "+total+" richtig · "+result.points+" / 30 Übungspunkte" :
        "Vergleichen Sie Ihre Antworten mit den Beispielen. Keine automatische Benotung."}</article>}
      {mock && result && (next ? <button onClick={next.open}>Weiter zu {next.label} →</button> : <strong>{variant?.finishedLabel || "✓ Modellsatz abgeschlossen"}</strong>)}
      <fieldset disabled={busy}>
        <div className="za-actions">{paper.parts.map((p,n)=>
          <button key={n} aria-pressed={part===n} onClick={()=>go(n)} style={part===n?styles.navButtonActive:styles.navButton}>
            {section==="writing"?"Aufgabe":"Teil"} {n+1} · {answers.slice(offset(n),offset(n+1)).filter(filled).length}/{offset(n+1)-offset(n)}
          </button>)}</div>
        <article key={part}>
          <h3>{current.head}</h3>
          <p style={{whiteSpace:"pre-line"}}>{current.text}</p>
          {reading ? current.questions.map(({prompt,options},j)=>{
            const i=offset(part)+j;
            const code=o=>o.split(") ")[0];
            return <label className="za-row" key={i}><span>{prompt}
              {options.length===3 && options.map(o=><div key={o}>{o}</div>)}</span>
              <select disabled={!!result} value={answers[i]||""} onChange={e=>change(i,e.target.value)}>
                <option value="">–</option>{options.map(o=><option key={o}>{code(o)}</option>)}
              </select>
              {result && <b>{result.expected[i]===answers[i]?"✓ Richtig":"Lösung: "+result.expected[i]}</b>}
            </label>;
          }) : <>
            <details><summary>Redemittel</summary><p>{(variant?.tips || tips)[section][part]}</p></details>
            {oral ? <label className="za-row"><input type="checkbox" disabled={!!result} checked={!!answers[part]} onChange={e=>change(part,e.target.checked)}/>Ich habe diesen Teil laut geübt.</label> :
              <label>Ihr Text · {answers[part]?.match(/\S+/g)?.length || 0} Wörter
                <textarea rows={9} readOnly={!!result} value={answers[part]||""} onChange={e=>change(part,e.target.value)}/>
              </label>}
            {result && <><h4>{oral?"Beispiel":"Musterlösung"}</h4><p style={{whiteSpace:"pre-line"}}>{result.models[part]}</p></>}
          </>}
        </article>
        <div className="za-actions">
          {part+1<paper.parts.length && <button onClick={()=>go(part+1)}>Weiter →</button>}
          {result ? <button onClick={()=>open(index,true)}>Erneut üben</button> :
            <button disabled={count!==total} onClick={finish}>{label} abschließen ({count}/{total})</button>}
        </div>
        {error && <p role="alert">Auswertung nicht verfügbar. Bitte erneut versuchen.</p>}
      </fieldset>
    </>}
  </section>;
}
