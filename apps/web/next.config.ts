import type { NextConfig } from 'next';

// Pages from the earlier video platform (kept on the backup/video-platform-2026-12-24 branch).
// Temporary redirects, so any of them can come back.
const RETIRED = [
  '/admin', '/ai-reel-maker', '/auth', '/billing', '/business', '/community', '/company', '/create', '/create-ai-video',
  '/create-template', '/credits', '/dashboard', '/editor', '/features', '/help', '/images', '/influencer', '/learning',
  '/library', '/login', '/music-studio', '/platform', '/pricing', '/profile', '/projects', '/renders',
  '/sarvam-ai-voiceovers', '/settings', '/signup', '/story-ad', '/templates', '/use-cases', '/videos',
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  headers: async () => [
    // Cross-origin isolation lets the AI tools use several processor threads. Safari supports only require-corp.
    { source: '/:path*', headers: [
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
    ] },
    { source: '/ai/:file(.*\\.onnx)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
  ],
  redirects: async () => RETIRED.map((path) => ({ source: `${path}/:rest*`, destination: '/', permanent: false })),
};

export default nextConfig;
