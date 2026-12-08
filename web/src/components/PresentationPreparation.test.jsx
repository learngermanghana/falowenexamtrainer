import React from "react";
import {fireEvent,render,screen,waitFor} from "@testing-library/react";
import PresentationPreparation from "./PresentationPreparation";
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
const task={choice:"default",prompt:"Wer bist du?",points:["Name","Familie","Beruf","Freizeit"],questions:["Wie heißt du?","Wie ist deine Familie?","Was machst du beruflich?","Was machst du gern?"]};
const originalFetch=global.fetch;
beforeEach(()=>{useAuth.mockReturnValue({user:{uid:"student",getIdToken:async()=>"test-token"}});global.fetch=jest.fn();});
afterEach(()=>{global.fetch=originalFetch;});
function response(task,notes=null,legacyAnswer=""){return {ok:true,json:async()=>({ok:true,options:[task],task,notes,legacyAnswer,updatedAt:notes?123:null})};}
test("only notes are saved; limits, mode switching and reopening work",async()=>{
 let stored=null;
 global.fetch.mockImplementation(async(url,options)=>{
  expect(url).toBe("/api/class-presentation/preparation");expect(options.headers.Authorization).toBe("Bearer test-token");
  const body=JSON.parse(options.body);expect(body.level).toBe("A2");expect(body.day).toBe(1);expect(body.studentId).toBeUndefined();expect(body.classId).toBeUndefined();
  if(body.action==="save"){expect(body.answer).toBeUndefined();stored=body.notes;}
  return response(task,stored,"Ich heiße Anna.");
 });
 render(<PresentationPreparation level="A2" day={1}/>);
 expect(global.fetch).not.toHaveBeenCalled();fireEvent.click(screen.getByRole("button",{name:/Prepare my presentation/}));
 await screen.findByText(task.prompt);
 const fields=screen.getAllByRole("textbox");expect(fields).toHaveLength(4);
 expect(fields[0]).toHaveValue("");
 expect(screen.getByText("Earlier saved script (reference only)")).toBeInTheDocument();
 fireEvent.change(fields[0],{target:{value:"Ich heiße Anna."}});
 expect(screen.getByRole("button",{name:"Save speaking notes"})).toBeDisabled();
 fireEvent.change(fields[0],{target:{value:"eins zwei drei vier fünf sechs sieben acht neun"}});
 expect(screen.getByRole("button",{name:"Save speaking notes"})).toBeDisabled();
 fireEvent.change(fields[0],{target:{value:"Anna · Accra"}});
 fireEvent.change(fields[1],{target:{value:"zwei Geschwister"}});
 fireEvent.click(screen.getByRole("button",{name:"Keyword mode · exam practice"}));
 expect(screen.queryByText("Satzanfang zum Üben")).not.toBeInTheDocument();
 expect(fields[0]).toHaveValue("Anna · Accra");
 fireEvent.click(screen.getByRole("button",{name:"Save speaking notes"}));
 await screen.findByText("Saved. Your teacher can display your speaking notes.");
 expect(stored).toEqual(["Anna · Accra","zwei Geschwister","",""]);
 fireEvent.click(screen.getByRole("button",{name:"Close preparation"}));
 fireEvent.click(screen.getByRole("button",{name:/Prepare my presentation/}));
 await waitFor(()=>expect(screen.getAllByRole("textbox")[0]).toHaveValue("Anna · Accra"));
});
test("B1 uses every outline point with a ten-word limit and retry works",async()=>{
 const b1={...task,points:["Einleitung","Vorteile","Nachteile","Meinung","Schluss"],questions:[]};
 global.fetch.mockResolvedValueOnce({ok:false,json:async()=>({error:"Your class assignment needs attention."})}).mockResolvedValueOnce(response(b1));
 const {rerender}=render(<PresentationPreparation level="B1" day={1}/>);
 fireEvent.click(screen.getByRole("button",{name:/Prepare my presentation/}));await screen.findByRole("alert");
 fireEvent.click(screen.getByRole("button",{name:"Retry loading"}));await screen.findByText(b1.prompt);
 expect(screen.getAllByRole("textbox")).toHaveLength(5);
 expect(screen.getAllByText("0 / 10 Wörter")).toHaveLength(5);
 useAuth.mockReturnValue({user:null});rerender(<PresentationPreparation level="B1" day={1}/>);
 expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});
