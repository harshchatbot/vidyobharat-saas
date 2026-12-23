import { FFT, SAMPLE_RATE, truePeak, type Stereo } from './dsp.ts';
import { resample } from './pitch.ts';

const SIZE = 4096;
const HOP = 1024;
const MODEL_RATE = 44_100;
export const BINS = SIZE / 2 + 1;
/** Frames the model sees at once (11 seconds), and how many of them neighbouring blocks share. */
export const FRAMES = 476;
const SHARED = 96;

/** Takes a mix and returns its voice, both as [left re, left im, right re, right im] x bins x frames. */
export type FindVoice = (mix: Float32Array) => Promise<Float32Array>;

/** Finds the voice in a song and subtracts it. Length, speed and scale are kept. */
export async function removeVoice(song: Stereo, find: FindVoice, progress: (fraction: number) => void = () => {}): Promise<Stereo> {
  const ratio = SAMPLE_RATE / MODEL_RATE;
  const length = Math.ceil(song[0].length / ratio);
  const input = song.map((channel) => resample(channel, ratio, length));
  const voice = [new Float32Array(length), new Float32Array(length)];
  const weight = new Float32Array(length);
  const fft = new FFT(SIZE);
  // The model was trained on frames without a window function. Adding one ruins the separation.
  const scale = 1 / Math.sqrt(SIZE);
  const re = new Float64Array(SIZE); const im = new Float64Array(SIZE);
  const total = Math.ceil(length / HOP) + 1;
  const size = BINS * FRAMES;

  for (let first = 0; first === 0 || first + SHARED < total; first += FRAMES - SHARED) {
    const block = new Float32Array(4 * size);
    let energy = 0;
    for (let slot = 0; slot < FRAMES; slot += 1) {
      const start = (first + slot) * HOP - SIZE / 2;
      if (start >= length) break;
      // Left and right share one transform as its real and imaginary halves.
      for (let i = 0; i < SIZE; i += 1) {
        re[i] = (input[0][start + i] ?? 0) * scale; im[i] = (input[1][start + i] ?? 0) * scale;
        energy += re[i] ** 2 + im[i] ** 2;
      }
      fft.transform(re, im);
      for (let k = 0; k < BINS; k += 1) {
        const m = (SIZE - k) % SIZE; const at = k * FRAMES + slot;
        block[at] = (re[k] + re[m]) / 2; block[size + at] = (im[k] - im[m]) / 2;
        block[2 * size + at] = (im[k] + im[m]) / 2; block[3 * size + at] = (re[m] - re[k]) / 2;
      }
    }
    const found = energy > 1e-7 ? await find(block) : block.fill(0);
    for (let slot = 0; slot < FRAMES; slot += 1) {
      const start = (first + slot) * HOP - SIZE / 2;
      if (start >= length) break;
      // Neighbouring blocks fade into each other. The very start of the song has no neighbour.
      const fade = Math.min(1, first === 0 ? 1 : (slot + 1) / SHARED, (FRAMES - slot) / SHARED);
      for (let k = 0; k < BINS; k += 1) {
        const at = k * FRAMES + slot;
        const lr = found[at]; const li = found[size + at]; const rr = found[2 * size + at]; const ri = found[3 * size + at];
        re[k] = lr - ri; im[k] = li + rr;
        if (k > 0 && k < BINS - 1) { re[SIZE - k] = lr + ri; im[SIZE - k] = rr - li; }
      }
      fft.transform(re, im, true);
      for (let i = Math.max(0, -start); i < SIZE && start + i < length; i += 1) {
        voice[0][start + i] += (re[i] / scale) * fade; voice[1][start + i] += (im[i] / scale) * fade;
        weight[start + i] += fade;
      }
    }
    progress(Math.min(1, (first + FRAMES) / total));
  }

  const music = song.map((channel, side) => {
    for (let i = 0; i < length; i += 1) voice[side][i] = weight[i] > 1e-4 ? voice[side][i] / weight[i] : 0;
    const sung = resample(voice[side], 1 / ratio, channel.length);
    return channel.map((sample, i) => sample - sung[i]);
  }) as Stereo;
  const peak = truePeak(music);
  if (peak > 0.98) for (const channel of music) for (let i = 0; i < channel.length; i += 1) channel[i] *= 0.98 / peak;
  return music;
}
