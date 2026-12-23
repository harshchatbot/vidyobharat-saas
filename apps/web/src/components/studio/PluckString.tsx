'use client';

import { useEffect, useRef } from 'react';

import styles from './studio.module.css';

/** The line under the header is a sitar string: it rings when the pointer, a tap or a scroll crosses it. */
export function PluckString() {
  const line = useRef<SVGPathElement>(null);
  useEffect(() => {
    const path = line.current; const svg = path?.ownerSVGElement;
    if (!path || !svg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0; let start = 0; let size = 0; let at = 0.5; let lastY: number | null = null;
    const ring = (time: number) => {
      const t = Math.max(0, time - start) / 1000;
      const swing = size * Math.exp(-t * 2.6) * Math.cos(t * 62);
      const width = svg.clientWidth;
      path.setAttribute('d', `M0 14 Q${(width * at).toFixed(1)} ${(14 + swing * 2).toFixed(2)} ${width} 14`);
      if (t < 2) frame = requestAnimationFrame(ring); else path.setAttribute('d', `M0 14 H9999`);
    };
    const pluck = (x: number, strength: number) => {
      cancelAnimationFrame(frame);
      at = Math.min(0.95, Math.max(0.05, x / window.innerWidth)); size = Math.max(-11, Math.min(11, strength)); start = performance.now();
      frame = requestAnimationFrame(ring);
    };
    const move = (event: PointerEvent) => {
      const y = event.clientY - svg.getBoundingClientRect().top - 14;
      if (lastY !== null && Math.sign(y) !== Math.sign(lastY)) pluck(event.clientX, (y - lastY) * 0.7 + Math.sign(y - lastY) * 4);
      lastY = y;
    };
    const tap = (event: PointerEvent) => { if (Math.abs(event.clientY - svg.getBoundingClientRect().top - 14) < 40) pluck(event.clientX, 9); };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', tap, { passive: true });
    const hello = window.setTimeout(() => pluck(window.innerWidth * 0.3, 10), 700);
    return () => { cancelAnimationFrame(frame); window.clearTimeout(hello); window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', tap); };
  }, []);
  return <svg className={styles.string} aria-hidden="true"><path ref={line} d="M0 14 H9999" /></svg>;
}
