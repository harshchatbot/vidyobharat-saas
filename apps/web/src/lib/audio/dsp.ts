/** Small, dependency-free signal processing helpers. Everything runs on the visitor's device. */

export const SAMPLE_RATE = 48_000;
export type Stereo = [Float32Array, Float32Array];

export const dbToGain = (db: number) => 10 ** (db / 20);
export const powerToDb = (power: number) => 10 * Math.log10(Math.max(power, 1e-20));
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function percentile(values: ArrayLike<number>, fraction: number): number {
  if (!values.length) return 0;
  const sorted = Float64Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.floor(fraction * sorted.length))];
}

/** In-place radix-2 complex FFT. */
export class FFT {
  private readonly cos: Float64Array;
  private readonly sin: Float64Array;
  private readonly reversed: Uint32Array;
  readonly size: number;

  constructor(size: number) {
    this.size = size;
    this.cos = new Float64Array(size / 2);
    this.sin = new Float64Array(size / 2);
    for (let i = 0; i < size / 2; i += 1) {
      this.cos[i] = Math.cos((2 * Math.PI * i) / size);
      this.sin[i] = Math.sin((2 * Math.PI * i) / size);
    }
    const bits = Math.log2(size);
    this.reversed = new Uint32Array(size);
    for (let i = 0; i < size; i += 1) {
      let r = 0;
      for (let b = 0; b < bits; b += 1) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
      this.reversed[i] = r;
    }
  }

  transform(re: Float64Array, im: Float64Array, inverse = false): void {
    const n = this.size;
    for (let i = 0; i < n; i += 1) {
      const j = this.reversed[i];
      if (j > i) {
        const a = re[i]; re[i] = re[j]; re[j] = a;
        const b = im[i]; im[i] = im[j]; im[j] = b;
      }
    }
    const sign = inverse ? 1 : -1;
    for (let half = 1; half < n; half *= 2) {
      const step = n / (half * 2);
      for (let start = 0; start < n; start += half * 2) {
        for (let k = 0, t = 0; k < half; k += 1, t += step) {
          const wr = this.cos[t];
          const wi = sign * this.sin[t];
          const a = start + k;
          const b = a + half;
          const xr = re[b] * wr - im[b] * wi;
          const xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i += 1) { re[i] /= n; im[i] /= n; }
  }
}

type Coefficients = readonly [b0: number, b1: number, b2: number, a1: number, a2: number];

export function biquad(samples: Float32Array, [b0, b1, b2, a1, a2]: Coefficients): void {
  let x1 = 0; let x2 = 0; let y1 = 0; let y2 = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const x = samples[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    samples[i] = y;
  }
}

export function highpass(hz: number): Coefficients {
  const w = (2 * Math.PI * hz) / SAMPLE_RATE;
  const alpha = Math.sin(w) / Math.SQRT2;
  const c = Math.cos(w);
  const a0 = 1 + alpha;
  return [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, (-2 * c) / a0, (1 - alpha) / a0];
}

// ITU-R BS.1770 K-weighting at 48 kHz.
const K_SHELF: Coefficients = [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585];
const K_HIGHPASS: Coefficients = [1, -2, 1, -1.99004745483398, 0.99007225036621];

/** Integrated loudness (LUFS) with BS.1770 gating. Returns -Infinity for silence. */
export function integratedLoudness(audio: Stereo): number {
  const block = SAMPLE_RATE * 0.1;
  const steps = Math.floor(audio[0].length / block);
  const energy = new Float64Array(Math.max(steps, 1));
  for (const channel of audio) {
    const copy = channel.slice();
    biquad(copy, K_SHELF);
    biquad(copy, K_HIGHPASS);
    for (let s = 0; s < energy.length; s += 1) {
      let sum = 0;
      const end = Math.min(copy.length, (s + 1) * block);
      for (let i = s * block; i < end; i += 1) sum += copy[i] * copy[i];
      energy[s] += sum / block;
    }
  }
  const blocks: number[] = [];
  if (energy.length < 4) blocks.push(energy.reduce((a, b) => a + b, 0) / energy.length);
  for (let s = 0; s + 4 <= energy.length; s += 1) blocks.push((energy[s] + energy[s + 1] + energy[s + 2] + energy[s + 3]) / 4);
  const lufs = (power: number) => -0.691 + 10 * Math.log10(power);
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  const audible = blocks.filter((power) => power > 0 && lufs(power) > -70);
  if (!audible.length) return -Infinity;
  const gate = lufs(mean(audible)) - 10;
  return lufs(mean(audible.filter((power) => lufs(power) > gate)));
}

const PHASES = 4;
const TAPS = 12;
const OVERSAMPLE = Array.from({ length: PHASES - 1 }, (_, index) => {
  const taps = Array.from({ length: TAPS }, (__, t) => {
    const x = t - (TAPS / 2 - 1) - (index + 1) / PHASES;
    const sinc = Math.sin(Math.PI * x) / (Math.PI * x);
    return sinc * (0.5 + 0.5 * Math.cos((Math.PI * x) / (TAPS / 2)));
  });
  const sum = taps.reduce((a, b) => a + b, 0);
  return taps.map((tap) => tap / sum);
});

/** Estimated inter-sample peak near sample i. */
function truePeakAt(samples: Float32Array, i: number): number {
  let peak = Math.abs(samples[i]);
  if (i < TAPS / 2 || i + TAPS / 2 >= samples.length) return peak;
  for (const taps of OVERSAMPLE) {
    let sum = 0;
    for (let t = 0; t < TAPS; t += 1) sum += samples[i + t - (TAPS / 2 - 1)] * taps[t];
    peak = Math.max(peak, Math.abs(sum));
  }
  return peak;
}

export function truePeak(audio: Stereo): number {
  let peak = 0;
  for (const channel of audio) for (let i = 0; i < channel.length; i += 1) {
    if (Math.abs(channel[i]) > peak * 0.6) peak = Math.max(peak, truePeakAt(channel, i));
  }
  return peak;
}

/** Look-ahead limiter: transparent below the ceiling, never clips. Works in place. */
export function limit(audio: Stereo, ceiling: number): void {
  const length = audio[0].length;
  const window = Math.round(SAMPLE_RATE * 0.005);
  const need = new Float32Array(length + window).fill(1);
  for (const channel of audio) for (let i = 0; i < length; i += 1) {
    if (Math.abs(channel[i]) > ceiling * 0.6) {
      const peak = truePeakAt(channel, i);
      if (peak > ceiling) need[i] = Math.min(need[i], ceiling / peak);
    }
  }
  // Sliding minimum over [i, i + window], with a slow release, then a moving average for a smooth attack.
  const release = Math.exp(-1 / (SAMPLE_RATE * 0.08));
  const queue = new Int32Array(length + window);
  let head = 0; let tail = 0; let held = 1; let sum = window;
  const history = new Float32Array(window).fill(1);
  for (let i = 0; i < window; i += 1) {
    while (tail > head && need[queue[tail - 1]] >= need[i]) tail -= 1;
    queue[tail++] = i;
  }
  for (let i = 0; i < length; i += 1) {
    const ahead = i + window;
    while (tail > head && need[queue[tail - 1]] >= need[ahead]) tail -= 1;
    queue[tail++] = ahead;
    while (queue[head] < i) head += 1;
    const minimum = need[queue[head]];
    held = minimum < held ? minimum : minimum + (held - minimum) * release;
    sum += held - history[i % window];
    history[i % window] = held;
    const gain = Math.min(1, sum / window);
    audio[0][i] *= gain;
    audio[1][i] *= gain;
  }
  // Guard against rounding in the moving average.
  for (const channel of audio) for (let i = 0; i < length; i += 1) channel[i] = clamp(channel[i], -ceiling, ceiling);
}
