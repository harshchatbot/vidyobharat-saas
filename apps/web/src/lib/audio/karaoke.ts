import { FFT, SAMPLE_RATE, truePeak, type Stereo } from './dsp.ts';
import { resample } from './pitch.ts';

const SIZE = 4096;
const HOP = 1024;
const RATE = 44_100;
export const BINS = SIZE / 2 + 1;
/** Frames the model sees at once (11 seconds), and how many of them neighbouring blocks share. */
export const FRAMES = 476;
const SHARED = 96;
const STEP = FRAMES - SHARED;
/** Half volume leaves headroom, as one part can peak above the whole song. */
const STORE = 16_384;

/** Everything not listed here is "other", which is the song minus these three. */
const PARTS = ['drums', 'bass', 'voice'] as const;
/** Where each part sits in the model's answer. Its third part, "other", is not needed. */
const SLOT = { drums: 0, bass: 1, voice: 3 };
/** 16-bit, 44.1 kHz, left and right. Kept small because phones have little memory. */
export type Parts = Record<(typeof PARTS)[number], [Int16Array, Int16Array]>;
/** Volume of each part, 1 being as in the song. */
export type Levels = Record<keyof Parts | 'other', number>;

/** Takes [left re, left im, right re, right im] x bins x frames, and returns that for each of the model's four parts in turn. */
export type SplitSong = (mix: Float32Array) => Promise<Float32Array>;

/** Finds the drums, bass and voice in a song. */
export async function findParts(song: Stereo, split: SplitSong, progress: (fraction: number) => void = () => {}): Promise<Parts> {
  const ratio = SAMPLE_RATE / RATE;
  const length = Math.ceil(song[0].length / ratio);
  const input = song.map((channel) => resample(channel, ratio, length));
  const parts = Object.fromEntries(PARTS.map((name) => [name, [new Int16Array(length), new Int16Array(length)]])) as Parts;
  const fft = new FFT(SIZE);
  // The model was trained on frames without a window function. Adding one ruins the separation.
  const scale = 1 / Math.sqrt(SIZE);
  const re = new Float64Array(SIZE); const im = new Float64Array(SIZE);
  const total = Math.ceil(length / HOP) + 1;
  const size = BINS * FRAMES;
  // Only the stretch that blocks still overlap is held at full precision.
  const span = FRAMES * HOP + SIZE;
  const work = PARTS.map(() => [new Float32Array(span), new Float32Array(span)]);
  const weight = new Float32Array(span);

  for (let first = 0; first === 0 || first + SHARED < total; first += STEP) {
    const origin = first * HOP - SIZE / 2;
    const block = new Float32Array(4 * size);
    let energy = 0;
    for (let slot = 0; slot < FRAMES; slot += 1) {
      const start = origin + slot * HOP;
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
    const found = energy > 1e-7 ? await split(block) : null;
    for (let slot = 0; slot < FRAMES && origin + slot * HOP < length; slot += 1) {
      // Neighbouring blocks fade into each other. The very start of the song has no neighbour.
      const fade = Math.min(1, first === 0 ? 1 : (slot + 1) / SHARED, (FRAMES - slot) / SHARED);
      const put = slot * HOP;
      for (let i = 0; i < SIZE; i += 1) weight[put + i] += fade;
      if (!found) continue;
      PARTS.forEach((name, index) => {
        const base = SLOT[name] * 4 * size;
        for (let k = 0; k < BINS; k += 1) {
          const at = base + k * FRAMES + slot;
          const lr = found[at]; const li = found[size + at]; const rr = found[2 * size + at]; const ri = found[3 * size + at];
          re[k] = lr - ri; im[k] = li + rr;
          if (k > 0 && k < BINS - 1) { re[SIZE - k] = lr + ri; im[SIZE - k] = rr - li; }
        }
        fft.transform(re, im, true);
        const [left, right] = work[index];
        for (let i = 0; i < SIZE; i += 1) { left[put + i] += (re[i] / scale) * fade; right[put + i] += (im[i] / scale) * fade; }
      });
    }
    // Samples before the next block are finished: store them and move the rest to the front.
    const last = first + STEP + SHARED >= total;
    const ready = last ? span : STEP * HOP;
    PARTS.forEach((name, index) => work[index].forEach((samples, side) => {
      const store = parts[name][side];
      for (let i = Math.max(0, -origin); i < ready && origin + i < length; i += 1) {
        store[origin + i] = Math.max(-32_768, Math.min(32_767, Math.round((samples[i] / Math.max(weight[i], 1e-4)) * STORE)));
      }
      samples.copyWithin(0, ready); samples.fill(0, span - ready);
    }));
    weight.copyWithin(0, ready); weight.fill(0, span - ready);
    progress(Math.min(1, (first + FRAMES) / total));
  }
  return parts;
}

/** Rebuilds the song with each part at its own volume. All parts at 1 gives back the song itself. */
export function mixParts(song: Stereo, parts: Parts, levels: Levels): Stereo {
  const mix = song.map((channel, side) => {
    const change = new Float32Array(parts.voice[side].length);
    let changed = false;
    for (const name of PARTS) {
      const gain = (levels[name] - levels.other) / STORE;
      if (gain === 0) continue;
      changed = true;
      const samples = parts[name][side];
      for (let i = 0; i < change.length; i += 1) change[i] += samples[i] * gain;
    }
    const out = channel.map((sample) => sample * levels.other);
    if (changed) { const extra = resample(change, RATE / SAMPLE_RATE, channel.length); for (let i = 0; i < out.length; i += 1) out[i] += extra[i]; }
    return out;
  }) as Stereo;
  const peak = truePeak(mix);
  if (peak > 0.98) for (const channel of mix) for (let i = 0; i < channel.length; i += 1) channel[i] *= 0.98 / peak;
  return mix;
}
