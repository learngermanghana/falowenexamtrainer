/** @jest-environment node */
import { liveCall } from "./liveCall";

function setup({ fail = false } = {}) {
  const audio = { enabled: true, stop: jest.fn() },
    video = { stop: jest.fn() };
  const gum = jest.fn(async ({ audio: useMic }) => ({
    getTracks: () => [useMic ? audio : video],
    getAudioTracks: () => [audio],
    getVideoTracks: () => [video],
  }));
  Object.defineProperty(navigator, "mediaDevices", {
    value: { getUserMedia: gum },
    configurable: true,
  });
  const channel = { readyState: "open", send: jest.fn() };
  const sender = { replaceTrack: jest.fn() };
  const pc = {
    createDataChannel: () => channel,
    addTrack: jest.fn(),
    addTransceiver: jest.fn(() => ({ sender })),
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
    window: new EventTarget(),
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
  const finished = jest.fn();
  const call = liveCall({
    token: "fixture",
    update: jest.fn(),
    finished,
    preview: { current: {} },
  });
  return { call, pc, actions, gum, audio, video, finished };
}
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());
test("camera is opt-in, mute toggles audio and disconnect releases both devices once", async () => {
  const { call, pc, gum, audio, video, actions } = setup();
  await call.start();
  expect(gum.mock.calls).toEqual([[{ audio: true, video: false }]]);
  expect(pc.addTransceiver).toHaveBeenCalledWith("video", {
    direction: "sendonly",
  });
  call.mute(true);
  expect(audio.enabled).toBe(false);
  call.mute(false);
  expect(audio.enabled).toBe(true);
  await call.toggleCamera();
  expect(gum.mock.calls[1][0].video).toBeTruthy();
  pc.connectionState = "disconnected";
  pc.onconnectionstatechange();
  call.end();
  expect(audio.stop).toHaveBeenCalledTimes(1);
  expect(video.stop).toHaveBeenCalledTimes(1);
  expect(actions).toEqual(["start", "end"]);
});
test("server deadline shuts down even with no further events", async () => {
  const { call, audio, finished } = setup();
  await call.start();
  await jest.advanceTimersByTimeAsync(120000);
  expect(finished).toHaveBeenCalledWith("Time is up.");
  expect(audio.stop).toHaveBeenCalled();
});
test("rejected exchange releases mic", async () => {
  const { call, audio, pc } = setup({ fail: true });
  await call.start();
  expect(audio.stop).toHaveBeenCalled();
  expect(pc.close).toHaveBeenCalled();
});
test("late camera permission after end immediately releases track", async () => {
  const { call, video } = setup();
  await call.start();
  const pending = call.toggleCamera();
  call.end();
  await pending;
  expect(video.stop).toHaveBeenCalledTimes(1);
});
