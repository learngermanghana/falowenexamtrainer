import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import CourseTab from "../src/components/CourseTab";
import GuidedWritingWorkspace from "../src/components/GuidedWritingWorkspace";
import { ToastProvider } from "../src/context/ToastContext";
import { getStandardWritingConfig } from "../src/data/standardLessonJourney";
import { C1_DAY3_WRITING_TITLE } from "../src/data/c1Day3WritingTask";

const h = React.createElement;
const level = new URLSearchParams(location.search).get("level") || "C1";
const lessonPath = `/campus/course/lesson/${level}/3`;
const config = getStandardWritingConfig({ level, day: 3, title: C1_DAY3_WRITING_TITLE });
createRoot(document.querySelector("#root")).render(h(MemoryRouter, { initialEntries: [lessonPath] },
  h(ToastProvider, null,
    h(Routes, null,
      h(Route, { path: lessonPath, element: h(GuidedWritingWorkspace, { config, storageKey: "reference-bank-browser-test" }) }),
      h(Route, { path: "/campus/course", element: h(CourseTab, { defaultLevel: level, program: "german" }) }),
    ),
  ),
));
