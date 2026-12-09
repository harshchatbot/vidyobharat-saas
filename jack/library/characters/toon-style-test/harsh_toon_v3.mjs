// Harsh "Desi Toon" v3 (2026-11-28): adult proportions (not chibi), defined jaw + nose, big expressive eyes,
// heavy brows, and a tall voluminous hair mass built from large curved clumps with clump-separation strokes.
// harshV3(mood, { arms:'down'|'up' }) -> <svg> 600x900 half body. Moods: smile | neutral | shocked | strain | laugh | smug | worried
import { eyes, brows, mouth } from './toon.mjs';
const INK = '#17100d';
const OL = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const SKIN = '#e2a676', SHADE = '#bf7d4e', HAIR = '#14100e', SEP = '#3c3f48';
const TEE = '#f2a33a', TEE_S = '#cc7c1c', DEN = '#4a72ad', DEN_S = '#33558a', DEN_L = '#7097d0';
const FACE = 'M206 334 Q200 250 300 240 Q400 250 394 334 L390 404 Q382 474 334 506 Q300 524 266 506 Q218 474 210 404Z';
const HAIR_MASS = 'M214 372 C196 340 186 312 192 286 C170 290 156 282 148 268 C170 266 180 254 184 240 C160 228 150 206 150 184 C168 200 186 204 200 200 C188 170 190 140 206 114 C214 140 228 152 244 156 C246 124 262 100 290 80 C292 108 300 124 314 132 C328 104 352 88 386 82 C374 106 370 126 372 140 C398 128 424 128 450 136 C430 150 418 168 414 186 C436 192 452 206 462 228 C440 224 424 230 414 240 C420 270 414 300 402 330 C398 348 392 362 388 372Z';
const FRINGE = 'M204 304 C214 250 258 222 300 222 C352 222 390 246 400 304 C390 298 380 302 372 320 C366 298 356 286 340 282 C342 302 336 318 322 332 C316 302 306 290 290 286 C290 304 282 320 264 334 C264 308 256 294 244 290 C242 308 234 320 220 328 C220 316 212 306 204 304Z';
const SEPS = 'M206 114 C224 150 236 180 240 214 M290 80 C298 120 300 160 296 206 M386 82 C372 120 360 160 352 204 M450 136 C422 160 402 190 394 222 M150 184 C176 210 196 232 206 254 M148 268 C170 270 190 276 200 290 M462 228 C440 236 420 252 408 270 M322 332 C330 302 330 272 318 244 M264 334 C276 304 282 272 274 242 M372 320 C380 298 384 272 376 252';

function arms(kind) {
  const tube = (d) => `<path d="${d}" stroke="${INK}" stroke-width="66" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${SKIN}" stroke-width="56" fill="none" stroke-linecap="round"/>`;
  const sleeve = (d) => `<path d="${d}" stroke="${INK}" stroke-width="84" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${DEN}" stroke-width="74" fill="none" stroke-linecap="round"/>`;
  if (kind === 'up') return tube('M160 640 C120 520 110 360 150 150') + tube('M440 640 C480 520 490 360 450 150') +
    `<path d="M128 470 q14 -30 10 -70 M472 470 q-14 -30 -10 -70 M150 300 q-10 -30 -4 -60 M450 300 q10 -30 4 -60" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M120 150 q-4 -50 30 -56 q34 -2 36 50 q-8 18 -36 18 q-26 0 -30 -12z M414 150 q2 -52 36 -50 q34 6 30 56 q-4 12 -30 12 q-28 0 -36 -18z" fill="${SKIN}" ${OL(5)}/>` +
    `<path d="M134 112 v22 M150 104 v26 M166 108 v24 M434 108 v24 M450 104 v26 M466 112 v22" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` +
    sleeve('M168 650 C150 610 144 590 150 570') + sleeve('M432 650 C450 610 456 590 450 570');
  return '';
}

function fxV3(mood) {
  const sw = (x, y, s = 1) => `<path d="M${x} ${y} q${10 * s} ${16 * s} 0 ${26 * s} q${-10 * s} ${-8 * s} 0 ${-26 * s}z" fill="#bfe8ff" stroke="${INK}" stroke-width="3"/>`;
  const shake = (x, y, d) => `<path d="M${x} ${y} q${d * 12} 16 0 32 q${-d * 12} 16 0 32" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M${x + d * 20} ${y + 10} q${d * 10} 14 0 28 q${-d * 10} 14 0 28" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
  if (mood === 'strain') return sw(372, 352, .8) + sw(234, 420, .7) + sw(366, 440, .6) + shake(70, 220, -1) + shake(530, 220, 1) + shake(90, 640, -1) + shake(510, 640, 1);
  if (mood === 'shocked') return sw(392, 300) + `<path d="M150 330 l-26 -16 M160 296 l-16 -24 M450 330 l26 -16 M440 296 l16 -24" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
  if (mood === 'worried') return sw(390, 320, .9);
  if (mood === 'laugh') return `<path d="M170 380 l-26 -8 M172 414 l-28 6 M430 380 l26 -8 M428 414 l28 6" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
  return '';
}

export function harshV3(mood = 'smile', { arms: armKind = 'down' } = {}) {
  const id = `f${mood}${armKind}${Math.random().toString(36).slice(2, 7)}`;
  const faceT = 'translate(300 129) scale(1.34) translate(-201 0)';
  return `<svg viewBox="0 0 600 900" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">
 <defs><clipPath id="${id}"><path d="${FACE}"/></clipPath><clipPath id="${id}h"><path d="${HAIR_MASS}"/><path d="${FRINGE}"/></clipPath></defs>
 <!-- torso: saffron tee + open denim jacket -->
 <path d="M110 900 Q118 660 196 612 Q248 584 300 588 Q352 584 404 612 Q482 660 490 900Z" fill="${TEE}" ${OL(6)}/>
 <path d="M240 596 Q300 660 360 596 L368 680 Q300 720 232 680Z" fill="${TEE_S}"/>
 <path d="M246 596 Q300 640 354 596" fill="none" ${OL(5)}/>
 <path d="M312 700 l-24 46 h20 l-14 42 l40 -56 h-22 l18 -32z" fill="#fff3d6" ${OL(4)}/>
 <path d="M110 900 Q118 660 196 612 L232 600 L254 700 L236 900Z" fill="${DEN}" ${OL(6)}/>
 <path d="M490 900 Q482 660 404 612 L368 600 L346 700 L364 900Z" fill="${DEN}" ${OL(6)}/>
 <path d="M126 900 Q132 740 176 660 L190 900Z M474 900 Q468 740 424 660 L410 900Z" fill="${DEN_S}"/>
 <path d="M196 612 L254 700 L218 672 L190 624Z M404 612 L346 700 L382 672 L410 624Z" fill="${DEN_L}" ${OL(5)}/>
 <circle cx="404" cy="720" r="13" fill="#ffd23f" ${OL(4)}/><text x="404" y="725" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="#203a63">TF</text>
 <path d="M200 780 q14 50 8 110 M400 780 q-14 50 -8 110" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
 ${arms(armKind)}
 <!-- neck -->
 <path d="M256 500 L254 600 Q300 628 346 600 L344 500Z" fill="${SKIN}" ${OL(6)}/>
 <path d="M256 520 Q300 572 344 520 L345 560 Q300 592 255 560Z" fill="${SHADE}"/>
 <path d="M282 570 q18 10 36 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
 <g transform="translate(0 40)">
 <!-- hair mass behind -->
 <path d="${HAIR_MASS}" fill="${HAIR}" ${OL(6)}/>
 <!-- ears -->
 <path d="M214 352 q-30 -6 -30 30 q2 34 34 42z" fill="${SKIN}" ${OL(5)}/><path d="M206 366 q-12 10 -2 30" stroke="${INK}" stroke-width="3" fill="none"/>
 <path d="M386 352 q30 -6 30 30 q-2 34 -34 42z" fill="${SHADE}" ${OL(5)}/><path d="M394 366 q12 10 2 30" stroke="${INK}" stroke-width="3" fill="none"/>
 <!-- face with one hard cel-shadow tone -->
 <path d="${FACE}" fill="${SHADE}"/>
 <g clip-path="url(#${id})">
  <path d="M190 230 L346 230 Q360 330 352 420 Q340 490 300 530 L190 530Z" fill="${SKIN}"/>
  <path d="M200 300 L222 340 L244 304 L266 346 L290 300 L322 350 L340 296 L372 336 L410 300 L410 220 L200 220Z" fill="${SHADE}"/>
 </g>
 <path d="${FACE}" fill="none" ${OL(6)}/>
 <path d="M362 448 q-10 30 -34 50" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
 <g transform="translate(300 392) scale(1.55) translate(-201 -196)">${eyes(mood, {})}${brows(mood, {})}</g>
 <!-- nose: bridge line + nostril hook + shade side -->
 <path d="M304 396 Q296 432 302 444 Q312 448 318 440" fill="none" ${OL(4.5)}/>
 <path d="M305 408 Q320 432 316 442 Q308 442 306 430Z" fill="${SHADE}"/>
 <g transform="${faceT}">${mouth(mood, {})}</g>
 ${mood === 'strain' ? `<path d="M286 360 q8 10 4 22 M314 360 q-8 10 -4 22 M290 430 q-8 -2 -12 -8 M318 430 q8 -2 12 -8" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` : ''}
 <!-- front fringe clumps -->
 <path d="${FRINGE}" fill="${HAIR}" ${OL(6)}/>
 <g clip-path="url(#${id}h)"><path d="${SEPS}" stroke="${SEP}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="${SEPS}" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round" transform="translate(3 2)"/></g>
 <path d="${FRINGE}" fill="none" ${OL(6)}/>
 <!-- sunglasses resting in the hair -->
 <g transform="rotate(-6 300 200)"><path d="M214 196 H386" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <path d="M222 190 q2 -7 12 -7 h52 q9 0 9 9 q-2 30 -38 32 q-36 0 -35 -34z" fill="#2a3a52" ${OL(5)}/><path d="M306 192 q0 -9 9 -9 h52 q10 0 12 7 q-1 34 -37 34 q-36 -2 -36 -32z" fill="#2a3a52" ${OL(5)}/>
  <path d="M236 194 l22 -7 l-13 26z M320 194 l22 -7 l-13 26z" fill="#cfe6ff" opacity=".7"/></g>
 ${fxV3(mood)}
 </g>

</svg>`;
}
