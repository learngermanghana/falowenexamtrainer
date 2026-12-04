import { collection, db, doc, getDocs, limit, query, runTransaction, serverTimestamp, where } from "../firebase";
import { ensureCourseSubmissionAccess } from "./courseSubmissionAccess";
import { initialRevision, isReferenceEntry, nextRevision, REFERENCE_SCOPE, referenceEntryId, referenceSections } from "../lib/referenceBank";

const COLLECTION = "learnerReferenceBank";
const materialsFingerprint = entry => JSON.stringify([entry.topic, referenceSections(entry.materials)]);

export async function loadReferenceBank(uid) {
  if (!uid) return [];
  const result = await getDocs(query(
    collection(db, COLLECTION),
    where("uid", "==", uid),
    where("language", "==", REFERENCE_SCOPE.language),
    where("level", "==", REFERENCE_SCOPE.level),
    limit(28),
  ));
  return result.docs.map(item => item.data()).filter(entry => isReferenceEntry(entry) && entry.revision)
    .sort((a, b) => a.day - b.day);
}

export async function saveReferenceEntry(user, entry, { onlyIfMissing = false } = {}) {
  if (!user?.uid || !isReferenceEntry(entry)) throw new Error("There is no usable revision summary for this assignment.");
  await ensureCourseSubmissionAccess(user);
  const ref = doc(db, COLLECTION, referenceEntryId(user.uid, entry));
  return runTransaction(db, async transaction => {
    const previous = (await transaction.get(ref)).data();
    if (previous && onlyIfMissing) return "already saved";
    if (previous && materialsFingerprint(previous) === materialsFingerprint(entry)) return "already saved";
    const { day, assignmentKey, topic, materials, version, language, level } = entry;
    transaction.set(ref, {
      uid: user.uid, day, assignmentKey, topic, materials, version, language, level,
      ...(entry.recovered === true ? { recovered: true } : {}),
      revision: initialRevision(),
      ...(typeof previous?.personalNotes === 'string' ? { personalNotes: previous.personalNotes } : {}),
      updatedAt: serverTimestamp(),
    });
    return previous ? "updated" : "saved";
  });
}

export async function reviewReferenceEntry(user, entry, recalled) {
  await ensureCourseSubmissionAccess(user);
  const ref = doc(db, COLLECTION, referenceEntryId(user.uid, entry));
  return runTransaction(db, async transaction => {
    const current = (await transaction.get(ref)).data();
    if (!current || materialsFingerprint(current) !== materialsFingerprint(entry) ||
        current.revision.step !== entry.revision.step || current.revision.dueAt !== entry.revision.dueAt) {
      throw new Error("This entry changed on another device. Reopen the Reference Bank to load the latest version.");
    }
    const revision = nextRevision(current.revision, recalled);
    if (revision !== current.revision) transaction.update(ref, { revision });
    return revision;
  });
}

export async function savePersonalNotes(user, entry, notes) {
  if (!user?.uid || !isReferenceEntry(entry) || typeof notes !== "string" || notes.length > 1000) throw new Error("Invalid personal notes.");
  await ensureCourseSubmissionAccess(user);
  const ref = doc(db, COLLECTION, referenceEntryId(user.uid, entry));
  return runTransaction(db, async transaction => {
    const current = (await transaction.get(ref)).data();
    if (!current || current.uid !== user.uid) throw new Error("Saved entry not found.");
    if ((current.personalNotes || "") !== (entry.personalNotes || "")) throw new Error("Notes changed on another device. Reopen revision.");
    transaction.update(ref, { personalNotes: notes.trim(), updatedAt: serverTimestamp() });
    return notes.trim();
  });
}
