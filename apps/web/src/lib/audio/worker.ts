import { integratedLoudness, type Stereo } from './dsp.ts';
import { encodeMp3, encodeWav } from './encode.ts';
import { enhance, mixVoiceAndMusic, type EnhanceReport, type Source, type Space, type Strength } from './enhance.ts';
import { mixParts, type Levels, type Parts } from './karaoke.ts';
import { changeScale } from './pitch.ts';

export type MixSettings = { voiceDb: number; offsetMs: number };
export type WorkerRequest = { id: number } & (
  | { type: 'enhance'; tracks: { audio: Stereo; source: Source }[]; strength: Strength; space: Space; mix: MixSettings }
  | { type: 'mix'; mix: MixSettings }
  | { type: 'scale'; audio: Stereo; semitones: number }
  | { type: 'parts'; song: Stereo; parts: Parts; levels: Levels; semitones: number }
  | { type: 'encode'; format: 'mp3' | 'wav' }
);
export type WorkerReply = { id: number } & (
  | { type: 'progress'; fraction: number }
  | { type: 'audio'; audio: Stereo; report: EnhanceReport | null }
  | { type: 'file'; blob: Blob }
  | { type: 'error'; reason: string }
);

let stems: Stereo[] = [];
let output: Stereo | null = null;

const reply = (message: WorkerReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer);

function sendAudio(id: number, audio: Stereo, report: EnhanceReport | null) {
  output = audio;
  const copy: Stereo = [audio[0].slice(), audio[1].slice()];
  reply({ id, type: 'audio', audio: copy, report }, [copy[0].buffer, copy[1].buffer]);
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  const { id } = request;
  try {
    if (request.type === 'enhance') {
      stems = [];
      output = null;
      const count = request.tracks.length;
      let report: EnhanceReport | null = null;
      const done: Stereo[] = [];
      for (const [index, track] of request.tracks.entries()) {
        const result = enhance(
          track.audio,
          // Room sound belongs on the voice; a backing track already has its own.
          { source: track.source, strength: request.strength, space: count > 1 && track.source !== 'voice' ? 'none' : request.space },
          (fraction) => reply({ id, type: 'progress', fraction: (index + fraction) / count }),
        );
        report ??= result.report;
        done.push(result.audio);
      }
      if (count > 1) stems = done;
      sendAudio(id, count > 1 ? mixVoiceAndMusic(done[0], done[1], request.mix) : done[0], report);
    } else if (request.type === 'mix') {
      sendAudio(id, mixVoiceAndMusic(stems[0], stems[1], request.mix), null);
    } else if (request.type === 'scale' || request.type === 'parts') {
      const song = request.type === 'scale' ? request.audio : mixParts(request.song, request.parts, request.levels);
      const beforeLufs = integratedLoudness(song);
      if (!Number.isFinite(beforeLufs)) throw new Error('silent');
      const audio = changeScale(song, request.semitones, (fraction) => reply({ id, type: 'progress', fraction }));
      sendAudio(id, audio, { noiseReductionDb: 0, beforeLufs, afterLufs: integratedLoudness(audio) });
    } else if (output) {
      reply({ id, type: 'file', blob: request.format === 'mp3' ? await encodeMp3(output) : encodeWav(output) });
    } else throw new Error('no-output');
  } catch (cause) {
    reply({ id, type: 'error', reason: cause instanceof Error ? cause.message : 'unknown' });
  }
};
