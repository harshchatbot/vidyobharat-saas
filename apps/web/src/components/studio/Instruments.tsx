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
  sitar: {
    box: '0 0 120 330',
    body: (
      <>
        <path d="M49 40H36M49 62H36M49 84H36M71 51h13M71 73h13" strokeWidth="7" strokeLinecap="round" />
        <circle cx="60" cy="98" r="24" fill="#d98a4e" />
        <path d="M50 10q10-9 20 0v222H50z" fill="#9b6238" />
        <path d="M50 112h20M50 128h20M50 144h20M50 160h20M50 176h20M50 192h20M50 208h20" stroke="#ffda66" strokeWidth="3" />
        <path d="M60 218c26 0 46 20 46 50s-20 54-46 54-46-24-46-54 20-50 46-50z" fill="#f0a043" />
        <path d="M24 262q36-26 72 0M27 292q33 24 66 0" strokeWidth="2" />
        <path d="M44 272h32v9H44z" fill="#fff8e9" strokeWidth="2.500" />
        <g stroke="#fff8e9" strokeWidth="1.400"><path d="M55 22v252M60 18v256M65 22v252" /></g>
      </>
    ),
  },
  mic: {
    box: '0 0 120 250',
    body: (
      <>
        <path d="M60 204c0 26-34 12-34 38" strokeWidth="6" strokeLinecap="round" />
        <path d="M36 92h48l-9 114H45z" fill="#f48b71" />
        <rect x="53" y="112" width="14" height="26" rx="7" fill="#ffda66" strokeWidth="3" />
        <circle cx="60" cy="50" r="43" fill="#e9e4f7" />
        <path d="M24 30h72M18 50h84M24 70h72M40 14v72M60 8v84M80 14v72" strokeWidth="2" />
        <rect x="28" y="82" width="64" height="16" rx="7" fill="#c9b9ff" />
      </>
    ),
  },
  harmonium: {
    box: '0 0 230 170',
    body: (
      <>
        <path d="M22 14h186l-10 54H32z" fill="#f7b4cb" />
        <path d="M58 14l3 54M92 14l2 54M138 14l-2 54M172 14l-3 54" strokeWidth="2" />
        <rect x="8" y="64" width="214" height="96" rx="9" fill="#b86f3d" />
        <rect x="22" y="76" width="186" height="42" fill="#fffdf7" strokeWidth="2.500" />
        <path d="M45 76v42M68 76v42M92 76v42M115 76v42M138 76v42M162 76v42M185 76v42" strokeWidth="2" />
        <path d="M45 76v24M68 76v24M115 76v24M138 76v24M162 76v24" strokeWidth="11" />
        <circle cx="50" cy="139" r="7" fill="#ffda66" /><circle cx="93" cy="139" r="7" fill="#ffda66" /><circle cx="137" cy="139" r="7" fill="#ffda66" /><circle cx="180" cy="139" r="7" fill="#ffda66" />
      </>
    ),
  },
  bansuri: {
    box: '0 0 120 260',
    body: (
      <g transform="rotate(24 60 130)">
        <rect x="47" y="4" width="26" height="252" rx="9" fill="#f3c55b" />
        <path d="M47 24h26M47 32h26M47 226h26M47 234h26" stroke="#d4513c" strokeWidth="5" />
        <ellipse cx="60" cy="62" rx="6" ry="8" fill={INK} />
        {[112, 130, 148, 168, 186, 204].map((y) => <circle key={y} cx="60" cy={y} r="5" fill={INK} strokeWidth="0" />)}
      </g>
    ),
  },
  headphones: {
    box: '0 0 180 180',
    body: (
      <>
        <path d="M28 112V88a62 62 0 0 1 124 0v24" fill="none" strokeWidth="20" />
        <path d="M28 112V88a62 62 0 0 1 124 0v24" fill="none" stroke="#c9b9ff" strokeWidth="11" />
        <rect x="8" y="96" width="42" height="72" rx="18" fill="#b8e6d4" /><rect x="130" y="96" width="42" height="72" rx="18" fill="#b8e6d4" />
        <path d="M50 108v48M130 108v48" strokeWidth="9" strokeLinecap="round" />
      </>
    ),
  },
  record: {
    box: '0 0 200 200',
    body: (
      <>
        <circle cx="100" cy="100" r="96" fill="#2a2338" />
        <g stroke="#6f6390" strokeWidth="2"><circle cx="100" cy="100" r="82" fill="none" /><circle cx="100" cy="100" r="68" fill="none" /><circle cx="100" cy="100" r="54" fill="none" /></g>
        <path d="M100 18a82 82 0 0 1 58 24l-20 20a54 54 0 0 0-38-16z" fill="#c9b9ff" stroke="none" opacity=".55" />
        <circle cx="100" cy="100" r="36" fill="#f48b71" /><path d="M78 92h44M84 110h32" strokeWidth="3" /><circle cx="100" cy="100" r="6" fill="#fff8e9" strokeWidth="3" />
      </>
    ),
  },
  quaver: {
    box: '0 0 60 92',
    body: <path d="M24 6h9c2 16 20 20 17 42-4-11-10-14-17-15v41a14 11 0 1 1-9-10z" fill="#f7b4cb" />,
  },
  sharp: {
    box: '0 0 70 92',
    body: <path d="M20 12h9v18l14-4V8h9v15l10-3v11l-10 3v18l10-3v11l-10 3v18h-9V66l-14 4v16h-9V73l-10 3V65l10-3V44l-10 3V36l10-3zM29 41v18l14-4V37z" fill="#b8e6d4" />,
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
