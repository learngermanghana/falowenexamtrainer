import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const component = name => readFileSync(new URL("../web/src/components/" + name, import.meta.url), "utf8");
const page = component("AssignmentSubmissionPage.js");
const panel = component("A1CanonicalSubmissionPanel.jsx");
function between(source, start, end) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, start);
  return source.slice(from, to);
}

test("A1 locked view hides the first editor and keeps history below corrected work", () => {
  assert.match(between(page, "{!lockedA1 && <>", "</form>"), /ref=\{submissionTextRef\}/);
  assert.match(between(page, "ref={resubmissionTextRef}", "Previous submission (read only)"), /onClick=\{handleResubmit\}/);
  assert.match(page, /lockedA1 && !isFamilyResubmission && selectedPreview\?\.submissionText && !resubmissionText/);
  const seed = between(panel, "const seed = () =>", "timer = window.setTimeout(seed, 0)");
  const root = {querySelector: selector => selector.includes("data-compact-locked-submission") ? {} : {value:"my edits"}};
  runInNewContext(seed + "\nseed()", {
    workbookSeedUserEditedRef:{current:false}, submitRootRef:{current:root},
    mappedWorkbookText:"old draft", setReactTextareaValue: () => assert.fail("overwrote correction"),
  });
});

// Run the production event handlers with isolated state and a fake Firebase boundary.
async function retry(score, limitReached = false) {
  const previous = "Teil 1\nLiebe Julia, komm bitte!\nTeil 2\nIch möchte Deutsch lernen.";
  const corrected = "Teil 1\nLiebe Julia, ich feiere am Samstag um acht Uhr bei mir zu Hause. Bring bitte etwas zu trinken mit! Liebe Grüße, Anna\nTeil 2\nSehr geehrte Damen und Herren, ich möchte im Juli einen Deutschkurs besuchen. Wann beginnt der Unterricht und wie viel kostet der Kurs? Mit freundlichen Grüßen, Anna";
  const calls = [];
  const noop = () => {};
  const state = {
    latestSelectedAssignmentScore:score, rawSelectedScore:score, isSelectedLocked:true, resubmissionLimitReached:limitReached,
    isFamilyResubmission:false, selectedPreview:{submissionText:previous},
    resubmissionText:"", resubmissionTextRef:{current:{focus:noop}},
    setResubmissionText:value => {state.resubmissionText=value;},
    resubmissionImprovement:"I added the time, place, course start and cost questions.",
    setResubmissionStatus:value => {state.status=value;},
    selectedAssignmentLevel:"A1", selectedAssignmentDay:20, selectedAssignmentChapter:"12.3",
    selectedCanonicalAssignmentKey:"A1-12.3", selectedAssignmentId:"A1-12.3", selectedChapterKey:"12.3",
    form:{assignmentTitle:"A1 Day 20"}, dynamicMaxSubmissionCharacters:2500,
    canSubmitSelected:()=>true, hasMatchingRecentSubmission:()=>false, submissionCooldownRemainingMs:0,
    selectedResubmissionCount:0, selectedSubmissionAttemptCount:1,
    user:{uid:"fixture"}, studentCode:"", studentScopeKey:"fixture", studentName:"", studentProfile:{},
    db:{}, functions:{}, httpsCallable:(_,name)=>async payload=>{calls.push({name,payload});return {data:{attemptsUsed:2}};},
    setFamilyRetry:noop, triggerInteractionFeedback:noop, showToast:noop, setResubmissionImprovement:noop,
    collection:noop, query:noop, where:noop, orderBy:noop, limit:noop, getDocs:async()=>({docs:[]}), setRecentSubmissions:noop,
    corrected,
  };
  const copy = between(page, "setResubmissionText(selectedPreview.submissionText);", "}}");
  const change = between(page, "ref={resubmissionTextRef}", "onInput=").match(/onChange=\{(.+)\}/)[1];
  runInNewContext(copy, state);
  assert.equal(state.resubmissionText, previous);
  runInNewContext("(" + change + ")({target:{value:corrected}})",state);
  assert.equal(state.resubmissionText, corrected);
  const logic = between(page,"const SUBMISSION_COLLECTION =", "const WordProgress =") +
    "const {selectedAssignmentFailed,hasSelectedAssignmentScore} = deriveResubmissionAccessState({rawSelectedScore,isSelectedLocked});\n" +
    between(page,"const handleResubmit = async", "\n  };") + "\n  }; handleResubmit()";
  await runInNewContext(logic,state);
  return {calls,previous,corrected,status:state.status};
}

test("Day 20 sends both edited emails as attempt two, keeping the original separate", async () => {
  const {calls,previous,corrected,status} = await retry(45);
  assert.equal(calls.length,1,status.error);
  assert.equal(calls[0].name,"submitAssignmentResubmission");
  const {payload} = calls[0];
  assert.equal(payload.canonicalAssignmentKey,"A1-12.3");
  assert.equal(payload.attemptNumber,2);
  assert.equal(payload.previousSubmissionText,previous);
  assert.equal(payload.submissionText,corrected);
  assert.match(status.success,/sent successfully/);
});

for (const [reason,score,limit] of [["awaiting review",null,false],["pass",60,false],["attempt cap",40,true]]) {
  test("Day 20 blocks " + reason, async () => {
    const {calls,status} = await retry(score,limit);
    assert.equal(calls.length,0);
    assert.ok(status.error);
  });
}
