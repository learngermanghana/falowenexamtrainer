import React from "react";
import "./AvatarGestures.css";
import {getCharacter} from "../data/falowenSupermarket";

export function AvatarArt({character,walking=false,gesture="idle",expression="neutral"}){
 const c=getCharacter(character);
 return <g className="avatar-art" data-gesture={gesture} data-expression={expression}>
  <circle r="16" fill={c.accent} stroke="white" strokeWidth="2.5"/>
  {(walking||gesture==="sit"||gesture==="stand")&&<g stroke="#2b3542" strokeWidth="3" strokeLinecap="round"><path className="city-leg-left" d={gesture==="sit"?"M-4 7 L-7 11 L-3 14":"M-4 9 L-4 18"}/><path className="city-leg-right" d={gesture==="sit"?"M4 7 L7 11 L3 14":"M4 9 L4 18"}/></g>}
  <rect x="-7" y="1" width="14" height="11" rx="4" fill={c.shirt}/>
  {gesture!=="idle"&&<g stroke={c.skin} strokeWidth="2.6" strokeLinecap="round" fill="none"><path className="avatar-arm-left" d={gesture==="think"?"M-6 3 L-8 0 L-5 -3":"M-6 3 L-10 8"}/><path className="avatar-arm-right" d={gesture==="wave"?"M6 3 L10 0 L11 -5":gesture==="pickup"||gesture==="deliver"?"M6 3 L12 5":gesture==="think"?"M6 3 L8 0 L5 -3":"M6 3 L10 8"}/></g>}
  <circle cy="-5" r="6.4" fill={c.skin}/>
  {c.style==="scarf"?<path d="M-8 3 Q-13 -16 0 -15 Q13 -16 8 3 L4 7 L5 -7 Q0 -12 -5 -7 L-4 7Z" fill={c.hair}/>:<path d="M-6.4 -5 Q-8 -16 0 -14 Q8 -16 6.4 -5 Q3 -9 0 -9 Q-3 -9 -6.4 -5Z" fill={c.hair}/>}
  {c.style==="bun"&&<circle cx="5" cy="-14" r="4.5" fill={c.hair}/>}
  <circle cx={expression==="thinking"?"-1.4":"-2.4"} cy={expression==="thinking"?"-6":"-5"} r=".7" fill="#252525"/><circle cx={expression==="thinking"?"3.4":"2.4"} cy={expression==="thinking"?"-6":"-5"} r=".7" fill="#252525"/>{expression==="thinking"&&<g className="avatar-thought" fill="#fff" stroke={c.accent} strokeWidth=".65"><circle cx="9" cy="-11" r="1.1"/><circle cx="12" cy="-14" r="1.7"/><circle cx="16" cy="-18" r="2.4"/></g>}{expression==="thinking"&&<path d="M-4 -9 Q-2 -11 0 -9 M1 -9 Q3 -11 5 -9" stroke={c.hair} strokeWidth=".8" fill="none"/>}
  {gesture==="talk"?<ellipse className="avatar-mouth-talk" cx="0" cy="-2" rx="1.6" ry="1" fill="#633b30"/>:<path d={expression==="retry"?"M-2 -1 Q0 -3 2 -1":expression==="happy"?"M-3 -2 Q0 2 3 -2":"M-2 -2 Q0 0 2 -2"} stroke="#633b30" strokeWidth=".8" fill="none"/>}
  {expression==="retry"&&<path d="M-4 -7 L-1 -6 M1 -6 L4 -7" stroke={c.hair} strokeWidth=".7" fill="none"/>}
 </g>;
}
export default function CityAvatar({character,size=52,gesture="idle",expression="neutral"}){
 return <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true"><AvatarArt character={character} gesture={gesture} expression={expression}/></svg>;
}
