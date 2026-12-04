// Data-driven JACK scene: plan.json drives objects, camera, packets, titles and captions.
// Camera/parallax maths follow V7.4 engine.mjs (depth-weighted dolly and pan).
const plan = await (await fetch('plan.json')).json();
const words = (await (await fetch('alignment.json')).json()).words;
const D = plan.duration;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { x = clamp(x); return x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x+2, 3)/2; };
const outBack = x => { x = clamp(x); const c = 1.7; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
const seg = (t,a,b) => clamp((t-a)/(b-a));
function track(keys, t, n) { // keys: [t, ...values]
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length-1; i++) {
    const [a, b] = [keys[i], keys[i+1]];
    if (t <= b[0]) { const u = ease((t-a[0])/(b[0]-a[0])); return a.slice(1).map((v,j)=>v+(b[j+1]-v)*u); }
  }
  return keys.at(-1).slice(1);
}
const $ = id => document.getElementById(id);
const objs = Object.entries(plan.objects).map(([id, o]) => ({ id, ...o, el: $(id) }));
for (const o of objs) if (o.img) o.el.style.width = o.natural + 'px';
// dust
const dust = [...Array(46)].map((_, i) => { const d = document.createElement('div'); d.className = 'dust'; $('dust').append(d);
  const r = n => (Math.sin(i*9301+n*49297)*233280)%1; return { d, x: Math.abs(r(1))*1080, y: Math.abs(r(2))*1920, s: .4+Math.abs(r(3))*1.4, v: 10+Math.abs(r(4))*30 }; });
// stepper
for (const s of plan.steps) { const e = document.createElement('div'); e.className = 'st'; e.textContent = s; $('stepper').append(e); }
const stepEls = [...$('stepper').children];
// captions: groups of <=3 words, break after punctuation
const groups = []; let cur = [];
words.forEach((w, i) => { cur.push(i); if (cur.length === 3 || /[.,:!?]$/.test(w.word)) { groups.push(cur); cur = []; } });
if (cur.length) groups.push(cur);
const screen = {};
function place(o, t, cam) {
  const [x, y, w, op] = track(o.keys, t);
  const d = .25 + .75*o.depth, k = Math.max(.1, 1 + (cam[2]-1)*d);
  const fx = Math.sin(t*0.9 + o.depth*7)*6*o.depth, fy = Math.cos(t*0.7 + o.depth*5)*8*o.depth;
  const X = 540 + (x - 540 - cam[0]*d)*k + fx, Y = 960 + (y - 960 - cam[1]*d)*k + fy;
  const s = (w / o.natural) * k;
  o.el.style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%) scale(${s})`;
  o.el.style.opacity = op;
  screen[o.id] = { x: X, y: Y, s, op };
}
function packet(t) {
  const p = plan.packets.find(p => t >= p.start - .25 && t <= p.end + .35);
  const route = $('route'), g = $('pk');
  if (!p) { route.setAttribute('opacity', 0); g.setAttribute('opacity', 0); return; }
  const pts = p.via.map(id => { const s = screen[id]; return [s.x + (p.offset?.[id]?.[0]||0)*s.s, s.y + (p.offset?.[id]?.[1]||0)*s.s]; });
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  if (pts.length === 3) d += ` Q${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]}`; else d += ` L${pts[1][0]} ${pts[1][1]}`;
  route.setAttribute('d', d);
  const u = ease(seg(t, p.start, p.end));
  const fade = Math.min(seg(t, p.start-.25, p.start), 1 - seg(t, p.end, p.end+.35));
  route.setAttribute('opacity', .8*fade); route.setAttribute('stroke-dashoffset', -t*60);
  let x, y;
  if (pts.length === 3) { const [a,b,c] = pts, m = 1-u; x = m*m*a[0]+2*m*u*b[0]+u*u*c[0]; y = m*m*a[1]+2*m*u*b[1]+u*u*c[1]; }
  else { x = pts[0][0]+(pts[1][0]-pts[0][0])*u; y = pts[0][1]+(pts[1][1]-pts[0][1])*u; }
  g.setAttribute('transform', `translate(${x},${y}) scale(${1 + .15*Math.sin(u*Math.PI)})`);
  g.setAttribute('opacity', fade); $('pkt').textContent = p.label;
}
function draw(t) {
  const cam = track(plan.camera, t);
  for (const o of objs) place(o, t, cam);
  for (const p of dust) { p.d.style.transform = `translate(${p.x + Math.sin(t*.3+p.y)*20}px,${(p.y - t*p.v + 1920) % 1920}px) scale(${p.s})`; }
  // scene HUD
  const si = plan.scenes.findLastIndex(s => t >= s.start);
  const sc = plan.scenes[si], u = seg(t, sc.start, sc.start + .45);
  $('kicker').textContent = sc.kicker; $('title').innerHTML = sc.title;
  for (const id of ['kicker', 'title']) { $(id).style.opacity = ease(u); $(id).style.transform = `translateY(${(1-outBack(u))*40}px)`; }
  stepEls.forEach((e, i) => e.className = 'st' + (i === sc.step ? ' on' : i < sc.step ? ' done' : ''));
  $('veil').style.opacity = si > 0 ? .35*(1 - seg(t, sc.start, sc.start + .18)) : 1 - seg(t, 0, .3);
  // interactions
  const tap = plan.events.tap, press = seg(t, tap, tap+.12) - seg(t, tap+.12, tap+.3);
  document.querySelector('#phone .save').style.transform = `scale(${1 - .08*press})`;
  const r = seg(t, tap, tap+.8), rp = document.querySelector('#phone .ripple');
  rp.style.opacity = r > 0 && r < 1 ? 1 - r : 0; rp.style.transform = `scale(${1 + r*14})`;
  const ts = plan.events.toast, toast = document.querySelector('#phone .toast');
  toast.style.opacity = seg(t, ts, ts+.2); toast.style.transform = `translate(-50%,-50%) scale(${.6 + .4*outBack(seg(t, ts, ts+.4))})`;
  const lock = document.querySelector('#json .lock'), lk = seg(t, plan.events.lock, plan.events.lock+.35);
  lock.style.opacity = lk; lock.style.transform = `scale(${outBack(lk)})`;
  document.querySelectorAll('#json .ln').forEach((e, i) => { const a = plan.events.json_lines[i]; e.style.opacity = seg(t, a, a+.25); e.style.transform = `translateX(${(1-ease(seg(t,a,a+.3)))*-30}px)`; });
  for (const [id, at] of Object.entries(plan.events.checks)) { const e = $(id); e.className = 'row' + (t >= at ? ' ok' : ''); e.style.opacity = .35 + .65*seg(t, at-.6, at-.3); }
  const n = plan.events.counter; $('diskTag').textContent = t >= n.at ? n.after : n.before;
  $('diskTag').style.boxShadow = `0 0 ${40*(1-seg(t, n.at, n.at+.6))*(t>=n.at)}px #e8c68e`;
  const h = plan.events.hero; $('hero200').style.filter = `brightness(${1 + .8*(1-seg(t, h, h+.5))*(t>=h)})`;
  packet(t);
  // captions
  const wi = words.findLastIndex(w => t >= w.start - .05);
  const gi = Math.max(0, groups.findIndex(g => g.includes(Math.max(0, wi))));
  $('caption').innerHTML = groups[gi].map(i => `<span class="${i === wi ? 'on' : ''}">${words[i].word.replace(/[,.:]$/, '')}</span>`).join('');
  $('caption').style.opacity = t < words.at(-1).end + .6 ? 1 : 0;
  $('bar').firstChild.style.width = (100*t/D) + '%';
}
const clock = { t: 0 }, tl = gsap.timeline({ paused: true });
tl.to(clock, { t: D, duration: D, ease: 'none', onUpdate: () => draw(clock.t) });
window.__timelines = { main: tl }; window.__jackInspect = draw; draw(0);
