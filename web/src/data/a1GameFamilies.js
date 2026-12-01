// Six familiar game families. Canonical lesson IDs keep chapter navigation stable.
// Families are presentation categories, not new engines or enrollment levels.
export const A1_GAME_FAMILIES=[
 {id:"city",name:"Falowen City",icon:"🏙️",description:"Find your way, read times and travel.",ids:["A1-4","A1-7","A1-8","A1-11","A1-13","A1-14.1"],launch:"city"},
 {id:"market",name:"Supermarkt & Restaurant",icon:"🛒",description:"Buy food, count money and order meals.",ids:["A1-2","A1-3","A1-3.5","A1-10"],launch:"shop"},
 {id:"room",name:"Zimmer-Detektiv",icon:"🔑",description:"Find and move objects in a room.",ids:["A1-12.1"],visual:"A1-12.1"},
 {id:"family",name:"Familienbaum",icon:"🌳",description:"Connect family members and hobbies.",ids:["A1-2.3"],visual:"A1-2.3"},
 {id:"clothes",name:"Kleiderladen",icon:"👕",description:"Dress your character in the right colours.",ids:["A1-6"],visual:"A1-6"},
 {id:"language",name:"Satzmeister",icon:"🧩",description:"Build sentences and practise words and speaking.",ids:["A1-0.1","A1-0.2_1.1","A1-1.2","A1-1.3","A1-5","A1-3.6","A1-4.7","A1-9","A1-5.9","A1-12.3"]}
];
export const gameFamily=id=>A1_GAME_FAMILIES.find(f=>f.id===id);
export const familyForChapter=id=>A1_GAME_FAMILIES.find(f=>f.ids.includes(id));
export const matchesGameFamily=(chapterId,familyId)=>familyId==="all"||!!gameFamily(familyId)?.ids.includes(chapterId);
