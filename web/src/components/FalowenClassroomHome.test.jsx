import React from "react";
import fs from "fs";
import path from "path";
import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import { ClassroomHomePrimary, ClassroomHomeResources, ClassroomHomeFinal, selectUpcomingHomepageClass } from "./FalowenClassroomHome";
import { loadPublicClasses } from "../services/publicClassCatalogService";

jest.mock("../services/publicClassCatalogService", () => ({ loadPublicClasses: jest.fn() }));
beforeEach(() => loadPublicClasses.mockResolvedValue([]));

test("displays the four study formats, bundled photos, and direct signup actions", async () => {
  const signup = jest.fn();
  const { container } = render(<><ClassroomHomePrimary onSignUp={signup}/><ClassroomHomeFinal onSignUp={signup}/></>);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Learn German.");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Learn Swahili.");
  expect(container.querySelectorAll(".classroom-photo-mosaic img, .classroom-mode-photo img")).toHaveLength(7);
  [...container.querySelectorAll("img")].forEach(image => {
    expect(image.getAttribute("alt")).not.toBe("");
    const asset = path.resolve(__dirname, "../../public", image.getAttribute("src").slice(1));
    expect(fs.existsSync(asset)).toBe(true);
  });
  expect(container.querySelector(".classroom-mosaic-main img")).toHaveAttribute("srcSet", "/classes/classroom/falowen-class-hero-720.webp 720w, /classes/classroom/falowen-class-hero.webp 1400w");
  const mobileHero = path.resolve(__dirname, "../../public/classes/classroom/falowen-class-hero-720.webp");
  expect(fs.statSync(mobileHero).size).toBeLessThan(70_000);
  expect(container.querySelectorAll(".classroom-mode-photo img")[1]).toHaveAttribute("src", "/classes/classroom/falowen-live-german.webp");
  expect(container.querySelectorAll(".classroom-mode-photo img")[3]).toHaveAttribute("src", "/classes/classroom/lesson-design-preview.webp");
  expect(screen.getByRole("heading", { name: "Hybrid classes" })).toBeVisible();
  expect(screen.getByText(/No live classes in the self-study track/)).toBeVisible();
  expect(screen.getByText("Lesson design preview")).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("link", { name: /Start 7-day free trial/ })[0]);
  fireEvent.click(screen.getAllByRole("link", { name: /Start 7-day free trial/ })[1]);
  expect(signup).toHaveBeenCalledTimes(2);
  expect(container.querySelector("[data-homepage-review-summary]")).not.toBeVisible();
  await waitFor(() => expect(loadPublicClasses).toHaveBeenCalledTimes(1));
});

test("uses only future public, open, scheduled classes and retains fallback", async () => {
  const closed = {title:"Closed", startDate:"2099-01-01", registrationOpen:false};
  const invalid = {title:"Bad date", startDate:"not a date"};
  const open = {title:"A1 test intake", startDate:"2099-02-01", classUrl:"/classes/a1-test"};
  expect(selectUpcomingHomepageClass([closed, invalid, open, {startDate:"2020-01-01"}], "2026-12-16")).toBe(open);
  loadPublicClasses.mockResolvedValueOnce([closed, invalid, open]);
  const { unmount } = render(<ClassroomHomePrimary/>);
  await waitFor(() => expect(screen.getByRole("link", {name:/Find your next class/})).toHaveAttribute("href",open.classUrl));
  expect(screen.getByText(/A1 test intake/)).toBeInTheDocument();
  unmount();
  loadPublicClasses.mockRejectedValueOnce(new Error("offline"));
  render(<ClassroomHomePrimary/>);
  await waitFor(() => expect(screen.getByRole("link",{name:/Find your next class/})).toHaveAttribute("href","/classes"));
});

test("keeps public resource URLs and German / Kiswahili routes", async () => {
  render(<><ClassroomHomePrimary/><ClassroomHomeResources/></>);
  const programmes = within(screen.getByRole("region", {name:"Find your language."}));
  expect(programmes.getByRole("link", {name:"C2"})).toHaveAttribute("href","/learn-german-c2");
  expect(programmes.getByRole("link", {name:/Explore Kiswahili/})).toHaveAttribute("href","/swahili");
  const resources = screen.getByRole("region", {name:"Explore Falowen."});
  const hrefs = [...resources.querySelectorAll("a")].map(a=>a.getAttribute("href"));
  expect(hrefs).toEqual(expect.arrayContaining(["/placement-test","/exam-practice","/books","/games","/learn-german-with-chatgpt","https://music.falowen.app/","https://music.falowen.app/?language=swahili"]));
  const placement = within(resources).getByRole("link", {name:/^Placement test/});
  fireEvent.change(within(resources).getByRole("combobox", {name:"Choose test language"}), {target:{value:"swahili"}});
  expect(placement).toHaveAttribute("href","/placement-test?language=swahili");
  expect(within(resources).getByRole("link", {name:/^Exam practice/})).toHaveAttribute("href","/exam-practice");
  fireEvent.change(within(resources).getByRole("combobox", {name:"Choose test language"}), {target:{value:"german"}});
  expect(placement).toHaveAttribute("href","/placement-test");
  await waitFor(() => expect(loadPublicClasses).toHaveBeenCalled());
});

test("the existing reviews loader populates the hero from the fetched review data and places genuine review excerpts above the learning tools", async () => {
  const originalFetch = global.fetch;
  const source = fs.readFileSync(path.resolve(__dirname, "../../public/homepage-reviews.js"), "utf8");
  const reviews = [
    {reviewer:{displayName:"Test reviewer"}, starRating:"FIVE", comment: "Example review. " + "A real student comment with additional detail. ".repeat(12)},
    {reviewer:{displayName:"Another reviewer"}, starRating:"THREE"},
    {reviewer:{displayName:"Unrated"}, comment:"No rating"},
  ];
  const {container} = render(<div className="falowen-home-shell"><ClassroomHomePrimary/><div className="falowen-home-reviews-slot"/><ClassroomHomeResources/><ClassroomHomeFinal/><footer className="falowen-home-footer"/></div>);
  global.fetch = jest.fn().mockResolvedValue({ok:true,json:async()=>({reviews})});
  try {
    window.eval(source);
    const badge = container.querySelector("[data-homepage-review-summary]");
    await waitFor(() => expect(badge).toBeVisible());
    expect(badge).toHaveTextContent("4.0/5");
    expect(badge.querySelector("[data-homepage-review-count]")).toHaveTextContent("2");
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith("/reviews.json", {cache:"no-store"});
    const slot = container.querySelector(".falowen-home-reviews-slot");
    const card = slot.querySelector(".falowen-google-review-card p");
    expect(slot.querySelector("#falowen-google-reviews")).toBeInTheDocument();
    expect(slot.previousElementSibling).toHaveAttribute("id", "classroom-programs");
    expect(slot.nextElementSibling).toHaveAttribute("id", "classroom-resources");
    expect(card.textContent).toMatch(/^“Example review\./);
    expect(card.textContent).toMatch(/…”$/);
    expect(card.textContent.length).toBeLessThanOrEqual(223);
    expect(slot.querySelector("a")).toHaveAttribute("href", "/reviews/");
  } finally {
    global.fetch = originalFetch;
    document.getElementById("falowen-google-reviews")?.remove();
    document.getElementById("falowen-google-reviews-styles")?.remove();
  }
});
