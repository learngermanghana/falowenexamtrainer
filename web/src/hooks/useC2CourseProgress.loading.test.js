import { act, renderHook } from "@testing-library/react";
import useC2CourseProgress from "./useC2CourseProgress";

const mockListen = jest.fn();
let mockUid = "student-a";
jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: { uid: mockUid } }) }));
jest.mock("../firebase", () => ({
  db: {},
  collection: (_db, ...path) => path,
  onSnapshot: (...args) => mockListen(...args),
}));

test("loading and failed C2 records are distinct from completed empty results", () => {
  mockListen.mockImplementation(() => jest.fn());
  const { result, rerender } = renderHook(({ enabled }) => useC2CourseProgress({ enabled }), { initialProps: { enabled: false } });
  expect(result.current.loading).toBe(false);
  rerender({ enabled: true });
  expect(result.current.loading).toBe(true);
  const first = mockListen.mock.calls.at(-1);
  act(() => first[1]({ docs: [{ id: "day-1", data: () => ({ progress: { learnDone: true } }) }] }));
  expect(result.current.byDay[1].learnDone).toBe(true);
  expect(result.current.loading).toBe(false);

  mockUid = "student-b";
  rerender({ enabled: true });
  expect(result.current.loading).toBe(true);
  expect(result.current.byDay).toEqual({});
  act(() => first[1]({ docs: [{ id: "day-1", data: () => ({ progress: { learnDone: true } }) }] }));
  expect(result.current.byDay).toEqual({});
  const latest = mockListen.mock.calls.at(-1);
  act(() => latest[2](new Error("offline")));
  expect(result.current.error).toMatch(/unavailable/);
  expect(result.current.loading).toBe(false);
});
