import assert from 'node:assert/strict';
import test from 'node:test';

import { SAMPLE_RATE, type Stereo } from './dsp.ts';
import { BINS, FRAMES, removeVoice } from './karaoke.ts';

const tone = (hz: number, level: number) => Float32Array.from({ length: SAMPLE_RATE * 25 }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE));
const loud = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
const snr = (wanted: Float32Array, got: Float32Array) => 20 * Math.log10(loud(wanted) / loud(wanted.map((value, i) => value - got[i])));

test('the voice is subtracted in time, on both sides and across blocks', async () => {
  const bass = [tone(200, 0.2), tone(200, 0.1)]; const voice = [tone(3000, 0.1), tone(3000, 0.2)];
  const song = bass.map((channel, side) => channel.map((value, i) => value + voice[side][i])) as Stereo;
  let blocks = 0;
  // Stands in for the model: everything above 1 kHz is the voice. Its hard edge leaks a little, so 30 dB is a pass.
  const music = await removeVoice(song, async (mix) => {
    blocks += 1;
    return mix.map((value, i) => (Math.floor(i / FRAMES) % BINS > 93 ? value : 0));
  });
  assert.equal(blocks, 3);
  for (const side of [0, 1]) { assert.equal(music[side].length, song[side].length); assert.ok(snr(bass[side], music[side]) > 30, `side ${side}: ${snr(bass[side], music[side])}`); }
});

test('a song with no voice comes back unchanged', async () => {
  const song: Stereo = [tone(440, 0.3), tone(550, 0.3)];
  const music = await removeVoice(song, async (mix) => new Float32Array(mix.length));
  assert.deepEqual(music, song);
});

test('the model receives frames without a window function, as it was trained', async () => {
  const bin = 100;
  const song: Stereo = [tone((bin * 44_100) / 4096, 0.3), tone((bin * 44_100) / 4096, 0.3)];
  let spread = 1;
  await removeVoice(song, async (mix) => {
    const size = (k: number) => Math.hypot(mix[k * FRAMES + 200], mix[(BINS + k) * FRAMES + 200]);
    spread = Math.min(spread, size(bin + 1) / size(bin));
    return new Float32Array(mix.length);
  });
  assert.ok(spread < 0.02, `a window spreads a pure tone into the next bin: ${spread}`);
});
