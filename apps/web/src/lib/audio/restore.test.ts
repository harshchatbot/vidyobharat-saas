import assert from 'node:assert/strict';
import test from 'node:test';

import { SAMPLE_RATE, biquad, highpass } from './dsp.ts';
import { restoreVoice } from './restore.ts';

test('splitting into blocks and joining again leaves the voice unchanged', async () => {
  const input = Float32Array.from({ length: Math.round(SAMPLE_RATE * 19.3) }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 440 * i) / SAMPLE_RATE) * Math.sin(i / 9000));
  const seen: number[] = [];
  const output = await restoreVoice(input, async (block) => block, (fraction) => seen.push(fraction));
  assert.equal(output.length, input.length);
  const expected = input.slice();
  biquad(expected, highpass(60));
  let worst = 0;
  for (let i = 0; i < input.length; i += 1) worst = Math.max(worst, Math.abs(output[i] - expected[i]));
  assert.ok(worst < 1e-4, `${worst}`);
  assert.equal(seen.at(-1), 1);
});

test('silence stays silent', async () => {
  const output = await restoreVoice(new Float32Array(48_000), async (block) => block);
  assert.ok(output.every((sample) => sample === 0));
});
