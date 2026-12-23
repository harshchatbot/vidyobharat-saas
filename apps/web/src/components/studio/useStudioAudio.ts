'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { SAMPLE_RATE, dbToGain, type Stereo } from '@/lib/audio/dsp';
import type { Parts } from '@/lib/audio/karaoke';
import type { KaraokeReply } from '@/lib/audio/karaoke.worker';
import type { RestoreReply } from '@/lib/audio/restore.worker';
import type { WorkerReply, WorkerRequest } from '@/lib/audio/worker';

export const MAX_MINUTES = 6;
const MAX_BYTES = 120 * 1024 * 1024;

type RequestBody = WorkerRequest extends infer R ? (R extends WorkerRequest ? Omit<R, 'id'> : never) : never;
type FinalReply = Exclude<WorkerReply, { type: 'progress' | 'error' }>;

/** Decodes any audio the browser understands to 48 kHz stereo. Throws a message meant for the visitor. */
export async function decodeFile(file: File): Promise<Stereo> {
  if (file.size > MAX_BYTES) throw new Error('This file is over 120 MB. Export it as MP3 or M4A and try again.');
  let buffer: AudioBuffer;
  try {
    buffer = await new OfflineAudioContext(2, 1, SAMPLE_RATE).decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error('Your browser could not read this file. Try an MP3, M4A or WAV recording.');
  }
  if (buffer.duration > MAX_MINUTES * 60) throw new Error(`This recording is longer than ${MAX_MINUTES} minutes. Trim it and try again.`);
  if (buffer.duration < 1) throw new Error('This recording is shorter than one second. Choose a longer one.');
  const left = buffer.getChannelData(0).slice();
  return [left, buffer.numberOfChannels > 1 ? buffer.getChannelData(1).slice() : left.slice()];
}

export function peaks(audio: Stereo, count: number): number[] {
  const size = audio[0].length / count;
  return Array.from({ length: count }, (_, index) => {
    let peak = 0;
    const end = Math.min(audio[0].length, Math.floor((index + 1) * size));
    for (let i = Math.floor(index * size); i < end; i += 7) peak = Math.max(peak, Math.abs(audio[0][i]), Math.abs(audio[1][i]));
    return peak;
  });
}

export function useAudioWorker() {
  const worker = useRef<Worker | null>(null);
  const nextId = useRef(0);
  const cancel = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    worker.current?.terminate();
    worker.current = null;
    cancel.current?.();
    cancel.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const run = useCallback((request: RequestBody, onProgress?: (fraction: number) => void) => new Promise<FinalReply>((resolve, reject) => {
    worker.current ??= new Worker(new URL('../../lib/audio/worker.ts', import.meta.url));
    const active = worker.current;
    const id = (nextId.current += 1);
    const settle = (finish: () => void) => {
      active.removeEventListener('message', onMessage);
      active.removeEventListener('error', onError);
      cancel.current = null;
      finish();
    };
    const onMessage = ({ data }: MessageEvent<WorkerReply>) => {
      if (data.id !== id) return;
      if (data.type === 'progress') onProgress?.(data.fraction);
      else if (data.type === 'error') settle(() => reject(new Error(data.reason)));
      else settle(() => resolve(data));
    };
    const onError = () => settle(() => { worker.current = null; reject(new Error('worker')); });
    active.addEventListener('message', onMessage);
    active.addEventListener('error', onError);
    cancel.current = () => settle(() => reject(new Error('cancelled')));
    active.postMessage({ ...request, id });
  }), []);

  return { run, stop };
}

/** Runs a voice through the singing AI. The model is downloaded on first use and kept until the page closes. */
export function useSingingAi() {
  const worker = useRef<Worker | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  const stop = useCallback(() => {
    if (!cancel.current) return;
    worker.current?.terminate();
    worker.current = null;
    cancel.current();
    cancel.current = null;
  }, []);
  useEffect(() => () => { stop(); worker.current?.terminate(); }, [stop]);

  const restore = useCallback((voice: Stereo, onStep: (step: 'download' | 'progress', fraction: number) => void) => new Promise<Stereo>((resolve, reject) => {
    worker.current ??= new Worker(new URL('../../lib/audio/restore.worker.ts', import.meta.url));
    const active = worker.current;
    const fail = (reason: string) => { cancel.current = null; worker.current?.terminate(); worker.current = null; reject(new Error(reason)); };
    cancel.current = () => reject(new Error('cancelled'));
    active.onerror = () => fail('worker');
    active.onmessage = ({ data }: MessageEvent<RestoreReply>) => {
      if (data.type === 'error') fail(data.reason);
      else if (data.type === 'voice') { cancel.current = null; resolve([data.voice, data.voice.slice()]); }
      else onStep(data.type, data.fraction);
    };
    const mono = voice[0].map((sample, i) => (sample + voice[1][i]) / 2);
    active.postMessage(mono, [mono.buffer]);
  }), []);

  return { restore, stop };
}

/** Splits a song into its parts. The worker lives only as long as one song, as it holds a lot of memory. */
export function useKaraokeAi() {
  const live = useRef<{ worker: Worker; reject: (reason: Error) => void } | null>(null);
  const stop = useCallback(() => {
    live.current?.worker.terminate();
    live.current?.reject(new Error('cancelled'));
    live.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const separate = useCallback((song: Stereo, onStep: (step: 'download' | 'progress', fraction: number) => void) => new Promise<Parts>((resolve, reject) => {
    stop();
    const worker = new Worker(new URL('../../lib/audio/karaoke.worker.ts', import.meta.url));
    live.current = { worker, reject };
    const end = () => { worker.terminate(); if (live.current?.worker === worker) live.current = null; };
    worker.onerror = () => { end(); reject(new Error('worker')); };
    worker.onmessage = ({ data }: MessageEvent<KaraokeReply>) => {
      if (data.type === 'error') { end(); reject(new Error(data.reason)); }
      else if (data.type === 'done') { end(); resolve(data.parts); }
      else onStep(data.type, data.fraction);
    };
    worker.postMessage(song);
  }), [stop]);

  return { separate, stop };
}

export type Version = 'original' | 'enhanced';

/** Plays both versions in step, so switching never skips or restarts. */
export function useComparePlayer(original: Stereo | null, enhanced: Stereo | null, originalGainDb: number) {
  const context = useRef<AudioContext | null>(null);
  const meter = useRef<{ node: AnalyserNode; bins: Uint8Array<ArrayBuffer> } | null>(null);
  const live = useRef<{ sources: AudioBufferSourceNode[]; gains: Record<Version, GainNode>; startedAt: number } | null>(null);
  const position = useRef(0);
  const versionRef = useRef<Version>('enhanced');
  const [version, setVersionState] = useState<Version>('enhanced');
  const [playing, setPlaying] = useState(false);
  const duration = enhanced ? enhanced[0].length / SAMPLE_RATE : 0;

  const now = useCallback(() => {
    if (!live.current || !context.current) return position.current;
    return Math.min(duration, position.current + Math.max(0, context.current.currentTime - live.current.startedAt));
  }, [duration]);

  const halt = useCallback(() => {
    if (!live.current) return;
    position.current = now();
    for (const source of live.current.sources) { source.onended = null; source.stop(); source.disconnect(); }
    live.current = null;
    setPlaying(false);
  }, [now]);

  const play = useCallback(async (from?: number) => {
    if (!original || !enhanced) return;
    halt();
    context.current ??= new AudioContext();
    const audio = context.current;
    if (!meter.current) {
      const node = audio.createAnalyser();
      node.fftSize = 512; node.smoothingTimeConstant = 0.72;
      node.connect(audio.destination);
      meter.current = { node, bins: new Uint8Array(node.frequencyBinCount) };
    }
    const output = meter.current.node;
    if (audio.state === 'suspended') await audio.resume();
    if (from !== undefined) position.current = from;
    if (position.current >= duration - 0.05) position.current = 0;
    const startedAt = audio.currentTime + 0.03;
    const sources: AudioBufferSourceNode[] = [];
    const gains = {} as Record<Version, GainNode>;
    for (const [name, data] of [['original', original], ['enhanced', enhanced]] as const) {
      const buffer = audio.createBuffer(2, data[0].length, SAMPLE_RATE);
      buffer.copyToChannel(data[0] as Float32Array<ArrayBuffer>, 0);
      buffer.copyToChannel(data[1] as Float32Array<ArrayBuffer>, 1);
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = versionRef.current === name ? (name === 'original' ? dbToGain(originalGainDb) : 1) : 0;
      source.connect(gain).connect(output);
      source.start(startedAt, Math.min(position.current, buffer.duration));
      sources.push(source);
      gains[name] = gain;
    }
    sources[1].onended = () => { live.current = null; position.current = 0; setPlaying(false); };
    live.current = { sources, gains, startedAt };
    setPlaying(true);
  }, [original, enhanced, duration, halt, originalGainDb]);

  const setVersion = useCallback((next: Version) => {
    versionRef.current = next;
    setVersionState(next);
    if (!live.current || !context.current) return;
    const at = context.current.currentTime;
    live.current.gains.original.gain.setTargetAtTime(next === 'original' ? dbToGain(originalGainDb) : 0, at, 0.012);
    live.current.gains.enhanced.gain.setTargetAtTime(next === 'enhanced' ? 1 : 0, at, 0.012);
  }, [originalGainDb]);

  const seek = useCallback((seconds: number) => {
    if (live.current) void play(seconds);
    else position.current = seconds;
  }, [play]);

  /** How loud each part of the sound is right now, low notes first, 0 to 255. */
  const levels = useCallback(() => {
    if (!meter.current || !live.current) return null;
    meter.current.node.getByteFrequencyData(meter.current.bins);
    return meter.current.bins;
  }, []);

  // New audio stops playback but keeps the place in the song.
  useEffect(() => () => halt(), [enhanced, halt]);
  useEffect(() => () => { void context.current?.close(); context.current = null; meter.current = null; }, []);

  return { version, setVersion, playing, play, pause: halt, seek, now, levels, duration };
}
