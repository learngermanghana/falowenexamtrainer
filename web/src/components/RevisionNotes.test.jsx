import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import {AdvancedLessonNotes, NotesButton, NotesOwner} from "./RevisionNotes";
import {saveNote, watchNotes} from "./revisionNoteStore";

jest.mock("./revisionNoteStore",()=>({saveNote:jest.fn(),watchNotes:jest.fn()}));

beforeEach(()=>{
  jest.clearAllMocks();
  if (!window.crypto.randomUUID) window.crypto.randomUUID=()=>"test-note";
  watchNotes.mockImplementation((uid,level,day,receive)=>{receive([]);return ()=>{};});
  saveNote.mockResolvedValue(undefined);
  HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","");};
  HTMLDialogElement.prototype.close=function(){this.removeAttribute("open");};
});

test.each(["A1","A2","B1","B2","C1"])("%s saves editable passage under its day without reading answers",async level=>{
  render(<NotesOwner.Provider value="student"><main className="layout-main">
    <NotesButton level={level} day={2} title="Familie" view="grammar"/>
    <p>Meine Mutter heißt Anna.</p>
    <p hidden>Hidden answer</p><label><p>Student response</p></label>
  </main></NotesOwner.Provider>);
  const button=await screen.findByRole("button",{name:/Save to My Notes/});
  expect(document.querySelectorAll(".rn-mark")).toHaveLength(1);
  fireEvent.click(button);
  const area=screen.getByLabelText("Note");
  expect(area.value).toBe("Meine Mutter heißt Anna.");
  fireEvent.change(area,{target:{value:"Mein Beispiel"}});
  fireEvent.click(screen.getByRole("button",{name:"Save note"}));
  await waitFor(()=>expect(saveNote).toHaveBeenCalledWith("student",null,expect.objectContaining({
    level,day:2,source:"Meine Mutter heißt Anna.",text:"Mein Beispiel",section:"Grammar"
  })));
});

test("B2 archive includes source days through 28 and stays lazy",async()=>{
  render(<NotesOwner.Provider value="student"><NotesButton level="B2" archive/></NotesOwner.Provider>);
  expect(watchNotes).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("My Notes"));
  expect(await screen.findByRole("option",{name:"28"})).toBeTruthy();
});

test("a lesson never shows notes outside the learner context",()=>{
  render(<NotesButton level="A2" day={2}/>);
  expect(screen.queryByRole("button")).toBeNull();
  expect(watchNotes).not.toHaveBeenCalled();
});

test("C1 Learn bookmarks each topic card line separately",async()=>{
  render(<NotesOwner.Provider value="student"><main className="layout-main">
    <NotesButton level="C1" day={8} title="Smart Cities" view="learn"/>
    <section data-c1-topic-intro="8">
      <div><strong>Leitfrage</strong><span data-note-point="">Was hilft?</span></div>
      <div><span data-note-point=""><strong>Wortschatz:</strong> die Stadtentwicklung</span></div>
    </section>
  </main></NotesOwner.Provider>);
  expect(await screen.findAllByRole("button",{name:/Save to My Notes/})).toHaveLength(2);
  fireEvent.click(screen.getByRole("button",{name:/Save to My Notes.*Was hilft/}));
  expect(screen.getByLabelText("Note").value).toBe("Was hilft?");
});

test.each(["A1","A2","B1","B2","C1"])("%s lists all saved days and can filter to this page",async level=>{
  const advanced=["B2","C1"].includes(level);
  const Entry=advanced?AdvancedLessonNotes:NotesButton;
  watchNotes.mockImplementation((uid,l,day,receive)=>{
    receive([1,2].filter(d=>!day||day===d).map(d=>({
      id:String(d),level:l,day:d,text:"Example "+d,section:"Grammar"
    })));
    return ()=>{};
  });
  render(<NotesOwner.Provider value="student">
    <Entry level={level} day={2} view={advanced?"revision":"grammar"}/>
  </NotesOwner.Provider>);
  if(!advanced) fireEvent.click(screen.getByRole("button",{name:/My Notes/}));
  expect(await screen.findByText("Example 1")).toBeTruthy();
  const filter=screen.getByLabelText("Filter day");
  fireEvent.change(filter,{target:{value:"2"}});
  expect(screen.queryByText("Example 1")).toBeNull();
  expect(screen.getByText("Example 2")).toBeTruthy();
  fireEvent.change(filter,{target:{value:""}});
  expect(screen.getByText("Example 1")).toBeTruthy();
});
