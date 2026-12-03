import React from "react";
import GameConversation from "./GameConversation";
import "./B2DebateExperience.css";
export function B2DebateTable({world,round,selected}){
 return <section className="b2-debate-table" aria-label="Diskussionsrunde">
 <GameConversation speaker="Moderation" text={round.prompt}/>
 <GameConversation speaker="Kritische Perspektive" variant="customer" text={selected?"Welche Grenze hat dein Vorschlag? "+selected[2]:"Welche Voraussetzung muss erfüllt sein, damit dein Vorschlag funktioniert?"}/>
 <small>Fiktive Diskussionsimpulse · keine Sprachbewertung</small>
 </section>;
}
export function B2Argument({world,history}){
 return <section className="b2-argument" aria-label="Dein Schlussplädoyer"><h4>Dein Schlussplädoyer</h4>
 <p>Verteidige deine Position in einer kurzen zusammenhängenden Stellungnahme.</p>
 <ol><li><strong>These:</strong> Meines Erachtens …</li><li><strong>Begründung:</strong> Dafür spricht, dass …</li><li><strong>Einwand:</strong> Zwar …, jedoch …</li><li><strong>Bedingung:</strong> Unter der Voraussetzung, dass …</li><li><strong>Fazit:</strong> Zusammenfassend lässt sich sagen, dass …</li></ol>
 <details><summary>Meine bestätigten Entscheidungen als Stichpunkte</summary><ol>{history.map((choice,i)=><li key={i}>{choice[0]}</li>)}</ol></details>
 <p>{world.reflection}</p><small>Frei sprechen · keine Aufnahme · keine Note</small></section>;
}
