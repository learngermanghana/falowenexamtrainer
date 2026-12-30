import React, {createContext, useContext, useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {cleanText, filterNotes, matchSource, noteLevels, noteSection, sections, validDay} from "./revisionNoteModel";
import "./RevisionNotes.css";

export const NotesOwner = createContext(null);
const blank = (level,day,title,section="Personal",source="") =>
  ({level,day,title,section,source,text:source,extra:"",known:false});

// Legacy workbook pages render paragraphs independently. Keep decoration local to
// the current lesson and never read form fields, hidden answers or game content.
function useBookmarks(anchor,day,level,title,view,notes,open) {
  useEffect(()=>{
    const root = anchor.current?.closest(".layout-main");
    if (!root || !day || !notes) return;
    const buttons = new Map();
    function scan() {
      const active = view || root.querySelector("[data-note-view]")?.dataset.noteView;
      const found = new Set();
      const selector = "[data-note-correction],p,li,[data-note-point]";
      for (const node of root.querySelectorAll(selector)) {
        if (node.closest("nav,header,dialog,button,a,label,summary,aside,[hidden],[aria-hidden=true],[role=alert],[role=status],[contenteditable],[data-revision-notebook],[data-note-bookmark-managed],.book-pdf-download-action,.lesson-activity-navigation,.lesson-activity-panel,[data-a1-modern-workbook-header]")) continue;
        if (node.querySelector("p,ul,ol,textarea,input,select,iframe,button:not(.rn-mark)") && !node.matches("[data-note-correction]")) continue;
        const section = noteSection(node,active);
        if (!section) continue;
        const source = node.dataset.noteCorrection || cleanText(node.textContent);
        if (source.length<4 || source.length>3000) continue;
        const fromDay = Number(node.closest("[data-feedback-day]")?.dataset.feedbackDay || day);
        if (!validDay(level,fromDay)) continue;
        const item = blank(level,fromDay,fromDay===day?title:"",section,source);
        const saved = matchSource(notes,item);
        let button = buttons.get(node);
        if (!button) {
          button = document.createElement("button");
          button.type="button";
          button.className="rn-mark";
          buttons.set(node,button);
        }
        if (button.parentNode!==node) node.appendChild(button);
        found.add(node);
        button.dataset.saved=String(!!saved);
        button.title=saved?"Edit saved note":"Save to My Notes";
        button.setAttribute("aria-label",button.title+" · "+source.slice(0,60));
        button.onclick=e=>{e.stopPropagation(); open(saved||item);};
      }
      for (const [node,button] of buttons) if (!found.has(node)) {button.remove();buttons.delete(node);}
    }
    let frame;
    const observer = new MutationObserver(()=>{
      if (!frame) frame=requestAnimationFrame(()=>{frame=null;scan();});
    });
    scan();
    observer.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["hidden","data-note-view","data-note-correction"]});
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);buttons.forEach(b=>b.remove());};
  },[anchor,day,level,title,view,notes,open]);
}

export function SaveWritingAttempt({attempt, level, day}) {
  const uid = useContext(NotesOwner);
  const [visible, show] = useState(false);
  const source = attempt?.originalLetter || attempt?.originalText;
  if (!uid || !attempt || uid !== attempt.userId || Number(attempt.day) !== day ||
      (attempt.level || attempt.courseLevel || level) !== level ||
      !validDay(level, day) || typeof source !== "string" || !source.trim()) return null;
  const title = attempt.taskTitle || "Schreiben";
  const item = blank(level, day, title, "Writing", source);
  return <>
    <button type="button" className="rn-trigger" onClick={() => show(true)}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
        <path d="M3 2h10v12l-5-3-5 3Z" fill="none" stroke="currentColor" />
      </svg> Save full attempt to My Notes
    </button>
    {visible && <Notebook key={[uid,level,day,attempt.id].join(":")} {...{uid,level,day,title}}
      correction={item} dismiss={() => show(false)} />}
  </>;
}

export function SaveCorrection({level,day,title="",source}) {
  const uid=useContext(NotesOwner);
  const [visible,show]=useState(false);
  if(!uid||!validDay(level,day)||typeof source!=="string"||!source.trim()||source.length>3000)return null;
  const item=blank(level,day,title,"Corrections",source);
  return <><button className="rn-mark" type="button" aria-label="Save correction to My Notes" title="Save correction to My Notes" onClick={()=>show(true)} />
    {visible&&<Notebook key={[uid,level,day,source].join(":")} {...{uid,level,day,title}} correction={item} dismiss={()=>show(false)}/>}</>;
}

export function AdvancedLessonNotes({level,day,title="",view}) {
  const uid=useContext(NotesOwner);
  const valid=validDay(level,Number(day));
  if (!uid || !valid) return view === "revision" ? <p>Sign in to view your saved notes.</p> : null;
  return <Notebook key={[uid,level,day].join(":")} {...{uid,level,title,view}} day={Number(day)} inline/>;
}

export function NotesButton({level,day,title="",view,archive=false}) {
  const uid=useContext(NotesOwner);
  if (!uid || !noteLevels.includes(level) || (day!=null && !validDay(level,Number(day)))) return null;
  return <Notebook key={[uid,level,day].join(":")} {...{uid,level,title,view,archive}} day={Number(day)||0}/>;
}

function Notebook({uid,level,day,title,view,archive,correction,dismiss,inline=false}) {
  const anchor=useRef(null);
  const [notes,setNotes]=useState(null);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [panel,open]=useState(null);
  const [selected,setSelected]=useState(level);
  const reading=!!day || panel!==null;
  const queryDay=!inline && view==="revision" ? 0 : day;
  useEffect(()=>{
    if (!reading) return;
    let live=true,unsubscribe;
    setError(false);setNotes(null);
    const fail=()=>{if(live)setError(true);};
    import("./revisionNoteStore").then(store=>{
      if(live)unsubscribe=store.watchNotes(uid,selected,queryDay,items=>{if(live)setNotes(items);},fail);
    }).catch(fail);
    return ()=>{live=false;unsubscribe?.();};
  },[uid,selected,queryDay,reading,retry]);
  useBookmarks(anchor,day,level,title,view,notes,open);
  const initialized=useRef(false);
  useEffect(()=>{
    if(correction && notes && !initialized.current) {
      initialized.current=true;
      open(matchSource(notes,correction)||correction);
    }
  },[correction,notes]);
  const scopeDay=panel?.day||day;
  const count=notes?.filter(n=>n.day===day).length;
  const sheetProps={ uid,title,error,archive,level:selected, changeLevel:l=>{setNotes(null);setSelected(l);}, retry:()=>setRetry(r=>r+1) };
  return <>
    {inline ? <span ref={anchor} hidden /> : correction ? (!panel && <span role="status">{error?"Could not load notes.":"Loading…" } <button type="button" onClick={dismiss}>Cancel</button></span>) : <button type="button" ref={anchor} className="rn-trigger" aria-haspopup="dialog" onClick={()=>open("list")}>
      <span aria-hidden="true">✎</span> My Notes{day && notes?" ("+count+")":""}
    </button>}
    {inline && view === "revision" && <Sheet {...sheetProps} day={day} notes={notes} panel="list" inline />}
    {panel && createPortal(<Sheet key={selected} {...sheetProps} panel={panel} day={scopeDay}
      notes={scopeDay && notes ? notes.filter(n=>n.day===scopeDay) : notes}
      open={dismiss||open}/>,document.body)}
  </>;
}

function Sheet({uid,notes,level,day,title,panel,open,error,archive,changeLevel,retry,inline=false}) {
  const ref=useRef(null);
  const [draft,setDraft]=useState(typeof panel==="object"?panel:null);
  const [original,setOriginal]=useState(panel.id?panel:null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [query,setQuery]=useState("");
  const [section,setSection]=useState("");
  const [cards,setCards]=useState([]);
  const [revealed,reveal]=useState(false);
  const [remove,setRemove]=useState(false);
  const [newDay,setNewDay]=useState(day||1);
  const [newsWords, setNewsWords] = useState("");
  useEffect(() => {
    const refresh = () => {
      try {
        setNewsWords((window.localStorage.getItem("falowen:news:selection") || "").slice(0, 3000));
      } catch { setNewsWords(""); }
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const [filterDay,setFilterDay]=useState("");
  useEffect(()=>{
    if(inline) return;
    const node=ref.current;
    node.showModal();
    return ()=>node.close();
  },[inline]);
  const edit=item=>{
    setRemove(false);setMessage("");setDraft(item);setOriginal(item?.id?item:null);
    if(ref.current)ref.current.scrollTop=0;
  };
  const patch=values=>setDraft({...draft,...values});
  async function write(before,after) {
    setBusy(true);setMessage("");
    try {
      const store=await import("./revisionNoteStore");
      await store.saveNote(uid,before,after);
      edit(null);setMessage(after?"Saved to Day "+after.day:"Note deleted");
      return true;
    } catch(e) {
      setMessage(e.message==="changed"?"This note changed elsewhere. Copy your edits and reopen it.":e.message==="duplicate"?"Already saved. Return to your notes to edit it.":"Could not save. Check your connection and try again.");
      return false;
    } finally {setBusy(false);}
  }
  const items=filterNotes(notes||[],query,section).filter(n=>!filterDay||n.day===Number(filterDay));
  const days=[...new Set(items.map(n=>n.day))];
  const card=cards[0];
  const close=()=>{if(!busy) open(null);};
  const Container=inline?"section":"dialog";
  const print=()=>{
    const node=ref.current;
    node.querySelectorAll(":scope > details").forEach(el=>{el.open=true;});
    if (inline) {
      node.dataset.notesPrinting="";
      window.addEventListener("afterprint",()=>delete node.dataset.notesPrinting,{once:true});
    }
    window.print();
  };
  return <Container ref={ref} aria-label="My Notes" data-revision-notebook
    className={inline?"rn-sheet rn-inline":"rn-sheet"}
    onCancel={inline?undefined:e=>{e.preventDefault();close();}}>
    <div className="rn-row rn-top"><h2>{inline?"My Notes · ":""}{level} · {draft?"Day "+draft.day:day?"Day "+day:"All days"}</h2>
      {!inline && <button type="button" disabled={busy} onClick={close}>Close</button>}</div>
    {inline && <p>Keep the lesson passages and writing corrections you choose to bookmark. Marking a draft does not add a note.</p>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">Notes unavailable. <button onClick={retry}>Retry</button></p>}
    {draft ? <form onSubmit={e=>{
      e.preventDefault();
      if(!busy && draft.text.trim())write(original,{...draft,text:draft.text.trim(),id:draft.id||window.crypto.randomUUID?.() || Array.from(window.crypto.getRandomValues(new Uint32Array(4))).join("-"),known:false});
    }}>
      <h3>{original?"Edit note":"Save to My Notes"}</h3>
      {draft.source?<strong>{draft.section}</strong>:<label>Section<select value={draft.section} onChange={e=>patch({section:e.target.value})}>{sections.map(s=><option key={s}>{s}</option>)}</select></label>}
      <label>Note<textarea required maxLength={3000 + (draft.section === "Writing" ? draft.source?.length || 0 : 0)} rows={5} value={draft.text} onChange={e=>patch({text:e.target.value})}/></label>
      <label>My explanation or example<textarea maxLength={1000} rows={3} value={draft.extra} onChange={e=>patch({extra:e.target.value})}/></label>
      {draft.source&&draft.text!==draft.source&&<details><summary>Original passage</summary>{draft.source}</details>}
      <div className="rn-row">
        <button className="rn-main" disabled={busy||!draft.text.trim()}>{busy?"Saving…":"Save note"}</button>
        <button type="button" disabled={busy} onClick={()=>edit(null)}>Cancel</button>
        {original&&<button type="button" disabled={busy} onClick={()=>remove?write(original,null):setRemove(true)}>{remove?"Confirm delete":"Delete"}</button>}
      </div>
    </form> : card ? <section>
      <h3>Day {card.day} · {card.section} · {cards.length} left</h3>
      <p>{card.text.includes("\nCorrect:")?card.text.split("\nCorrect:")[0]:card.extra||"Recall your "+card.section.toLowerCase()+" note for "+(card.title||"this lesson")+"."}</p>
      {revealed?<><p>{card.text.includes("\nCorrect:")?card.text.slice(card.text.indexOf("\nCorrect:")+1):card.text}</p>
        {card.text.includes("\nCorrect:")&&card.extra&&<p>{card.extra}</p>}
        <div className="rn-row">{[false,true].map(known=><button key={String(known)} disabled={busy} onClick={async()=>{
          if(await write(card,{...card,known})){setCards(cards.slice(1));reveal(false);setMessage(cards.length===1?"Revision complete.":"");}
        }}>{known?"I know this":"Revise again"}</button>)}</div></>:<button onClick={()=>reveal(true)}>Reveal explanation</button>}
      <button disabled={busy} onClick={()=>setCards([])}>End revision</button>
    </section> : <>
      {archive&&<label>Level<select value={level} onChange={e=>changeLevel(e.target.value)}>{noteLevels.map(l=><option key={l}>{l}</option>)}</select></label>}
      {!notes&&!error&&<p role="status">Loading notes…</p>}
      {notes && <>
        <div className="rn-row rn-actions">
          {!day&&<label>Day <select value={newDay} onChange={e=>setNewDay(Number(e.target.value))}>{Array.from({length:level==="A1"?22:28},(_,i)=><option key={i}>{i+1}</option>)}</select></label>}
          <button className="rn-main" onClick={()=>edit(blank(level,newDay,title))}>+ Add note</button>
          {newsWords && <button type="button" onClick={() => edit({
            ...blank(level, day || newDay, title), text: newsWords,
          })}>Import news words</button>}
          {items.length>0&&<button onClick={()=>{reveal(false);setCards([...items].sort((a,b)=>Number(a.known)-Number(b.known)));}}>Start revision</button>}
        </div>
        {!!notes.length&&<div className="rn-row rn-actions">
          <input type="search" aria-label="Search notes" placeholder="Search notes" value={query} onChange={e=>setQuery(e.target.value)}/>
          {!day&&<select aria-label="Filter day" value={filterDay} onChange={e=>setFilterDay(e.target.value)}>
            <option value="">All days</option>
            {[...new Set(notes.map(n=>n.day))].sort((a,b)=>a-b).map(d=><option value={d} key={d}>Day {d}</option>)}
          </select>}
          <select aria-label="Filter section" value={section} onChange={e=>setSection(e.target.value)}><option value="">All sections</option>{sections.map(s=><option key={s}>{s}</option>)}</select>
        </div>}
        {!items.length&&<p>{notes.length?"No matching notes.":"Bookmark a lesson passage or add your own note."}</p>}
        {days.map(d=><details key={d} open={!!day||!!query||!!section||!!filterDay}>
          <summary>Day {d} · {items.find(n=>n.day===d&&n.title)?.title || level} ({items.filter(n=>n.day===d).length})</summary>
          {items.filter(n=>n.day===d).map(n=><article key={n.id}>
            <strong>{n.section}</strong>{n.known?" · Reviewed":""}<p>{n.text}</p>
            {n.extra&&<p className="rn-extra">{n.extra}</p>}
            <button onClick={()=>edit(n)}>Edit</button>
            {n.source&&<details><summary>Original passage</summary>{n.source}</details>}
          </article>)}
        </details>)}
        {!!items.length&&<button className="rn-print" onClick={print}>Print / Save PDF</button>}
      </>}
    </>}
  </Container>;
}
