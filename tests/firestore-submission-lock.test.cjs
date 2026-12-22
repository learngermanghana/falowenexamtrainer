const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { collection, doc, getDoc, getDocs, query, where, setDoc, deleteDoc, serverTimestamp, writeBatch } = require('firebase/firestore');
let env;
async function seedAccess(uid,level,mode='full',expiresAtMs=Date.now()+600000) {
  const profile={uid,program:'german',level,paymentStatus:mode==='full'?'paid':'pending'};
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    await setDoc(doc(db,'students',uid),profile);
    await setDoc(doc(db,'learnerAiConsent',uid),{version:1,allowed:true});
    await setDoc(doc(db,'courseSubmissionAccess',uid),{uid,profileId:uid,profileFields:profile,mode,levels:mode==='full'?['A1','A2','B1','B2','C1','C2'].slice(0,['A1','A2','B1','B2','C1','C2'].indexOf(level)+1):[level],day1Keys:[level==='A1'?'A1-0.1':level+'-1.1'],expiresAtMs});
  });
}
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-falowen-locks', firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') } });
});
after(async () => { await env?.cleanup(); });
test('a missing lock read is denied to a student but allowed to staff', async () => {
  const student = env.authenticatedContext('student-one', { email: 'student@example.com' }).firestore();
  const staff = env.authenticatedContext('staff-one', { staff: true }).firestore();
  await assertFails(getDoc(doc(student, 'submissionLocks/not-created')));
  await assertSucceeds(getDoc(doc(staff, 'submissionLocks/not-created')));
});
test('A1 timed mock can check its own unused lock without exposing another student', async () => {
  const owner = env.authenticatedContext('timed-student', { email: 'student@example.com' }).firestore();
  const other = env.authenticatedContext('student-two').firestore();
  const signedOut = env.unauthenticatedContext().firestore();
  // The UI normalizes both UID and assignment key when constructing the lock ID.
  const path = 'submissionLocks/timed__timed-student__a1-13';
  const unused = await assertSucceeds(getDoc(doc(owner, path)));
  if (unused.exists()) throw new Error('First timed attempt must not already exist');

  await assertFails(getDoc(doc(other, path)));
  await assertFails(getDoc(doc(signedOut, path)));
  await assertFails(getDoc(doc(owner, 'submissionLocks/timed__student-two__a1-13')));
  await assertFails(getDoc(doc(owner, 'submissionLocks/unrelated-missing-lock')));

  await seedAccess('timed-student','A1');
  const lock = { studentId: 'timed-student', assignmentKey: 'A1-13',
    timerRecord: true, status: 'active', level: 'A1', durationSeconds: 2100 };
  await assertSucceeds(setDoc(doc(owner, path), lock));
  const active = await assertSucceeds(getDoc(doc(owner, path)));
  if (!active.exists() || active.data().status !== 'active') {
    throw new Error('Owner cannot resume their timed attempt');
  }
  await assertFails(getDoc(doc(other, path)));
});

// All A2 and B1 timed workbooks, including their final mocks, share the
// missing-document lookup used by the A1 timed start screen.
for (const [level, assignmentKey, durationSeconds] of [
  ['A2', 'A2-8.21', 40 * 60],
  ['A2', 'A2-10.28', 45 * 60],
  ['B1', 'B1-6.18', 55 * 60],
  ['B1', 'B1-10.28', 60 * 60],
]) {
  test(`${level} ${assignmentKey} verifies an unused attempt and preserves isolation`, async () => {
    const uid = `timed-${level.toLowerCase()}-${assignmentKey.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    const owner = env.authenticatedContext(uid, { email: `${level.toLowerCase()}@example.com` }).firestore();
    const outsider = env.authenticatedContext('student-other-level').firestore();
    const lockId = `timed__${uid}__${assignmentKey.toLowerCase()}`;
    const lockRef = doc(owner, 'submissionLocks', lockId);
    const firstLookup = await assertSucceeds(getDoc(lockRef));
    if (firstLookup.exists()) throw new Error('A first timed attempt should have no lock');

    await assertFails(getDoc(doc(outsider, 'submissionLocks', lockId)));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'submissionLocks', lockId)));
    await seedAccess(uid,level);
    await assertSucceeds(setDoc(lockRef, {
      studentId: uid,
      studentEmail: `${level.toLowerCase()}@example.com`,
      assignmentKey,
      level,
      timerRecord: true,
      status: 'active',
      durationSeconds,
    }));
    const stored = await assertSucceeds(getDoc(lockRef));
    if (!stored.exists() || stored.data().durationSeconds !== durationSeconds) {
      throw new Error('A timed attempt must remain resumable by its owner');
    }
    await assertFails(getDoc(doc(outsider, 'submissionLocks', lockId)));
    // A second consent click must never make an existing attempt look unused.
    if (!stored.exists()) throw new Error('The attempt lock unexpectedly disappeared');
  });
}

test('owner-scoped lookup permits first submission and saving a draft without broadening access', async () => {
  const db = env.authenticatedContext('student-one', { email: 'student@example.com' }).firestore();
  const locks = query(collection(db, 'submissionLocks'), where('studentId', '==', 'student-one'));
  const before = await assertSucceeds(getDocs(locks));
  if (before.docs.length !== 0) throw new Error('Expected no existing locks');
  await seedAccess('student-one','A2');
  const payload = { studentId: 'student-one', assignmentKey: 'A2-4.11', submissionText: 'TEIL 3\n1. B\nTEIL 4\n1. A', level: 'A2' };
  await assertSucceeds(setDoc(doc(db, 'submissionDrafts/first-draft'), { ...payload, status: 'draft' }));
  await assertSucceeds(setDoc(doc(db, 'submissions/first-submission'), { ...payload, status: 'submitted' }));
  await assertSucceeds(setDoc(doc(db, 'submissionLocks/first-lock'), payload));
  const after = await assertSucceeds(getDocs(locks));
  if (after.docs.length !== 1 || after.docs[0].id !== 'first-lock') throw new Error('Expected the newly saved lock');
  const other = env.authenticatedContext('student-two').firestore();
  await assertFails(getDoc(doc(other, 'submissionLocks/first-lock')));
  await assertFails(getDocs(query(collection(other, 'submissionLocks'), where('studentId', '==', 'student-one'))));
});

for (const level of ['A1', 'A2', 'B1']) {
  test(`${level} first submission: ownership-filtered draft and lock reads, save and verification`, async () => {
    const uid = `first-${level.toLowerCase()}`;
    const student = env.authenticatedContext(uid, {email:`${uid}@example.com`}).firestore();
    const outsider = env.authenticatedContext('unrelated-student').firestore();
    const draftId = `${uid}__${level.toLowerCase()}__chapter`;
    const draftRef = doc(student, 'submissionDrafts', draftId);
    const lockRef = doc(student, 'submissionLocks', draftId);
    const draftsQuery = query(collection(student, 'submissionDrafts'),where('studentId','==',uid));
    const locksQuery = query(collection(student,'submissionLocks'),where('studentId','==',uid));
    // The rules MUST reject unowned missing document gets. Only safe queries
    // are used before creation. This mirrors first-time React submissions.
    await assertFails(getDoc(draftRef));
    await assertFails(getDoc(lockRef));
    const firstDrafts = await assertSucceeds(getDocs(draftsQuery));
    const firstLocks = await assertSucceeds(getDocs(locksQuery));
    if (firstDrafts.docs.length || firstLocks.docs.length) throw new Error('Expected first submission to be empty');
    await seedAccess(uid,level);
    const body = {studentId:uid,ownerUid:uid,uid,userId:uid,level,
      assignmentKey:`${level}-1.1`,submissionText:'1. A 2. B 3. C',status:'draft'};
    await assertSucceeds(setDoc(draftRef,body,{merge:true}));
    const saved = await assertSucceeds(getDoc(draftRef));
    if (!saved.exists() || saved.data().submissionText !== body.submissionText) throw new Error('Cloud draft failed');
    await assertSucceeds(setDoc(doc(student,'submissions',draftId),{...body,status:'submitted'}));
    await assertSucceeds(setDoc(lockRef,{studentId:uid,ownerUid:uid,assignmentKey:body.assignmentKey,
      level,status:'submitted',submissionId:draftId},{merge:true}));
    const finalLocks = await assertSucceeds(getDocs(locksQuery));
    if (!finalLocks.docs.some(item=>item.id===draftId)) throw new Error('Final submission lock could not be found');
    await assertFails(getDocs(query(collection(outsider,'submissionLocks'),where('studentId','==',uid))));
  });
}

for (const [level, key] of [['A1','A1-12.3'],['A2','A2-8.21'],['B1','B1-6.18']]) {
  test(`${level} timed assignment first-use and expired-to-submitted transition remain writable by its owner`,async()=>{
    const uid=`timer-student-${level.toLowerCase()}`;
    const student=env.authenticatedContext(uid,{email:`${uid}@example.com`}).firestore();
    const other=env.authenticatedContext(`${uid}-other`).firestore();
    const id=`timed__${uid}__${key.toLowerCase()}`;
    const ref=doc(student,'timedAssignmentAttempts',id);
    const missing=await assertSucceeds(getDoc(ref));
    if(missing.exists())throw new Error('New timed attempt must not already exist');
    await assertFails(getDoc(doc(other,'timedAssignmentAttempts',id)));
    const now=Date.now();
    const base={studentId:uid,studentEmail:`${uid}@example.com`,
      assignmentKey:key,level,status:'active',startedAt:serverTimestamp(),
      clientStartedAt:now,durationSeconds:1800,createdAt:serverTimestamp(),
      updatedAt:serverTimestamp()};
    await seedAccess(uid,level);
    await assertSucceeds(setDoc(ref,base));
    const started=await assertSucceeds(getDoc(ref));
    if(!started.exists()||started.data().status!=='active')throw new Error('Timer failed to start');
    await assertSucceeds(setDoc(ref,{status:'expired',expiredAt:serverTimestamp(),
      updatedAt:serverTimestamp()},{merge:true}));
    await assertSucceeds(setDoc(ref,{status:'submitted',submittedAt:serverTimestamp(),
      updatedAt:serverTimestamp()},{merge:true}));
    const sent=await assertSucceeds(getDoc(ref));
    if(sent.data().status!=='submitted')throw new Error('Timer did not complete');
    await assertFails(setDoc(doc(other,'timedAssignmentAttempts',id),{status:'active'},{merge:true}));
  });
}

// A failed second write must never leave the learner's final answer orphaned.
for (const level of ['A1', 'A2', 'B1']) {
  test(`${level} final work and submission lock commit atomically under owner rules`, async () => {
    const uid = `atomic-${level.toLowerCase()}`;
    const student = env.authenticatedContext(uid, { email: `${uid}@example.com` }).firestore();
    const outsider = env.authenticatedContext(`${uid}-outsider`).firestore();
    const submissionId = `${uid}-answer`;
    const submissionRef = doc(student, 'submissions', submissionId);
    const lockRef = doc(student, 'submissionLocks', submissionId);
    const payload = {
      studentId: uid,
      uid,
      userId: uid,
      ownerUid: uid,
      level,
      assignmentKey: `${level}-1.1`,
      submissionText: 'The student completed part of this timed task.',
      status: 'submitted',
    };
    await seedAccess(uid,level);
    const batch = writeBatch(student);
    batch.set(submissionRef, payload);
    batch.set(lockRef, {
      studentId: uid,
      level,
      assignmentKey: payload.assignmentKey,
      submissionId,
      status: 'submitted',
    }, { merge: true });
    await assertSucceeds(batch.commit());
    const submitted = await assertSucceeds(getDoc(submissionRef));
    const lock = await assertSucceeds(getDoc(lockRef));
    if (!submitted.exists() || !lock.exists() || lock.data().submissionId !== submissionId) {
      throw new Error('The confirmed answer and submission lock must both exist');
    }
    const failedBatch = writeBatch(outsider);
    const deniedRef = doc(outsider, 'submissionLocks', submissionId);
    const ownRef = doc(outsider, 'submissions', `${uid}-outsider-should-not-write`);
    failedBatch.set(ownRef, { studentId: `${uid}-outsider`, status: 'submitted', level });
    failedBatch.set(deniedRef, { studentId: uid, assignmentKey: payload.assignmentKey });
    await assertFails(failedBatch.commit());
    const ownStillMissing = await assertSucceeds(getDocs(query(
      collection(outsider, 'submissions'), where('studentId', '==', `${uid}-outsider`)
    )));
    if (!ownStillMissing.empty) throw new Error('Rejected batch leaked a partial submission');
  });
}

test('trial writes require an unexpired server-issued grant and the exact canonical Day 1 assignment',async()=>{
 const uid='trial-safeguard';
 const db=env.authenticatedContext(uid,{email:'trial@example.com'}).firestore();
 const data={studentId:uid,level:'A2',program:'german',assignmentKey:'A2-1.1',canonicalAssignmentKey:'A2-1.1',day:1,status:'draft'};
 await assertFails(setDoc(doc(db,'submissionDrafts','trial-before-grant'),data));
 await seedAccess(uid,'A2','trial');
 await assertSucceeds(setDoc(doc(db,'submissionDrafts','trial-day1'),data));
 await assertSucceeds(setDoc(doc(db,'submissions','trial-day1'),{...data,status:'submitted'}));
 await assertSucceeds(setDoc(doc(db,'submissionLocks','trial-day1'),data));
 for(const name of ['submissionDrafts','submissions','submissionLocks']) {
   await assertFails(setDoc(doc(db,name,'trial-day2'),{...data,assignmentKey:'A2-2.4',canonicalAssignmentKey:'A2-2.4'}));
   await assertFails(setDoc(doc(db,name,'trial-fake-day'),{...data,assignmentId:'A2-2.4'}));
   await assertFails(setDoc(doc(db,name,'trial-other-level'),{...data,level:'A1'}));
 }
 await assertFails(setDoc(doc(db,'timedAssignmentAttempts','trial-timer'),{...data,assignmentKey:'A2-8.21',status:'active',startedAt:serverTimestamp(),durationSeconds:1800}));
 await assertFails(setDoc(doc(db,'students',uid),{paymentStatus:'paid',balanceDue:0},{merge:true}));
 await assertFails(setDoc(doc(db,'students',uid),{trialEndsAt:serverTimestamp()},{merge:true}));
 await assertFails(setDoc(doc(db,'courseSubmissionAccess',uid),{mode:'full'},{merge:true}));
 await seedAccess(uid,'A2','trial',Date.now()-1000);
 await assertFails(setDoc(doc(db,'submissionDrafts','trial-day1'),{submissionText:'later'},{merge:true}));
 await assertSucceeds(getDoc(doc(db,'submissions','trial-day1')));
});
test('revoking access in the live profile invalidates an outstanding grant',async()=>{
 const uid='revoked-submission';
 await seedAccess(uid,'B1');
 const db=env.authenticatedContext(uid).firestore();
 const data={studentId:uid,level:'B1',assignmentKey:'B1-1.1'};
 await assertSucceeds(setDoc(doc(db,'submissionDrafts','revoked-before'),data));
 await env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),'students',uid),{status:'withdrawn'},{merge:true}));
 await assertFails(setDoc(doc(db,'submissionDrafts','revoked-after'),data));
});
test('students cannot create a forged paid profile',async()=>{
 const uid='forged-paid';
 const db=env.authenticatedContext(uid).firestore();
 await assertFails(setDoc(doc(db,'students',uid),{uid,role:'student',program:'german',paymentStatus:'paid',balanceDue:0}));
});

test('independent ledger privacy and version changes protect direct work writes',async()=>{
 const uid='level-ledger-owner';await seedAccess(uid,'A2');
 const owner=env.authenticatedContext(uid).firestore();const other=env.authenticatedContext('another-ledger-user').firestore();
 const a2='students/'+uid+'/levelEnrollments/german-A2',a1='students/'+uid+'/levelEnrollments/german-A1';
 const data={studentId:uid,level:'A2',assignmentKey:'A2-1.1'};
 await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();await setDoc(doc(db,a2),{program:'german',level:'A2',balanceDue:1000,sheetVersion:2});await setDoc(doc(db,a1),{program:'german',level:'A1',balanceDue:0,sheetVersion:1});await setDoc(doc(db,'courseSubmissionAccess',uid),{enrollmentVersions:{A1:1,A2:2}},{merge:true});});
 await assertSucceeds(getDoc(doc(owner,a2)));await assertFails(getDoc(doc(other,a2)));await assertFails(setDoc(doc(owner,a2),{balanceDue:0},{merge:true}));
 await assertSucceeds(setDoc(doc(owner,'submissionDrafts','ledger-before'),data));
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),a2),{sheetVersion:3,status:'expired'},{merge:true});});
 await assertFails(setDoc(doc(owner,'submissionDrafts','ledger-after'),data));
 await assertSucceeds(setDoc(doc(owner,'submissionDrafts','ledger-a1'),{...data,level:'A1',assignmentKey:'A1-1.1'}));
});

test('course draft transactions can check a missing document and cannot read another learner’s draft', async () => {
  const owner = env.authenticatedContext('draft-owner').firestore();
  const other = env.authenticatedContext('other-draft-user').firestore();
  const signedOut = env.unauthenticatedContext().firestore();
  const path = 'writingProgress/draft-owner__course';
  await assertSucceeds(getDoc(doc(owner, path)));
  await assertFails(getDoc(doc(signedOut, path)));
  await assertSucceeds(setDoc(doc(owner, path), { userId: 'draft-owner', mode: 'course', standardC1Day2GuidedWriting: { finalEssay: 'Test draft.' } }));
  await assertSucceeds(getDoc(doc(owner, path)));
  await assertFails(getDoc(doc(other, path)));
  await assertFails(setDoc(doc(other, path), { userId: 'other-draft-user', mode: 'course' }));
});

test('draft receipts are writable only through the server', async () => {
  const owner = env.authenticatedContext('draft-receipt-user').firestore();
  const path = 'users/draft-receipt-user/chatgptDraftReceipts/test-receipt';
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), path), { revision: 'revision-hash' });
  });
  await assertFails(getDoc(doc(owner, path)));
  await assertFails(setDoc(doc(owner, path), { revision: 'forged-hash' }));
});

test('AI permission is explicit, server-owned and checked on final writes even with a valid grant',async()=>{
 const uid='ai-consent-submission';
 await seedAccess(uid,'A1');
 const owner=env.authenticatedContext(uid).firestore();
 const data={studentId:uid,level:'A1',assignmentKey:'A1-0.1',status:'submitted'};
 const consent=async value=>env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'learnerAiConsent',uid),value));
 for (const value of [{version:1,allowed:false},{version:0,allowed:true},{}]) {
   await consent(value);
   await assertSucceeds(setDoc(doc(owner,'submissionDrafts','consent-draft'),{...data,status:'draft'}));
   await assertFails(setDoc(doc(owner,'submissions','consent-final'),data));
   await assertFails(setDoc(doc(owner,'learnerAiConsent',uid),{version:1,allowed:true}));
 }
 await consent({version:1,allowed:true});
 await assertSucceeds(setDoc(doc(owner,'submissions','consent-final'),data));
 await consent({version:1,allowed:false});
 await assertFails(setDoc(doc(owner,'submissions','consent-final'),{...data,submissionText:'revised'}));
 await assertSucceeds(getDoc(doc(owner,'submissions','consent-final')));
});

test('A1-8 tutor submission is allowed without AI consent but other assignments remain protected', async()=>{
 const uid='a1-8-tutor-only';
 await seedAccess(uid,'A1');
 const owner=env.authenticatedContext(uid).firestore();
 const other=env.authenticatedContext('unrelated-student').firestore();
 const data={studentId:uid,level:'A1',assignmentKey:'A1-8',canonicalAssignmentKey:'A1-8',assignmentId:'A1-8',assignment_id:'A1-8',status:'submitted',submissionText:'TEIL 1 1. Richtig TEIL 2 1. Falsch'};
 const consent=async value=>env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'learnerAiConsent',uid),value));
 await consent({version:1,allowed:false});
 const batch=writeBatch(owner);
 batch.set(doc(owner,'submissions','a1-8-tutor-final'),data);
 batch.set(doc(owner,'submissionLocks','a1-8-tutor-lock'),{studentId:uid,level:'A1',assignmentKey:'A1-8'});
 await assertSucceeds(batch.commit());
 await assertFails(setDoc(doc(owner,'submissions','different-final'),{...data,assignmentKey:'A1-9',canonicalAssignmentKey:'A1-9',assignmentId:'A1-9',assignment_id:'A1-9'}));
 await assertFails(setDoc(doc(owner,'submissions','forged-key'),{...data,canonicalAssignmentKey:'A1-7'}));
 await assertFails(setDoc(doc(owner,'submissions','forged-mark'),{...data,finalScore:100}));
 await assertFails(setDoc(doc(other,'submissions','other-student'),data));
 await assertFails(setDoc(doc(owner,'submissions','a1-8-tutor-final'),{...data,submissionText:'changed'}));
});

test('A1-7 canonical workbook can submit and lock atomically for tutor review without current AI consent', async () => {
  const uid = 'day11-understanding-time';
  const key = 'A1-7';
  await seedAccess(uid, 'A1');
  const db = env.authenticatedContext(uid).firestore();
  const identity = { studentId: uid, userId: uid, ownerUid: uid, uid };
  const assignment = { assignmentKey: key, assignmentId: key, assignment_id: key, canonicalAssignmentKey: key, level: 'A1', day: 11, chapter: '7', program: 'german' };
  const target = doc(db, 'submissions', 'day11-final');
  const lock = doc(db, 'submissionLocks', 'day11-learner-lock');
  const batch = () => {
    const writes = writeBatch(db);
    writes.set(target, { ...assignment, ...identity, status: 'submitted', reviewStatus: 'pending_review', submissionText: 'Day 11 test answers' });
    writes.set(lock, { ...assignment, ...identity, submissionId: target.id }, { merge: true });
    return writes;
  };
  await env.withSecurityRulesDisabled(async context =>
    setDoc(doc(context.firestore(), 'learnerAiConsent', uid), { version: 1, allowed: false }));
  await assertSucceeds(batch().commit());
  await assertFails(setDoc(target, { submissionText: 'should not edit final' }, { merge: true }));
  const other = env.authenticatedContext('unrelated-day11-learner').firestore();
  await assertFails(getDoc(doc(other, 'submissions', target.id)));
  const saved = await assertSucceeds(getDoc(target));
  const locked = await assertSucceeds(getDoc(lock));
  if (!saved.exists() || locked.data()?.submissionId !== target.id) throw new Error('Day 11 should save and lock together.');
});

for (const key of ['A1-4', 'A1-9']) {
  test(`${key} approved learner with a current enrollment can submit and verify both writes`, async () => {
    const uid = 'approved-' + key;
    await seedAccess(uid, 'A1');
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, 'pendingSignupApplications', uid), { status: 'approved' });
      await setDoc(doc(db, 'students', uid, 'levelEnrollments', 'german-A1'),
        { program: 'german', level: 'A1', status: 'active', sheetVersion: 2 });
      await setDoc(doc(db, 'courseSubmissionAccess', uid), { enrollmentVersions: { A1: 2 } }, { merge: true });
    });
    const db = env.authenticatedContext(uid).firestore();
    const fields = {
      studentId: uid, userId: uid, uid, ownerUid: uid, level: 'A1',
      assignmentKey: key, assignmentId: key, assignment_id: key, canonicalAssignmentKey: key,
    };
    const submission = doc(collection(db, 'submissions'));
    const lock = doc(db, 'submissionLocks', uid);
    await assertSucceeds(getDocs(query(collection(db, 'submissionLocks'), where('studentId', '==', uid))));
    const batch = writeBatch(db);
    batch.set(submission, { ...fields, status: 'submitted', submissionText: 'Mock workbook answers' });
    batch.set(lock, { ...fields, submissionId: submission.id }, { merge: true });
    await assertSucceeds(batch.commit());
    if ((await getDoc(submission)).data()?.studentId !== uid ||
        (await getDoc(lock)).data()?.submissionId !== submission.id) {
      throw new Error('Missing workbook submission or matching lock');
    }
  });
}


for (const key of ['A1-4', 'A1-9']) {
  test(`${key} overlapping course policies respect live decisions and token fallback`, async () => {
    const uid = 'overlap-' + key;
    await seedAccess(uid, 'A1');
    const writePolicy = (collectionName, value) => env.withSecurityRulesDisabled(async context => {
      const target = doc(context.firestore(), collectionName, uid);
      if (value === null) await deleteDoc(target);
      else await setDoc(target, value);
    });
    const owner = env.authenticatedContext(uid).firestore();
    const examClaim = env.authenticatedContext(uid, { examOnly: true }).firestore();
    const fields = {
      studentId: uid, uid, ownerUid: uid, userId: uid, level: 'A1',
      assignmentKey: key, assignmentId: key, assignment_id: key, canonicalAssignmentKey: key,
    };
    const attempt = async (db, allowed = false) => {
      const submission = doc(collection(db, 'submissions'));
      const lock = doc(db, 'submissionLocks', submission.id);
      const batch = writeBatch(db);
      batch.set(submission, { ...fields, status: 'submitted', submissionText: 'Mock answers' });
      batch.set(lock, { ...fields, submissionId: submission.id }, { merge: true });
      if (allowed) {
        await assertSucceeds(batch.commit());
        assert.equal((await getDoc(submission)).data().studentId, uid);
        assert.equal((await getDoc(lock)).data().submissionId, submission.id);
      } else {
        await assertFails(batch.commit());
        await env.withSecurityRulesDisabled(async context => {
          const check = context.firestore();
          for (const ref of [submission, lock]) assert.equal((await getDoc(doc(check, ref.path))).exists(), false);
        });
      }
    };

    await writePolicy('pendingSignupApplications', { status: 'approved' });
    await writePolicy('organisationPartnerMembers', { courseAccessAllowed: true });
    await attempt(examClaim); // No account policy, so the exam-only claim applies.
    await writePolicy('courseAccountAccess', { examOnly: false });
    await attempt(owner, true);
    await attempt(examClaim, true); // An explicit policy takes precedence.
    await writePolicy('accountDeletionRequests', { status: 'cancelled' });
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, 'students', uid, 'levelEnrollments', 'german-A1'),
        { program: 'german', level: 'A1', status: 'active', sheetVersion: 3 });
      await setDoc(doc(db, 'courseSubmissionAccess', uid), { enrollmentVersions: { A1: 3 } }, { merge: true });
    });
    await attempt(owner, true);
    await attempt(env.unauthenticatedContext().firestore());
    await seedAccess(uid + '-other', 'A1');
    await attempt(env.authenticatedContext(uid + '-other').firestore());

    for (const [name, denied, restored] of [
      ['organisationPartnerMembers', [{ courseAccessAllowed: false }, {}], { courseAccessAllowed: true }],
      ['courseAccountAccess', [{ examOnly: true }, {}], { examOnly: false }],
      ['pendingSignupApplications', [{ status: 'pending' }, {}], { status: 'approved' }],
      ['accountDeletionRequests', [{ status: 'pending' }], { status: 'cancelled' }],
      ['learnerAiConsent', [null, { version: 1, allowed: false }, { version: 0, allowed: true }], { version: 1, allowed: true }],
    ]) {
      for (const value of denied) {
        await writePolicy(name, value);
        await attempt(owner);
      }
      await writePolicy(name, restored);
      await attempt(owner, true);
    }
    await writePolicy('courseSubmissionAccess', null);
    await attempt(owner);
  });
}
