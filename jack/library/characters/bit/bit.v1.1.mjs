// Bit — JACK's recurring mascot: a glowing data packet with a visor face.
// Usage: import { mountBit, poseBit } from './bit.mjs';
//   const bit = mountBit(document.getElementById('bit'));      // injects the SVG
//   poseBit(bit, t, { mood:'grin', look:[0,0], wave:true, lock:false, talk:0.4, label:'0101' });
// Moods: neutral | smile | grin | o (surprised) | wink | sad | think | love
// talk: 0..1 mouth opening (drive it from the narration envelope for lip-flap).
export const BIT_SVG = `
<svg viewBox="0 0 200 220" width="200" height="220" style="overflow:visible">
 <defs>
  <radialGradient id="bitBody" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fff1c2"/><stop offset=".45" stop-color="#f6bd55"/><stop offset="1" stop-color="#c2701a"/></radialGradient>
  <filter id="bitGlow"><feGaussianBlur stdDeviation="5"/></filter>
 </defs>
 <g data-part="armL"><path d="M24 120 Q-4 128 -6 156" stroke="#e6a040" stroke-width="13" fill="none" stroke-linecap="round"/></g>
 <g data-part="armR"><path d="M176 120 Q204 128 206 156" stroke="#e6a040" stroke-width="13" fill="none" stroke-linecap="round"/></g>
 <line x1="100" y1="44" x2="100" y2="16" stroke="#f6bd55" stroke-width="7" stroke-linecap="round"/>
 <circle cx="100" cy="14" r="11" fill="#fff2c4"/><circle data-part="spark" cx="100" cy="14" r="20" fill="#ffe08a" filter="url(#bitGlow)" opacity=".7"/>
 <rect x="20" y="42" width="160" height="152" rx="48" fill="url(#bitBody)" stroke="#fff6" stroke-width="3"/>
 <rect x="38" y="64" width="124" height="96" rx="32" fill="#1b1306"/>
 <ellipse data-part="eyeL" cx="76" cy="108" rx="13" ry="17" fill="#9ff7e0"/>
 <ellipse data-part="eyeR" cx="124" cy="108" rx="13" ry="17" fill="#9ff7e0"/>
 <path data-part="browL" d="" stroke="#9ff7e0" stroke-width="5" stroke-linecap="round" fill="none"/>
 <path data-part="browR" d="" stroke="#9ff7e0" stroke-width="5" stroke-linecap="round" fill="none"/>
 <path data-part="mouth" d="M84 136 Q100 148 116 136" stroke="#9ff7e0" stroke-width="6" fill="none" stroke-linecap="round"/>
 <circle cx="52" cy="146" r="8" fill="#ff8a6a" opacity=".55"/><circle cx="148" cy="146" r="8" fill="#ff8a6a" opacity=".55"/>
 <text data-part="label" x="100" y="186" text-anchor="middle" font-family="JetBrains Mono,monospace" font-weight="800" font-size="18" fill="#7a4410">0101</text>
 <g data-part="lock" opacity="0" transform="translate(150 168)"><rect x="-26" y="-10" width="52" height="42" rx="10" fill="#3fbf8f" stroke="#06120c" stroke-width="3"/><path d="M-14 -10 v-12 a14 14 0 0 1 28 0 v12" stroke="#3fbf8f" stroke-width="8" fill="none"/><circle cx="0" cy="10" r="6" fill="#06120c"/></g>
</svg>`;
const MOUTH = {
  neutral: ['M86 138 L114 138', 'none'],
  smile:   ['M84 136 Q100 148 116 136', 'none'],
  grin:    ['M78 130 Q100 160 122 130 Z', '#9ff7e0'],
  o:       ['M100 126 a10 13 0 1 0 0.1 0 Z', '#9ff7e0'],
  wink:    ['M82 134 Q100 150 118 134', 'none'],
  sad:     ['M84 144 Q100 132 116 144', 'none'],
  think:   ['M90 140 Q104 134 114 140', 'none'],
  love:    ['M80 132 Q100 156 120 132 Z', '#ff9db0'],
};
const BROWS = { sad: ['M64 94 L86 87','M114 87 L136 94'], think: ['M64 90 L88 88','M112 84 L136 90'], o: ['M64 84 L88 82','M112 82 L136 84'] };
export function mountBit(host) {
  host.innerHTML = BIT_SVG;
  const q = p => host.querySelector(`[data-part="${p}"]`);
  return { host, eyeL: q('eyeL'), eyeR: q('eyeR'), mouth: q('mouth'), armL: q('armL'), armR: q('armR'), spark: q('spark'), lock: q('lock'), label: q('label'), browL: q('browL'), browR: q('browR') };
}
export function poseBit(b, t, { mood = 'smile', look = [0, 0], wave = false, lock = 0, talk = 0, label } = {}) {
  const blink = ((t + .7) % 2.6) < .11 ? .12 : 1;
  const eyeY = (e, sy) => e.setAttribute('transform', `translate(${look[0]} ${look[1]}) translate(0 108) scale(1 ${sy}) translate(0 -108)`);
  eyeY(b.eyeL, mood === 'wink' ? .12 : blink); eyeY(b.eyeR, blink);
  for (const e of [b.eyeL, b.eyeR]) e.setAttribute('fill', mood === 'love' ? '#ff9db0' : '#9ff7e0');
  let [d, fill] = MOUTH[mood] ?? MOUTH.smile;
  if (talk > .06) { const ry = 4 + 13*Math.min(1, talk); d = `M100 ${137-ry} a13 ${ry} 0 1 0 0.1 0 Z`; fill = '#9ff7e0'; }
  b.mouth.setAttribute('d', d); b.mouth.setAttribute('fill', fill);
  const [bl, br] = BROWS[mood] ?? ['', '']; b.browL.setAttribute('d', bl); b.browR.setAttribute('d', br);
  b.armR.setAttribute('transform', `rotate(${wave ? -70 + 28*Math.sin(t*13) : 6*Math.sin(t*4)} 176 120)`);
  b.armL.setAttribute('transform', `rotate(${-6*Math.sin(t*4+1)} 24 120)`);
  b.spark.setAttribute('opacity', .45 + .4*Math.sin(t*9));
  b.lock.setAttribute('opacity', lock);
  if (label !== undefined) b.label.textContent = label;
}
