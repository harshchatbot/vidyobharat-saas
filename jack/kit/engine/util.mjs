// Shared helpers for the engine and scene modules.
/** Make every id inside an SVG host unique, so two copies of a rig never share gradients (a hidden copy's
 *  defs would otherwise blank the visible one: the "missing head" bug). */
let uid = 0;
export function uniquifyIds(host) {
  const suf = `_u${++uid}`, ids = [...host.querySelectorAll('[id]')].map(e => e.id);
  if (!ids.length) return;
  for (const e of host.querySelectorAll('[id]')) e.id += suf;
  for (const e of host.querySelectorAll('*')) for (const a of [...e.attributes]) {
    if (!a.value.includes('#')) continue;
    let v = a.value;
    for (const id of ids) v = v.split(`#${id})`).join(`#${id}${suf})`).split(`"#${id}"`).join(`"#${id}${suf}"`);
    if ((a.name === 'href' || a.name === 'xlink:href') && ids.includes(v.slice(1))) v += suf;
    if (v !== a.value) e.setAttribute(a.name, v);
  }
}
