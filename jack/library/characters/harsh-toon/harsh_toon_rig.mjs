// Harsh (official "Desi Toon" design, chosen 2026-11-28): cut-out puppet built from the Gemini parts sheet (parts/*.png)
// plus an SVG face (eyes, brows, nose, mouth) drawn to match H1_turnaround.png.
// Usage (browser):
//   import { mountHarshToon, poseHarshToon } from './harsh_toon_rig.mjs';
//   const h = mountHarshToon(hostDiv, './parts/');        // stage is 900x1500 parts-px; scale the host with CSS
//   poseHarshToon(h, t, { mood:'smile', arms:'down', talk:0, look:[0,0], glasses:'hair', bounce:1, shake:0 });
// Moods: neutral smile grin laugh wink shocked worried angry strain think cool
// arms:  down | present | wave | thumbs | hands_up      glasses: 'hair' | 'eyes'
// talk: 0..1 mouth opening (drive from the voice envelope). shake: 0..1 comic tremble + shake lines.
const INK = '#141011';
export const STAGE = { w: 900, h: 1500 };
const P = {  // part: [left, top, width, height, pivotX, pivotY] in stage px (pivot relative to the part)
  legs: [210, 1040, 479, 426, 240, 0],
  torso: [273, 643, 354, 447, 177, 400],
  hair_back: [177, 56, 547, 538, 273, 500],
  head: [203, 161, 494, 542, 247, 520],
  hair_front: [136, 14, 628, 512, 314, 560],
  sunglasses: [272, 52, 356, 122, 178, 61],
  armR_down: [536, 652, 281, 479, 58, 36], armL_down: [83, 652, 281, 479, 223, 36],
  armR_present: [540, 646, 408, 364, 52, 42], armL_present: [-48, 646, 408, 364, 356, 42],
  armL_bent: [190, 664, 198, 367, 150, 30], thumbs: [262, 900, 198, 219, 60, 190],
  hands_up: [222, 330, 468, 323, 234, 300],
};
const FILE = { armR_down: 'arm_down', armL_down: 'arm_down_L', armR_present: 'arm_present', armL_present: 'arm_present_L', armL_bent: 'arm_bent_nohand', thumbs: 'hand_thumbsup', hands_up: 'hands_up_pair' };
const MIRROR = new Set();

function img(base, name) {
  const [l, t, w, h, px, py] = P[name];
  const e = document.createElement('img');
  e.src = base + (FILE[name] || name) + '.png';
  Object.assign(e.style, { position: 'absolute', left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px', transformOrigin: `${MIRROR.has(name) ? w - px : px}px ${py}px` });
  if (MIRROR.has(name)) e.dataset.mirror = '1';
  return e;
}
function group(name, l, t, w, h, ox, oy) {
  const g = document.createElement('div');
  Object.assign(g.style, { position: 'absolute', left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px', transformOrigin: `${ox}px ${oy}px` });
  g.dataset.part = name; return g;
}

// ---------- face (SVG in head-part coordinates 494x542) ----------
const EYE = { L: [170, 342], R: [324, 342] };
function eyeOpen([cx, cy], { lid = 0, look = [0, 0], wide = 1, small = false }) {
  const rx = 46 * wide, ry = 50 * wide;
  const id = 'c' + cx + Math.round(lid * 100) + Math.round(wide * 10) + (small ? 's' : '');
  const lx = cx + look[0] * 10, ly = cy + 4 + look[1] * 8, ir = small ? 14 : 38;
  let s = `<clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>`;
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff"/>`;
  s += `<g clip-path="url(#${id})"><circle cx="${lx}" cy="${ly}" r="${ir}" fill="#3b2a22"/><circle cx="${lx}" cy="${ly}" r="${ir * 0.6}" fill="#0d0a09"/>` +
    `<circle cx="${lx - ir * 0.38}" cy="${ly - ir * 0.42}" r="${small ? 4 : 10}" fill="#fff"/><circle cx="${lx + ir * 0.4}" cy="${ly + ir * 0.4}" r="${small ? 2 : 4.5}" fill="#fff"/>`;
  if (lid > 0) s += `<rect x="${cx - rx - 2}" y="${cy - ry - 2}" width="${2 * rx + 4}" height="${(2 * ry + 4) * lid}" fill="#e09c78"/>`;
  s += `</g><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="5"/>`;
  const ty = cy - ry * (1 - 2 * lid) ;
  s += `<path d="M${cx - rx - 4} ${cy - ry * 0.15 + lid * ry} Q${cx} ${ty - 14} ${cx + rx + 4} ${cy - ry * 0.15 + lid * ry}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
  return s;
}
const arc = ([cx, cy], up = true) => `<path d="M${cx - 36} ${cy + (up ? 8 : -4)} Q${cx} ${cy + (up ? -30 : 22)} ${cx + 36} ${cy + (up ? 8 : -4)}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>`;
const squeeze = ([cx, cy], d) => `<path d="M${cx - d * 34} ${cy - 18} L${cx + d * 26} ${cy} L${cx - d * 34} ${cy + 18}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
function brow([cx, cy], side, inner, outer) {  // side: +1 = brow on the left eye (inner end at right)
  const xi = cx + side * 44, xo = cx - side * 50, yi = cy - 74 + inner, yo = cy - 66 + outer, ym = (yi + yo) / 2 - 14;
  return `<path d="M${xo} ${yo + 2} Q${cx} ${ym - 16} ${xi} ${yi - 12} Q${xi + side * 9} ${yi + 2} ${xi} ${yi + 14} Q${cx} ${ym + 12} ${xo} ${yo + 10} Q${xo - side * 7} ${yo + 6} ${xo} ${yo + 2}Z" fill="${INK}"/>`;
}
const BROW = { neutral: [0, 0, 0, 0], smile: [-4, -6, -4, -6], grin: [-8, -8, -8, -8], laugh: [-14, -6, -14, -6], wink: [-6, -8, 10, 4], shocked: [-26, -18, -26, -18],
  worried: [-22, 8, -22, 8], angry: [20, -8, 20, -8], strain: [24, -10, 24, -10], think: [4, 0, -18, -14], cool: [6, 2, -10, -6] };
function mouthPath(mood, talk) {
  const cx = 247, y = 458;
  if (talk > 0.06 && !['laugh', 'shocked', 'strain'].includes(mood)) {
    const k = Math.min(1, talk), w = 30 + 8 * k, h = 8 + 34 * k;
    return `<path d="M${cx - w} ${y - 4} Q${cx} ${y + 4} ${cx + w} ${y - 4} Q${cx + w * .8} ${y + h} ${cx} ${y + h + 4} Q${cx - w * .8} ${y + h} ${cx - w} ${y - 4}Z" fill="#5c1a17" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` +
      (k > .3 ? `<path d="M${cx - w + 6} ${y - 2} Q${cx} ${y + 5} ${cx + w - 6} ${y - 2} L${cx + w - 9} ${y + 6} Q${cx} ${y + 11} ${cx - w + 9} ${y + 6}Z" fill="#fff"/>` : '') +
      `<path d="M${cx - w * .5} ${y + h} Q${cx} ${y + h * .55} ${cx + w * .5} ${y + h} Q${cx} ${y + h + 4} ${cx - w * .5} ${y + h}Z" fill="#e06b62"/>`;
  }
  const open = (w, h, teeth = true, tongue = true) => `<path d="M${cx - w} ${y - 8} Q${cx} ${y + 2} ${cx + w} ${y - 8} Q${cx + w * .8} ${y + h} ${cx} ${y + h + 4} Q${cx - w * .8} ${y + h} ${cx - w} ${y - 8}Z" fill="#5c1a17"/>` +
    (teeth ? `<path d="M${cx - w + 6} ${y - 6} Q${cx} ${y + 3} ${cx + w - 6} ${y - 6} L${cx + w - 9} ${y + 5} Q${cx} ${y + 11} ${cx - w + 9} ${y + 5}Z" fill="#fff"/>` : '') +
    (tongue ? `<path d="M${cx - w * .5} ${y + h} Q${cx} ${y + h * .5} ${cx + w * .5} ${y + h} Q${cx} ${y + h + 5} ${cx - w * .5} ${y + h}Z" fill="#e06b62"/>` : '') +
    `<path d="M${cx - w} ${y - 8} Q${cx} ${y + 2} ${cx + w} ${y - 8} Q${cx + w * .8} ${y + h} ${cx} ${y + h + 4} Q${cx - w * .8} ${y + h} ${cx - w} ${y - 8}Z" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  switch (mood) {
    case 'neutral': return `<path d="M${cx - 26} ${y} Q${cx} ${y + 4} ${cx + 26} ${y - 2}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
    case 'smile': case 'cool': return `<path d="M${cx - 44} ${y - 10} Q${cx} ${y + 22} ${cx + 44} ${y - 12}" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/><path d="M${cx - 12} ${y + 26} q12 5 24 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    case 'grin': case 'wink': return open(44, 34);
    case 'laugh': return open(54, 56);
    case 'shocked': return `<ellipse cx="${cx}" cy="${y + 10}" rx="20" ry="28" fill="#5c1a17" stroke="${INK}" stroke-width="5"/><path d="M${cx - 11} ${y + 28} q11 -10 22 0" fill="#e06b62"/>`;
    case 'worried': return `<path d="M${cx - 30} ${y + 8} Q${cx - 15} ${y - 6} ${cx} ${y + 4} Q${cx + 15} ${y - 6} ${cx + 30} ${y + 8}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
    case 'angry': return `<path d="M${cx - 30} ${y + 10} Q${cx} ${y - 10} ${cx + 30} ${y + 10}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    case 'think': return `<path d="M${cx - 10} ${y + 2} Q${cx + 14} ${y - 4} ${cx + 30} ${y + 6}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
    case 'strain': {
      let s = `<rect x="${cx - 46}" y="${y - 14}" width="92" height="36" rx="12" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M${cx - 46} ${y + 4} H${cx + 46}" stroke="${INK}" stroke-width="3.5"/>`;
      for (const dx of [-27, -9, 9, 27]) s += `<path d="M${cx + dx} ${y - 13} V${y + 21}" stroke="${INK}" stroke-width="3"/>`;
      return s;
    }
  }
  return '';
}
function faceSVG(mood, { talk = 0, look = [0, 0], blink = false, glasses = 'hair' }) {
  const B = BROW[mood] || BROW.neutral;
  let eyes = '';
  if (glasses === 'eyes') eyes = '';
  else if (blink || mood === 'laugh') eyes = arc(EYE.L) + arc(EYE.R);
  else if (mood === 'wink') eyes = eyeOpen(EYE.L, { look }) + arc(EYE.R);
  else if (mood === 'strain') eyes = squeeze(EYE.L, 1) + squeeze(EYE.R, -1);
  else {
    const o = { look, lid: { cool: .38, worried: .12, angry: .3, think: .2 }[mood] || 0, wide: mood === 'shocked' ? 1.12 : 1, small: mood === 'shocked' };
    eyes = eyeOpen(EYE.L, mood === 'think' ? { ...o, look: [.8, -.8] } : o) + eyeOpen(EYE.R, mood === 'think' ? { ...o, look: [.8, -.8] } : o);
  }
  const fx = {
    laugh: `<path d="M${EYE.L[0] - 46} ${EYE.L[1] + 8} q-9 15 0 22 q9 -7 0 -22z M${EYE.R[0] + 46} ${EYE.R[1] + 8} q-9 15 0 22 q9 -7 0 -22z" fill="#9fdcff" stroke="${INK}" stroke-width="3"/>`,
    strain: `<path d="M230 262 q8 10 4 22 M264 262 q-8 10 -4 22" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    angry: `<path d="M236 266 l8 14 l8 -14" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  }[mood] || '';
  const blush = ['smile', 'grin', 'laugh', 'wink'].includes(mood) ? `<ellipse cx="128" cy="396" rx="26" ry="12" fill="#ff7a6b" opacity=".32"/><ellipse cx="366" cy="396" rx="26" ry="12" fill="#ff7a6b" opacity=".32"/>` : '';
  return `<svg viewBox="0 0 494 542" width="494" height="542" style="position:absolute;left:0;top:0;overflow:visible">${blush}${eyes}
   ${brow(EYE.L, 1, B[0], B[1])}${brow(EYE.R, -1, B[2], B[3])}
   <path d="M254 372 Q242 404 250 414 Q260 418 268 410" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
   ${mouthPath(mood, talk)}${fx}</svg>`;
}
function fxSVG(mood, shake, t) {
  const sw = (x, y, s = 1) => `<path d="M${x} ${y} q${14 * s} ${22 * s} 0 ${36 * s} q${-14 * s} ${-12 * s} 0 ${-36 * s}z" fill="#bfe8ff" stroke="${INK}" stroke-width="4"/>`;
  const lines = (x, y, d) => `<path d="M${x} ${y} q${d * 16} 22 0 44 q${-d * 16} 22 0 44" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M${x + d * 30} ${y + 14} q${d * 13} 18 0 36 q${-d * 13} 18 0 36" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
  let s = '';
  if (['shocked', 'worried', 'strain'].includes(mood)) s += sw(640, 300 + (t * 60 % 30));
  if (mood === 'strain') s += sw(250, 480, .8);
  if (mood === 'shocked') s += `<path d="M140 250 l-40 -26 M160 190 l-26 -40 M760 250 l40 -26 M740 190 l26 -40" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
  if (shake > 0) s += `<g opacity="${shake}">${lines(70, 330, -1)}${lines(830, 330, 1)}${lines(110, 820, -1)}${lines(790, 820, 1)}</g>`;
  return `<svg viewBox="0 0 900 1500" width="900" height="1500" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none">${s}</svg>`;
}

export function mountHarshToon(host, base = './parts/') {
  host.innerHTML = '';
  const stage = document.createElement('div');
  Object.assign(stage.style, { position: 'relative', width: STAGE.w + 'px', height: STAGE.h + 'px' });
  host.appendChild(stage);
  const shadow = document.createElement('div');
  Object.assign(shadow.style, { position: 'absolute', left: '230px', top: '1430px', width: '440px', height: '56px', borderRadius: '50%', background: 'rgba(0,0,0,.28)', filter: 'blur(4px)' });
  stage.appendChild(shadow);
  const body = group('body', 0, 0, STAGE.w, STAGE.h, 450, 1460); stage.appendChild(body);
  const parts = {};
  const add = (parent, name) => { const e = img(base, name); parent.appendChild(e); parts[name] = e; return e; };
  add(body, 'legs');
  const upper = group('upper', 0, 0, STAGE.w, STAGE.h, 450, 1060); body.appendChild(upper);
  add(upper, 'armL_present'); add(upper, 'armR_present'); add(upper, 'hands_up');
  add(upper, 'torso');
  add(upper, 'armL_down'); add(upper, 'armR_down'); add(upper, 'armL_bent'); add(upper, 'thumbs');
  const head = group('head', 0, 0, STAGE.w, STAGE.h, 450, 690); upper.appendChild(head); head.dataset.scale = '1.1';
  add(head, 'hair_back'); add(head, 'head');
  const face = document.createElement('div'); Object.assign(face.style, { position: 'absolute', left: P.head[0] + 'px', top: P.head[1] + 'px', width: '494px', height: '542px' }); head.appendChild(face);
  add(head, 'hair_front');
  const glassesEyes = document.createElement('img'); glassesEyes.src = base + 'sunglasses.png';
  Object.assign(glassesEyes.style, { position: 'absolute', left: '245px', top: '440px', width: '410px', height: '141px', display: 'none' }); head.appendChild(glassesEyes);
  add(head, 'sunglasses');
  const fx = document.createElement('div'); Object.assign(fx.style, { position: 'absolute', left: 0, top: 0 }); stage.appendChild(fx);
  return { stage, body, upper, head, face, fx, parts, glassesEyes, shadow };
}

export function poseHarshToon(h, t, { mood = 'smile', arms = 'down', talk = 0, look = [0, 0], glasses = 'hair', bounce = 1, shake = 0, tilt = null } = {}) {
  const blink = ((t + 0.4) % 3.3) < 0.11;
  h.face.innerHTML = faceSVG(mood, { talk, look, blink, glasses });
  h.fx.innerHTML = fxSVG(mood, shake, t);
  const show = (n, v) => { h.parts[n].style.display = v ? 'block' : 'none'; };
  const rot = (n, deg) => { const m = h.parts[n].dataset.mirror ? 'scaleX(-1) ' : ''; h.parts[n].style.transform = `${m}rotate(${m ? -deg : deg}deg)`; };
  ['armL_down', 'armR_down', 'armL_present', 'armR_present', 'armL_bent', 'thumbs', 'hands_up'].forEach(n => show(n, false));
  const sway = Math.sin(t * 3.1) * 2.5;
  if (arms === 'down') { show('armL_down', 1); show('armR_down', 1); rot('armL_down', -sway); rot('armR_down', sway); }
  if (arms === 'present') { show('armL_down', 1); show('armR_present', 1); rot('armL_down', -sway); rot('armR_present', 8 + Math.sin(t * 2.4) * 4); }
  if (arms === 'wave') { show('armL_down', 1); show('armR_present', 1); rot('armL_down', -sway); rot('armR_present', -62 + Math.sin(t * 11) * 14); }
  if (arms === 'thumbs') { show('armL_bent', 1); show('thumbs', 1); show('armR_down', 1); rot('armR_down', sway); }
  if (arms === 'hands_up') { show('armL_present', 1); show('armR_present', 1); const j = Math.sin(t * 9) * 4; rot('armL_present', 96 + j); rot('armR_present', -96 - j); }
  // sunglasses: on hair or on eyes
  h.parts.sunglasses.style.display = glasses === 'hair' ? 'block' : 'none';
  h.glassesEyes.style.display = glasses === 'eyes' ? 'block' : 'none';
  // body acting
  const bob = Math.sin(t * 4.2) * 6 * bounce;
  const tr = shake > 0 ? `translate(${Math.sin(t * 70) * 5 * shake}px, 0)` : '';
  const sq = mood === 'shocked' ? 'scale(.97,1.04)' : mood === 'laugh' ? `translateY(${-Math.abs(Math.sin(t * 13)) * 10}px)` : '';
  h.body.style.transform = `${tr} translateY(${bob}px) ${sq}`;
  h.upper.style.transform = `rotate(${Math.sin(t * 1.6) * 1.2 * bounce}deg)`;
  const tl = tilt ?? ({ think: 6, worried: 4, wink: -5, cool: -4, laugh: -3, shocked: 0 }[mood] ?? Math.sin(t * 1.7) * 2);
  h.head.style.transform = `rotate(${tl}deg) translateY(${talk * -3}px) scale(1.1)`;
  h.shadow.style.transform = `scaleX(${1 - bob / 120})`;
}
