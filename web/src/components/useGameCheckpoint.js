import {useEffect,useState} from "react";

export function readGameCheckpoint(key,validate){
 if(!key)return null;
 try{const value=JSON.parse(localStorage.getItem(key));return value?.version===1&&validate(value.state)?value.state:null;}catch{return null;}
}
export function useGameCheckpoint(key,validate){
 const [initial]=useState(()=>readGameCheckpoint(key,validate));
 return initial;
}
export function useSaveGameCheckpoint(key,state){
 useEffect(()=>{
  if(!key)return;
  try{localStorage.setItem(key,JSON.stringify({version:1,state}));}catch{}
 },[key,state]);
}
export const boundedInteger=(value,max)=>Number.isInteger(value)&&value>=0&&value<=max;
