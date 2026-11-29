// Harsh toon rig v2 (2026-11-28): built from the H1 front view so the body, hands, hair and face keep the
// original Gemini art. Only the face features are swapped (sprites from H1 for neutral/smile, SVG in the
// same style for other moods) and the head moves on the neck. No H3 arm pieces (they looked morphed).
// Usage: const h = mountHarshToon2(host, base); poseHarshToon2(h, t, { mood, talk, look, shake, bounce, tilt, body:'down' })
// Stage: 622 x 1450 (figure px). Moods: neutral smile grin laugh wink shocked worried angry strain think cool
// body: 'down' (H1 arms) | any extra pose png added later as parts_v2/body_<name>.png with the same collar line.
const INK = '#141011', SKIN = '#e49e76', IRIS = '#3b3535';
export const STAGE2 = { w: 622, h: 1450 };
const EL = [206, 491], ER = [402, 491], MOUTH = [315, 602];

function eye([cx, cy], { look = [0, 0], wide = 1, lid = 0, small = false } = {}) {
  const rx = 56 * wide, ry = 45 * wide, id = `e${cx}${Math.round(wide * 100)}${Math.round(lid * 10)}${small ? 's' : ''}`;
  const ix = cx + look[0] * 14, iy = cy + 3 + look[1] * 9, ir = small ? 15 : 37;
  const almond = `M${cx - rx} ${cy + 4} Q${cx - rx * .6} ${cy - ry} ${cx} ${cy - ry} Q${cx + rx * .7} ${cy - ry} ${cx + rx} ${cy - 2} Q${cx + rx * .6} ${cy + ry} ${cx} ${cy + ry} Q${cx - rx * .7} ${cy + ry} ${cx - rx} ${cy + 4}Z`;
  let s = `<clipPath id="${id}"><path d="${almond}"/></clipPath><path d="${almond}" fill="#fff"/>`;
  s += `<g clip-path="url(#${id})"><circle cx="${ix}" cy="${iy}" r="${ir}" fill="${IRIS}"/><circle cx="${ix}" cy="${iy}" r="${ir * .72}" fill="#5a5352"/><circle cx="${ix}" cy="${iy}" r="${ir * .52}" fill="#161212"/>` +
    `<circle cx="${ix - ir * .35}" cy="${iy - ir * .38}" r="${small ? 5 : 13}" fill="#fff"/><circle cx="${ix + ir * .45}" cy="${iy + ir * .35}" r="${small ? 2.5 : 5}" fill="#fff"/>`;
  if (lid > 0) s += `<rect x="${cx - rx - 4}" y="${cy - ry - 4}" width="${2 * rx + 8}" height="${(2 * ry + 8) * lid}" fill="${SKIN}"/><path d="M${cx - rx} ${cy - ry + (2 * ry + 8) * lid} H${cx + rx}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
  s += `</g><path d="M${cx - rx - 4} ${cy + 6} Q${cx - rx * .6} ${cy - ry - 4} ${cx} ${cy - ry - 3} Q${cx + rx * .7} ${cy - ry - 4} ${cx + rx + 4} ${cy - 2}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
  s += `<path d="M${cx - rx + 6} ${cy + 14} Q${cx - rx * .5} ${cy + ry + 2} ${cx} ${cy + ry + 1} Q${cx + rx * .6} ${cy + ry} ${cx + rx - 4} ${cy + 8}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  return s;
}
const closed = ([cx, cy], happy = true) => `<path d="M${cx - 50} ${cy + (happy ? 12 : 0)} Q${cx} ${cy + (happy ? -34 : 24)} ${cx + 50} ${cy + (happy ? 12 : 0)}" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`;
const squeeze = ([cx, cy], d) => `<path d="M${cx - d * 44} ${cy - 24} L${cx + d * 34} ${cy} L${cx - d * 44} ${cy + 24}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`;
// brow: thick slab like H1 (rounded ends). inner/outer = vertical offsets (negative = up)
function brow(side, inner = 0, outer = 0) {
  const [xo, xi] = side < 0 ? [138, 272] : [470, 336];
  const yo = 428 + outer, yi = 426 + inner, ym = Math.min(yo, yi) - 14;
  const mx = (xo + xi) / 2;
  return `<path d="M${xo} ${yo} Q${mx} ${ym - 18} ${xi} ${yi - 10} L${xi} ${yi + 12} Q${mx} ${ym + 14} ${xo} ${yo + 14}Z" fill="${INK}" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>`;
}
const BROW = { grin: [-10, -12], laugh: [-16, -10], wink: [-8, -10], shocked: [-34, -26], worried: [-30, 8], angry: [26, -12], strain: [30, -14], think: [6, 0], cool: [8, 2] };
function mouth(mood, talk) {
  const [cx, y] = MOUTH;
  const open = (w, h, teeth = true, tongue = true) => {
    const p = `M${cx - w} ${y - 6} Q${cx} ${y + 6} ${cx + w} ${y - 10} Q${cx + w * .75} ${y + h} ${cx} ${y + h + 4} Q${cx - w * .8} ${y + h} ${cx - w} ${y - 6}Z`;
    return `<path d="${p}" fill="#5e1c18"/>` +
      (teeth ? `<path d="M${cx - w + 8} ${y - 3} Q${cx} ${y + 7} ${cx + w - 8} ${y - 7} L${cx + w - 12} ${y + 6} Q${cx} ${y + 14} ${cx - w + 12} ${y + 8}Z" fill="#fff"/>` : '') +
      (tongue ? `<path d="M${cx - w * .5} ${y + h - 2} Q${cx} ${y + h * .45} ${cx + w * .5} ${y + h - 2} Q${cx} ${y + h + 5} ${cx - w * .5} ${y + h - 2}Z" fill="#e2675e"/>` : '') +
      `<path d="${p}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
  };
  if (talk > 0.06 && !['laugh', 'shocked', 'strain'].includes(mood)) { const k = Math.min(1, talk); return open(34 + 12 * k, 10 + 40 * k, k > .3, true); }
  switch (mood) {
    case 'grin': case 'wink': return open(58, 40);
    case 'laugh': return open(68, 70);
    case 'shocked': return `<ellipse cx="${cx}" cy="${y + 12}" rx="24" ry="34" fill="#5e1c18" stroke="${INK}" stroke-width="7"/><path d="M${cx - 13} ${y + 34} q13 -12 26 0" fill="#e2675e"/>`;
    case 'worried': return `<path d="M${cx - 40} ${y + 10} Q${cx - 20} ${y - 8} ${cx} ${y + 4} Q${cx + 20} ${y - 8} ${cx + 40} ${y + 10}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    case 'angry': return `<path d="M${cx - 40} ${y + 14} Q${cx} ${y - 12} ${cx + 40} ${y + 14}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`;
    case 'think': return `<path d="M${cx - 14} ${y + 2} Q${cx + 18} ${y - 6} ${cx + 40} ${y + 8}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    case 'neutral': return `<path d="M${cx - 34} ${y + 2} Q${cx} ${y + 6} ${cx + 34} ${y}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    case 'strain': {
      let s = `<rect x="${cx - 60}" y="${y - 18}" width="120" height="46" rx="14" fill="#fff" stroke="${INK}" stroke-width="7"/><path d="M${cx - 60} ${y + 5} H${cx + 60}" stroke="${INK}" stroke-width="4"/>`;
      for (const dx of [-36, -12, 12, 36]) s += `<path d="M${cx + dx} ${y - 16} V${y + 26}" stroke="${INK}" stroke-width="3.5"/>`;
      return s;
    }
  }
  return null; // use the original H1 smile sprite
}
function fxSVG(mood, shake, t) {
  const sw = (x, y, s = 1) => `<path d="M${x} ${y} q${15 * s} ${24 * s} 0 ${38 * s} q${-15 * s} ${-13 * s} 0 ${-38 * s}z" fill="#bfe8ff" stroke="${INK}" stroke-width="4"/>`;
  const lines = (x, y, d) => `<path d="M${x} ${y} q${d * 16} 22 0 44 q${-d * 16} 22 0 44" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M${x + d * 30} ${y + 14} q${d * 13} 18 0 36 q${-d * 13} 18 0 36" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
  let s = '';
  if (['shocked', 'worried', 'strain'].includes(mood)) s += sw(478, 360 + (t * 50 % 26));
  if (mood === 'strain') s += sw(150, 560, .8);
  if (mood === 'shocked') s += `<path d="M40 300 l-40 -26 M70 230 l-26 -40 M582 300 l40 -26 M552 230 l26 -40" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
  if (mood === 'laugh') s += `<path d="M${EL[0] - 70} ${EL[1] + 10} q-11 18 0 26 q11 -8 0 -26z M${ER[0] + 70} ${ER[1] + 10} q-11 18 0 26 q11 -8 0 -26z" fill="#9fdcff" stroke="${INK}" stroke-width="3.5"/>`;
  if (shake > 0) s += `<g opacity="${shake}">${lines(-30, 380, -1)}${lines(652, 380, 1)}${lines(-20, 900, -1)}${lines(642, 900, 1)}</g>`;
  return s;
}

export function mountHarshToon2(host, base = './parts_v2/') {
  host.innerHTML = `<div class="hs" style="position:relative;width:622px;height:1450px">
   <div class="sh" style="position:absolute;left:111px;top:1404px;width:400px;height:52px;border-radius:50%;background:rgba(0,0,0,.28);filter:blur(4px)"></div>
   <div class="body" style="position:absolute;inset:0;transform-origin:311px 1440px">
    <img class="bodyimg" src="${base}body_down.png" style="position:absolute;left:0;top:0;width:622px;height:1450px">
    <div style="position:absolute;left:258px;top:640px;width:108px;height:90px;background:${SKIN};border-radius:30px"></div>
    <div class="head" style="position:absolute;inset:0;transform-origin:311px 700px">
     <img src="${base}head_clean.png" style="position:absolute;left:0;top:0;width:622px;height:1450px">
     <img class="f_brows" src="${base}feat_brows.png" style="position:absolute;left:0;top:0;width:622px;height:1450px">
     <img class="f_eyes" src="${base}feat_eyes.png" style="position:absolute;left:0;top:0;width:622px;height:1450px">
     <img class="f_mouth" src="${base}feat_mouth.png" style="position:absolute;left:0;top:0;width:622px;height:1450px">
     <svg class="face" viewBox="0 0 622 1450" width="622" height="1450" style="position:absolute;left:0;top:0;overflow:visible"></svg>
    </div>
   </div>
   <svg class="fx" viewBox="0 0 622 1450" width="622" height="1450" style="position:absolute;left:0;top:0;overflow:visible"></svg></div>`;
  const q = s => host.querySelector(s);
  return { body: q('.body'), head: q('.head'), face: q('.face'), fx: q('.fx'), sh: q('.sh'), fb: q('.f_brows'), fe: q('.f_eyes'), fm: q('.f_mouth'), bodyimg: q('.bodyimg'), base };
}

export function poseHarshToon2(h, t, { mood = 'smile', talk = 0, look = [0, 0], shake = 0, bounce = 1, tilt = null, body = 'down' } = {}) {
  const blink = ((t + 0.4) % 3.3) < 0.11;
  const sprEyes = ['neutral', 'smile'].includes(mood) && !blink && look[0] === 0 && look[1] === 0;
  const sprBrows = ['neutral', 'smile'].includes(mood) || (blink && !BROW[mood]);
  const m = mouth(mood, talk);
  h.fe.style.display = sprEyes ? 'block' : 'none';
  h.fb.style.display = sprBrows ? 'block' : 'none';
  h.fm.style.display = m === null ? 'block' : 'none';
  let s = '';
  if (!sprEyes) {
    if (blink || mood === 'laugh') s += closed(EL) + closed(ER);
    else if (mood === 'wink') s += eye(EL, { look }) + closed(ER);
    else if (mood === 'strain') s += squeeze(EL, 1) + squeeze(ER, -1);
    else {
      const o = { look: mood === 'think' ? [.8, -.8] : mood === 'cool' ? [.9, 0] : look, wide: mood === 'shocked' ? 1.12 : 1, small: mood === 'shocked', lid: { cool: .4, angry: .3, think: .18, worried: .1 }[mood] || 0 };
      s += eye(EL, o) + eye(ER, o);
    }
  }
  if (!sprBrows) { const b = BROW[mood] || [0, 0]; s += brow(-1, b[0], b[1]) + brow(1, b[0], mood === 'cool' ? b[1] - 26 : b[1]); }
  if (m) s += m;
  if (['grin', 'laugh', 'wink', 'smile'].includes(mood)) s += `<ellipse cx="150" cy="585" rx="34" ry="14" fill="#ff7a6b" opacity=".28"/><ellipse cx="462" cy="585" rx="34" ry="14" fill="#ff7a6b" opacity=".28"/>`;
  if (mood === 'angry' || mood === 'strain') s += `<path d="M290 395 q10 14 4 30 M332 395 q-10 14 -4 30" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  h.face.innerHTML = s;
  h.fx.innerHTML = fxSVG(mood, shake, t);
  const want = `${h.base}body_${body}.png`; if (!h.bodyimg.src.endsWith(`body_${body}.png`)) h.bodyimg.src = want;
  const bob = Math.sin(t * 4.2) * 5 * bounce;
  const tr = shake > 0 ? `translate(${Math.sin(t * 70) * 5 * shake}px,0)` : '';
  const sq = mood === 'shocked' ? 'scale(.98,1.03)' : mood === 'laugh' ? `translateY(${-Math.abs(Math.sin(t * 13)) * 8}px)` : '';
  h.body.style.transform = `${tr} translateY(${bob}px) ${sq}`;
  const tl = tilt ?? ({ think: 4, worried: 3, wink: -4, cool: -3, laugh: -2 }[mood] ?? Math.sin(t * 1.7) * 1.5);
  h.head.style.transform = `rotate(${tl}deg) translateY(${-talk * 3}px)`;
  h.sh.style.transform = `scaleX(${1 - bob / 120})`;
}
