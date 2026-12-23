// Serves the ONNX runtime from our own site, so nothing is loaded from a third party.
import { copyFileSync, mkdirSync } from 'node:fs';

const from = new URL('../node_modules/onnxruntime-web/dist/', import.meta.url);
const to = new URL('../public/ai/runtime/', import.meta.url);
mkdirSync(to, { recursive: true });
for (const file of [
  'ort.webgpu.min.mjs', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm',
  'ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm',
]) copyFileSync(new URL(file, from), new URL(file, to));
