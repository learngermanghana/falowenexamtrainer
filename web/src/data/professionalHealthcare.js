// Shared grading helpers only. Course material is served by authenticated backend routes.
export const normalizeAnswer=value=>String(value??"").trim().toLocaleLowerCase("de").replace(/[.!?]+$/,"").replace(/\s+/g," ").replace(/\s*;\s*/g,";").normalize("NFC");
export function gradeProfessionalTask(task,answer){if(task.type==="form")return task.fields.map(field=>({id:field.id,correct:field.accepted.some(v=>normalizeAnswer(v)===normalizeAnswer(answer?.[field.id]))}));if(task.type==="choice")return [{id:task.id,correct:answer===task.correct}];return null;}
export function gradeProfessionalGrammar(exercise,answers={}){return exercise.items.map((item,index)=>({index,correct:item.accepted.some(v=>normalizeAnswer(v)===normalizeAnswer(answers[index]))}));}
export const professionalDraftKey=(uid,course,chapter)=>"falowen:professional-preview:v2:"+[uid,course,chapter].map(encodeURIComponent).join(":");
