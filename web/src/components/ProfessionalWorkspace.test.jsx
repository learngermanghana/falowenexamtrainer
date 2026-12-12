import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {MemoryRouter,useLocation,useNavigate} from "react-router-dom";
import ProfessionalWorkspace from "./ProfessionalWorkspace";
const course={id:"healthcare-de",title:"Deutsch im Gesundheitswesen",level:"B1–B2",syllabus:["Aufnahme"],chapters:[{id:"c1",title:"Aufnahme",vocabulary:[["die Aufnahme","admission"]],tasks:[{id:"t"}]}],finalAssessment:{id:"final",title:"Final",description:"Practice",sections:[{id:"w",label:"Writing",task:{id:"w",type:"text"}}]}};
const stub=()=>null;
beforeEach(()=>localStorage.clear());
function RouteProbe(){const location=useLocation(),navigate=useNavigate();return <><output aria-label="Current route">{location.pathname}</output><button onClick={()=>navigate(-1)}>Browser back</button></>;}
function open(preview=false,path=preview?"/campus/professional/preview/healthcare":"/campus/professional"){render(<MemoryRouter initialEntries={[path]}><RouteProbe/><ProfessionalWorkspace uid="u" course={course} preview={preview} ChapterComponent={stub} TaskComponent={stub} GrammarComponent={stub}/></MemoryRouter>);}
test("home displays actual progress and dictionary search, no Exams Room",()=>{open();expect(screen.getByText("0 of 1 chapters reviewed")).toBeInTheDocument();expect(screen.queryByText("Exams Room")).not.toBeInTheDocument();fireEvent.click(screen.getByRole("button",{name:"Dictionary",exact:true}));fireEvent.change(screen.getByRole("searchbox"),{target:{value:"admission"}});expect(screen.getByText("die Aufnahme")).toBeInTheDocument();fireEvent.change(screen.getByRole("searchbox"),{target:{value:"nothing"}});expect(screen.getByText("No matching vocabulary.")).toBeInTheDocument();});
test("paid learner cannot open final assessment before chapter review",()=>{open();fireEvent.click(screen.getByRole("button",{name:"Final Assessment",exact:true}));expect(screen.getByText(/Review all chapter tasks first/)).toBeInTheDocument();});
test("owner can inspect final assessment before completion",()=>{open(true);fireEvent.click(screen.getByRole("button",{name:"Final Assessment",exact:true}));expect(screen.getByText(/assessment completion gate bypassed/)).toBeInTheDocument();});

test("course book and chapter navigation create dedicated URLs and browser back returns to the book",()=>{open();fireEvent.click(screen.getByRole("button",{name:"Course Book",exact:true}));expect(screen.getByLabelText("Current route")).toHaveTextContent("/campus/professional/healthcare/course");fireEvent.click(screen.getByRole("button",{name:/1\. Aufnahme/}));expect(screen.getByLabelText("Current route")).toHaveTextContent("/campus/professional/healthcare/day-1");fireEvent.click(screen.getByRole("button",{name:"Browser back"}));expect(screen.getByLabelText("Current route")).toHaveTextContent("/campus/professional/healthcare/course");expect(screen.getByRole("heading",{name:"Course Book"})).toBeInTheDocument();});
test("direct chapter link restores the dedicated chapter on first render",()=>{open(false,"/campus/professional/healthcare/day-1");expect(screen.getByRole("button",{name:/All chapters/})).toBeInTheDocument();expect(screen.queryByRole("button",{name:"Continue learning"})).not.toBeInTheDocument();});
test("unknown or unreleased chapter URLs show safe fallback",()=>{open(false,"/campus/professional/healthcare/day-99");expect(screen.getByRole("heading",{name:"Page not available"})).toBeInTheDocument();});
test("owner preview uses separate URLs and keeps preview gate",()=>{open(true,"/campus/professional/preview/healthcare/day-1");expect(screen.getByText(/OWNER PREVIEW/)).toBeInTheDocument();fireEvent.click(screen.getByRole("button",{name:/All chapters/}));expect(screen.getByLabelText("Current route")).toHaveTextContent("/campus/professional/preview/healthcare/course");});


test.each(["healthcare-de","hospitality-de","it-de","engineering-de","business-de","logistics-de","ausbildung-de"])("shared design renders actual course data for %s", id=>{
 const data=require("../../../functions/functionz/professionalContent.json").courses;
 const current=data.find(c=>c.id===id);
 const slug=current.slug||current.id.replace(/-de$/,"");
 const lesson=jest.fn(()=> <p>Existing lesson component</p>);
 render(<MemoryRouter initialEntries={["/campus/professional/preview/"+slug]}><ProfessionalWorkspace uid="owner" course={current} preview previewCourses={data} ChapterComponent={lesson} TaskComponent={stub} GrammarComponent={stub}/></MemoryRouter>);
 expect(screen.getByRole("heading",{name:current.title})).toBeInTheDocument();
 expect(screen.getByText("OWNER PREVIEW · Not a paid enrollment")).toBeInTheDocument();
 expect(screen.getByRole("combobox",{name:"Preview course"})).toHaveValue(id);
 expect(screen.getByRole("navigation",{name:"Professional campus navigation"}).querySelectorAll("button")).toHaveLength(6);
 fireEvent.click(screen.getByRole("button",{name:"Continue learning",exact:false}));
 expect(screen.getByText("Existing lesson component")).toBeInTheDocument();
 expect(lesson.mock.calls[0][0].course).toBe(current);
 expect(lesson.mock.calls[0][0].chapterIndex).toBe(0);
 expect(lesson.mock.calls[0][0].course.chapters[0].lecture.youtubeId).toBeTruthy();
});

test("owner selector navigates without inventing enrollment or sample course data",()=>{
 const current={...course,slug:"healthcare"};
 const other={...course,id:"it-de",slug:"it",title:"Deutsch für IT-Berufe"};
 render(<MemoryRouter initialEntries={["/campus/professional/preview/healthcare"]}><RouteProbe/><ProfessionalWorkspace uid="owner" course={current} preview previewCourses={[current,other]} ChapterComponent={stub} TaskComponent={stub} GrammarComponent={stub}/></MemoryRouter>);
 fireEvent.change(screen.getByRole("combobox",{name:"Preview course"}),{target:{value:"it-de"}});
 expect(screen.getByLabelText("Current route")).toHaveTextContent("/campus/professional/preview/it");
});

test("saved graded scores still drive progress and assessment gate",async()=>{
 const request=jest.fn().mockResolvedValue({results:{c1:{unitId:"c1",passed:true,score:85,number:2}}});
 render(<MemoryRouter initialEntries={["/campus/professional/healthcare/progress"]}><ProfessionalWorkspace uid="u" course={course} markingRequest={request} ChapterComponent={stub} TaskComponent={stub} GrammarComponent={stub}/></MemoryRouter>);
 expect(await screen.findByText("Passed · 85/100")).toBeInTheDocument();
 expect(request).toHaveBeenCalledWith("/professional/results/healthcare-de");
 expect(screen.getByText("1/1 chapters passed")).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Final Assessment",exact:true}));
 expect(screen.getByText("Final")).toBeInTheDocument();
 expect(await screen.findByText("Account sync ready")).toBeInTheDocument();
 expect(screen.queryByText(/Pass every chapter first/)).not.toBeInTheDocument();
});
