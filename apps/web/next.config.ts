import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep production builds independent from the pre-existing repository-wide
  // lint backlog. Changed stabilization files are gated by lint:stabilization.
  eslint: { ignoreDuringBuilds: true },
  // Video pages are hidden while RangManch focuses on music. Temporary, so they can come back.
  redirects: async () => ['/ai-reel-maker', '/features/auto-edit', '/features/ai-copilot', '/music-studio']
    .map((source) => ({ source, destination: '/', permanent: false })),
};

export default nextConfig;
