import React,{useState} from "react";
import {Link} from "react-router-dom";
import {useAuth} from "../context/AuthContext";
import {getAccessibleLevels,normalizeCourseLevel} from "../utils/levelAccess";
import {SWAHILI_CURRICULUM,SWAHILI_LEVELS} from "../data/swahili/curriculumRegistry";
import {getSwahiliLessonGame} from "../data/swahili/lessonGames";
import CourseBookLevelSelector from "./CourseBookLevelSelector";
import SwahiliCourseGame from "./SwahiliCourseGame";
import "./SwahiliCourseBook.css";
export default function SwahiliGamesPage({testingLevel=""}){
 const {user,studentProfile}=useAuth();
 const levels=SWAHILI_LEVELS.includes(testingLevel)?[testingLevel]:getAccessibleLevels(normalizeCourseLevel(studentProfile?.level)||normalizeCourseLevel(studentProfile?.className),SWAHILI_LEVELS);
 const [selection,setSelection]=useState("");
 const level=levels.includes(selection)?selection:levels.at(-1)||"A1";
 const [day,setDay]=useState(null);
 const lessons=(SWAHILI_CURRICULUM[level]||[]).filter(l=>l.published&&getSwahiliLessonGame(level,l.day));
 const active=lessons.find(l=>l.day===day);
 return <main className="swahili-book"><header className="swahili-book__hero"><h1>Michezo ya Kiswahili · Games</h1><p>Optional language practice · no assignment marks.</p><CourseBookLevelSelector levels={levels} value={level} onChange={value=>{setSelection(value);setDay(null);}}/></header>
 <section className="swahili-book__card"><h2>{level} · Michezo</h2><div className="swahili-book__grid"><button type="button" aria-pressed={!active} onClick={()=>setDay(null)}>Mazoezi ya jumla · General practice</button>{lessons.map(l=><button type="button" key={l.day} aria-pressed={active?.day===l.day} onClick={()=>setDay(l.day)}>Somo la {l.day} · {l.title}</button>)}</div>{active&&<Link to={"/campus/course/swahili"+active.route+"?view=game&radio=done"}>Open lesson game</Link>}</section>
 <SwahiliCourseGame key={level+":"+(active?.day||"general")} uid={user?.uid} level={level} day={active?.day}/>
 </main>;
}
