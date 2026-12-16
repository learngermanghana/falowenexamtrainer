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
  expect(within(nav).getByRole("link", { name: "Upcoming Classes" })).toHaveAttribute("href", "/classes");
  expect(within(nav).getByRole("link", { name: "Learning tools" })).toHaveAttribute("href", "#classroom-resources");
  const resources = screen.getByRole("region", { name: "Keep learning between classes." });
  expect(within(resources).getByRole("link", { name: /^Music/ })).toHaveAttribute("href", MUSIC_URL);
  expect(within(resources).getByRole("link", { name: /^Music/ })).not.toHaveAttribute("target", "_blank");
  expect(within(resources).getByRole("link", { name: "Kiswahili songs" })).toHaveAttribute("href", MUSIC_URL + "?language=swahili");
  expect(container.querySelector('.falowen-home-footer a[href="' + MUSIC_URL + '"]')).toHaveTextContent("Music");
});

test.each([
  ["de", "Lerne zwischen den Kursen weiter.", /^Musik/],
  ["fr", "Continuez à apprendre entre les cours.", /^Musique/],
  ["sw", "Endelea kujifunza kati ya masomo.", /^Muziki/],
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
});

test("shows the classroom photo hero then the three learning formats, without mounting a rotating carousel", () => {
  const { container } = render(<LandingPageSimple />);
  expect(container.querySelector(".falowen-carousel")).not.toBeInTheDocument();
  expect(container.querySelectorAll(".classroom-photo-mosaic img")).toHaveLength(3);
  const modes = screen.getByRole("region", { name: "Choose how you learn." });
  for (const title of ["In-person classes", "Live online classes", "Self-paced learning"]) {
    expect(within(modes).getByRole("heading", { name: title })).toBeInTheDocument();
  }
  expect(within(modes).getByRole("link", { name: /Explore learning options/ })).toHaveAttribute("href", "/classes");
});

test("connects the Falowen brand to Learn Language Education Academy", () => {
  render(<LandingPageSimple />);
  const nav = screen.getByRole("navigation", { name: "Falowen" });
  const brand = within(nav).getByRole("link", { name: "Falowen home" });
  expect(brand).toHaveTextContent("falowen.");
  expect(brand).toHaveTextContent("by Learn Language Education Academy");
});
