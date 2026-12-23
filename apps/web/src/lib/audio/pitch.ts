import { FFT, truePeak, type Stereo } from './dsp.ts';

const SIZE = 4096;
const HOP = 1024;
const BINS = SIZE / 2 + 1;
const TAPS = 16;
const PHASES = 512;

/** Makes a track `ratio` times longer without changing its notes (phase vocoder with locked peaks). */
function stretch(input: Stereo, ratio: number, progress: (fraction: number) => void): Stereo {
  const length = Math.round(input[0].length * ratio);
  const fft = new FFT(SIZE);
  const window = Float64Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
  const out: Stereo = [new Float32Array(length), new Float32Array(length)];
  const weight = new Float32Array(length);
  const re = new Float64Array(SIZE); const im = new Float64Array(SIZE);
  const spectrum = () => [0, 1].map(() => ({ re: new Float64Array(BINS), im: new Float64Array(BINS) }));
  const now = spectrum(); const before = spectrum(); const written = spectrum();
  const size = new Float64Array(BINS);

  // Left and right travel through one transform as its real and imaginary halves.
  const read = (start: number, target: typeof now) => {
    let energy = 0;
    for (let i = 0; i < SIZE; i += 1) {
      re[i] = (input[0][start + i] ?? 0) * window[i]; im[i] = (input[1][start + i] ?? 0) * window[i];
      energy += re[i] ** 2 + im[i] ** 2;
    }
    fft.transform(re, im);
    for (let k = 0; k < BINS; k += 1) {
      const m = (SIZE - k) % SIZE;
      target[0].re[k] = (re[k] + re[m]) / 2; target[0].im[k] = (im[k] - im[m]) / 2;
      target[1].re[k] = (im[k] + im[m]) / 2; target[1].im[k] = (re[m] - re[k]) / 2;
    }
    return energy;
  };

  const frames = Math.ceil((length + SIZE) / HOP);
  for (let n = 0; n < frames; n += 1) {
    const to = n * HOP - SIZE + HOP;
    const from = Math.round((to + SIZE / 2) / ratio - SIZE / 2);
    const energy = read(from, now);
    const past = read(from - HOP, before);
    // A drum hit or plucked string starts fresh, which keeps its attack sharp.
    const fresh = n === 0 || energy > past * 3;
    for (let k = 0; k < BINS; k += 1) size[k] = now[0].re[k] ** 2 + now[0].im[k] ** 2 + now[1].re[k] ** 2 + now[1].im[k] ** 2;
    let edge = 0;
    const turn = (peak: number, until: number) => {
      let c = 1; let s = 0;
      if (!fresh) {
        c = 0;
        for (let side = 0; side < 2; side += 1) {
          const y = written[side]; const x = before[side];
          c += y.re[peak] * x.re[peak] + y.im[peak] * x.im[peak];
          s += y.im[peak] * x.re[peak] - y.re[peak] * x.im[peak];
        }
        const norm = Math.hypot(c, s);
        if (norm > 1e-20) { c /= norm; s /= norm; } else { c = 1; s = 0; }
      }
      for (; edge < until; edge += 1) {
        for (let side = 0; side < 2; side += 1) {
          const x = now[side];
          written[side].re[edge] = x.re[edge] * c - x.im[edge] * s;
          written[side].im[edge] = x.re[edge] * s + x.im[edge] * c;
        }
      }
    };
    let last = -1;
    for (let k = 2; k < BINS - 2; k += 1) {
      if (size[k] <= size[k - 1] || size[k] < size[k + 1] || size[k] <= size[k - 2] || size[k] < size[k + 2]) continue;
      if (last >= 0) {
        let valley = last;
        for (let j = last; j < k; j += 1) if (size[j] < size[valley]) valley = j;
        turn(last, valley);
      }
      last = k;
    }
    turn(Math.max(0, last), BINS);

    const [l, r] = written;
    for (let k = 0; k < BINS; k += 1) {
      re[k] = l.re[k] - r.im[k]; im[k] = l.im[k] + r.re[k];
      if (k > 0 && k < BINS - 1) { re[SIZE - k] = l.re[k] + r.im[k]; im[SIZE - k] = r.re[k] - l.im[k]; }
    }
    fft.transform(re, im, true);
    for (let i = Math.max(0, -to); i < SIZE && to + i < length; i += 1) {
      out[0][to + i] += re[i] * window[i]; out[1][to + i] += im[i] * window[i]; weight[to + i] += window[i] ** 2;
    }
    if (n % 100 === 0) progress(n / frames);
  }
  for (const channel of out) for (let i = 0; i < length; i += 1) channel[i] /= Math.max(weight[i], 0.1);
  return out;
}

/** Reads a track at `ratio` times its speed with a windowed-sinc filter. */
export function resample(input: Float32Array, ratio: number, length: number): Float32Array {
  const cutoff = Math.min(1, 1 / ratio) * 0.97;
  const reach = Math.ceil(TAPS / cutoff);
  const width = reach * 2;
  const table = new Float32Array((PHASES + 1) * width);
  for (let p = 0; p <= PHASES; p += 1) {
    let sum = 0;
    for (let t = 0; t < width; t += 1) {
      const x = t - reach + 1 - p / PHASES;
      const sinc = x === 0 ? 1 : Math.sin(Math.PI * x * cutoff) / (Math.PI * x * cutoff);
      const taper = Math.abs(x) >= reach ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * x) / reach);
      table[p * width + t] = sinc * taper; sum += sinc * taper;
    }
    for (let t = 0; t < width; t += 1) table[p * width + t] /= sum;
  }
  const out = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const at = i * ratio; const whole = Math.floor(at);
    const row = Math.round((at - whole) * PHASES) * width;
    let sum = 0;
    for (let t = 0; t < width; t += 1) sum += (input[whole + t - reach + 1] ?? 0) * table[row + t];
    out[i] = sum;
  }
  return out;
}

/** Moves every note up or down by whole semitones. Speed and length stay the same. */
export function changeScale(input: Stereo, semitones: number, progress: (fraction: number) => void = () => {}): Stereo {
  if (semitones === 0) return [input[0].slice(), input[1].slice()];
  const ratio = 2 ** (semitones / 12);
  const longer = stretch(input, ratio, (fraction) => progress(fraction * 0.85));
  const out: Stereo = [resample(longer[0], ratio, input[0].length), resample(longer[1], ratio, input[1].length)];
  const peak = truePeak(out);
  if (peak > 0.95) for (const channel of out) for (let i = 0; i < channel.length; i += 1) channel[i] *= 0.95 / peak;
  progress(1);
  return out;
}
