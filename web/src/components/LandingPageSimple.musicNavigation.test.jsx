import React from "react";
import fs from "fs";
import path from "path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import LandingPageSimple from "./LandingPageSimple";

jest.mock("../i18n", () => ({ changeInterfaceLanguage: jest.fn().mockResolvedValue(undefined) }));
jest.mock("../lib/pageMeta", () => ({ updatePageMeta: jest.fn() }));
jest.mock("../services/publicClassCatalogService", () => ({ loadPublicClasses: jest.fn(() => new Promise(() => {})) }));
jest.mock("./VisitorQuestionHelper", () => () => null);
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ i18n: { resolvedLanguage: "en", language: "en" } }),
}));

const MUSIC_URL = "https://music.falowen.app/";

test("keeps direct German and Kiswahili music destinations in the visible learning tools and footer", () => {
  const { container } = render(<LandingPageSimple />);
  const nav = screen.getByRole("navigation", { name: "Falowen" });
  const desktopLinks = within(nav.querySelector("[data-home-desktop-links]"));
  expect(desktopLinks.getByRole("link", { name: "Upcoming Classes" })).toHaveAttribute("href", "/classes");
  expect(desktopLinks.getByRole("link", { name: "Learning tools" })).toHaveAttribute("href", "#classroom-resources");
  const resources = screen.getByRole("region", { name: "Explore Falowen." });
  expect(within(resources).getByRole("link", { name: /^Music/ })).toHaveAttribute("href", MUSIC_URL);
  expect(within(resources).getByRole("link", { name: /^Music/ })).not.toHaveAttribute("target", "_blank");
  expect(within(resources).getByRole("link", { name: "Kiswahili songs" })).toHaveAttribute("href", MUSIC_URL + "?language=swahili");
  expect(container.querySelector('.falowen-home-footer a[href="' + MUSIC_URL + '"]')).toHaveTextContent("Music");
  expect(screen.getByRole("link", { name: "Learn German Ghana" })).toHaveAttribute("href", "https://www.learngermanghana.com/");
});

test.each([
  ["de", "Entdecke Falowen.", /^Musik/],
  ["fr", "Découvrez Falowen.", /^Musique/],
  ["sw", "Gundua Falowen.", /^Muziki/],
])("localizes the music resource in %s", (language, heading, label) => {
  render(<LandingPageSimple />);
  fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: language } });
  const resources = screen.getByRole("region", { name: heading });
  expect(within(resources).getByRole("link", { name: label })).toHaveAttribute("href", MUSIC_URL);
});

test("keeps navigation reachable on small screens", () => {
  const styles = fs.readFileSync(path.join(__dirname, "LandingPageMarketing.css"), "utf8");
  const mobileNavStyles = styles.split("@media (max-width: 1000px) {")[1];
  expect(mobileNavStyles).toContain(".falowen-home-nav-links {");
  expect(mobileNavStyles).toContain("display: flex");
  expect(mobileNavStyles).toContain("overflow-x: auto");
  expect(mobileNavStyles).not.toContain(".falowen-home-nav-links { display: none; }");
  const classroom = fs.readFileSync(path.join(__dirname, "FalowenClassroomHome.css"), "utf8");
  expect(classroom).toContain("@media (max-width:720px)");
  expect(classroom).toContain(".classroom-hero { grid-template-columns:1fr;");
  expect(classroom).toMatch(/max-width:700px[\s\S]+\.falowen-home-nav-links\[data-home-desktop-links\] \{ display:none/);
});

test("shows the classroom photo hero then the three learning formats, without mounting a rotating carousel", () => {
  const { container } = render(<LandingPageSimple />);
  expect(container.querySelector(".falowen-carousel")).not.toBeInTheDocument();
  expect(container.querySelectorAll(".classroom-photo-mosaic img")).toHaveLength(3);
  const modes = screen.getByRole("region", { name: "Choose how you learn." });
  for (const title of ["In-person classes", "Live online classes", "Self-paced learning"]) {
    expect(within(modes).getByRole("heading", { name: title })).toBeInTheDocument();
  }
  expect(within(modes).getByRole("link", { name: /Find a class/ })).toHaveAttribute("href", "/classes");
  expect(within(modes).getByRole("link", { name: /See online classes/ })).toHaveAttribute("href", "/classes");
  expect(within(modes).getByRole("link", { name: /Start learning/ })).toHaveAttribute("href", "/signup");
});

test("connects the Falowen brand to Learn Language Education Academy", () => {
  render(<LandingPageSimple />);
  const nav = screen.getByRole("navigation", { name: "Falowen" });
  const brand = within(nav).getByRole("link", { name: "Falowen home" });
  expect(brand).toHaveTextContent("falowen.");
  expect(brand).toHaveTextContent("by Learn Language Education Academy");
});

test("focuses the homepage on students with compact team and professional promotion, keeping teacher recruitment in the footer", () => {
  const signup = jest.fn();
  const {container} = render(<LandingPageSimple onSignUp={signup} />);
  const team = screen.getByRole("region", {name:"Meet our German and Kiswahili team"});
  expect(within(team).getAllByRole("article")).toHaveLength(2);
  expect(within(team).getByRole("heading", {name:"Felix Asadu"})).toBeInTheDocument();
  expect(within(team).getByRole("heading", {name:"Dr. Ruth Ndekiro Shao"})).toBeInTheDocument();
  expect(within(team).getByRole("link", {name:/Meet the whole team/})).toHaveAttribute("href", "/about-us");
  expect(container.querySelector(".falowen-team-controls")).not.toBeInTheDocument();
  expect(container.querySelector(".falowen-teach-invitation")).not.toBeInTheDocument();
  expect(container.querySelector('.falowen-home-footer a[href="/teach"]')).toHaveTextContent("Teach with Falowen");
  expect(container.querySelector(".professional-marketing-compact a")).toHaveAttribute("href", "/professional-german");
  expect(container.querySelector(".professional-marketing-compact ul")).not.toBeInTheDocument();
  expect(container.querySelector(".falowen-start-paths")).not.toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("link", {name:/Start 7-day free trial/})[0]);
  expect(signup).toHaveBeenCalledTimes(1);
});


test("keeps account actions outside the collapsed phone menu and preserves every navigation destination", () => {
  const login = jest.fn();
  const signup = jest.fn();
  render(<LandingPageSimple onLogin={login} onSignUp={signup} />);
  const nav = screen.getByRole("navigation", { name: "Falowen" });
  const menu = nav.querySelector("details");
  expect(menu).not.toHaveAttribute("open");
  const action = within(nav);
  fireEvent.click(action.getByRole("button", { name: "Log in" }));
  fireEvent.click(action.getByRole("button", { name: "Sign up" }));
  expect(login).toHaveBeenCalledTimes(1);
  expect(signup).toHaveBeenCalledTimes(1);
  const destinations = root => [...root.querySelectorAll("a")].map(a => a.getAttribute("href"));
  expect(destinations(menu)).toEqual(destinations(nav.querySelector("[data-home-desktop-links]")));
});
