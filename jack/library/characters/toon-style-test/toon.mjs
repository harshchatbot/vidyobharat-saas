// JACK "Desi Toon" style test (2026-11-28): flat 2D cartoon, bold black outlines, one-tone cel shading,
// big expressive eyes with heavy brows, chunky stylised hair with cel highlights. Original designs.
// toonHarsh(mood) / toonAnu(mood) return an <svg> string, 400x520 bust (head + shoulders).
// Moods: neutral | smile | laugh | shocked | strain | smug | worried

const INK = '#17100d';
const OL = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

export function eyes(mood, o) {
  const { lx = 170, rx = 232, y = 196, female = false } = o;
  const look = mood === 'smug' ? 7 : 0;
  let s = '';
  const open = (cx, flip) => {
    const ry = mood === 'shocked' ? 18 : mood === 'smug' ? 9 : 13;
    const rxE = mood === 'shocked' ? 19 : 18;
    const pr = mood === 'shocked' ? 5 : 8.5;
    const cy = mood === 'smug' ? y + 3 : y;
    let e = `<ellipse cx="${cx}" cy="${cy}" rx="${rxE}" ry="${ry}" fill="#fff" ${OL}/>`;
    e += `<clipPath id="c${cx}${mood}${female}"><ellipse cx="${cx}" cy="${cy}" rx="${rxE}" ry="${ry}"/></clipPath>`;
    e += `<g clip-path="url(#c${cx}${mood}${female})"><circle cx="${cx + look}" cy="${cy + 1}" r="${pr}" fill="${INK}"/>` +
      `<circle cx="${cx + look - 3}" cy="${cy - 3}" r="${pr * 0.38}" fill="#fff"/></g>`;
    // heavy upper lid line
    e += `<path d="M${cx - rxE - 3} ${cy + 1} Q${cx} ${cy - ry - 7} ${cx + rxE + 3} ${cy + 1}" fill="none" stroke="${INK}" stroke-width="${mood === 'smug' ? 8 : 6.5}" stroke-linecap="round"/>`;
    if (female) e += `<path d="M${flip ? cx + rxE + 1 : cx - rxE - 1} ${cy - 2} l${flip ? 8 : -8} -6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    if (mood === 'smile') e += `<path d="M${cx - 12} ${cy + ry + 5} Q${cx} ${cy + ry + 1} ${cx + 12} ${cy + ry + 5}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
    return e;
  };
  if (mood === 'laugh') {
    s += `<path d="M${lx - 16} ${y + 4} Q${lx} ${y - 14} ${lx + 16} ${y + 4}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    s += `<path d="M${rx - 16} ${y + 4} Q${rx} ${y - 14} ${rx + 16} ${y + 4}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    // happy tears
    s += `<path d="M${lx - 20} ${y + 4} q-6 10 0 14 q6 -4 0 -14z M${rx + 20} ${y + 4} q-6 10 0 14 q6 -4 0 -14z" fill="#8fd3ff" stroke="${INK}" stroke-width="2"/>`;
  } else if (mood === 'strain') {
    s += `<path d="M${lx - 17} ${y - 8} L${lx + 12} ${y + 1} L${lx - 15} ${y + 9}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="M${rx + 17} ${y - 8} L${rx - 12} ${y + 1} L${rx + 15} ${y + 9}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="M${lx - 22} ${y + 14} l8 -2 M${rx + 22} ${y + 14} l-8 -2" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
  } else {
    s += open(lx, false) + open(rx, true);
  }
  return s;
}

export function brows(mood, o) {
  const { lx = 170, rx = 232, y = 168, w = 12 } = o;
  // [inner dy, outer dy] per mood (negative = up)
  const m = { neutral: [2, -2], smile: [-2, -4], laugh: [-8, -4], shocked: [-16, -12], strain: [14, -6], smug: [6, 0], worried: [-10, 4] }[mood];
  const one = (cx, side, raise = 0) => {
    const inner = cx + side * 20, outer = cx - side * 22;
    const yi = y + m[0] - raise, yo = y + m[1] - raise;
    const mid = (yi + yo) / 2 - 6;
    // tapered thick brow as a filled shape
    return `<path d="M${outer} ${yo + 2} Q${cx} ${mid - w / 2} ${inner} ${yi - w / 2} L${inner + side * 2} ${yi + w / 2} Q${cx} ${mid + w / 2 + 2} ${outer} ${yo + 2}Z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  };
  return one(lx, 1, 0) + one(rx, -1, mood === 'smug' ? 12 : 0);
}

export function mouth(mood, o) {
  const { cx = 201, y = 262, lip = null } = o;
  const lipC = lip || '#b5523e';
  switch (mood) {
    case 'neutral': return `<path d="M${cx - 14} ${y} Q${cx} ${y - 4} ${cx + 14} ${y + 1}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M${cx - 6} ${y + 9} q6 3 12 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 'smile': return `<path d="M${cx - 26} ${y - 6} Q${cx} ${y + 4} ${cx + 26} ${y - 6} Q${cx + 20} ${y + 24} ${cx} ${y + 24} Q${cx - 20} ${y + 24} ${cx - 26} ${y - 6}Z" fill="#6b1d16" ${OL}/>` +
      `<path d="M${cx - 22} ${y - 3} Q${cx} ${y + 5} ${cx + 22} ${y - 3} L${cx + 19} ${y + 6} Q${cx} ${y + 11} ${cx - 19} ${y + 6}Z" fill="#fff"/>` +
      `<path d="M${cx - 26} ${y - 6} Q${cx} ${y + 4} ${cx + 26} ${y - 6} Q${cx + 20} ${y + 24} ${cx} ${y + 24} Q${cx - 20} ${y + 24} ${cx - 26} ${y - 6}Z" fill="none" ${OL}/>`;
    case 'laugh': return `<path d="M${cx - 32} ${y - 10} Q${cx} ${y - 2} ${cx + 32} ${y - 10} Q${cx + 26} ${y + 38} ${cx} ${y + 38} Q${cx - 26} ${y + 38} ${cx - 32} ${y - 10}Z" fill="#6b1d16"/>` +
      `<path d="M${cx - 28} ${y - 7} Q${cx} ${y} ${cx + 28} ${y - 7} L${cx + 26} ${y + 2} Q${cx} ${y + 8} ${cx - 26} ${y + 2}Z" fill="#fff"/>` +
      `<path d="M${cx - 16} ${y + 34} Q${cx} ${y + 16} ${cx + 16} ${y + 34} Q${cx} ${y + 40} ${cx - 16} ${y + 34}Z" fill="#e0675b"/>` +
      `<path d="M${cx - 32} ${y - 10} Q${cx} ${y - 2} ${cx + 32} ${y - 10} Q${cx + 26} ${y + 38} ${cx} ${y + 38} Q${cx - 26} ${y + 38} ${cx - 32} ${y - 10}Z" fill="none" ${OL}/>`;
    case 'shocked': return `<ellipse cx="${cx}" cy="${y + 8}" rx="13" ry="18" fill="#6b1d16" ${OL}/><path d="M${cx - 7} ${y + 20} q7 -8 14 0" fill="#e0675b"/>`;
    case 'strain': {
      let t = `<path d="M${cx - 30} ${y - 6} L${cx + 30} ${y - 6} Q${cx + 34} ${y + 8} ${cx + 30} ${y + 18} L${cx - 30} ${y + 18} Q${cx - 34} ${y + 8} ${cx - 30} ${y - 6}Z" fill="#fff" ${OL}/>`;
      t += `<path d="M${cx - 31} ${y + 6} H${cx + 31}" stroke="${INK}" stroke-width="3"/>`;
      for (const dx of [-18, -6, 6, 18]) t += `<path d="M${cx + dx} ${y - 5} V${y + 17}" stroke="${INK}" stroke-width="2.2"/>`;
      return t;
    }
    case 'smug': return `<path d="M${cx - 16} ${y + 2} Q${cx + 6} ${y + 6} ${cx + 22} ${y - 8}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M${cx + 19} ${y - 12} l6 6" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case 'worried': return `<path d="M${cx - 18} ${y + 6} Q${cx - 9} ${y - 3} ${cx} ${y + 4} Q${cx + 9} ${y - 3} ${cx + 18} ${y + 6}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  }
  return '';
}

export function fx(mood, o = {}) {
  const sw = (x, y, s = 1) => `<path d="M${x} ${y} q${8 * s} ${12 * s} 0 ${20 * s} q${-8 * s} ${-6 * s} 0 ${-20 * s}z" fill="#bfe8ff" stroke="${INK}" stroke-width="2.5"/>`;
  const shake = (x, y, d) => `<path d="M${x} ${y} q${d * 8} 12 0 24 q${-d * 8} 12 0 24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M${x + d * 14} ${y + 8} q${d * 7} 10 0 20 q${-d * 7} 10 0 20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
  if (mood === 'strain') return sw(262, 150, 0.9) + sw(140, 230, 0.7) + sw(255, 236, 0.6) + shake(62, 160, -1) + shake(338, 160, 1) +
    // forehead/nose wrinkles
    `<path d="M187 182 q6 6 4 14 M215 182 q-6 6 -4 14 M192 226 q-6 -2 -9 -6 M210 226 q6 -2 9 -6" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  if (mood === 'shocked') return sw(270, 140) + `<path d="M70 120 l-18 -14 M76 98 l-10 -20 M330 120 l18 -14 M324 98 l10 -20" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  if (mood === 'worried') return sw(268, 158, 0.9) + `<path d="M178 140 q10 -6 20 0 M206 138 q10 -6 20 0" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`;
  if (mood === 'laugh') return `<path d="M60 150 l-20 -6 M62 176 l-22 4 M340 150 l20 -6 M338 176 l22 4" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  return '';
}

const DEFS = (id) => `<defs><clipPath id="hd${id}"><path d="${HEAD}"/></clipPath></defs>`;
const HEAD = 'M134 176 Q130 108 201 98 Q272 108 268 176 L265 222 Q258 272 222 296 Q201 310 180 296 Q144 272 137 222Z';

export function toonHarsh(mood = 'neutral') {
  const id = 'H' + mood;
  const skin = '#e3a675', shade = '#c27f52', hair = '#15100e', hl = '#4b5466';
  return `<svg viewBox="0 0 400 520" xmlns="http://www.w3.org/2000/svg">${DEFS(id)}
  <!-- torso: saffron tee + open denim overshirt -->
  <path d="M86 520 Q92 392 142 352 Q172 336 201 340 Q230 336 260 352 Q310 392 316 520Z" fill="#f2a33a" ${OL}/>
  <path d="M150 360 Q201 400 252 360 Q236 420 201 424 Q166 420 150 360Z" fill="#d1801f"/>
  <path d="M190 448 l-14 28 h12 l-8 26 l24 -34 h-12 l10 -20z" fill="#fff3d6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M86 520 Q92 392 142 352 L162 346 L176 420 L160 520Z" fill="#4a72ad" ${OL}/>
  <path d="M316 520 Q310 392 260 352 L240 346 L226 420 L242 520Z" fill="#4a72ad" ${OL}/>
  <path d="M100 520 Q104 430 132 390 L140 520Z M300 520 Q296 430 270 392 L262 520Z" fill="#33558a"/>
  <path d="M142 352 L176 420 L150 400 L138 360Z M260 352 L226 420 L252 400 L264 360Z" fill="#6f95cf" ${OL}/>
  <path d="M118 440 q10 30 6 70 M284 440 q-10 30 -6 70" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <!-- neck -->
  <path d="M172 276 L170 346 Q201 364 232 346 L230 276Z" fill="${skin}" ${OL}/>
  <path d="M172 288 Q201 318 230 288 L231 312 Q201 332 171 312Z" fill="${shade}"/>
  <!-- back hair -->
  <path d="M128 214 Q110 150 134 104 Q170 56 222 62 Q276 72 288 132 Q294 180 274 216 L262 170 Q248 128 201 124 Q152 128 140 170Z" fill="${hair}" ${OL}/>
  <!-- ears -->
  <ellipse cx="134" cy="204" rx="15" ry="22" fill="${skin}" ${OL}/><path d="M131 196 q8 6 2 16" stroke="${INK}" stroke-width="2.5" fill="none"/>
  <ellipse cx="268" cy="204" rx="15" ry="22" fill="${shade}" ${OL}/><path d="M271 196 q-8 6 -2 16" stroke="${INK}" stroke-width="2.5" fill="none"/>
  <!-- face with one-tone cel shadow on the right side + under the fringe -->
  <path d="${HEAD}" fill="${shade}"/>
  <g clip-path="url(#hd${id})">
    <ellipse cx="188" cy="196" rx="76" ry="112" fill="${skin}"/>
    <path d="M126 170 Q138 156 150 166 Q160 148 172 150 Q186 148 194 172 Q206 148 222 146 Q234 150 236 170 Q246 150 262 152 Q272 160 276 180 L280 90 L120 90Z" fill="${shade}"/>
  </g>
  <path d="${HEAD}" fill="none" ${OL}/>
  <!-- jaw/cheek accent line -->
  <path d="M244 262 q-8 18 -22 28" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  ${eyes(mood, {})}
  ${brows(mood, {})}
  <!-- nose -->
  <path d="M203 206 Q196 230 202 236 Q208 238 212 234" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M203 214 Q214 228 211 234 Q206 234 205 226Z" fill="${shade}"/>
  ${mouth(mood, {})}
  <!-- front hair: big curved clumps flicking up and swept to his left, cel highlight streaks -->
  <path d="M130 182 Q112 160 116 132 Q100 122 104 102 Q118 112 128 108 Q110 80 126 56 Q138 80 150 84 Q148 50 172 26 Q174 56 184 68 Q196 34 230 16 Q218 48 222 64 Q250 40 288 38 Q266 58 258 80 Q290 76 316 92 Q292 100 278 110 Q300 128 302 152 Q286 140 272 142 Q274 154 270 168 Q258 136 240 128 Q244 144 236 154 Q222 130 204 128 Q206 146 196 156 Q186 132 170 134 Q170 150 160 160 Q152 140 140 146 Q138 164 130 182Z" fill="${hair}" ${OL}/>
  <path d="M138 96 Q146 76 156 70 M182 66 Q196 44 214 32 M234 70 Q252 54 274 48 M262 98 Q282 92 300 96 M118 124 Q124 116 130 116" stroke="${hl}" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${fx(mood)}
</svg>`;
}

export function toonAnu(mood = 'neutral') {
  const id = 'A' + mood;
  const skin = '#d99a6c', shade = '#b67650', hair = '#120d0c', hl = '#4a3f52';
  const o = { female: true };
  return `<svg viewBox="0 0 400 520" xmlns="http://www.w3.org/2000/svg">${DEFS(id)}
  <!-- long hair behind -->
  <path d="M124 160 Q108 260 104 380 Q150 410 200 400 Q250 410 298 380 Q294 260 278 160 Q270 80 201 78 Q132 80 124 160Z" fill="${hair}" ${OL}/>
  <!-- torso: teal kurti + mustard dupatta -->
  <path d="M86 520 Q92 392 142 352 Q172 338 201 342 Q230 338 260 352 Q310 392 316 520Z" fill="#1f8f8a" ${OL}/>
  <path d="M160 352 Q201 392 242 352 Q201 410 160 352Z" fill="#14706c" ${OL}/>
  <path d="M100 520 Q106 430 136 390 L144 520Z M300 520 Q296 430 268 392 L258 520Z" fill="#167470"/>
  <path d="M244 350 Q290 362 306 420 L316 520 L262 520 Q262 440 230 380Z" fill="#e9b13b" ${OL}/>
  <path d="M262 520 Q262 440 232 384 L246 384 Q276 440 280 520Z" fill="#c98f1f"/>
  <circle cx="290" cy="470" r="4" fill="#c0392b"/><circle cx="278" cy="436" r="4" fill="#c0392b"/><circle cx="300" cy="500" r="4" fill="#c0392b"/>
  <!-- neck + chain -->
  <path d="M182 278 L182 348 Q201 360 220 348 L220 278Z" fill="${skin}" ${OL}/>
  <path d="M182 290 Q201 314 220 290 L220 310 Q201 326 182 310Z" fill="${shade}"/>
  <path d="M176 340 Q201 378 226 340" fill="none" stroke="#f2c230" stroke-width="3.5"/>
  <!-- jhumkas -->
  <path d="M136 226 l-10 24 h20z" fill="#f2c230" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="136" cy="254" r="4" fill="#f2c230" stroke="${INK}" stroke-width="2"/>
  <path d="M266 226 l-10 24 h20z" fill="#f2c230" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="266" cy="254" r="4" fill="#f2c230" stroke="${INK}" stroke-width="2"/>
  <!-- face (softer jaw) -->
  <path d="M140 178 Q138 110 201 102 Q264 110 262 178 L259 220 Q252 266 222 290 Q201 304 180 290 Q150 266 143 220Z" fill="${shade}"/>
  <clipPath id="af${id}"><path d="M140 178 Q138 110 201 102 Q264 110 262 178 L259 220 Q252 266 222 290 Q201 304 180 290 Q150 266 143 220Z"/></clipPath>
  <g clip-path="url(#af${id})"><ellipse cx="190" cy="198" rx="70" ry="108" fill="${skin}"/>
    <path d="M120 150 Q170 130 201 112 Q232 130 284 150 L284 90 L120 90Z" fill="${shade}"/></g>
  <path d="M140 178 Q138 110 201 102 Q264 110 262 178 L259 220 Q252 266 222 290 Q201 304 180 290 Q150 266 143 220Z" fill="none" ${OL}/>
  ${eyes(mood, o)}
  ${brows(mood, { w: 4, y: 166 })}
  <path d="M203 208 Q197 228 202 233 Q207 235 210 232" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
  ${mouth(mood, { y: 258 })}
  <ellipse cx="160" cy="236" rx="13" ry="7" fill="#ff7f6e" opacity=".35"/><ellipse cx="244" cy="236" rx="13" ry="7" fill="#ff7f6e" opacity=".35"/>
  <circle cx="201" cy="148" r="5" fill="#c0392b" stroke="${INK}" stroke-width="1.5"/>
  <!-- front hair: centre parting, two big swept curtains -->
  <path d="M201 92 Q150 96 132 150 Q122 196 132 236 Q118 220 112 180 Q108 110 160 84 Q200 70 201 92Z" fill="${hair}" ${OL}/>
  <path d="M201 92 Q246 96 266 146 Q278 190 270 232 Q288 216 292 176 Q294 110 244 84 Q204 70 201 92Z" fill="${hair}" ${OL}/>
  <path d="M201 92 Q170 110 150 150 Q162 116 196 98Z" fill="${hair}"/>
  <path d="M201 94 Q232 110 252 148 Q240 114 206 98Z" fill="${hair}"/>
  <path d="M160 96 Q140 112 132 140 M246 96 Q266 112 272 140" stroke="${hl}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M201 92 L201 110" stroke="#c0392b" stroke-width="3"/>
  ${fx(mood)}
</svg>`;
}
