'use client';

import { LazyMotion, MotionConfig, domAnimation, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import * as m from 'framer-motion/m';
import { useEffect, type CSSProperties, type ReactNode } from 'react';

import { SolidInstrument, type InstrumentName } from './Instruments';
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

/** Every drawing appears once. The number is its width as a share of the lane. */
const LEFT: [InstrumentName, number][] = [['sitar', 0.72], ['tabla', 1], ['mic', 0.6], ['harmonium', 1]];
const RIGHT: [InstrumentName, number][] = [['guitar', 0.7], ['piano', 1], ['bansuri', 0.72], ['headphones', 0.86]];

function Lane({ items, className }: { items: [InstrumentName, number][]; className: string }) {
  return (
    <div className={`${styles.lane} ${className}`}>
      {items.map(([name, width], i) => <div key={name} style={{ '--i': i, '--w': `${width * 100}%` } as CSSProperties}><SolidInstrument name={name} /></div>)}
    </div>
  );
}

/** The room behind the page: a stage floor running to the horizon, with instruments floating up one side and down the other. */
export function Room() {
  const { x, y } = usePointer();
  const { scrollY } = useScroll();
  const turn = useTransform(x, (value) => value * 2.5);
  const nearX = useTransform(x, (value) => value * -10);
  const farX = useTransform(x, (value) => value * -12);
  const nearY = useTransform(y, (value) => value * -18);
  const farY = useTransform([scrollY, y], ([scroll, pointer]: number[]) => pointer * -7 - Math.min(scroll * 0.06, 160));
  return (
    <div className={styles.room} aria-hidden="true">
      <m.div className={styles.floor} style={{ rotateZ: turn }}><div /></m.div>
      <m.div className={styles.far} style={{ x: farX, y: farY }}>{(['note', 'quaver', 'sharp'] as const).map((name, i) => <div key={name} style={{ '--i': i } as CSSProperties}><SolidInstrument name={name} /></div>)}</m.div>
      <m.div className={styles.near} style={{ x: nearX, y: nearY }}><Lane items={LEFT} className={styles.rising} /><Lane items={RIGHT} className={styles.falling} /></m.div>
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
