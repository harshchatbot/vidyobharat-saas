import { BINS, FRAMES, findParts, type Parts } from './karaoke.ts';
import { download, open } from './onnx.ts';
import type { Stereo } from './dsp.ts';

export type KaraokeReply =
  | { type: 'download'; fraction: number }
  | { type: 'progress'; fraction: number }
  | { type: 'done'; parts: Parts }
  | { type: 'error'; reason: string };

const reply = (message: KaraokeReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer);

// SCNet leans on recurrent layers, which run several times faster on the processor than through WebGPU.
const load = async () => open('wasm', await download('/ai/parts-v1.onnx', 22_510_084, (fraction) => reply({ type: 'download', fraction })));
let session: ReturnType<typeof load> | null = null;

self.onmessage = async ({ data }: MessageEvent<Stereo>) => {
  try {
    session ??= load();
    const { ort, model } = await session;
    const found = await findParts(data, async (block) => {
      const { parts } = await model.run({ mix: new ort.Tensor('float32', block, [1, 4, BINS, FRAMES]) });
      const answer = parts.data as Float32Array;
      if (!Number.isFinite(answer.reduce((sum, value) => sum + value, 0))) throw new Error('invalid');
      return answer;
    }, (fraction) => reply({ type: 'progress', fraction }));
    reply({ type: 'done', parts: found }, Object.values(found).flat().map((samples) => samples.buffer as ArrayBuffer));
  } catch (cause) {
    session = null;
    reply({ type: 'error', reason: cause instanceof Error ? cause.message : 'unknown' });
  }
};
