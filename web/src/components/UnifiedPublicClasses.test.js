import fs from "fs";
import path from "path";
import {waitFor,fireEvent,screen} from "@testing-library/dom";

const source=fs.readFileSync(path.resolve(__dirname,"../../public/classes/unified-catalogue.js"),"utf8");
const videoSource=fs.readFileSync(path.resolve(__dirname,"../../public/classes/brochure-video.js"),"utf8");
const common={level:"A1",publicVisible:true,registrationOpen:true,startDate:"2099-01-07",endDate:"2099-03-18",status:"upcoming",meetingDays:[{day:"Thursday",startTime:"19:00",endTime:"20:00"}]};
const german={...common,slug:"a1-freiburg",title:"A1 Freiburg",language:"German",timezone:"Africa/Accra",tuitionGhs:3000};
const swahili={...common,slug:"swahili-a1-dar",title:"Kiswahili A1 Dar",language:"Swahili",timezone:"Europe/Berlin"};
const catalogue={catalogSource:"firestore",classes:[german],swahiliClasses:[swahili,{...swahili,slug:"private",title:"Private Hamburg",institutionId:"university-hamburg"},{...swahili,slug:"closed",title:"Closed class",registrationOpen:false}]};
function mount(url,data=catalogue){
 window.history.replaceState(null,"",url);
 document.body.innerHTML='<main class="page"></main>';
 window.FalowenUnifiedCatalogueMode=true;
 window.FalowenLoadClassCatalog=jest.fn().mockResolvedValue(data);
 window.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({usdToGhs:12})});
 window.eval(videoSource);
 window.eval(source);
}
afterEach(()=>{delete window.FalowenBrochureVideo;delete window.fetch;delete window.FalowenPublicBrochureData;delete window.FalowenLoadClassCatalog;delete window.FalowenUnifiedCatalogueMode;document.body.innerHTML="";window.history.replaceState(null,"","/");});

test("both languages use one catalogue and filter placement links and use Kiswahili registration",async()=>{
 mount("/classes/?browse=1");
 await screen.findByRole("heading",{name:"Kiswahili A1 Dar"});
 expect(document.getElementById("falowenBrochureVideo")).toBeNull();
 expect(screen.getByRole("heading",{name:"A1 Freiburg"})).toBeTruthy();
 expect(screen.queryByText("Private Hamburg")).toBeNull();
 expect(screen.queryByText("Closed class")).toBeNull();
 expect(screen.getByRole("link",{name:"German placement test"}).getAttribute("href")).toContain("language=german");
 fireEvent.click(screen.getByRole("button",{name:"Kiswahili"}));
 expect(screen.queryByRole("heading",{name:"A1 Freiburg"})).toBeNull();
 expect(screen.queryByRole("link",{name:"German placement test"})).toBeNull();
 expect(screen.getByRole("link",{name:"Kiswahili placement test"}).getAttribute("href")).toContain("language=swahili");
 expect(screen.getByRole("link",{name:"Register"}).getAttribute("href")).toContain("program=swahili");
 expect(screen.getByText("GHS 3,000")).toBeTruthy();
 await screen.findByText(/250\.00 USD/);
 expect(screen.getByRole("link",{name:"View class details"}).getAttribute("href")).toBe("/classes/swahili/swahili-a1-dar/");
 expect(new URLSearchParams(location.search).get("language")).toBe("swahili");
});
test("placement deep link retains an unavailable recommendation instead of silently switching language or level",async()=>{
 mount("/classes/?browse=1&language=swahili&level=B1");
 await screen.findByRole("heading",{name:"No matching published class"});
 expect(screen.getByRole("combobox",{name:"Filter by level"}).value).toBe("B1");
 expect(screen.queryByText("A1 Freiburg")).toBeNull();
});
test.each(["/classes/swahili/swahili-a1-dar/","/classes/#swahili-a1-dar","/classes/?class=swahili-a1-dar"])("Kiswahili brochure at %s supports Kiswahili registration and PDF download",async url=>{
 mount(url);
 await screen.findByRole("heading",{name:"Class overview"});
 expect(screen.getByRole("heading",{name:"Kiswahili A1 Dar"})).toBeTruthy();
 expect(screen.getByText(/Class time zone: Europe\/Berlin/)).toBeTruthy();
 expect(screen.getByRole("link",{name:"Register"}).getAttribute("href")).toContain("program=swahili");
 expect(screen.getByRole("button",{name:"Download brochure"})).toBeTruthy();
 const video=document.getElementById("falowenBrochureVideo");
 expect(video.previousElementSibling.querySelector("#downloadBrochureButton")).toBeTruthy();
 expect(video).toHaveTextContent("Supported by Learn Swahili with Doctor Ruth.");
 expect(video.querySelector("img")).toHaveAttribute("src","/classes/brochure-video-kiswahili.jpg");
 expect(video.querySelector("iframe")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Play: Learn Kiswahili with Falowen"}));
 expect(video.querySelector("iframe")).toHaveAttribute("src","https://www.youtube-nocookie.com/embed/FPVNvowPoEg?autoplay=1&playsinline=1&rel=0");
 expect(video.querySelector("a")).toHaveAttribute("href","https://www.youtube.com/watch?v=FPVNvowPoEg");
 expect(window.FalowenPublicBrochureData()).toMatchObject({language:"Kiswahili",full:"GHS 3,000",timezone:"Europe/Berlin"});
 await screen.findByText(/250\.00 USD/);
 expect(screen.getByRole("link",{name:"Enquire on WhatsApp"}).getAttribute("href")).toContain("wa.me");
});
test("unpublished class detail fails closed",async()=>{
 mount("/classes/swahili/private/");
 await screen.findByRole("heading",{name:"Class unavailable"});
 expect(screen.queryByText("Private Hamburg")).toBeNull();
 expect(document.getElementById("falowenBrochureVideo")).toBeNull();
});
test("fallback does not show unverified Swahili dates",async()=>{
 mount("/classes/?browse=1&language=swahili",{...catalogue,catalogSource:"fallback"});
 await screen.findByRole("heading",{name:"No matching published class"});
 expect(screen.queryByText("Kiswahili A1 Dar")).toBeNull();
});

test("default catalogue shows one bilingual consented enquiry form and a direct brochure option",async()=>{
 mount("/classes/");
 await screen.findByRole("heading",{name:"Choose your class"});
 expect(screen.getByLabelText("Full name")).toBeRequired();
 expect(screen.getByLabelText("Phone / WhatsApp number")).toBeRequired();
 expect(screen.getByLabelText("Email address")).toBeRequired();
 expect(screen.getByRole("checkbox")).toBeRequired();
 expect(screen.getByRole("button",{name:"Save my details & open brochure"})).toBeDisabled();
 expect(screen.getByRole("button",{name:"Continue without submitting details"})).toBeDisabled();
 fireEvent.change(screen.getByLabelText("Language"),{target:{value:"swahili"}});
 expect(screen.getByRole("option",{name:/Kiswahili A1 Dar/})).toBeTruthy();
 expect(screen.queryByRole("option",{name:/Private Hamburg/})).toBeNull();
 fireEvent.change(screen.getByLabelText("Select your class"),{target:{value:"swahili-a1-dar"}});
 expect(screen.getByRole("button",{name:"Continue without submitting details"})).toBeEnabled();
 expect(screen.queryByRole("heading",{name:"Kiswahili A1 Dar"})).toBeNull();
 expect(window.fetch.mock.calls.some(([url])=>url==="/api/public/class-enquiries")).toBe(false);
});
