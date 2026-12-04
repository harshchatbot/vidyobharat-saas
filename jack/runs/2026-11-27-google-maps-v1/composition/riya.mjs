// Riya: Harsh's friend (calm, sarcastic, quick with Maps). Built on Harsh's rig, distinct design: ponytail, teal jacket, mustard dupatta, jhumkas. 2026-11-27.
// (Rig notes below are inherited from Harsh.) Harsh: The Technology Fiction's human friend. An original 2.5D chibi (big head, small body), cool college
// student with sunglasses. Bit lives inside the machine; Harsh lives the real-life moment.
// Usage: import { mountRiya, poseRiya } from './harsh.mjs';
//   const h = mountRiya(document.getElementById('harsh'));
//   poseRiya(h, t, { mood:'cool', glasses:1, look:[0,0], wave:false, point:false, talk:0, bounce:1 });
// Moods: neutral | smile | grin | cool | shocked | scared | worried | sad | think | wink | proud | laugh
// v1.1 (2026-11-27): real closed-eye arcs for laugh/proud/wink, upper eyelids instead of squashed eyes, teeth + tongue, sweat drop, jacket/shoe detail.
// glasses: 1 = on his eyes, 0 = pushed up onto his hair (animate 1 -> 0 for the "glasses off" reveal).
// talk: 0..1 mouth opening from the narration envelope.
export const RIYA_SVG = `
<svg viewBox="0 0 300 460" width="300" height="460" style="overflow:visible">
 <defs>
  <radialGradient id="rSkin" cx="45%" cy="35%" r="75%"><stop offset="0" stop-color="#d9a079"/><stop offset=".7" stop-color="#b97a50"/><stop offset="1" stop-color="#94603c"/></radialGradient>
  <linearGradient id="rHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b1a22"/><stop offset="1" stop-color="#120809"/></linearGradient>
  <linearGradient id="rTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1fb3a3"/><stop offset="1" stop-color="#0d7c74"/></linearGradient>
  <linearGradient id="rLens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3440"/><stop offset=".55" stop-color="#0c1016"/><stop offset="1" stop-color="#1d2631"/></linearGradient>
  <radialGradient id="rIris" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#8a4f25"/><stop offset=".6" stop-color="#4a2611"/><stop offset="1" stop-color="#1a0c05"/></radialGradient>
 </defs>
 <ellipse data-part="shadow" cx="150" cy="448" rx="78" ry="12" fill="#000" opacity=".28"/>
 <g data-part="body">
  <!-- legs: cargo pants + chunky sneakers -->
  <g data-part="legL"><rect x="112" y="350" width="34" height="70" rx="12" fill="#7f9cc9"/><rect x="114" y="388" width="14" height="14" rx="3" fill="#6a86b1"/>
   <path d="M100 418 h52 a10 10 0 0 1 10 10 v8 h-70 v-6 a12 12 0 0 1 8 -12z" fill="#f4f1ea"/><rect x="92" y="434" width="70" height="7" rx="3" fill="#ff5d8f"/><path d="M116 422 l10 6 M124 420 l10 6" stroke="#c9c3b6" stroke-width="3" stroke-linecap="round"/></g>
  <g data-part="legR"><rect x="154" y="350" width="34" height="70" rx="12" fill="#7f9cc9"/><rect x="172" y="388" width="14" height="14" rx="3" fill="#6a86b1"/>
   <path d="M148 418 h52 a12 12 0 0 1 8 12 v6 h-70 v-8 a10 10 0 0 1 10 -10z" fill="#f4f1ea"/><rect x="138" y="434" width="70" height="7" rx="3" fill="#ff5d8f"/></g>
  <!-- torso: saffron tee with a lightning print under an open denim jacket -->
  <path d="M104 262 q46 -18 92 0 l14 110 h-120z" fill="#fff6ea"/><g fill="#1fb3a3"><circle cx="130" cy="300" r="4"/><circle cx="150" cy="316" r="4"/><circle cx="170" cy="300" r="4"/><circle cx="140" cy="336" r="4"/><circle cx="160" cy="336" r="4"/></g>
  <path d="M110 262 q40 40 92 96 l10 -14 q-50 -56 -88 -88z" fill="#f2b33a"/><path d="M118 270 q40 40 86 84" stroke="#d1801c" stroke-width="3" stroke-dasharray="6 6" fill="none"/>
  <path d="M104 262 q-14 4 -18 22 l-6 76 h44 l4 -92z" fill="url(#rTop)"/><path d="M196 262 q14 4 18 22 l6 76 h-44 l-4 -92z" fill="url(#rTop)"/>
  <path d="M120 266 l10 34 M180 266 l-10 34" stroke="#0a5f58" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M104 262 l20 22 l-4 -26z M196 262 l-20 22 l4 -26z" fill="#2cc7b5"/><path d="M92 300 l-4 50 M208 300 l4 50" stroke="#8fe8dc" stroke-width="2" stroke-dasharray="5 5"/>
  <!-- arms (pivot at the shoulders) -->
  <g data-part="armL"><path d="M100 272 q-26 30 -30 70" stroke="url(#rTop)" stroke-width="26" fill="none" stroke-linecap="round"/><circle cx="70" cy="346" r="14" fill="url(#rSkin)"/></g>
  <!-- head -->
  <g data-part="head">
   <rect x="136" y="236" width="28" height="30" rx="10" fill="#a86c45"/>
   <g data-part="pony"><path d="M196 58 q70 -30 84 40 q12 70 -24 150 q-10 22 -30 28 q22 -60 18 -120 q-4 -60 -48 -78z" fill="url(#rHair)"/><path d="M232 80 q30 30 20 110" stroke="#6b3340" stroke-width="5" fill="none" opacity=".7"/></g>
   <path data-part="hairBack" d="M50 170 q-12 -90 40 -128 q60 -38 120 0 q52 38 40 128 q0 40 -10 70 h-180 q-10 -30 -10 -70z" fill="url(#rHair)"/>
   <rect x="186" y="50" width="22" height="16" rx="6" fill="#ff5d8f" transform="rotate(-30 197 58)"/>
   <ellipse cx="52" cy="160" rx="16" ry="22" fill="#b97a50"/><ellipse cx="248" cy="160" rx="16" ry="22" fill="#b97a50"/>
   <ellipse cx="150" cy="158" rx="98" ry="92" fill="url(#rSkin)"/>
   <!-- eyes (big anime eyes, hidden behind the glasses when they are on) -->
   <clipPath id="rClipL"><ellipse cx="112" cy="170" rx="22" ry="27"/></clipPath><clipPath id="rClipR"><ellipse cx="188" cy="170" rx="22" ry="27"/></clipPath>
   <g data-part="eyeL"><g data-part="openL"><ellipse cx="112" cy="170" rx="22" ry="27" fill="#fff"/>
    <g clip-path="url(#rClipL)"><g data-part="irisL"><ellipse cx="114" cy="173" rx="15" ry="19" fill="url(#rIris)"/><circle cx="114" cy="175" r="7" fill="#0b0604"/><circle cx="108" cy="164" r="6" fill="#fff"/><circle cx="120" cy="182" r="2.5" fill="#fff"/></g>
     <path data-part="lidL" d="" fill="#c68a60"/></g>
    <path d="M89 160 q22 -22 46 -4" stroke="#140d0a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M89 160 l-9 -3 M93 153 l-8 -7" stroke="#140d0a" stroke-width="3.5" stroke-linecap="round"/></g>
    <path data-part="closedL" d="M92 174 q20 -20 40 0" stroke="#140d0a" stroke-width="6" fill="none" stroke-linecap="round"/></g>
   <g data-part="eyeR"><g data-part="openR"><ellipse cx="188" cy="170" rx="22" ry="27" fill="#fff"/>
    <g clip-path="url(#rClipR)"><g data-part="irisR"><ellipse cx="186" cy="173" rx="15" ry="19" fill="url(#rIris)"/><circle cx="186" cy="175" r="7" fill="#0b0604"/><circle cx="180" cy="164" r="6" fill="#fff"/><circle cx="192" cy="182" r="2.5" fill="#fff"/></g>
     <path data-part="lidR" d="" fill="#c68a60"/></g>
    <path d="M165 156 q24 -18 46 4" stroke="#140d0a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M211 160 l9 -3 M207 153 l8 -7" stroke="#140d0a" stroke-width="3.5" stroke-linecap="round"/></g>
    <path data-part="closedR" d="M168 174 q20 -20 40 0" stroke="#140d0a" stroke-width="6" fill="none" stroke-linecap="round"/></g>
   <path data-part="browL" d="" stroke="#140d0a" stroke-width="7" fill="none" stroke-linecap="round"/>
   <path data-part="browR" d="" stroke="#140d0a" stroke-width="7" fill="none" stroke-linecap="round"/>
   <path d="M146 192 q8 8 0 13 q-4 1 -6 -1" stroke="#b97b52" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="150" cy="238" rx="40" ry="8" fill="#b97b52" opacity=".18"/>
   <ellipse cx="96" cy="206" rx="14" ry="8" fill="#ff8a7a" opacity=".35"/><ellipse cx="204" cy="206" rx="14" ry="8" fill="#ff8a7a" opacity=".35"/>
   <g data-part="mouthG"><path data-part="mouth" d="" stroke="#5a2018" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path data-part="teeth" d="" fill="#fff"/><path data-part="tongue" d="" fill="#e8706a"/></g>
   <path data-part="sweat" d="M236 112 q10 16 0 24 q-10 -8 0 -24z" fill="#9fd8ff" stroke="#5aa6d6" stroke-width="2" opacity="0"/>
   <!-- front hair: centre part, smooth sweep, small strands -->
   <path d="M52 150 q4 -86 98 -96 q94 10 98 96 q-20 -46 -60 -60 q-14 -4 -38 -26 q-24 22 -38 26 q-40 14 -60 60z" fill="url(#rHair)"/>
   <path d="M150 58 q-30 30 -60 40 M150 58 q30 30 60 40" stroke="#5a2a36" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>
   <path d="M58 150 q-4 40 6 70" stroke="#120809" stroke-width="10" fill="none" stroke-linecap="round"/>
   <!-- jhumka earrings -->
   <g fill="#f4c542"><circle cx="50" cy="186" r="5"/><path d="M42 192 h16 l-8 14z"/><circle cx="250" cy="186" r="5"/><path d="M242 192 h16 l-8 14z"/></g>
   <!-- sunglasses -->
   <g data-part="glasses" opacity="0"><path data-part="glint" d=""/></g>
  </g>
  <g data-part="armR"><path d="M200 272 q26 30 30 70" stroke="url(#rTop)" stroke-width="26" fill="none" stroke-linecap="round"/><circle cx="230" cy="346" r="14" fill="url(#rSkin)"/>
   <rect x="218" y="322" width="24" height="5" rx="2" fill="#f4c542"/><rect x="218" y="329" width="24" height="5" rx="2" fill="#ff5d8f"/></g>
 </g>
</svg>`;
// mouth: [outline path, fill, teeth path, tongue path]
const MOUTH = {
  neutral: ['M136 222 q14 3 28 0', 'none'], smile: ['M128 216 q22 20 44 0', 'none'],
  grin: ['M124 212 q26 2 52 0 q-4 26 -26 26 q-22 0 -26 -26z', '#7a2a20', 'M127 213 q23 2 46 0 l-2 7 q-21 2 -42 0z', 'M136 232 q14 -8 28 0 q-14 8 -28 0z'],
  cool: ['M132 222 q18 6 34 -6', 'none'], shocked: ['M150 210 a11 15 0 1 0 0.1 0 z', '#7a2a20', '', 'M142 232 q8 -6 16 0 q-8 5 -16 0z'],
  scared: ['M130 222 q20 -12 40 0 q-20 10 -40 0z', '#7a2a20', 'M134 219 q16 -6 32 0 l-2 4 q-14 -4 -28 0z', ''],
  worried: ['M130 226 q10 -8 20 0 q10 8 20 0', 'none'], sad: ['M132 228 q18 -14 36 0', 'none'], think: ['M140 224 q12 -5 24 2', 'none'],
  wink: ['M128 214 q24 18 46 -4', 'none'], proud: ['M128 214 q22 16 44 0', 'none'],
  laugh: ['M120 208 q30 4 60 0 q-6 36 -30 36 q-24 0 -30 -36z', '#7a2a20', 'M123 209 q27 3 54 0 l-2 8 q-25 3 -50 0z', 'M134 236 q16 -12 32 0 q-16 8 -32 0z'],
};
const BROWS = {
  neutral: ['M92 136 q20 -8 40 -2', 'M168 134 q20 -6 40 2'], smile: ['M92 134 q20 -10 40 -2', 'M168 132 q20 -8 40 2'],
  grin: ['M92 130 q20 -12 40 -2', 'M168 128 q20 -10 40 2'], cool: ['M92 138 q22 -6 42 0', 'M166 132 q20 -10 42 -4'],
  shocked: ['M92 124 q20 -14 40 -4', 'M168 120 q20 -10 40 4'], scared: ['M94 130 q20 -2 38 -14', 'M168 116 q18 12 38 14'],
  worried: ['M94 132 q20 -2 38 -12', 'M168 120 q18 10 38 12'],
  sad: ['M94 130 q20 0 38 -10', 'M168 120 q18 10 38 10'], think: ['M92 134 q20 -6 40 0', 'M168 122 q22 -12 40 -2'],
  wink: ['M92 138 q20 -4 40 2', 'M168 128 q20 -10 40 2'], proud: ['M92 130 q20 -10 40 -2', 'M168 128 q20 -8 40 2'], laugh: ['M92 128 q20 -12 40 -2', 'M168 126 q20 -10 40 2'],
};
// eyes: [scale, upper-lid cover 0..1 (L,R), closed happy arcs (L,R), sweat]
const EYES = { shocked: [1.1, 0, 0], scared: [1.08, 0, 0, 0, 0, 1], worried: [1, .18, .18, 0, 0, 1], sad: [1, .3, .3], cool: [1, .42, .42], think: [1, .22, .1],
  proud: [1, 0, 0, 1, 1], laugh: [1, 0, 0, 1, 1], wink: [1, 0, 0, 1, 0], grin: [1, .05, .05] };
const ARMS = { shocked: [40, -40], scared: [30, -30], worried: [12, -12], proud: [-18, 18], laugh: [20, -20], think: [0, -195] };
export function mountRiya(host) {
  host.innerHTML = RIYA_SVG;
  const q = p => host.querySelector(`[data-part="${p}"]`);
  return { host, body: q('body'), head: q('head'), eyeL: q('eyeL'), eyeR: q('eyeR'), openL: q('openL'), openR: q('openR'), irisL: q('irisL'), irisR: q('irisR'), lidL: q('lidL'), lidR: q('lidR'), closedL: q('closedL'), closedR: q('closedR'), teeth: q('teeth'), tongue: q('tongue'), sweat: q('sweat'), browL: q('browL'), browR: q('browR'), mouth: q('mouth'),
    armL: q('armL'), armR: q('armR'), legL: q('legL'), legR: q('legR'), glasses: q('glasses'), glint: q('glint'), shadow: q('shadow'), pony: q('pony') };
}
export function poseRiya(h, t, { mood = 'smile', glasses = 0, look = [0, 0], wave = false, point = false, talk = 0, bounce = 1, walk = 0 } = {}) {
  const blink = ((t + .3) % 3.1) < .12, E = EYES[mood] ?? [1, 0, 0, 0, 0, 0];
  const lx = Math.max(-7, Math.min(7, look[0])), ly = Math.max(-7, Math.min(7, look[1]));
  const side = (open, iris, lid, closed, cx, cover, shut) => {
    const isShut = shut || blink; open.setAttribute('opacity', isShut ? 0 : 1); closed.setAttribute('opacity', isShut ? 1 : 0);
    closed.setAttribute('d', shut ? `M${cx-20} 176 q20 -22 40 0` : `M${cx-21} 172 q21 8 42 0`);
    open.setAttribute('transform', `translate(${cx} 170) scale(${E[0]}) translate(${-cx} -170)`);
    iris.setAttribute('transform', `translate(${lx} ${ly})`);
    const y = 142 + 54*cover; lid.setAttribute('d', cover > 0 ? `M${cx-26} 138 H${cx+26} V${y} Q${cx} ${y+8} ${cx-26} ${y}z` : '');
  };
  side(h.openL, h.irisL, h.lidL, h.closedL, 112, E[1] ?? 0, !!E[3]); side(h.openR, h.irisR, h.lidR, h.closedR, 188, E[2] ?? 0, !!E[4]);
  h.sweat.setAttribute('opacity', E[5] ? 1 : 0); h.sweat.setAttribute('transform', `translate(0 ${E[5] ? (t*30) % 14 : 0})`);
  const [bl, br] = BROWS[mood] ?? BROWS.neutral; h.browL.setAttribute('d', bl); h.browR.setAttribute('d', br);
  let [d, fill, teeth = '', tongue = ''] = MOUTH[mood] ?? MOUTH.smile;
  if (talk > .06) { const k = Math.min(1, talk), ry = 4 + 11*k, rx = 11 + 5*Math.abs(Math.sin(t*16.7));
    d = `M${150-rx} 218 q${rx} -4 ${2*rx} 0 q0 ${ry*1.6} ${-rx} ${ry*1.6} q${-rx} 0 ${-rx} ${-ry*1.6}z`; fill = '#7a2a20';
    teeth = k > .35 ? `M${152-rx} 218 q${rx-2} -3 ${2*rx-4} 0 l-1 4 q${-rx+3} 2 ${-2*rx+6} 0z` : ''; tongue = `M${150-rx*.6} ${218+ry*1.35} q${rx*.6} ${-ry*.5} ${rx*1.2} 0 q${-rx*.6} ${ry*.25} ${-rx*1.2} 0z`; }
  h.mouth.setAttribute('d', d); h.mouth.setAttribute('fill', fill); h.teeth.setAttribute('d', teeth); h.tongue.setAttribute('d', tongue);
  // sunglasses: on the eyes at 1; slide up, tilt and settle on the hair at 0
  const g = Math.max(0, Math.min(1, glasses)), u = 1 - g, hop = Math.sin(u*Math.PI)*-26;
  h.glasses.setAttribute('transform', `translate(0 ${-u*78 + hop}) rotate(${-14*Math.sin(u*Math.PI) - 4*u} 150 152) translate(150 152) scale(${1 - .12*u}) translate(-150 -152)`);
  h.glint.setAttribute('transform', `translate(${((t*.6) % 3 < .4 ? ((t*.6) % 3)/.4 : 1)*70 - 20} 0)`); h.glint.setAttribute('opacity', g > .9 ? .35 : .2);
  for (const e of [h.eyeL, h.eyeR]) e.setAttribute('opacity', g > .85 ? 0 : 1);
  // arms
  const [aL, aR] = ARMS[mood] ?? [0, 0], sw = walk ? 18*Math.sin(t*9) : 0;
  const rArm = wave ? -118 + 20*Math.sin(t*12) : point ? -70 : (g > 0 && g < 1 ? -150 : aR + 5*Math.sin(t*3.4) - sw);
  h.armR.setAttribute('transform', `rotate(${rArm} 200 272)`); h.armL.setAttribute('transform', `rotate(${aL - 5*Math.sin(t*3.4+1) + sw} 100 272)`);
  if (walk) { h.legL.setAttribute('transform', `translate(0 ${Math.max(0, Math.sin(t*9))*-8})`); h.legR.setAttribute('transform', `translate(0 ${Math.max(0, -Math.sin(t*9))*-8})`); }
  // body acting: idle bob, head tilt per mood
  const bob = Math.sin(t*4.2)*4*bounce, tilt = { scared: -3, cool: -5, think: 8, worried: 4, shocked: 0, laugh: -4, wink: -6, proud: -3 }[mood] ?? 2*Math.sin(t*1.7);
  const sq = (mood === 'shocked' || mood === 'scared') ? 'translate(150 300) scale(.96 1.06) translate(-150 -300)' : mood === 'laugh' ? `translate(0 ${Math.abs(Math.sin(t*14))*-6})` : '';
  h.body.setAttribute('transform', `translate(0 ${bob}) ${sq}`); h.head.setAttribute('transform', `rotate(${tilt} 150 240)`);
  h.shadow.setAttribute('rx', 78 - bob*1.5);
  h.pony?.setAttribute('transform', `rotate(${6*Math.sin(t*3.1)} 200 60)`);
}
