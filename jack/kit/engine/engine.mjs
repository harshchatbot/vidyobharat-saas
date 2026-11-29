// JACK scene kit engine: builds a whole Reel from episode.json + timeline.json.
// Exposes window.__draw(t), window.__D, window.__FPS, window.__ready for render.mjs and jack_qa.py.
import { mountHarsh, poseHarsh } from './chars/harsh.mjs';
import { mountAnu, poseAnu } from './chars/anu.mjs';
import { mountRiya, poseRiya } from './chars/riya.mjs';
import { mountBit, poseBit } from './chars/bit.mjs';

const EP = await (await fetch('episode.json')).json();
const TL = await (await fetch('timeline.json')).json();
const FPS = TL.fps, D = TL.duration;
const L = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const EPL = Object.fromEntries(EP.lines.map(l => [l.id, l]));
for (const l of TL.lines) Object.assign(l, { ...EPL[l.id], ...l });  // episode fields (mood, bubble...) + timing

// ------------------------------------------------------------------ helpers
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a)*u;
export const ease = { out: u => 1 - (1 - u)**3, inOut: u => u < .5 ? 4*u*u*u : 1 - (-2*u + 2)**3/2,
  back: u => { const c = 1.7; return 1 + (c + 1)*(u - 1)**3 + c*(u - 1)**2; } };
/** Time of a reference: 12.3 | "b04" (line start) | "b04@0.5" (fraction) | "b04:end" | "outro". */
export function T(ref) {
  if (ref === undefined || ref === null) return 0;
  if (typeof ref === 'number') return ref;
  if (ref === 'outro') return TL.outro;
  const m = String(ref).match(/^([^@:]+)(?:@([\d.]+)|:(end))?$/);
  const l = m && L[m[1]];
  if (!l) { console.error('unknown time ref ' + ref); return 0; }
  if (m[3]) return l.end;
  return m[2] ? l.start + (l.end - l.start)*Number(m[2]) : l.start;
}
/** 0 before `ref`, eases to 1 over `dur` seconds after it. */
export const pop = (t, ref, dur = .45, fn = ease.back) => fn(clamp((t - T(ref))/dur));
export function lineAt(t) { return TL.lines.find(l => t >= l.start - .05 && t <= l.end + .2) ?? null; }
export function env(who, t) { return TL.env[who]?.[Math.round(t*FPS)] ?? 0; }
export const asset = (pack, id) => `assets/${pack}/${id}.png`;

const COLORS = { harsh: '#ffb347', bit: '#5ff2d8', anu: '#ff8fc7', riya: '#c5a3ff' };
const NAMES = { harsh: 'HARSH', bit: 'BIT', anu: 'ANU', riya: 'RIYA', panditji: 'PANDIT JI', sallu: 'SALLU', aditi: 'ADITI',
  moudi: 'MOU DI', patelsir: 'PATEL SIR', neelu: 'NEELU', ...(EP.names ?? {}) };
const TOON_DIR = { panditji: 'pandit', patelsir: 'patel', moudi: 'moudi', sallu: 'sallu', aditi: 'aditi', neelu: 'neelu' };
const RIGS = { harsh: [mountHarsh, poseHarsh], anu: [mountAnu, poseAnu], riya: [mountRiya, poseRiya] };
const TOON_POSE = { shocked: 'shocked', scared: 'shocked', laugh: 'laugh', grin: 'laugh', proud: 'laugh', angry: 'angry',
  worried: 'panic', panic: 'panic', phone: 'phone', wave: 'wave_point', point: 'wave_point' };

// ------------------------------------------------------------------ cast
function mountCast(host, list) {
  if (!list) return [];
  const items = list.map(c => typeof c === 'string' ? { id: c } : { ...c });
  const auto = { 1: [540], 2: [300, 780], 3: [220, 540, 860] }[items.length] ?? items.map((_, i) => 160 + i*760/(items.length - 1));
  return items.map((c, i) => {
    c.x ??= auto[i]; c.y ??= 1360; c.scale ??= 1.3;
    const el = document.createElement('div');
    if (c.id === 'bit') {
      el.className = 'bitbox'; host.appendChild(el); c.rig = mountBit(el); c.kind = 'bit'; c.w = 200; c.h = 220;
    } else if (RIGS[c.id] && c.style !== 'toon') {
      el.className = 'chr'; host.appendChild(el); c.rig = RIGS[c.id][0](el); c.kind = 'rig'; c.w = 300; c.h = 460;
    } else {
      el.className = 'toon'; host.appendChild(el); c.kind = 'toon'; c.w = 300; c.h = 650;
      const dir = TOON_DIR[c.id] ?? c.id;
      el.style.width = c.w + 'px'; el.style.height = c.h + 'px';
      el.innerHTML = Object.values({ ...TOON_POSE, neutral: 'neutral' }).filter((v, k, a) => a.indexOf(v) === k)
        .map(p => `<img data-pose="${p}" src="assets/toon/${dir}/${p}.png" style="height:${c.h}px;opacity:0" onerror="this.remove()">`).join('');
    }
    c.el = el;
    return c;
  });
}

function drawCast(cast, t) {
  const line = lineAt(t);
  const speaker = line && cast.find(c => c.id === line.who);
  for (const c of cast) {
    const speaking = line && line.who === c.id;
    const mood = (speaking ? line.mood : line?.react?.[c.id]) ?? c.mood ?? 'smile';
    const talk = env(c.id, t);
    const look = speaker && !speaking ? [clamp((speaker.x - c.x)/40, -6, 6), 0] : [0, 0];
    const enter = c.enter ? pop(t, c.enter, .5, ease.out) : 1;
    const dx = c.enter ? (1 - enter)*(c.x < 540 ? -500 : 500) : 0;
    const s = c.scale*(c.flip ? -1 : 1);
    c.el.style.transform = `translate(${c.x - c.w/2 + dx}px, ${c.y - c.h}px) scale(${s}, ${c.scale})`;
    c.el.style.transformOrigin = `${c.w/2}px ${c.h}px`;
    c.el.style.opacity = c.exit ? 1 - pop(t, c.exit, .3, ease.out) : 1;
    const wave = line?.wave === c.id, point = line?.point === c.id;
    if (c.kind === 'bit') poseBit(c.rig, t, { mood, talk, wave, look });
    else if (c.kind === 'rig') {
      const opts = { mood, talk, look, wave, point, walk: c.walk ? 1 : 0, glasses: c.glasses ?? (c.id === 'harsh' ? 0 : undefined) };
      RIGS[c.id][1](c.rig, t, opts);
    } else {
      const want = TOON_POSE[mood] ?? 'neutral';
      const imgs = [...c.el.querySelectorAll('img')];
      const has = imgs.some(i => i.dataset.pose === want) ? want : 'neutral';
      for (const i of imgs) i.style.opacity = i.dataset.pose === has ? 1 : 0;
      const bob = Math.sin(t*4 + c.x)*4 + talk*-6;
      c.el.style.transform += ` translateY(${bob}px) scaleY(${1 + talk*.015})`;
    }
  }
}

// ------------------------------------------------------------------ scenes
const MODULES = {};
const types = [...new Set(EP.scenes.map(s => s.type))];
await Promise.all(types.map(async ty => { MODULES[ty] = (await import(`./scenes/${ty}.mjs`)).default; }));

const api = { T, L, TL, EP, D, FPS, clamp, lerp, ease, pop, lineAt, env, asset, mountCast, drawCast };
const root = document.getElementById('scenes');
const scenes = EP.scenes.map((sc, i) => {
  const el = document.createElement('div'); el.className = 'scene'; el.style.zIndex = i + 1;
  const cam = document.createElement('div'); cam.className = 'cam'; el.appendChild(cam); root.appendChild(el);
  const t0 = i === 0 ? 0 : Math.max(0, T(sc.from) - (sc.lead ?? .3));
  const st = MODULES[sc.type].mount(cam, sc.params ?? {}, api, sc) ?? {};
  st.cast = mountCast(cam, sc.cast);
  return { sc, el, cam, t0, st };
});
scenes.forEach((s, i) => { s.t1 = i + 1 < scenes.length ? scenes[i + 1].t0 : D; });

const XF = .35;
function transition(s, t) {
  const u = clamp((t - s.t0)/XF), e = ease.out(u), kind = s.sc.transition ?? 'fade';
  if (s.t0 === 0) return { o: 1, tf: '' };
  if (kind === 'slide') return { o: 1, tf: `translateX(${(1 - e)*1080}px)` };
  if (kind === 'up') return { o: 1, tf: `translateY(${(1 - e)*1920}px)` };
  if (kind === 'zoom') return { o: e, tf: `scale(${1.25 - .25*e})` };
  if (kind === 'cut' || kind === 'flash') return { o: u > 0 ? 1 : 0, tf: '' };
  return { o: e, tf: '' };
}
function camera(s, t) {
  const u = clamp((t - s.t0)/Math.max(.1, s.t1 - s.t0)), kind = s.sc.camera ?? 'push';
  const line = lineAt(t), shake = line?.shake && t < line.start + .4 ? Math.sin(t*90)*10*(1 - (t - line.start)/.4) : 0;
  const z = s.sc.zoom ?? 1;
  if (kind === 'push') return `translateX(${shake}px) scale(${z*(1 + .06*u)})`;
  if (kind === 'pull') return `translateX(${shake}px) scale(${z*(1.08 - .06*u)})`;
  if (kind === 'drift') return `translateX(${shake + 30*Math.sin(u*Math.PI) - 15}px) scale(${z*1.04})`;
  return `translateX(${shake}px) scale(${z})`;
}

// companion Bit: pops in a corner when Bit talks in a scene without Bit on stage
const compEl = document.getElementById('companion'); const comp = mountBit(compEl);
const capEl = document.getElementById('cap'), whoEl = document.getElementById('who'), flashEl = document.getElementById('flash');
let capFor = null;

function caption(t) {
  const l = lineAt(t);
  if (!l || EP.captions === false) { capEl.innerHTML = ''; whoEl.innerHTML = ''; capFor = null; return; }
  const words = l.caption.split(/\s+/);
  if (capFor !== l.id) {
    capEl.innerHTML = words.map(w => `<span>${w}</span>`).join(''); capFor = l.id;
    // keep captions to 2 lines inside the safe zone (y <= 1600): shrink long lines
    for (const px of [62, 54, 48, 44]) { capEl.style.fontSize = px + 'px'; if (capEl.offsetHeight <= 150) break; }
  }
  const dur = Math.max(.3, l.end - l.start);
  [...capEl.children].forEach((sp, k) => {
    const wt = l.start + dur*k/words.length, u = clamp((t - wt)/.18);
    sp.style.opacity = .5 + .5*u; sp.style.transform = `scale(${.85 + .15*ease.back(u)})`;
    sp.style.color = /[!?]$/.test(words[k]) && u > 0 ? '#ffd166' : '#fff';
  });
  whoEl.innerHTML = `<b>${NAMES[l.who] ?? l.who.toUpperCase()}</b>`; whoEl.style.color = COLORS[l.who] ?? '#ffd166';
}

function draw(t) {
  let active = null;
  for (const s of scenes) {
    const on = t >= s.t0 - .001 && t < s.t1 + XF;
    s.el.style.display = on ? 'block' : 'none';
    if (!on) continue;
    const tr = transition(s, t);
    s.el.style.opacity = tr.o; s.el.style.transform = tr.tf;
    s.cam.style.transform = camera(s, t);
    const local = t - s.t0, u = clamp(local/Math.max(.1, s.t1 - s.t0));
    MODULES[s.sc.type].draw(t, { local, u, t0: s.t0, t1: s.t1 }, s.st, api, s.sc);
    drawCast(s.st.cast, t);
    const l = lineAt(t);
    s.el.style.filter = l?.freeze ? 'saturate(.35) brightness(.8)' : '';
    if (t >= s.t0 && t < s.t1) active = s;
  }
  // flash on 'flash' transitions and on lines with flash:true
  let f = 0;
  for (const s of scenes) if (s.sc.transition === 'flash') f = Math.max(f, 1 - clamp(Math.abs(t - s.t0)/.18));
  for (const l of TL.lines) if (l.flash && t >= l.start) f = Math.max(f, 1 - clamp((t - l.start)/.25));
  flashEl.style.opacity = f*.85;
  const l = lineAt(t);
  const bitOnStage = active?.st.cast.some(c => c.id === 'bit');
  const want = l && l.who === 'bit' && !bitOnStage && active?.sc.companion !== false;
  const lastBit = TL.lines.filter(x => x.who === 'bit' && x.start <= t).pop();
  const since = lastBit ? t - lastBit.end : 9;
  const vis = want ? clamp((t - l.start + .25)/.25) : clamp(1 - since/.3)*(bitOnStage ? 0 : 1);
  const spot = (typeof active?.sc.companion === 'object' && active.sc.companion) || MODULES[active?.sc.type]?.companion || { x: 820, y: 230 };
  compEl.style.left = spot.x + 'px'; compEl.style.top = spot.y + 'px';
  compEl.style.opacity = vis; compEl.style.transform = `translateY(${(1 - vis)*-60 + Math.sin(t*3)*8}px) scale(${.9 + .1*vis})`;
  poseBit(comp, t, { mood: want ? (l.mood ?? 'smile') : 'smile', talk: env('bit', t) });
  caption(t);
}

window.__draw = draw; window.__D = D; window.__FPS = FPS;
await document.fonts.ready;
// preload every image before the renderer starts
await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
draw(0);
window.__ready = true;
