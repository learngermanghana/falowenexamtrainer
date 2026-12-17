import "@testing-library/jest-dom";
import fs from "fs";
import path from "path";
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "../i18n";
import i18n from "../i18n";
import LandingPage from "../components/LandingPage";

jest.mock("../lib/publicFunnelTracking", () => ({
  rememberPublicFunnelContext: jest.fn(),
  trackPublicFunnelEvent: jest.fn(),
}));
jest.mock("../services/publicClassCatalogService", () => ({ loadPublicClasses: jest.fn(() => new Promise(() => {})) }));
jest.mock("../lib/pageMeta", () => ({ updatePageMeta: jest.fn() }));

const renderHome = (props={}) => render(<LandingPage program="german" onSignUp={jest.fn()} onLogin={jest.fn()} {...props} />);

describe("Falowen classroom-led public homepage and iPhone navigation", () => {
  beforeEach(async()=>{ await i18n.changeLanguage("en"); });
  afterEach(()=>{ cleanup(); jest.clearAllMocks(); });

  it("shows upcoming German classes first, without a French program or unsupported claims",()=>{
    const onSignUp=jest.fn();
    renderHome({program:"french",onSignUp});
    expect(screen.getByRole("navigation",{name:"Falowen"})).toBeInTheDocument();
    expect(screen.getByRole("heading",{name:/Learn German.*Learn Swahili/i})).toBeInTheDocument();
    expect(screen.getByRole("link",{name:/View upcoming classes/i})).toHaveAttribute("href","/classes");
    expect(screen.queryByRole("button",{name:"French"})).not.toBeInTheDocument();
    expect(screen.queryByText(/Goethe pass rate/i)).not.toBeInTheDocument();
  });

  it("keeps the seven legacy slide destinations visible without a rotating hero",()=>{
    renderHome();
    expect(screen.queryByRole("group",{name:"Select carousel slide"})).not.toBeInTheDocument();
    const tools=within(screen.getByRole("region",{name:"Explore Falowen."}));
    expect(tools.getByRole("link",{name:/^Music/})).toHaveAttribute("href","https://music.falowen.app/");
    expect(tools.getByRole("link",{name:/Kiswahili songs/})).toHaveAttribute("href","https://music.falowen.app/?language=swahili");
    expect(tools.getByRole("link",{name:/Story adventures/})).toHaveAttribute("href","/games");
    expect(tools.getByRole("link",{name:/^Placement test/})).toHaveAttribute("href","/placement-test");
    expect(tools.getByRole("link",{name:/^Exam practice/})).toHaveAttribute("href","/exam-practice");
    expect(tools.getByRole("link",{name:/Books & workbooks/})).toHaveAttribute("href","/books");
    expect(tools.getByRole("link",{name:/Falowen in ChatGPT/})).toHaveAttribute("href","/learn-german-with-chatgpt");
  });

  it("keeps A1–C2 public course and exam links in the compact footer, not a giant hero list",()=>{
    renderHome();
    const courses=within(screen.getByRole("navigation",{name:"German courses by level"}));
    const exams=within(screen.getByRole("navigation",{name:"Goethe-style preparation by level"}));
    for(const level of ["a1","a2","b1","b2","c1","c2"]){
      expect(courses.getByRole("link",{name:level.toUpperCase()})).toHaveAttribute("href",`/learn-german-${level}`);
      expect(exams.getByRole("link",{name:level.toUpperCase()})).toHaveAttribute("href",`/goethe-${level}-preparation`);
    }
    expect(screen.getByRole("link",{name:/^Questions\? Chat with us on WhatsApp/})).toHaveAttribute("href","https://wa.me/233205706589");
    expect(screen.getByRole("link",{name:"Chat with us on WhatsApp"})).toHaveAttribute("href","https://wa.me/233205706589");
    expect(screen.queryByRole("button",{name:/Questions\? Ask us/})).not.toBeInTheDocument();
    expect(screen.queryByText(/★★★★★/)).not.toBeInTheDocument();
  });

  it("provides translated navigation and classroom content in all four languages",async()=>{
    renderHome();
    const nav=screen.getByRole("navigation",{name:"Falowen"});
    const desktop=within(nav.querySelector("[data-home-desktop-links]"));
    const phone=within(nav.querySelector(".falowen-phone-menu"));
    const expectBothLinks=(name,href)=>{
      for(const links of [desktop,phone]){
        expect(links.getByRole("link",{name})).toHaveAttribute("href",href);
      }
    };
    expectBothLinks("Learning tools","#classroom-resources");
    expectBothLinks("Courses","#classroom-programs");
    fireEvent.change(screen.getByRole("combobox",{name:"Language"}),{target:{value:"de"}});
    await waitFor(()=>expectBothLinks("Kommende Kurse","/classes"));
    expect(screen.getByRole("heading",{name:/Lerne Deutsch.*Lerne Kiswahili/i})).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox",{name:"Sprache"}),{target:{value:"fr"}});
    await waitFor(()=>expectBothLinks("Prochains cours","/classes"));
    expect(screen.getByRole("heading",{name:/Apprenez l’allemand.*Apprenez le swahili/i})).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox",{name:"Langue"}),{target:{value:"sw"}});
    await waitFor(()=>expectBothLinks("Madarasa yajayo","/classes"));
    expect(screen.getByRole("heading",{name:/Jifunze Kijerumani.*Jifunze Kiswahili/i})).toBeInTheDocument();
  });

  it("keeps iPhone-safe CSS, upcoming class card, team profiles and review area",()=>{
    const {container}=renderHome();
    const css=fs.readFileSync(path.resolve(__dirname,"../components/LandingPageMarketing.css"),"utf8");
    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).toContain("@media (max-width: 600px)");
    expect(container.querySelector(".falowen-home-reviews-slot")).toBeInTheDocument();
    expect(container.querySelector(".falowen-team-section")).toBeInTheDocument();
    expect(screen.getByRole("heading",{name:"Meet our German and Kiswahili team"})).toBeInTheDocument();
    expect(container.querySelectorAll(".falowen-team-card")).toHaveLength(2);
    expect(container.querySelector(".falowen-home-reviews-slot").nextElementSibling).toHaveAttribute("id","classroom-resources");
    expect(container.querySelector(".falowen-teach-invitation")).not.toBeInTheDocument();
    expect(container.querySelector('.falowen-home-footer a[href="/teach"]')).toBeInTheDocument();
    expect(container.querySelector(".falowen-home-hybrid")).not.toBeInTheDocument();
    expect(container.querySelector(".falowen-home-support")).not.toBeInTheDocument();
    expect(screen.getByRole("link",{name:/Find your next class/})).toHaveAttribute("href","/classes");
    expect(container.querySelectorAll(".classroom-hero img")).toHaveLength(3);
    const modes=within(screen.getByRole("region",{name:"Choose how you learn."}));
    expect(modes.getAllByRole("heading",{level:3}).map(heading=>heading.textContent)).toEqual([
      "In-person classes", "Live online classes", "Hybrid classes", "Self-paced learning",
    ]);
    expect(container.querySelector(".classroom-hero-review")).not.toBeVisible();
  });
});
