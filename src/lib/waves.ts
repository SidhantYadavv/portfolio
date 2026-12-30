// Signals the hero scope can show. Each takes a position in cycles and the time
// in seconds, and returns roughly -1.1 to 1.1; the Volts/div knob scales it.
export type WaveId = "test" | "servo" | "stream" | "video" | "market";

const frac = (x: number) => x - Math.floor(x);

export const waves: Record<WaveId, (x: number, t: number) => number> = {
  /** Sine with a little second harmonic: the scope's own test signal */
  test: (x) => {
    const w = x * Math.PI * 2;
    return Math.sin(w) + 0.12 * Math.sin(2 * w + 0.6);
  },

  /** Hobby-servo control pulses: the pulse width sets the joint angle */
  servo: (x, t) => (frac(x) < 0.27 + 0.14 * Math.sin(t * 1.4) ? 1 : -1),

  /** Serial data, one pseudo-random bit after another */
  stream: (x) =>
    frac(Math.sin(Math.floor(x * 4) * 12.9898) * 43758.5453) > 0.5 ? 1 : -1,

  /** One analog video line: sync pulse, colour burst, then a grey staircase */
  video: (x) => {
    const f = frac(x);
    if (f < 0.08) return -1.1;
    if (f > 0.13 && f < 0.21) {
      return -0.6 + 0.25 * Math.sin(((f - 0.13) / 0.08) * Math.PI * 2 * 4);
    }
    if (f < 0.25 || f > 0.95) return -0.6;
    return 1 - Math.floor((f - 0.25) / 0.1) * 0.22;
  },

  /** A price line: slow trend with faster wobble on top */
  market: (x) =>
    0.5 * Math.sin(2.3 * x + 0.4) +
    0.28 * Math.sin(5.9 * x) +
    0.17 * Math.sin(13.7 * x + 1) +
    0.1 * Math.sin(31.3 * x),
};
