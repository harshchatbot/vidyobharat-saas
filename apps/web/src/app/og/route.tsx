import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

export function GET() {
  const bars = Array.from({ length: 64 }, (_, i) => 24 + 190 * Math.abs(Math.sin(i * 0.31) * Math.cos(i * 0.083)));
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: 72, background: '#f7b4cb', color: '#191919' }}>
        <div style={{ display: 'flex', fontSize: 36, color: '#191919' }}>RangManch AI</div>
        <div style={{ display: 'flex', fontSize: 72, lineHeight: 1.08, maxWidth: 980 }}>Clean up your singing and music recordings</div>
        <div style={{ display: 'flex', alignItems: 'center', height: 214, gap: 8 }}>
          {bars.map((height, i) => <div key={i} style={{ width: 8, height, borderRadius: 4, background: i < 26 ? '#ffffff' : '#a93466' }} />)}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
