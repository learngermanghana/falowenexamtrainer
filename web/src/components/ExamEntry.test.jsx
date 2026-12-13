import React from "react";
import {fireEvent,render,screen} from "@testing-library/react";
import {ExamEntry,ExamTesting} from "./ExamEntry";
import {ExamProvider,useExam} from "../context/ExamContext";
import {loadPreferredLevel} from "../services/levelStorage";

let mockUser;
const mockProfile={level:"A1"};
jest.mock("../context/AuthContext",()=>({useAuth:()=>({user:mockUser,studentProfile:mockProfile})}));
jest.mock("../utils/ownerCourseTesting",()=>({
 ...jest.requireActual("../utils/ownerCourseTesting"),
 isCourseTestingOwner:user=>user?.uid==="owner" && user.emailVerified
}));

function Controls(){
 const {level,accessibleLevels,canTestExams,testingLevel,setTestingLevel,setLevel}=useExam();
 return <>
 {canTestExams&&<ExamTesting level={testingLevel} onChange={setTestingLevel}/>}
 <output>{level} · {accessibleLevels.join(",")}</output>
 <button onClick={()=>setLevel("B2")}>B2 preview</button>
 </>;
}

test("both providers require a deliberate choice",()=>{
 const choose=jest.fn();
 render(<ExamEntry onChoose={choose}/>);
 expect(choose).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText("Goethe-Zertifikat"));
 fireEvent.click(screen.getByText("ÖSD Zertifikat"));
 expect(choose.mock.calls).toEqual([["goethe"],["osd"]]);
});

test("owner can preview both exam level pickers without persisting a level",()=>{
 mockUser={uid:"owner",emailVerified:true};
 const mount=enabled=><ExamProvider allowExamTesting={enabled}><Controls/></ExamProvider>;
 const {rerender}=render(mount(true));
 const change=value=>fireEvent.change(screen.getByRole("combobox"),{target:{value}});
 change("C2");
 expect(screen.getByText("C2 · A1,A2,B1,B2,C1,C2")).toBeTruthy();
 fireEvent.click(screen.getByText("B2 preview"));
 expect(screen.getByText("B2 · A1,A2,B1,B2,C1,C2")).toBeTruthy();
 expect(loadPreferredLevel("owner")).toBeFalsy();
 change("");
 expect(screen.getByText("A1 · A1")).toBeTruthy();
 change("C1");
 rerender(mount(false));
 expect(screen.queryByRole("combobox")).toBeNull();
 expect(screen.getByText("A1 · A1")).toBeTruthy();
 mockUser={uid:"ordinary",emailVerified:true};
 rerender(mount(true));
 expect(screen.queryByRole("combobox")).toBeNull();
 expect(screen.getByText("A1 · A1")).toBeTruthy();
});
