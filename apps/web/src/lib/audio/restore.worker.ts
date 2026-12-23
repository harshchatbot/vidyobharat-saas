import type * as Ort from 'onnxruntime-web';

import { BINS, FRAMES, restoreVoice } from './restore.ts';

export type RestoreReply =
  | { type: 'download'; fraction: number }
  | { type: 'progress'; fraction: number }
  | { type: 'voice'; voice: Float32Array<ArrayBuffer> }
  | { type: 'error'; reason: string };

const MODEL = '/ai/singing-v1.onnx';
const MODEL_BYTES = 21_829_194;
const reply = (message: RestoreReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer);

let session: Promise<{ ort: typeof Ort; model: Ort.InferenceSession }> | null = null;

async function download(): Promise<Uint8Array> {
  const response = await fetch(MODEL);
  if (!response.ok || !response.body) throw new Error('download');
  const bytes = new Uint8Array(MODEL_BYTES);
  let at = 0;
  const reader = response.body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    bytes.set(part.value, at);
    at += part.value.length;
    reply({ type: 'download', fraction: at / MODEL_BYTES });
  }
  if (at !== MODEL_BYTES) throw new Error('download');
  return bytes;
}

async function open(kind: 'webgpu' | 'wasm', bytes: Uint8Array) {
  const base = `${self.location.origin}/ai/runtime/`;
  const ort = await import(/* webpackIgnore: true */ `${base}ort.${kind}.min.mjs`) as typeof Ort;
  ort.env.wasm.wasmPaths = base;
  ort.env.wasm.numThreads = kind === 'wasm' && self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  return { ort, model: await ort.InferenceSession.create(bytes, { executionProviders: [kind] }) };
}

async function load() {
  const bytes = await download();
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
