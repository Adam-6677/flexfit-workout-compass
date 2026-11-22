let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Call from a click handler so browsers allow sound later. */
export function unlockAudio() {
  audio();
}

export function beep(freq = 880, durationMs = 120, volume = 0.18) {
  const a = audio();
  if (!a) return;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + durationMs / 1000);
  osc.connect(gain).connect(a.destination);
  osc.start();
  osc.stop(a.currentTime + durationMs / 1000 + 0.02);
}

export const sounds = {
  tick: () => beep(660, 90),
  go: () => beep(1046, 260, 0.22),
  tempo: () => beep(520, 60, 0.12),
  done: () => {
    beep(784, 150);
    setTimeout(() => beep(1046, 280), 170);
  },
};
