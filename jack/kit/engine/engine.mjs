// JACK scene kit engine: builds a whole Reel from episode.json + timeline.json.
// Exposes window.__draw(t), window.__D, window.__FPS, window.__ready for render.mjs and jack_qa.py.
import { mountHarsh, poseHarsh } from './chars/harsh.mjs';
import { mountAnu, poseAnu } from './chars/anu.mjs';
import { mountRiya, poseRiya } from './chars/riya.mjs';
import { mountBit, poseBit } from './chars/bit.mjs';
import { uniquifyIds } from './util.mjs';
import { obj } from './objects.mjs';
import { animate, drawPop, drawSign, mountPop, signHtml, split, TEXT_STYLES } from './text.mjs';
import { loadHeads } from './rig.mjs';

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
export const asset = (pack, id) => `assets/${pack}/${id}.${pack === 'ws' ? 'svg' : 'png'}`;   // ws = world-space-v1 SVG props

const COLORS = { harsh: '#ffb347', bit: '#5ff2d8', anu: '#ff8fc7', riya: '#c5a3ff' };
const NAMES = { harsh: 'HARSH', bit: 'BIT', anu: 'ANU', riya: 'RIYA', panditji: 'PANDIT JI', sallu: 'SALLU', aditi: 'ADITI',
  moudi: 'MOU DI', patelsir: 'PATEL SIR', neelu: 'NEELU', ...(EP.names ?? {}) };
const TOON_DIR = { harsh: 'harsh', anu: 'anu', riya: 'riya', panditji: 'pandit', patelsir: 'patel', moudi: 'moudi',
  sallu: 'sallu', aditi: 'aditi', neelu: 'neelu' };
const RIGS = { harsh: [mountHarsh, poseHarsh], anu: [mountAnu, poseAnu], riya: [mountRiya, poseRiya] };
// mood -> pose candidates (first one the character has wins); toon poses come from the user's pose sheets
const MOOD_POSES = {
  shocked: ['shocked'], scared: ['shocked', 'panic'], laugh: ['laugh'], grin: ['laugh', 'wink_wave'], proud: ['laugh', 'wink_wave'],
  happy: ['laugh'], angry: ['angry', 'angry_point'], worried: ['panic', 'shocked'], panic: ['panic'], sad: ['panic', 'neutral'],
  phone: ['phone'], wave: ['wave', 'wink_wave', 'wave_point'], wink: ['wink_wave', 'wave', 'laugh'],
  point: ['point', 'wave_point', 'angry_point', 'wave'], explain: ['point', 'wave_point', 'wave'],
  think: ['neutral'], smile: ['neutral'], neutral: ['neutral'], cool: ['neutral'], love: ['laugh'],
};
// Pose images with drawing errors, never shown (user, 5 Dec 2026: Patel Sir's angry_point has 3 arms, crossed + pointing).
const TOON_BLOCK = { patel: ['angry_point'] };
const toonMeta = {};
async function loadToon(dir) {
  toonMeta[dir] ??= (await (await fetch(`assets/toon/${dir}/poses.json`)).json());
  return toonMeta[dir];
}
// Head-and-shoulders crop of a toon character for scenes that draw people themselves (closeup, evidence, callsplit...).
// BUST = share of the figure's height that shows head + shoulders in a square crop (tall characters need a tighter one).
const BUST = { anu: .36, pandit: .42, moudi: .42 };
export function bust(id, mood = 'neutral', w = 300, h = w) {
  const dir = TOON_DIR[id] ?? id, m = toonMeta[dir];
  if (!m) { console.error('no toon poses for ' + id); return ''; }
  const poses = Object.keys(m.poses).filter(p => !(TOON_BLOCK[dir] ?? []).includes(p)), pose = pickPose({ poses }, mood);
  const ih = w/(BUST[dir] ?? .5), iw = ih*m.canvas[0]/m.canvas[1];
  return `<div style="position:relative;width:${w}px;height:${h}px;overflow:hidden"><img src="assets/toon/${dir}/${pose}.png" style="position:absolute;left:${(w - iw)/2}px;top:0;width:${iw}px;height:${ih}px"></div>`;
}
const whoIn = o => !o || typeof o !== 'object' ? [] : Object.entries(o).flatMap(([k, v]) => ['who', 'passenger'].includes(k) ? [].concat(v) : whoIn(v));
export function mountBitSafe(el) { const b = mountBit(el); uniquifyIds(el); return b; }

async function mountCast(host, list) {
  if (!list) return [];
  const items = list.map(c => typeof c === 'string' ? { id: c } : { ...c });
  const humans = items.filter(c => c.id !== 'bit').length;
  const auto = { 1: [540], 2: [330, 760], 3: [220, 540, 860] }[humans] ?? items.map((_, i) => 160 + i*760/Math.max(1, items.length - 1));
  let hi = 0;
  for (const c of items) {
    const el = document.createElement('div');
    const shadow = document.createElement('div'); shadow.className = 'shadow';
    if (c.id === 'bit') {
      c.x ??= 860; c.y ??= 1250; c.scale ??= 1.2;
      el.className = 'bitbox'; host.appendChild(el); c.rig = mountBitSafe(el); c.kind = 'bit'; c.w = 200; c.h = 220;
    } else if (c.style === 'rig' && RIGS[c.id]) {   // old 2.5D chibi rig, only on request
      c.x ??= auto[hi++]; c.y ??= 1480; c.scale ??= 1.3;
      host.appendChild(shadow); el.className = 'chr'; host.appendChild(el); c.rig = RIGS[c.id][0](el); uniquifyIds(el);
      c.kind = 'rig'; c.w = 300; c.h = 460; c.shadow = shadow;
    } else {                                         // default: the new toon cast
      c.x ??= auto[hi++]; c.y ??= 1385;              // feet just above the speaker tag + captions
      const dir = TOON_DIR[c.id] ?? c.id, m = await loadToon(dir);
      const figH = Math.max(...Object.values(m.poses).map(p => p.size[1]));
      c.height ??= 740;                               // on-screen figure height in px (feet to hair)
      c.s = c.height/figH; c.w = m.canvas[0]*c.s; c.h = m.canvas[1]*c.s; c.scale = 1;
      c.poses = Object.keys(m.poses).filter(p => !(TOON_BLOCK[dir] ?? []).includes(p)); c.kind = 'toon'; c.shadow = shadow;
      host.appendChild(shadow); el.className = 'toon'; host.appendChild(el);
      el.style.width = c.w + 'px'; el.style.height = c.h + 'px';
      el.innerHTML = c.poses.map(p => `<img data-pose="${p}" src="assets/toon/${dir}/${p}.png" style="width:${c.w}px;height:${c.h}px;opacity:0">`).join('');
      c.imgs = Object.fromEntries([...el.querySelectorAll('img')].map(i => [i.dataset.pose, i]));
    }
    c.el = el;
  }
  return items;
}

function pickPose(c, mood) {
  for (const p of MOOD_POSES[mood] ?? [mood, 'neutral']) if (c.poses.includes(p)) return p;
  return 'neutral';
}

function drawCast(cast, t) {
  const line = lineAt(t);
  const speaker = line && cast.find(c => c.id === line.who);
  for (const c of cast) {
    const speaking = line && line.who === c.id;
    const mood = (speaking ? (line.pose ?? line.mood) : line?.react?.[c.id]) ?? c.mood ?? 'smile';
    const talk = speaking ? env(c.id, t) : 0;
    const look = speaker && !speaking ? [clamp((speaker.x - c.x)/40, -6, 6), 0] : [0, 0];
    const enter = c.enter ? pop(t, c.enter, .5, ease.out) : 1;
    const dx = c.enter ? (1 - enter)*(c.x < 540 ? -700 : 700) : 0;
    const alpha = (c.enter && t < T(c.enter) ? 0 : 1)*(c.exit ? 1 - pop(t, c.exit, .3, ease.out) : 1);
    c.el.style.opacity = alpha;
    const wave = line?.wave === c.id, point = line?.point === c.id;
    if (c.kind === 'bit') {
      c.el.style.transform = `translate(${c.x - c.w/2 + dx}px, ${c.y - c.h + Math.sin(t*3)*10}px) scale(${c.scale})`;
      poseBit(c.rig, t, { mood: line?.who === 'bit' ? (line.mood ?? 'smile') : (c.mood ?? 'smile'), talk: env('bit', t), wave, look });
      continue;
    }
    if (c.kind === 'rig') {
      const s = c.scale*(c.flip ? -1 : 1);
      c.el.style.transform = `translate(${c.x - c.w/2 + dx}px, ${c.y - c.h}px) scale(${s}, ${c.scale})`;
      c.el.style.transformOrigin = `${c.w/2}px ${c.h}px`;
      RIGS[c.id][1](c.rig, t, { mood, talk, look, wave, point, walk: c.walk ? 1 : 0, glasses: c.glasses ?? 0 });
    } else {
      const pose = c.pose ?? pickPose(c, mood);
      if (pose !== c.cur) { if (c.cur) c.imgs[c.cur].style.opacity = 0; c.imgs[pose].style.opacity = 1; c.cur = pose; c.poseT = t; }
      const popk = Math.max(0, 1 - (t - c.poseT)/.16), breathe = Math.sin(t*2.4 + c.x)*.008;
      const sq = 1 + .02*talk + breathe + .05*popk*popk, sx = (c.flip ? -1 : 1)*(1 - .02*popk*popk);
      const shake = line?.shake && speaking && t < line.start + .5 ? Math.sin(t*70)*6 : 0;
      const feet = c.h*.985;
      c.el.style.left = (c.x - c.w/2 + dx + shake) + 'px'; c.el.style.top = (c.y - feet - 9*talk) + 'px';
      c.el.style.transformOrigin = `50% ${feet/c.h*100}%`; c.el.style.transform = `scale(${sx}, ${sq})`;
    }
    if (c.shadow) {
      const w = (c.kind === 'toon' ? c.height*.42 : 180*c.scale);
      Object.assign(c.shadow.style, { left: (c.x - w/2 + dx) + 'px', top: (c.y - 14) + 'px', width: w + 'px', opacity: alpha });
    }
  }
}

/** Integrity check for QA: every visible character is whole (pose image loaded, rig gradients resolve). */
window.__check = () => {
  const bad = [];
  for (const s of scenes) for (const c of s.st.cast) {
    if (c.kind === 'toon') for (const [p, i] of Object.entries(c.imgs)) { if (!i.complete || !i.naturalWidth) bad.push(`${c.id} pose ${p} missing`); }
    if (c.kind === 'rig' || c.kind === 'bit') for (const e of c.el.querySelectorAll('[fill^="url(#"],[stroke^="url(#"]')) {
      const id = (e.getAttribute('fill') || e.getAttribute('stroke')).match(/url\(#([^)]+)\)/)?.[1];
      if (id && !c.el.querySelector('#' + CSS.escape(id))) bad.push(`${c.id}: paint ${id} not inside its own svg`);
    }
  }
  return [...new Set(bad)];
};

// ------------------------------------------------------------------ scenes
const MODULES = {};
const types = [...new Set([...EP.scenes.map(s => s.type), ...(EP.cover ? [EP.cover.type ?? 'closeup'] : [])])];
for (const id of new Set([...EP.scenes.flatMap(s => whoIn(s.params)), ...whoIn(EP.cover)])) await loadToon(TOON_DIR[id] ?? id);
for (const id of new Set(EP.scenes.filter(s => s.type === 'action').flatMap(s => whoIn(s.params)))) await loadHeads(id);
await Promise.all(types.map(async ty => { MODULES[ty] = (await import(`./scenes/${ty}.mjs`)).default; }));

// With a pinned topic tag (y 204-270), info scenes move their top heading down by TAG_SHIFT (machine, steps, versus).
const TAG_SHIFT = EP.topic_tag ? 70 : 0;
const PEOPLE_SCENES = new Set(['set', 'room', 'street', 'action']);   // the teaser shows only here; info scenes have headings
// 3D clips (scene type `film`): frame pictures load on demand, so __draw resolves only when the frame of time t is decoded
const FILM = types.includes('film') ? await (await fetch('film/film.json')).json() : null;
const waits = [];
const wait = pr => waits.push(pr.catch(e => console.error('film frame missing: ' + e.message)));
const api = { FILM, wait, T, L, TL, EP, D, FPS, clamp, lerp, ease, pop, lineAt, env, asset, mountCast, drawCast, TAG_SHIFT, bust, obj, signHtml };
const root = document.getElementById('scenes');
const scenes = EP.scenes.map((sc, i) => {
  const el = document.createElement('div'); el.className = 'scene'; el.style.zIndex = i + 1;
  const cam = document.createElement('div'); cam.className = 'cam'; el.appendChild(cam); root.appendChild(el);
  const t0 = i === 0 ? 0 : Math.max(0, T(sc.from) - (sc.lead ?? .3));
  const st = MODULES[sc.type].mount(cam, sc.params ?? {}, api, sc) ?? {};
  // titles come in letter by letter, shop signs drop in on ropes (episode or scene "text_style" picks one style)
  const style = sc.text_style ?? EP.text_style ?? TEXT_STYLES[i % TEXT_STYLES.length];
  const texts = [...cam.querySelectorAll('.ttl, .board')].filter(e => !e.closest('.num')).map(e => ({ spans: split(e), style }));
  const signs = [...cam.querySelectorAll('.sign')].map(e => ({ el: e, letters: split(e.querySelector('.sgt')), bulbs: [...e.querySelectorAll('.bulbs i')] }));
  // day -> night inside a scene (scene option "night_at": time ref), like the old hand-built videos: the sky darkens,
  // stars come out, warm windows glow
  let night = null;
  if (sc.night_at !== undefined) {
    night = document.createElement('div'); night.className = 'abs';
    night.style.cssText = 'inset:0;pointer-events:none;opacity:0;background:linear-gradient(#0a0f35ee,#1a1450aa 45%,#0b0a2266);mix-blend-mode:multiply';
    const stars = document.createElement('div'); stars.className = 'abs'; stars.style.cssText = 'inset:0;pointer-events:none;opacity:0';
    stars.innerHTML = Array.from({ length: 40 }, (_, k) => { const r = x => { const v = Math.sin(x*127.1 + k*311.7)*43758.5; return v - Math.floor(v); };
      return `<div class="abs" style="left:${r(1)*1080}px;top:${r(2)*700}px;width:${3 + 4*r(3)}px;height:${3 + 4*r(3)}px;border-radius:50%;background:#fff"></div>`; }).join('');
    el.appendChild(night); el.appendChild(stars); night.stars = stars;
  }
  return { sc, el, cam, t0, st, night, texts, signs };
});
for (const s of scenes) s.st.cast = await mountCast(s.cam, s.sc.cast);

scenes.forEach((s, i) => { s.t1 = i + 1 < scenes.length ? scenes[i + 1].t0 : D; });

// ------------------------------------------------------------------ shots (sitcom framings inside a set scene)
// Reference-reel review (5 Dec 2026): one room, three framings (wide, speaker close-up, listener reaction close-up),
// hard cuts every 3-6 s; the comedy lands on the listener's face. Default for `set` scenes with 2+ people on stage.
// (PEOPLE scene types: set, street, room)
const HEATED_REACT = new Set(['shocked', 'scared', 'laugh', 'angry', 'worried', 'panic', 'sad', 'love', 'wink', 'grin']);
const CLOSE = 1.5;
function buildShots(s) {
  const humans = s.st.cast.filter(c => c.kind === 'toon' || c.kind === 'rig');
  const mode = s.sc.params?.shots ?? (['set', 'street', 'room'].includes(s.sc.type) && humans.length >= 2 ? 'auto' : false);
  if (!mode) return null;
  if (Array.isArray(mode)) return mode.map(x => ({ t: T(x.at), frame: x.frame ?? 'wide' })).sort((a, b) => a.t - b.t);
  const out = [{ t: s.t0, frame: 'wide' }];
  const lines = TL.lines.filter(l => l.start >= s.t0 - .05 && l.start < s.t1);
  lines.forEach((l, i) => {
    const onStage = humans.find(c => c.id === l.who);
    let frame = l.shot && l.shot !== 'auto' ? l.shot
      : (i === 0 || !onStage || i % 4 === 3 ? 'wide' : l.who);   // establish, then the speaker; re-establish every 4th line
    out.push({ t: l.start - .08, frame });
    // reaction cutaway: only on punch lines (comedy/twist/reveal/aha) shot close, never on an establishing wide
    const punch = ['comedy', 'twist', 'reveal', 'aha'].includes(l.beat);
    const r = Object.entries(l.react ?? {}).find(([id, m]) => HEATED_REACT.has(m) && id !== l.who && humans.some(c => c.id === id));
    if (punch && r && frame !== 'wide' && !l.shot && l.end - l.start > 1.2) out.push({ t: l.start + (l.end - l.start)*.55, frame: r[0] });
  });
  return out;
}
for (const s of scenes) s.shots = buildShots(s);
function shotTransform(s, t, u) {
  let cur = s.shots[0];
  for (const x of s.shots) if (x.t <= t) cur = x;
  const c = cur.frame !== 'wide' && s.st.cast.find(k => k.id === cur.frame);
  const push = 1 + .025*clamp((t - cur.t)/3);          // tiny drift inside a shot so it never looks frozen
  if (!c) return { k: (s.sc.zoom ?? 1)*push, tx: 0, ty: 0 };
  const k = CLOSE*push, h = c.kind === 'toon' ? c.height : 460*c.scale;
  const fx = c.x, fy = c.y - h*.62, ox = 540, oy = 900;    // frame the face + hands at (540, 760)
  const tx = clamp(540 - ox - (fx - ox)*k, 1080 - ox - (1080 - ox)*k, ox*k - ox);
  const ty = clamp(760 - oy - (fy - oy)*k, 1920 - oy - (1920 - oy)*k, oy*k - oy);
  return { k, tx, ty };
}

const XF = .35;
function transition(s, t) {
  const u = clamp((t - s.t0)/XF), e = ease.out(u), kind = s.sc.transition ?? 'fade';
  if (s.t0 === 0) return { o: 1, tf: '' };
  const on = u > 0 ? 1 : 0;
  if (u >= 1) return { o: 1, tf: '' };
  if (kind === 'wipe') return { o: on, tf: '', clip: `polygon(0 0,${e*150}% 0,${e*150 - 50}% 100%,0 100%)` };
  if (kind === 'iris') return { o: on, tf: '', clip: `circle(${e*115}% at 50% 42%)` };
  if (kind === 'whip') return { o: on, tf: `translateX(${(1 - e)*-1080}px)`, blur: (1 - e)*22 };
  if (kind === 'drop') return { o: on, tf: `translateY(${-(1 - ease.back(u))*1920}px)` };
  if (kind === 'spin') return { o: e, tf: `rotate(${(1 - e)*-25}deg) scale(${.4 + .6*e})` };
  if (kind === 'split') return { o: on, tf: '', clip: `inset(0 ${50 - e*50}% 0 ${50 - e*50}%)` };
  if (kind === 'slide') return { o: 1, tf: `translateX(${(1 - e)*1080}px)` };
  if (kind === 'up') return { o: 1, tf: `translateY(${(1 - e)*1920}px)` };
  if (kind === 'zoom') return { o: e, tf: `scale(${1.25 - .25*e})` };
  if (kind === 'cut' || kind === 'flash') return { o: u > 0 ? 1 : 0, tf: '' };
  return { o: e, tf: '' };
}
// Camera life on every scene (user, 27 Dec 2026: "slight shake effect, pan and zoom also slightly"): a tiny handheld
// float, a slow push / pan / pull that changes from scene to scene, and a short hit on hook, twist and reveal lines.
const MOVES = ['push', 'pan_r', 'pull', 'pan_l'];
const HIT_BEATS = new Set(['hook', 'twist', 'reveal']);
const hits = TL.lines.filter(l => l.shake || HIT_BEATS.has(l.beat)).map(l => [l.start, l.shake ? 13 : 8])
  .concat(TL.lines.filter(l => l.pop).map(l => [T(l.pop.at ?? l.id) + .14, 10]));
function handheld(t, info) {
  let x = 3.2*Math.sin(t*1.7) + 1.8*Math.sin(t*3.1 + 1), y = 3*Math.sin(t*1.3 + 2) + 1.6*Math.sin(t*3.7);
  for (const [at, amp] of hits) { const d = t - at; if (d >= 0 && d < .5) { const k = amp*Math.exp(-d*7); x += k*Math.sin(d*75); y += k*.7*Math.sin(d*92 + 1); } }
  return `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${(.13*Math.sin(t*.9)).toFixed(3)}deg) scale(${info ? 1 : 1.025})`;
}
function camera(s, t) {
  const u = clamp((t - s.t0)/Math.max(.1, s.t1 - s.t0)), kind = s.sc.camera ?? MOVES[scenes.indexOf(s) % MOVES.length];
  const info = !PEOPLE_SCENES.has(s.sc.type) && s.sc.type !== 'closeup';   // headings sit close to the pinned tag: move less
  if (s.sc.type === 'film') return `scale(${s.sc.zoom ?? 1})`;   // the 3D camera already moves
  const z = s.sc.zoom ?? 1, hh = s.sc.type === 'endcard' ? '' : handheld(t, info) + ' ', a = info ? .025 : .06;
  if (s.shots) { const f = shotTransform(s, t, u); return `${hh}translate(${f.tx}px, ${f.ty}px) scale(${f.k})`; }
  if (kind === 'push') return `${hh}scale(${z*(1 + a*u)})`;
  if (kind === 'pull') return `${hh}scale(${z*(1 + a - a*u)})`;
  if (kind === 'pan_r' || kind === 'pan_l') return `${hh}translateX(${(kind === 'pan_r' ? 1 : -1)*(20 - 40*u)}px) scale(${z*(info ? 1.02 : 1.045)})`;
  if (kind === 'drift') return `${hh}translateX(${30*Math.sin(u*Math.PI) - 15}px) scale(${z*1.04})`;
  return `${hh}scale(${z})`;
}

// companion Bit: pops in a corner when Bit talks in a scene without Bit on stage
const compEl = document.getElementById('companion'); const comp = mountBitSafe(compEl);
const tagEl = document.getElementById('tag'), teaseEl = document.getElementById('tease');
tagEl.textContent = EP.topic_tag ?? ''; teaseEl.textContent = EP.teaser ?? '';
const teaseUntil = EP.teaser_until !== undefined ? T(EP.teaser_until) : null;
const pops = TL.lines.filter(l => l.pop).map(l => ({ ...mountPop(document.getElementById('pops'), l.pop), at: T(l.pop.at ?? l.id), until: l.pop.until !== undefined ? T(l.pop.until) : Math.min(l.end, T(l.pop.at ?? l.id) + 1.5), style: l.pop.style }));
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
  const dur = Math.max(.3, l.end - l.start), dim = FILM ? .82 : .5;    // busy 3D pictures: words to come stay readable
  [...capEl.children].forEach((sp, k) => {
    const wt = l.start + dur*k/words.length, u = clamp((t - wt)/.18);
    sp.style.opacity = dim + (1 - dim)*u; sp.style.transform = `scale(${.85 + .15*ease.back(u)})`;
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
    s.el.style.opacity = tr.o; s.el.style.transform = tr.tf; s.el.style.clipPath = tr.clip ?? '';
    s.cam.style.transform = camera(s, t);
    const local = t - s.t0, u = clamp(local/Math.max(.1, s.t1 - s.t0));
    MODULES[s.sc.type].draw(t, { local, u, t0: s.t0, t1: s.t1 }, s.st, api, s.sc);
    for (const x of s.texts) animate(x.spans, t, s.t0 + .12, x.style);
    for (const x of s.signs) drawSign(x.el, x, t, s.sc.params?.sign?.at !== undefined ? T(s.sc.params.sign.at) : s.t0 + .1);
    if (s.night) { const n = ease.inOut(clamp((t - T(s.sc.night_at))/1.4)); s.night.style.opacity = n;
      s.night.stars.style.opacity = n*(.6 + .4*Math.sin(t*3)); }
    drawCast(s.st.cast, t);
    const l = lineAt(t);
    s.el.style.filter = l?.freeze ? 'saturate(.35) brightness(.8)' : tr.blur ? `blur(${tr.blur}px)` : '';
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
  const noComp = (active?.sc.companion ?? active?.sc.type !== 'film') === false;    // 3D clips have their own Bit in the picture
  const vis = noComp ? 0 : want ? clamp((t - l.start + .25)/.25) : clamp(1 - since/.3)*(bitOnStage ? 0 : 1);
  const spot = (typeof active?.sc.companion === 'object' && active.sc.companion) || MODULES[active?.sc.type]?.companion || { x: 820, y: 230 };
  compEl.style.left = spot.x + 'px'; compEl.style.top = spot.y + 'px';
  compEl.style.opacity = vis; compEl.style.transform = `translateY(${(1 - vis)*-60 + Math.sin(t*3)*8}px) scale(${.9 + .1*vis})`;
  poseBit(comp, t, { mood: want ? (l.mood ?? 'smile') : 'smile', talk: env('bit', t) });
  // pinned topic tag + teaser: on from frame 0 (works muted), off for the endcard
  const end = active?.sc.type === 'endcard' ? clamp((t - active.t0)/.3) : 0;
  tagEl.style.opacity = 1 - end;
  const people = active && PEOPLE_SCENES.has(active.sc.type) ? clamp((t - active.t0)/.25) : 0;
  teaseEl.style.opacity = people*(1 - end)*(teaseUntil === null ? 1 : 1 - clamp((t - teaseUntil)/.3));
  for (const p of pops) drawPop(p, t, p.at, p.until, p.style);
  caption(t);
}

// Designed cover (episode "cover": {type = closeup, params}): its own picture, never a frame of people standing in a row.
if (EP.cover) {
  const el = document.createElement('div'); el.className = 'scene'; el.style.cssText = 'display:none;opacity:1;z-index:100';
  root.appendChild(el);
  const M = MODULES[EP.cover.type ?? 'closeup'], sc = { type: EP.cover.type ?? 'closeup', params: EP.cover.params ?? {}, cover: true }, st = M.mount(el, sc.params, api, sc) ?? {};
  window.__cover = async () => { draw(0); el.style.display = 'block'; for (const x of [compEl, capEl, whoEl, teaseEl, flashEl]) x.style.display = 'none';
    M.draw(5.9, { local: 5.9, u: .5, t0: 0, t1: 6 }, st, api, sc); await Promise.all(waits.splice(0)); };
}
window.__draw = t => { draw(t); return waits.length ? Promise.all(waits.splice(0)).then(() => undefined) : undefined; }; window.__D = D; window.__FPS = FPS;
await document.fonts.ready;
// preload every image before the renderer starts
await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
await window.__draw(0);
window.__ready = true;
