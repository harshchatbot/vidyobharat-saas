import {
  FFT, SAMPLE_RATE, biquad, clamp, dbToGain, highpass, integratedLoudness, limit, percentile, powerToDb, truePeak,
  type Stereo,
} from './dsp.ts';

export type Source = 'voice' | 'instrument' | 'mix';
export type Strength = 'light' | 'balanced' | 'strong';
export type Space = 'none' | 'room' | 'hall';

export type EnhanceOptions = { source: Source; strength: Strength; space: Space };
export type EnhanceReport = {
  /** How much quieter steady background noise became, in dB. 0 when none was safe to remove. */
  noiseReductionDb: number;
  beforeLufs: number;
  afterLufs: number;
};
export type Progress = (fraction: number) => void;

const SIZE = 2048;
const HOP = SIZE / 4;
const BINS = SIZE / 2 + 1;
const HZ = SAMPLE_RATE / SIZE;
const CEILING = dbToGain(-1);
const TARGET_LUFS: Record<Source, number> = { voice: -14, instrument: -16, mix: -14 };
const NOISE_DEPTH_DB: Record<Strength, number> = { light: 7, balanced: 13, strong: 20 };
const TONE_AMOUNT: Record<Strength, number> = { light: 0.5, balanced: 1, strong: 1.3 };

const WINDOW = Float64Array.from({ length: SIZE }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / SIZE));

type Analysis = { noise: Float64Array; eq: Float64Array; depthDb: number };

/** Loads a windowed frame as L + iR, so one FFT covers both channels. */
function loadFrame(audio: Stereo, start: number, re: Float64Array, im: Float64Array): void {
  const length = audio[0].length;
  for (let i = 0; i < SIZE; i += 1) {
    const at = start + i;
    const inside = at >= 0 && at < length;
    re[i] = inside ? audio[0][at] * WINDOW[i] : 0;
    im[i] = inside ? audio[1][at] * WINDOW[i] : 0;
  }
}

function framePower(re: Float64Array, im: Float64Array, out: Float64Array): void {
  for (let k = 0; k < BINS; k += 1) {
    const mirror = (SIZE - k) % SIZE;
    out[k] = (re[k] ** 2 + im[k] ** 2 + re[mirror] ** 2 + im[mirror] ** 2) / 2;
  }
}

function averagePower(audio: Stereo, frames: number[], fft: FFT, limitFrames: number): Float64Array {
  const re = new Float64Array(SIZE); const im = new Float64Array(SIZE);
  const power = new Float64Array(BINS); const total = new Float64Array(BINS);
  const stride = Math.max(1, Math.floor(frames.length / limitFrames));
  let count = 0;
  for (let i = 0; i < frames.length; i += stride) {
    loadFrame(audio, frames[i] * HOP - SIZE, re, im);
    fft.transform(re, im);
    framePower(re, im, power);
    for (let k = 0; k < BINS; k += 1) total[k] += power[k];
    count += 1;
  }
  if (count) for (let k = 0; k < BINS; k += 1) total[k] /= count;
  return total;
}

function bandDb(power: Float64Array, fromHz: number, toHz: number): number {
  let sum = 0;
  for (let k = Math.ceil(fromHz / HZ); k <= Math.floor(toHz / HZ); k += 1) sum += power[k];
  return powerToDb(sum);
}

/**
 * A tanpura, harmonium or shruti box is steady too, so a plain noise profile would erase it.
 * Real room noise is broadband: narrow peaks are capped at their neighbourhood's median.
 */
function keepDrones(noise: Float64Array): Float64Array {
  const out = new Float64Array(BINS);
  for (let k = 0; k < BINS; k += 1) {
    const near = noise.subarray(Math.max(0, k - 20), Math.min(BINS, k + 21));
    out[k] = Math.min(noise[k], percentile(near, 0.4) * 1.6);
  }
  return out;
}

function toneCurve(signal: Float64Array, noise: Float64Array, options: EnhanceOptions): Float64Array {
  const eqDb = new Float64Array(BINS);
  const clean = signal.map((power, k) => Math.max(power - noise[k], power * 0.02));
  const amount = TONE_AMOUNT[options.strength];
  const body = bandDb(clean, 250, 1500);
  const presence = bandDb(clean, 2500, 6000) - body;
  const mud = bandDb(clean, 200, 450) - bandDb(clean, 500, 1500);
  const wanted = { voice: -13, instrument: -15, mix: -12 }[options.source];
  const noisyTop = powerToDb(noise.slice(Math.round(2500 / HZ), Math.round(6000 / HZ)).reduce((a, b) => a + b, 0)) > bandDb(clean, 2500, 6000);
  const lift = clamp((wanted - presence) * 0.5, -3, noisyTop ? 2 : 5) * amount;
  const cut = clamp((mud - 3) * 0.4, 0, 3.5) * amount;
  for (let k = 1; k < BINS; k += 1) {
    const hz = k * HZ;
    const octavesFromMud = Math.log2(hz / 300);
    eqDb[k] = lift * clamp((Math.log2(hz) - Math.log2(1200)) / 1.3, 0, 1) - cut * Math.exp(-(octavesFromMud ** 2) / 0.5);
  }
  return eqDb.map((db) => dbToGain(db));
}

function analyse(audio: Stereo, options: EnhanceOptions, fft: FFT): Analysis {
  const frames = Math.ceil(audio[0].length / HOP);
  const level = new Float64Array(frames);
  for (let f = 0; f < frames; f += 1) {
    let sum = 0;
    const from = Math.max(0, f * HOP - SIZE); const to = Math.min(audio[0].length, f * HOP);
    for (let i = from; i < to; i += 1) sum += audio[0][i] ** 2 + audio[1][i] ** 2;
    level[f] = powerToDb(sum / SIZE);
  }
  const audible: number[] = [];
  for (let f = 4; f < frames; f += 1) if (level[f] > -95) audible.push(f);
  const levels = audible.map((f) => level[f]);
  const loud = percentile(levels, 0.75);
  const quiet = percentile(levels, 0.08);
  const quietFrames = audible.filter((f) => level[f] <= quiet + 1);
  const activeFrames = audible.filter((f) => level[f] > loud - 12);
  const noise = keepDrones(averagePower(audio, quietFrames, fft, 500));
  // With no real pauses the "quiet" part is still music, so noise removal fades out.
  const certainty = clamp((loud - quiet - 8) / 10, 0, 1);
  const gentler = options.source === 'voice' ? 1 : 0.7;
  return {
    noise,
    eq: toneCurve(averagePower(audio, activeFrames, fft, 700), noise, options),
    depthDb: NOISE_DEPTH_DB[options.strength] * certainty * gentler,
  };
}

/** Noise reduction, tone shaping and de-essing in one overlap-add pass. */
function spectralPass(audio: Stereo, options: EnhanceOptions, progress: Progress): { audio: Stereo; reduction: number } {
  const fft = new FFT(SIZE);
  const { noise, eq, depthDb } = analyse(audio, options, fft);
  progress(0.1);
  const length = audio[0].length;
  const out: Stereo = [new Float32Array(length), new Float32Array(length)];
  const re = new Float64Array(SIZE); const im = new Float64Array(SIZE);
  const power = new Float64Array(BINS); const gain = new Float64Array(BINS); const smooth = new Float64Array(BINS);
  const previous = new Float64Array(BINS);
  const floor = dbToGain(-depthDb);
  const deEss = { voice: 1, mix: 0.5, instrument: 0 }[options.source];
  const sibilant = [Math.round(5000 / HZ), Math.round(10_000 / HZ)];
  const vowel = [Math.round(400 / HZ), Math.round(4000 / HZ)];
  let essDb = 0;
  const last = length + SIZE;
  for (let start = -SIZE + HOP, n = 0; start < last - SIZE; start += HOP, n += 1) {
    loadFrame(audio, start, re, im);
    fft.transform(re, im);
    framePower(re, im, power);
    for (let k = 0; k < BINS; k += 1) {
      if (depthDb < 0.5) { gain[k] = 1; continue; }
      const reference = noise[k] * 1.5 + 1e-14;
      const snr = 0.94 * previous[k] + 0.06 * Math.max(power[k] / reference - 1, 0);
      const wiener = Math.max(snr / (1 + snr), floor);
      previous[k] = (wiener * wiener * power[k]) / reference;
      gain[k] = wiener;
    }
    for (let k = 0; k < BINS; k += 1) {
      smooth[k] = (gain[Math.max(0, k - 1)] + 2 * gain[k] + gain[Math.min(BINS - 1, k + 1)]) / 4 * eq[k];
    }
    if (deEss) {
      let high = 0; let mid = 0;
      for (let k = sibilant[0]; k < sibilant[1]; k += 1) high += power[k] * smooth[k] ** 2;
      for (let k = vowel[0]; k < vowel[1]; k += 1) mid += power[k] * smooth[k] ** 2;
      const excess = powerToDb(high) - powerToDb(mid) + 3;
      const wantedDb = high > 1e-6 ? clamp(excess * 0.6, 0, 7) * deEss : 0;
      essDb = wantedDb > essDb ? wantedDb : essDb * 0.8 + wantedDb * 0.2;
      if (essDb > 0.2) {
        const duck = dbToGain(-essDb);
        for (let k = sibilant[0]; k < BINS; k += 1) smooth[k] *= duck;
      }
    }
    for (let k = 0; k < BINS; k += 1) {
      re[k] *= smooth[k]; im[k] *= smooth[k];
      if (k > 0 && k < SIZE / 2) { re[SIZE - k] *= smooth[k]; im[SIZE - k] *= smooth[k]; }
    }
    fft.transform(re, im, true);
    for (let i = Math.max(0, -start); i < SIZE && start + i < length; i += 1) {
      out[0][start + i] += (re[i] * WINDOW[i]) / 2;
      out[1][start + i] += (im[i] * WINDOW[i]) / 2;
    }
    if (n % 200 === 0) progress(0.1 + 0.6 * Math.max(0, start / length));
  }
  return { audio: out, reduction: depthDb };
}

/** How far the gaps between sung lines are turned down, so evening out the volume does not bring them forward. */
const GAP_DB: Record<Strength, number> = { light: 5, balanced: 10, strong: 15 };

/** Evens out loud and soft phrases, and quietens the gaps in a solo voice. Works in place. */
function compress(audio: Stereo, source: Source, strength: Strength): void {
  const { ratio, over } = { voice: { ratio: 3, over: 2 }, instrument: { ratio: 1.8, over: 0 }, mix: { ratio: 1.7, over: 0 } }[source];
  const level = integratedLoudness(audio);
  if (!Number.isFinite(level)) return;
  const threshold = level - over;
  const knee = 8;
  const rms = Math.exp(-1 / (SAMPLE_RATE * 0.015));
  const attack = Math.exp(-1 / (SAMPLE_RATE * 0.008));
  const release = Math.exp(-1 / (SAMPLE_RATE * 0.16));
  // Opens in a few milliseconds so words keep their start; closes slowly so held notes fade naturally.
  const open = Math.exp(-1 / (SAMPLE_RATE * 0.004));
  const close = Math.exp(-1 / (SAMPLE_RATE * 0.22));
  const gapDepth = source === 'voice' ? GAP_DB[strength] : 0;
  let energy = 0; let reduction = 0; let gap = 0; let gain = 1;
  for (let i = 0; i < audio[0].length; i += 1) {
    const now = audio[0][i] ** 2 + audio[1][i] ** 2;
    energy = now + (energy - now) * rms;
    if (i % 16 === 0) {
      const above = powerToDb(energy) - threshold;
      let wanted = 0;
      if (above > knee / 2) wanted = above * (1 - 1 / ratio);
      else if (above > -knee / 2) wanted = ((1 - 1 / ratio) * (above + knee / 2) ** 2) / (2 * knee);
      const coefficient = (wanted > reduction ? attack : release) ** 16;
      reduction = wanted + (reduction - wanted) * coefficient;
      const wantedGap = Math.min(gapDepth, Math.max(0, -above - 14));
      gap = wantedGap + (gap - wantedGap) * (wantedGap > gap ? close : open) ** 16;
      gain = dbToGain(-reduction - gap);
    }
    audio[0][i] *= gain; audio[1][i] *= gain;
  }
}

/** Stereo room built from comb and all-pass filters, blended under the dry sound. Works in place. */
function addSpace(audio: Stereo, space: Space): void {
  if (space === 'none') return;
  const { feedback, wet, damp } = space === 'room'
    ? { feedback: 0.74, wet: 0.1, damp: 0.45 }
    : { feedback: 0.86, wet: 0.13, damp: 0.35 };
  const length = audio[0].length;
  const preDelay = Math.round(SAMPLE_RATE * (space === 'room' ? 0.012 : 0.028));
  const send = new Float32Array(length);
  for (let i = preDelay; i < length; i += 1) send[i] = (audio[0][i - preDelay] + audio[1][i - preDelay]) / 2;
  biquad(send, highpass(220));
  for (let side = 0; side < 2; side += 1) {
    const spread = side * 25;
    const combs = [1215, 1293, 1390, 1476, 1548, 1623, 1695, 1760].map((size) => ({ line: new Float32Array(size + spread), at: 0, low: 0 }));
    const diffusers = [605, 480, 371, 245].map((size) => ({ line: new Float32Array(size + spread), at: 0 }));
    const channel = audio[side];
    for (let i = 0; i < length; i += 1) {
      let sum = 0;
      for (const comb of combs) {
        const delayed = comb.line[comb.at];
        comb.low = delayed + (comb.low - delayed) * damp;
        comb.line[comb.at] = send[i] + comb.low * feedback;
        comb.at = comb.at + 1 === comb.line.length ? 0 : comb.at + 1;
        sum += delayed;
      }
      sum /= 4;
      for (const diffuser of diffusers) {
        const delayed = diffuser.line[diffuser.at];
        diffuser.line[diffuser.at] = sum + delayed * 0.5;
        diffuser.at = diffuser.at + 1 === diffuser.line.length ? 0 : diffuser.at + 1;
        sum = delayed - sum * 0.5;
      }
      channel[i] += sum * wet;
    }
  }
}

/** Brings the track to streaming loudness without clipping. Works in place. */
export function finish(audio: Stereo, source: Source): number {
  const loudness = integratedLoudness(audio);
  if (!Number.isFinite(loudness)) return loudness;
  const headroom = -1 - 20 * Math.log10(Math.max(truePeak(audio), 1e-6));
  const gain = dbToGain(Math.min(TARGET_LUFS[source] - loudness, headroom + 7));
  for (const channel of audio) for (let i = 0; i < channel.length; i += 1) channel[i] *= gain;
  limit(audio, CEILING);
  return integratedLoudness(audio);
}

/** Cleans one recording. The input is not modified. */
export function enhance(input: Stereo, options: EnhanceOptions, progress: Progress = () => {}): { audio: Stereo; report: EnhanceReport } {
  const beforeLufs = integratedLoudness(input);
  if (!Number.isFinite(beforeLufs)) throw new Error('silent');
  const source: Stereo = [input[0].slice(), input[1].slice()];
  if (options.source === 'voice') {
    // A solo voice belongs in the centre, and phones often record one side only.
    for (let i = 0; i < source[0].length; i += 1) {
      const centre = (source[0][i] + source[1][i]) / 2;
      source[0][i] = centre; source[1][i] = centre;
    }
  }
  const cutoff = { voice: 80, instrument: 40, mix: 30 }[options.source];
  for (const channel of source) biquad(channel, highpass(cutoff));
  progress(0.03);
  const { audio, reduction } = spectralPass(source, options, progress);
  compress(audio, options.source, options.strength);
  progress(0.8);
  addSpace(audio, options.space);
  progress(0.9);
  const afterLufs = finish(audio, options.source);
  progress(1);
  return { audio, report: { noiseReductionDb: Math.round(reduction), beforeLufs, afterLufs } };
}

/** Mixes an enhanced voice over an enhanced backing track. */
export function mixVoiceAndMusic(voice: Stereo, music: Stereo, settings: { voiceDb: number; offsetMs: number }): Stereo {
  const shift = Math.round((settings.offsetMs / 1000) * SAMPLE_RATE);
  const length = Math.max(music[0].length, voice[0].length + Math.max(0, shift));
  // Match loudness first, so 0 dB always means the same balance.
  const balance = integratedLoudness(music) - integratedLoudness(voice) + 1.5;
  const gain = dbToGain((Number.isFinite(balance) ? balance : 0) + settings.voiceDb);
  const out: Stereo = [new Float32Array(length), new Float32Array(length)];
  for (let side = 0; side < 2; side += 1) {
    out[side].set(music[side]);
    const from = Math.max(0, -shift);
    for (let i = from; i < voice[side].length && i + shift < length; i += 1) out[side][i + shift] += voice[side][i] * gain;
  }
  finish(out, 'mix');
  return out;
}
