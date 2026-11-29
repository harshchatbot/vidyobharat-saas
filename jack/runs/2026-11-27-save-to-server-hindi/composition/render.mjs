// JACK v5 "Save" story: 7 beats (stakes, gap, meet, trouble, fix, wow, landing) timed straight from the
// narration's alignment. Bit acts each beat's mood (bit.mjs v1.2) and talks from the voice envelope.
import { mountBit, poseBit } from './bit/bit.mjs';
await document.fonts.load('900 100px NotoDeva');
const WARP = [[0, 0], [0.15, 0.15], [3.896, 2.996], [4.046, 3.146], [7.116, 6.066], [7.316, 6.266], [10.198, 9.273], [10.348, 9.423], [14.089, 12.529], [14.389, 12.829], [18.125, 16.384], [18.575, 16.834], [27.903, 24.68], [28.303, 25.08], [32.907, 30.477], [33.307, 30.877], [37.089, 33.921], [37.439, 34.271], [41.209, 37.729], [41.81, 38.4]];
const warp = h => { for (let i = 0; i < WARP.length-1; i++) { const [a,b] = [WARP[i], WARP[i+1]]; if (h <= b[0]) return a[1] + (b[1]-a[1])*(h-a[0])/Math.max(1e-6,b[0]-a[0]); } return WARP.at(-1)[1]; };
let TH = 0;
const AL = await (await fetch('alignment.json')).json(), words = AL.words;
const ENV = await (await fetch('env.json')).json();
const D = 41.81, F = 1000, FLOOR = 700;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { x = clamp(x); return x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x+2, 3)/2; };
const outBack = x => { x = clamp(x); const c = 1.9; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
const seg = (t,a,b) => clamp((t-a)/(b-a));
const $ = id => document.getElementById(id);
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length-1; i++) { const a = keys[i], b = keys[i+1];
    if (t <= b[0]) { const u = ease((t-a[0])/(b[0]-a[0])); return a.slice(1).map((v,j)=>v+(b[j+1]-v)*u); } }
  return keys.at(-1).slice(1);
}
// ---------- plan (seconds = narration time) ----------
const TAP = 2.47, DROP = 13.66, TUN = [19.6, 21.6], GLOBE = [24.95, 30.75], TICK = 31.42, CTA = 34.27, FOLLOW = 36.4;
const PHONE = [0,-100,1000], ROUTER = [-700,-200,2400];
const CAM = [ // t, x, y, z, yaw, pitch, roll
  [0, 0,-140,-60, 0,0,0], [2.4, 0,-140,40, 0,0,-2], [2.7, 0,-140,30, 0,0,-2],
  [3.5, 0,-350,-700, 0,12,-4], [6.0, 0,-380,-850, 0,13,-2],
  [6.5, 150,-150,380, 0,2,2], [9.3, 180,-150,420, 0,2,0],
  [11.0, 100,-200,100, 2,3,0], [12.6, -250,-230,250, -2,3,-2], [DROP, -250,-240,600, 2,2,-4], [16.8, -260,-220,1000, 2,2,-9],
  [16.86, 0,-150,100, 0,1,0], [18.0, 50,-120,300, 0,1,0], [18.9, 0,-150,250, 0,1,0], [19.6, -500,-250,1500, -12,4,-3],
  [21.6, 150,-100,3800, 6,2,-6], [22.9, 200,-80,4150, 3,2,0], [23.5, -100,-550,2600, 0,10,3], [25.0, -150,-500,2900, -2,10,0],
  [30.7, 0,0,170, 0,0,0], [34.2, 0,-30,120, 0,0,0], [38.4, 0,-60,60, 0,0,0]];
const OBJ = {
  phone:   { n:560, card:1, keys:[[0,0,0,1000,460,1]] },
  network: { n:418, keys:[[0,...ROUTER.slice(0,2),ROUTER[2]+100,640,.9]] },
  servers: { n:418, keys:[[0,700,0,5600,720,1]] },
  backup:  { n:418, keys:[[0,-950,0,6300,620,.95]] },
  badge:   { n:560, card:1, keys:[[0,180,-260,4950,500,0],[21.75,180,-260,4950,500,0],[22.05,180,-230,4950,540,1],[23.1,180,-230,4950,540,1],[23.35,180,-280,4950,500,0]] },
};
const BIT = [ // t, X, Y, Z, size, opacity
  [0,250,-180,900,0,0], [6.72,250,-180,900,0,0], [6.78,250,-180,900,230,1], [11.2,250,-180,900,230,1],
  [DROP,-250,-260,1700,230,1], [14.3,-250,-150,1700,215,1], [17.2,-250,-150,1700,215,1], [18.1,120,-230,950,230,1],
  [18.9,120,-230,950,230,1], [19.6,-500,-300,2300,230,1], [21.6,150,80,4950,230,1], [23.4,150,80,4950,230,1],
  [24.9,150,80,4950,230,1], [30.75,-185,40,900,0,0], [30.9,-185,40,900,210,1], [CTA,-185,40,900,210,1]];
const CABLE = [[ROUTER[0],FLOOR,ROUTER[2]],[-400,FLOOR,3300],[300,FLOOR,4400],[700,FLOOR,5300]];
const BEATS = [ // text (| = new line), class, t0, t1
  ['2 घंटे की|<em>मेहनत</em>','big',0.45,1.95], ['तुमने दबाया <em>SAVE</em>','big',2.0,3.05],
  ['अगला|<em>एक सेकंड</em>','gold',3.9,5.0], ['बचेगा|<em>या नहीं?</em>','big',5.05,6.15],
  ['लॉक्ड','stamp green',10.21,11.05], ['तुम्हारे|<em>राउटर</em> तक','big',11.15,12.6],
  ['सिग्नल गया','stamp red',DROP,14.95], ['काम|<em>गया?</em>','big',15.1,16.65],
  ['बिल्कुल नहीं','gold',16.83,17.45], ['फिर से ↻','stamp green',18.79,19.55],
  ['रोशनी की|<em>चमक</em>','gold',20.6,21.55], ['तुम ही हो ✓','stamp green',22.55,23.2], ['दो बार|<em>सेव</em>','big',23.7,24.95],
  ['5 चक्कर|<em>एक सेकंड में</em>','big',28.8,30.65], ['घर <em>सलामत</em>','big',32.5,34.1]];
// Bit's mood per moment of the story (beat moods from bit_story.BEAT_MOODS)
const MOODS = [[0,'o'],[6.85,'grin'],[9.4,'smile'],[13.35,'o'],[DROP,'scared'],[16.83,'determined'],[23.9,'relieved'],
  [25.0,'o'],[26.6,'shocked'],[30.8,'proud'],[CTA,'smile'],[FOLLOW+.1,'wink']];
const moodAt = t => MOODS.findLast(([a]) => t >= a)[1];
// ---------- setup ----------
const fl = $('floor').getContext('2d'), fx = $('fx').getContext('2d');
const objs = Object.entries(OBJ).map(([id,o]) => ({ id, ...o, el: $(id) }));
for (const o of objs) if (o.el.querySelector(':scope>img')) o.el.style.width = o.n + 'px';
$('stepper').style.display = 'none';
const beats = BEATS.map(([html, cls, t0, t1]) => {
  const el = document.createElement('div'); el.className = 'kt ' + cls; el.style.top = '300px';
  const letters = [];
  for (const line of html.split('|')) {
    const w = document.createElement('div'); w.className = 'w'; if (html.includes('|')) w.style.display = 'block';
    const tmp = document.createElement('div'); tmp.innerHTML = line;
    for (const node of [...tmp.childNodes]) {
      const host = node.nodeType === 3 ? w : (() => { const e = document.createElement('em'); w.append(e); return e; })();
      node.textContent.split(/( )/).filter(Boolean).forEach(ch => { const s = document.createElement('span'); s.className = 'l'; s.textContent = ch === ' ' ? '\u00a0' : ch; host.append(s); letters.push(s); });
    }
    el.append(w);
  }
  $('kt').append(el); return { el, letters, t0, t1 };
});
const groups = []; let cur = [];
words.forEach((w, i) => { cur.push(i); if (cur.length === 3 || /[.,:!?।]$/.test(w.word)) { groups.push(cur); cur = []; } });
if (cur.length) groups.push(cur);
// ---------- projection ----------
let C;
function setCam(t) { let [x,y,z,yaw,pitch,roll] = track(CAM, t); const r = Math.PI/180;
  const k = seg(t, DROP, DROP+.05)*(1 - seg(t, DROP+.05, DROP+.7)); x += Math.sin(t*83)*26*k; y += Math.cos(t*71)*20*k;
  C = { x,y,z, cy:Math.cos(yaw*r), sy:Math.sin(yaw*r), cp:Math.cos(pitch*r), sp:Math.sin(pitch*r), roll }; }
function proj(X, Y, Z) {
  const x = X-C.x, y = Y-C.y, z = Z-C.z;
  const x1 = x*C.cy - z*C.sy, z1 = x*C.sy + z*C.cy;
  const y2 = y*C.cp - z1*C.sp, z2 = y*C.sp + z1*C.cp;
  if (z2 < 40) return null; const s = F/z2;
  return { x: 540 + x1*s, y: 960 + y2*s, s, z: z2, ang: Math.atan2(x1, z2) };
}
// ---------- drawing ----------
function drawFloor(t, vis) {
  fl.clearRect(0,0,1080,1920); if (vis <= 0) return;
  const tense = t > DROP && t < 16.83 ? 1 : 0;
  fl.globalAlpha = vis; const step = 250, xs = [], zs = [];
  for (let x = -4500; x <= 4500; x += step) xs.push(x);
  for (let z = -2500; z <= 12000; z += step) zs.push(z);
  const P = zs.map(z => xs.map(x => proj(x, FLOOR, z)));
  fl.lineWidth = 2;
  for (let i = 0; i < zs.length; i++) for (let j = 0; j < xs.length; j++) {
    const p = P[i][j]; if (!p) continue;
    const a = clamp(1 - p.z/9000)*.55; if (a <= .01) continue;
    fl.strokeStyle = tense ? `rgba(190,90,90,${a*.7})` : `rgba(97,170,160,${a})`; fl.beginPath();
    if (j+1 < xs.length && P[i][j+1]) { fl.moveTo(p.x,p.y); fl.lineTo(P[i][j+1].x, P[i][j+1].y); }
    if (i+1 < zs.length && P[i+1][j]) { fl.moveTo(p.x,p.y); fl.lineTo(P[i+1][j].x, P[i+1][j].y); }
    fl.stroke();
  }
  // fibre cable from the router to the data centre, with light pulses
  const pts = []; for (let k = 0; k < CABLE.length-1; k++) for (let u = 0; u < 1; u += .05) {
    const a = CABLE[k], b = CABLE[k+1]; pts.push([a[0]+(b[0]-a[0])*u, FLOOR, a[2]+(b[2]-a[2])*u]); }
  pts.push(CABLE.at(-1));
  const pp = pts.map(p => proj(...p));
  fl.lineCap = 'round';
  for (const [w, col] of [[34,'rgba(120,220,255,.18)'],[14,'#2d6f7a'],[5,'#bff6ff']]) {
    fl.strokeStyle = col; fl.beginPath(); let on = false;
    pp.forEach(p => { if (!p) { on = false; return; } if (!on) { fl.moveTo(p.x,p.y); on = true; } else fl.lineTo(p.x,p.y); fl.lineWidth = Math.max(1.5, w*p.s); });
    fl.stroke();
  }
  const active = t > 19.0 && t < 25 ? 1 : .25;
  for (let k = 0; k < 14; k++) {
    const u = ((k/14) + t*.45) % 1, p = pp[Math.floor(u*(pp.length-1))]; if (!p) continue;
    fl.fillStyle = `rgba(220,255,255,${.9*active})`; fl.shadowColor = '#7ff'; fl.shadowBlur = 25;
    fl.beginPath(); fl.arc(p.x, p.y, Math.max(3, 16*p.s), 0, 7); fl.fill(); fl.shadowBlur = 0;
  }
  fl.globalAlpha = 1;
}
function pill(ctx, x, y, s, label, col) {
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  ctx.shadowColor = col; ctx.shadowBlur = 40; ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(-95,-38,190,76,22); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#1b1306'; ctx.font = '800 36px JetBrains Mono, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 2); ctx.restore();
}
function fly(t, a, b, t0, t1, label, col, h) {
  if (t < t0-.1 || t > t1+.25) return; const u = ease(seg(t,t0,t1));
  const at = v => [a[0]+(b[0]-a[0])*v, a[1]+(b[1]-a[1])*v - Math.sin(v*Math.PI)*h, a[2]+(b[2]-a[2])*v];
  const p = proj(...at(u)); if (!p) return;
  const vis = Math.min(seg(t,t0-.1,t0), 1-seg(t,t1,t1+.25));
  for (let k = 1; k < 8; k++) { const q = proj(...at(ease(seg(t-k*.03,t0,t1))));
    if (q) { fx.fillStyle = col; fx.globalAlpha = vis*Math.pow(.8,k); fx.beginPath(); fx.arc(q.x,q.y,Math.max(3,26*q.s*(1-k/9)),0,7); fx.fill(); } }
  fx.globalAlpha = vis; pill(fx, p.x, p.y, Math.max(.85, p.s*2), label, col); fx.globalAlpha = 1;
}
function burst(ctx, t, t0, x, y, col, n = 26, spread = 260) {
  const u = t - t0; if (u < 0 || u > .9) return;
  for (let i = 0; i < n; i++) {
    const a = i*2.399 + t0, v = spread*(.5 + (Math.sin(i*12.9898+t0)*43758.5453 % 1 + 1)%1*.7);
    const d = v*(1 - Math.pow(1-u/.9, 3)), px = x + Math.cos(a)*d, py = y + Math.sin(a)*d + 120*u*u;
    ctx.globalAlpha = 1 - u/.9; ctx.fillStyle = i % 3 ? col : '#fff';
    ctx.beginPath(); ctx.arc(px, py, 7*(1-u/.9)+2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
// Wi-Fi: arcs travelling from the phone to the router. Cyan while working, red flicker when it drops, green on retry.
function wifi(t) {
  let col, vis;
  if (t > 10.8 && t < DROP) { col = '120,240,255'; vis = seg(t, 10.8, 11.2); }
  else if (t >= DROP && t < DROP+.6) { col = '255,90,80'; vis = (Math.sin(t*90) > 0 ? 1 : .15)*(1 - seg(t, DROP+.3, DROP+.6)); }
  else if (t > 18.75 && t < 19.9) { col = '90,230,160'; vis = seg(t, 18.75, 18.95)*(1 - seg(t, 19.7, 19.9)); }
  else return;
  const a = proj(...PHONE), b = proj(...ROUTER); if (!a || !b) return;
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  fx.lineCap = 'round';
  for (let k = 0; k < 7; k++) {
    const u = ((k/7) + t*.9) % 1, P = proj(PHONE[0]+(ROUTER[0]-PHONE[0])*u, PHONE[1]+(ROUTER[1]-PHONE[1])*u - Math.sin(u*Math.PI)*160, PHONE[2]+(ROUTER[2]-PHONE[2])*u);
    if (!P) continue; const r = 70*P.s*(.6 + .8*Math.sin(u*Math.PI));
    fx.globalAlpha = vis*Math.sin(u*Math.PI); fx.strokeStyle = `rgb(${col})`; fx.lineWidth = Math.max(3, 12*P.s); fx.shadowColor = `rgb(${col})`; fx.shadowBlur = 30;
    fx.beginPath(); fx.arc(P.x - Math.cos(ang)*r, P.y - Math.sin(ang)*r, r, ang - .9, ang + .9); fx.stroke();
  }
  fx.shadowBlur = 0; fx.globalAlpha = 1;
}
// gap: a one-second ring that drains
function ring(t) {
  const v = seg(t, 3.7, 4.0)*(1 - seg(t, 5.9, 6.2)); if (v <= 0) return;
  const left = 1 - seg(t, 4.1, 5.6), x = 540, y = 1300, R = 130;
  fx.globalAlpha = v; fx.lineWidth = 22; fx.lineCap = 'round';
  fx.strokeStyle = '#ffffff1f'; fx.beginPath(); fx.arc(x, y, R, 0, 7); fx.stroke();
  fx.strokeStyle = left < .3 ? '#ff6b5e' : '#ffd27a'; fx.shadowColor = fx.strokeStyle; fx.shadowBlur = 30;
  fx.beginPath(); fx.arc(x, y, R, -Math.PI/2, -Math.PI/2 + left*Math.PI*2); fx.stroke(); fx.shadowBlur = 0;
  fx.fillStyle = '#fff'; fx.font = '800 64px JetBrains Mono, monospace'; fx.textAlign = 'center'; fx.textBaseline = 'middle';
  fx.fillText(left.toFixed(1) + 's', x, y + 4); fx.globalAlpha = 1;
}
function tunnel(t) {
  const u = t - TUN[0];
  const R = 1500*ease(seg(t, TUN[0], TUN[0]+.38));
  fx.save(); fx.beginPath(); fx.arc(540, 960, R, 0, 7); fx.clip();
  const g = fx.createRadialGradient(540,960,0,540,960,1200); g.addColorStop(0,'#0f4a5a'); g.addColorStop(.3,'#06222a'); g.addColorStop(1,'#020809');
  fx.fillStyle = g; fx.fillRect(0,0,1080,1920);
  const rot = u*1.4, L = 3600;
  for (let k = 0; k < 44; k++) { // glass fibre rings
    const z = ((k*L/44 - u*2600) % L + L) % L + 60, r = 300*480/z, a = clamp(1.15 - z/L);
    fx.strokeStyle = `rgba(${90+40*Math.sin(k)},${190+40*Math.sin(k*1.7)},230,${a*.6})`; fx.lineWidth = Math.min(80, 30*300/z);
    fx.beginPath(); for (let s = 0; s <= 12; s++) { const ang = rot + z*.0006 + s*Math.PI/6; const x = 540+Math.cos(ang)*r, y = 960+Math.sin(ang)*r; s ? fx.lineTo(x,y) : fx.moveTo(x,y); } fx.stroke();
  }
  for (let j = 0; j < 14; j++) { const z = L - (u - j*.16)*4200; if (z < 60 || z > L) continue; const r = 300*480/z; // light flashes
    fx.strokeStyle = `rgba(230,255,255,${clamp(1.2 - z/L)})`; fx.lineWidth = Math.min(70, 30*300/z); fx.shadowColor = '#bff'; fx.shadowBlur = 50;
    fx.beginPath(); fx.arc(540,960,r,0,7); fx.stroke(); fx.shadowBlur = 0; }
  fx.textAlign = 'center'; fx.textBaseline = 'middle';
  for (let i = 0; i < 40; i++) { const z = ((i*97 - u*3000) % L + L) % L + 80; const ang = i*2.399 + rot*.5, r = 260*480/z*.8;
    const sz = Math.min(150, 46*300/z); fx.fillStyle = `rgba(255,214,140,${clamp(1.1 - z/L)})`; fx.font = `800 ${sz}px JetBrains Mono, monospace`;
    fx.fillText(i % 3 ? '1' : '0', 540+Math.cos(ang)*r, 960+Math.sin(ang)*r); }
  fx.strokeStyle = 'rgba(220,255,255,.55)'; fx.lineWidth = 3;
  for (let i = 0; i < 30; i++) { const ang = i*0.7 + rot*.3, ph = ((u*2.5 + i*.137) % 1);
    const r1 = 120 + ph*900, r2 = r1 + 60 + ph*260; fx.beginPath(); fx.moveTo(540+Math.cos(ang)*r1, 960+Math.sin(ang)*r1); fx.lineTo(540+Math.cos(ang)*r2, 960+Math.sin(ang)*r2); fx.stroke(); }
  const cg = fx.createRadialGradient(540,960,0,540,960,260); cg.addColorStop(0,'rgba(240,255,255,.95)'); cg.addColorStop(1,'rgba(120,220,255,0)');
  fx.fillStyle = cg; fx.beginPath(); fx.arc(540,960,260,0,7); fx.fill();
  fx.restore();
  if (R < 1450) { fx.strokeStyle = '#bff6ff'; fx.lineWidth = 14; fx.shadowColor = '#4fd1e5'; fx.shadowBlur = 40; fx.beginPath(); fx.arc(540,960,R,0,7); fx.stroke(); fx.shadowBlur = 0; }
}
// wow: a light streak lapping the Earth. Slow first, then 5 laps in "one second".
const GX = 540, GY = 930, GR = 330, FAST = [28.5, 29.9];
const lapsAt = t => t < FAST[0] ? (t - GLOBE[0])*.35 : (FAST[0] - GLOBE[0])*.35 + 5*seg(t, FAST[0], FAST[1]) + Math.max(0, t - FAST[1])*.35;
function globe(t) {
  const R = 1600*ease(seg(t, GLOBE[0], GLOBE[0]+.4)), out = seg(t, GLOBE[1]-.3, GLOBE[1]);
  fx.save(); fx.beginPath(); fx.arc(540, 960, R*(1-out), 0, 7); fx.clip();
  const g = fx.createRadialGradient(540,900,0,540,900,1300); g.addColorStop(0,'#10292c'); g.addColorStop(1,'#03090a');
  fx.fillStyle = g; fx.fillRect(0,0,1080,1920);
  for (let i = 0; i < 90; i++) { fx.fillStyle = `rgba(255,255,255,${.15 + .5*((i*37)%10)/10})`; fx.fillRect((i*317)%1080, (i*911)%1920, 2, 2); }
  const orbit = (a) => { const x = Math.cos(a)*GR*1.25, y = Math.sin(a)*GR*.32, c = Math.cos(-.35), s = Math.sin(-.35);
    return [GX + x*c - y*s, GY + x*s + y*c, Math.sin(a)]; };
  const head = lapsAt(t)*Math.PI*2, fast = t > FAST[0] && t < FAST[1] + .2;
  const trail = (front) => { const n = fast ? 70 : 40, span = fast ? 4.2 : 1.4;
    for (let k = n; k >= 0; k--) { const a = head - k*span/n, [x, y, z] = orbit(a); if ((z > 0) !== front) continue;
      fx.globalAlpha = 1 - k/n; fx.fillStyle = k < 3 ? '#fff' : '#bff6ff'; fx.shadowColor = '#7ff'; fx.shadowBlur = 30;
      fx.beginPath(); fx.arc(x, y, 14*(1 - k/n) + 3, 0, 7); fx.fill(); }
    fx.globalAlpha = 1; fx.shadowBlur = 0; };
  trail(false);
  // the Earth: ocean disc, rotating meridians, parallels and dotted land
  const og = fx.createRadialGradient(GX-110, GY-120, 30, GX, GY, GR); og.addColorStop(0,'#2f8f9a'); og.addColorStop(1,'#0b3036');
  fx.fillStyle = og; fx.shadowColor = '#4fd1c5'; fx.shadowBlur = 60; fx.beginPath(); fx.arc(GX, GY, GR, 0, 7); fx.fill(); fx.shadowBlur = 0;
  fx.save(); fx.beginPath(); fx.arc(GX, GY, GR, 0, 7); fx.clip();
  const spin = t*.25; fx.strokeStyle = 'rgba(160,240,230,.28)'; fx.lineWidth = 2;
  for (let m = 0; m < 12; m++) { const lon = spin + m*Math.PI/12, rx = Math.abs(Math.cos(lon))*GR; fx.beginPath(); fx.ellipse(GX, GY, rx, GR, 0, 0, 7); fx.stroke(); }
  for (let p = -2; p <= 2; p++) { const y = GY + p*GR/3, rx = Math.sqrt(GR*GR - (p*GR/3)**2); fx.beginPath(); fx.ellipse(GX, y, rx, rx*.12, 0, 0, 7); fx.stroke(); }
  for (let la = -60; la <= 70; la += 8) for (let lo = 0; lo < 360; lo += 8) {
    const land = Math.sin(lo*.05 + la*.09) + Math.sin(lo*.13 - la*.05)*.8 > .55; if (!land) continue;
    const L = la*Math.PI/180, O = lo*Math.PI/180 + spin, z = Math.cos(L)*Math.cos(O); if (z < 0) continue;
    fx.fillStyle = `rgba(232,198,142,${.35 + .6*z})`; fx.beginPath(); fx.arc(GX + Math.cos(L)*Math.sin(O)*GR, GY - Math.sin(L)*GR, 4, 0, 7); fx.fill(); }
  fx.restore();
  trail(true);
  // lap counter
  const laps = Math.min(5, Math.floor(5*seg(t, FAST[0], FAST[1]) + 1e-6));
  if (t > FAST[0] - .1) { fx.globalAlpha = seg(t, FAST[0]-.1, FAST[0]+.1); fx.fillStyle = '#ffd27a'; fx.shadowColor = '#ffb547'; fx.shadowBlur = 30;
    fx.font = '900 150px Inter, sans-serif'; fx.textAlign = 'center'; fx.textBaseline = 'middle'; fx.fillText('×' + laps, GX, GY + GR + 200);
    fx.shadowBlur = 0; fx.fillStyle = '#cfe8e3'; fx.font = '700 38px Inter, NotoDeva';
    fx.fillText('धरती के चक्कर, 1 सेकंड में', GX, GY + GR + 300); fx.globalAlpha = 1; }
  fx.restore();
}
// ---------- Bit ----------
const bitApi = mountBit($('bit'));
function placeBit(t) {
  const el = $('bit'); let x, y, s, op = 1;
  const mood = moodAt(t), still = mood === 'scared';
  const bob = still ? 0 : Math.sin(t*5)*8, sq = still ? 0 : Math.sin(t*5)*.035;
  if (t >= TUN[0] && t < TUN[1]) { x = 540 + Math.sin(t*3)*40; y = 1020 + Math.cos(t*4)*25; s = 1.25; op = seg(t, TUN[0]+.15, TUN[0]+.35); }
  else if (t >= GLOBE[0] && t < GLOBE[1]) { const u = outBack(seg(t, GLOBE[0]+.3, GLOBE[0]+.8)); x = 210; y = 1430; s = .95*u; op = seg(t, GLOBE[0]+.3, GLOBE[0]+.5)*(1 - seg(t, GLOBE[1]-.3, GLOBE[1])); }
  else if (t >= CTA) { const u = outBack(seg(t, CTA, CTA+.5)); x = 540; y = 560; s = 1.05*u; op = seg(t, CTA, CTA+.2); }
  else { const [X,Y,Z,w,o] = track(BIT, t); const p = proj(X,Y,Z); if (!p || w < 1) { el.style.opacity = 0; window.__bitScreen = null; return; }
    x = p.x; y = p.y; s = w*p.s/200; op = o;
    s *= outBack(seg(t, 6.72, 7.1)); }
  window.__bitScreen = { x, y, s };
  el.style.transform = `translate(${x-100}px,${y-110+bob}px) scale(${s*(1+sq)},${s*(1-sq)}) rotate(${still ? 0 : Math.sin(t*2.3)*6}deg)`;
  el.style.opacity = op;
  const look = mood === 'scared' ? [Math.sin(t*1.7) > 0 ? -4 : 4, 2] : t >= GLOBE[0] && t < GLOBE[1] ? [5,-4] : [Math.sin(t*1.3)*3, 0];
  const e = ENV[Math.floor(TH*30)] ?? 0;
  el.style.filter = `drop-shadow(0 0 28px ${mood === 'scared' ? '#ff6b5e66' : '#ffb54788'})`;
  poseBit(bitApi, t, { mood, look, wave: (t > 7.0 && t < 8.1) || (t > CTA + .4 && t < FOLLOW), lock: t >= 10.25 && t < 21.7 ? outBack(seg(t, 10.25, 10.55)) : 0, talk: e > .15 ? e : 0 });
}
// ---------- frame ----------
const screen = {};
function draw(th) {
  TH = th; const t = warp(th);
  setCam(t);
  const inTun = t >= TUN[0]+.38 && t < TUN[1], inGlobe = t >= GLOBE[0]+.4 && t < GLOBE[1]-.3;
  $('stage').style.transform = `rotate(${C.roll}deg) scale(${1 + Math.abs(C.roll)*.012})`;
  drawFloor(t, inTun || inGlobe ? 0 : 1 - .5*seg(t, 3.4, 3.9)*(1 - seg(t, 6.1, 6.5)));
  const order = [];
  for (const o of objs) {
    const [X,Y,Z,w,op] = track(o.keys, t); const p = proj(X,Y,Z);
    if (!p || op <= .01 || inTun || inGlobe) { o.el.style.opacity = 0; continue; }
    const s = w*p.s/o.n, fy = Math.sin(t*.9 + Z*.001)*6;
    o.el.style.transform = `translate(${p.x}px,${p.y+fy}px) translate(-50%,-50%) scale(${s})` + (o.card ? ` perspective(1600px) rotateY(${-p.ang*40}deg)` : '');
    o.el.style.opacity = o.id === 'phone' ? op*seg(p.z, 380, 600) : op; screen[o.id] = p; order.push([p.z, o.el]);
  }
  order.sort((a,b) => b[0]-a[0]).forEach(([,el], i) => el.style.zIndex = i);
  fx.clearRect(0,0,1080,1920);
  wifi(t); ring(t);
  fly(t, [700,-50,5600], [-950,-50,6300], 23.55, 24.4, 'COPY', '#e8c68e', 500);
  if (t >= TUN[0] && t < TUN[1]) tunnel(t);
  if (t >= GLOBE[0] && t < GLOBE[1]) globe(t);
  // meet: the essay dissolves into bits that gather into Bit
  if (t > 6.2 && t < 6.9) { for (let i = 0; i < 46; i++) {
      const r = n => Math.abs(Math.sin(i*91.7 + n*13.3)*1e4 % 1), st = 6.2 + r(1)*.25, u = ease(seg(t, st, st + .42));
      if (t < st) continue; const a = proj(-170 + r(2)*340, -300 + r(3)*300, 1000), b = proj(250,-180,900); if (!a || !b) continue;
      fx.globalAlpha = 1 - seg(t, 6.7, 6.85); fx.fillStyle = i % 2 ? '#ffd27a' : '#9ff7e0'; fx.shadowColor = '#ffb547'; fx.shadowBlur = 20;
      fx.font = `800 ${34 + 22*r(4)}px JetBrains Mono, monospace`; fx.textAlign = 'center';
      fx.fillText(i % 3 ? '1' : '0', a.x + (b.x-a.x)*u + Math.sin(t*9+i)*14*(1-u), a.y + (b.y-a.y)*u); }
    fx.globalAlpha = 1; fx.shadowBlur = 0; }
  { const pb = proj(250,-180,900); if (pb && t < 8) burst(fx, t, 6.75, pb.x, pb.y, '#ffd27a', 34, 320); }
  if (window.__bitScreen) { const b = window.__bitScreen; burst(fx, t, 23.95, b.x, b.y, '#59d6a6', 28, 260); }
  burst(fx, t, TICK, 540, 800, '#59d6a6', 40, 420); burst(fx, t, TICK+.05, 540, 800, '#ffd27a', 30, 380);
  burst(fx, t, FOLLOW, 540, 1210, '#ffd27a', 30, 300);
  placeBit(t);
  // phone
  const press = seg(t, TAP, TAP+.1) - seg(t, TAP+.1, TAP+.3);
  document.querySelector('#phone .save').style.transform = `scale(${1 - .08*press})`;
  const fg = document.querySelector('#phone .finger'); fg.style.opacity = t > TAP-.9 && t < TAP+.35 ? Math.min(seg(t,TAP-.9,TAP-.6), 1-seg(t,TAP+.15,TAP+.35)) : 0;
  fg.style.transform = `translateY(${(1-ease(seg(t,TAP-.8,TAP)))*160}px) scale(${1 - .2*press})`;
  const r = seg(t, TAP, TAP+.8), rp = document.querySelector('#phone .ripple');
  rp.style.opacity = r > 0 && r < 1 ? 1 - r : 0; rp.style.transform = `scale(${1 + r*14})`;
  const spin = document.querySelector('#phone .spin'); spin.style.opacity = seg(t, 17.9, 18.1)*(1 - seg(t, 18.9, 19.1)); spin.style.transform = `rotate(${t*540}deg)`;
  const toast = document.querySelector('#phone .toast');
  toast.style.opacity = seg(t, TICK, TICK+.15); toast.style.transform = `translate(-50%,-50%) scale(${.5 + .5*outBack(seg(t, TICK, TICK+.4))})`;
  document.querySelector('#phone .note').style.opacity = t < 6.2 ? 1 : t >= 30.7 ? 1 : t < 6.8 ? 1 - .8*seg(t,6.2,6.8) : .2;
  const bb = $('bubble'), bu = seg(t, 7.1, 7.3)*(1 - seg(t, 8.9, 9.1));
  bb.style.opacity = window.__bitScreen ? bu : 0; bb.style.transform = `translate(150px, 330px) scale(${.4 + .6*outBack(seg(t,7.1,7.4))})`;
  $('badge').className = 'obj' + (t >= 22.55 ? ' ok' : '');
  // mood light: red vignette while Bit is stuck
  $('vig').style.opacity = .9*seg(t, DROP, DROP+.3)*(1 - seg(t, 16.83, 17.2)) + .35*seg(t,3.4,3.9)*(1-seg(t,6.0,6.3));
  $('globeTag').style.opacity = seg(t, 25.4, 25.7)*(1 - seg(t, 28.3, 28.5));
  // kinetic type
  for (const b of beats) {
    if (t < b.t0 - .05 || t > b.t1 + .05) { b.el.style.opacity = 0; continue; }
    const out = seg(t, b.t1 - .16, b.t1);
    b.el.style.opacity = 1 - out;
    b.el.style.transform = `scale(${1 + .18*out}) rotate(${Math.sin((t-b.t0)*3)*1.2}deg)`;
    b.letters.forEach((l, i) => { const u = seg(t, b.t0 + i*.09, b.t0 + i*.09 + .38);
      l.style.opacity = clamp(u*2); l.style.transform = `translateY(${(1-outBack(u))*90}px) rotate(${(1-u)*-16}deg) scale(${.3 + .7*outBack(u)})`; });
  }
  const fl1 = a => clamp(1 - Math.abs(t - a)/.12);
  $('flash').style.opacity = Math.max(fl1(TUN[1]), fl1(GLOBE[0]+.2)*.6, fl1(GLOBE[1])*.8, fl1(DROP)*.35, fl1(16.85)*.5);
  // CTA
  const cta = $('cta'), cu = seg(t, CTA, CTA+.5);
  cta.style.opacity = cu; cta.style.transform = `translateY(${(1-outBack(cu))*220}px) scale(${.85 + .15*outBack(cu)})`;
  const btn = cta.querySelector('.btn');
  btn.className = 'btn' + (t >= FOLLOW+.08 ? ' on' : ''); btn.textContent = t >= FOLLOW+.08 ? 'फ़ॉलो किया ✓' : 'फ़ॉलो करो';
  btn.style.transform = `scale(${1 + .05*Math.sin(t*6)*(t<FOLLOW) - .08*(seg(t,FOLLOW,FOLLOW+.08)-seg(t,FOLLOW+.08,FOLLOW+.3))})`;
  const tap2 = cta.querySelector('.tap'); tap2.style.opacity = t > FOLLOW-.6 && t < FOLLOW+.4 ? Math.min(seg(t,FOLLOW-.6,FOLLOW-.4), 1-seg(t,FOLLOW+.15,FOLLOW+.4)) : 0;
  tap2.style.transform = `translateY(${(1-ease(seg(t,FOLLOW-.6,FOLLOW)))*200}px)`;
  // captions
  const wi = words.findLastIndex(w => th >= w.start - .05);
  const gi = Math.max(0, groups.findIndex(g => g.includes(Math.max(0, wi))));
  $('caption').innerHTML = groups[gi].map(i => `<span class="${i === wi ? 'on' : ''}">${words[i].word.replace(/[,.:!।]$/, '')}</span>`).join('');
  $('caption').style.opacity = th < words.at(-1).end + .4 ? 1 : 0;
  $('bar').firstChild.style.width = (100*th/D) + '%';
}
const clock = { t: 0 }, tl = gsap.timeline({ paused: true });
tl.to(clock, { t: D, duration: D, ease: 'none', onUpdate: () => draw(clock.t) });
window.__timelines = { main: tl }; window.__jackInspect = draw; draw(0);
