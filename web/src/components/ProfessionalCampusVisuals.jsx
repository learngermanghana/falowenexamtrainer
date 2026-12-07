import React from "react";

// Local vector illustrations: no external image requests or paid media.
const symbols={
  "healthcare-de":<><path d="M52 35v22m-11-11h22M66 82c0 14 8 21 18 21s18-7 18-17V64"/><circle cx="102" cy="58" r="7"/></>,
  "hospitality-de":<><path d="M36 77h48M40 73a20 20 0 0 1 40 0M60 49v-5m-4 0h8M48 86h24"/></>,
  "it-de":<><rect x="36" y="35" width="49" height="35" rx="4"/><path d="M60 70v10m-13 0h26M50 46l-6 7 6 7m21-14 6 7-6 7m-8-16-5 18"/></>,
  "engineering-de":<><path d="M45 35a15 15 0 0 0 17 21l23 23-9 9-23-23a15 15 0 0 1-18-18l10 10 9-9z"/><circle cx="78" cy="80" r="2"/></>,
  "business-de":<><rect x="36" y="44" width="49" height="35" rx="5"/><path d="M50 44v-7h21v7M36 58h49M56 55h9v7h-9z"/></>,
  "logistics-de":<><path d="M35 43h37v31H35zM72 54h12l9 11v9H72zM78 54v11h15M44 43v13h19V43"/><circle cx="47" cy="76" r="6"/><circle cx="81" cy="76" r="6"/></>,
  "ausbildung-de":<><path d="m32 48 29-14 29 14-29 14zM43 54v16q18 12 36 0V54M90 48v24"/><path d="M86 73h8"/></>,
};
export function ProfessionalIcon({name}){
 const paths={
  book:<><path d="M3 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-3-2H3zM21 4h-6a3 3 0 0 0-3 3v14a4 4 0 0 1 3-2h6z"/></>,
  dictionary:<><rect x="4" y="3" width="13" height="16" rx="1"/><path d="M8 7h5m-5 4h5m-5 4h3M17 7h3v15H7v-3"/></>,
  assessment:<><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3h8v5H8zM8 14l3 3 5-6"/></>,
  progress:<><path d="M4 3v18h17M9 16v-5m5 5V6m5 10v-8"/></>,
  brand:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m4-11h5m-5 4h5"/></>,
  info:<><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/></>,
  video:<><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></>,
  lock:<><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  account:<><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
 };
 return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]||paths.book}</svg>;
}
export function ProfessionalCourseArt({courseId}){
 return <svg className="professional-course-art" aria-hidden="true" viewBox="0 0 240 220" fill="none">
  <circle cx="120" cy="110" r="100" stroke="#b8cbb4" strokeDasharray="3 6"/>
  <circle cx="120" cy="110" r="87" fill="#dde8d9"/>
  <g stroke="#6b9279" strokeWidth="1.8" strokeLinecap="round"><path d="M26 105h16m-8-8v16M194 43h18m-9-9v18M44 179h12m-6-6v12"/></g>
  <g fill="#d7a456"><circle cx="74" cy="29" r="3.5"/><circle cx="222" cy="92" r="3.5"/><circle cx="140" cy="198" r="3.5"/></g>
  <g stroke="#315e49" strokeWidth="1.8" strokeLinejoin="round">
   <path d="M52 72q34-11 68 13 34-24 68-13v91q-38-9-68 15-30-24-68-15z" fill="#abc5a9"/>
   <path d="M59 64q32-12 61 12 29-24 61-12v91q-32-9-61 14-29-23-61-14z" fill="#fffdf6"/>
   <path d="M120 76v93M72 93q17-5 33 6M72 107q17-5 33 6M72 121q17-5 33 6M72 135q17-5 33 6M133 141q17-7 33-4"/>
  </g>
  <rect x="128" y="79" width="46" height="46" rx="11" fill="#dce9dc"/>
  <g transform="translate(120 72) scale(.5)" stroke="#315e49" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">{symbols[courseId]||symbols["ausbildung-de"]}</g>
 </svg>;
}
