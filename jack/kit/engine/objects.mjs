// Hand-drawn hero objects for the scenes that need a real "thing" on screen (closeup, evidence, moneytrail, restore,
// cover). Flat toon style with a dark outline, to sit next to the toon cast. Every object is a 400x400 SVG string.
// obj(id, {text}) returns the SVG; `text` replaces the main label on objects that carry one (note, screen, letter...).
const S = 'stroke="#1b1430" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const label = (s, x, y, size, fill = '#1b1430', extra = '') =>
  `<text x="${x}" y="${y}" font-family="Inter,sans-serif" font-weight="900" font-size="${size}" text-anchor="middle" fill="${fill}" style="color:${fill}" ${extra}>${esc(s)}</text>`;
const fit = (s, w, max) => Math.min(max, w/(Math.max(1, String(s).length)*.62));   // font size that keeps a label inside w

function qr(x, y, n, c) {   // looks like a QR code, on purpose does not scan
  let out = '';
  const finder = (i, j) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, b]) => i >= a && i < a + 7 && j >= b && j < b + 7);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (finder(i, j)) continue;
    const v = Math.sin(i*12.9898 + j*78.233)*43758.5453;
    if (v - Math.floor(v) > .52) out += `<rect x="${x + i*c}" y="${y + j*c}" width="${c}" height="${c}" fill="#1b1430"/>`;
  }
  for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]])
    out += `<rect x="${x + a*c + c/2}" y="${y + b*c + c/2}" width="${6*c}" height="${6*c}" fill="none" stroke="#1b1430" stroke-width="${c}"/><rect x="${x + (a + 2)*c}" y="${y + (b + 2)*c}" width="${3*c}" height="${3*c}" fill="#1b1430"/>`;
  return out;
}

const O = {
  qr: () => `<rect x="50" y="30" width="300" height="340" rx="26" fill="#fff" ${S}/><rect x="50" y="30" width="300" height="56" rx="26" fill="#6b4fa8" ${S}/>${label('SCAN & PAY', 200, 71, 32, '#fff')}${qr(89, 108, 21, 10.6)}`,
  passbook: o => `<path d="M60 70 L320 50 L345 340 L85 362Z" fill="#1f5fa8" ${S}/><path d="M60 70 L85 362 L70 366 L46 78Z" fill="#164577" ${S}/><g transform="rotate(-4 200 200)"><rect x="112" y="98" width="190" height="66" rx="8" fill="#fff" ${S}/>${label(o.text ?? 'PASSBOOK', 207, 143, fit(o.text ?? 'PASSBOOK', 170, 40))}<circle cx="207" cy="245" r="44" fill="#ffd166" ${S}/>${label('₹', 207, 266, 58)}</g>`,
  note: o => `<g transform="rotate(-6 200 200)"><rect x="20" y="105" width="360" height="190" rx="14" fill="#a9b18f" ${S}/><rect x="42" y="127" width="316" height="146" rx="8" fill="none" stroke="#6e775a" stroke-width="5"/><circle cx="200" cy="200" r="52" fill="#dfe4cc" stroke="#6e775a" stroke-width="5"/>${label(o.text ?? '₹500', 200, 214, fit(o.text ?? '₹500', 96, 40))}${label('₹', 82, 180, 44, '#4d553c', 'data-decor')}${label('₹', 318, 256, 44, '#4d553c', 'data-decor')}</g>`,
  cash: o => [0, 1, 2].map(i => `<g transform="translate(0 ${-i*34})"><rect x="40" y="220" width="320" height="110" rx="14" fill="${['#8a9470', '#99a37e', '#a9b18f'][i]}" ${S}/></g>`).join('') + `<rect x="155" y="146" width="90" height="190" fill="#ffd166" ${S}/>${label(o.text ?? '₹', 200, 216, fit(o.text ?? '₹', 80, 60), undefined, o.text ? '' : 'data-decor')}`,
  wallet: () => `<rect x="80" y="70" width="240" height="120" rx="10" fill="#a9b18f" ${S} transform="rotate(-6 200 130)"/><rect x="40" y="120" width="320" height="220" rx="34" fill="#8a4b2d" ${S}/><path d="M40 180 H360" stroke="#6d3820" stroke-width="8"/><rect x="250" y="200" width="125" height="72" rx="24" fill="#a45c39" ${S}/><circle cx="290" cy="236" r="14" fill="#ffd166" ${S}/>`,
  phone: o => `<rect x="105" y="20" width="190" height="360" rx="34" fill="#1b1430" ${S}/><rect x="120" y="50" width="160" height="296" rx="14" fill="${o.color ?? '#5ff2d8'}"/>${String(o.text ?? '').split('\n').map((s, i, a) => label(s, 200, 210 + (i - (a.length - 1)/2)*52, fit(s, 146, 46))).join('')}<rect x="172" y="30" width="56" height="10" rx="5" fill="#443a5c"/>`,
  otp: o => `<rect x="30" y="70" width="340" height="220" rx="36" fill="#fff" ${S}/><path d="M90 288 L84 350 L150 288" fill="#fff" ${S}/><rect x="42" y="250" width="110" height="34" fill="#fff"/>${label('OTP', 200, 136, 46, '#6b4fa8')}${label(o.text ?? '4 8 2 1', 200, 226, fit(o.text ?? '4 8 2 1', 280, 70), '#e53935')}`,
  card: o => `<g transform="rotate(-8 200 200)"><rect x="30" y="95" width="340" height="215" rx="26" fill="#d64161" ${S}/><rect x="30" y="135" width="340" height="38" fill="#1b1430"/><rect x="62" y="196" width="60" height="46" rx="8" fill="#ffd166" ${S}/>${label(o.text ?? '•••• 4821', 235, 285, 38, '#fff')}</g>`,
  letter: o => `<path d="M80 30 H280 L340 90 V370 H80Z" fill="#fffdf6" ${S}/><path d="M280 30 V90 H340" fill="#e3dcc8" ${S}/>${label(o.text ?? 'BANK', 195, 135, fit(o.text ?? 'BANK', 190, 54), '#c62828')}${[180, 215, 250, 285, 320].map((y, i) => `<path d="M115 ${y} H${[305, 290, 305, 270, 220][i]}" stroke="#b9b1c9" stroke-width="10" stroke-linecap="round"/>`).join('')}`,
  photo: () => `<g transform="rotate(5 200 200)"><rect x="60" y="30" width="280" height="340" rx="10" fill="#fffdf6" ${S}/><rect x="85" y="55" width="230" height="230" fill="#c9a26b"/><circle cx="165" cy="150" r="38" fill="#7a5533"/><circle cx="240" cy="165" r="32" fill="#7a5533"/><path d="M105 285 Q165 175 225 285Z" fill="#7a5533"/><path d="M190 285 Q240 195 295 285Z" fill="#8d6640"/></g>`,
  sim: () => `<path d="M110 40 H240 L310 110 V360 H110Z" fill="#ff9f1c" ${S}/><rect x="150" y="185" width="120" height="130" rx="18" fill="#ffd166" ${S}/><path d="M150 228 H270 M150 272 H270 M210 185 V315" stroke="#1b1430" stroke-width="7"/>`,
  memorycard: () => `<path d="M90 40 H260 L320 100 V360 H90Z" fill="#33415c" ${S}/>${[125, 165, 205, 245].map(x => `<rect x="${x}" y="65" width="22" height="60" fill="#ffd166"/>`).join('')}<rect x="120" y="180" width="170" height="130" rx="10" fill="#fff" ${S}/>${label('64 GB', 205, 258, 46)}`,
  scooter: () => `<circle cx="95" cy="300" r="50" fill="#2b2b36" ${S}/><circle cx="95" cy="300" r="18" fill="#c9ccd1"/><circle cx="305" cy="300" r="50" fill="#2b2b36" ${S}/><circle cx="305" cy="300" r="18" fill="#c9ccd1"/><path d="M60 250 Q70 175 150 180 H215 L235 262 H272 L300 130 L330 136 L322 262 Q316 288 270 296 H150 Q140 245 95 243 Q72 244 60 250Z" fill="#2bb6a3" ${S}/><rect x="80" y="146" width="140" height="36" rx="18" fill="#5a3820" ${S}/><path d="M300 130 L272 92 H238" fill="none" ${S}/><circle cx="318" cy="150" r="18" fill="#ffe7a0" ${S}/>`,
  key: () => `<circle cx="125" cy="200" r="78" fill="#ffd166" ${S}/><circle cx="125" cy="200" r="32" fill="#6b4fa8" ${S}/><path d="M203 180 H360 V265 H322 V220 H290 V255 H255 V220 H203Z" fill="#ffd166" ${S}/>`,
  lock: o => `<path d="M125 180 V125 a75 75 0 0 1 150 0 V180" fill="none" stroke="#1b1430" stroke-width="46"/><path d="M125 180 V125 a75 75 0 0 1 150 0 V180" fill="none" stroke="#c9ccd1" stroke-width="26"/><rect x="75" y="175" width="250" height="190" rx="28" fill="${o.color ?? '#e53935'}" ${S}/><circle cx="200" cy="250" r="24" fill="#1b1430"/><rect x="190" y="255" width="20" height="60" fill="#1b1430"/>`,
  bell: () => `<path d="M200 50 Q300 60 300 180 Q300 260 340 300 H60 Q100 260 100 180 Q100 60 200 50Z" fill="#ffd166" ${S}/><circle cx="200" cy="328" r="28" fill="#ff9f1c" ${S}/>`,
  heart: () => `<path d="M200 350 C40 240 40 70 145 75 Q185 78 200 125 Q215 78 255 75 C360 70 360 240 200 350Z" fill="#ff3b5c" ${S}/>`,
  laptop: o => `<rect x="70" y="70" width="260" height="190" rx="18" fill="#1b1430" ${S}/><rect x="88" y="88" width="224" height="154" rx="6" fill="${o.color ?? '#3a86ff'}"/>${label(o.text ?? '', 200, 182, fit(o.text ?? '', 200, 50), '#fff')}<path d="M30 270 H370 L345 325 H55Z" fill="#c9ccd1" ${S}/>`,
  bangles: () => `<ellipse cx="165" cy="215" rx="125" ry="140" fill="none" stroke="#1b1430" stroke-width="56"/><ellipse cx="165" cy="215" rx="125" ry="140" fill="none" stroke="#ffc233" stroke-width="36"/><ellipse cx="235" cy="190" rx="125" ry="140" fill="none" stroke="#1b1430" stroke-width="56"/><ellipse cx="235" cy="190" rx="125" ry="140" fill="none" stroke="#ffd766" stroke-width="36"/>${Array.from({ length: 10 }, (_, i) => { const a = i*Math.PI/5; return `<circle cx="${235 + 125*Math.cos(a)}" cy="${190 + 140*Math.sin(a)}" r="9" fill="#d7263d" stroke="#1b1430" stroke-width="4"/>`; }).join('')}`,
  ring: () => `<circle cx="200" cy="245" r="105" fill="none" stroke="#1b1430" stroke-width="54"/><circle cx="200" cy="245" r="105" fill="none" stroke="#ffc233" stroke-width="34"/><path d="M130 85 L160 40 H240 L270 85 L200 160Z" fill="#8fe3ff" ${S}/><path d="M130 85 H270 M175 85 L200 155 L225 85" stroke="#1b1430" stroke-width="6" fill="none"/>`,
  chai: () => `<path d="M110 90 H290 L265 350 H135Z" fill="#c9772f" ${S}/><path d="M110 90 H290 L286 135 H114Z" fill="#f2d9b8" ${S}/><path d="M165 160 V320 M205 160 V320 M242 160 V320" stroke="#fff" stroke-width="9" opacity=".45"/>`,
  bag: o => `<path d="M140 130 V100 a60 60 0 0 1 120 0 V130" fill="none" stroke="#1b1430" stroke-width="20"/><path d="M75 125 H325 L345 360 H55Z" fill="${o.color ?? '#d64161'}" ${S}/>${label(o.text ?? '', 200, 265, fit(o.text ?? '', 220, 60), '#fff')}`,
  bill: o => `<path d="M85 30 H315 V350 l-29 20 -29 -20 -29 20 -28 -20 -29 20 -29 -20 -29 20 -28 -20Z" fill="#fffdf6" ${S}/>${label('BILL', 200, 95, 50)}<path d="M115 125 H285 M115 165 H285 M115 205 H240" stroke="#9a94a8" stroke-width="9" stroke-linecap="round"/>${label(o.text ?? '₹', 200, 300, fit(o.text ?? '₹', 190, 62), '#c62828')}`,
  // hooded stranger for scam stories: no face, only eyes, so nobody real is shown
  thief: () => `<path d="M40 400 Q45 260 130 235 H270 Q355 260 360 400Z" fill="#2b2440" ${S}/><path d="M200 25 Q325 35 318 185 Q310 262 200 268 Q90 262 82 185 Q75 35 200 25Z" fill="#3a3157" ${S}/><path d="M200 75 Q280 82 275 175 Q268 235 200 238 Q132 235 125 175 Q120 82 200 75Z" fill="#120c22"/><path d="M145 150 L188 164 Q172 186 150 174Z M255 150 L212 164 Q228 186 250 174Z" fill="#ff4d4d"/><path d="M165 208 Q200 228 235 208" stroke="#ff4d4d" stroke-width="7" fill="none" stroke-linecap="round"/>`,
};
export const OBJECTS = Object.keys(O);
export function obj(id, o = {}) {
  if (!O[id]) { console.error('unknown object ' + id); return ''; }
  return `<svg viewBox="0 0 400 400" style="width:100%;height:100%;overflow:visible;display:block">${O[id](o)}</svg>`;
}
