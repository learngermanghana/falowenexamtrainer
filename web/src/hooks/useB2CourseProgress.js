import { useEffect, useState } from "react";
import { collection, db, onSnapshot } from "../firebase";

const EMPTY_PROGRESS = Object.freeze({});

// Read the same per-user documents that the B2 workbook already writes.
// Do not use another user's unscoped browser draft for a signed-in learner.
export const useB2CourseProgress = ({ enabled = true, user } = {}) => {
  const uid = enabled ? user?.uid || "" : "";
  const [state, setState] = useState({uid:"", byDay:EMPTY_PROGRESS, loading:false, error:null});
  useEffect(() => {
    if (!uid) return undefined;
    setState({uid, byDay:EMPTY_PROGRESS, loading:true, error:null});
    if (!db) {
      setState({uid, byDay:EMPTY_PROGRESS, loading:false, error:new Error("B2 progress unavailable")});
      return undefined;
    }
    let active = true;
    const unsubscribe = onSnapshot(collection(db, "users", uid, "b2Drafts"), snapshot => {
      if (!active) return;
      const byDay = {};
      snapshot.docs.forEach(entry => {
        const day = Number(String(entry.id).match(/^day-(\d+)$/)?.[1]);
        const progress = entry.data()?.progress;
        if (day >= 1 && day <= 28 && progress && typeof progress === "object") byDay[day] = progress;
      });
      setState({uid, byDay, loading:false, error:null});
    }, error => {
      if (active) setState({uid, byDay:EMPTY_PROGRESS, loading:false, error});
    });
    return () => {active = false; unsubscribe();};
  }, [uid]);
  if (!uid) return {byDay:EMPTY_PROGRESS, loading:false, error:null};
  return state.uid === uid ? state : {byDay:EMPTY_PROGRESS, loading:true, error:null};
};
export default useB2CourseProgress;
