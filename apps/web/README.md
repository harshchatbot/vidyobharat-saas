# RangManch music studio

A free audio enhancer that runs entirely in the visitor's browser. There is no backend and no login.

| Folder | What it holds |
| --- | --- |
| `src/app` | Pages, sitemap, robots and the share image |
| `src/components/studio` | The tool, page layout, page copy (`content.ts`) and styles |
| `src/lib/audio` | Sound processing, the background worker and MP3/WAV export |
| `src/lib/analytics.ts` | Google Analytics events, on only when `NEXT_PUBLIC_GA_ID` is set |

Run `npm run dev` to work on it. Before pushing, run `npm test`, `npm run typecheck`, `npm run lint` and `npm run test:e2e`.

The earlier video platform is on the `backup/video-platform-2026-12-24` branch.
