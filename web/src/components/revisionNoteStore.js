import { collection, doc, onSnapshot, runTransaction } from "firebase/firestore";
import { db } from "../firebase";
import { changeDay, validDay } from "./revisionNoteModel";

const levelRef = (uid,level) => collection(db,"users",uid,"germanRevision",level,"days");

export function watchNotes(uid, level, day, update, fail) {
  const days = levelRef(uid,level);
  return onSnapshot(day ? doc(days,String(day)) : days, snapshot => {
    const docs = day ? [snapshot] : snapshot.docs;
    update(docs.flatMap(d => {
      const items = d.data()?.notes;
      return Array.isArray(items) ? items.filter(n => n?.level === level &&
        validDay(level,n.day) && String(n.day) === d.id && typeof n.text === "string") : [];
    }));
  }, fail);
}

export function saveNote(uid, before, after) {
  const { level,day } = before || after;
  if (!uid || !validDay(level,day)) throw Error("invalid");
  const ref = doc(levelRef(uid,level),String(day));
  return runTransaction(db,async tx => {
    const existing = (await tx.get(ref)).data()?.notes || [];
    const notes = changeDay(existing,before,after);
    if (notes.length) tx.set(ref,{notes});
    else tx.delete(ref);
  });
}
