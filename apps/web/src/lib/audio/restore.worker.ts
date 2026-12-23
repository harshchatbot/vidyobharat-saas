import { download, open } from './onnx.ts';
import { BINS, FRAMES, restoreVoice } from './restore.ts';

export type RestoreReply =
  | { type: 'download'; fraction: number }
  | { type: 'progress'; fraction: number }
  | { type: 'voice'; voice: Float32Array<ArrayBuffer> }
  | { type: 'error'; reason: string };

const MODEL = '/ai/singing-v1.onnx';
const MODEL_BYTES = 21_829_194;
const reply = (message: RestoreReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer);

let session: ReturnType<typeof open> | null = null;

async function load() {
  const bytes = await download(MODEL, MODEL_BYTES, (fraction) => reply({ type: 'download', fraction }));
  const { gpu } = navigator as unknown as { gpu?: { requestAdapter(): Promise<object | null> } };
  if (await gpu?.requestAdapter().catch(() => null)) {
    try { return await open('webgpu', bytes); } catch { /* This graphics chip cannot run it, so use the processor. */ }
  }
  return open('wasm', bytes);
}

self.onmessage = async ({ data }: MessageEvent<Float32Array>) => {
  try {
    session ??= load();
    const { ort, model } = await session;
    const voice = await restoreVoice(data, async (block) => {
      const spec = new ort.Tensor('float32', block, [1, BINS, FRAMES, 2]);
      const { out } = await model.run({ spec });
      const clean = await out.getData() as Float32Array;
      out.dispose();
      return clean;
    }, (fraction) => reply({ type: 'progress', fraction }));
    if (!voice.every(Number.isFinite)) throw new Error('invalid');
    const result = voice as Float32Array<ArrayBuffer>;
    reply({ type: 'voice', voice: result }, [result.buffer]);
  } catch (cause) {
    session = null;
    reply({ type: 'error', reason: cause instanceof Error ? cause.message : 'unknown' });
  }
};
