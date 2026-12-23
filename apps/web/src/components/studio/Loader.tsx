import styles from './studio.module.css';

/** Page loader: a level meter settling, in the same language as the enhancer. */
export function Loader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className={styles.loader} role="status">
      <span className={styles.meter} aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>
      <span>{label}</span>
    </div>
  );
}
