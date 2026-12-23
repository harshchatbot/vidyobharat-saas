/** Google Analytics 4. Off unless NEXT_PUBLIC_GA_ID is set. Never send file names or audio. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID?.trim() || '';

type Events = {
  file_added: { source: string; minutes: number };
  file_rejected: { reason: string };
  enhance_done: { source: string; strength: string; space: string; seconds: number };
  enhance_failed: { source: string; reason: string };
  ai_done: { source: string; seconds: number };
  ai_failed: { source: string; reason: string };
  parts_changed: { choice: string };
  scale_changed: { steps: number };
  compare_used: { source: string };
  download: { source: string; format: string };
  result_rating: { source: string; better: string };
};

export function track<Name extends keyof Events>(name: Name, details: Events[Name]): void {
  if (!GA_ID || typeof window === 'undefined') return;
  const { gtag } = window as unknown as { gtag?: (command: 'event', name: string, details: object) => void };
  gtag?.('event', name, details);
}
