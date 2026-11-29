// Anu: The Technology Fiction's recurring friend (with Harsh + Bit). Original 2.5D chibi, same build and rig as harsh.mjs.
// Look: long dark hair with curtain bangs, teal kurti + mustard dupatta, gold jhumkas + bangles, small bindi, white sneakers.
// Signature prop: her phone (instead of Harsh's sunglasses). Personality: chatty, quick, "Arre yaar, sun na!" storyteller.
// Usage: import { mountAnu, poseAnu } from './anu.mjs';
//   const a = mountAnu(document.getElementById('anu'));
//   poseAnu(a, t, { mood:'smile', phone:0, look:[0,0], wave:false, point:false, talk:0, bounce:1, walk:0 });
// Moods: neutral | smile | grin | excited | shocked | worried | sad | think | wink | proud | laugh
// phone: 0 = hand down, 1 = phone held up in front of her face (animate 0 -> 1 for "phone check"); screenOn: 0/1.
// talk: 0..1 mouth opening from the narration envelope.
export const ANU_SVG = `
<svg viewBox="0 0 300 460" width="300" height="460" style="overflow:visible">
 <defs>
  <radialGradient id="aSkin" cx="45%" cy="35%" r="75%"><stop offset="0" stop-color="#f3c7a2"/><stop offset=".7" stop-color="#dca174"/><stop offset="1" stop-color="#bf8259"/></radialGradient>
  <linearGradient id="aHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e1d18"/><stop offset="1" stop-color="#0f0907"/></linearGradient>
  <linearGradient id="aKurti" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#25b3a5"/><stop offset="1" stop-color="#127a72"/></linearGradient>
  <linearGradient id="aDupatta" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc94a"/><stop offset="1" stop-color="#e59a1c"/></linearGradient>
  <radialGradient id="aIris" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#7a4421"/><stop offset=".6" stop-color="#3f200e"/><stop offset="1" stop-color="#160a04"/></radialGradient>
  <linearGradient id="aScreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe7ff"/><stop offset="1" stop-color="#3a7bff"/></linearGradient>
 </defs>
 <ellipse data-part="shadow" cx="150" cy="448" rx="78" ry="12" fill="#000" opacity=".28"/>
 <g data-part="body">
  <!-- long hair falling behind the shoulders (moves with the head) -->
  <path data-part="hairLong" d="M50 150 q-14 120 4 200 q24 18 46 4 l-6 -150z M250 150 q14 120 -4 200 q-24 18 -46 4 l6 -150z" fill="url(#aHair)"/>
  <!-- legs: slim jeans + white sneakers with teal stripe -->
  <g data-part="legL"><rect x="116" y="356" width="30" height="66" rx="12" fill="#2f4a78"/>
   <path d="M102 418 h50 a10 10 0 0 1 10 10 v8 h-68 v-6 a12 12 0 0 1 8 -12z" fill="#f6f3ec"/><rect x="94" y="434" width="68" height="7" rx="3" fill="#1aa197"/></g>
  <g data-part="legR"><rect x="154" y="356" width="30" height="66" rx="12" fill="#2f4a78"/>
   <path d="M148 418 h50 a12 12 0 0 1 8 12 v6 h-68 v-8 a10 10 0 0 1 10 -10z" fill="#f6f3ec"/><rect x="138" y="434" width="68" height="7" rx="3" fill="#1aa197"/></g>
  <!-- torso: A-line teal kurti with gold neckline + hem border, mustard dupatta over her left shoulder -->
  <path d="M106 262 q44 -16 88 0 l22 108 q-66 14 -132 0z" fill="url(#aKurti)"/>
  <path d="M84 366 q66 14 132 0 l1 7 q-67 14 -134 0z" fill="#ffd25a"/>
  <path d="M132 262 q18 26 36 0" stroke="#ffd25a" stroke-width="5" fill="none" stroke-linecap="round"/>
  <g fill="#ffe7a6" opacity=".55"><circle cx="122" cy="320" r="3"/><circle cx="150" cy="336" r="3"/><circle cx="178" cy="320" r="3"/><circle cx="136" cy="352" r="3"/><circle cx="166" cy="352" r="3"/></g>
  <path d="M186 258 q20 4 22 30 l-74 92 q-16 -8 -14 -20z" fill="url(#aDupatta)"/>
  <path d="M190 268 l-60 82" stroke="#fff1c2" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round" opacity=".9"/>
  <circle cx="190" cy="300" r="7" fill="#ffd23f"/><text x="190" y="303" text-anchor="middle" font-family="Inter,sans-serif" font-weight="900" font-size="8" fill="#0f5c56">TF</text>
  <!-- left arm (pivot at the shoulder): 3/4 sleeve, gold bangles -->
  <g data-part="armL"><path d="M102 272 q-24 30 -28 70" stroke="url(#aKurti)" stroke-width="24" fill="none" stroke-linecap="round"/>
   <circle cx="74" cy="346" r="13" fill="url(#aSkin)"/><path d="M64 334 l20 4 M63 339 l20 4" stroke="#ffcf3f" stroke-width="3" stroke-linecap="round"/></g>
  <!-- head -->
  <g data-part="head">
   <rect x="137" y="236" width="26" height="30" rx="10" fill="#cc9065"/>
   <path d="M46 160 q-8 -70 34 -104 q70 -46 140 0 q42 34 34 104 q-2 30 -10 46 h-188 q-8 -16 -10 -46z" fill="url(#aHair)"/>
   <ellipse cx="54" cy="162" rx="15" ry="21" fill="#dca174"/><ellipse cx="246" cy="162" rx="15" ry="21" fill="#dca174"/>
   <ellipse cx="150" cy="160" rx="96" ry="90" fill="url(#aSkin)"/>
   <!-- big anime eyes with lashes -->
   <g data-part="eyeL"><ellipse cx="112" cy="172" rx="22" ry="27" fill="#fff"/><ellipse cx="114" cy="175" rx="15" ry="19" fill="url(#aIris)"/><circle cx="114" cy="177" r="7" fill="#0b0604"/>
    <circle cx="108" cy="166" r="6" fill="#fff"/><circle cx="120" cy="184" r="2.5" fill="#fff"/>
    <path d="M88 160 q24 -18 48 -4" stroke="#140d0a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M90 160 l-8 -6 M95 154 l-6 -8" stroke="#140d0a" stroke-width="3.5" stroke-linecap="round"/></g>
   <g data-part="eyeR"><ellipse cx="188" cy="172" rx="22" ry="27" fill="#fff"/><ellipse cx="186" cy="175" rx="15" ry="19" fill="url(#aIris)"/><circle cx="186" cy="177" r="7" fill="#0b0604"/>
    <circle cx="180" cy="166" r="6" fill="#fff"/><circle cx="192" cy="184" r="2.5" fill="#fff"/>
    <path d="M164 156 q24 -14 48 4" stroke="#140d0a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M210 160 l8 -6 M205 154 l6 -8" stroke="#140d0a" stroke-width="3.5" stroke-linecap="round"/></g>
   <path data-part="browL" d="" stroke="#2a1a14" stroke-width="5" fill="none" stroke-linecap="round"/>
   <path data-part="browR" d="" stroke="#2a1a14" stroke-width="5" fill="none" stroke-linecap="round"/>
   <circle cx="150" cy="132" r="4.5" fill="#c8233d"/>
   <path d="M148 198 q4 6 -2 9" stroke="#bf8259" stroke-width="3" fill="none" stroke-linecap="round"/>
   <ellipse cx="96" cy="208" rx="14" ry="8" fill="#ff7f86" opacity=".4"/><ellipse cx="204" cy="208" rx="14" ry="8" fill="#ff7f86" opacity=".4"/>
   <path data-part="mouth" d="" stroke="#a8323f" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
   <!-- front hair: middle part with soft curtain bangs + side strands framing the face -->
   <path d="M150 60 q-70 0 -96 64 q-6 30 -2 60 q8 -50 30 -72 q30 -14 60 -40 q4 -6 8 -12z" fill="url(#aHair)"/>
   <path d="M150 60 q70 0 96 64 q6 30 2 60 q-8 -50 -30 -72 q-30 -14 -60 -40 q-4 -6 -8 -12z" fill="url(#aHair)"/>
   <path d="M54 128 q-10 60 4 120 q10 10 18 -2 q-12 -50 -6 -110z" fill="url(#aHair)"/>
   <path d="M246 128 q10 60 -4 120 q-10 10 -18 -2 q12 -50 6 -110z" fill="url(#aHair)"/>
   <path d="M118 76 q-36 12 -50 46" stroke="#6e4f3f" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>
   <!-- hair clip -->
   <g transform="rotate(-20 214 98)"><rect x="198" y="92" width="32" height="10" rx="5" fill="#ffcf3f"/><circle cx="204" cy="97" r="2.5" fill="#25b3a5"/><circle cx="214" cy="97" r="2.5" fill="#25b3a5"/><circle cx="224" cy="97" r="2.5" fill="#25b3a5"/></g>
   <!-- jhumkas -->
   <g data-part="earL"><path d="M48 186 v14" stroke="#e0a91c" stroke-width="2.5"/><path d="M38 214 q10 -16 20 0z" fill="#ffcf3f"/><circle cx="41" cy="217" r="2.4" fill="#ffcf3f"/><circle cx="48" cy="219" r="2.4" fill="#ffcf3f"/><circle cx="55" cy="217" r="2.4" fill="#ffcf3f"/></g>
   <g data-part="earR"><path d="M252 186 v14" stroke="#e0a91c" stroke-width="2.5"/><path d="M242 214 q10 -16 20 0z" fill="#ffcf3f"/><circle cx="245" cy="217" r="2.4" fill="#ffcf3f"/><circle cx="252" cy="219" r="2.4" fill="#ffcf3f"/><circle cx="259" cy="217" r="2.4" fill="#ffcf3f"/></g>
  </g>
  <!-- right arm with her phone -->
  <g data-part="armR"><path d="M198 272 q24 30 28 70" stroke="url(#aKurti)" stroke-width="24" fill="none" stroke-linecap="round"/>
   <circle cx="226" cy="346" r="13" fill="url(#aSkin)"/><path d="M216 334 l20 -4 M217 339 l20 -4" stroke="#ffcf3f" stroke-width="3" stroke-linecap="round"/>
   <g data-part="phone"><rect x="214" y="350" width="26" height="44" rx="5" fill="#1b1f2a" stroke="#c9b6ff" stroke-width="2"/>
    <rect data-part="screen" x="217" y="354" width="20" height="35" rx="3" fill="url(#aScreen)"/><circle cx="227" cy="391" r="1.6" fill="#555"/></g></g>
 </g>
</svg>`;
const MOUTH = {
  neutral: ['M137 224 h26', 'none'], smile: ['M129 220 q21 17 42 0', 'none'], grin: ['M125 216 q25 28 50 0 z', '#8a2a36'],
  excited: ['M128 214 q22 34 44 0 z', '#8a2a36'], shocked: ['M150 214 a10 14 0 1 0 0.1 0 z', '#8a2a36'], worried: ['M131 228 q10 -8 19 0 q10 8 19 0', 'none'],
  sad: ['M133 230 q17 -13 34 0', 'none'], think: ['M139 226 q13 -4 24 2', 'none'], wink: ['M129 218 q21 16 42 -2', 'none'],
  proud: ['M127 216 q23 20 46 0', 'none'], laugh: ['M123 212 q27 36 54 0 z', '#8a2a36'],
};
const BROWS = {
  neutral: ['M94 140 q18 -8 38 -3', 'M168 137 q20 -5 38 3'], smile: ['M94 138 q18 -10 38 -3', 'M168 135 q20 -7 38 3'],
  grin: ['M94 134 q18 -12 38 -3', 'M168 131 q20 -9 38 3'], excited: ['M94 128 q18 -14 38 -5', 'M168 123 q20 -9 38 5'],
  shocked: ['M92 124 q20 -16 42 -6', 'M166 118 q22 -10 42 6'], worried: ['M94 136 q20 -4 38 -14', 'M168 122 q18 10 38 14'],
  sad: ['M94 134 q20 0 38 -12', 'M168 122 q18 12 38 12'], think: ['M94 138 q18 -6 38 0', 'M168 128 q20 -10 38 -2'],
  wink: ['M94 144 q18 -2 38 2', 'M168 132 q20 -9 38 3'], proud: ['M94 134 q18 -10 38 -3', 'M168 131 q20 -7 38 3'], laugh: ['M94 132 q18 -12 38 -3', 'M168 130 q20 -9 38 3'],
};
const EYES = { shocked: [1.12, 1.15], excited: [1.06, 1.08], worried: [.95, .85], sad: [1, .78], proud: [1, .5], laugh: [1, .2], think: [1, .85] };
const ARMS = { shocked: [40, -40], excited: [34, -34], worried: [14, -14], proud: [-14, 14], laugh: [20, -20], think: [0, -195] };
export function mountAnu(host) {
  host.innerHTML = ANU_SVG;
  const q = p => host.querySelector(`[data-part="${p}"]`);
  return { host, body: q('body'), head: q('head'), hairLong: q('hairLong'), eyeL: q('eyeL'), eyeR: q('eyeR'), browL: q('browL'), browR: q('browR'),
    mouth: q('mouth'), armL: q('armL'), armR: q('armR'), legL: q('legL'), legR: q('legR'), phone: q('phone'), screen: q('screen'),
    earL: q('earL'), earR: q('earR'), shadow: q('shadow') };
}
export function poseAnu(a, t, { mood = 'smile', phone = 0, screenOn = 1, look = [0, 0], wave = false, point = false, talk = 0, bounce = 1, walk = 0 } = {}) {
  const blink = ((t + .9) % 3.4) < .12 ? .1 : 1, [ex, ey] = EYES[mood] ?? [1, 1];
  const eye = (e, cx, sy) => e.setAttribute('transform', `translate(${look[0]} ${look[1]}) translate(${cx} 172) scale(${ex} ${sy*ey}) translate(${-cx} -172)`);
  eye(a.eyeL, 112, mood === 'wink' ? .1 : blink); eye(a.eyeR, 188, blink);
  const [bl, br] = BROWS[mood] ?? BROWS.neutral; a.browL.setAttribute('d', bl); a.browR.setAttribute('d', br);
  let [d, fill] = MOUTH[mood] ?? MOUTH.smile;
  if (talk > .06) { const k = Math.min(1, talk), ry = 3 + 11*k, rx = 8 + 6*Math.abs(Math.sin(t*16.7)); d = `M${150-rx} 222 a${rx} ${ry} 0 1 0 ${2*rx} 0 a${rx} ${ry} 0 1 0 ${-2*rx} 0 z`; fill = '#8a2a36'; }
  a.mouth.setAttribute('d', d); a.mouth.setAttribute('fill', fill);
  // arms: phone lifts the right arm up in front of her chest/face
  const p = Math.max(0, Math.min(1, phone)), [aL, aR] = ARMS[mood] ?? [0, 0], sw = walk ? 18*Math.sin(t*9) : 0;
  const rArm = wave ? -118 + 20*Math.sin(t*12) : point ? -70 : (aR + 5*Math.sin(t*3.4) - sw)*(1 - p) + 100*p;
  a.armR.setAttribute('transform', `rotate(${rArm} 198 272)`); a.armL.setAttribute('transform', `rotate(${aL - 5*Math.sin(t*3.4+1) + sw} 102 272)`);
  a.phone.setAttribute('transform', `rotate(${-100*p} 227 372)`); a.phone.setAttribute('opacity', wave || (mood === 'think' && p < .5) ? 0 : 1);
  a.screen.setAttribute('fill', screenOn ? 'url(#aScreen)' : '#0b0d12');
  if (walk) { a.legL.setAttribute('transform', `translate(0 ${Math.max(0, Math.sin(t*9))*-8})`); a.legR.setAttribute('transform', `translate(0 ${Math.max(0, -Math.sin(t*9))*-8})`); }
  // body acting: idle bob, head tilt per mood, jhumkas swing
  const bob = Math.sin(t*4.2)*4*bounce, tilt = { think: 8, worried: 5, laugh: -4, wink: -6, proud: -3, excited: -2, sad: 6 }[mood] ?? 2*Math.sin(t*1.7);
  const sq = mood === 'shocked' ? 'translate(150 300) scale(.96 1.06) translate(-150 -300)' : (mood === 'laugh' || mood === 'excited') ? `translate(0 ${Math.abs(Math.sin(t*14))*-6})` : '';
  a.body.setAttribute('transform', `translate(0 ${bob}) ${sq}`);
  const ht = `rotate(${tilt} 150 240)`; a.head.setAttribute('transform', ht); a.hairLong.setAttribute('transform', `rotate(${tilt*.6} 150 240)`);
  const jh = 8*Math.sin(t*5) - tilt; a.earL.setAttribute('transform', `rotate(${jh} 48 186)`); a.earR.setAttribute('transform', `rotate(${jh} 252 186)`);
  a.shadow.setAttribute('rx', 78 - bob*1.5);
}
