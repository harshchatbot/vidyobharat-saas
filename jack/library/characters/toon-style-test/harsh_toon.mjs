// Harsh "Desi Toon" enhance (2026-11-28): the SAME Harsh design (chibi build, side-swept spiky fringe, sunglasses,
// saffron lightning tee, denim jacket, TF badge, cargo pants, red-sole sneakers) redrawn in flat 2D cartoon style:
// bold ink outlines, one-tone cel shading, heavy brows, chunky hair clumps with highlights, comic FX.
// harshToon(mood, { arms:'down'|'up'|'hips', glasses:'hair'|'eyes' }) -> <svg> string, viewBox 300x460 (same as harsh.mjs).
// Moods: smile | laugh | shocked | strain | cool | worried
const INK = '#17100d';
const OL = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const SKIN = '#e6a877', SHADE = '#c4824f', HAIR = '#16100e', HL = '#556078';
const TEE = '#f2a33a', TEE_S = '#cf7f1c', DEN = '#4a72ad', DEN_S = '#33558a', DEN_L = '#7097d0';
const HEAD = 'M58 150 Q56 70 150 62 Q244 70 242 150 L238 196 Q228 244 186 262 Q150 274 114 262 Q72 244 62 196Z';
let uid = 0;

function eyes(mood) {
  const y = 176, L = 108, R = 192;
  if (mood === 'laugh') return [L, R].map(c => `<path d="M${c - 20} ${y + 6} Q${c} ${y - 16} ${c + 20} ${y + 6}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`).join('') +
    `<path d="M${L - 26} ${y + 6} q-7 12 0 17 q7 -5 0 -17z M${R + 26} ${y + 6} q-7 12 0 17 q7 -5 0 -17z" fill="#8fd3ff" stroke="${INK}" stroke-width="2.5"/>`;
  if (mood === 'strain') return `<path d="M${L - 20} ${y - 10} L${L + 14} ${y + 1} L${L - 18} ${y + 11}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M${R + 20} ${y - 10} L${R - 14} ${y + 1} L${R + 18} ${y + 11}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shocked = mood === 'shocked', cool = mood === 'cool', worried = mood === 'worried';
  const rx = shocked ? 24 : 22, ry = shocked ? 27 : cool ? 15 : 23, ir = shocked ? 9 : 14, cy = cool ? y + 6 : y;
  const look = cool ? 8 : 0;
  return [L, R].map((c, i) => {
    const id = `e${uid++}`;
    let s = `<clipPath id="${id}"><ellipse cx="${c}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>`;
    s += `<ellipse cx="${c}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff"/>`;
    s += `<g clip-path="url(#${id})">`;
    if (!shocked) s += `<circle cx="${c + look + (i ? -2 : 2)}" cy="${cy + 3}" r="${ir}" fill="#6a3a1a"/>`;
    s += `<circle cx="${c + look + (i ? -2 : 2)}" cy="${cy + 3}" r="${shocked ? 7 : 7.5}" fill="${INK}"/>`;
    s += `<circle cx="${c + look + (i ? -2 : 2) - 5}" cy="${cy - 4}" r="${shocked ? 3 : 5}" fill="#fff"/><circle cx="${c + look + 5}" cy="${cy + 9}" r="2" fill="#fff"/>`;
    // lower half shading of the eye white (cel)
    s += `<path d="M${c - rx} ${cy - ry * .2} Q${c} ${cy - ry - 6} ${c + rx} ${cy - ry * .2} V${cy - ry - 4} H${c - rx}Z" fill="#d9dce6"/>`;
    s += `</g>`;
    s += `<ellipse cx="${c}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
    // heavy top lash line with a flick at the outer corner
    const o = i ? 1 : -1;
    s += `<path d="M${c - rx - 3} ${cy + 2} Q${c} ${cy - ry - 9} ${c + rx + 3} ${cy + 2}" fill="none" stroke="${INK}" stroke-width="${cool ? 10 : 7}" stroke-linecap="round"/>`;
    s += `<path d="M${c + o * (rx + 2)} ${cy - 2} l${o * 8} -6" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
    if (worried) s += `<path d="M${c - 14} ${cy + ry + 6} q14 4 28 0" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    return s;
  }).join('');
}

function brows(mood) {
  const m = { smile: [-2, -6], laugh: [-10, -6], shocked: [-20, -14], strain: [16, -8], cool: [8, 2], worried: [-14, 6] }[mood] ?? [0, 0];
  const one = (c, side, raise) => {
    const inner = c + side * 22, outer = c - side * 26, y = 136;
    const yi = y + m[0] - raise, yo = y + m[1] - raise, mid = (yi + yo) / 2 - 7;
    return `<path d="M${outer} ${yo + 3} Q${c} ${mid - 7} ${inner} ${yi - 6} L${inner + side * 2} ${yi + 6} Q${c} ${mid + 8} ${outer} ${yo + 3}Z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  };
  return one(108, 1, 0) + one(192, -1, mood === 'cool' ? 10 : 0);
}

function mouth(mood) {
  const cx = 152, y = 226;
  switch (mood) {
    case 'smile': return `<path d="M${cx - 24} ${y - 6} Q${cx} ${y + 4} ${cx + 24} ${y - 6} Q${cx + 18} ${y + 20} ${cx} ${y + 20} Q${cx - 18} ${y + 20} ${cx - 24} ${y - 6}Z" fill="#6b1d16"/>` +
      `<path d="M${cx - 21} ${y - 3} Q${cx} ${y + 5} ${cx + 21} ${y - 3} L${cx + 18} ${y + 5} Q${cx} ${y + 10} ${cx - 18} ${y + 5}Z" fill="#fff"/>` +
      `<path d="M${cx - 24} ${y - 6} Q${cx} ${y + 4} ${cx + 24} ${y - 6} Q${cx + 18} ${y + 20} ${cx} ${y + 20} Q${cx - 18} ${y + 20} ${cx - 24} ${y - 6}Z" fill="none" ${OL}/>`;
    case 'laugh': return `<path d="M${cx - 32} ${y - 12} Q${cx} ${y - 4} ${cx + 32} ${y - 12} Q${cx + 26} ${y + 32} ${cx} ${y + 32} Q${cx - 26} ${y + 32} ${cx - 32} ${y - 12}Z" fill="#6b1d16"/>` +
      `<path d="M${cx - 28} ${y - 9} Q${cx} ${y - 2} ${cx + 28} ${y - 9} L${cx + 26} ${y} Q${cx} ${y + 6} ${cx - 26} ${y}Z" fill="#fff"/>` +
      `<path d="M${cx - 15} ${y + 28} Q${cx} ${y + 12} ${cx + 15} ${y + 28} Q${cx} ${y + 34} ${cx - 15} ${y + 28}Z" fill="#e0675b"/>` +
      `<path d="M${cx - 32} ${y - 12} Q${cx} ${y - 4} ${cx + 32} ${y - 12} Q${cx + 26} ${y + 32} ${cx} ${y + 32} Q${cx - 26} ${y + 32} ${cx - 32} ${y - 12}Z" fill="none" ${OL}/>`;
    case 'shocked': return `<ellipse cx="${cx}" cy="${y + 4}" rx="12" ry="17" fill="#6b1d16" ${OL}/><path d="M${cx - 7} ${y + 15} q7 -8 14 0" fill="#e0675b"/>`;
    case 'strain': {
      let t = `<path d="M${cx - 30} ${y - 8} H${cx + 30} Q${cx + 34} ${y + 5} ${cx + 30} ${y + 16} H${cx - 30} Q${cx - 34} ${y + 5} ${cx - 30} ${y - 8}Z" fill="#fff" ${OL}/><path d="M${cx - 31} ${y + 4} H${cx + 31}" stroke="${INK}" stroke-width="3"/>`;
      for (const dx of [-18, -6, 6, 18]) t += `<path d="M${cx + dx} ${y - 7} V${y + 15}" stroke="${INK}" stroke-width="2.2"/>`;
      return t;
    }
    case 'cool': return `<path d="M${cx - 18} ${y} Q${cx + 4} ${y + 6} ${cx + 22} ${y - 10}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${cx + 18} ${y - 14} l7 6" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case 'worried': return `<path d="M${cx - 18} ${y + 4} Q${cx - 9} ${y - 5} ${cx} ${y + 2} Q${cx + 9} ${y - 5} ${cx + 18} ${y + 4}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  }
  return '';
}

function fx(mood) {
  const sw = (x, y, s = 1) => `<path d="M${x} ${y} q${8 * s} ${12 * s} 0 ${20 * s} q${-8 * s} ${-6 * s} 0 ${-20 * s}z" fill="#bfe8ff" stroke="${INK}" stroke-width="2.5"/>`;
  const shake = (x, y, d) => `<path d="M${x} ${y} q${d * 9} 13 0 26 q${-d * 9} 13 0 26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M${x + d * 15} ${y + 8} q${d * 8} 11 0 22 q${-d * 8} 11 0 22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
  if (mood === 'strain') return sw(232, 118) + sw(70, 200, .8) + sw(222, 214, .7) + shake(-14, 120, -1) + shake(314, 120, 1) + shake(20, 300, -1) + shake(280, 300, 1) +
    `<path d="M132 150 q6 8 3 16 M168 150 q-6 8 -3 16 M138 206 q-6 -2 -9 -7 M166 206 q6 -2 9 -7" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  if (mood === 'shocked') return sw(236, 110) + `<path d="M12 90 l-18 -14 M20 64 l-10 -20 M288 90 l18 -14 M280 64 l10 -20" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  if (mood === 'worried') return sw(234, 128, .9);
  if (mood === 'laugh') return `<path d="M8 140 l-20 -6 M10 168 l-22 4 M292 140 l20 -6 M290 168 l22 4" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  return '';
}

function arm(path, hand) {
  // ink outline under a denim sleeve stroke = bold-outlined tube
  return `<path d="${path}" stroke="${INK}" stroke-width="34" fill="none" stroke-linecap="round"/><path d="${path}" stroke="${DEN}" stroke-width="25" fill="none" stroke-linecap="round"/>` +
    `<circle cx="${hand[0]}" cy="${hand[1]}" r="15" fill="${SKIN}" ${OL}/>`;
}

export function harshToon(mood = 'smile', { arms = 'down', glasses = 'hair' } = {}) {
  const id = `hd${uid++}`;
  const A = {
    down: [['M100 276 Q78 306 74 344', [72, 350]], ['M200 276 Q222 306 226 344', [228, 350]]],
    up: [['M98 272 Q20 220 18 70', [18, 54]], ['M202 272 Q280 220 282 70', [282, 54]]],
    hips: [['M100 276 Q60 300 92 330', [98, 330]], ['M200 276 Q240 300 208 330', [202, 330]]],
  }[arms];
  const hairT = 'translate(150 62) scale(1.37 0.86) translate(-201 -98)';
  return `<svg viewBox="0 0 300 460" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">
 <defs><clipPath id="${id}"><path d="${HEAD}"/></clipPath></defs>
 <ellipse cx="150" cy="448" rx="80" ry="11" fill="#000" opacity=".28"/>
 <!-- legs: cargo pants + chunky sneakers with red soles -->
 <path d="M110 348 H148 V424 H112Z" fill="#3e434b" ${OL}/><path d="M152 348 H190 L188 424 H152Z" fill="#3e434b" ${OL}/>
 <path d="M114 384 h16 v16 h-16z M170 384 h16 v16 h-16z" fill="#2c3036" stroke="${INK}" stroke-width="2.5"/>
 <path d="M134 352 V420 M172 352 V420" stroke="#2c3036" stroke-width="5"/>
 <path d="M98 422 h52 a10 10 0 0 1 10 10 v4 h-70 v-2 a12 12 0 0 1 8 -12z" fill="#f4f1ea" ${OL}/><path d="M90 434 h70 v6 h-70z" fill="#e0402f" stroke="${INK}" stroke-width="3"/>
 <path d="M150 422 h52 a12 12 0 0 1 8 12 v2 h-70 v-4 a10 10 0 0 1 10 -10z" fill="#f4f1ea" ${OL}/><path d="M140 434 h70 v6 h-70z" fill="#e0402f" stroke="${INK}" stroke-width="3"/>
 <!-- tee -->
 <path d="M100 262 Q150 246 200 262 L210 356 H90Z" fill="${TEE}" ${OL}/>
 <path d="M118 262 Q150 290 182 262 L186 300 Q150 318 114 300Z" fill="${TEE_S}"/>
 <path d="M156 288 l-14 26 h12 l-8 24 l22 -32 h-12 l10 -18z" fill="#fff3d6" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
 <!-- open denim jacket -->
 <path d="M104 260 Q82 266 80 290 L74 358 H122 L126 264Z" fill="${DEN}" ${OL}/>
 <path d="M196 260 Q218 266 220 290 L226 358 H178 L174 264Z" fill="${DEN}" ${OL}/>
 <path d="M80 300 L76 358 H96 Q92 320 96 290Z M220 300 L224 358 H204 Q208 320 204 290Z" fill="${DEN_S}"/>
 <path d="M104 260 L126 288 L120 262Z M196 260 L174 288 L180 262Z" fill="${DEN_L}" ${OL}/>
 <circle cx="194" cy="304" r="8" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/><text x="194" y="307.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="8.5" fill="#203a63">TF</text>
 <!-- arms -->
 ${arm(A[0][0], A[0][1])}${arm(A[1][0], A[1][1])}
 ${glasses === 'hand' ? '' : ''}
 <!-- neck -->
 <path d="M132 236 H168 V270 Q150 280 132 270Z" fill="${SKIN}" ${OL}/><path d="M132 244 Q150 262 168 244 V258 Q150 272 132 258Z" fill="${SHADE}"/>
 <!-- back hair -->
 <path d="M52 196 Q28 116 70 72 Q110 32 162 34 Q232 38 258 92 Q274 142 250 200 L240 150 Q222 104 150 100 Q80 104 62 150Z" fill="${HAIR}" ${OL}/>
 <!-- ears -->
 <ellipse cx="58" cy="180" rx="16" ry="23" fill="${SKIN}" ${OL}/><path d="M55 171 q9 6 2 17" stroke="${INK}" stroke-width="2.5" fill="none"/>
 <ellipse cx="242" cy="180" rx="16" ry="23" fill="${SHADE}" ${OL}/><path d="M245 171 q-9 6 -2 17" stroke="${INK}" stroke-width="2.5" fill="none"/>
 <!-- face + one-tone cel shadow -->
 <path d="${HEAD}" fill="${SHADE}"/>
 <g clip-path="url(#${id})">
  <ellipse cx="136" cy="170" rx="100" ry="116" fill="${SKIN}"/>
  <g transform="${hairT}"><path d="M126 170 Q138 156 150 166 Q160 148 172 150 Q186 148 194 172 Q206 148 222 146 Q234 150 236 170 Q246 150 262 152 Q272 160 276 180 L280 60 L120 60Z" fill="${SHADE}"/></g>
 </g>
 <path d="${HEAD}" fill="none" ${OL}/>
 <ellipse cx="88" cy="212" rx="15" ry="8" fill="#ff7f6e" opacity=".35"/><ellipse cx="212" cy="212" rx="15" ry="8" fill="#ff7f6e" opacity=".35"/>
 ${glasses === 'eyes' ? '' : eyes(mood)}
 ${brows(mood)}
 <!-- nose -->
 <path d="M154 186 Q146 204 152 210 Q158 212 162 208" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
 <path d="M154 192 Q164 204 161 208 Q156 208 155 200Z" fill="${SHADE}"/>
 ${mouth(mood)}
 <!-- front hair: Harsh's side-swept spiky fringe, now as big curved clumps with cel highlights -->
 <g transform="${hairT}">
  <path vector-effect="non-scaling-stroke" d="M130 182 Q112 160 116 132 Q100 122 104 102 Q118 112 128 108 Q110 80 126 56 Q138 80 150 84 Q148 50 172 26 Q174 56 184 68 Q196 34 230 16 Q218 48 222 64 Q250 40 288 38 Q266 58 258 80 Q290 76 316 92 Q292 100 278 110 Q300 128 302 152 Q286 140 272 142 Q274 154 270 168 Q258 136 240 128 Q244 144 236 154 Q222 130 204 128 Q206 146 196 156 Q186 132 170 134 Q170 150 160 160 Q152 140 140 146 Q138 164 130 182Z" fill="${HAIR}" ${OL}/>
  <path vector-effect="non-scaling-stroke" d="M138 96 Q146 76 156 70 M182 66 Q196 44 214 32 M234 70 Q252 54 274 48 M262 98 Q282 92 300 96 M118 124 Q124 116 130 116" stroke="${HL}" stroke-width="7" fill="none" stroke-linecap="round"/>
 </g>
 <!-- signature sunglasses -->
 ${glasses === 'eyes' ? `<g><path d="M62 172 H238" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
   <path d="M68 166 q2 -6 10 -6 h54 q8 0 8 8 q-2 32 -36 34 q-34 0 -36 -36z" fill="#11161d" ${OL}/><path d="M160 168 q0 -8 8 -8 h54 q8 0 10 6 q-2 36 -36 36 q-34 -2 -36 -34z" fill="#11161d" ${OL}/>
   <path d="M80 170 l20 -6 l-12 24z M172 170 l20 -6 l-12 24z" fill="#fff" opacity=".4"/></g>${mouth(mood)}` :
   `<g transform="rotate(-7 150 52)"><path d="M66 56 H234" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
   <path d="M72 52 q2 -5 9 -5 h48 q7 0 7 7 q-2 25 -31 27 q-31 0 -33 -29z" fill="#2a3a52" ${OL}/><path d="M164 54 q0 -7 7 -7 h48 q7 0 9 5 q-2 29 -33 29 q-29 -2 -31 -27z" fill="#2a3a52" ${OL}/>
   <path d="M84 55 l20 -6 l-12 22z M176 55 l20 -6 l-12 22z" fill="#cfe6ff" opacity=".75"/><path d="M80 52 h50 M172 52 h50" stroke="#6f8fb8" stroke-width="2.5"/></g>`}
 ${fx(mood)}
</svg>`;
}
