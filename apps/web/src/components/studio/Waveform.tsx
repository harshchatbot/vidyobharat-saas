'use client';

import { useEffect, useRef } from 'react';

type Props = {
  original: number[];
  enhanced: number[] | null;
  /** 0 to 1 while enhancing; the finished sound is drawn over the raw one as it completes. */
  progress: number;
  showing: 'original' | 'enhanced';
  /** Current place, 0 to 1. Read every frame while playing. */
  place: () => number;
  playing: boolean;
  /** Live sound while playing, or null. */
  levels: () => Uint8Array | null;
  /** Before a file is added: a wave that drifts and follows the pointer. */
  idle: boolean;
};

const RAW = '#a99bd6';
const LIT = '#ffda66';
const NOTE_COLORS = ['#f7b4cb', '#b8e6d4', '#c9b9ff', '#ffda66'];
type Note = { x: number; y: number; vx: number; vy: number; age: number; glyph: string; color: string; size: number };

export function Waveform({ original, enhanced, progress, showing, place, playing, levels, idle }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvas.current;
    const paint = node?.getContext('2d');
    if (!node || !paint) return undefined;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const moving = !still && (playing || idle);
    const tallest = Math.max(...original, 0.02);
    const root = document.documentElement;
    let notes: Note[] = [];
    let frame = 0; let visible = true; let before = 0; let lastNote = 0; let average = 0;
    let pointer = -1; let pull = 0;

    const bar = (x: number, size: number, height: number, color: string, alpha: number) => {
      const tall = Math.min(height - 4, Math.max(3, size * (height - 8)));
      paint.globalAlpha = alpha; paint.fillStyle = color;
      paint.beginPath(); paint.roundRect(x, (height - tall) / 2, 3, tall, 1.5); paint.fill();
    };

    const draw = (time: number) => {
      const passed = Math.min(0.05, (time - before) / 1000 || 0); before = time;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = node.clientWidth; const height = node.clientHeight;
      if (node.width !== Math.round(width * ratio)) node.width = Math.round(width * ratio);
      if (node.height !== Math.round(height * ratio)) node.height = Math.round(height * ratio);
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint.clearRect(0, 0, width, height);
      const step = 5; const count = Math.floor(width / step);
      const at = place();
      const sound = moving && playing ? levels() : null;
      let loud = 0;
      if (sound) { for (let i = 1; i < 60; i += 1) loud += sound[i]; loud /= 59 * 255; }
      pull += ((pointer >= 0 ? 1 : 0) - pull) * Math.min(1, passed * 8);

      for (let i = 0; i < count; i += 1) {
        const where = i / count;
        if (idle) {
          const t = still ? 0 : time / 1000;
          const swell = 0.12 + 0.3 * Math.abs(Math.sin(where * 9 + t * 0.9) * Math.sin(where * 23 - t * 1.7) * Math.cos(where * 3.1 + t * 0.35));
          const near = pull * Math.exp(-(((i * step - pointer) / 70) ** 2));
          bar(i * step, swell + near * (0.35 + 0.2 * Math.sin(i * 0.9 + t * 9)), height, near > 0.25 ? LIT : RAW, 0.5 + near * 0.5);
          continue;
        }
        const pick = (values: number[]) => values[Math.floor(where * values.length)] ?? 0;
        const raw = (pick(original) / tallest) * 0.72;
        const finished = enhanced ? pick(enhanced) : raw * 1.25;
        const lit = enhanced ? showing === 'enhanced' : where < progress;
        const heard = !enhanced || where <= at || at === 0;
        // Bars around the playhead dance to the sound being played.
        const away = (where - at) * width;
        const dance = sound ? (sound[2 + Math.floor(Math.abs(away) / step)] ?? 0) / 255 * Math.exp(-((away / 95) ** 2)) : 0;
        bar(i * step, Math.min(1, lit ? finished : raw) * (1 - dance * 0.35) + dance * 0.7, height, lit ? LIT : RAW, Math.max(dance, heard ? 1 : 0.5));
      }

      if (enhanced && at > 0) { paint.globalAlpha = 1; paint.fillStyle = '#ffffff'; paint.fillRect(at * width - 1, 0, 2, height); }
      if (sound) {
        // A note floats up whenever the singing rises above its recent level.
        if (loud > average * 1.12 && loud > 0.12 && time - lastNote > 260) {
          lastNote = time;
          const pickOne = <T,>(from: T[]) => from[Math.floor(Math.random() * from.length)];
          notes.push({ x: at * width, y: height * 0.45, vx: 18 + Math.random() * 46, vy: -(26 + Math.random() * 34), age: 0, glyph: pickOne(['♪', '♫', '♩']), color: pickOne(NOTE_COLORS), size: 18 + loud * 26 });
        }
        average += (loud - average) * 0.06;
        root.style.setProperty('--beat', loud.toFixed(3));
      }
      notes = notes.filter((note) => note.age < 1.8);
      for (const note of notes) {
        note.age += passed; note.x += note.vx * passed; note.y += note.vy * passed;
        paint.globalAlpha = Math.min(1, (1.8 - note.age) * 1.4); paint.fillStyle = note.color;
        paint.font = `700 ${note.size}px system-ui, sans-serif`;
        paint.fillText(note.glyph, note.x + Math.sin(note.age * 5) * 7, note.y);
      }
      paint.globalAlpha = 1;
      if (moving && visible) frame = requestAnimationFrame(draw);
    };

    const restart = () => { cancelAnimationFrame(frame); draw(performance.now()); };
    const resize = new ResizeObserver(restart);
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) restart(); });
    resize.observe(node); seen.observe(node);
    const area = node.closest('[data-stage]');
    const follow = (event: Event) => { pointer = (event as PointerEvent).clientX - node.getBoundingClientRect().left; };
    const leave = () => { pointer = -1; };
    if (idle && moving) { area?.addEventListener('pointermove', follow); area?.addEventListener('pointerleave', leave); }
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); seen.disconnect();
      area?.removeEventListener('pointermove', follow); area?.removeEventListener('pointerleave', leave);
      root.style.removeProperty('--beat');
    };
  }, [original, enhanced, progress, showing, place, playing, levels, idle]);

  return <canvas ref={canvas} aria-hidden="true" />;
}
