import {changeDay, filterNotes, matchSource, validDay, noteSection} from "./revisionNoteModel";

const note = {id:"a",level:"A2",day:2,title:"Personen",section:"Grammar",source:"Sie ist nett.",text:"Sie ist nett.",extra:"She is nice."};
test("bookmarks keep the source after editing and prevent duplicate saves",()=>{
  const [saved]=changeDay([],null,note);
  const edited=changeDay([saved],saved,{...saved,text:"Meine Freundin ist nett."});
  expect(matchSource(edited,{...note,source:"Sie  ist nett."})).toEqual(edited[0]);
  expect(matchSource(edited,{...note,day:3})).toBeUndefined();
  expect(matchSource(edited,{...note,level:"B1"})).toBeUndefined();
  expect(()=>changeDay(edited,null,note)).toThrow("duplicate");
  expect(()=>changeDay(edited,saved,null)).toThrow("changed");
  expect(changeDay(edited,edited[0],null)).toEqual([]);
});
test("concurrent changes to different notes survive, and revision searches examples",()=>{
  const [first]=changeDay([],null,note);
  const both=changeDay([first],null,{...note,source:"",id:"b",extra:"",section:"Speaking"});
  const changed=changeDay(both,first,{...first,known:true});
  expect(changed[1]).toEqual(both[1]);
  expect(filterNotes(changed,"NICE","Grammar")).toEqual([changed[0]]);
  expect(filterNotes(changed,"nice","Corrections")).toEqual([]);
});
test("supports German lesson days and excludes non-study panels",()=>{
  for(const level of ["A1","A2","B1","B2","C1"])expect(validDay(level,1)).toBe(true);
  expect(validDay("A1",0)).toBe(false);
  expect(validDay("C2",2)).toBe(false);
  const node={matches:()=>false,closest:()=>null};
  expect(noteSection(node,"speak")).toBe("Speaking");
  expect(noteSection(node,"grammar")).toBe("Grammar");
  expect(noteSection(node,"game")).toBeNull();
  expect(noteSection(node,"music")).toBeNull();
});
