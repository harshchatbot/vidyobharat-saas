// Action rig: the toon cast doing real things (typing, riding, searching...) instead of standing in a pose.
// Head = the character's own toon head (library/characters/toon-cast/<id>/heads, cut by cut_heads.py). Body = drawn here
// in the same flat style, with two-bone arms and legs that move. Feet are at (0,0), up is negative, a figure is 740 tall
// and faces right; the scene places it with translate/scale and `flip` turns it to the left.
import { obj } from './objects.mjs';

const INK = '#1b1430', SW = 7;
const P = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const rot = ([x, y], deg) => { const r = deg*Math.PI/180, c = Math.cos(r), s = Math.sin(r); return [x*c - y*s, x*s + y*c]; };
const osc = (t, hz, ph = 0) => Math.sin((t*hz + ph)*Math.PI*2);
const sat = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, u) => a + (b - a)*u;

// sh / hip = height of the shoulder and hip line, arm / leg = length of one bone, sw / hw = half widths of the torso
const CHIBI = { sh: 376, hip: 211, arm: 92, leg: 100, sw: 74, hw: 58, limb: 40, leglimb: 46 };
const ELDER = { sh: 458, hip: 259, arm: 108, leg: 124, sw: 88, hw: 76, limb: 46, leglimb: 50 };
const LOOKS = {
  harsh: { ...CHIBI, figH: 1235, skin: '#d98f62', sleeve: '#4a6a92', top: '#4a6a92', leg_c: '#2f3b52', shoe: '#f4f4f4',
    art: (H, w) => `<path d="M-24 ${-H} L-30 6 H30 L24 ${-H}Z" fill="#ff9f1c"/><path d="M-24 ${-H} L-30 6 M24 ${-H} L30 6" stroke="${INK}" stroke-width="5"/><path d="M-24 ${-H} L-52 ${-H + 34} L-34 ${-H + 50}Z M24 ${-H} L52 ${-H + 34} L34 ${-H + 50}Z" fill="#5f82ad" stroke="${INK}" stroke-width="4"/><rect x="${-w + 14}" y="${-H*.55}" width="26" height="24" rx="4" fill="#5f82ad" stroke="${INK}" stroke-width="3"/>` },
  sallu: { ...CHIBI, figH: 1191, skin: '#cf8558', sleeve: '#b3262e', top: '#b3262e', leg_c: '#27406b', shoe: '#e8e8e8',
    art: (H, w) => [-.8, -.55, .55, .8].map(k => `<path d="M${w*k} ${-H + 8} V4" stroke="#5e1218" stroke-width="9" opacity=".7"/>`).join('') + [.25, .5, .75].map(k => `<path d="M${-w + 4} ${-H*k} H${w - 4}" stroke="#5e1218" stroke-width="9" opacity=".7"/>`).join('')
      + `<path d="M-24 ${-H} L-28 6 H28 L24 ${-H}Z" fill="#fff"/><path d="M-24 ${-H} L-28 6 M24 ${-H} L28 6" stroke="${INK}" stroke-width="5"/><path d="M-20 ${-H + 4} Q0 ${-H + 60} 20 ${-H + 4}" fill="none" stroke="#e0a526" stroke-width="6"/>` },
  patel: { ...CHIBI, figH: 1079, sw: 80, hw: 74, skin: '#dd9468', sleeve: '#b9d7f2', top: '#b9d7f2', leg_c: '#5a6270', shoe: '#5b3a22', belly: 14,
    art: (H, w) => `<path d="M0 ${-H + 10} V4" stroke="${INK}" stroke-width="4"/>${[.3, .55, .8].map(k => `<circle cx="8" cy="${-H*(1 - k)}" r="4" fill="${INK}"/>`).join('')}<path d="M-30 ${-H} L0 ${-H + 34} L30 ${-H} L44 ${-H + 22} L14 ${-H + 48} L0 ${-H + 34} L-14 ${-H + 48} L-44 ${-H + 22}Z" fill="#d7e9fa" stroke="${INK}" stroke-width="4"/><rect x="22" y="${-H*.62}" width="32" height="34" rx="4" fill="#a7c8e6" stroke="${INK}" stroke-width="3"/><path d="M32 ${-H*.62 - 10} v18 M42 ${-H*.62 - 10} v18" stroke="#1f5fa8" stroke-width="6"/><rect x="${-w + 4}" y="-8" width="${2*w - 8}" height="15" fill="#4a2e1a"/><rect x="-12" y="-10" width="24" height="19" rx="4" fill="#ffd166" stroke="${INK}" stroke-width="3"/>` },
  pandit: { ...ELDER, figH: 1190, skin: '#c98158', sleeve: '#fbfaf5', top: '#fbfaf5', leg_c: '#f3ead6', shoe: '#8a4b2d', skirt: { s: .86, w: 40, c: '#f3ead6', line: '#ff9f1c' },
    art: (H, w) => `<path d="M0 ${-H + 20} V${-H*.4}" stroke="#b9b4a5" stroke-width="4"/><path d="M${w - 46} ${-H} Q${w - 60} ${-H*.5} ${w - 44} 6 H${w - 4} Q${w + 2} ${-H*.5} ${w - 8} ${-H + 6}Z" fill="#ff8c1a" stroke="${INK}" stroke-width="5"/>${Array.from({ length: 13 }, (_, i) => { const a = Math.PI*i/12; return `<circle cx="${-38*Math.cos(a)}" cy="${-H + 6 + 88*Math.sin(a)}" r="9" fill="#7a4326" stroke="${INK}" stroke-width="3"/>`; }).join('')}` },
  anu: { ...ELDER, figH: 1209, sh: 544, hip: 311, arm: 118, leg: 150, sw: 66, hw: 58, limb: 38, leglimb: 40, skin: '#d99a72', sleeve: '#1f7f8c', top: '#1f7f8c', leg_c: '#e3b52a', shoe: '#b0742f', neck: 34, hair: true,
    skirt: { s: .52, w: 44, c: '#1f7f8c', line: '#e3b52a' },
    art: (H, w) => `<path d="M-18 ${-H} L0 ${-H + 52} L18 ${-H}Z" fill="#d99a72" stroke="${INK}" stroke-width="4"/><path d="M${w - 42} ${-H} L${w - 48} 6 H${w - 8} L${w - 10} ${-H + 4}Z" fill="#e3b52a" stroke="${INK}" stroke-width="5"/>` },
  neelu: { ...CHIBI, figH: 1085, skin: '#e8a27c', sleeve: '#e85f8e', top: '#e85f8e', leg_c: '#7a2f45', shoe: '#8a4b2d', skirt: { s: .55, w: 42, c: '#e85f8e', line: '#ffd166' }, braid: true,
    art: (H, w) => `<path d="M-52 ${-H - 10} Q0 ${-H + 46} 52 ${-H - 10} L50 ${-H + 22} Q0 ${-H + 72} -50 ${-H + 22}Z" fill="#c9502a" stroke="${INK}" stroke-width="5"/><path d="M8 ${-H + 44} L4 -50 H44 L42 ${-H + 34}Z" fill="#c9502a" stroke="${INK}" stroke-width="5"/><path d="M8 -70 H42 M9 -90 H42" stroke="#3f7d3a" stroke-width="7"/>` },
  aditi: { ...CHIBI, figH: 929, skin: '#d8926a', sleeve: '#8d3f97', top: '#8d3f97', leg_c: '#27304a', shoe: '#f4f4f4',
    art: (H, w) => `<path d="M-14 ${-H} L0 ${-H + 38} L14 ${-H}Z" fill="#d8926a" stroke="${INK}" stroke-width="4"/><path d="M-22 ${-H + 2} L4 ${-H*.42} L30 ${-H + 2}" fill="none" stroke="#2b3f7a" stroke-width="8"/><rect x="-16" y="${-H*.44}" width="40" height="50" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="-6" y="${-H*.44 + 10}" width="20" height="18" fill="#d8926a"/>` },
  moudi: { ...ELDER, figH: 1146, sh: 444, hip: 259, skin: '#dd9970', sleeve: '#fdfdfd', top: '#fdfdfd', leg_c: '#f4e7d0', shoe: '#8a4b2d', bun: true, skirt: { s: .93, w: 42, c: '#f6ead6', line: '#a8242e' },
    art: (H, w) => `<path d="M-34 ${-H} L-26 6 H40 L34 ${-H}Z" fill="#f6ead6"/><path d="M-34 ${-H} L30 ${-H*.45} L36 ${-H}Z" fill="#a8242e"/><path d="M-34 ${-H} L-26 6 M34 ${-H} L40 6" stroke="${INK}" stroke-width="5"/><path d="M-36 ${-H + 2} Q-44 ${-H*.45} -12 ${-H*.4} M36 ${-H + 2} Q46 ${-H*.6} 40 ${-H*.38}" fill="none" stroke="#3a3f4a" stroke-width="9"/><circle cx="40" cy="${-H*.34}" r="13" fill="#c9ccd1" stroke="${INK}" stroke-width="4"/>` },
};
const DIR = { panditji: 'pandit', patelsir: 'patel' };
const MOOD_HEAD = { laugh: 'laugh', grin: 'laugh', proud: 'laugh', happy: 'laugh', love: 'laugh', wave: 'laugh', shocked: 'shocked', scared: 'shocked', panic: 'shocked',
  worried: 'shocked', sad: 'shocked', angry: 'angry' };
export const lookOf = who => LOOKS[DIR[who] ?? who];

/** Two bones from a to b: returns the bend point and the reachable end. dir = +1 / -1 picks the bend side. */
function ik(a, b, l, dir) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const max = 2*l - 1;
  if (d > max) { b = [a[0] + dx/d*max, a[1] + dy/d*max]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = max; }
  const h = Math.sqrt(Math.max(0, l*l - d*d/4));
  return [[a[0] + dx/2 - dy/d*h*dir, a[1] + dy/2 + dx/d*h*dir], b];
}
const limb = (pts, w, c) => { const d = 'M' + pts.map(P).join(' L');
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 2*SW}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; };
const hand = ([x, y], L, r = 21) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${L.skin}" stroke="${INK}" stroke-width="${SW - 1}"/>`;
const shoe = ([x, y], L, a = 0) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})"><path d="M-26 12 Q-30 -20 -4 -20 Q14 -20 26 -8 Q50 -4 48 12Z" fill="${L.shoe}" stroke="${INK}" stroke-width="${SW - 1}" stroke-linejoin="round"/></g>`;

/** An object drawn inside the rig's SVG, centred on (x, y). f = -1 when the figure is mirrored, so its text stays readable. */
export const held = (id, [x, y], size, o = {}, f = 1, deg = 0) =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${f} 1) rotate(${deg.toFixed(1)})">${obj(id, o).replace(/style="[^"]*"/, `x="${-size/2}" y="${-size/2}" width="${size}" height="${size}" overflow="visible"`)}</g>`;

/** Body + head for one pose. pose: {hip, lean, tilt, bob, hF, hB, eF, eB, fF, fB, kF, kB, aF, aB, seated}. */
function body(L, p) {
  const hip = p.hip ?? [0, -L.hip], lean = p.lean ?? 0, H = L.sh - L.hip, at = v => add(hip, rot(v, lean));
  const sF = at([-L.sw*.74, -H + 22]), sB = at([L.sw*.74, -H + 22]);
  const [elF, hF] = ik(sF, p.hF ?? add(sF, [-14, L.arm*1.8]), L.arm, p.eF ?? 1), [elB, hB] = ik(sB, p.hB ?? add(sB, [14, L.arm*1.8]), L.arm, p.eB ?? 1);
  const lF = add(hip, [-L.hw*.45, 0]), lB = add(hip, [L.hw*.45, 0]);
  const [knF, ftF] = ik(lF, p.fF ?? [-L.hw*.5, -14], L.leg, p.kF ?? -1), [knB, ftB] = ik(lB, p.fB ?? [L.hw*.5, -14], L.leg, p.kB ?? -1);
  const arm = (s, e, h, back) => limb([s, e, h], L.limb, back ? shade(L.sleeve) : L.sleeve) + hand(h, L);
  const leg = (a, k, f, ang, back) => limb([a, k, f], L.leglimb, back ? shade(L.leg_c) : L.leg_c) + shoe(add(f, [4, 2]), L, ang ?? 0);
  let skirt = '';
  if (L.skirt) {
    const S = L.skirt;
    if (p.seated) skirt = limb([lF, [mix(lF[0], knF[0], .9), mix(lF[1], knF[1], .9)]], L.leglimb + 14, S.c);
    else {
      const on = (a, k, f) => S.s < .5 ? [mix(a[0], k[0], S.s*2), mix(a[1], k[1], S.s*2)] : [mix(k[0], f[0], S.s*2 - 1), mix(k[1], f[1], S.s*2 - 1)];
      const a = on(lF, knF, ftF), b = on(lB, knB, ftB), x0 = Math.min(a[0], b[0]) - S.w, x1 = Math.max(a[0], b[0]) + S.w, y = Math.max(a[1], b[1]);
      const h0 = at([-L.hw - 4, -10]), h1 = at([L.hw + 4, -10]);
      skirt = `<path d="M${P(h0)} Q${P([x0 - 4, (h0[1] + y)/2])} ${P([x0, y])} Q${P([(x0 + x1)/2, y + 14])} ${P([x1, y])} Q${P([x1 + 4, (h1[1] + y)/2])} ${P(h1)}Z" fill="${S.c}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><path d="M${P([x0 + 6, y - 14])} Q${P([(x0 + x1)/2, y])} ${P([x1 - 6, y - 14])}" fill="none" stroke="${S.line}" stroke-width="10"/>`;
    }
  }
  const w = L.sw, q = L.hw, b = L.belly ?? 0;
  const torso = `<g transform="translate(${P(hip)}) rotate(${lean})"><path d="M${-q} 8 Q${-w - 4 - b} ${-H*.45} ${-w} ${-H + 30} Q${-w + 4} ${-H} ${-w + 34} ${-H} H${w - 34} Q${w - 4} ${-H} ${w} ${-H + 30} Q${w + 4 + b} ${-H*.45} ${q} 8Z" fill="${L.top}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>${L.art(H, w)}</g>`;
  const chin = at([0, -H - (L.neck ?? 14)]);
  const neck = limb([at([0, -H + 6]), at([0, -H - 40])], 34, L.skin);
  const tilt = (p.tilt ?? 0) + lean*.35, hg = `translate(${P(add(chin, [p.headx ?? 0, (p.bob ?? 0) + 6]))}) rotate(${tilt.toFixed(2)})`;
  let hair = '';
  if (L.hair) hair = `<g transform="${hg}"><path d="M-78 -120 Q-110 30 -98 130 Q-60 165 -30 140 H40 Q70 165 98 130 Q112 20 78 -120Z" fill="#16131a" stroke="${INK}" stroke-width="5"/></g>`;
  if (L.bun) hair = `<g transform="${hg}"><circle cx="-124" cy="-70" r="46" fill="#2a2a33" stroke="${INK}" stroke-width="6"/></g>`;
  const braid = L.braid ? `<g transform="${hg}"><path d="M-96 -40 Q-110 40 -84 120" fill="none" stroke="${INK}" stroke-width="50" stroke-linecap="round"/><path d="M-96 -40 Q-110 40 -84 120" fill="none" stroke="#2a2a33" stroke-width="37" stroke-linecap="round" stroke-dasharray="1 30"/></g>` : '';
  const legs = p.seated ? leg(lB, knB, ftB, p.aB, true) : leg(lB, knB, ftB, p.aB, true) + leg(lF, knF, ftF, p.aF);
  return { back: hair + (p.armBOver ? '' : arm(sB, elB, hB, true)) + neck + legs + (p.seated ? '' : skirt) + torso + (p.seated ? leg(lF, knF, ftF, p.aF) + skirt : '') + braid,
    head: hg, front: (p.armBOver ? arm(sB, elB, hB) : '') + arm(sF, elF, hF), hF, hB, chin };
}
function shade(c) { const n = parseInt(c.slice(1), 16), f = .84; return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v*f).toString(16).padStart(2, '0')).join(''); }

// ------------------------------------------------------------------ actions
// Each returns {pose, back, mid, front}: SVG behind the body, between head and front arm, and on top.
// c = {t, lt: seconds since the scene started, u: 0-1 through the scene, talk: 0-1 loudness, L: the look, a: actor params, f: 1 | -1, go: 0-1 after `at`}
const idle = (c, hF, hB) => ({ bob: -7*c.talk + 2*osc(c.t, .4), tilt: 2.5*osc(c.t, .23) + 3*c.talk*osc(c.t, 1.6), hF, hB });
const wheel = (x, y, r, a) => `<g transform="translate(${x} ${y}) rotate(${a.toFixed(1)})"><circle r="${r}" fill="#2b2b36" stroke="${INK}" stroke-width="8"/><circle r="${r*.52}" fill="#d5d8de" stroke="${INK}" stroke-width="5"/><path d="M${-r*.5} 0 H${r*.5} M0 ${-r*.5} V${r*.5}" stroke="#7d828c" stroke-width="7"/></g>`;
const lines = s => String(s ?? '').split('\n');
const txt = (s, x, y, size, fill, f = 1, extra = '') => `<text transform="translate(${x} ${y}) scale(${f} 1)" font-family="Inter,sans-serif" font-weight="900" font-size="${size}" text-anchor="middle" fill="${fill}" style="color:${fill}" ${extra}>${String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
const phoneInHand = (h, c, w = 78) => held('phone', h, w*2, { text: c.a.object_text ?? '', color: c.a.color }, c.f, 8);

export const ACTIONS = {
  /** At a desk, typing: the text appears on the monitor letter by letter. screen: "BIS CARE\nHUID AB12C3";
   *  answer: {text, at, object, color} then replaces it, like a result page. */
  type(c) {
    const ans = c.ans > 0 ? c.a.answer : null;
    const { t, lt, L, f } = c, hx = 0, seat = L.leg + 14, sh = [hx, -(seat + L.sh - L.hip)], full = lines(ans ? ans.text : c.a.screen ?? c.a.object_text ?? 'SEARCH...'), n = full.join('').length;
    const typed = ans ? n : Math.floor(sat((lt - .25)/Math.min(2.6, .7 + n*.09))*n), busy = typed < n ? 1 : .25, dy = seat + 74;
    let left = typed; const shown = full.map(s => { const k = s.slice(0, Math.max(0, left)); left -= s.length; return k; });
    const cur = (t*2.5 % 1) < .55 ? '▌' : ' ', last = shown.reduce((m, s, i) => s ? i : m, 0), fs = Math.min(60, 560/Math.max(5, ...full.map(s => s.length)));
    const tap = (ph) => -13*busy*Math.max(0, osc(t, 5.2, ph)), kx = Math.max(sh[0] + L.arm*1.25, 120), mx = kx + 260;
    const scr = `<g transform="translate(${mx} ${-dy - 190})"><path d="M-30 110 H30 L44 188 H-44Z" fill="#8a92a3" stroke="${INK}" stroke-width="7"/><rect x="-190" y="-160" width="380" height="280" rx="22" fill="#2b2b36" stroke="${INK}" stroke-width="8"/><rect x="-168" y="-138" width="336" height="236" rx="10" fill="${ans?.color ?? c.a.color ?? '#123c5c'}"/><rect x="-168" y="-138" width="336" height="36" rx="10" fill="#ffffff22"/><circle cx="-146" cy="-120" r="8" fill="#ff5f57"/><circle cx="-122" cy="-120" r="8" fill="#ffbd2e"/><circle cx="-98" cy="-120" r="8" fill="#28c840"/>${ans?.object ? held(ans.object, [0, -52], 100 + 22*c.ans, {}, f, 6*osc(t, .8)) : ''}${shown.map((s, i) => txt(s + (i === last && !ans ? cur : ''), 0, (ans?.object ? 62 : 6) + (i - (full.length - 1)/2)*fs*1.25, fs, i ? '#ffd166' : '#ffffff', f)).join('')}</g>`;
    return { pose: { ...idle(c), hip: [hx, -seat], lean: 5 + 1.2*osc(t, .5), seated: true, fF: [70, -14], fB: [118, -14], hF: [kx, -dy - 22 + tap(0)], hB: [kx + 62, -dy - 22 + tap(.5)], eF: 1, eB: 1, tilt: 3 + 2*osc(t, .9)*busy },
      back: `<path d="M-60 -14 V${-seat - 150} Q-60 ${-seat - 178} -40 ${-seat - 178}" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><rect x="-74" y="${-seat + 16}" width="150" height="26" rx="12" fill="#c0562f" stroke="${INK}" stroke-width="7"/><path d="M58 ${-seat + 44} V-6" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>`,
      mid: `<path d="M${kx - 34} ${-dy + 24} V-4 M${mx + 200} ${-dy + 24} V-4" stroke="#7a4a28" stroke-width="22"/>${scr}<rect x="${kx - 62}" y="${-dy}" width="${mx + 232 - kx + 62}" height="28" rx="8" fill="#b9753f" stroke="${INK}" stroke-width="7"/><path d="M${kx - 44} ${-dy - 4} l16 -16 h122 l12 16Z" fill="#e9ecf2" stroke="${INK}" stroke-width="6"/>`,
      front: busy === 1 || ans ? '' : `<g opacity="${sat((lt - .5)*2)}">${txt('✓', mx + 150, -dy - 250, 70, '#5ff2d8', f, `stroke="${INK}" stroke-width="10" paint-order="stroke"`)}</g>` };
  },
  /** On a scooter; the scene scrolls the street. passenger: another cast id, sits behind. */
  ride(c) {
    const { t, L } = c, b = 5*osc(t, 2.6) + 2.5*osc(t, 6.1), sp = t*620, y = -62, col = c.a.color ?? '#e23b57', two = c.a.passenger || c.pillion;
    const hip = c.pillion ? [-160, -212 + b] : [two ? -8 : -40, -206 + b], sh = -212 - (L.sh - L.hip);
    const pose = c.pillion ? { ...idle(c), hip, lean: 4, seated: true, fF: [-96, -72 + b], fB: [-72, -72 + b], hF: [-46, -290 + b], hB: [-20, -280 + b], eF: 1, eB: 1 }
      : { ...idle(c), hip, lean: 6 + osc(t, .5), seated: true, fF: [96, -92 + b], fB: [124, -92 + b], hF: [Math.min(168, hip[0] + 2*L.arm - 20), -296 + b], hB: [186, -300 + b], eF: 1, eB: 1, bob: b*.6 - 5*c.talk };
    if (c.pillion) return { pose, back: '', mid: '', front: '' };
    const puff = [0, 1, 2, 3].map(i => { const k = (t*1.3 + i/4) % 1; return `<circle cx="${-262 - k*150}" cy="${-62 - k*50 + b}" r="${10 + 26*k}" fill="#fff" opacity="${.6*(1 - k)}"/>`; }).join('');
    const wind = [0, 1, 2, 3, 4].map(i => { const k = (t*1.9 + i*.23) % 1, yy = -140 - i*118; return `<path d="M${360 - k*820} ${yy} h${-90 - 40*(i % 2)}" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="${.75*Math.sin(k*Math.PI)}"/>`; }).join('');
    return { pose, back: wind + puff + wheel(-158, y, 60, sp),
      under: `<g transform="translate(0 ${b.toFixed(1)})"><path d="M-236 -92 Q-246 -196 -140 -196 H26 Q46 -196 48 -170 L56 -96 H150 L132 -330" fill="none" stroke="${INK}" stroke-width="20" stroke-linejoin="round"/><path d="M-236 -84 Q-250 -196 -140 -196 H26 Q44 -196 48 -168 L58 -70 H-96 Q-120 -140 -170 -134 Q-222 -128 -236 -84Z" fill="${col}" stroke="${INK}" stroke-width="8"/><rect x="-206" y="-222" width="246" height="34" rx="17" fill="#33231c" stroke="${INK}" stroke-width="7"/><rect x="-250" y="-128" width="30" height="20" rx="6" fill="#ff5a4d" stroke="${INK}" stroke-width="5"/><path d="M48 -96 H176 V-68 H48Z" fill="${col}" stroke="${INK}" stroke-width="8"/></g>`,
      mid: `<g transform="translate(0 ${b.toFixed(1)})"><path d="M150 -70 Q168 -230 138 -318 H190 Q224 -190 226 -112 L262 -96 Q250 -140 212 -140" fill="${col}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M140 -306 L196 -318" stroke="${INK}" stroke-width="24" stroke-linecap="round"/><circle cx="214" cy="-262" r="23" fill="#fff3b0" stroke="${INK}" stroke-width="7"/><path d="M236 -270 L470 -330 V-180 L236 -252Z" fill="#fff3b0" opacity=".28"/><path d="M160 -318 L142 -388" stroke="${INK}" stroke-width="8"/><ellipse cx="140" cy="-400" rx="24" ry="17" fill="#bfe4f7" stroke="${INK}" stroke-width="6"/></g>${wheel(222, y, 60, sp)}`, front: '' };
  },
  walk(c, run = 0) {
    const { t, L } = c, hz = run ? 2.5 : 1.35, st = (run ? .95 : .62)*L.leg, lift = (run ? .8 : .38)*L.leg, ph = t*hz;
    const foot = o => { const a = (ph + o)*Math.PI*2; return [Math.cos(a)*st, -14 - Math.max(0, -Math.sin(a))*lift]; };
    const b = -Math.abs(osc(t, hz))*(run ? 20 : 9), sY = -(L.sh - 22) + b, sw = o => Math.cos((ph + o)*Math.PI*2);
    const arm = (o, x) => run ? [x + sw(o)*70 + 26, sY + L.arm*(.95 - .3*sw(o))] : [x + sw(o)*62, sY + L.arm*(1.72 - .12*Math.abs(sw(o)))];
    const hF = arm(.5, -L.sw*.74), hB = arm(0, L.sw*.74), pose = { ...idle(c, hF, hB), hip: [0, -L.hip + b + (run ? 12 : 4)], lean: run ? 13 : 4, fF: foot(0), fB: foot(.5), aF: run ? 12*sw(0) : 0, aB: run ? 12*sw(.5) : 0, eF: 1, eB: 1, kF: -1, kB: -1 };
    const dust = run ? [0, 1, 2].map(i => { const k = (t*2.2 + i/3) % 1; return `<circle cx="${-60 - k*130}" cy="${-14 - k*30}" r="${8 + 20*k}" fill="#fff" opacity="${.55*(1 - k)}"/>`; }).join('') : '';
    return { pose, back: dust, mid: '', front: '', carry: c.a.object && [hF, 120] };
  },
  run(c) { return ACTIONS.walk(c, 1); },
  /** Phone at the ear, the free hand talks. */
  call(c) {
    const { t, L } = c, ear = [-104, -L.sh - (L.hair ? 118 : 92)], g = .25 + .75*c.talk, wv = [0, 1, 2].map(i => { const k = (t*1.1 + i/3) % 1; return `<path d="M${-146 - 46*k} ${ear[1] - 34 - 30*k} q${-22 - 16*k} ${40 + 20*k} 0 ${84 + 44*k}" fill="none" stroke="#5ff2d8" stroke-width="9" stroke-linecap="round" opacity="${Math.sin(k*Math.PI)}"/>`; }).join('');
    const pose = { ...idle(c), tilt: -4 + 2*osc(t, .3), hF: [ear[0], ear[1] + 24], eF: -1, hB: [L.sw + 74 + 24*osc(t, 1.2)*g, -L.sh + 70 - 60*g*Math.abs(osc(t, .9))], eB: 1, lean: 1.5*osc(t, .3) };
    return { pose, back: '', mid: `<g transform="translate(${ear[0]} ${ear[1] - 6}) rotate(-12)"><rect x="-22" y="-62" width="44" height="118" rx="12" fill="#1b1430" stroke="${INK}" stroke-width="6"/><rect x="-22" y="-62" width="14" height="118" rx="7" fill="#5ff2d8"/></g>`, front: wv };
  },
  /** Holds something out to us and it grows: the object is the point, not a card about it. */
  show(c) {
    const { t, L, go, f } = c, y = -L.sh + 36 - 18*osc(t, .5), x = L.sw + L.arm*.95, s = 210*(.6 + .4*go) + 6*osc(t, 1), h = [x, y];
    const rays = Array.from({ length: 10 }, (_, i) => { const a = i*Math.PI/5 + t*.5, r0 = s*.62, r1 = s*(.8 + .08*osc(t, 1.4, i/3)); return `<path d="M${x + Math.cos(a)*r0} ${y - s*.42 + Math.sin(a)*r0} L${x + Math.cos(a)*r1} ${y - s*.42 + Math.sin(a)*r1}" stroke="#ffd166" stroke-width="10" stroke-linecap="round" opacity="${go}"/>`; }).join('');
    return { pose: { ...idle(c), hB: h, eB: 1, armBOver: true, hF: [-L.sw - 30, -L.hip - 6 - 40*c.talk], eF: 1, lean: -2 }, back: '', mid: rays + held(c.a.object ?? 'phone', [x, y - s*.42], s, { text: c.a.object_text, color: c.a.color }, f, 5*osc(t, .7)), front: '' };
  },
  /** Magnifier over an object; object_text is what the lens reveals. */
  inspect(c) {
    const { t, L, f, go } = c, x = L.sw + 128, y = -L.sh + 92, lx = x + 34*osc(t, .33), ly = y - 52 + 14*osc(t, .5), r = 78 + 18*go, words = lines(c.a.object_text ?? '');
    const lens = `<path d="M${lx - r*.7} ${ly + r*.7} L${lx - r*1.25} ${ly + r*1.2}" stroke="${INK}" stroke-width="34" stroke-linecap="round"/><path d="M${lx - r*.7} ${ly + r*.7} L${lx - r*1.25} ${ly + r*1.2}" stroke="#8a4b2d" stroke-width="20" stroke-linecap="round"/><circle cx="${lx}" cy="${ly}" r="${r}" fill="#eaf9ff" fill-opacity="${.55 + .4*go}" stroke="${INK}" stroke-width="26"/><circle cx="${lx}" cy="${ly}" r="${r}" fill="none" stroke="#ffd166" stroke-width="13"/><g opacity="${go}">${words.map((s, i) => txt(s, lx, ly + 14 + (i - (words.length - 1)/2)*44, Math.min(46, 205/Math.max(3, s.length)), i ? '#c62828' : INK, f)).join('')}</g><path d="M${lx - r*.55} ${ly - r*.35} Q${lx - r*.3} ${ly - r*.7} ${lx + r*.1} ${ly - r*.72}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`;
    return { pose: { ...idle(c), lean: 7, tilt: 5 + 2*osc(t, .4), hB: [x - 4, y + 70], eB: 1, hF: [lx - r*1.25, ly + r*1.2], eF: 1 }, back: '', mid: held(c.a.object ?? 'bangles', [x, y], 200, {}, f) + lens, front: '' };
  },
  /** Digging through a trunk: things fly out until the object comes up (at). */
  search(c) {
    const { t, L, f, go } = c, dig = o => [150 + 46*osc(t, 1.7, o), -L.hip + 14 - 46*Math.max(0, osc(t, 1.7, o + .25))], box = 250;
    const fly = ['photo', 'letter', 'cash', 'key', 'card'].map((id, i) => { const k = (t*.75 + i/5) % 1, x = 210 + (i % 2 ? 1 : -.7)*(60 + 190*k), y = -190 - 820*k*(1 - k)*(.72 + .1*i); return k < .94 ? held(id, [x, y], 88, {}, f, 300*k*(i % 2 ? 1 : -1)) : ''; }).join('');
    const lid = `<path d="M${box - 170} -176 L${box - 130} -330 H${box + 150} L${box + 170} -176Z" fill="#6b3f22" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M${box - 146} -190 L${box - 116} -312 H${box + 132} L${box + 146} -190Z" fill="#4e2c16"/>`;
    const trunk = `<rect x="${box - 180}" y="-182" width="360" height="176" rx="14" fill="#8a5530" stroke="${INK}" stroke-width="8"/><path d="M${box - 180} -130 H${box + 180}" stroke="${INK}" stroke-width="6"/><path d="M${box - 120} -182 V-6 M${box + 120} -182 V-6" stroke="#d9a441" stroke-width="20"/><rect x="${box - 24}" y="-150" width="48" height="44" rx="8" fill="#ffd166" stroke="${INK}" stroke-width="6"/>`;
    const found = go > 0 && c.a.object ? held(c.a.object, [box - 10, mix(-150, -L.sh - 20, go)], 80 + 150*go, { text: c.a.object_text }, f, 8*osc(t, .6)) : '';
    return { pose: { ...idle(c), lean: 20 + 2*osc(t, 1.7), tilt: -8, hF: go > .3 ? [160, -L.sh + 96] : dig(0), hB: go > .3 ? [250, -L.sh + 80] : dig(.5), eF: 1, eB: 1 }, back: lid, mid: found, front: trunk + (go < 1 ? `<g opacity="${1 - go}">${fly}</g>` : '') };
  },
  /** Hands the object to the person at `to` (they need do: "take"). */
  give(c) {
    const { t, L, f, go } = c, x = L.sw + mix(40, L.arm*1.5, go);
    return { pose: { ...idle(c), lean: 2 + 6*go, hB: [x, -L.sh + 86], eB: 1, armBOver: true, hF: [-L.sw - 20, -L.hip + 4] }, back: '', mid: '', front: '', offer: [x + 10, -L.sh + 30] };
  },
  take(c) {
    const { L, go } = c, x = L.sw + mix(L.arm*1.35, 60, sat(go*2 - 1));
    return { pose: { ...idle(c), lean: 4*(1 - go), hB: [x, -L.sh + 90], eB: 1, armBOver: true, hF: [x - 34, -L.sh + 116], eF: 1 }, back: '', mid: '', front: '', offer: [x + 6, -L.sh + 34] };
  },
  sip(c) {
    const { t, L } = c, k = sat(1.6*osc(t, .22) + .2), h = [mix(L.sw + 70, 62, k), mix(-L.sh + 96, -L.sh - 6, k)], a = -34*k;
    const cup = `<g transform="translate(${P(h)}) rotate(${a})"><path d="M-26 -72 H26 L19 4 H-19Z" fill="#c9772f" stroke="${INK}" stroke-width="6"/><path d="M-26 -72 H26 L25 -58 H-25Z" fill="#f2d9b8"/><path d="M-10 -46 V-8 M8 -46 V-8" stroke="#fff" stroke-width="4" opacity=".5"/></g>` + [0, 1, 2].map(i => { const q = (t*.6 + i/3) % 1; return `<circle cx="${h[0] + 12*osc(t, .7, i/3)}" cy="${h[1] - 90 - 110*q}" r="${8 + 16*q}" fill="#fff" opacity="${.55*(1 - q)*(1 - k)}"/>`; }).join('');
    return { pose: { ...idle(c), hB: h, eB: 1, armBOver: true, tilt: -7*k + 2*osc(t, .3), hF: [-L.sw - 26, -L.hip - 8 - 30*c.talk] }, back: '', mid: cup, front: '' };
  },
  /** Counts notes: they flick from one hand to the other. */
  count(c) {
    const { t, L, f } = c, y = -L.sh + 96, a = [34, y], b = [L.sw + 100, y + 6], n = 3, notes = Array.from({ length: n }, (_, i) => { const k = (t*2.6 + i/n) % 1; return held('note', [mix(a[0], b[0], k), y - 40 - 120*k*(1 - k)*2], 130, { text: c.a.object_text }, f, -40 + 80*k); }).join('');
    return { pose: { ...idle(c), tilt: 5, hF: [a[0], y + 6*osc(t, 2.6)], hB: b, eF: 1, eB: 1 }, back: '', mid: held('cash', [a[0] + 4, y - 26], 150, {}, f) + held('cash', [b[0] + 6, y - 24], 150, {}, f) + notes, front: '' };
  },
  /** Points a phone at a QR stand; the beam sweeps, then a tick (or a cross with ok: false). */
  scan(c) {
    const { t, L, f, go } = c, qx = 380, qy = -330, h = [L.sw + L.arm*.9, -L.sh + 40], k = .5 + .5*osc(t, .9), ok = c.a.ok !== false;
    return { pose: { ...idle(c), lean: 4, hB: h, eB: 1, armBOver: true, hF: [-L.sw - 22, -L.hip] }, back: '',
      mid: `<path d="M${qx} -190 V-10 M${qx - 70} -8 H${qx + 70}" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>${held('qr', [qx, qy], 280, {}, f)}<path d="M${h[0] + 24} ${h[1] - 40} L${qx - 104} ${qy - 110 + 220*k - 8} V${qy - 110 + 220*k + 8}Z" fill="#ff3b5c" opacity="${.6*(1 - go)}"/><path d="M${qx - 104} ${qy - 110 + 220*k} H${qx + 104}" stroke="#ff3b5c" stroke-width="9" opacity="${1 - go}"/>${phoneInHand([h[0] + 4, h[1] - 44], c)}`,
      front: go > 0 ? `<g transform="translate(${qx} ${qy}) scale(${.4 + .6*go})" opacity="${go}"><circle r="82" fill="${ok ? '#1fa971' : '#d7263d'}" stroke="${INK}" stroke-width="10"/><path d="${ok ? 'M-38 4 L-10 34 L42 -30' : 'M-30 -30 L30 30 M30 -30 L-30 30'}" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/></g>` : '' };
  },
  celebrate(c) {
    const { t, L } = c, j = Math.abs(osc(t, .95)), y = -70*j, conf = Array.from({ length: 22 }, (_, i) => { const k = (t*.55 + i*.137) % 1, x = -300 + (i*97) % 640; return `<rect x="${x + 24*osc(t, .8, i/7)}" y="${-900 + 880*k}" width="20" height="12" rx="3" fill="${['#ffd166', '#ff5a7a', '#5ff2d8', '#a78bfa'][i % 4]}" transform="rotate(${(t*200 + i*40) % 360} ${x + 10} ${-894 + 880*k})" opacity="${1 - k*.6}"/>`; }).join('');
    return { pose: { ...idle(c), hip: [0, -L.hip + y + 10*(1 - j)], hF: [-L.sw - 104 + 14*osc(t, 3), -L.sh - 62 + y], hB: [L.sw + 104 + 14*osc(t, 3, .3), -L.sh - 62 + y], eF: -1, eB: 1, armBOver: true, fF: [-L.hw*.7, -14 + y*1.1], fB: [L.hw*.7, -14 + y*.8], kF: 1, kB: -1, tilt: 5*osc(t, .95) }, back: '', mid: c.a.object ? held(c.a.object, [L.sw + 112, -L.sh - 150 + y], 170, { text: c.a.object_text }, c.f, 10*osc(t, 1.1)) : '', front: conf };
  },
  /** On a bench, scrolling the phone; foot taps. */
  sit(c) {
    const { t, L } = c, s = L.leg + 16, h = [96, -s - (L.sh - L.hip)*.62];
    return { pose: { ...idle(c), hip: [0, -s], seated: true, lean: 3, tilt: 7, fF: [88, -14 - 10*Math.max(0, osc(t, 1.8))], fB: [122, -14], hF: [h[0] + 10*Math.max(0, osc(t, 1.4)), h[1] + 12], hB: h, eF: 1, eB: 1 },
      back: `<rect x="-190" y="${-s - 150}" width="420" height="34" rx="10" fill="#a0603c" stroke="${INK}" stroke-width="7"/><rect x="-190" y="${-s - 90}" width="420" height="34" rx="10" fill="#a0603c" stroke="${INK}" stroke-width="7"/><rect x="-200" y="${-s + 20}" width="440" height="30" rx="10" fill="#b9753f" stroke="${INK}" stroke-width="7"/><path d="M-160 ${-s + 50} V-4 M200 ${-s + 50} V-4" stroke="${INK}" stroke-width="20"/>`, mid: phoneInHand([h[0] + 14, h[1] - 40], c, 70), front: '' };
  },
  /** Stands, but talks with both hands. */
  stand(c) {
    const { t, L } = c, g = c.talk, y = -L.hip + 6;
    return { pose: { ...idle(c, [-L.sw - 34 - 34*g, y - (90 + 40*osc(t, 1.3))*g], [L.sw + 34 + 40*g, y - (120 + 40*osc(t, 1.1, .3))*g]), eF: 1, eB: -1, lean: 1.5*osc(t, .3) }, back: '', mid: '', front: '' };
  },
};
export const ACTION_IDS = Object.keys(ACTIONS);

// ------------------------------------------------------------------ mounting
const HEADS = {};
export async function loadHeads(who) {
  const d = DIR[who] ?? who;
  HEADS[d] ??= await (await fetch(`assets/toon/${d}/heads/heads.json`)).json();
  await Promise.all(Object.keys(HEADS[d]).map(m => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = `assets/toon/${d}/heads/${m}.png`; })));
}
const NS = 'http://www.w3.org/2000/svg';
export function mountFigure(svg, who) {
  const d = DIR[who] ?? who, L = LOOKS[d], g = document.createElementNS(NS, 'g');
  if (!L || !HEADS[d]) { console.error('no action rig for ' + who); return null; }
  const k = 740/L.figH;
  g.innerHTML = `<g class="b"></g><g class="h">${Object.entries(HEADS[d]).map(([m, h]) => `<image data-m="${m}" href="assets/toon/${d}/heads/${m}.png" x="${-h.chin[0]*k}" y="${-h.chin[1]*k}" width="${h.size[0]*k}" height="${h.size[1]*k}" opacity="0"/>`).join('')}</g><g class="m"></g><g class="f"></g>`;
  svg.appendChild(g);
  return { who, L, g, q: Object.fromEntries(['b', 'h', 'm', 'f'].map(c => [c, g.querySelector('.' + c)])), imgs: Object.fromEntries([...g.querySelectorAll('image')].map(i => [i.dataset.m, i])) };
}
/** Draws one actor. at = {x, y, s, flip}; ctx = see ACTIONS. Returns the scene position of its offered hand (give / take). */
export function drawFigure(fig, act, ctx, at, mood) {
  const f = at.flip ? -1 : 1, r = (ACTIONS[act] ?? ACTIONS.stand)({ ...ctx, L: fig.L, f }), b = body(fig.L, r.pose);
  const m = fig.imgs[MOOD_HEAD[mood] ?? 'neutral'] ? MOOD_HEAD[mood] ?? 'neutral' : 'neutral';
  if (m !== fig.cur) { for (const [k, i] of Object.entries(fig.imgs)) i.setAttribute('opacity', k === m ? 1 : 0); fig.cur = m; fig.moodT = ctx.t; }
  const pop = Math.max(0, 1 - (ctx.t - fig.moodT)/.16);
  fig.g.setAttribute('transform', `translate(${at.x} ${at.y}) scale(${at.s*f} ${at.s})`);
  fig.q.b.innerHTML = (r.back ?? '') + (r.under ?? '') + b.back;
  fig.q.h.setAttribute('transform', `${b.head} scale(${1 + .05*pop} ${1 + .018*ctx.talk + .07*pop})`);
  fig.q.m.innerHTML = (r.mid ?? '') + (r.carry ? held(ctx.a.object, [r.carry[0][0] + 6, r.carry[0][1] + 46], r.carry[1], { text: ctx.a.object_text }, f, 6*osc(ctx.t, 1.3)) : '');
  fig.q.f.innerHTML = b.front + (r.front ?? '');
  return r.offer ? [at.x + r.offer[0]*at.s*f, at.y + r.offer[1]*at.s] : null;
}
