import {chapterProgress,restoreChapterProgress} from "./a1ChapterGames";
import {restoreVisualProgress,visualProgress} from "./a1VisualGames";
import {restoreCity,MISSIONS} from "./falowenCity";
import {restoreShop} from "./falowenSupermarket";
import {restoreAdventure} from "./falowenCityAdventures";
import {readGameStars} from "./gameRewards";

// The library and focused player must agree on historical completion.
// Best flags deliberately survive a replay of the old activity.
export function hasA1LegacyCompletion(storageKey,identity) {
 if (!storageKey || !identity?.startsWith("A1-")) return false;
 if (readGameStars(storageKey,identity)) return true;
 const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
 if (identity==="A1-3" && restoreShop(read(storageKey+":shop:v1")).best) return true;
 if (identity==="A1-8" && restoreAdventure("station",read(storageKey+":station:v1")).best) return true;
 if (identity==="A1-11" && restoreCity(read(storageKey)).best===MISSIONS.length) return true;
 if (["A1-2.3","A1-12.1"].includes(identity) &&
     visualProgress(restoreVisualProgress(read(storageKey+":a1-chapters:v1:visual:v1")),identity).best) return true;
 return Boolean(chapterProgress(restoreChapterProgress(read(storageKey+":a1-chapters:v1")),identity).best);
}
