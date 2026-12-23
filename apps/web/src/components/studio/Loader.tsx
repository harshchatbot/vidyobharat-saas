import { Band } from './Instruments';
import styles from './studio.module.css';

/** Full-screen loader for page changes. */
export function Loader({ label = 'Tuning up' }: { label?: string }) {
  return (
    <div className={styles.loader} role="status">
      <Band />
      <span>{label}</span>
    </div>
  );
}
