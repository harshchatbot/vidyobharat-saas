import assert from 'node:assert/strict';
import test from 'node:test';

import { SAMPLE_RATE, type Stereo } from './dsp.ts';
import { BINS, FRAMES, findParts, mixParts } from './karaoke.ts';

const tone = (hz: number, level: number) => Float32Array.from({ length: SAMPLE_RATE * 25 }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE));
/** A tone exactly on one of the model's frequency bins. */
const onBin = (bin: number, level: number) => tone((bin * 44_100) / 4096, level);
const loud = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
const snr = (wanted: Float32Array, got: Float32Array) => 20 * Math.log10(loud(wanted) / loud(wanted.map((value, i) => value - got[i])));
const add = (...all: Float32Array[]) => all[0].map((_, i) => all.reduce((sum, samples) => sum + samples[i], 0));

/** Stands in for the model: drums below 300 Hz, bass to 1 kHz, other to 2.5 kHz, voice above. Used with tones that sit exactly on a bin, so nothing leaks between parts. */
const fake = async (mix: Float32Array) => {
  const out = new Float32Array(mix.length * 4);
  mix.forEach((value, i) => { const bin = Math.floor(i / FRAMES) % BINS; out[(bin < 28 ? 0 : bin < 93 ? 1 : bin < 232 ? 2 : 3) * mix.length + i] = value; });
  return out;
};

test('parts are found on both sides and across blocks, and can be mixed again', async () => {
  const drums = [onBin(14, 0.1), onBin(14, 0.05)]; const bass = [onBin(56, 0.1), onBin(56, 0.15)];
  const other = [onBin(158, 0.1), onBin(158, 0.05)]; const voice = [onBin(372, 0.1), onBin(372, 0.1)];
  const song = [0, 1].map((side) => add(drums[side], bass[side], other[side], voice[side])) as Stereo;
  let blocks = 0;
  const parts = await findParts(song, (mix) => { blocks += 1; return fake(mix); });
  assert.equal(blocks, 3);
  const check = (name: string, levels: [number, number, number, number], wanted: Float32Array[]) => {
    const [d, b, v, o] = levels;
    const mix = mixParts(song, parts, { drums: d, bass: b, voice: v, other: o });
    for (const side of [0, 1]) { assert.equal(mix[side].length, song[side].length); assert.ok(snr(wanted[side], mix[side]) > 40, `${name} ${side}: ${snr(wanted[side], mix[side])}`); }
  };
  const sides = (make: (side: number) => Float32Array) => [0, 1].map(make);
  check('karaoke', [1, 1, 0, 1], sides((s) => add(drums[s], bass[s], other[s])));
  check('only voice', [0, 0, 1, 0], voice);
  check('no drums', [0, 1, 1, 1], sides((s) => add(bass[s], other[s], voice[s])));
  check('only bass', [0, 1, 0, 0], bass);
  check('only other', [0, 0, 0, 1], other);
});

test('every part at full volume gives back the song', async () => {
  const song: Stereo = [tone(440, 0.3), tone(550, 0.3)];
  assert.deepEqual(mixParts(song, await findParts(song, fake), { drums: 1, bass: 1, voice: 1, other: 1 }), song);
});

test('the model receives frames without a window function, as it was trained', async () => {
  const bin = 100;
  const song: Stereo = [tone((bin * 44_100) / 4096, 0.3), tone((bin * 44_100) / 4096, 0.3)];
  let spread = 1;
  await findParts(song, async (mix) => {
    const size = (k: number) => Math.hypot(mix[k * FRAMES + 200], mix[(BINS + k) * FRAMES + 200]);
    spread = Math.min(spread, size(bin + 1) / size(bin));
    return fake(mix);
  });
  assert.ok(spread < 0.02, `a window spreads a pure tone into the next bin: ${spread}`);
});
