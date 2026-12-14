"use strict";

// Keep in sync with getTrialEndMillis: an explicit end, or an active
// legacy trial with a start/use timestamp. orderBy includes every stored
// timestamp type and excludes records where the field is absent.
const TRIAL_DATE_FIELDS = Object.freeze(["trialEndsAt", "trialStartedAt", "trialUsedAt"]);

async function loadTrialCleanupCandidates(db, warn = console.warn) {
  const students = db.collection("students");
  try {
    return await db.runTransaction(async transaction => {
      const byId = new Map();
      let indexedDocsRead = 0;
      for (const field of TRIAL_DATE_FIELDS) {
        const snapshot = await transaction.get(students.orderBy(field));
        indexedDocsRead += snapshot.size;
        for (const doc of snapshot.docs) byId.set(doc.id, doc);
      }
      const docs = [...byId.values()].sort((left, right) =>
        Buffer.compare(Buffer.from(left.id), Buffer.from(right.id))
      );
      return { docs, size: docs.length, empty: docs.length === 0, indexedDocsRead, mode: "indexed" };
    }, { readOnly: true });
  } catch (error) {
    // Keep the prior behavior if a production index is unavailable or a
    // transaction cannot be opened. Never process a partial candidate list.
    warn("cleanupExpiredTrials: indexed reads unavailable; using previous scan", error?.code || error?.name || "unknown");
    const snapshot = await students.get();
    return { docs: snapshot.docs, size: snapshot.size, empty: snapshot.empty, indexedDocsRead: null, mode: "fallback" };
  }
}

module.exports = { loadTrialCleanupCandidates };
