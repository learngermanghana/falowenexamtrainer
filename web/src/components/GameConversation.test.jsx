import React from "react";
import {render,screen} from "@testing-library/react";
import GameConversation from "./GameConversation";
jest.mock("./GameListen",()=>()=>null);
test("partner changes expression without changing the authored prompt",()=>{
 const props={speaker:"Interviewerin",text:"Haben Sie Ihren Lebenslauf dabei?"};
 const {container,rerender}=render(<GameConversation {...props}/>);
 const partner=container.querySelector(".game-conversation");
 expect(partner).toHaveAttribute("data-reaction","neutral");
 rerender(<GameConversation {...props} reaction="retry"/>);
 expect(partner).toHaveAttribute("data-reaction","retry");
 rerender(<GameConversation {...props} reaction="positive"/>);
 expect(partner).toHaveAttribute("data-reaction","positive");
 expect(screen.getByText(props.text)).toBeInTheDocument();
});
