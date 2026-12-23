import assert from 'node:assert/strict';
import test from 'node:test';

import { SAMPLE_RATE, type Stereo } from './dsp.ts';
import { changeScale } from './pitch.ts';

const strength = (samples: Float32Array, hz: number) => {
  let re = 0; let im = 0;
  for (let i = SAMPLE_RATE; i < 3 * SAMPLE_RATE; i += 1) { re += samples[i] * Math.cos((2 * Math.PI * hz * i) / SAMPLE_RATE); im += samples[i] * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE); }
  return Math.hypot(re, im) / SAMPLE_RATE;
};
/** A steady chord, louder on the left. */
const chord: Stereo = [0.3, 0.1].map((level) => Float32Array.from({ length: SAMPLE_RATE * 4 }, (_, i) => level * [220, 277.18, 329.63].reduce((sum, hz) => sum + Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE), 0) / 1.5)) as Stereo;

for (const semitones of [-5, -1, 2, 6]) {
  test(`every note of a chord moves ${semitones} semitones`, () => {
    const out = changeScale(chord, semitones);
    assert.equal(out[0].length, chord[0].length);
    for (const hz of [220, 277.18, 329.63]) {
      const moved = hz * 2 ** (semitones / 12);
      assert.ok(strength(out[0], moved) > 0.17, `${moved}: ${strength(out[0], moved)}`);
      const balance = strength(out[0], moved) / strength(out[1], moved);
      assert.ok(Math.abs(balance - 3) < 0.15, `balance ${balance}`);
    }
  });
}

test('drum hits stay sharp and in time', () => {
  const hits = new Float32Array(SAMPLE_RATE * 4);
  for (let beat = 1; beat < 8; beat += 1) for (let i = 0; i < 6000; i += 1) hits[beat * 24_000 + i] = 0.7 * Math.exp(-i / 900) * Math.sin(i * 0.09);
  const out = changeScale([hits, hits.slice()], 3)[0];
  for (let beat = 1; beat < 8; beat += 1) {
    const energy = (from: number, to: number) => { let sum = 0; for (let i = beat * 24_000 + from; i < beat * 24_000 + to; i += 1) sum += out[i] ** 2; return sum; };
    assert.ok(energy(-300, 2500) > 0.75 * energy(-3000, 6000), `beat ${beat}: ${energy(-300, 2500) / energy(-3000, 6000)}`);
  }
});
