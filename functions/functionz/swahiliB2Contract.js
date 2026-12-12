// Guide edition 1.0 (2026-12-12). Preview contracts only; no publication entitlement.
const reading=[1,5,9,13,17], oral=[2,6,10], writtenListening=[14,18], writing=[3,7,11,15], speaking=[4,8,12,16,20];
const ranges={1:[100,120],3:[150,180],5:[100,120],7:[180,200],9:[120,150],11:[200,220],13:[100,120],14:[120,150],15:[220,250],17:[100,120],18:[100,120],20:[100,120]};
const ids=p=>Array.from({length:5},(_,i)=>p+(i+1));
const wordCount=v=>typeof v==="string"?v.trim().split(/\s+/).filter(Boolean).length:0;
function chapterContract(day){
  if(!Number.isInteger(day)||day<1||day>20)return null;
  const required={};
  let skill, rubric;
  if(reading.includes(day)){skill="Kusoma";rubric="read-write";required.readingAnswers=day===1?["main","detail","stance","inference","evidence"]:ids("R");required["writing.essay"]={targetWords:ranges[day],...(day===1?{minimumWords:80}:{})};}
  else if(oral.includes(day)||writtenListening.includes(day)){skill="Kusikiliza";rubric="listen-summary";required.listeningAnswers=ids("L");if(oral.includes(day))required.oralSummary={seconds:day===2?90:120};else required["writing.summary"]={targetWords:ranges[day]};}
  else if(speaking.includes(day)){skill="Kuzungumza";rubric="speaking";required.observedExchange={presentationMinutes:day>=16?4:3,discussionMinutes:({4:4,8:5,12:5,16:3,20:6})[day]};if(day===20)required["writing.minutes"]={targetWords:ranges[day]};}
  else {skill="Kuandika";rubric=day===19?"two-texts":"writing";if(day===19){required["writing.argument"]={targetWords:[220,250]};required["writing.message"]={targetWords:[100,120]};}else required["writing.essay"]={targetWords:ranges[day]};}
  return {program:"swahili",level:"B2",day,chapter:Math.ceil(day/5)+"."+((day-1)%5+1),lessonId:"swahili-b2-day-"+day,documentKey:"b2-day-"+day,contentVersion:1,assignmentVersion:1,rubricVersion:"sw-b2-"+rubric+"-v1",skill,mode:"practice",publication:"tutor-review",submissionEnabled:false,required,...(skill==="Kusikiliza"?{stimulus:{type:"audio",approvedAssetId:null,plays:2}}:{}),...(day%5===0?{checkpoint:day/5}:{})};
}
function validatePractice(day,response={}){
  const contract=chapterContract(day);if(!contract)return {valid:false,missing:["day"],warnings:[],awaitingEvidence:[]};
  const missing=[],warnings=[],awaitingEvidence=[];
  for(const [field,spec] of Object.entries(contract.required)){
    const v=field.split(".").reduce((a,k)=>a?.[k],response);
    if(Array.isArray(spec)){for(const id of spec)if(!wordCount(v?.[id]))missing.push(field+"."+id);}
    else if(spec.targetWords){const count=wordCount(v);if(!count||count<(spec.minimumWords||1))missing.push(field);if(count&&(count<spec.targetWords[0]||count>spec.targetWords[1]))warnings.push(field);}
    // A client-provided recording ID is never evidence of an observed performance.
    else awaitingEvidence.push(field);
  }
  return {valid:!missing.length&&!awaitingEvidence.length,missing,warnings,awaitingEvidence};
}
module.exports={chapterContract,validatePractice};
