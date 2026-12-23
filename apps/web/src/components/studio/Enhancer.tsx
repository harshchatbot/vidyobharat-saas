'use client';

import { Download, Pause, Play, Plus, RotateCcw, Sparkles, ThumbsDown, ThumbsUp, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { GA_ID, track } from '@/lib/analytics';
import { SAMPLE_RATE, integratedLoudness, type Stereo } from '@/lib/audio/dsp';
import type { EnhanceReport, Source, Space, Strength } from '@/lib/audio/enhance';
import { MAX_MINUTES, decodeFile, peaks, useAudioWorker, useComparePlayer, useSingingAi } from './useStudioAudio';
import { Waveform } from './Waveform';
import styles from './studio.module.css';

export type Kind = Source | 'pair';
type Track = { name: string; audio: Stereo };
type Stage = 'choose' | 'reading' | 'working' | 'ai' | 'done';

const KINDS: { value: Kind; label: string }[] = [
  { value: 'voice', label: 'Singing or voice' },
  { value: 'instrument', label: 'Instrument' },
  { value: 'mix', label: 'Both in one file' },
  { value: 'pair', label: 'Two separate files' },
];
const PROMPT: Record<Kind, string> = {
  voice: 'Add your singing',
  instrument: 'Add your instrument recording',
  mix: 'Add your song',
  pair: 'Add your voice and your music',
};
const STEPS: [number, string][] = [[0.1, 'Listening for background noise'], [0.7, 'Cleaning and balancing the tone'], [0.9, 'Evening out loud and soft parts'], [1.01, 'Setting the final volume']];
const ACCEPT = 'audio/*,.mp3,.m4a,.wav,.aac,.ogg,.flac,.aif,.aiff,.mp4';
const FLAT = [0];

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const stem = (name: string) => name.replace(/\.[^.]+$/, '') || 'recording';

/** The untouched files as the visitor would hear them, for the before and after switch. */
function untouched(tracks: Track[], offsetMs: number): Stereo {
  if (tracks.length === 1) return tracks[0].audio;
  const shift = Math.round((offsetMs / 1000) * SAMPLE_RATE);
  const [voice, music] = [tracks[0].audio, tracks[1].audio];
  const length = Math.max(music[0].length, voice[0].length + Math.max(0, shift));
  return [0, 1].map((side) => {
    const out = new Float32Array(length);
    for (let i = 0; i < music[side].length; i += 1) out[i] = music[side][i] / 2;
    for (let i = Math.max(0, -shift); i < voice[side].length && i + shift < length; i += 1) out[i + shift] += voice[side][i] / 2;
    return out;
  }) as Stereo;
}

function Choice<Value extends string>({ label, value, options, onChange, disabled }: {
  label: string; value: Value; options: { value: Value; label: string }[]; onChange: (value: Value) => void; disabled?: boolean;
}) {
  return (
    <fieldset className={styles.choice} disabled={disabled}>
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <label key={option.value} data-on={option.value === value || undefined}>
            <input type="radio" name={label} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Enhancer({ initialKind = 'voice' }: { initialKind?: Kind }) {
  const [kind, setKind] = useState<Kind>(initialKind);
  const [stage, setStage] = useState<Stage>('choose');
  const [slots, setSlots] = useState<{ voice?: Track; music?: Track }>({});
  const [tracks, setTracks] = useState<Track[]>([]);
  const [strength, setStrength] = useState<Strength>('balanced');
  const [space, setSpace] = useState<Space>('room');
  const [voiceDb, setVoiceDb] = useState(0);
  const [offsetMs, setOffsetMs] = useState(0);
  const [result, setResult] = useState<{ audio: Stereo; report: EnhanceReport } | null>(null);
  const [progress, setProgress] = useState(0);
  const [restored, setRestored] = useState<Stereo | null>(null);
  const [aiStep, setAiStep] = useState<'download' | 'progress'>('download');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState<'mp3' | 'wav' | null>(null);
  const [rated, setRated] = useState(false);
  const [clockText, setClockText] = useState('0:00');
  const picker = useRef<HTMLInputElement>(null);
  const slot = useRef<'voice' | 'music'>('voice');
  const compared = useRef(false);
  const stageBox = useRef<HTMLDivElement>(null);
  const job = useRef(0);
  const { run, stop } = useAudioWorker();
  const ai = useSingingAi();

  const original = useMemo(() => (tracks.length ? untouched(tracks, offsetMs) : null), [tracks, offsetMs]);
  const originalGain = useMemo(() => {
    if (!original || !result) return 0;
    const peak = Math.max(...peaks(original, 400), 0.001);
    // Match volume so people compare sound quality, not loudness. Never push the original into clipping.
    return Math.min(result.report.afterLufs - integratedLoudness(original), -20 * Math.log10(peak));
  }, [original, result]);
  const player = useComparePlayer(original, result?.audio ?? null, originalGain);
  const rawPeaks = useMemo(() => (original ? peaks(original, 400) : FLAT), [original]);
  const newPeaks = useMemo(() => (result ? peaks(result.audio, 400) : null), [result]);
  const { now, duration, playing, levels } = player;
  const place = useCallback(() => (duration ? now() / duration : 0), [now, duration]);

  useEffect(() => {
    if (!playing) { setClockText(clock(now())); return undefined; }
    const timer = window.setInterval(() => setClockText(clock(now())), 250);
    return () => window.clearInterval(timer);
  }, [playing, now, result]);

  async function process(list: Track[], options: { strength: Strength; space: Space; kind: Kind; voice?: Stereo | null }) {
    const ticket = (job.current += 1);
    stop();
    setStage('working'); setError(''); setProgress(0);
    const began = performance.now();
    try {
      const sources: Source[] = options.kind === 'pair' ? ['voice', 'mix'] : [options.kind];
      const reply = await run({
        type: 'enhance', strength: options.strength, space: options.space, mix: { voiceDb, offsetMs },
        tracks: list.map((item, index) => ({ audio: index === 0 && options.voice ? options.voice : item.audio, source: sources[index] })),
      }, (fraction) => { if (ticket === job.current) setProgress(fraction); });
      if (ticket !== job.current || reply.type !== 'audio' || !reply.report) return;
      const report = list.length > 1 ? { ...reply.report, afterLufs: integratedLoudness(reply.audio) } : reply.report;
      setResult({ audio: reply.audio, report });
      setStage('done');
      track('enhance_done', { source: options.kind, strength: options.strength, space: options.space, seconds: Math.round((performance.now() - began) / 1000) });
    } catch (cause) {
      if (ticket !== job.current) return;
      const reason = cause instanceof Error ? cause.message : 'unknown';
      track('enhance_failed', { source: options.kind, reason: reason.slice(0, 40) });
      setError(reason === 'silent'
        ? 'This recording is silent. Check the file plays on your phone, then try again.'
        : 'Your device ran out of room for this recording. Close other tabs or try a shorter one.');
      setResult(null); setTracks([]); setSlots({}); setStage('choose');
    }
  }

  async function add(file: File | undefined) {
    if (!file) return;
    const target = slot.current;
    const ticket = (job.current += 1);
    setError(''); setStage('reading');
    try {
      const item: Track = { name: file.name, audio: await decodeFile(file) };
      if (ticket !== job.current) return;
      track('file_added', { source: kind, minutes: Math.ceil(item.audio[0].length / SAMPLE_RATE / 60) });
      if (kind === 'pair') {
        const next = { ...slots, [target]: item };
        setSlots(next);
        if (!next.voice || !next.music) { setStage('choose'); return; }
        setTracks([next.voice, next.music]);
        await process([next.voice, next.music], { strength, space, kind });
      } else {
        const room: Space = kind === 'voice' ? 'room' : 'none';
        setSpace(room);
        setTracks([item]);
        await process([item], { strength, space: room, kind });
      }
    } catch (cause) {
      if (ticket !== job.current) return;
      const message = cause instanceof Error ? cause.message : 'This file could not be opened.';
      track('file_rejected', { reason: message.slice(0, 60) });
      setError(message); setStage('choose');
    }
  }

  async function cleanWithAi() {
    const ticket = (job.current += 1);
    // The button sits below the waveform, so bring the progress back into view.
    stageBox.current?.scrollIntoView({ block: 'center' });
    player.pause(); setStage('ai'); setAiStep('download'); setProgress(0); setError('');
    const began = performance.now();
    try {
      const voice = await ai.restore(tracks[0].audio, (step, fraction) => {
        if (ticket === job.current) { setAiStep(step); setProgress(fraction); }
      });
      if (ticket !== job.current) return;
      setRestored(voice);
      track('ai_done', { source: kind, seconds: Math.round((performance.now() - began) / 1000) });
      player.setVersion('enhanced');
      await process(tracks, { strength, space, kind, voice });
    } catch (cause) {
      if (ticket !== job.current) return;
      const reason = cause instanceof Error ? cause.message : 'unknown';
      track('ai_failed', { source: kind, reason: reason.slice(0, 40) });
      setError(reason === 'download'
        ? 'The singing AI could not be downloaded. Check your connection and try again.'
        : 'The singing AI could not run on this device. Your enhanced version is still ready to download.');
      setStage('done');
    }
  }

  function cancel() {
    if (stage !== 'ai') { reset(); return; }
    job.current += 1;
    ai.stop();
    setStage('done');
  }

  async function remix(next: { voiceDb: number; offsetMs: number }) {
    if (tracks.length < 2 || !result) return;
    const ticket = (job.current += 1);
    try {
      const reply = await run({ type: 'mix', mix: next });
      if (ticket === job.current && reply.type === 'audio') setResult({ audio: reply.audio, report: { ...result.report, afterLufs: integratedLoudness(reply.audio) } });
    } catch { if (ticket === job.current) setError('The mix could not be updated. Move the slider again.'); }
  }

  async function save(format: 'mp3' | 'wav') {
    setSaving(format); setError('');
    try {
      const reply = await run({ type: 'encode', format });
      if (reply.type !== 'file') return;
      const url = URL.createObjectURL(reply.blob);
      const link = document.createElement('a');
      link.href = url; link.download = `${stem(tracks[0].name)}-enhanced.${format}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      track('download', { source: kind, format });
    } catch { setError('The file could not be saved. Try the other format.'); } finally { setSaving(null); }
  }

  function reset() {
    job.current += 1;
    player.pause(); player.seek(0); player.setVersion('enhanced'); stop(); ai.stop(); setRestored(null);
    setStage('choose'); setTracks([]); setSlots({}); setResult(null); setError(''); setVoiceDb(0); setOffsetMs(0); setSpace('room'); setRated(false);
    compared.current = false;
  }

  function pick(target: 'voice' | 'music') { slot.current = target; picker.current?.click(); }
  const busy = stage === 'reading' || stage === 'working' || stage === 'ai';
  const canUseAi = kind === 'voice' || kind === 'pair';
  const percent = Math.round(progress * 100);
  const step = STEPS.find(([until]) => progress < until)?.[1] ?? STEPS[3][1];

  return (
    <section className={styles.tool} aria-label="Audio enhancer" id="enhance">
      {stage === 'choose' ? (
        <Choice label="What did you record?" value={kind} options={KINDS} onChange={(value) => { setKind(value); setSlots({}); setError(''); }} />
      ) : null}

      <div
        ref={stageBox}
        className={styles.stage}
        data-stage={stage}
        data-dragging={dragging || undefined}
        onDragOver={(event) => { if (stage === 'choose') { event.preventDefault(); setDragging(true); } }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault(); setDragging(false);
          if (stage !== 'choose') return;
          slot.current = slots.voice ? 'music' : 'voice';
          void add(event.dataTransfer.files[0]);
        }}
      >
        <div className={styles.wave}>
          <Waveform original={rawPeaks} enhanced={stage === 'ai' ? null : newPeaks} progress={stage === 'working' || (stage === 'ai' && aiStep === 'progress') ? progress : 0} showing={player.version} place={place} playing={playing} levels={levels} idle={stage === 'choose' || stage === 'reading'} />
          {stage === 'done' ? (
            <input
              className={styles.seek} type="range" min={0} max={duration} step={0.1} aria-label="Position in the recording"
              value={Math.min(now(), duration)} onChange={(event) => { player.seek(Number(event.target.value)); setClockText(clock(Number(event.target.value))); }}
            />
          ) : null}
        </div>

        {stage === 'choose' ? (
          <div className={styles.drop}>
            <p className={styles.dropTitle}>{PROMPT[kind]}</p>
            {kind === 'pair' ? (
              <div className={styles.pair}>
                {(['voice', 'music'] as const).map((name) => (
                  <button key={name} type="button" className={slots[name] ? styles.filled : styles.primary} onClick={() => pick(name)}>
                    {slots[name] ? null : <Plus size={18} aria-hidden="true" />}
                    <span>{slots[name]?.name ?? (name === 'voice' ? 'Choose voice file' : 'Choose music file')}</span>
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" className={styles.primary} onClick={() => pick('voice')}><Upload size={18} aria-hidden="true" /> Choose a recording</button>
            )}
            <p className={styles.hint}>MP3, M4A or WAV, up to {MAX_MINUTES} minutes. It stays on your device.</p>
          </div>
        ) : null}

        {busy ? (
          <div className={styles.working}>
            <p role="status">{stage === 'reading' ? 'Opening your recording' : stage === 'working' ? step : aiStep === 'progress' ? `The AI is cleaning your voice, ${percent}%` : progress < 1 ? `Getting the singing AI ready, ${percent}%` : 'Starting the singing AI'}</p>
            {stage !== 'reading' ? <progress value={progress} max={1} aria-label="Enhancing" /> : null}
            <button type="button" className={styles.quiet} onClick={cancel}><X size={16} aria-hidden="true" /> Cancel</button>
          </div>
        ) : null}

        {stage === 'done' && result ? (
          <div className={styles.player}>
            <button type="button" className={styles.play} onClick={() => (playing ? player.pause() : void player.play())} aria-label={playing ? 'Pause' : 'Play'}>
              {playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
            </button>
            <span className={styles.time}>{clockText} / {clock(duration)}</span>
            <div className={styles.versions} role="group" aria-label="Compare">
              {(['original', 'enhanced'] as const).map((name) => (
                <button key={name} type="button" aria-pressed={player.version === name} onClick={() => {
                  player.setVersion(name);
                  if (!compared.current) { compared.current = true; track('compare_used', { source: kind }); }
                }}>{name === 'original' ? 'Original' : 'Enhanced'}</button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <input ref={picker} type="file" accept={ACCEPT} hidden data-testid="picker" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; void add(file); }} />
      {error ? <p className={styles.error} role="alert">{error}</p> : null}

      {stage === 'done' && result ? (
        <div className={styles.after}>
          <div className={styles.save}>
            <button type="button" className={styles.primary} disabled={saving !== null} onClick={() => void save('mp3')}><Download size={18} aria-hidden="true" /> {saving === 'mp3' ? 'Preparing MP3' : 'Download MP3'}</button>
            <button type="button" className={styles.secondary} disabled={saving !== null} onClick={() => void save('wav')}>{saving === 'wav' ? 'Preparing WAV' : 'Download WAV'}</button>
            <button type="button" className={styles.link} onClick={reset}><RotateCcw size={16} aria-hidden="true" /> Enhance another</button>
          </div>
          {canUseAi ? (
            <div className={styles.ai} data-on={restored ? true : undefined}>
              <Sparkles size={26} aria-hidden="true" />
              {restored ? <p><strong>Cleaned with singing AI.</strong> Switch between Original and Enhanced to hear it.</p> : (
                <>
                  <p><strong>Want it cleaner?</strong> Our singing AI removes noise, clicks and room echo, and keeps only the voice. The first use downloads about 30 MB, so Wi-Fi is best.</p>
                  <button type="button" className={styles.secondary} onClick={() => void cleanWithAi()}>Clean with AI</button>
                </>
              )}
            </div>
          ) : null}
          <p className={styles.report}>
            {restored ? 'The AI kept your voice and removed the sound around it. ' : result.report.noiseReductionDb >= 3
              ? `Steady background noise is up to ${result.report.noiseReductionDb} dB quieter. `
              : 'There were no clear pauses to learn the noise from, so noise was left alone. '}
            Volume is set for streaming apps. Both versions play at a similar volume so you can compare the sound fairly.
          </p>
          <div className={styles.controls}>
            <Choice label="Clean-up" value={strength} options={[{ value: 'light', label: 'Light' }, { value: 'balanced', label: 'Balanced' }, { value: 'strong', label: 'Strong' }]}
              onChange={(value) => { setStrength(value); setResult(null); void process(tracks, { strength: value, space, kind, voice: restored }); }} />
            <Choice label="Echo" value={space} options={[{ value: 'none', label: 'None' }, { value: 'room', label: 'Room' }, { value: 'hall', label: 'Hall' }]}
              onChange={(value) => { setSpace(value); setResult(null); void process(tracks, { strength, space: value, kind, voice: restored }); }} />
            {tracks.length > 1 ? (
              <>
                <div className={styles.slider}><span><label htmlFor="voice-volume">Voice volume</label> <output htmlFor="voice-volume">{voiceDb > 0 ? '+' : ''}{voiceDb} dB</output></span>
                  <input id="voice-volume" type="range" min={-8} max={8} step={1} value={voiceDb} onChange={(event) => setVoiceDb(Number(event.target.value))} onPointerUp={() => void remix({ voiceDb, offsetMs })} onKeyUp={() => void remix({ voiceDb, offsetMs })} /></div>
                <div className={styles.slider}><span><label htmlFor="voice-timing">Voice timing</label> <output htmlFor="voice-timing">{offsetMs === 0 ? 'as recorded' : `${Math.abs(offsetMs)} ms ${offsetMs > 0 ? 'later' : 'earlier'}`}</output></span>
                  <input id="voice-timing" type="range" min={-1000} max={1000} step={10} value={offsetMs} onChange={(event) => setOffsetMs(Number(event.target.value))} onPointerUp={() => void remix({ voiceDb, offsetMs })} onKeyUp={() => void remix({ voiceDb, offsetMs })} /></div>
              </>
            ) : null}
          </div>
          {GA_ID ? (
            <div className={styles.rating}>
              {rated ? <span role="status">Thanks, that helps us tune it.</span> : (
                <>
                  <span>Does it sound better?</span>
                  <button type="button" aria-label="Yes, it sounds better" onClick={() => { setRated(true); track('result_rating', { source: kind, better: 'yes' }); }}><ThumbsUp size={18} /></button>
                  <button type="button" aria-label="No, it does not sound better" onClick={() => { setRated(true); track('result_rating', { source: kind, better: 'no' }); }}><ThumbsDown size={18} /></button>
                </>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
