import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import OsdRoom from "./OsdRoom";

test("practice stays with the learner and level", () => {
  const room = (uid, level, locked = false) => (
    <OsdRoom uid={uid} level={level} section="lesen" locked={locked} />
  );
  const { rerender } = render(room("a", "B1"));
  expect(screen.getByText("Im Stadtteil")).toBeTruthy();
  fireEvent.click(screen.getByRole("checkbox"));
  for (const args of [
    ["b", "B1"],
    ["a", "A2"],
  ]) {
    rerender(room(...args));
    expect(screen.getByRole("checkbox").checked).toBe(false);
  }
  rerender(room("a", "B1", true));
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.queryByText("Im Stadtteil")).toBeNull();
  rerender(room("a", "B1"));
  expect(screen.getByRole("checkbox").checked).toBe(true);
});
