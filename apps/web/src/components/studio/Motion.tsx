'use client';

import { LazyMotion, MotionConfig, domAnimation, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import * as m from 'framer-motion/m';
import { useEffect, type ReactNode } from 'react';

import { SolidInstrument } from './Instruments';
import styles from './studio.module.css';

export function MotionRoot({ children }: { children: ReactNode }) {
  return <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">{children}</MotionConfig></LazyMotion>;
}

/** Pointer position across the window, from -1 to 1, eased. */
function usePointer() {
  const still = useReducedMotion();
  const x = useMotionValue(0); const y = useMotionValue(0);
  useEffect(() => {
    if (still || !window.matchMedia('(pointer: fine)').matches) return undefined;
    const follow = (event: PointerEvent) => { x.set((event.clientX / window.innerWidth) * 2 - 1); y.set((event.clientY / window.innerHeight) * 2 - 1); };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, [still, x, y]);
  const spring = { stiffness: 60, damping: 18 };
  return { x: useSpring(x, spring), y: useSpring(y, spring) };
}

/** The room behind the page: a piano-key stage floor running to the horizon, with notes hanging in the air. */
export function Room() {
  const { x, y } = usePointer();
  const { scrollY } = useScroll();
  const turn = useTransform(x, (value) => value * 2.5);
  const nearX = useTransform(x, (value) => value * -34);
  const farX = useTransform(x, (value) => value * -12);
  const nearY = useTransform([scrollY, y], ([scroll, pointer]: number[]) => pointer * -18 - (scroll * 0.22) % 900);
  const farY = useTransform([scrollY, y], ([scroll, pointer]: number[]) => pointer * -7 - (scroll * 0.08) % 900);
  return (
    <div className={styles.room} aria-hidden="true">
      <m.div className={styles.floor} style={{ rotateZ: turn }}><div /></m.div>
      <m.div className={styles.far} style={{ x: farX, y: farY }}><SolidInstrument name="note" /><SolidInstrument name="note" /><SolidInstrument name="note" /></m.div>
      <m.div className={styles.near} style={{ x: nearX, y: nearY }}><SolidInstrument name="note" /><SolidInstrument name="tabla" /><SolidInstrument name="guitar" /></m.div>
    </div>
  );
}

/** Tilts towards the pointer, like a card held in the hand. */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const { x, y } = usePointer();
  const rotateY = useTransform(x, (value) => value * 13);
  const rotateX = useTransform(y, (value) => value * -10);
  return <m.div className={className} style={{ rotateX, rotateY, transformPerspective: 900 }}>{children}</m.div>;
}

/** Stands up from the floor when it scrolls into view. The content is readable even if the motion never runs. */
export function StandUp({ children, index = 0 }: { children: ReactNode; index?: number }) {
  return (
    <m.div
      initial={{ rotateX: -38, y: 26 }} whileInView={{ rotateX: 0, y: 0 }} whileHover={{ y: -7, rotateX: 5, rotateY: -5 }}
      viewport={{ once: true, amount: 0.25 }} transition={{ type: 'spring', stiffness: 170, damping: 16, delay: index * 0.07 }}
      style={{ transformPerspective: 800, originY: 1 }}
    >{children}</m.div>
  );
}
