import type * as Ort from 'onnxruntime-web';

/** Fetches a model of known size, reporting how much has arrived. */
export async function download(url: string, size: number, progress: (fraction: number) => void): Promise<Uint8Array> {
  const response = await fetch(url).catch(() => null);
  if (!response?.ok || !response.body) throw new Error('download');
  const bytes = new Uint8Array(size);
  let at = 0;
  const reader = response.body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    if (at + part.value.length > size) throw new Error('download');
    bytes.set(part.value, at);
    at += part.value.length;
    progress(at / size);
  }
  if (at !== size) throw new Error('download');
  return bytes;
}

/** Starts a model on the graphics chip or the processor, with the runtime served from this site. */
export async function open(kind: 'webgpu' | 'wasm', bytes: Uint8Array) {
  const base = `${self.location.origin}/ai/runtime/`;
  const ort = await import(/* webpackIgnore: true */ `${base}ort.${kind}.min.mjs`) as typeof Ort;
  ort.env.wasm.wasmPaths = base;
  ort.env.wasm.numThreads = kind === 'wasm' && self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  return { ort, model: await ort.InferenceSession.create(bytes, { executionProviders: [kind] }) };
}
