import assert from 'node:assert/strict';
import test from 'node:test';

import { SAMPLE_RATE, dbToGain, integratedLoudness, truePeak, type Stereo } from './dsp.ts';
import { encodeWav } from './encode.ts';
import { enhance, mixVoiceAndMusic } from './enhance.ts';

let seed = 1;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };

/** Sung-like harmonic notes with pauses, plus optional steady noise and drone. */
function singer({ seconds = 8, noise = 0, drone = 0, level = 0.12 } = {}): Stereo {
  const length = seconds * SAMPLE_RATE;
  const left = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const t = i / SAMPLE_RATE;
    const on = t % 2 < 1.4 ? Math.min(1, (t % 2) * 20, (1.4 - (t % 2)) * 10) : 0;
    let sample = 0;
    for (let h = 1; h <= 8; h += 1) sample += Math.sin(2 * Math.PI * 220 * h * t) / h;
    left[i] = sample * level * on + random() * noise + Math.sin(2 * Math.PI * 138.6 * t) * drone + Math.sin(2 * Math.PI * 831.6 * t) * drone * 0.5;
  }
  return [left, left.slice()];
}
const rmsDb = (samples: Float32Array, from: number, to: number) => {
  let sum = 0;
  for (let i = Math.round(from * SAMPLE_RATE); i < to * SAMPLE_RATE; i += 1) sum += samples[i] ** 2;
  return 10 * Math.log10(sum / ((to - from) * SAMPLE_RATE) + 1e-12);
};
const contrast = (audio: Stereo) => rmsDb(audio[0], 4.3, 5.2) - rmsDb(audio[0], 5.6, 5.95);
const tone = (samples: Float32Array, hz: number, from: number, to: number) => {
  let re = 0; let im = 0;
  for (let i = Math.round(from * SAMPLE_RATE); i < to * SAMPLE_RATE; i += 1) {
    re += samples[i] * Math.cos((2 * Math.PI * hz * i) / SAMPLE_RATE); im += samples[i] * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE);
  }
  return 20 * Math.log10(Math.hypot(re, im) / ((to - from) * SAMPLE_RATE) + 1e-12);
};

test('steady noise drops well below the singing', () => {
  const input = singer({ noise: 0.012 });
  const { audio, report } = enhance(input, { source: 'voice', strength: 'balanced', space: 'none' });
  assert.ok(contrast(audio) > contrast(input) + 5, `${contrast(input)} -> ${contrast(audio)}`);
  assert.ok(report.noiseReductionDb >= 10);
});

test('a tanpura-style drone survives noise reduction', () => {
  const input = singer({ noise: 0.004, drone: 0.02 });
  const { audio } = enhance(input, { source: 'mix', strength: 'strong', space: 'none' });
  const change = (hz: number) => tone(audio[0], hz, 5.55, 5.95) - tone(input[0], hz, 5.55, 5.95) - (integratedLoudness(audio) - integratedLoudness(input));
  assert.ok(change(138.6) > -4, `drone ${change(138.6)}`);
});

test('a quiet recording reaches streaming loudness without clipping', () => {
  const { audio, report } = enhance(singer({ level: 0.01 }), { source: 'voice', strength: 'balanced', space: 'room' });
  assert.ok(Math.abs(report.afterLufs + 14) < 1.5, `${report.afterLufs}`);
  assert.ok(truePeak(audio) <= dbToGain(-0.8), `${truePeak(audio)}`);
  assert.ok(audio[0].every(Number.isFinite));
});

test('timing and length do not change', () => {
  const input = singer();
  const { audio } = enhance(input, { source: 'voice', strength: 'light', space: 'none' });
  assert.equal(audio[0].length, input[0].length);
  assert.ok(rmsDb(audio[0], 1.6, 1.9) < rmsDb(audio[0], 2.1, 2.4) - 30);
});

test('silence is rejected and input is untouched', () => {
  const silent: Stereo = [new Float32Array(SAMPLE_RATE), new Float32Array(SAMPLE_RATE)];
  assert.throws(() => enhance(silent, { source: 'voice', strength: 'light', space: 'none' }), /silent/);
  const input = singer({ seconds: 2 }); const copy = input[0].slice();
  enhance(input, { source: 'mix', strength: 'strong', space: 'hall' });
  assert.deepEqual(input[0], copy);
});

test('voice offset moves the voice, and the mix never clips', () => {
  const voice = singer({ seconds: 2 });
  const music: Stereo = [new Float32Array(SAMPLE_RATE * 3).map((_, i) => Math.sin(i / 60) * 0.3), new Float32Array(SAMPLE_RATE * 3).map((_, i) => Math.sin(i / 60) * 0.3)];
  const late = mixVoiceAndMusic(voice, music, { voiceDb: 0, offsetMs: 500 });
  assert.equal(late[0].length, SAMPLE_RATE * 3);
  assert.ok(tone(late[0], 440, 0.05, 0.45) < tone(late[0], 440, 0.6, 1.0) - 20);
  assert.ok(truePeak(late) <= dbToGain(-0.8));
});

test('WAV files are 24-bit stereo at 48 kHz', async () => {
  const view = new DataView(await encodeWav([new Float32Array([1, -1]), new Float32Array([0.5, 0])]).arrayBuffer());
  assert.equal(view.byteLength, 44 + 12);
  assert.equal(view.getUint32(24, true), 48_000);
  assert.equal(view.getUint16(34, true), 24);
  assert.equal(view.getUint8(46), 0x7f);
  assert.equal(view.getInt8(52), -128);
});

test('gaps between sung lines get quieter relative to the singing, even in a clean recording', () => {
  const input = singer({ noise: 0.0015 });
  const { audio } = enhance(input, { source: 'voice', strength: 'balanced', space: 'none' });
  assert.ok(contrast(audio) > contrast(input) + 6, `${contrast(input)} -> ${contrast(audio)}`);
});
