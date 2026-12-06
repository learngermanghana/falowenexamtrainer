import React,{useState} from "react";
export const filled=(v,max=2500)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
export function taskReady(task,answer){return task.type==="form"?task.fields.every(f=>filled(answer?.[f.id],300))&&(!task.extra||filled(answer?.extra)):task.type==="choice"?Number.isInteger(answer)&&answer>=0&&answer<task.options.length:filled(answer);}
export const grammarReady=(grammar,answer)=>grammar.items.every((_,i)=>filled(answer?.[i],400));
export const chapterReady=(chapter,draft)=>chapter.tasks.every(t=>taskReady(t,draft.answers?.[t.id])&&grammarReady(t.grammar,draft.grammarAnswers?.[t.id]));
export function AnswerSummary({task,answer,grammar,grammarAnswer}){
 return <div>{task&&<><strong>{task.title}</strong>{task.type==="form"?<dl>{task.fields.map(f=><React.Fragment key={f.id}><dt>{f.label}</dt><dd>{answer?.[f.id]||"—"}</dd></React.Fragment>)}{task.extra&&<><dt>{task.extra.prompt}</dt><dd>{answer?.extra||"—"}</dd></>}</dl>:<p style={{whiteSpace:"pre-wrap"}}>{task.type==="choice"?task.options[answer]||"—":answer||"—"}</p>}</>}{grammar&&<dl>{grammar.items.map((q,i)=><React.Fragment key={i}><dt>{q.prompt}</dt><dd>{grammarAnswer?.[i]||"—"}</dd></React.Fragment>)}</dl>}</div>;
}
export function ProfessionalMarkingPanel({courseId,unitId,ready,draft,request,result,onResult,children,busy,onBusy}){
 const [review,setReview]=useState(false),[error,setError]=useState(""),[history,setHistory]=useState(null);
 async function submit(){if(!ready||busy||result?.passed)return;onBusy(true);setError("");try{const response=await request("/professional/mark-chapter",{courseId,unitId,answers:draft.answers||{},grammarAnswers:draft.grammarAnswers||{}});onResult(response.result);setReview(false);setHistory(null);}catch(e){setError(e.message);}finally{onBusy(false);}}
 async function loadHistory(){try{const response=await request("/professional/results/"+encodeURIComponent(courseId)+"/"+encodeURIComponent(unitId)+"/history");setHistory(response.attempts||[]);}catch(e){setError(e.message);}}
 return <section aria-label="Chapter marking">
 <h2>{result?.passed?"Passed · Marking locked":"Submit for marking"}</h2>
 <p>One combined marking request per completed attempt. Pass mark: 60/100. Results are saved to your account.</p>
 {result&&<><h3>{result.score}/100 · {result.passed?"Passed":"Try again"} · Attempt {result.number}</h3>{result.passed?<p>Graded submission is locked. You can still revise the lesson.</p>:<p>Review your feedback, edit your answers and submit the complete chapter again.</p>}{result.parts.map(part=><details key={part.id}><summary>{part.title} · {part.score}/20</summary>{part.details.map((detail,i)=><div key={i}><strong>{detail.label}</strong><p>Your answer: {detail.answer} · {detail.correct?"Correct":"Compare with model"}</p><p>Accepted: {detail.accepted.join(" / ")}</p></div>)}{part.writing.map(w=><div key={w.id}><p><strong>Writing: {w.score}/{w.max}</strong></p><p>{w.feedback}</p><p lang="de">Your answer: {w.answer}</p><p lang="de">Improved example: {w.example}</p><p lang="de">Model: {w.model}</p></div>)}</details>)}<button type="button" onClick={loadHistory}>Attempt history</button>{history&&<ol>{history.map(a=><li key={a.number}>Attempt {a.number} · {a.score}/100 · {a.passed?"Passed":"Try again"} · {new Date(a.markedAt).toLocaleDateString()}</li>)}</ol>}</>}
 {!result?.passed&&<><button type="button" disabled={!ready||busy} onClick={()=>setReview(v=>!v)}>{review?"Hide submission summary":"Review all answers"}</button>{!ready&&<p>Complete every workplace response and grammar answer first.</p>}{review&&<div>{children}<button type="button" disabled={busy||!ready} onClick={submit}>{busy?"Marking chapter…":"Submit complete attempt"}</button></div>}</>}
 {error&&<p role="alert">{error} <button onClick={()=>onResult(null,true)}>Refresh saved results</button></p>}
 </section>;
}
