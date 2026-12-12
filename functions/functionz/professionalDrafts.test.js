const {registerDrafts}=require("./professionalDrafts");
test("account drafts use authenticated ownership, optimistic revisions and deletion checks",async()=>{
 const store=new Map(),api={};
 const doc=path=>({path,collection:key=>collection(path+"/"+key),get:async()=>({data:()=>store.get(path)})});
 const collection=key=>({doc:id=>doc(key+"/"+id)});
 const db={collection,runTransaction:fn=>fn({get:r=>r.get(),set:(r,data)=>store.set(r.path,data)})};
 registerDrafts({get:(_,fn)=>api.load=fn,post:(_,fn)=>api.save=fn},{
  db,route:fn=>fn,allowed:async()=>true,courseRef:(_,uid,id)=>doc(uid+"/"+id),
  getUnit:(_,id)=>id==="day1",enrolled:()=>doc("grant"),canReadCourse:()=>true,
  fail:msg=>{throw Error(msg);}
 });
 const call=(fn,uid,body)=>fn({params:{courseId:"it-de",unitId:"day1"},body},{json:x=>x},{uid});
 const draft={answers:{task:"Ein Entwurf"}};
 expect(await call(api.save,"a",{draft,revision:0})).toEqual({revision:1});
 expect(await call(api.load,"a")).toEqual({draft,revision:1});
 expect(await call(api.load,"b")).toEqual({draft:null,revision:0});
 await expect(call(api.save,"a",{draft:{},revision:0})).rejects.toThrow("another device");
 store.set("accountDeletionRequests/a",{status:"pending"});
 await expect(call(api.save,"a",{draft:{},revision:1})).rejects.toThrow("unavailable");
});
