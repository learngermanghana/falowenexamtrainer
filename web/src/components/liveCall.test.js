/** @jest-environment node */
import { liveCall, liveEndpoint } from "./liveCall";

function setup({ fail = false, lesson } = {}) {
  const audio = { enabled: true, stop: jest.fn() };
  const gum = jest.fn(async () => ({
    getTracks: () => [audio],
    getAudioTracks: () => [audio],
  }));
  Object.defineProperty(navigator, "mediaDevices", {
    value: { getUserMedia: gum },
    configurable: true,
  });
  const channel = { readyState: "open", send: jest.fn() };

  const pc = {
    createDataChannel: () => channel,
    addTrack: jest.fn(),
    addTransceiver: jest.fn(),
    createOffer: () => ({ sdp: "v=0 test" }),
    setLocalDescription(d) {
      this.localDescription = d;
    },
    setRemoteDescription() {
      channel.onmessage({ data: JSON.stringify({ type: "session.started" }) });
    },
    close: jest.fn(),
  };
  const actions = [];
  Object.assign(global, {
    window: Object.assign(new EventTarget(), {
      location: { origin: "http://localhost:5173" },
    }),
    Audio: class {
      pause() {}
    },
    AudioContext: class {
      async resume() {}
      async close() {}
    },
    cancelAnimationFrame: jest.fn(),
    RTCPeerConnection: jest.fn(() => pc),
    fetch: jest.fn(async (url, opts) => {
      const { action } = JSON.parse(opts.body);
      actions.push(action);
      return {
        ok: !(fail && action === "start"),
        json: async () => ({ remaining: 120000, answer: "fixture" }),
      };
    }),
  });
  const finished = jest.fn(), update = jest.fn();
  const call = liveCall({
    token: "fixture",
    lesson,
    update,
    finished,
    section: "grammar",
  });
  return { call, pc, actions, gum, audio, channel, finished, update };
}
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());
test("audio only, mute toggles and disconnect releases microphone once", async () => {
  const { call, pc, gum, audio, actions } = setup();
  await call.start();
  expect(gum.mock.calls).toEqual([[{ audio: true, video: false }]]);
  expect(pc.addTransceiver).not.toHaveBeenCalled();
  call.mute(true);
  expect(audio.enabled).toBe(false);
  call.mute(false);
  expect(audio.enabled).toBe(true);
  pc.connectionState = "disconnected";
  pc.onconnectionstatechange();
  call.end();
  expect(audio.stop).toHaveBeenCalledTimes(1);

  expect(actions).toEqual(["start", "end"]);
});
test("server deadline shuts down even with no further events", async () => {
  const { call, audio, finished } = setup();
  await call.start();
  await jest.advanceTimersByTimeAsync(120000);
  expect(finished).toHaveBeenCalledWith("Time is up.",expect.any(Promise));
  expect(audio.stop).toHaveBeenCalled();
});
test("rejected exchange releases mic", async () => {
  const { call, audio, pc } = setup({ fail: true });
  await call.start();
  expect(audio.stop).toHaveBeenCalled();
  expect(pc.close).toHaveBeenCalled();
});
test("only submitted text goes to the live data channel", async () => {
  const { call, channel } = setup();
  expect(call.ask("before")).toBe(false);
  await call.start();
  expect(call.ask("  ")).toBe(false);
  expect(call.ask("a".repeat(301))).toBe(false);
  expect(channel.send).not.toHaveBeenCalled();
  expect(call.ask(" Warum meinen Termin? ")).toBe(true);
  expect(JSON.parse(channel.send.mock.calls[0][0])).toEqual({
    type: "session.commentary.append",
    delegation_id: null,
    content: "Lerntext: Warum meinen Termin?",
  });
  expect(JSON.stringify(fetch.mock.calls)).not.toContain("Warum");
  expect(JSON.parse(fetch.mock.calls[0][1].body).section).toBe("grammar");
  call.end();
  expect(call.ask("after")).toBe(false);
});

test("mobile signalling targets only the configured Firebase project", () => {
  expect(liveEndpoint("https://www.falowen.app", "example-project")).toBe(
    "https://europe-west1-example-project.cloudfunctions.net/falowenLive",
  );
  expect(() =>
    liveEndpoint("https://untrusted.invalid", "example-project"),
  ).toThrow();
  expect(() => liveEndpoint("https://falowen.app", "")).toThrow();
});

test("blocked mobile playback can resume on a tap within the same session", async () => {
  const { call, pc, actions, update, audio } = setup();
  const play = jest.fn().mockRejectedValueOnce({ name: "NotAllowedError" }).mockResolvedValue(undefined);
  global.Audio.prototype.play = play;
  global.AudioContext.prototype.createAnalyser = () => ({ getFloatTimeDomainData() {} });
  global.AudioContext.prototype.createMediaStreamSource = () => ({ connect() {} });
  global.requestAnimationFrame = jest.fn();
  global.MediaStream = class {};
  await call.start();
  pc.ontrack({ track: {} });
  await jest.advanceTimersByTimeAsync(1);
  expect(update).toHaveBeenCalledWith({ playbackBlocked: true });
  await call.playAudio();
  expect(update).toHaveBeenCalledWith({ playbackBlocked: false });
  expect(actions).toEqual(["start"]);
  call.end();
  expect(audio.stop).toHaveBeenCalledTimes(1);
});

test("replacement tag is sent only on start and the final minute is announced", async () => {
  const { call, update } = setup({ lesson: { replace: "previous" } });
  await call.start();
  expect(JSON.parse(fetch.mock.calls[0][1].body).replace).toBe("previous");
  await jest.advanceTimersByTimeAsync(59000);
  expect(update).toHaveBeenLastCalledWith({ seconds: 61, endingSoon: false });
  await jest.advanceTimersByTimeAsync(1000);
  expect(update).toHaveBeenLastCalledWith({ seconds: 60, endingSoon: true });
  call.end();
  for (const [, opts] of fetch.mock.calls.slice(1)) {
    expect(JSON.parse(opts.body).replace).toBeUndefined();
  }
});
