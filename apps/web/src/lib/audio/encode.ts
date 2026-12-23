import { SAMPLE_RATE, clamp, type Stereo } from './dsp.ts';

/** 24-bit stereo WAV. */
export function encodeWav(audio: Stereo): Blob {
  const frames = audio[0].length;
  const bytes = frames * 6;
  const view = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at: number, value: string) => { for (let i = 0; i < value.length; i += 1) view.setUint8(at + i, value.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, 36 + bytes, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, SAMPLE_RATE, true); view.setUint32(28, SAMPLE_RATE * 6, true);
  view.setUint16(32, 6, true); view.setUint16(34, 24, true);
  text(36, 'data'); view.setUint32(40, bytes, true);
  let at = 44;
  for (let i = 0; i < frames; i += 1) for (const channel of audio) {
    const value = Math.round(clamp(channel[i], -1, 1) * 8_388_607);
    view.setInt16(at, value & 0xffff, true);
    view.setInt8(at + 2, value >> 16);
    at += 3;
  }
  return new Blob([view.buffer as ArrayBuffer], { type: 'audio/wav' });
}

/** 192 kbps MP3. The LGPL encoder is loaded only when someone downloads an MP3. */
export async function encodeMp3(audio: Stereo): Promise<Blob> {
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const encoder = new Mp3Encoder(2, SAMPLE_RATE, 192);
  const parts: BlobPart[] = [];
  const chunk = 1152 * 20;
  for (let start = 0; start < audio[0].length; start += chunk) {
    const [left, right] = audio.map((channel) => Int16Array.from(channel.subarray(start, start + chunk), (sample) => Math.round(clamp(sample, -1, 1) * 32_767)));
    parts.push(new Uint8Array(encoder.encodeBuffer(left, right)));
  }
  parts.push(new Uint8Array(encoder.flush()));
  return new Blob(parts, { type: 'audio/mpeg' });
}
