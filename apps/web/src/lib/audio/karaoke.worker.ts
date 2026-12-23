import { BINS, FRAMES, removeVoice } from './karaoke.ts';
import { download, open } from './onnx.ts';
import type { Stereo } from './dsp.ts';

export type KaraokeReply =
  | { type: 'download'; fraction: number }
  | { type: 'progress'; fraction: number }
  | { type: 'done'; audio: Stereo }
  | { type: 'error'; reason: string };

const reply = (message: KaraokeReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer);

// SCNet leans on recurrent layers, which run several times faster on the processor than through WebGPU.
const load = async () => open('wasm', await download('/ai/karaoke-v1.onnx', 22_510_316, (fraction) => reply({ type: 'download', fraction })));
let session: ReturnType<typeof load> | null = null;

self.onmessage = async ({ data }: MessageEvent<Stereo>) => {
  try {
    session ??= load();
    const { ort, model } = await session;
    const audio = await removeVoice(data, async (block) => {
      const { voice } = await model.run({ mix: new ort.Tensor('float32', block, [1, 4, BINS, FRAMES]) });
      return voice.data as Float32Array;
    }, (fraction) => reply({ type: 'progress', fraction }));
    if (!audio.every((channel) => channel.every(Number.isFinite))) throw new Error('invalid');
    reply({ type: 'done', audio }, audio.map((channel) => channel.buffer as ArrayBuffer));
  } catch (cause) {
    session = null;
    reply({ type: 'error', reason: cause instanceof Error ? cause.message : 'unknown' });
  }
};
