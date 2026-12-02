import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PresentationPreparation from "./PresentationPreparation";
import { useAuth } from "../context/AuthContext";

jest.mock("../context/AuthContext", () => ({ useAuth: jest.fn() }));
const task={choice:"default",prompt:"Wer bist du?",points:["Name","Familie","Beruf","Freizeit"]};
const response=(answer="",updatedAt=null)=>({ok:true,json:async()=>({ok:true,options:[task],task,answer,updatedAt})});
const originalFetch=global.fetch;
beforeEach(()=>{
  useAuth.mockReturnValue({user:{uid:"student",getIdToken:async()=>"test-token"}});
  global.fetch=jest.fn();
});
afterEach(()=>{global.fetch=originalFetch;});

test("loads only on demand and saves, reopens and edits own preparation",async()=>{
  let stored="";
  global.fetch.mockImplementation(async(url,options)=>{
    expect(url).toBe("/api/class-presentation/preparation");
    expect(options.headers.Authorization).toBe("Bearer test-token");
    const body=JSON.parse(options.body);
    expect(body.level).toBe("A2");expect(body.day).toBe(1);
    expect(body.studentId).toBeUndefined();expect(body.classId).toBeUndefined();
    if(body.action==="save")stored=body.answer;
    return response(stored,stored?123:null);
  });
  render(<PresentationPreparation level="A2" day={1}/>);
  expect(global.fetch).not.toHaveBeenCalled();
  expect(screen.getAllByRole("button")).toHaveLength(1);
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByText(/Prepare your points before class/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Prepare your presentation"}));
  await screen.findByText(task.prompt);
  fireEvent.change(screen.getByRole("textbox"),{target:{value:"Ich heiße Anna."}});
  fireEvent.click(screen.getByRole("button",{name:"Save presentation"}));
  await screen.findByText("Saved. You can reopen and edit your presentation.");
  fireEvent.click(screen.getByRole("button",{name:"Close preparation"}));
  fireEvent.click(screen.getByRole("button",{name:"Prepare your presentation"}));
  await waitFor(()=>expect(screen.getByRole("textbox")).toHaveValue("Ich heiße Anna."));
  fireEvent.change(screen.getByRole("textbox"),{target:{value:"Ich wohne in Berlin."}});
  fireEvent.click(screen.getByRole("button",{name:"Save presentation"}));
  await screen.findByText("Saved. You can reopen and edit your presentation.");
  expect(stored).toBe("Ich wohne in Berlin.");
});

test("failed load can retry and an unauthenticated user cannot open an editor",async()=>{
  global.fetch.mockResolvedValueOnce({ok:false,json:async()=>({error:"Your class assignment needs attention."})}).mockResolvedValueOnce(response());
  const {rerender}=render(<PresentationPreparation level="B1" day={1}/>);
  fireEvent.click(screen.getByRole("button",{name:"Prepare your presentation"}));
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button",{name:"Retry loading"}));
  await screen.findByText(task.prompt);
  useAuth.mockReturnValue({user:null});
  rerender(<PresentationPreparation level="B1" day={1}/>);
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});

test("four guiding answers survive switching modes, preview, save and reopen",async()=>{
 const guidedTask={...task,questions:["Wie heißt du?","Wo wohnst du?","Was machst du beruflich?","Was machst du gern?"]};
 let stored={answer:"",answers:null,updatedAt:null};
 global.fetch.mockImplementation(async(_,options)=>{
  const body=JSON.parse(options.body);
  if(body.action==="save")stored={answer:body.answer,answers:body.answers,updatedAt:123};
  return {ok:true,json:async()=>({ok:true,options:[guidedTask],task:guidedTask,...stored})};
 });
 render(<PresentationPreparation level="A2" day={1}/>);
 fireEvent.click(screen.getByRole("button",{name:"Prepare your presentation"}));
 await screen.findByText(guidedTask.prompt);
 const fields=screen.getAllByRole("textbox");
 expect(fields).toHaveLength(4);
 fireEvent.change(fields[0],{target:{value:"Ich heiße Ama."}});
 fireEvent.change(fields[1],{target:{value:"Ich wohne in Accra."}});
 fireEvent.click(screen.getByRole("button",{name:"Keyword mode · exam practice"}));
 expect(screen.getAllByRole("textbox")[0]).toHaveValue("Ich heiße Ama.");
 fireEvent.click(screen.getByRole("button",{name:"Preview combined presentation"}));
 expect(screen.getByLabelText("Combined presentation")).toHaveTextContent("Ich heiße Ama. Ich wohne in Accra.");
 fireEvent.click(screen.getByRole("button",{name:"Save presentation"}));
 await screen.findByText("Saved. You can reopen and edit your presentation.");
 expect(stored.answers).toEqual(["Ich heiße Ama.","Ich wohne in Accra.","",""]);
 fireEvent.click(screen.getByRole("button",{name:"Close preparation"}));
 fireEvent.click(screen.getByRole("button",{name:"Prepare your presentation"}));
 await waitFor(()=>expect(screen.getAllByRole("textbox")[1]).toHaveValue("Ich wohne in Accra."));
});
