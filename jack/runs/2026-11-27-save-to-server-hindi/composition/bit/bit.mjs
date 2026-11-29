// Bit — JACK's recurring mascot: a glowing data packet with a visor face.
// Usage: import { mountBit, poseBit } from './bit.mjs';
//   const bit = mountBit(document.getElementById('bit'));      // injects the SVG
//   poseBit(bit, t, { mood:'grin', look:[0,0], wave:true, lock:false, talk:0.4, label:'0101' });
// Moods: neutral | smile | grin | o (surprised) | wink | sad | think | love
//        scared | shocked | determined | relieved | proud   (v1.2: story moods with body acting)
// talk: 0..1 mouth opening (drive it from the narration envelope for lip-flap).
export const BIT_SVG = `
<svg viewBox="0 0 200 220" width="200" height="220" style="overflow:visible">
 <defs>
  <radialGradient id="bitBody" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fff1c2"/><stop offset=".45" stop-color="#f6bd55"/><stop offset="1" stop-color="#c2701a"/></radialGradient>
  <filter id="bitGlow"><feGaussianBlur stdDeviation="5"/></filter>
 </defs>
 <g data-part="body">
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
 </g>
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
  scared:  ['M84 141 q4 -5 8 0 t8 0 t8 0 t8 0', 'none'],
  shocked: ['M100 129 a11 14 0 1 0 0.1 0 Z', '#9ff7e0'],
  determined: ['M86 139 L114 136', 'none'],
  relieved: ['M86 136 Q100 145 114 136', 'none'],
  proud:   ['M80 133 Q100 150 120 133', 'none'],
};
// Eye shape per mood: [scaleX, scaleY] applied on top of blink.
const EYES = { scared: [.78, .74], shocked: [1.12, 1.18], determined: [1, .62], relieved: [1, .14], proud: [1, .34], sad: [1, .9] };
// Body acting per mood, as a function of time: returns an SVG transform about the body centre (100,118).
const BODY = {
  scared:  t => `translate(${2.2*Math.sin(t*55)} 6) translate(100 118) scale(.9) translate(-100 -118)`,
  shocked: t => `translate(0 -6) translate(100 118) scale(1.04 1.1) translate(-100 -118)`,
  determined: t => `translate(100 118) rotate(-7) translate(-100 -118)`,
  relieved: t => `translate(0 ${5+2*Math.sin(t*2)}) translate(100 118) scale(1.02 .95) translate(-100 -118)`,
  proud:   t => `translate(0 -5) translate(100 118) scale(1.05) translate(-100 -118)`,
};
const BROWS = { sad: ['M64 94 L86 87','M114 87 L136 94'], think: ['M64 90 L88 88','M112 84 L136 90'], o: ['M64 84 L88 82','M112 82 L136 84'],
  scared: ['M64 92 Q74 82 88 86','M112 86 Q126 82 136 92'], shocked: ['M62 80 Q75 72 88 78','M112 78 Q125 72 138 80'],
  determined: ['M64 86 L88 94','M112 94 L136 86'], relieved: ['M64 90 Q76 86 88 90','M112 90 Q124 86 136 90'],
  proud: ['M64 86 Q76 80 88 84','M112 84 Q124 80 136 86'], smile: ['M66 88 Q76 85 86 88','M114 88 Q124 85 134 88'],
  grin: ['M66 86 Q76 82 86 86','M114 86 Q124 82 134 86'], love: ['M66 88 Q76 84 86 88','M114 88 Q124 84 134 88'] };
export function mountBit(host) {
  host.innerHTML = BIT_SVG;
  const q = p => host.querySelector(`[data-part="${p}"]`);
  return { host, body: q('body'), eyeL: q('eyeL'), eyeR: q('eyeR'), mouth: q('mouth'), armL: q('armL'), armR: q('armR'), spark: q('spark'), lock: q('lock'), label: q('label'), browL: q('browL'), browR: q('browR') };
}
export function poseBit(b, t, { mood = 'smile', look = [0, 0], wave = false, lock = 0, talk = 0, label } = {}) {
  const blink = ((t + .7) % 2.6) < .11 ? .12 : 1;
  const [ex, ey] = EYES[mood] ?? [1, 1];
  const eyeT = (e, sy) => e.setAttribute('transform', `translate(${look[0]} ${look[1]}) translate(${e===b.eyeL?76:124} 108) scale(${ex} ${sy*ey}) translate(${e===b.eyeL?-76:-124} -108)`);
  eyeT(b.eyeL, mood === 'wink' ? .12 : blink); eyeT(b.eyeR, blink);
  for (const e of [b.eyeL, b.eyeR]) e.setAttribute('fill', mood === 'love' ? '#ff9db0' : '#9ff7e0');
  let [d, fill] = MOUTH[mood] ?? MOUTH.smile;
  if (talk > .06) { // talking mouth: opening from the voice envelope, shape alternates wide (A/E) and round (O/U)
    const k = Math.min(1, talk), ry = 3 + 13*k, rx = 9 + 7*Math.abs(Math.sin(t*17.3));
    d = `M${100-rx} 137 a${rx} ${ry} 0 1 0 ${2*rx} 0 a${rx} ${ry} 0 1 0 ${-2*rx} 0 Z`; fill = '#9ff7e0'; }
  b.mouth.setAttribute('d', d); b.mouth.setAttribute('fill', fill);
  const [bl, br] = BROWS[mood] ?? ['', '']; b.browL.setAttribute('d', bl); b.browR.setAttribute('d', br);
  const ARMS = { scared: [55, -55], shocked: [85, -85], determined: [20, -20], proud: [-25, 25] }; // [left, right] degrees
  const [aL, aR] = ARMS[mood] ?? [0, 0];
  b.armR.setAttribute('transform', `rotate(${wave ? -70 + 28*Math.sin(t*13) : aR + 6*Math.sin(t*4)} 176 120)`);
  b.armL.setAttribute('transform', `rotate(${aL - 6*Math.sin(t*4+1)} 24 120)`);
  b.spark.setAttribute('opacity', mood === 'scared' ? .2 : mood === 'proud' || mood === 'shocked' ? .95 : .45 + .4*Math.sin(t*9));
  if (b.body) b.body.setAttribute('transform', BODY[mood] ? BODY[mood](t) : '');
  b.lock.setAttribute('opacity', lock);
  if (label !== undefined) b.label.textContent = label;
}
