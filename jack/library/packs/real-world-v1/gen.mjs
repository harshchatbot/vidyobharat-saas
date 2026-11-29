// Real World v1: original 2.5D vector assets for grounding explanations in everyday Indian life.
// Style: warm, soft-shaded flat vector (top-left key light, darker right/bottom faces, soft contact shadow),
// so they sit next to Bit and Harsh. Every asset is a standalone SVG with a transparent background.
// Run: node gen.mjs <outDir>   -> svg/*.svg + manifest.json
import fs from 'node:fs';
const OUT = process.argv[2] || 'out'; fs.mkdirSync(`${OUT}/svg`, { recursive: true });
const sh = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [n>>16, n>>8&255, n&255].map(v => Math.round(f < 0 ? v*(1+f) : v + (255-v)*f)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
let gid = 0; const grad = (c, dir = 'v') => { const id = `g${gid++}`; const [x2, y2] = dir === 'v' ? [0, 1] : [1, 1];
  return { id, def: `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${sh(c, .18)}"/><stop offset="1" stop-color="${sh(c, -.12)}"/></linearGradient>` }; };
const shadow = (cx, cy, rx, ry = rx*.18) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity=".22"/>`;
const svg = (w, h, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs.join('')}</defs>${body}</svg>`;
// box in 2.5D: front face + right side face + roof face
function box(x, y, w, h, d, c, extra = '') { const f = grad(c), s = sh(c, -.28), t = sh(c, .25);
  return { defs: [f.def], s: `<path d="M${x+w} ${y} l${d} ${-d*.55} v${h} l${-d} ${d*.55}z" fill="${s}"/><path d="M${x} ${y} l${d} ${-d*.55} h${w} l${-d} ${d*.55}z" fill="${t}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${f.id})"/>${extra}` }; }
const windows = (x, y, cols, rows, ww, wh, gx, gy, lit = .35, seed = 1) => { let s = ''; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const on = Math.abs(Math.sin((r*7 + c*13 + seed)*12.9898)) < lit; s += `<rect x="${x + c*(ww+gx)}" y="${y + r*(wh+gy)}" width="${ww}" height="${wh}" rx="2" fill="${on ? '#ffd88a' : '#2b3b4c'}"${on ? '' : ' opacity=".9"'}/>`; } return s; };
const A = {}; const add = (name, tags, w, h, fn) => { gid = 0; A[name] = { tags, w, h, svg: fn() }; };
// ---------- vehicles ----------
add('car', ['vehicle', 'road', 'traffic', 'city'], 400, 220, () => { const b = grad('#d94f3d');
  return svg(400, 220, [b.def], shadow(200, 196, 170) + `<path d="M40 160 q0 -40 40 -46 l50 -44 q14 -12 34 -12 h96 q22 0 36 16 l34 40 q50 6 56 46 v20 h-346z" fill="url(#${b.id})"/>
  <path d="M146 76 h56 v42 h-90z" fill="#9fd8f0"/><path d="M214 76 h50 q12 0 20 10 l26 32 h-96z" fill="#9fd8f0"/><path d="M150 80 l-10 12 h20z" fill="#fff" opacity=".6"/>
  <rect x="40" y="150" width="346" height="12" fill="${sh('#d94f3d', -.3)}"/><rect x="356" y="130" width="22" height="12" rx="4" fill="#ffe9a8"/><rect x="40" y="134" width="16" height="12" rx="4" fill="#ff6b5e"/>
  ${[110, 300].map(x => `<circle cx="${x}" cy="176" r="30" fill="#1b1f24"/><circle cx="${x}" cy="176" r="14" fill="#9aa3ad"/>`).join('')}<path d="M212 120 h18" stroke="#7a1f16" stroke-width="5" stroke-linecap="round"/>`); });
add('auto_rickshaw', ['vehicle', 'india', 'road', 'city'], 360, 300, () => {
  return svg(360, 300, [], shadow(180, 280, 150) + `<path d="M70 120 q10 -70 110 -76 q100 4 116 76 v110 h-226z" fill="#2a2a2a"/>
  <path d="M60 140 h250 v100 q0 20 -20 20 h-210 q-20 0 -20 -20z" fill="#f4c430"/><path d="M60 140 h250 v18 h-250z" fill="#2f9e44"/>
  <path d="M94 100 q20 -30 80 -34 v74 h-96z" fill="#9fd8f0" opacity=".85"/><path d="M196 66 q72 4 92 74 h-92z" fill="#3b3b3b"/>
  <rect x="210" y="150" width="70" height="60" rx="6" fill="#1b1f24" opacity=".85"/><circle cx="300" cy="170" r="12" fill="#ffe9a8"/>
  ${[110, 270].map(x => `<circle cx="${x}" cy="262" r="26" fill="#1b1f24"/><circle cx="${x}" cy="262" r="11" fill="#9aa3ad"/>`).join('')}`); });
add('scooter', ['vehicle', 'delivery', 'road'], 320, 260, () => svg(320, 260, [], shadow(160, 242, 130) + `
  <path d="M80 180 q20 -50 90 -50 h50 l20 -70 h24 l-18 80 q40 10 44 60 h-210z" fill="#3a86d1"/><rect x="104" y="112" width="90" height="22" rx="10" fill="#1b1f24"/>
  <path d="M240 56 h40" stroke="#1b1f24" stroke-width="10" stroke-linecap="round"/><circle cx="276" cy="80" r="10" fill="#ffe9a8"/>
  <rect x="40" y="96" width="80" height="70" rx="10" fill="#f08c2e"/><text x="80" y="140" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="22" fill="#fff">FOOD</text>
  ${[100, 250].map(x => `<circle cx="${x}" cy="220" r="26" fill="#1b1f24"/><circle cx="${x}" cy="220" r="10" fill="#9aa3ad"/>`).join('')}`));
add('bus', ['vehicle', 'city', 'public-transport'], 520, 260, () => { const b = box(30, 50, 440, 150, 30, '#e8743b');
  return svg(520, 260, b.defs, shadow(270, 240, 240) + b.s + windows(54, 70, 7, 1, 46, 54, 12, 0, 0) + `<rect x="30" y="140" width="440" height="14" fill="#fff4dc"/>
  <rect x="440" y="70" width="30" height="110" fill="#9fd8f0"/>${[110, 380].map(x => `<circle cx="${x}" cy="212" r="30" fill="#1b1f24"/><circle cx="${x}" cy="212" r="12" fill="#9aa3ad"/>`).join('')}`); });
add('train', ['vehicle', 'railway', 'india', 'irctc', 'travel'], 640, 240, () => { const b = box(20, 60, 560, 130, 28, '#1f5aa6');
  return svg(640, 240, b.defs, shadow(320, 222, 300) + `<rect x="0" y="206" width="640" height="10" fill="#6b5a4a"/>` + b.s + `<rect x="20" y="100" width="560" height="10" fill="#f4c430"/>` + windows(44, 120, 10, 1, 36, 34, 18, 0, .6, 3)
  + `<rect x="500" y="80" width="34" height="96" fill="#2b3b4c"/>${[90, 210, 400, 520].map(x => `<circle cx="${x}" cy="198" r="16" fill="#1b1f24"/>`).join('')}`); });
// ---------- buildings ----------
add('office_tower', ['building', 'city', 'company', 'office'], 300, 520, () => { const b = box(60, 60, 170, 430, 50, '#5b7a99');
  return svg(300, 520, b.defs, shadow(160, 500, 130) + b.s + windows(76, 84, 5, 13, 22, 20, 9, 11, .4, 5)); });
add('apartment', ['building', 'home', 'city', 'housing'], 320, 440, () => { const b = box(40, 70, 210, 340, 46, '#d9a273');
  return svg(320, 440, b.defs, shadow(165, 420, 140) + b.s + windows(62, 96, 4, 8, 32, 26, 18, 14, .45, 9)
  + [0,1,2,3,4,5,6,7].map(r => `<rect x="54" y="${126 + r*40}" width="182" height="5" fill="${sh('#d9a273', -.35)}"/>`).join('') + `<rect x="210" y="40" width="40" height="34" fill="#3a86d1"/><rect x="214" y="30" width="32" height="12" rx="4" fill="#2c6aa8"/>`); });
add('house', ['building', 'home', 'india', 'family'], 340, 300, () => { const b = box(50, 110, 200, 160, 46, '#f2d7a6');
  return svg(340, 300, b.defs, shadow(170, 282, 150) + b.s + `<rect x="190" y="74" width="44" height="34" fill="#2f4d7a"/><rect x="186" y="66" width="52" height="10" rx="4" fill="#24406a"/>
  <rect x="50" y="110" width="200" height="12" fill="#c0703a"/><rect x="118" y="178" width="58" height="92" rx="4" fill="#8a4a2a"/><circle cx="164" cy="226" r="4" fill="#ffd23f"/>
  <rect x="70" y="150" width="34" height="34" rx="3" fill="#ffd88a"/><rect x="196" y="150" width="34" height="34" rx="3" fill="#2b3b4c"/>
  <path d="M100 150 v34 M70 167 h34" stroke="#c0703a" stroke-width="3"/><path d="M60 70 v40" stroke="#555" stroke-width="3"/><path d="M60 70 h70" stroke="#555" stroke-width="2"/>`); });
add('kirana_shop', ['building', 'shop', 'india', 'upi', 'payment', 'street'], 360, 320, () => { const b = box(40, 90, 240, 200, 40, '#e9d3b0');
  return svg(360, 320, b.defs, shadow(180, 300, 160) + b.s + `<path d="M30 90 h260 l-20 40 h-220z" fill="#2f9e44"/><path d="M70 130 l10 -40 M120 130 l6 -40 M170 130 v-40 M220 130 l-6 -40" stroke="#fff" stroke-width="10" opacity=".7"/>
  <rect x="60" y="150" width="200" height="80" fill="#3b2a1f"/>${[0,1,2].map(r => [0,1,2,3,4,5].map(c => `<rect x="${70 + c*31}" y="${158 + r*24}" width="22" height="18" rx="3" fill="${['#ff6b5e','#ffd23f','#59d6a6','#3a86d1'][(r+c)%4]}"/>`).join('')).join('')}
  <rect x="60" y="232" width="200" height="40" fill="#b5835a"/><rect x="226" y="176" width="40" height="54" rx="6" fill="#fff"/><rect x="232" y="182" width="28" height="28" fill="#1b1f24"/><rect x="236" y="186" width="8" height="8" fill="#fff"/><rect x="248" y="198" width="8" height="8" fill="#fff"/>
  <text x="246" y="224" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="9" fill="#2f9e44">PAY</text><rect x="40" y="56" width="240" height="34" rx="4" fill="#d94f3d"/>
  <text x="160" y="80" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="22" fill="#fff">GENERAL STORE</text>`); });
add('data_center', ['building', 'server', 'cloud', 'storage', 'company'], 460, 300, () => { const b = box(30, 90, 360, 180, 50, '#c9d0d8');
  let racks = ''; for (let i = 0; i < 9; i++) racks += `<rect x="${50 + i*38}" y="120" width="28" height="120" rx="3" fill="#1d2631"/>` + [0,1,2,3,4,5].map(j => `<circle cx="${58 + i*38}" cy="${132 + j*18}" r="3" fill="${(i+j)%3 ? '#59d6a6' : '#ffd23f'}"/>`).join('');
  return svg(460, 300, b.defs, shadow(230, 282, 210) + b.s + racks + `<rect x="300" y="60" width="50" height="26" fill="#9aa3ad"/><rect x="304" y="44" width="42" height="18" rx="9" fill="#7a838d"/><rect x="30" y="250" width="360" height="20" fill="${sh('#c9d0d8', -.25)}"/>`); });
add('cell_tower', ['network', 'mobile', '4g', '5g', 'signal'], 240, 520, () => svg(240, 520, [], shadow(120, 504, 80) + `
  <path d="M120 40 L60 500 M120 40 L180 500" stroke="#b9c2cc" stroke-width="8"/>${[0,1,2,3,4,5,6,7].map(i => { const y = 100 + i*52, k = (y-40)/460*60;
    return `<path d="M${120-k} ${y} L${120+k+6} ${y+52} M${120+k} ${y} L${120-k-6} ${y+52}" stroke="#9aa3ad" stroke-width="4"/>`; }).join('')}
  <rect x="88" y="60" width="16" height="46" rx="3" fill="#e9edf2"/><rect x="136" y="60" width="16" height="46" rx="3" fill="#e9edf2"/><rect x="112" y="52" width="16" height="46" rx="3" fill="#f4f6f8"/>
  <circle cx="120" cy="30" r="9" fill="#ff4a4a"/>${[38, 62, 86].map((r, i) => `<path d="M${120-r} ${30-r*.4} q${r} ${-r*.9} ${2*r} 0" stroke="#7ff7e4" stroke-width="5" fill="none" opacity="${.9 - i*.25}"/>`).join('')}`));
// ---------- space ----------
add('satellite', ['space', 'gps', 'internet', 'signal', 'isro'], 420, 260, () => { const p = grad('#2c5aa0', 'd');
  const panel = x => `<rect x="${x}" y="90" width="140" height="80" fill="url(#${p.id})" stroke="#9fb4d6" stroke-width="3"/>` + [1,2,3].map(i => `<path d="M${x + i*35} 90 v80" stroke="#9fb4d6" stroke-width="2"/>`).join('') + `<path d="M${x} 130 h140" stroke="#9fb4d6" stroke-width="2"/>`;
  return svg(420, 260, [p.def], panel(10) + panel(270) + `<path d="M150 130 h120" stroke="#b9c2cc" stroke-width="6"/><rect x="170" y="80" width="80" height="100" rx="10" fill="#e6b450"/><rect x="170" y="80" width="80" height="16" rx="6" fill="#f5d58a"/>
  <path d="M210 180 v24" stroke="#9aa3ad" stroke-width="6"/><path d="M180 214 q30 -26 60 0z" fill="#e9edf2"/><circle cx="210" cy="216" r="5" fill="#ff4a4a"/>`); });
add('satellite_dish', ['space', 'tv', 'signal', 'home'], 260, 280, () => svg(260, 280, [], shadow(130, 264, 70) + `<path d="M130 160 l-40 100 h80z" fill="#9aa3ad"/>
  <ellipse cx="120" cy="120" rx="90" ry="70" transform="rotate(-30 120 120)" fill="#e9edf2"/><ellipse cx="124" cy="124" rx="70" ry="52" transform="rotate(-30 124 124)" fill="#d6dce3"/>
  <path d="M124 124 L190 60" stroke="#7a838d" stroke-width="6"/><circle cx="192" cy="58" r="10" fill="#3a86d1"/>`));
add('globe_earth', ['space', 'world', 'internet', 'scale'], 360, 360, () => { return svg(360, 360, [`<radialGradient id="e" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#5bb4f0"/><stop offset=".7" stop-color="#1f6fc4"/><stop offset="1" stop-color="#0d3a7a"/></radialGradient>`],
  `<circle cx="180" cy="180" r="160" fill="url(#e)"/><path d="M90 120 q30 -30 70 -10 q20 30 -10 50 q-30 10 -40 40 q-30 -20 -20 -80z M200 90 q40 -10 70 20 q10 30 -20 40 q-40 0 -50 -60z M190 210 q40 -10 60 30 q-10 50 -50 60 q-30 -40 -10 -90z" fill="#3f9a4a"/>
  <circle cx="180" cy="180" r="160" fill="none" stroke="#9fd8ff" stroke-width="6" opacity=".5"/>`); });
// ---------- street ----------
add('road', ['street', 'traffic', 'city', 'tile'], 600, 200, () => svg(600, 200, [], `<rect x="0" y="40" width="600" height="120" fill="#3b3f46"/><rect x="0" y="30" width="600" height="12" fill="#b5ada0"/><rect x="0" y="158" width="600" height="12" fill="#b5ada0"/>
  ${[0,1,2,3,4,5].map(i => `<rect x="${20 + i*100}" y="96" width="60" height="8" rx="3" fill="#f4f1ea"/>`).join('')}`));
add('road_intersection', ['street', 'traffic', 'city', 'tile'], 400, 400, () => svg(400, 400, [], `<rect x="140" y="0" width="120" height="400" fill="#3b3f46"/><rect x="0" y="140" width="400" height="120" fill="#3b3f46"/>
  ${[0,1,2,3,4,5,6].map(i => `<rect x="${150 + i*15}" y="114" width="9" height="24" fill="#f4f1ea"/><rect x="${150 + i*15}" y="262" width="9" height="24" fill="#f4f1ea"/>`).join('')}`));
add('streetlight', ['street', 'city', 'night'], 160, 420, () => svg(160, 420, [`<radialGradient id="l"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>`],
  shadow(70, 408, 30) + `<path d="M70 404 v-330 q0 -30 30 -30 h30" stroke="#4a5058" stroke-width="10" fill="none"/><rect x="112" y="40" width="40" height="14" rx="6" fill="#4a5058"/><circle cx="132" cy="70" r="60" fill="url(#l)"/><rect x="118" y="52" width="28" height="6" rx="3" fill="#fff6d8"/>`));
add('traffic_light', ['street', 'traffic', 'signal'], 120, 360, () => svg(120, 360, [], shadow(60, 348, 26) + `<rect x="54" y="140" width="12" height="206" fill="#4a5058"/><rect x="26" y="20" width="68" height="140" rx="14" fill="#1d2631"/>
  <circle cx="60" cy="50" r="16" fill="#ff4a4a"/><circle cx="60" cy="90" r="16" fill="#5a4a20"/><circle cx="60" cy="130" r="16" fill="#1f4a30"/>`));
add('tree', ['nature', 'street', 'city'], 240, 320, () => svg(240, 320, [], shadow(120, 306, 70) + `<rect x="108" y="190" width="24" height="112" rx="6" fill="#7a4a2a"/>
  <circle cx="120" cy="120" r="80" fill="#3f9a4a"/><circle cx="80" cy="150" r="50" fill="#378a42"/><circle cx="160" cy="150" r="52" fill="#2f7d3a"/><circle cx="100" cy="90" r="34" fill="#5bb466" opacity=".7"/>`));
// ---------- people (simple, faceless-friendly figures; skin and clothes vary) ----------
const SKINS = ['#f1c39b', '#d89a6c', '#b97b52', '#8d5a3a'], CLOTH = ['#d94f3d', '#3a86d1', '#2f9e44', '#f4c430', '#8e5bd1', '#e8743b'];
function person({ x = 100, y = 0, s = 1, skin = 1, top = 0, bottom = '#3b3f46', pose = 'stand', hair = '#1c1410', long = false }) {
  const k = SKINS[skin], c = CLOTH[top];
  const armR = pose === 'phone' ? `<path d="M${x+22} ${y+96} q22 10 6 -24" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="${x+28}" cy="${y+70}" r="8" fill="${k}"/>
    <rect x="${x+14}" y="${y+52}" width="18" height="30" rx="4" fill="#1b1f24"/><rect x="${x+16}" y="${y+55}" width="14" height="22" rx="2" fill="#7ff7e4"/>`
    : pose === 'wave' ? `<path d="M${x+22} ${y+96} q30 -20 26 -56" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="${x+48}" cy="${y+36}" r="8" fill="${k}"/>`
    : `<path d="M${x+22} ${y+96} q10 30 6 56" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="${x+28}" cy="${y+154}" r="8" fill="${k}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})">${shadow(x, y+238, 34)}
   <rect x="${x-20}" y="${y+150}" width="17" height="84" rx="7" fill="${bottom}"/><rect x="${x+3}" y="${y+150}" width="17" height="84" rx="7" fill="${bottom}"/>
   <ellipse cx="${x-12}" cy="${y+236}" rx="14" ry="7" fill="#f4f1ea"/><ellipse cx="${x+12}" cy="${y+236}" rx="14" ry="7" fill="#f4f1ea"/>
   <path d="M${x-26} ${y+92} q26 -12 52 0 l6 66 h-64z" fill="${c}"/><path d="M${x-22} ${y+96} q-10 30 -6 56" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="${x-28}" cy="${y+154}" r="8" fill="${k}"/>
   ${armR}<rect x="${x-7}" y="${y+76}" width="14" height="18" fill="${k}"/><circle cx="${x}" cy="${y+56}" r="30" fill="${k}"/>
   <path d="M${x-31} ${y+56} q0 -36 31 -36 q31 0 31 36 q-10 -14 -31 -16 q-21 2 -31 16z" fill="${hair}"/>${long ? `<path d="M${x-31} ${y+52} q-6 40 6 50 h8 v-48z M${x+31} ${y+52} q6 40 -6 50 h-8 v-48z" fill="${hair}"/>` : ''}
   ${pose === 'phone' ? `<path d="M${x+18} ${y+66} l-10 -4" stroke="#7ff7e4" stroke-width="3" opacity=".6"/>` : ''}</g>`;
}
add('person', ['people', 'user', 'crowd'], 160, 260, () => svg(160, 260, [], person({ x: 80, y: 10, skin: 1, top: 1 })));
add('person_on_phone', ['people', 'phone', 'user', 'mobile', 'upi'], 160, 260, () => svg(160, 260, [], person({ x: 80, y: 10, skin: 2, top: 4, pose: 'phone', long: true })));
add('person_waving', ['people', 'hello', 'user'], 180, 260, () => svg(180, 260, [], person({ x: 80, y: 10, skin: 0, top: 3, pose: 'wave' })));
add('crowd_on_phones', ['people', 'crowd', 'scale', 'traffic', 'users', 'phone'], 560, 300, () => svg(560, 300, [],
  [[70, 40, .9, 3, 0, 'phone', false], [170, 20, 1, 1, 1, 'stand', true], [270, 36, .95, 2, 2, 'phone', false], [370, 24, 1, 0, 5, 'phone', true], [470, 40, .9, 1, 3, 'phone', false]]
  .map(([x, y, s, sk, tp, ps, lg]) => person({ x, y, s, skin: sk, top: tp, pose: ps, long: lg })).join('')));
// ---------- home and fun ----------
add('tv', ['home', 'tv', 'streaming', 'cricket', 'family'], 420, 320, () => svg(420, 320, [], shadow(210, 300, 170) + `<rect x="60" y="250" width="300" height="40" rx="6" fill="#8a5a3a"/><rect x="60" y="250" width="300" height="8" fill="#a06a44"/>
  <rect x="30" y="20" width="360" height="210" rx="12" fill="#1b1f24"/><rect x="44" y="34" width="332" height="182" rx="4" fill="#2f9e44"/><ellipse cx="210" cy="180" rx="140" ry="40" fill="#3fb357"/>
  <rect x="200" y="110" width="20" height="80" fill="#e9d3b0"/><circle cx="150" cy="150" r="10" fill="#fff"/><circle cx="150" cy="150" r="10" fill="none" stroke="#d94f3d" stroke-width="2"/>
  <rect x="300" y="44" width="66" height="26" rx="4" fill="#1b1f24" opacity=".8"/><text x="333" y="62" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="13" fill="#ff4a4a">● LIVE</text>
  <rect x="190" y="230" width="40" height="20" fill="#2a2f36"/>`));
add('arcade_machine', ['game', 'fun', 'gaming', 'parlour'], 240, 440, () => { const b = box(40, 60, 150, 360, 34, '#8e5bd1');
  return svg(240, 440, b.defs, shadow(120, 428, 100) + b.s + `<rect x="56" y="96" width="118" height="100" rx="6" fill="#0b0f1a"/><rect x="62" y="102" width="106" height="88" fill="#1a2a5a"/>
  ${[0,1,2,3,4].map(i => `<rect x="${72 + i*20}" y="${120 + (i%2)*10}" width="12" height="12" fill="${['#ffd23f','#ff4a4a','#59d6a6','#7ff7e4','#ff9db0'][i]}"/>`).join('')}<rect x="104" y="166" width="22" height="10" fill="#ffd23f"/>
  <path d="M40 220 h150 l-14 40 h-122z" fill="#2a2f36"/><circle cx="84" cy="236" r="9" fill="#ff4a4a"/><path d="M84 236 v-18" stroke="#1b1f24" stroke-width="6"/><circle cx="84" cy="214" r="8" fill="#ff4a4a"/>
  <circle cx="132" cy="238" r="8" fill="#59d6a6"/><circle cx="154" cy="232" r="8" fill="#ffd23f"/><rect x="40" y="60" width="150" height="26" fill="#ff4a4a"/><text x="115" y="80" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="18" fill="#fff">ARCADE</text>
  <rect x="96" y="320" width="40" height="8" rx="3" fill="#1b1f24"/>`); });
add('game_parlour', ['game', 'fun', 'gaming', 'parlour', 'shop', 'street'], 520, 400, () => { const b = box(30, 120, 400, 250, 50, '#2a2350');
  return svg(520, 400, b.defs, shadow(250, 384, 230) + b.s + `<rect x="30" y="80" width="400" height="44" rx="6" fill="#1b1430"/><text x="230" y="112" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="30" fill="#ff5ec4" style="filter:drop-shadow(0 0 6px #ff5ec4)">GAME ZONE</text>
  <rect x="60" y="160" width="340" height="160" fill="#120e24"/>${[0,1,2,3].map(i => `<rect x="${78 + i*82}" y="${190}" width="56" height="120" rx="6" fill="${['#8e5bd1','#3a86d1','#d94f3d','#2f9e44'][i]}"/><rect x="${84 + i*82}" y="200" width="44" height="36" fill="#7ff7e4" opacity=".85"/>`).join('')}
  <rect x="30" y="330" width="400" height="40" fill="${sh('#2a2350', -.3)}"/>`); });
add('laptop_student', ['home', 'study', 'student', 'laptop', 'work'], 360, 260, () => svg(360, 260, [], shadow(180, 244, 150) + `<path d="M60 200 h240 l30 30 h-300z" fill="#b9c2cc"/>
  <rect x="80" y="40" width="200" height="160" rx="10" fill="#1d2631"/><rect x="90" y="50" width="180" height="140" rx="4" fill="#f6f1e7"/>${[0,1,2,3,4,5].map(i => `<rect x="102" y="${66 + i*18}" width="${100 + (i*37)%60}" height="8" rx="3" fill="#d9d0bf"/>`).join('')}
  <rect x="210" y="160" width="50" height="20" rx="6" fill="#f0a63a"/><rect x="270" y="150" width="34" height="46" rx="6" fill="#f3f0ea"/><rect x="274" y="156" width="26" height="8" fill="#b9773c"/>`));
// write
const manifest = { pack: 'real-world-v1', style: 'warm soft-shaded 2.5D vector, top-left light, transparent background', license: 'original, made for The Technology Fiction', assets: [] };
for (const [name, a] of Object.entries(A)) { fs.writeFileSync(`${OUT}/svg/${name}.svg`, a.svg); manifest.assets.push({ id: name, file: `svg/${name}.svg`, png: `png/${name}.png`, width: a.w, height: a.h, tags: a.tags }); }
fs.writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 1)); console.log(Object.keys(A).length, 'assets');
