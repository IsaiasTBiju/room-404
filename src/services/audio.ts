import { useSettings } from '@/stores/settings';

/** Tiny synthesised sound effects. No audio files are needed, and sound is off by default. */
let ctx: AudioContext | null = null;

function tone(freq: number, duration: number, delay = 0, type: OscillatorType = 'sine', gain = 0.04) {
  if (!useSettings.getState().sound) return;
  try {
    ctx ??= new (
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    )();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration);
  } catch {
    /* audio is optional */
  }
}

export const sfx = {
  click: () => tone(520, 0.06, 0, 'square', 0.02),
  success: () => {
    tone(523, 0.12);
    tone(659, 0.12, 0.1);
    tone(784, 0.2, 0.2);
  },
  error: () => tone(160, 0.18, 0, 'sawtooth', 0.03),
  restore: () => {
    tone(330, 0.1);
    tone(440, 0.1, 0.08);
    tone(660, 0.25, 0.16);
  },
};
