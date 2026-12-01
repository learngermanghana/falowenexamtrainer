import {A1_GAME_FAMILIES,familyForChapter,matchesGameFamily} from "./a1GameFamilies";
import {A1_GAME_MISSIONS} from "./a1ChapterGames";
import {VISUAL_GAMES} from "./a1VisualGames";
test("six game families cover every canonical teaching chapter exactly once",()=>{
 expect(A1_GAME_FAMILIES).toHaveLength(6);
 const ids=A1_GAME_FAMILIES.flatMap(f=>f.ids);
 expect(ids.sort()).toEqual(A1_GAME_MISSIONS.map(m=>m.id).sort());
 expect(new Set(ids).size).toBe(23);
 for(const f of A1_GAME_FAMILIES){
  for(const id of f.ids){expect(familyForChapter(id)).toBe(f);expect(matchesGameFamily(id,f.id)).toBe(true);}
  if(f.visual)expect(VISUAL_GAMES[f.visual].name).toBe(f.name);
 }
 expect(matchesGameFamily("A1-12.1","market")).toBe(false);
 expect(matchesGameFamily("A1-12.1","all")).toBe(true);
});
