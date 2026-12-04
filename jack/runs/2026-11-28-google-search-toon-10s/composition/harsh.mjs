// Shim: keeps the old harsh.mjs API (mountHarsh/poseHarsh, 300x460 box) but draws the new toon Harsh (rig v2).
import { mountHarshToon2, poseHarshToon2 } from './harsh_toon_rig_v2.mjs';
const S = 1.3 * 460 / 1450;         // toon stage scaled 1.3x the old 460px box, feet kept on the same baseline
export function mountHarsh(host) {
  host.innerHTML = '<div class="tz" style="position:absolute;left:0;top:0;transform-origin:0 0"></div>';
  const inner = host.firstChild;
  inner.style.transform = `translate(${(300 - 622 * S) / 2}px, ${460 - 1450 * S}px) scale(${S})`;
  return mountHarshToon2(inner, './parts_v2/');
}
const MAP = { cool: 'cool', scared: 'worried', sad: 'worried', proud: 'smile' };
export function poseHarsh(h, t, o = {}) {
  poseHarshToon2(h, t, { mood: MAP[o.mood] || o.mood || 'smile', talk: o.talk || 0, bounce: 1, shake: o.mood === 'shocked' ? 0.5 : 0 });
}
