const key=(uid,day)=>"falowen:swahili-games:v1:"+uid+":checkpoint:v1:A1:"+day;
export function readCheckpoint(uid,day,validate){
 if(!uid)return null;
 try{const value=JSON.parse(localStorage.getItem(key(uid,day)));return validate(value)?value:null;}catch{return null;}
}
export function writeCheckpoint(uid,day,value){
 if(!uid)return true;
 try{localStorage.setItem(key(uid,day),JSON.stringify(value));return true;}catch{return false;}
}
const validErrors=n=>Number.isSafeInteger(n)&&n>=0;
export function validVisual(value,mission){
 if(!value||!validErrors(value.errors)||!Number.isInteger(value.index)||value.index<0||value.index>mission.steps.length||!Array.isArray(value.items))return false;
 if(value.items.length!==value.index&&value.items.length!==value.index+1||value.items.length>mission.steps.length)return false;
 return value.items.every((it,i)=>it?.id===mission.steps[i].expected&&typeof it.label==="string"&&typeof it.icon==="string");
}
export function validMarket(value,mission){
 if(!value||!validErrors(value.errors)||!value.quantities||typeof value.quantities!=="object"||Array.isArray(value.quantities))return false;
 const phases=mission.discount?["basket","bargain","pay","done"]:["basket","pay","done"];
 if(!phases.includes(value.phase)||!Object.keys(value.quantities).every(id=>mission.products.some(p=>p.id===id)))return false;
 if(!mission.products.every(p=>Number.isInteger(value.quantities[p.id]??0)&&(value.quantities[p.id]??0)>=0&&(value.quantities[p.id]??0)<=20))return false;
 const total=mission.products.reduce((s,p)=>s+p.price*(value.quantities[p.id]||0),0);
 if(total>mission.budget)return false;
 if(value.phase!=="basket"&&!mission.products.every(p=>(value.quantities[p.id]||0)===(mission.target[p.id]||0)))return false;
 return value.discount===(["pay","done"].includes(value.phase)?mission.discount:0);
}
