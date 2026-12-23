import type { Metadata } from 'next';

import '@/styles/app-fonts.css';
import { buildMetadata } from '@/lib/seo';

// Video tools are hidden while RangManch focuses on music. Direct links still work.
export const metadata: Metadata = { robots: { index: false, follow: false }, ...buildMetadata({
  title: 'Free Browser Video Editor',
  description: 'Create Instagram Reels and short videos from your photos with local AI editing, music, transitions, text, and browser-based MP4 export.',
  path: '/editor',
  keywords: ['free browser video editor', 'Instagram Reel editor', 'photo video maker'],
}) };

export default function EditorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
