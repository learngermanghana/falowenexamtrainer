import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { getCanonicalA1TeacherVideoResource } from "../data/a1TeacherVideoResources";
import { buildA1WorkbookVideoModel } from "./A1WorkbookVideoHeader";
import A1ChapterResourceHubRoute, {
  A1_CHAPTER_RESOURCE_HUB_PARENT_PATH,
} from "./A1ChapterResourceHubRoute";

const renderHub = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path={A1_CHAPTER_RESOURCE_HUB_PARENT_PATH}
          element={<A1ChapterResourceHubRoute level="A1" />}
        />
      </Routes>
    </MemoryRouter>,
  );

test("shows both the A1 teacher lecture and AI video in the chapter hub before Radio is complete", async () => {
  renderHub("/campus/course/lesson/A1/1?chapter=0.1&hub=1");

  expect(await screen.findByText("A1")).toBeVisible();
  expect(screen.getByText((_, element) => element?.textContent === "🎬 Kapitel 0.1 teacher lecture video")).toBeVisible();
  expect(screen.getByRole("link", { name: /Watch teacher video/i })).toHaveAttribute(
    "href",
    getCanonicalA1TeacherVideoResource(1, "0.1").url,
  );
  expect(screen.getByText((_, element) => element?.textContent === "🤖 Kapitel 0.1 AI grammar video")).toBeVisible();
  expect(screen.getByRole("link", { name: /Watch AI video/i })).toHaveAttribute(
    "href",
    "https://youtu.be/5WIMkENgdGE",
  );

  expect(
    buildA1WorkbookVideoModel({
      pathname: "/campus/course/a1-day-1-greetings-workbook",
      search: "?assignmentKey=A1-0.1&assignmentId=A1-0.1&level=A1&radio=done",
    }),
  ).toEqual(
    expect.objectContaining({
      lessonId: "A1-0.1",
      youtubeId: "5WIMkENgdGE",
      sourceUrl: "https://youtu.be/5WIMkENgdGE",
    }),
  );
});

test("shows the configured AI video beside the teacher lecture for A1 Day 12", async () => {
  renderHub("/campus/course/lesson/A1/12?chapter=8&hub=1");

  expect(await screen.findByText("24 Hour Clock")).toBeVisible();
  expect(screen.getByText((_, element) => element?.textContent === "🎬 Kapitel 8 teacher lecture video")).toBeVisible();
  expect(screen.getByRole("link", { name: /Watch teacher video/i })).toHaveAttribute(
    "href",
    getCanonicalA1TeacherVideoResource(12, "8").url,
  );
  expect(screen.getByText((_, element) => element?.textContent === "🤖 Kapitel 8 AI grammar video")).toBeVisible();
  expect(screen.getByRole("link", { name: /Watch AI video/i })).toHaveAttribute(
    "href",
    "https://youtu.be/uj_HcFB3SHI",
  );
});

test.each(["0.2", "1.1"])("the Day 2 chapter %s hub shows the current teacher and AI videos", async chapter => {
  renderHub("/campus/course/lesson/A1/2?chapter=" + chapter + "&hub=1");
  expect(await screen.findByRole("link", { name: /Watch AI video/i })).toHaveAttribute("href", "https://youtu.be/mjI8Zvc6cFs");
  expect(screen.getByRole("link", { name: /Watch teacher video/i })).toHaveAttribute("href", "https://youtu.be/pe01wPE4w7g");
});
