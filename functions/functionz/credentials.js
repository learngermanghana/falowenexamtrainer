"use strict";
const { createHash, randomUUID } = require("node:crypto");

const ISSUER = "Learn Language Education Academy";
const COLLECTION = "falowenPublicCredentials";
const INDEX = "falowenCredentialOwners";
const validId = id => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);
const ownerKey = (uid, courseId) => createHash("sha256").update(JSON.stringify([uid, courseId])).digest("hex");
const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const publicView = (id, record) => ({
  id, programmeId: record.programmeId, courseId: record.courseId,
  courseTitle: record.courseTitle, level: record.level || null,
  verifiedAt: record.verifiedAt, issuer: ISSUER, verified: true,
  publicUrl: "https://falowen.app/api/credentials/" + id,
  ...(record.studentName ? { studentName: record.studentName } : {}),
});

function germanCourse(level) {
  return { programmeId: "german", courseId: "german-" + level.toLowerCase(), courseTitle: "German Language – " + level, level };
}

// Internal-only adapter: invoke AFTER the authoritative course issuer confirms eligibility.
// Never accept course metadata, holder name, or eligibility directly from a browser.
async function publishCredential(db, uid, course, { consent, studentName } = {}) {
  if (consent !== true || !uid || !course?.programmeId || !course?.courseId || !course?.courseTitle) throw new Error("Invalid credential publication");
  const index = db.collection(INDEX).doc(ownerKey(uid, course.courseId));
  return db.runTransaction(async tx => {
    const deletion = (await tx.get(db.collection("accountDeletionRequests").doc(uid))).data();
    if (["pending", "processing", "completed"].includes(deletion?.status)) throw new Error("Account deletion blocks publication");
    const previous = (await tx.get(index)).data();
    if (previous?.academicRevoked) throw new Error("Credential academically revoked");
    if (previous && validId(previous.id)) {
      const existing = (await tx.get(db.collection(COLLECTION).doc(previous.id))).data();
      if (existing && existing.ownerUid === uid && existing.published === true) return publicView(previous.id, existing);
    }
    const id = randomUUID();
    const record = { ownerUid: uid, programmeId: course.programmeId, courseId: course.courseId,
      courseTitle: course.courseTitle, level: course.level || null, verifiedAt: new Date().toISOString(),
      published: true, ...(typeof studentName === "string" && studentName.trim() ? { studentName: studentName.trim().slice(0, 200) } : {}) };
    tx.create(db.collection(COLLECTION).doc(id), record);
    tx.set(index, { id, ownerUid: uid });
    return publicView(id, record);
  });
}

async function getOwnedCredential(db, uid, courseId) {
  const index = (await db.collection(INDEX).doc(ownerKey(uid, courseId)).get()).data();
  if (!index || !validId(index.id)) return null;
  const record = (await db.collection(COLLECTION).doc(index.id).get()).data();
  return record?.ownerUid === uid && record.published === true ? publicView(index.id, record) : null;
}

async function revokeCredential(db, uid, id) {
  if (!validId(id)) return false;
  const ref = db.collection(COLLECTION).doc(id);
  return db.runTransaction(async tx => {
    const record = (await tx.get(ref)).data();
    if (!record || record.ownerUid !== uid) return false;
    if (record.published) tx.update(ref, { published: false, revokedAt: new Date().toISOString(), studentName: null });
    return true;
  });
}

async function academicallyRevoke(db, id, actorUid) {
  if (!validId(id)) return false;
  return db.runTransaction(async tx => {
    const ref = db.collection(COLLECTION).doc(id);
    const record = (await tx.get(ref)).data();
    if (!record) return false;
    const index = db.collection(INDEX).doc(ownerKey(record.ownerUid, record.courseId));
    const current = (await tx.get(index)).data();
    const currentRef = current?.id && validId(current.id) && current.id !== id ? db.collection(COLLECTION).doc(current.id) : null;
    const currentRecord = currentRef ? (await tx.get(currentRef)).data() : null;
    const update = { published: false, studentName: null, academicRevokedAt: new Date().toISOString(), academicRevokedBy: actorUid };
    tx.update(ref, update);
    if (currentRecord?.ownerUid === record.ownerUid && currentRecord.courseId === record.courseId) tx.update(currentRef, update);
    tx.set(index, { id: current?.id || id, ownerUid: record.ownerUid, academicRevoked: true });
    return true;
  });
}

function registerCredentialRoutes(app, { requireAuthenticatedUser, getFirestoreSafe }) {
  app.post("/admin/credentials/:id/revoke", async (req,res) => {
    res.set("Cache-Control","private, no-store");
    try {
      const user = await requireAuthenticatedUser(req,res,{allowGuest:false});
      if (!user) return;
      if (!(user.admin === true || user.role === "admin")) return res.status(403).json({error:"Administrator permission required."});
      if (req.body?.confirmation !== "REVOKE") return res.status(400).json({error:"Explicit revocation confirmation required."});
      const db = getFirestoreSafe();
      if (!db) return res.status(503).json({error:"Credential service unavailable."});
      if (!await academicallyRevoke(db,req.params.id,user.uid)) return res.status(404).json({error:"Credential not found."});
      return res.json({ok:true});
    } catch { return res.status(503).json({error:"Credential service unavailable."}); }
  });
  app.get("/credentials/:id", async (req, res) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'");
    try {
      const db = getFirestoreSafe();
      if (!db) return res.status(503).send("Credential verification unavailable.");
      if (!validId(req.params.id)) return res.status(404).send("Credential not found.");
      const record = (await db.collection(COLLECTION).doc(req.params.id).get()).data();
      if (!record || record.published !== true) return res.status(404).send("Credential not found or sharing withdrawn.");
      const deletion = (await db.collection("accountDeletionRequests").doc(record.ownerUid).get()).data();
      if (["pending", "processing", "completed"].includes(deletion?.status)) return res.status(404).send("Credential not found or sharing withdrawn.");
      const view = publicView(req.params.id, record);
      res.set("Content-Type", "text/html; charset=utf-8");
      return res.send('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Falowen credential verification</title></head><body style="font:16px system-ui;max-width:640px;margin:48px auto;padding:24px"><h1>Falowen · Verified credential</h1><p>Course completion verified by '+escape(view.issuer)+'</p><h2>'+escape(view.courseTitle)+'</h2><p>'+ (view.studentName ? "Certificate holder: "+escape(view.studentName) : "Holder name is not independently supplied by the certificate issuer.") +'</p><p>Verified on: '+escape(view.verifiedAt.slice(0,10))+'</p><p>Credential ID: '+escape(view.id)+'</p><p>Institution-issued course completion credential; not an external examination certificate.</p></body></html>');
    } catch { return res.status(503).send("Credential verification unavailable."); }
  });
  app.get("/students/me/credentials/:courseId", async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    try {
      const user = await requireAuthenticatedUser(req,res,{allowGuest:false});
      if (!user) return;
      const db = getFirestoreSafe();
      if (!db) return res.status(503).json({error:"Credential service unavailable."});
      return res.json({credential:await getOwnedCredential(db,user.uid,String(req.params.courseId))});
    } catch { return res.status(503).json({error:"Credential service unavailable."}); }
  });
  app.post("/students/me/credentials/:id/revoke", async (req,res) => {
    res.set("Cache-Control","private, no-store");
    try {
      const user = await requireAuthenticatedUser(req,res,{allowGuest:false});
      if (!user) return;
      const db = getFirestoreSafe();
      if (!db) return res.status(503).json({error:"Credential service unavailable."});
      if (!await revokeCredential(db,user.uid,req.params.id)) return res.status(404).json({error:"Credential not found."});
      return res.json({ok:true});
    } catch { return res.status(503).json({error:"Credential service unavailable."}); }
  });
}

module.exports = { academicallyRevoke, publishCredential, getOwnedCredential, revokeCredential, registerCredentialRoutes, germanCourse, publicView };
