// Subtle Web Audio API UI feedback sounds — zero external assets, lazy-initialized,
// respects prefers-reduced-motion, and fails silently in restricted environments.

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = "sine",
  delaySec = 0,
) {
  const c = getCtx();
  if (!c) return;
  try {
    const now = c.currentTime + delaySec;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  } catch {
    // Ignore audio errors
  }
}

/** Soft tactile tap for size/color/filter/tab selection. */
export function playTap() {
  tone(520, 320, 0.032, 0.024, "sine");
}

/** Crisp airy tick for image carousel arrows. */
export function playSlide() {
  tone(700, 540, 0.024, 0.018, "triangle");
}

/** Warm 2-note chime for Add to Bag. */
export function playSuccess() {
  tone(523.25, 523.25, 0.075, 0.032, "sine", 0);
  tone(659.25, 659.25, 0.11, 0.032, "sine", 0.055);
}

/** Subtle pulse for wishlist add/remove. */
export function playWishlist(added: boolean) {
  if (added) {
    tone(587.33, 740, 0.065, 0.026, "sine");
  } else {
    tone(440, 340, 0.05, 0.02, "sine");
  }
}

