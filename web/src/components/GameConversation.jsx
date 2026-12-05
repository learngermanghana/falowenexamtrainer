import React from "react";
import GameNpcDialogue from "./GameNpcDialogue";
import "./GameConversation.css";

// Keep the public conversation API shared by A2 planning, B1 roleplay,
// B2 debate and C1 research; consequences are not language grades.
export default function GameConversation({speaker,text,reaction="neutral",variant="staff",language="de",audio=true,children}){
 return <div className="game-conversation game-conversation-shared" data-reaction={reaction}>
  <GameNpcDialogue audio={audio} language={language} speaker={speaker} line={text} character={variant==="customer"?"kwame":"amina"} reaction={reaction==="positive"?"happy":reaction==="retry"?"retry":"neutral"}/>
  {children}
 </div>;
}
