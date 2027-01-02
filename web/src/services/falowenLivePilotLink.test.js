import { wantsFalowenLive } from "./falowenLivePilotLink";

test("normal workbook links show calls by default", () => {
  expect(wantsFalowenLive("", "")).toBe(true);
});

test("ordinary links leave live voice dormant with the global flag off", () => {
  for (const search of ["", "?view=write", "?live-pilot=0", "?live-pilot=true"]) {
    expect(wantsFalowenLive(search, "0")).toBe(false);
  }
});

test("a deliberate pilot link or the configured flag requests the gated UI", () => {
  expect(wantsFalowenLive("?view=learn&live-pilot=1", "0")).toBe(true);
  expect(wantsFalowenLive("", "1")).toBe(true);
});
