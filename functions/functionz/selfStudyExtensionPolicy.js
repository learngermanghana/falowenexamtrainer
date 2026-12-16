"use strict";
const SELF_STUDY_PRICE_GHS=350;
const SELF_STUDY_DURATION_MS=30*86400000;
const ISO = s => typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const validSource=(row,now)=>Boolean(row&&["german","swahili"].includes(row.program)&&/^[ABC][12]$/.test(row.level)&&
 ["active","completed","expired"].includes(row.status)&&row.accessType!=="complimentary"&&
 row.terminationReason!=="partial_tuition_recovery_expired"&&Number.isFinite(row.tuitionFee)&&row.tuitionFee>0&&row.paid===row.tuitionFee&&row.balanceDue===0&&
 ISO(row.contractStart)&&ISO(row.contractEnd)&&row.contractStart<=row.contractEnd&&row.contractEnd<new Date(now).toISOString().slice(0,10));
function activeSelfStudyExtension(row,now=Date.now()){
 const term=row?.selfStudyExtension;
 return validSource(row,now)&&/^FAL-SELF-[0-9a-f]{32}$/.test(term?.reference||"")&&
 Number.isSafeInteger(term?.startsAtMs)&&Number.isSafeInteger(term?.expiresAtMs)&&term.expiresAtMs-term.startsAtMs===SELF_STUDY_DURATION_MS&&
 term.startsAtMs<=now&&term.expiresAtMs>now ? term:null;
}
function canBuySelfStudyExtension(row,now=Date.now()){
 return validSource(row,now)&&!activeSelfStudyExtension(row,now);
}
module.exports={SELF_STUDY_PRICE_GHS,SELF_STUDY_DURATION_MS,activeSelfStudyExtension,canBuySelfStudyExtension};
