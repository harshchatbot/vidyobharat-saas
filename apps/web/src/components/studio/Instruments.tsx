import type { ReactNode } from 'react';

import styles from './instruments.module.css';

const INK = '#191919';

/** Each drawing groups its moving parts under a class, so the loading band can play them. */
const ART = {
  guitar: {
    box: '0 0 120 262',
    body: (
      <>
        <path d="M48 6h24l4 28H44z" fill="#7a4a2b" />
        <path d="M42 12h-6M42 24h-6M78 12h6M78 24h6" strokeWidth="6" strokeLinecap="round" />
        <path d="M53 34h14v96H53z" fill="#9b6238" />
        <path d="M53 52h14M53 68h14M53 83h14M53 97h14M53 110h14" strokeWidth="1.5" />
        <path d="M60 118c28 0 38 14 32 33-4 13 14 21 16 49 2 34-21 54-48 54s-50-20-48-54c2-28 20-36 16-49-6-19 4-33 32-33z" fill="#f48b71" />
        <circle cx="60" cy="172" r="15" fill={INK} /><circle cx="60" cy="172" r="20" fill="none" strokeWidth="2" />
        <path d="M42 218h36v9H42z" fill="#7a4a2b" />
        <g className="strings" strokeWidth="1.4" stroke="#fff8e9"><path d="M55 34v186M58.500 34v186M61.500 34v186M65 34v186" /></g>
      </>
    ),
  },
  tabla: {
    box: '0 0 250 158',
    body: (
      <>
        <ellipse cx="74" cy="144" rx="54" ry="11" fill="#f7b4cb" /><ellipse cx="192" cy="146" rx="42" ry="9" fill="#ffda66" />
        <g className="left">
          <path d="M12 42c-3 62 24 98 62 98s65-36 62-98z" fill="#b8e6d4" />
          <path d="M16 58l14 58 12-52 16 70 16-70 16 70 16-70 12 52 14-58" fill="none" strokeWidth="2" />
          <ellipse cx="74" cy="42" rx="62" ry="21" fill="#fff8e9" /><ellipse cx="74" cy="42" rx="50" ry="15.500" fill="none" strokeWidth="1.500" /><ellipse cx="62" cy="42" rx="21" ry="8" fill={INK} />
        </g>
        <g className="right">
          <path d="M150 40c-7 42 0 82 11 100h62c11-18 18-58 11-100z" fill="#d98a4e" />
          <path d="M152 58l12 74 11-70 9 74 9-74 9 74 9-74 11 70 10-74" fill="none" strokeWidth="2" />
          <ellipse cx="192" cy="40" rx="42" ry="15" fill="#fff8e9" /><ellipse cx="192" cy="40" rx="33" ry="11" fill="none" strokeWidth="1.500" /><ellipse cx="192" cy="40" rx="17" ry="6" fill={INK} />
        </g>
      </>
    ),
  },
  piano: {
    box: '0 0 256 126',
    body: (
      <>
        <rect x="4" y="4" width="248" height="118" rx="12" fill="#c9b9ff" />
        <circle cx="26" cy="22" r="6" fill="#ffda66" /><circle cx="46" cy="22" r="6" fill="#f48b71" /><path d="M170 17h60M170 26h60" strokeWidth="2.500" strokeLinecap="round" />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} className="key" style={{ animationDelay: `${[0, 3, 6, 1, 4, 7, 2, 5, 8, 3][i] * 0.16}s` }} x={16 + i * 22.4} y="40" width="22.4" height="72" fill="#fffdf7" strokeWidth="2" />)}
        {[0, 1, 3, 4, 5, 7, 8].map((i) => <rect key={i} x={32 + i * 22.4} y="40" width="13" height="44" rx="2" fill={INK} strokeWidth="0" />)}
      </>
    ),
  },
  note: {
    box: '0 0 80 92',
    body: <path d="M26 14l46-10v58a14 11 0 1 1-9-10V24l-28 6v40a14 11 0 1 1-9-10z" fill="#ffda66" />,
  },
} satisfies Record<string, { box: string; body: ReactNode }>;

export type InstrumentName = keyof typeof ART;

export function Instrument({ name, className }: { name: InstrumentName; className?: string }) {
  const { box, body } = ART[name];
  return <svg className={className} viewBox={box} fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" aria-hidden="true">{body}</svg>;
}

/** A drawing with real thickness: a stack of ink copies behind the front, turned slowly in 3D. */
export function SolidInstrument({ name, className }: { name: InstrumentName; className?: string }) {
  return (
    <div className={`${styles.solid} ${className ?? ''}`} aria-hidden="true">
      <div>
        {Array.from({ length: 5 }, (_, layer) => <Instrument key={layer} name={name} className={layer < 4 ? styles.side : undefined} />)}
      </div>
    </div>
  );
}

/** Tabla, guitar and piano playing together while the visitor waits. */
export function Band() {
  return (
    <div className={styles.band} aria-hidden="true">
      <Instrument name="tabla" className={styles.tabla} />
      <Instrument name="guitar" className={styles.guitar} />
      <Instrument name="piano" className={styles.piano} />
      {[0, 1, 2, 3].map((i) => <Instrument key={i} name="note" className={styles.note} />)}
    </div>
  );
}
