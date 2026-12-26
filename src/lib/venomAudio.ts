// Layered cinematic Web Audio API symbiote soundscape — zero external assets,
// strictly triggered on user interaction, synced to the 2.55s / 2.15s animation timelines.

const MUTE_KEY = "sd-venom-muted";

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let ambientTimer: number | null = null;
let ambientActive = false;

export function isVenomMuted(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(MUTE_KEY) === "1";
}

export function setVenomMuted(muted: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  if (muted) stopVenomAmbient();
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (isVenomMuted()) return null;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
  try {
    if (!audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(c: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === c.sampleRate) return noiseBuffer;
  const len = c.sampleRate * 3;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

/** Play one subtle organic creature breath cycle (never called without prior user interaction). */
function triggerBreathPulse() {
  if (!ambientActive || isVenomMuted() || document.hidden) return;
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const buf = getNoiseBuffer(c);
    const src = c.createBufferSource();
    src.buffer = buf;

    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.setValueAtTime(2.6, t0);
    bp.frequency.setValueAtTime(280, t0);
    bp.frequency.linearRampToValueAtTime(520, t0 + 1.1);
    bp.frequency.exponentialRampToValueAtTime(190, t0 + 2.6);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0005, t0);
    g.gain.linearRampToValueAtTime(0.028, t0 + 1.0);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + 2.7);

    src.connect(bp);
    bp.connect(g);
    g.connect(c.destination);
    src.start(t0);
    src.stop(t0 + 2.8);
  } catch {
    // Ignore audio errors
  }
}

export function startVenomAmbient() {
  if (typeof window === "undefined" || isVenomMuted()) return;
  ambientActive = true;
  if (ambientTimer !== null) window.clearInterval(ambientTimer);
  ambientTimer = window.setInterval(triggerBreathPulse, 4400);
}

export function stopVenomAmbient() {
  ambientActive = false;
  if (typeof window !== "undefined" && ambientTimer !== null) {
    window.clearInterval(ambientTimer);
    ambientTimer = null;
  }
}

/**
 * Activation soundscape (~2.55s) synced to web formation timeline:
 * - 0.00s: Deep organic growl + sub-bass swell
 * - 0.06s..1.25s: Wet stretching, tearing tendrils & liquid crawling
 * - 0.35s..1.75s: Creature breathing inhale/exhale
 * - 1.75s: Low-frequency cinematic bass impact when membrane locks in
 */
export function playVenomConsume() {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(0.24, t0);
    master.connect(c.destination);

    const buf = getNoiseBuffer(c);

    // 1. Deep organic dual-oscillator growl with LFO warble (0.00s - 2.10s)
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    const growlFilter = c.createBiquadFilter();
    const growlGain = c.createGain();

    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(56, t0);
    osc1.frequency.linearRampToValueAtTime(36, t0 + 1.9);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(59.5, t0);
    osc2.frequency.linearRampToValueAtTime(39, t0 + 1.9);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(15, t0);
    lfo.frequency.linearRampToValueAtTime(6.5, t0 + 1.9);
    lfoGain.gain.setValueAtTime(12, t0);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    growlFilter.type = "lowpass";
    growlFilter.frequency.setValueAtTime(135, t0);
    growlFilter.frequency.exponentialRampToValueAtTime(460, t0 + 0.9);
    growlFilter.frequency.exponentialRampToValueAtTime(90, t0 + 2.05);
    growlFilter.Q.setValueAtTime(5.2, t0);

    growlGain.gain.setValueAtTime(0.001, t0);
    growlGain.gain.linearRampToValueAtTime(0.42, t0 + 0.25);
    growlGain.gain.exponentialRampToValueAtTime(0.001, t0 + 2.15);

    osc1.connect(growlFilter);
    osc2.connect(growlFilter);
    growlFilter.connect(growlGain);
    growlGain.connect(master);

    osc1.start(t0);
    osc2.start(t0);
    lfo.start(t0);
    osc1.stop(t0 + 2.2);
    osc2.stop(t0 + 2.2);
    lfo.stop(t0 + 2.2);

    // 2. Wet stretching & liquid crawling sweeps (synced to primary & bridge strand growth)
    [0.05, 0.34, 0.68, 1.04].forEach((offset, idx) => {
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.setValueAtTime(9.0, t0 + offset);
      const fStart = 310 + idx * 145;
      bp.frequency.setValueAtTime(fStart, t0 + offset);
      bp.frequency.exponentialRampToValueAtTime(fStart * 2.5, t0 + offset + 0.16);
      bp.frequency.exponentialRampToValueAtTime(220, t0 + offset + 0.42);

      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t0 + offset);
      g.gain.linearRampToValueAtTime(0.22, t0 + offset + 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + offset + 0.44);

      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(t0 + offset);
      src.stop(t0 + offset + 0.46);
    });

    // 3. Organic wet tearing bursts as branches snap outward
    [0.24, 0.62, 1.02].forEach((offset) => {
      const src = c.createBufferSource();
      src.buffer = buf;
      const hp = c.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(1950, t0 + offset);
      hp.frequency.exponentialRampToValueAtTime(680, t0 + offset + 0.18);
      hp.Q.setValueAtTime(3.2, t0 + offset);

      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t0 + offset);
      g.gain.linearRampToValueAtTime(0.14, t0 + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + offset + 0.19);

      src.connect(hp);
      hp.connect(g);
      g.connect(master);
      src.start(t0 + offset);
      src.stop(t0 + offset + 0.21);
    });

    // 4. Deep creature breathing swell (0.35s - 1.75s)
    const breathSrc = c.createBufferSource();
    breathSrc.buffer = buf;
    const breathFilter = c.createBiquadFilter();
    breathFilter.type = "bandpass";
    breathFilter.frequency.setValueAtTime(1350, t0 + 0.35);
    breathFilter.frequency.exponentialRampToValueAtTime(580, t0 + 1.65);
    breathFilter.Q.setValueAtTime(2.4, t0 + 0.35);
    const breathGain = c.createGain();
    breathGain.gain.setValueAtTime(0.001, t0 + 0.35);
    breathGain.gain.linearRampToValueAtTime(0.12, t0 + 0.85);
    breathGain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.75);

    breathSrc.connect(breathFilter);
    breathFilter.connect(breathGain);
    breathGain.connect(master);
    breathSrc.start(t0 + 0.35);
    breathSrc.stop(t0 + 1.8);

    // 5. Low-frequency cinematic bass impact synced with full membrane takeover (~1.75s)
    const impactAt = t0 + 1.72;
    const boom = c.createOscillator();
    const boomGain = c.createGain();
    boom.type = "sine";
    boom.frequency.setValueAtTime(96, impactAt);
    boom.frequency.exponentialRampToValueAtTime(26, impactAt + 0.8);
    boomGain.gain.setValueAtTime(0.001, impactAt);
    boomGain.gain.linearRampToValueAtTime(0.78, impactAt + 0.02);
    boomGain.gain.exponentialRampToValueAtTime(0.001, impactAt + 0.85);
    boom.connect(boomGain);
    boomGain.connect(master);
    boom.start(impactAt);
    boom.stop(impactAt + 0.9);

    // Start subtle ambient breathing bed after takeover finishes
    window.setTimeout(() => {
      if (!isVenomMuted()) startVenomAmbient();
    }, 2400);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Deactivation soundscape (~2.15s) synced to peel-off & strand retraction:
 * - 0.00s..1.10s: Wet membrane peeling & tearing
 * - 0.55s..1.85s: Liquid suction retraction + fading creature growl
 */
export function playVenomRetreat() {
  stopVenomAmbient();
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(0.22, t0);
    master.connect(c.destination);

    const buf = getNoiseBuffer(c);

    // 1. Wet peeling tear sweep
    const peel = c.createBufferSource();
    peel.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.setValueAtTime(6.8, t0);
    bp.frequency.setValueAtTime(1650, t0);
    bp.frequency.exponentialRampToValueAtTime(320, t0 + 1.0);
    bp.frequency.exponentialRampToValueAtTime(1150, t0 + 1.55);
    const peelGain = c.createGain();
    peelGain.gain.setValueAtTime(0.001, t0);
    peelGain.gain.linearRampToValueAtTime(0.26, t0 + 0.14);
    peelGain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.75);

    peel.connect(bp);
    bp.connect(peelGain);
    peelGain.connect(master);
    peel.start(t0);
    peel.stop(t0 + 1.8);

    // 2. Secondary wet peel crackles
    [0.08, 0.42, 0.78].forEach((offset) => {
      const src = c.createBufferSource();
      src.buffer = buf;
      const filt = c.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.setValueAtTime(2100, t0 + offset);
      filt.frequency.exponentialRampToValueAtTime(520, t0 + offset + 0.2);
      filt.Q.setValueAtTime(4.0, t0 + offset);
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t0 + offset);
      g.gain.linearRampToValueAtTime(0.14, t0 + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + offset + 0.22);
      src.connect(filt);
      filt.connect(g);
      g.connect(master);
      src.start(t0 + offset);
      src.stop(t0 + offset + 0.24);
    });

    // 3. Fading creature growl + suction retraction
    const osc = c.createOscillator();
    const filt = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(45, t0);
    osc.frequency.exponentialRampToValueAtTime(118, t0 + 1.45);

    filt.type = "lowpass";
    filt.frequency.setValueAtTime(240, t0);
    filt.frequency.exponentialRampToValueAtTime(85, t0 + 1.55);
    filt.Q.setValueAtTime(4, t0);

    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.3, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.6);

    osc.connect(filt);
    filt.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + 1.65);
  } catch {
    // Ignore audio errors
  }
}

/** Creepy symbiote snarl + wet tendril stretch + eerie tension hiss spanning the 1.25s pull. */
export function playVenomGrab(aggressive = true) {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(aggressive ? 0.28 : 0.16, t0);
    master.connect(c.destination);

    const buf = getNoiseBuffer(c);

    // 1. Guttural FM creature snarl across the pull (0..1.25s)
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    const growlFilter = c.createBiquadFilter();
    const growlGain = c.createGain();

    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(64, t0);
    osc1.frequency.exponentialRampToValueAtTime(44, t0 + 0.55);
    osc1.frequency.exponentialRampToValueAtTime(78, t0 + 1.15);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(96, t0);
    osc2.frequency.exponentialRampToValueAtTime(58, t0 + 1.15);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(29, t0);
    lfoGain.gain.setValueAtTime(22, t0);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    growlFilter.type = "lowpass";
    growlFilter.Q.setValueAtTime(5.8, t0);
    growlFilter.frequency.setValueAtTime(140, t0);
    growlFilter.frequency.exponentialRampToValueAtTime(440, t0 + 0.5);
    growlFilter.frequency.exponentialRampToValueAtTime(110, t0 + 1.22);

    growlGain.gain.setValueAtTime(0.001, t0);
    growlGain.gain.linearRampToValueAtTime(0.36, t0 + 0.12);
    growlGain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.25);

    osc1.connect(growlFilter);
    osc2.connect(growlFilter);
    growlFilter.connect(growlGain);
    growlGain.connect(master);

    osc1.start(t0);
    osc2.start(t0);
    lfo.start(t0);
    osc1.stop(t0 + 1.28);
    osc2.stop(t0 + 1.28);
    lfo.stop(t0 + 1.28);

    // 2. Staggered wet tendril wrap & stretching sweeps synced to the pull
    [0, 0.34, 0.72].forEach((offset, idx) => {
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.setValueAtTime(8.5, t0 + offset);
      const startF = 380 + idx * 180;
      bp.frequency.setValueAtTime(startF, t0 + offset);
      bp.frequency.exponentialRampToValueAtTime(startF * 2.4, t0 + offset + 0.16);
      bp.frequency.exponentialRampToValueAtTime(280, t0 + offset + 0.42);

      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t0 + offset);
      g.gain.linearRampToValueAtTime(0.24, t0 + offset + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + offset + 0.44);

      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(t0 + offset);
      src.stop(t0 + offset + 0.46);
    });

    // 3. Eerie high symbiote tension hiss building toward bag swallow
    const hiss = c.createBufferSource();
    hiss.buffer = buf;
    const hissBp = c.createBiquadFilter();
    hissBp.type = "bandpass";
    hissBp.Q.setValueAtTime(4.2, t0 + 0.45);
    hissBp.frequency.setValueAtTime(1150, t0 + 0.45);
    hissBp.frequency.exponentialRampToValueAtTime(2550, t0 + 1.18);
    const hissGain = c.createGain();
    hissGain.gain.setValueAtTime(0.001, t0 + 0.45);
    hissGain.gain.linearRampToValueAtTime(0.14, t0 + 0.95);
    hissGain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.24);

    hiss.connect(hissBp);
    hissBp.connect(hissGain);
    hissGain.connect(master);
    hiss.start(t0 + 0.45);
    hiss.stop(t0 + 1.26);
  } catch {
    // Ignore audio errors
  }
}

/** Deep suction + subtle bass impact when item is absorbed into the cart (~0.32s). */
export function playVenomSwallow(aggressive = true) {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(aggressive ? 0.24 : 0.14, t0);
    master.connect(c.destination);

    // Suction pop
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(115, t0);
    osc.frequency.exponentialRampToValueAtTime(36, t0 + 0.28);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.6, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.32);

    // Wet slurp
    const buf = getNoiseBuffer(c);
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.setValueAtTime(8, t0);
    bp.frequency.setValueAtTime(980, t0);
    bp.frequency.exponentialRampToValueAtTime(240, t0 + 0.22);
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.001, t0);
    ng.gain.linearRampToValueAtTime(0.22, t0 + 0.03);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(master);
    src.start(t0);
    src.stop(t0 + 0.26);
  } catch {
    // Ignore audio errors
  }
}

/** Low subtle creature breath when the cart drawer opens. */
export function playCartOpenBreath() {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const buf = getNoiseBuffer(c);
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.setValueAtTime(3.2, t0);
    bp.frequency.setValueAtTime(240, t0);
    bp.frequency.linearRampToValueAtTime(480, t0 + 0.28);
    bp.frequency.exponentialRampToValueAtTime(190, t0 + 0.65);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0005, t0);
    g.gain.linearRampToValueAtTime(0.045, t0 + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.68);
    src.connect(bp);
    bp.connect(g);
    g.connect(c.destination);
    src.start(t0);
    src.stop(t0 + 0.7);
  } catch {
    // Ignore audio errors
  }
}

/** Soft symbiote contraction when the cart drawer closes. */
export function playCartCloseRetract() {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(92, t0);
    osc.frequency.exponentialRampToValueAtTime(44, t0 + 0.22);
    g.gain.setValueAtTime(0.0005, t0);
    g.gain.linearRampToValueAtTime(0.06, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.24);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + 0.26);
  } catch {
    // Ignore audio errors
  }
}

/** Subtle short growl when item quantity changes inside the cart. */
export function playCartQtyGrowl() {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const filt = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(64, t0);
    osc.frequency.linearRampToValueAtTime(48, t0 + 0.18);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(220, t0);
    filt.Q.setValueAtTime(4, t0);
    g.gain.setValueAtTime(0.0005, t0);
    g.gain.linearRampToValueAtTime(0.05, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.2);
    osc.connect(filt);
    filt.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + 0.22);
  } catch {
    // Ignore audio errors
  }
}
