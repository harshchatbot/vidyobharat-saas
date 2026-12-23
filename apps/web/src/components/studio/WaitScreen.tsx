'use client';

import { useEffect, useRef } from 'react';

import { Band } from './Instruments';
import styles from './studio.module.css';

const DOWNLOAD_MB = 30;

const WORDS = {
  voice: { name: 'singing AI', work: 'Cleaning your voice' },
  karaoke: { name: 'karaoke AI', work: 'Separating the singer and music' },
};

/** Covers the page while an AI tool is fetched and works, with the band playing. */
export function WaitScreen({ job, step, progress, onCancel }: { job: keyof typeof WORDS; step: 'download' | 'progress'; progress: number; onCancel: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    // A sleeping phone would pause the work.
    const awake = navigator.wakeLock?.request('screen').catch(() => null);
    return () => { node?.close(); void awake?.then((lock) => lock?.release()); };
  }, []);

  const starting = step === 'download' && progress >= 1;
  const title = step === 'progress' ? WORDS[job].work : starting ? `Starting the ${WORDS[job].name}` : `Getting the ${WORDS[job].name} ready`;
  const detail = step === 'progress'
    ? `${Math.round(progress * 100)}% done. ${job === 'karaoke' ? 'A full song takes a few minutes, so keep this page open.' : 'Your recording stays on this device.'}`
    : starting ? 'Almost there. This can take a few seconds.'
      : `${Math.round(progress * DOWNLOAD_MB)} of about ${DOWNLOAD_MB} MB. This download happens only the first time.`;

  return (
    <dialog ref={dialog} className={styles.wait} aria-labelledby="wait-title" onCancel={(event) => { event.preventDefault(); onCancel(); }}>
      <Band />
      <p className={styles.please}>Please wait</p>
      <h2 id="wait-title" role="status">{title}</h2>
      <progress value={starting ? undefined : progress} max={1} aria-label={title} />
      <p>{detail}</p>
      <button type="button" className={styles.secondary} onClick={onCancel}>Cancel</button>
    </dialog>
  );
}
