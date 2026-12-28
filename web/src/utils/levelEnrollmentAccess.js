function enrollmentDecision(rows,program,now=Date.now()){
 const today=new Date(now).toISOString().slice(0,10);
 const language=String(program||"german").toLowerCase().replace(/^kiswahili$/,"swahili");
 const levels=["A1","A2","B1","B2","C1","C2"];
 const validDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const validMoney=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
 const reconciled=r=>validMoney(r.tuitionFee)&&validMoney(r.paid)&&validMoney(r.balanceDue)&&Math.abs(r.paid+r.balanceDue-r.tuitionFee)<.011;
 const blocked=[],granted=[],managed=[],versions={},reviewableExpired=[];
 for(const r of Array.isArray(rows)?rows:[]){
  if(!r||r.program!==language||!levels.includes(r.level))continue;
  managed.push(r.level);versions[r.level]=Number(r.sheetVersion||1);
  // Legacy planned rows are informational; payment-driven upgrades remain blocked.
  if(r.status==="planned"&&r.accountingMode!=="payment_driven_upgrade_v1")continue;
  const ended=validDate(r.contractEnd)&&r.contractEnd<today;
  const future=validDate(r.contractStart)&&r.contractStart>today;
  const overdue=validMoney(r.balanceDue)&&r.balanceDue>0&&validDate(r.paymentDeadline)&&r.paymentDeadline<today;
  if(r.status==="cancelled"||future||overdue||(r.accountingMode==="payment_driven_upgrade_v1"&&r.status==="planned")){blocked.push(r.level);continue;}
  if(r.status==="expired"||(["active","completed"].includes(r.status)&&ended)){
   blocked.push(r.level);
   // A paid, naturally ended lower course can remain available for revision.
   // An explicit cancellation, unpaid debt or early suspension is never revived.
   if(ended&&!future&&reconciled(r)&&r.balanceDue===0)reviewableExpired.push(r.level);
   continue;
  }
  if(!["active","completed"].includes(r.status))continue;
  if(validDate(r.contractStart)&&validDate(r.contractEnd)&&r.contractStart<=today&&r.contractEnd>=today&&reconciled(r)&&(r.balanceDue===0||(r.status==="active"&&validDate(r.paymentDeadline)&&r.paymentDeadline>=today)))granted.push(r.level);
 }
 // Only a verified German contract can sponsor an optional lower-level purchase.
 const highest=Math.max(-1,...granted.filter(l=>!blocked.includes(l)).map(l=>levels.indexOf(l)));
 const lower=levels.slice(0,Math.max(0,highest));
 const anchor=(rows||[]).find(r=>r?.program===language&&r.level===levels[highest]);
 const paidAnchor=language==="german"&&anchor?.paid>0&&anchor.accessType!=="complimentary";
 const revisionLevels=lower.filter(l=>reviewableExpired.includes(l)||(!paidAnchor&&!managed.includes(l)));
 const passes=[];
 if(language==="german") for(const row of rows||[]){
   if(row?.program!==language||!["active","completed","expired"].includes(row.status)||
      !reconciled(row)||!(row.paid>0)||row.accessType==="complimentary"||
      (row.balanceDue>0&&(!validDate(row.paymentDeadline)||row.paymentDeadline<today)))continue;
   for(const [level,pass] of Object.entries(row.lowerStudyPasses||{})){
     if(!levels.includes(level)||levels.indexOf(level)>=levels.indexOf(row.level)||managed.includes(level))continue;
     if(/^FAL-LOWER-[a-f0-9]{32}$/.test(pass?.reference)&&Number.isSafeInteger(pass.startsAtMs)&&
        Number.isSafeInteger(pass.expiresAtMs)&&pass.startsAtMs<=now&&now<pass.expiresAtMs)
       passes.push({level,...pass});
   }
 }
 const available=paidAnchor?lower.filter(l=>!managed.includes(l)&&!passes.some(p=>p.level===l)):[];
 if(paidAnchor)for(const l of lower)if(!granted.includes(l)&&!revisionLevels.includes(l))blocked.push(l);
 const offer=available.length?{levels:available,anchor:anchor.level,contractEnd:anchor.contractEnd}:null;
 const digitalPasses=passes.map(p=>p.level);
 const effectiveBlocked=blocked.filter(l=>!revisionLevels.includes(l)&&!digitalPasses.includes(l));
 return {offer,passes,revisionLevels,blocked:[...new Set(effectiveBlocked)],granted:[...new Set([...granted,...revisionLevels,...digitalPasses])].filter(l=>!effectiveBlocked.includes(l)),managed:[...new Set(managed)],versions};
}
function blockedEnrollmentLevels(rows,program,now){return enrollmentDecision(rows,program,now).blocked;}
export {enrollmentDecision,blockedEnrollmentLevels};
export function routeEnrollmentLevel(path,search,profile){const s=String(path||"");if(!/^\/(?:campus\/course\/|exams\/|attendance\/)/i.test(s))return "";if(s==="/exams/overview"||s==="/exams/mocks")return "";const direct=s.match(/(?:^|[\/-])([abc][12])(?=[\/-]|$)/i)?.[1];const params=new URLSearchParams(search||"");const hint=[params.get("level"),params.get("assignmentId"),params.get("assignmentKey")].map(v=>String(v||"").match(/^([abc][12])(?=[\s-]|$)/i)?.[1]).find(Boolean);return String(direct||hint||(s.startsWith("/campus/course/")?profile?.level:"")||"").toUpperCase();}
