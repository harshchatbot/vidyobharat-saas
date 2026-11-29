// Harsh: The Technology Fiction's human friend. An original 2.5D chibi (big head, small body), cool college
// student with sunglasses. Bit lives inside the machine; Harsh lives the real-life moment.
// Usage: import { mountHarsh, poseHarsh } from './harsh.mjs';
//   const h = mountHarsh(document.getElementById('harsh'));
//   poseHarsh(h, t, { mood:'cool', glasses:1, look:[0,0], wave:false, point:false, talk:0, bounce:1 });
// Moods: neutral | smile | grin | cool | shocked | scared | worried | sad | think | wink | proud | laugh
// v1.1 (2026-11-27): real closed-eye arcs for laugh/proud/wink, upper eyelids instead of squashed eyes, teeth + tongue, sweat drop, jacket/shoe detail.
// glasses: 1 = on his eyes, 0 = pushed up onto his hair (animate 1 -> 0 for the "glasses off" reveal).
// talk: 0..1 mouth opening from the narration envelope.
export const HARSH_SVG = `
<svg viewBox="0 0 300 460" width="300" height="460" style="overflow:visible">
 <defs>
  <radialGradient id="hSkin" cx="45%" cy="35%" r="75%"><stop offset="0" stop-color="#f1c39b"/><stop offset=".7" stop-color="#d89a6c"/><stop offset="1" stop-color="#b97b52"/></radialGradient>
  <linearGradient id="hHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a22"/><stop offset="1" stop-color="#140d0a"/></linearGradient>
  <linearGradient id="hDenim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a6fa8"/><stop offset="1" stop-color="#2c4876"/></linearGradient>
  <linearGradient id="hLens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3440"/><stop offset=".55" stop-color="#0c1016"/><stop offset="1" stop-color="#1d2631"/></linearGradient>
  <radialGradient id="hIris" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#8a4f25"/><stop offset=".6" stop-color="#4a2611"/><stop offset="1" stop-color="#1a0c05"/></radialGradient>
 </defs>
 <ellipse data-part="shadow" cx="150" cy="448" rx="78" ry="12" fill="#000" opacity=".28"/>
 <g data-part="body">
  <!-- legs: cargo pants + chunky sneakers -->
  <g data-part="legL"><rect x="112" y="350" width="34" height="70" rx="12" fill="#3b3f46"/><rect x="114" y="388" width="14" height="14" rx="3" fill="#2c3036"/>
   <path d="M100 418 h52 a10 10 0 0 1 10 10 v8 h-70 v-6 a12 12 0 0 1 8 -12z" fill="#f4f1ea"/><rect x="92" y="434" width="70" height="7" rx="3" fill="#e0402f"/><path d="M116 422 l10 6 M124 420 l10 6" stroke="#c9c3b6" stroke-width="3" stroke-linecap="round"/></g>
  <g data-part="legR"><rect x="154" y="350" width="34" height="70" rx="12" fill="#3b3f46"/><rect x="172" y="388" width="14" height="14" rx="3" fill="#2c3036"/>
   <path d="M148 418 h52 a12 12 0 0 1 8 12 v6 h-70 v-8 a10 10 0 0 1 10 -10z" fill="#f4f1ea"/><rect x="138" y="434" width="70" height="7" rx="3" fill="#e0402f"/></g>
  <!-- torso: saffron tee with a lightning print under an open denim jacket -->
  <path d="M104 262 q46 -18 92 0 l10 96 h-112z" fill="#f2a33a"/>
  <path d="M154 284 l-14 26 h12 l-8 24 l22 -32 h-12 l10 -18z" fill="#fff4dc" opacity=".95"/>
  <path d="M104 262 q-14 4 -18 22 l-6 76 h44 l4 -92z" fill="url(#hDenim)"/><path d="M196 262 q14 4 18 22 l6 76 h-44 l-4 -92z" fill="url(#hDenim)"/>
  <path d="M120 266 l10 34 M180 266 l-10 34" stroke="#203a63" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M104 262 l20 22 l-4 -26z M196 262 l-20 22 l4 -26z" fill="#5c83bd"/><path d="M92 300 l-4 50 M208 300 l4 50" stroke="#8fb0e0" stroke-width="2" stroke-dasharray="5 5"/><circle cx="190" cy="300" r="7" fill="#ffd23f"/><text x="190" y="303" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="8" fill="#203a63">TF</text>
  <!-- arms (pivot at the shoulders) -->
  <g data-part="armL"><path d="M100 272 q-26 30 -30 70" stroke="url(#hDenim)" stroke-width="26" fill="none" stroke-linecap="round"/><circle cx="70" cy="346" r="14" fill="url(#hSkin)"/></g>
  <!-- head -->
  <g data-part="head">
   <rect x="136" y="236" width="28" height="30" rx="10" fill="#c98d61"/>
   <path data-part="hairBack" d="M44 160 q-10 -60 20 -96 l-8 -28 l32 14 q20 -26 52 -30 l10 -26 l18 24 q36 0 60 20 l28 -12 l-6 32 q32 34 24 102 q-4 40 -18 60 h-174 q-14 -20 -18 -60z" fill="url(#hHair)"/>
   <ellipse cx="52" cy="160" rx="16" ry="22" fill="#d89a6c"/><ellipse cx="248" cy="160" rx="16" ry="22" fill="#d89a6c"/>
   <ellipse cx="150" cy="158" rx="98" ry="92" fill="url(#hSkin)"/>
   <!-- eyes (big anime eyes, hidden behind the glasses when they are on) -->
   <clipPath id="hClipL"><ellipse cx="112" cy="170" rx="22" ry="27"/></clipPath><clipPath id="hClipR"><ellipse cx="188" cy="170" rx="22" ry="27"/></clipPath>
   <g data-part="eyeL"><g data-part="openL"><ellipse cx="112" cy="170" rx="22" ry="27" fill="#fff"/>
    <g clip-path="url(#hClipL)"><g data-part="irisL"><ellipse cx="114" cy="173" rx="15" ry="19" fill="url(#hIris)"/><circle cx="114" cy="175" r="7" fill="#0b0604"/><circle cx="108" cy="164" r="6" fill="#fff"/><circle cx="120" cy="182" r="2.5" fill="#fff"/></g>
     <path data-part="lidL" d="" fill="#e2a982"/></g>
    <path d="M89 160 q22 -22 46 -4" stroke="#140d0a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M89 160 l-7 -4" stroke="#140d0a" stroke-width="3.5" stroke-linecap="round"/></g>
    <path data-part="closedL" d="M92 174 q20 -20 40 0" stroke="#140d0a" stroke-width="6" fill="none" stroke-linecap="round"/></g>
   <g data-part="eyeR"><g data-part="openR"><ellipse cx="188" cy="170" rx="22" ry="27" fill="#fff"/>
    <g clip-path="url(#hClipR)"><g data-part="irisR"><ellipse cx="186" cy="173" rx="15" ry="19" fill="url(#hIris)"/><circle cx="186" cy="175" r="7" fill="#0b0604"/><circle cx="180" cy="164" r="6" fill="#fff"/><circle cx="192" cy="182" r="2.5" fill="#fff"/></g>
     <path data-part="lidR" d="" fill="#e2a982"/></g>
    <path d="M165 156 q24 -18 46 4" stroke="#140d0a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M211 160 l7 -4" stroke="#140d0a" stroke-width="3.5" stroke-linecap="round"/></g>
    <path data-part="closedR" d="M168 174 q20 -20 40 0" stroke="#140d0a" stroke-width="6" fill="none" stroke-linecap="round"/></g>
   <path data-part="browL" d="" stroke="#140d0a" stroke-width="7" fill="none" stroke-linecap="round"/>
   <path data-part="browR" d="" stroke="#140d0a" stroke-width="7" fill="none" stroke-linecap="round"/>
   <path d="M146 192 q8 8 0 13 q-4 1 -6 -1" stroke="#b97b52" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="150" cy="238" rx="40" ry="8" fill="#b97b52" opacity=".18"/>
   <ellipse cx="96" cy="206" rx="14" ry="8" fill="#ff8a7a" opacity=".35"/><ellipse cx="204" cy="206" rx="14" ry="8" fill="#ff8a7a" opacity=".35"/>
   <g data-part="mouthG"><path data-part="mouth" d="" stroke="#5a2018" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path data-part="teeth" d="" fill="#fff"/><path data-part="tongue" d="" fill="#e8706a"/></g>
   <path data-part="sweat" d="M236 112 q10 16 0 24 q-10 -8 0 -24z" fill="#9fd8ff" stroke="#5aa6d6" stroke-width="2" opacity="0"/>
   <!-- front hair: side-swept spiky fringe with a highlight streak -->
   <path d="M54 132 q20 -70 96 -84 q70 -6 100 52 q6 20 2 44 q-16 -34 -40 -44 q4 18 -4 30 q-14 -26 -40 -32 q2 16 -8 26 q-16 -24 -44 -26 q4 18 -6 30 q-12 -14 -30 -18 q-10 10 -26 22z" fill="url(#hHair)"/>
   <path d="M150 52 q40 4 66 34" stroke="#7a5a48" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
   <path d="M150 48 q-6 -22 10 -34 q-2 16 8 26z" fill="#140d0a"/>
   <!-- sunglasses -->
   <g data-part="glasses">
    <path d="M70 152 h160" stroke="#0c1016" stroke-width="7" stroke-linecap="round"/>
    <path d="M74 150 q2 -6 10 -6 h52 q8 0 8 8 q-2 30 -34 32 q-34 0 -36 -34z" fill="url(#hLens)" stroke="#05070a" stroke-width="4"/>
    <path d="M156 150 q0 -6 8 -6 h52 q8 0 10 6 q-2 34 -36 34 q-32 -2 -34 -34z" fill="url(#hLens)" stroke="#05070a" stroke-width="4"/>
    <path data-part="glint" d="M86 154 l18 -6 l-10 22z M168 154 l18 -6 l-10 22z" fill="#ffffff" opacity=".35"/>
   </g>
  </g>
  <g data-part="armR"><path d="M200 272 q26 30 30 70" stroke="url(#hDenim)" stroke-width="26" fill="none" stroke-linecap="round"/><circle cx="230" cy="346" r="14" fill="url(#hSkin)"/>
   <rect x="218" y="324" width="22" height="9" rx="3" fill="#1d2631"/></g>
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
export function mountHarsh(host) {
  host.innerHTML = HARSH_SVG;
  const q = p => host.querySelector(`[data-part="${p}"]`);
  return { host, body: q('body'), head: q('head'), eyeL: q('eyeL'), eyeR: q('eyeR'), openL: q('openL'), openR: q('openR'), irisL: q('irisL'), irisR: q('irisR'), lidL: q('lidL'), lidR: q('lidR'), closedL: q('closedL'), closedR: q('closedR'), teeth: q('teeth'), tongue: q('tongue'), sweat: q('sweat'), browL: q('browL'), browR: q('browR'), mouth: q('mouth'),
    armL: q('armL'), armR: q('armR'), legL: q('legL'), legR: q('legR'), glasses: q('glasses'), glint: q('glint'), shadow: q('shadow') };
}
export function poseHarsh(h, t, { mood = 'smile', glasses = 1, look = [0, 0], wave = false, point = false, talk = 0, bounce = 1, walk = 0 } = {}) {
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
}
