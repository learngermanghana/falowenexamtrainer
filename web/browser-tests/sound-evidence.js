import { expect } from "@playwright/test";

export async function instrumentAudio(context) {
  await context.addInitScript(() => {
    const NativeContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!NativeContext) return;
    const evidence = { contexts: 0, soundtrackContexts: 0, starts: 0, cancellations: 0, peak: 0, activeOscillators: 0 };
    const createdContexts = [];
    const soundtrackContexts = new Set();
    // The fixture mounts GameSoundtrack as well as oscillator-based feedback.
    // The soundtrack owns a separate buffer-source context; do not measure its
    // music as feedback evidence or suspend it when testing feedback recovery.
    function refreshContexts() {
      const feedback = createdContexts.filter(item => !soundtrackContexts.has(item));
      evidence.contexts = feedback.length;
      evidence.context = feedback[feedback.length - 1];
      evidence.soundtrackContexts = soundtrackContexts.size;
    }
    globalThis.audioEvidence = evidence;
    globalThis.AudioContext = class extends NativeContext {
      constructor() {
        super();
        createdContexts.push(this);
        refreshContexts();
      }
      createBufferSource() {
        const source = super.createBufferSource();
        soundtrackContexts.add(this);
        refreshContexts();
        return source;
      }
      createGain() {
        const gain = super.createGain();
        if (soundtrackContexts.has(this)) return gain;
        const connect = gain.connect.bind(gain);
        gain.connect = (destination, ...ports) => {
          if (destination !== this.destination) return connect(destination, ...ports);
          // Observe every native audio buffer, including short ticks between paint frames.
          const monitor = this.createScriptProcessor(256, 1, 1);
          monitor.onaudioprocess = ({ inputBuffer }) => {
            for (const value of inputBuffer.getChannelData(0)) {
              evidence.peak = Math.max(evidence.peak, Math.abs(value));
            }
          };
          connect(destination, ...ports);
          connect(monitor);
          monitor.connect(destination);
          return destination;
        };
        return gain;
      }
      createOscillator() {
        const oscillator = super.createOscillator();
        const start = oscillator.start.bind(oscillator);
        const stop = oscillator.stop.bind(oscillator);
        oscillator.start = (...args) => {
          const result = start(...args);
          evidence.starts++;
          evidence.activeOscillators++;
          oscillator.addEventListener("ended", () => { evidence.activeOscillators--; }, { once: true });
          return result;
        };
        oscillator.stop = (...args) => {
          if (!args.length) evidence.cancellations++;
          return stop(...args);
        };
        return oscillator;
      }
    };
  });
}

export const signal = page => page.evaluate(() => {
  const { contexts, soundtrackContexts, starts, cancellations, peak, context } = window.audioEvidence;
  return { contexts, soundtrackContexts, starts, cancellations, peak, state: context?.state };
});

export async function playAndMeasure(page, info, name, notes) {
  const previous = (await signal(page)).starts;
  await page.evaluate(() => { window.audioEvidence.peak = 0; });
  const control = page.getByRole("button", { name, exact: true });
  if (info.project.use.hasTouch) await control.tap();
  else await control.click();
  await expect.poll(async () => (await signal(page)).starts).toBe(previous + notes);
  await expect.poll(async () => (await signal(page)).peak).toBeGreaterThan(.006);
  return (await signal(page)).peak;
}
