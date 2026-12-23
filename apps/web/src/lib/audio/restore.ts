import { FFT, biquad, highpass } from './dsp.ts';

const SIZE = 4096;
const HOP = 2048;
export const BINS = SIZE / 2 + 1;
/** Frames the model sees at once, and how many at each end only give it context. */
export const FRAMES = 256;
const CONTEXT = 32;

/** Takes and returns a [bins, frames, re/im] block. */
export type RunModel = (block: Float32Array) => Promise<Float32Array>;

/** Runs a solo voice through the restoration model in overlapping blocks. Length and level are kept. */
export async function restoreVoice(input: Float32Array, run: RunModel, progress: (fraction: number) => void = () => {}): Promise<Float32Array> {
  const voice = input.slice();
  biquad(voice, highpass(60));
  let peak = 0;
  for (const sample of voice) peak = Math.max(peak, Math.abs(sample));
  if (peak === 0) return voice;

  const fft = new FFT(SIZE);
  const window = Float64Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
  const re = new Float64Array(SIZE); const im = new Float64Array(SIZE);
  const total = Math.ceil(voice.length / HOP) + 1;
  const out = new Float32Array(voice.length);
  const weight = new Float32Array(voice.length);

  const step = FRAMES - 2 * CONTEXT;
  for (let first = 0; first < total; first += step) {
    const block = new Float32Array(BINS * FRAMES * 2);
    for (let slot = 0; slot < FRAMES; slot += 1) {
      const start = (first - CONTEXT + slot) * HOP - SIZE / 2;
      if (start + SIZE <= 0 || start >= voice.length) continue;
      for (let i = 0; i < SIZE; i += 1) { re[i] = ((voice[start + i] ?? 0) / peak) * window[i]; im[i] = 0; }
      fft.transform(re, im);
      for (let k = 0; k < BINS; k += 1) { const at = (k * FRAMES + slot) * 2; block[at] = re[k]; block[at + 1] = im[k]; }
    }
    const clean = await run(block);
    for (let slot = CONTEXT; slot < CONTEXT + step; slot += 1) {
      const start = (first - CONTEXT + slot) * HOP - SIZE / 2;
      if (start >= voice.length) break;
      for (let k = 0; k < BINS; k += 1) { const at = (k * FRAMES + slot) * 2; re[k] = clean[at]; im[k] = clean[at + 1]; }
      for (let k = 1; k < BINS - 1; k += 1) { re[SIZE - k] = re[k]; im[SIZE - k] = -im[k]; }
      im[0] = 0; im[BINS - 1] = 0;
      fft.transform(re, im, true);
      for (let i = Math.max(0, -start); i < SIZE && start + i < voice.length; i += 1) {
        out[start + i] += re[i] * window[i];
        weight[start + i] += window[i] ** 2;
      }
    }
    progress(Math.min(1, (first + step) / total));
  }
  for (let i = 0; i < out.length; i += 1) out[i] = weight[i] > 1e-4 ? (out[i] / weight[i]) * peak : 0;
  return out;
}
