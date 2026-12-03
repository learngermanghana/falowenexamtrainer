const preferenceKey = "falowen:game-sound-muted";
const tones = {
  click: [[560, 0, 0.085, 0.10, 400]],
  select: [[440, 0, 0.10, 0.10], [587, 0.055, 0.12, 0.075]],
  evidence: [[660, 0, 0.09, 0.085], [880, 0.055, 0.10, 0.065]],
  success: [[523, 0, 0.13, 0.10], [784, 0.085, 0.18, 0.085]],
  retry: [[300, 0, 0.14, 0.075, 210]],
  next: [[360, 0, 0.12, 0.06, 620]],
  complete: [[523, 0, 0.18, 0.10], [659, 0.10, 0.18, 0.09], [784, 0.20, 0.18, 0.085], [1047, 0.30, 0.26, 0.08]],
};

let muted = false;
try { muted = globalThis.localStorage?.getItem(preferenceKey) === "true"; } catch {}

let context;
let volume;
let revision = 0;
const listeners = new Set();
const reactions = new Set();
export function subscribeToGameReaction(listener) { reactions.add(listener); return () => reactions.delete(listener); }

export function getMuted() { return muted; }
export function subscribeToMute(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function setMuted(value) {
  muted = value;
  if (volume) volume.gain.value = value ? 0 : 1;
  try { globalThis.localStorage?.setItem(preferenceKey, String(value)); } catch {}
  listeners.forEach(listener => listener());
}

export function getSoundRevision() { return revision; }

export function playGameSound(name) {
  revision += 1;
  if (["success", "retry", "complete"].includes(name)) reactions.forEach(listener => listener(name, revision));
  const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioContext || muted) return;
  const sound = tones[name];
  if (!sound) return;
  try {
    if (!context || context.state === "closed") {
      context = new AudioContext();
      volume = context.createGain();
      volume.connect(context.destination);
    }
    const activeContext = context;
    function schedule() {
    if (muted || activeContext !== context || activeContext.state !== "running") return;
    const start = context.currentTime + 0.015;
    for (const [pitch, delay, duration, peak, endPitch] of sound) {
      const time = start + delay;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.frequency.setValueAtTime(pitch, time);
      if (endPitch) oscillator.frequency.exponentialRampToValueAtTime(endPitch, time + duration);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(peak, time + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(envelope);
      envelope.connect(volume);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
      oscillator.start(time);
      oscillator.stop(time + duration);
    }
    }
    if (context.state === "running") schedule();
    else Promise.resolve(context.resume()).then(schedule).catch(() => {});
  } catch {
    // Audio availability must never interrupt gameplay.
  }
}

export function playAnswer(correct) {
  playGameSound(correct ? "success" : "retry");
}

export function playAdvance(complete) {
  playGameSound(complete ? "complete" : "next");
}
