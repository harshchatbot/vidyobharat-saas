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
};

const RAW = '#a99bd6';
const LIT = '#ffda66';

export function Waveform({ original, enhanced, progress, showing, place, playing }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvas.current;
    const paint = node?.getContext('2d');
    if (!node || !paint) return undefined;
    let frame = 0;
    const draw = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = node.clientWidth; const height = node.clientHeight;
      if (node.width !== Math.round(width * ratio)) node.width = Math.round(width * ratio);
      if (node.height !== Math.round(height * ratio)) node.height = Math.round(height * ratio);
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint.clearRect(0, 0, width, height);
      const step = 5;
      const count = Math.floor(width / step);
      const at = place();
      const tallest = Math.max(...original, 0.02);
      const bar = (x: number, size: number, color: string, alpha: number) => {
        const tall = Math.max(3, size * (height - 8));
        paint.globalAlpha = alpha; paint.fillStyle = color;
        paint.beginPath(); paint.roundRect(x, (height - tall) / 2, 3, tall, 1.5); paint.fill();
      };
      for (let i = 0; i < count; i += 1) {
        const where = i / count;
        const pick = (values: number[]) => values[Math.floor(where * values.length)] ?? 0;
        const raw = (pick(original) / tallest) * 0.72;
        const finished = enhanced ? pick(enhanced) : raw * 1.25;
        const lit = enhanced ? showing === 'enhanced' : where < progress;
        const heard = !enhanced || where <= at || at === 0;
        if (lit) bar(i * step, Math.min(1, finished), LIT, heard ? 1 : 0.45);
        else bar(i * step, raw, RAW, heard ? 1 : 0.5);
      }
      paint.globalAlpha = 1;
      if (enhanced && at > 0) { paint.fillStyle = '#ffffff'; paint.fillRect(at * width - 1, 0, 2, height); }
      if (playing) frame = requestAnimationFrame(draw);
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(node);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [original, enhanced, progress, showing, place, playing]);

  return <canvas ref={canvas} aria-hidden="true" />;
}
