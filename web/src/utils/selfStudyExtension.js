const DAY=86400000;
export function activeSelfStudyExtension(row, now=Date.now()){
 const token=row?.selfStudyExtension, day=new Date(now).toISOString().slice(0,10);
 return row && ["german","swahili"].includes(row.program) && /^[ABC][12]$/.test(row.level) &&
   ["active","completed","expired"].includes(row.status) && row.accessType!=="complimentary" &&
   row.terminationReason!=="partial_tuition_recovery_expired" && Number.isFinite(row.tuitionFee) &&
   row.tuitionFee>0 && row.paid===row.tuitionFee && row.balanceDue===0 &&
   typeof row.contractEnd==="string" && /^\d{4}-\d{2}-\d{2}$/.test(row.contractEnd) && row.contractEnd<day &&
   Number.isSafeInteger(token?.startsAtMs) && Number.isSafeInteger(token?.expiresAtMs) &&
   token.expiresAtMs-token.startsAtMs===30*DAY && token.startsAtMs<=now && token.expiresAtMs>now ? token:null;
}
export function selfStudyCampusPath(path,mockRoutes=[]){
 const clean=path.replace(/\/+$/,"");
 return /^\/campus\/(?:account|games|results|books|music)$/.test(clean) ||
   /^\/campus\/course(?:\/|$)/.test(clean) || /^\/exams(?:\/|$)/.test(clean) || mockRoutes.includes(clean);
}
