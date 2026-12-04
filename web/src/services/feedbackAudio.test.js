function mockAudio(initialState = "running") {
  const starts = jest.fn();
  const stops = jest.fn();
  const param = { setValueAtTime: jest.fn(), exponentialRampToValueAtTime: jest.fn() };
  const gain = () => ({ gain: param, connect: jest.fn(), disconnect: jest.fn() });
  const contexts = [];
  globalThis.AudioContext = class {
    constructor() {
      this.state = initialState;
      this.currentTime = 0;
      this.destination = {};
      this.close = jest.fn(() => { this.state = "closed"; return Promise.resolve(); });
      this.resume = jest.fn(() => new Promise(resolve => {
        this.finishResume = () => { this.state = "running"; resolve(); };
      }));
      contexts.push(this);
    }
    createGain() { return gain(); }
    createOscillator() { return { frequency: param, connect: jest.fn(), disconnect: jest.fn(), start: starts, stop: stops }; }
  };
  return { starts, stops, contexts };
}

const original = globalThis.AudioContext;

beforeEach(() => {
  jest.resetModules();
  localStorage.clear();
});
afterEach(() => {
  globalThis.AudioContext = original;
  jest.restoreAllMocks();
});

test("interrupted iOS context resumes and plays just the highest-priority pending cue", async () => {
  const { starts, contexts } = mockAudio("interrupted");
  const { playSound } = require("./feedbackAudio");
  playSound("typing");
  playSound("success");
  playSound("click");
  expect(starts).not.toHaveBeenCalled();
  expect(contexts[0].resume).toHaveBeenCalledTimes(1);
  contexts[0].finishResume();
  await Promise.resolve();
  expect(starts).toHaveBeenCalledTimes(2);
});

test("returning from a page hide does not replay a pending confirmation", async () => {
  const { starts, contexts } = mockAudio("suspended");
  const { installFeedbackAudio, playSound } = require("./feedbackAudio");
  const remove = installFeedbackAudio();
  try {
    playSound("complete");
    window.dispatchEvent(new Event("pagehide"));
    contexts[0].finishResume();
    await Promise.resolve();
    expect(starts).not.toHaveBeenCalled();
    playSound("click");
    expect(starts).toHaveBeenCalledTimes(1);
  } finally {
    remove();
  }
});

test("a completion cue preempts a lower cue and prevents overlapping typing", () => {
  const { starts, stops } = mockAudio();
  const { playSound } = require("./feedbackAudio");
  playSound("select");
  playSound("complete");
  expect(starts).toHaveBeenCalledTimes(6);
  expect(stops.mock.calls.filter(args => args.length === 0)).toHaveLength(2);
  expect(playSound("typing")).toBe(false);
  expect(starts).toHaveBeenCalledTimes(6);
});

test("muting clears pending playback, preserves the existing key, and recreates a closed context", async () => {
  const { contexts, starts } = mockAudio("suspended");
  const { getMuted, playSound, setMuted } = require("./feedbackAudio");
  playSound("success");
  setMuted(true);
  expect(getMuted()).toBe(true);
  expect(localStorage.getItem("falowen:game-sound-muted")).toBe("true");
  contexts[0].finishResume();
  await Promise.resolve();
  expect(starts).not.toHaveBeenCalled();
  contexts[0].state = "closed";
  setMuted(false);
  playSound("click");
  contexts[1].finishResume();
  await Promise.resolve();
  expect(starts).toHaveBeenCalledTimes(1);
});

test("a stale pending cue does not play when a later gesture unlocks audio", async () => {
  const { contexts, starts } = mockAudio("suspended");
  const clock = jest.spyOn(Date, "now").mockReturnValue(1000);
  const { playSound } = require("./feedbackAudio");
  playSound("success");
  clock.mockReturnValue(2000);
  contexts[0].finishResume();
  await Promise.resolve();
  expect(starts).not.toHaveBeenCalled();
});


test("a later trusted gesture can retire one context whose resume never settled", async () => {
  const { contexts, starts } = mockAudio("interrupted");
  const clock = jest.spyOn(Date, "now").mockReturnValue(1000);
  const registrations = jest.spyOn(document, "addEventListener");
  const { installFeedbackAudio, playSound } = require("./feedbackAudio");
  const remove = installFeedbackAudio();
  try {
    const trustedClick = registrations.mock.calls.find(([type, , capture]) => type === "click" && capture === true)[1];
    playSound("success");
    clock.mockReturnValue(1800);
    trustedClick({ type: "click", isTrusted: true });
    expect(contexts).toHaveLength(2);
    expect(contexts[0].close).toHaveBeenCalledTimes(1);
    contexts[1].finishResume();
    await Promise.resolve();
    expect(starts).not.toHaveBeenCalled();
    playSound("click");
    expect(starts).toHaveBeenCalledTimes(1);
  } finally {
    remove();
  }
});


test("typing repeats at a bounded rate", () => {
  const clock = jest.spyOn(Date, "now").mockReturnValue(1000);
  const { starts } = mockAudio();
  const { playSound } = require("./feedbackAudio");
  expect(playSound("typing")).toBe(true);
  clock.mockReturnValue(1040);
  expect(playSound("typing")).toBe(false);
  clock.mockReturnValue(1110);
  expect(playSound("typing")).toBe(true);
  expect(starts).toHaveBeenCalledTimes(2);
});
