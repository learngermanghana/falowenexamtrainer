"use strict";
const {activeSelfStudyExtension}=require("./selfStudyExtensionPolicy");
function enrollmentDecision(rows,program,now=Date.now(),options={}){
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
 // Earlier course material is included with a valid higher-level contract.
 // This is an access entitlement, not a renewal or a change to the old ledger.
 const highest=Math.max(-1,...granted.filter(l=>!blocked.includes(l)).map(l=>levels.indexOf(l)));
 const inherited=levels.slice(0,Math.max(0,highest)).filter(l=>!managed.includes(l)||reviewableExpired.includes(l)||granted.includes(l));
 const revisionLevels=inherited.filter(l=>!granted.includes(l));
 const selfStudy=options.selfStudy===true?(rows||[]).filter(r=>r.program===language&&activeSelfStudyExtension(r,now)):[];
 const digital=selfStudy.map(r=>r.level);
 const effectiveBlocked=blocked.filter(l=>!revisionLevels.includes(l)&&!digital.includes(l));
 return {blocked:[...new Set(effectiveBlocked)],granted:[...new Set([...granted,...revisionLevels,...digital])].filter(l=>!effectiveBlocked.includes(l)),managed:[...new Set(managed)],versions,
  ...(options.selfStudy===true?{selfStudyEndsAtMs:selfStudy.length?Math.min(...selfStudy.map(r=>r.selfStudyExtension.expiresAtMs)):null}:{})};
}
function blockedEnrollmentLevels(rows,program,now){return enrollmentDecision(rows,program,now).blocked;}
async function enrollmentRows(ref,transaction=null){if(!ref)return [];const query=ref.collection("levelEnrollments");const snap=await (transaction?transaction.get(query):query.get());return snap.docs.map(d=>d.data());}
function ownsEnrollmentProfile(match,identity){const profile=match?.data||match?.snap?.data();return !!profile&&!!identity?.uid&&(profile.uid===identity.uid||(!profile.uid&&match.snap?.id===identity.uid));}
function practiceLevel(req,profile){const path=String(req.path||"");const direct=path.match(/(?:^|[\/-])([abc][12])(?=[\/-]|$)/i)?.[1];const body=req.body||{},query=req.query||{};const explicit=[body.assignmentKey,body.assignmentId,query.assignmentKey,query.assignmentId,body.mockId,query.mockId,body.level,query.level].map(v=>String(v||"").match(/^([abc][12])(?=[\s-]|$)/i)?.[1]).filter(Boolean);return [...new Set([direct,...explicit].filter(Boolean).map(v=>v.toUpperCase()).concat(!direct&&!explicit.length?[String(profile.level||"").toUpperCase()]:[]))];}
function practiceBlocked(req,profile,rows,now=Date.now(),standaloneExamLevels=[]){
 if(req.method==="GET"&&req.path==="/exam-room/results")return false;
 const standard=enrollmentDecision(rows,"german",now);
 const digital=enrollmentDecision(rows,"german",now,{selfStudy:true});
 const limited=!standard.granted.length&&digital.selfStudyEndsAtMs!==null;
 const examRoute=/^\/(?:[abc][12]-mock|exam-room)(?:[-/]|$)/i.test(String(req.path||""));
 return practiceLevel(req,profile).some(level=>{
  if(limited&&!digital.granted.includes(level))return !(examRoute&&standaloneExamLevels.includes(level));
  return digital.blocked.includes(level);
 });
}
// Course recordings use the same authoritative enrollment ledger as the workbook.
async function enrolledCourseMediaAccess({ authedUser, profileMatch, existingEnrollment, level, activeStatuses, hasStaffAccess, legacyBlockReason, now = Date.now() }) {
  if (hasStaffAccess || !ownsEnrollmentProfile(profileMatch, authedUser)) return legacyBlockReason;
  const student = profileMatch.data || profileMatch.snap.data();
  const program = String(student.program || "german").toLowerCase();
  if (program === "swahili" || program === "kiswahili") return legacyBlockReason;
  const status = String(student.status || "").trim().toLowerCase();
  if (status && !activeStatuses.has(status)) return "student_inactive";
  const rows = existingEnrollment?.profileId && existingEnrollment.profileId === profileMatch.snap.id
    ? existingEnrollment.rows
    : await enrollmentRows(profileMatch.snap.ref);
  const access = enrollmentDecision(rows, "german", now, {selfStudy:true});
  if (access.blocked.includes(level) ||
      (access.selfStudyEndsAtMs!==null && !enrollmentDecision(rows,"german",now).granted.length && !access.granted.includes(level))) return "level_enrollment_blocked";
  if (access.granted.includes(level)) return "";
  return legacyBlockReason;
}
module.exports={enrollmentDecision,blockedEnrollmentLevels,enrollmentRows,ownsEnrollmentProfile,practiceBlocked,enrolledCourseMediaAccess};
