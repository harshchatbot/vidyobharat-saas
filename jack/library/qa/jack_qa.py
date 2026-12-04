#!/usr/bin/env python3
"""JACK QA — automated quality gate + self-correction loop for JACK videos.

Stages
  script  : length, story format, hook, Hinglish/bookish words, phrase length, jargon, claims, banned links
  visual  : DOM probe of the composition (text overflow/clipping, 9:16 safe zones, overlaps, caption contrast,
            characters clipped, missing assets/fonts, caption-vs-timeline sync) + MP4 frame checks
            (blank/black frames, frozen shots, spec) + a vision-review pack for semantic checks
  audio   : integrated LUFS, true peak, clipping, dead air, voice/bed balance, line loudness spread,
            ASR-vs-script per line (mispronunciation), voice-vs-timeline sync (cross-correlation)
  loop    : auto-fix (CSS overrides, loudness), re-check, max N iterations, then report

Usage
  python3 jack_qa.py check  --run <run_dir> [--script <script.md>] [--out <dir>] [--review review.json]
  python3 jack_qa.py script --run <run_dir> | --timeline <timeline.json> [--script <script.md>]
  python3 jack_qa.py loop   --run <run_dir> [--script ...] [--max-iter 3] [--apply] [--render-cmd "..."]
Run dir layout expected (HyperFrames/JACK standard): <run>/<name>.mp4, <run>/composition/{index.html,timeline.json,voice/*.wav}
"""
from __future__ import annotations

import argparse, json, math, os, re, shutil, subprocess, sys, glob, difflib
from dataclasses import dataclass, field, asdict
from typing import Any, Optional

HERE = os.path.dirname(os.path.abspath(__file__))
CFG: dict[str, Any] = json.load(open(os.path.join(HERE, 'qa_config.json')))


# ----------------------------------------------------------------------------- issues
@dataclass
class Issue:
    stage: str               # script | visual | audio | sync
    severity: str            # error | warn | info
    code: str
    what: str
    t: Optional[float] = None
    t_end: Optional[float] = None
    detail: str = ''
    fix: dict = field(default_factory=dict)   # {"type": auto-css|auto-audio|rewrite|regen-voice|manual, ...}
    box: Optional[dict] = None
    target: Optional[str] = None

    def key(self) -> str:
        return f'{self.stage}:{self.code}:{self.target or ""}'


def fmt_t(t: Optional[float]) -> str:
    return '' if t is None else f'{int(t // 60)}:{t % 60:04.1f}'


def sh(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


# ----------------------------------------------------------------------------- inputs
def find_inputs(run: str, video: Optional[str], comp: Optional[str]) -> tuple[Optional[str], Optional[str]]:
    if not video:
        mp4s = [p for p in glob.glob(os.path.join(run, '*.mp4')) if '.qa' not in os.path.basename(p)]
        video = max(mp4s, key=os.path.getmtime) if mp4s else None
    if not comp and os.path.isdir(os.path.join(run, 'composition')):
        comp = os.path.join(run, 'composition')
    return video, comp


def load_timeline(comp: Optional[str], path: Optional[str] = None) -> Optional[dict]:
    p = path or (comp and os.path.join(comp, 'timeline.json'))
    if p and os.path.exists(p):
        return json.load(open(p))
    return None


def parse_script_md(path: Optional[str]) -> list[dict]:
    """Parse a JACK script table (| # | Scene and visuals | Who | Voice text | Caption |)."""
    if not path or not os.path.exists(path):
        return []
    rows, header = [], None
    for ln in open(path, encoding='utf-8'):
        if not ln.strip().startswith('|'):
            continue
        cells = [c.strip() for c in ln.strip().strip('|').split('|')]
        if header is None:
            header = [c.lower() for c in cells]
            continue
        if set(''.join(cells)) <= set('-: '):
            continue
        r = dict(zip(header, cells))
        scene = r.get('scene and visuals', r.get('scene', r.get('visuals', '')))
        vparts = [x.strip() for x in r.get('voice text', r.get('voice', '')).split(' / ')]
        cparts = [x.strip() for x in r.get('caption', '').split(' / ')]
        if len(vparts) != len(cparts):
            vparts, cparts = [' '.join(vparts)], [' '.join(cparts)]
        for vp, cp in zip(vparts, cparts):   # rows holding two speakers ("Bit: ... / Harsh: ...") become two lines
            strip = lambda x: re.sub(r'^\s*[\w\u0900-\u097F]+\s*:\s*', '', x) if re.match(r'^\s*(bit|harsh|बिट|हर्ष)\s*:', x, re.I) else x
            rows.append({'scene': scene, 'who': r.get('who', ''), 'voice': strip(vp), 'caption': strip(cp)})
    return rows


def script_sources(path: Optional[str]) -> str:
    if not path or not os.path.exists(path):
        return ''
    txt = open(path, encoding='utf-8').read()
    m = re.search(r'(?im)^(#+\s*)?(facts|sources|references)\b.*$', txt)
    return txt[m.start():] if m else ''


def attach_script(lines: list[dict], rows: list[dict]) -> None:
    """Match script rows to timeline lines by caption similarity (adds scene + voice text)."""
    for ln in lines:
        best, bs = None, 0.0
        for r in rows:
            s = difflib.SequenceMatcher(None, norm_roman(ln['caption']), norm_roman(r['caption'])).ratio()
            if s > bs:
                best, bs = r, s
        if best and bs > 0.6:
            ln['scene'] = re.sub(r'\*\*', '', best['scene'])
            ln['voice'] = best['voice']


def norm_roman(s: str) -> str:
    return re.sub(r'[^a-z0-9 ]', '', s.lower())


# ----------------------------------------------------------------------------- SCRIPT QA
def words(s: str) -> list[str]:
    return re.findall(r"[A-Za-z\u0900-\u097F']+|\d+", s)


def script_qa(tl: dict, script_md: Optional[str], duration: Optional[float]) -> list[Issue]:
    c = CFG['script']; out: list[Issue] = []
    prof = CFG.get('profiles', {}).get(tl.get('format', ''), {})
    if prof:  # e.g. insta_story: short teaser, own length + beat rules
        c = {**c, **{k: v for k, v in prof.items() if k not in ('story', 'skip_beats', 'note')}, 'story': {**c['story'], **prof.get('story', {})}}
    skip_beats = set(prof.get('skip_beats', []))
    lines = tl['lines']
    D = duration or tl.get('duration') or (lines[-1]['end'] if lines else 0)
    allcap = ' '.join(l['caption'] for l in lines)
    # length
    if D > c['max_seconds']:
        out.append(Issue('script', 'error', 'too_long', f'Video is {D:.1f}s, limit is {c["min_seconds"]}–{c["max_seconds"]}s',
                         detail=f'Cut {D - c["max_seconds"]:.1f}s: merge or drop the weakest middle lines, tighten gaps between lines.',
                         fix={'type': 'rewrite', 'cut_seconds': round(D - c['max_seconds'], 1)}))
    elif D < c['min_seconds']:
        out.append(Issue('script', 'warn', 'too_short', f'Video is {D:.1f}s, target is {c["min_seconds"]}–{c["max_seconds"]}s', fix={'type': 'rewrite'}))
    voiced = sum(l['end'] - l['start'] for l in lines) or 1
    wps = len(words(allcap)) / voiced
    if wps > c['max_words_per_sec']:
        out.append(Issue('script', 'warn', 'too_fast', f'Speech rate {wps:.1f} words/s (max {c["max_words_per_sec"]})', detail='Shorter lines, more pauses.', fix={'type': 'rewrite'}))
    # hook
    if lines:
        h = lines[0]
        if h['start'] > c['hook_max_start']:
            out.append(Issue('script', 'warn', 'hook_late', f'First words start at {h["start"]:.2f}s (should be ≤{c["hook_max_start"]}s)', t=0, fix={'type': 'manual'}))
        hw = len(words(h['caption']))
        if hw > c['hook_max_words']:
            out.append(Issue('script', 'warn', 'hook_long', f'Hook line has {hw} words (≤{c["hook_max_words"]} lands harder)', t=h['start'], detail=h['caption'], fix={'type': 'rewrite', 'line': h['id']}))
        if not re.search(c['hook_tension_re'], h['caption'], re.I):
            out.append(Issue('script', 'warn', 'hook_weak', 'Hook has no question, stakes word or number', t=h['start'], detail=h['caption'], fix={'type': 'rewrite', 'line': h['id']}))
    # story format: Harsh moment -> doubt -> Bit question -> show -> adventure -> takeaway -> CTA
    whos = [l.get('who', '') for l in lines]
    fmt = c['story']
    def first(pred) -> int:
        return next((i for i, l in enumerate(lines) if pred(l)), -1)
    i_h = first(lambda l: l.get('who') == 'harsh')
    i_doubt = first(lambda l: l.get('who') == 'harsh' and re.search(fmt['doubt_re'], l['caption'], re.I))
    i_bitq = first(lambda l: l.get('who') == 'bit' and re.search(fmt['bit_question_re'], l['caption'], re.I) and '?' in l['caption'])
    i_show = first(lambda l: l.get('who') == 'bit' and re.search(fmt['show_re'], l['caption'], re.I))
    i_take = first(lambda l: (l.get('beat') in ('tip', 'takeaway') or re.search(fmt['takeaway_re'], l['caption'], re.I)) and lines.index(l) >= len(lines) // 2)
    i_cta = first(lambda l: (l.get('beat') == 'cta' or re.search(fmt['cta_re'], l['caption'], re.I)) and lines.index(l) >= len(lines) - 3)
    beats = [('Harsh real-life moment', i_h, i_h != -1 and i_h <= 2), ('doubt from Harsh', i_doubt, i_doubt != -1),
             ('Bit\'s curious question ("kabhi socha hai?")', i_bitq, i_bitq != -1),
             ('Bit takes us inside ("chalo / dikhata hoon")', i_show, i_show != -1),
             ('takeaway / tip near the end', i_take, i_take != -1), ('CTA in the last lines', i_cta, i_cta != -1)]
    for name, idx, ok in beats:
        if not ok and not any(k in name for k in skip_beats):
            out.append(Issue('script', 'warn' if 'CTA' not in name else 'error', 'beat_missing', f'Story beat missing or out of place: {name}', fix={'type': 'rewrite'}))
    order = [i for i in (i_h, i_doubt, i_show, i_take) if i != -1]
    if order != sorted(order):
        out.append(Issue('script', 'warn', 'beat_order', 'Story beats are out of order (moment → doubt → inside → takeaway)', fix={'type': 'rewrite'}))
    switches = sum(1 for a, b in zip(whos, whos[1:]) if a != b)
    if switches < c['min_speaker_switches']:
        out.append(Issue('script', 'warn', 'little_banter', f'Only {switches} Harsh↔Bit switches (≥{c["min_speaker_switches"]} keeps it a duo)', fix={'type': 'rewrite'}))
    if i_cta != -1 and i_take != -1 and i_cta < i_take:
        out.append(Issue('script', 'warn', 'cta_before_takeaway', 'CTA comes before the takeaway (feeling first, then CTA)', fix={'type': 'rewrite'}))
    # banned + bookish + jargon + phrase length + claims
    for l in lines:
        txt = l['caption'] + ' ' + l.get('voice', '')
        for b in c['banned']:
            if re.search(b, txt, re.I):
                out.append(Issue('script', 'error', 'banned', f'Banned mention "{b}"', t=l['start'], detail=l['caption'], fix={'type': 'rewrite', 'line': l['id']}, target=l['id']))
        for wd, alt in c['bookish'].items():
            if re.search(r'(?<![\w\u0900-\u097F])' + wd + r'(?![\w\u0900-\u097F])', txt, re.I):
                out.append(Issue('script', 'warn', 'bookish', f'Bookish word "{wd}" (natural Hinglish: "{alt}")', t=l['start'], detail=l['caption'], fix={'type': 'rewrite', 'line': l['id'], 'replace': [wd, alt]}, target=l['id'] + wd))
        for ph in re.split(r'[,।!?.…]+', l['caption']):
            n = len(words(ph))
            if n > c['max_phrase_words']:
                out.append(Issue('script', 'warn', 'long_phrase', f'{n}-word phrase (≤{c["max_phrase_words"]} keeps the voice punchy)', t=l['start'], detail=ph.strip(), fix={'type': 'rewrite', 'line': l['id']}, target=l['id'] + ph[:12]))
    cap_all = [l['caption'] for l in lines]
    for term in c['jargon']:
        for i, cap in enumerate(cap_all):
            if re.search(r'\b' + term + r'\b', cap, re.I):
                ctx = ' '.join(cap_all[max(0, i - 1): i + 2])
                if not re.search(c['explain_re'], ctx, re.I):
                    out.append(Issue('script', 'warn', 'jargon', f'Jargon "{term}" not explained nearby', t=lines[i]['start'], detail=cap, fix={'type': 'rewrite', 'line': lines[i]['id']}, target=term))
                break
    srcs = script_sources(script_md)
    claims = [l for l in lines if re.search(c['claim_re'], l['caption'], re.I)]
    if claims and not re.search(r'https?://', srcs):
        for l in claims:
            out.append(Issue('script', 'warn', 'claim_unsourced', 'Factual claim without a source link in the script', t=l['start'], detail=l['caption'], fix={'type': 'manual', 'need': 'add source URL under Facts/Sources'}, target=l['id']))
    if script_md and not srcs:
        out.append(Issue('script', 'warn', 'no_facts_section', 'Script has no Facts/Sources section to verify claims against', fix={'type': 'manual'}))
    elif srcs and not re.search(r'https?://', srcs):
        out.append(Issue('script', 'info', 'facts_no_links', 'Facts section has no source links (fine for common knowledge; add links for numbers/records)'))
    return out


# ----------------------------------------------------------------------------- VISUAL QA (DOM)
def run_probe(comp: str, outdir: str, step: float, extra_css: Optional[str] = None) -> dict:
    r = sh(['node', os.path.join(HERE, 'dom_probe.mjs'), comp, outdir, str(step)] + ([extra_css] if extra_css else []), timeout=1800)
    p = os.path.join(outdir, 'dom.json')
    if not os.path.exists(p):
        return {'error': r.stdout + r.stderr}
    return json.load(open(p))


def lum(rgb: tuple[float, float, float]) -> float:
    def ch(v: float) -> float:
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])


def contrast(a: float, b: float) -> float:
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)


def parse_rgb(s: str) -> tuple[float, float, float, float]:
    n = [float(x) for x in re.findall(r'[\d.]+', s)]
    return (n[0], n[1], n[2], n[3] if len(n) > 3 else 1.0) if len(n) >= 3 else (0, 0, 0, 1)


def runs(ts: list[float], step: float) -> list[tuple[float, float]]:
    """Group sample times into contiguous runs."""
    out: list[tuple[float, float]] = []
    for t in sorted(ts):
        if out and t - out[-1][1] <= step * 1.5:
            out[-1] = (out[-1][0], t)
        else:
            out.append((t, t))
    return out


def dom_qa(dom: dict, tl: Optional[dict], probe_dir: str) -> list[Issue]:
    import numpy as np
    from PIL import Image
    v = CFG['visual']; out: list[Issue] = []
    if 'error' in dom:
        return [Issue('visual', 'error', 'probe_failed', 'Could not load the composition for checking', detail=dom['error'][:400], fix={'type': 'manual'})]
    W, H = 1080, 1920; step = dom['step']; persist = v['persist_seconds']
    pr = dom['problems']
    for f in {x['url'] for x in pr['failed']}:
        out.append(Issue('visual', 'error', 'missing_asset', 'Asset failed to load', detail=f, fix={'type': 'manual'}, target=f))
    for e in set(pr['pageerror'] + pr['console']):
        out.append(Issue('visual', 'warn', 'js_error', 'JavaScript error in composition', detail=e[:300], fix={'type': 'manual'}, target=e[:60]))
    for b in dom.get('brokenImgs', []):
        out.append(Issue('visual', 'error', 'broken_image', 'Image did not decode', detail=b, fix={'type': 'manual'}, target=b))
    for f in dom.get('fonts', []):
        if f['status'] == 'error':
            out.append(Issue('visual', 'warn', 'font_failed', f'Font failed to load: {f["family"]}', fix={'type': 'manual'}, target=f['family']))

    sz = v['safe_zone']
    hits: dict[tuple, list] = {}
    def hit(code: str, target: str, t: float, info: dict) -> None:
        hits.setdefault((code, target), []).append((t, info))

    bg_cache: dict[float, Any] = {}
    for s in dom['samples']:
        t = s['t']
        texts = [e for e in s['els'] if e['kind'] == 'text' and e['opacity'] >= 0.5 and e.get('fontSize', 0) >= v['min_font_px_checked']]
        for e in texts:
            if e.get('inChar'):
                continue
            tb = e['textBox']; tgt = e.get('group') or e['path']
            scenery = e.get('inScene')
            x0, y0, x1, y1 = tb['x'], tb['y'], tb['x'] + tb['w'], tb['y'] + tb['h']
            if x0 < -2 or y0 < -2 or x1 > W + 2 or y1 > H + 2:
                if not scenery:
                    hit('text_offscreen', tgt, t, e)
            elif e.get('clipBox'):
                cb = e['clipBox']
                if x0 < cb['x'] - 2 or y0 < cb['y'] - 2 or x1 > cb['x'] + cb['w'] + 2 or y1 > cb['y'] + cb['h'] + 2:
                    hit('text_clipped', tgt, t, e)
            if e.get('overflowX'):
                hit('text_overflow', tgt, t, e)
            if e.get('fontSize', 0) >= v['min_font_px_safe'] and not scenery:
                if y1 > sz['bottom'] or y0 < sz['top'] or x0 < sz['left'] or (x1 > sz['right'] and y1 > sz['right_col_from_y']):
                    hit('unsafe_zone', tgt, t, e)
            # contrast
            if e.get('fontSize', 0) >= v['contrast_min_font'] and tb['w'] > 4 and tb['h'] > 4 and e['opacity'] >= 0.9:
                if t not in bg_cache:
                    p = os.path.join(probe_dir, f'b_{t:.2f}.jpg')
                    bg_cache[t] = np.asarray(Image.open(p).convert('RGB')) if os.path.exists(p) else None
                bg = bg_cache[t]
                if bg is not None:
                    xs, ys = max(0, x0), max(0, y0); xe, ye = min(W, x1), min(H, y1)
                    if xe > xs and ye > ys:
                        reg = bg[ys:ye, xs:xe].reshape(-1, 3).astype(float)
                        r, g, b, a = parse_rgb(e['color'])
                        tl_ = lum((r, g, b))
                        bgl = np.array([lum(tuple(px)) for px in reg[:: max(1, len(reg) // 400)]])
                        # worst-case 75th/25th percentile background against text
                        cr = min(contrast(tl_, float(np.percentile(bgl, 75))), contrast(tl_, float(np.percentile(bgl, 25))))
                        if e.get('strokeW', 0) >= 3 and e.get('strokeColor'):
                            sr_, sg_, sb_, _ = parse_rgb(e['strokeColor'])
                            cr = max(cr, contrast(tl_, lum((sr_, sg_, sb_))))
                        lim = v['contrast_min_shadow'] if e.get('shadow') else v['contrast_min']
                        if cr < lim:
                            hit('low_contrast', tgt, t, dict(e, contrast=round(cr, 2), textLum=tl_))
        # overlaps between different text groups
        groups: dict[str, list] = {}; gmeta: dict[str, tuple] = {}
        for e in texts:
            if e.get('inChar') or e.get('fontSize', 0) < v['overlap_min_font']:
                continue
            k = e.get('group') or e['path']
            groups.setdefault(k, []).append(e['textBox'])
            sc0, op0 = gmeta.get(k, (True, 0.0)); gmeta[k] = (sc0 and bool(e.get('inScene')), max(op0, e['opacity'] if e.get('hasBg') else 0.0))
        gb = {k: (min(b['x'] for b in bs), min(b['y'] for b in bs), max(b['x'] + b['w'] for b in bs), max(b['y'] + b['h'] for b in bs)) for k, bs in groups.items()}
        ks = list(gb)
        for i in range(len(ks)):
            for j in range(i + 1, len(ks)):
                a, b = gb[ks[i]], gb[ks[j]]
                (si, oi), (sj, oj) = gmeta[ks[i]], gmeta[ks[j]]
                if (si and not sj and oj >= 0.9) or (sj and not si and oi >= 0.9):
                    continue  # an opaque overlay covering background scenery text is fine
                ix = max(0, min(a[2], b[2]) - max(a[0], b[0])); iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
                small = min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1])) or 1
                if ix * iy / small > v['overlap_frac']:
                    hit('text_overlap', ' & '.join(sorted([ks[i], ks[j]])), t, {'text': ' & '.join(sorted([ks[i], ks[j]])), 'box': {'x': max(a[0], b[0]), 'y': max(a[1], b[1]), 'w': ix, 'h': iy}})
        # characters clipped off-screen
        for e in s['els']:
            if e['kind'] != 'character' or e['opacity'] < 0.5:
                continue
            bx = e['box']; area = bx['w'] * bx['h'] or 1
            vis = max(0, min(W, bx['x'] + bx['w']) - max(0, bx['x'])) * max(0, min(H, bx['y'] + bx['h']) - max(0, bx['y']))
            frac = 1 - vis / area
            if v['char_clip_frac'] < frac < 0.97:
                hit('character_clipped', e['id'] or e['path'], t, dict(e, clipped=round(frac, 2)))
        # caption vs timeline
        if tl:
            cap_txt = ' '.join(e['text'] for e in s['els'] if e['kind'] == 'text' and (e.get('group') == v['caption_group']) and e['opacity'] >= 0.3)
            cur = [l for l in tl['lines'] if l['start'] + 0.15 <= t <= l['end'] - 0.15]
            if cur and not cap_txt:
                hit('caption_missing', cur[0]['id'], t, {'line': cur[0]})
            elif cur and cap_txt:
                cw = set(norm_roman(cap_txt).split())
                lw = set(norm_roman(cur[0]['caption']).split())
                if cw and not (cw & lw):
                    hit('caption_mismatch', cur[0]['id'], t, {'line': cur[0], 'shown': cap_txt})
            if not cur and cap_txt and not any(l['start'] - 0.6 <= t <= l['end'] + v['caption_linger_s'] for l in tl['lines']):
                hit('caption_stale', 'caption', t, {'shown': cap_txt})

    msgs = {
        'text_offscreen': ('error', 'Text runs off the 1080×1920 frame'),
        'text_clipped': ('error', 'Text is cut off by its container'),
        'text_overflow': ('error', 'Text overflows its box'),
        'unsafe_zone': ('warn', 'Text sits under the Reels/Shorts UI (unsafe zone)'),
        'low_contrast': ('warn', 'Low contrast text, hard to read'),
        'text_overlap': ('warn', 'Two text blocks overlap'),
        'character_clipped': ('warn', 'Character partly off-screen'),
        'caption_missing': ('error', 'Voice line has no caption on screen'),
        'caption_mismatch': ('error', 'Caption on screen does not match the voice line'),
        'caption_stale': ('warn', 'Caption stays on screen after the line ended'),
    }
    for (code, tgt), lst in hits.items():
        ts = [t for t, _ in lst]
        rr = [(a, b) for a, b in runs(ts, step) if b - a + step >= persist or code in ('text_overflow', 'text_clipped', 'caption_mismatch')]
        if not rr:
            continue
        more = '' if len(rr) == 1 else f' ({len(rr)}× — also at ' + ', '.join(fmt_t(a) for a, _ in rr[1:6]) + (' …' if len(rr) > 6 else '') + ')'
        for a, b in rr[:1]:
            sev, what = msgs[code]
            info = next(i for t, i in lst if t == a)
            box = info.get('textBox') or info.get('box')
            det = info.get('fullText') or info.get('text') or ''
            fix: dict = {'type': 'manual'}
            if code in ('text_offscreen', 'text_clipped', 'text_overflow'):
                fix = shrink_fix(info, code)
            elif code == 'unsafe_zone':
                fix = move_fix(info)
            elif code == 'low_contrast':
                det = f'contrast {info["contrast"]}:1 — "{det[:60]}"'
                fix = {'type': 'auto-css', 'rule': 'outline', 'group': info.get('group')} if info.get('group') and not info.get('inScene') and not info.get('hasBg') and info.get('textLum', 0) > 0.35 else {'type': 'manual', 'hint': 'darker text or a solid label behind it'}
            elif code == 'character_clipped':
                det = f'{int(info["clipped"] * 100)}% outside the frame'
            elif code in ('caption_missing', 'caption_mismatch'):
                det = info['line']['caption'] + (f' | shown: {info.get("shown", "")}' if info.get('shown') else '')
                fix = {'type': 'manual', 'hint': 'caption timing must come from timeline.json'}
            elif code == 'caption_stale':
                det = info.get('shown', '')
            out.append(Issue('visual' if not code.startswith('caption') else 'sync', sev, code, what + more, t=a, t_end=b + step, detail=det, fix=fix, box=box, target=tgt))
    seen: set = set(); ded = []
    for i in out:
        k = (i.code, i.target, i.t)
        if k not in seen:
            seen.add(k); ded.append(i)
    return ded


def shrink_fix(e: dict, code: str) -> dict:
    g = e.get('group')
    if not g:
        return {'type': 'manual', 'hint': 'give the text element an id so it can be auto-fixed'}
    tb = e['textBox']; W = 1080
    avail = e['clipBox']['w'] - 40 if (code == 'text_clipped' and e.get('clipBox')) else (e['box']['w'] if code == 'text_overflow' else W - 120)
    ratio = max(0.55, min(0.95, avail / max(1, tb['w']) * 0.96))
    return {'type': 'auto-css', 'rule': 'font', 'group': g, 'font_px': int(e['fontSize'] * ratio), 'cur_px': e['fontSize']}


def move_fix(e: dict) -> dict:
    g = e.get('group'); sz = CFG['visual']['safe_zone']; tb = e['textBox']
    if not g or e.get('groupPos') != 'absolute':
        return {'type': 'manual', 'hint': 'move inside the safe zone'}
    dy = 0
    if tb['y'] + tb['h'] > sz['bottom']:
        dy = sz['bottom'] - (tb['y'] + tb['h']) - 10
    elif tb['y'] < sz['top']:
        dy = sz['top'] - tb['y'] + 10
    if dy == 0:
        return {'type': 'manual', 'hint': 'keep text out of the right-side button column'}
    return {'type': 'auto-css', 'rule': 'shift', 'group': g, 'dy': int(dy)}


# ----------------------------------------------------------------------------- VISUAL QA (frames)
def probe_video(video: str) -> dict:
    r = sh(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,sample_rate', '-show_entries', 'format=duration', '-of', 'json', video])
    return json.loads(r.stdout)


def frame_qa(video: str, tl: Optional[dict], workdir: str) -> tuple[list[Issue], float]:
    import numpy as np
    v = CFG['visual']; out: list[Issue] = []
    info = probe_video(video)
    D = float(info['format']['duration'])
    vs = next((s for s in info['streams'] if s['codec_type'] == 'video'), None)
    if not vs:
        return [Issue('visual', 'error', 'no_video', 'No video stream')], D
    if (vs['width'], vs['height']) != (1080, 1920):
        out.append(Issue('visual', 'error', 'bad_size', f'Video is {vs["width"]}×{vs["height"]}, expected 1080×1920', fix={'type': 'manual'}))
    if not any(s['codec_type'] == 'audio' for s in info['streams']):
        out.append(Issue('audio', 'error', 'no_audio', 'Video has no audio track', fix={'type': 'manual'}))
    fps = 4; w, h = 135, 240
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'fps={fps},scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)
    bad: dict[str, list[float]] = {'blank': [], 'black': []}
    for i, f in enumerate(fr):
        t = i / fps
        if f.mean() < v['black_mean']:
            bad['black'].append(t)
        elif f.std() < v['blank_std']:
            bad['blank'].append(t)
    for k, ts in bad.items():
        for a, b in runs(ts, 1 / fps):
            if b - a >= 0.2 and not (a > D - 0.3):
                out.append(Issue('visual', 'error', f'{k}_frame', f'{"Black" if k == "black" else "Blank/empty"} frames', t=a, t_end=b + 1 / fps, fix={'type': 'manual'}))
    # frozen / static shots (retention): consecutive near-identical frames
    diffs = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2)) if len(fr) > 1 else np.array([])
    still = [i / fps for i, d in enumerate(diffs) if d < v['freeze_diff']]
    for a, b in runs(still, 1 / fps):
        if b - a >= v['max_static_s']:
            out.append(Issue('visual', 'warn', 'static_shot', f'Nothing moves for {b - a:.1f}s (viewers swipe)', t=a, t_end=b, fix={'type': 'manual', 'hint': 'add camera drift, character idle motion or a cut'}))
    # long shot without a cut — informational pacing metric
    cuts = [i / fps for i, d in enumerate(diffs) if d > v['cut_diff']]
    gaps = np.diff([0.0] + cuts + [D]) if D else []
    if len(gaps) and max(gaps) > v['max_shot_s']:
        i = int(np.argmax(gaps)); a = ([0.0] + cuts)[i]
        out.append(Issue('visual', 'info', 'long_shot', f'Longest stretch without a hard cut: {max(gaps):.1f}s', t=a, t_end=a + max(gaps)))
    return out, D


# ----------------------------------------------------------------------------- AUDIO QA
def audio_qa(video: str, tl: Optional[dict], comp: Optional[str], do_asr: bool, workdir: str) -> list[Issue]:
    import numpy as np, soundfile as sf
    a_ = CFG['audio']; out: list[Issue] = []
    wav = os.path.join(workdir, 'mix_48k.wav')
    sh(['ffmpeg', '-y', '-v', 'error', '-i', video, '-vn', '-ac', '2', '-ar', '48000', wav])
    if not os.path.exists(wav):
        return [Issue('audio', 'error', 'no_audio', 'Could not decode audio')]
    st = sh(['ffmpeg', '-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', st)[-1]); TP = float(re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', st)[-1])
    LRA = float(re.findall(r'LRA:\s+(-?[\d.]+) LU', st)[-1])
    if abs(I - a_['target_lufs']) > a_['lufs_tol']:
        out.append(Issue('audio', 'warn' if abs(I - a_['target_lufs']) < 3 else 'error', 'loudness', f'Loudness {I:.1f} LUFS (target {a_["target_lufs"]} ±{a_["lufs_tol"]})', fix={'type': 'auto-audio'}))
    if TP > a_['max_true_peak']:
        out.append(Issue('audio', 'warn', 'true_peak', f'True peak {TP:.1f} dBTP (max {a_["max_true_peak"]})', fix={'type': 'auto-audio'}))
    x, sr = sf.read(wav, dtype='float32'); mono = x.mean(1)
    clip = int((np.abs(x) >= 0.999).sum())
    if clip > a_['max_clipped_samples']:
        out.append(Issue('audio', 'error', 'clipping', f'{clip} clipped samples', fix={'type': 'auto-audio'}))
    # dead air (no bed) — 100 ms RMS windows
    hop = sr // 10
    rms = np.array([np.sqrt(np.mean(mono[i:i + hop] ** 2)) + 1e-9 for i in range(0, len(mono) - hop, hop)])
    db = 20 * np.log10(rms)
    D = len(mono) / sr
    sil = [i / 10 for i, d in enumerate(db) if d < a_['silence_db'] and 0.3 < i / 10 < D - 0.8]
    for a, b in runs(sil, 0.1):
        if b - a >= a_['max_silence_s']:
            out.append(Issue('audio', 'error', 'dead_air', f'Dead air {b - a + 0.1:.1f}s (no music bed)', t=a, t_end=b + 0.1, fix={'type': 'manual', 'hint': 'keep BGM bed under the whole video'}))
    lines = tl['lines'] if tl else []
    if lines:
        def mask(intervals: list[tuple[float, float]]) -> np.ndarray:
            m = np.zeros(len(db), bool)
            for s0, s1 in intervals:
                m[int(s0 * 10): int(s1 * 10)] = True
            return m
        vm = mask([(l['start'] + 0.1, l['end'] - 0.1) for l in lines])
        gm = ~mask([(l['start'] - 0.25, l['end'] + 0.35) for l in lines]); gm[: 4] = False; gm[int((D - 1) * 10):] = False
        if vm.any() and gm.sum() > 5:
            vdb = float(np.percentile(db[vm], 60)); gdb = float(np.median(db[gm]))
            diff = vdb - gdb
            if diff < a_['min_voice_over_bed_db']:
                out.append(Issue('audio', 'warn', 'bed_too_loud', f'Music/SFX between lines is only {diff:.1f} dB below the voice — may mask speech', fix={'type': 'manual', 'hint': 'duck music 3–6 dB'}))
            elif diff > a_['max_voice_over_bed_db']:
                out.append(Issue('audio', 'warn', 'bed_too_quiet', f'Gaps are {diff:.1f} dB below the voice — feels empty', fix={'type': 'manual', 'hint': 'raise BGM bed'}))
        lv = []
        for l in lines:
            seg = mono[int((l['start'] + 0.05) * sr): int((l['end'] - 0.05) * sr)]
            if len(seg) > sr // 5:
                lv.append((l, 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)))
        if lv:
            med = float(np.median([d for _, d in lv]))
            for l, d in lv:
                if d < med - a_['line_level_tol_db']:
                    out.append(Issue('audio', 'warn', 'quiet_line', f'Line is {med - d:.1f} dB quieter than the rest', t=l['start'], t_end=l['end'], detail=l['caption'], fix={'type': 'manual', 'hint': 'raise this line\'s gain'}, target=l['id']))
                elif d > med + a_['line_level_tol_db']:
                    out.append(Issue('audio', 'warn', 'loud_line', f'Line is {d - med:.1f} dB louder than the rest', t=l['start'], t_end=l['end'], detail=l['caption'], fix={'type': 'manual'}, target=l['id']))
        out += sync_qa(mono, sr, lines, comp)
        out += voice_gap_qa(lines, comp)
        out += sfx_qa(tl, comp)
        if do_asr:
            out += asr_qa(mono, sr, lines, comp, workdir)
    return out


def _voice_wav(comp: Optional[str], lid: str) -> Optional[str]:
    if not comp:
        return None
    p = os.path.join(comp, 'voice', lid + '.wav')
    return p if os.path.exists(p) else None


def sync_qa(mono, sr: int, lines: list[dict], comp: Optional[str]) -> list[Issue]:
    """Cross-correlate each per-line voice clip with the final mix to measure voice-vs-timeline drift."""
    import numpy as np, soundfile as sf
    from scipy.signal import fftconvolve, resample_poly
    out: list[Issue] = []; tol = CFG['audio']['max_sync_offset_s']
    for l in lines:
        p = _voice_wav(comp, l['id'])
        if not p:
            continue
        a, vsr = sf.read(p, dtype='float32')
        if a.ndim > 1:
            a = a.mean(1)
        if vsr != sr:
            g = math.gcd(vsr, sr); a = resample_poly(a, sr // g, vsr // g).astype(np.float32)
        nz = np.where(np.abs(a) > 0.02)[0]
        if not len(nz):
            continue
        onset = nz[0] / sr
        clipv = a[nz[0]: nz[0] + int(2.0 * sr)]
        w0 = max(0, int((l['start'] - 1.0) * sr)); w1 = min(len(mono), int((l['start'] + 1.0) * sr) + len(clipv))
        win = mono[w0:w1]
        if len(win) <= len(clipv):
            continue
        cc = fftconvolve(win, clipv[::-1], mode='valid')
        e = np.sqrt(fftconvolve(win ** 2, np.ones(len(clipv)), mode='valid') + 1e-9)
        k = int(np.argmax(cc / e)); conf = float((cc / e)[k] / (np.linalg.norm(clipv) + 1e-9))
        heard = (w0 + k) / sr
        off = heard - l['start']
        if conf > 0.35 and abs(off) > tol:
            out.append(Issue('sync', 'error' if abs(off) > 0.3 else 'warn', 'voice_drift', f'Voice is {off * 1000:+.0f} ms off its caption timing', t=l['start'], detail=l['caption'], fix={'type': 'manual', 'hint': 'rebuild timeline/mix from the same voice files'}, target=l['id']))
    return out


def voice_gap_qa(lines: list[dict], comp: Optional[str]) -> list[Issue]:
    """Dead air INSIDE a line (user, 28-29 Nov: 'why is this gap still coming in voice')."""
    import numpy as np, soundfile as sf
    a_ = CFG['audio']; out: list[Issue] = []
    for l in lines:
        p = _voice_wav(comp, l['id'])
        if not p:
            continue
        a, sr = sf.read(p, dtype='float32')
        a = a.mean(1) if a.ndim > 1 else a
        w = max(1, int(sr * .02))
        n = len(a) // w
        if n < 5:
            continue
        rms = np.sqrt((a[:n * w].reshape(n, w) ** 2).mean(1))
        quiet = rms < a_['gap_threshold'] * max(1.0, float(np.percentile(rms, 95)) / .25)
        speech = np.where(~quiet)[0]
        if len(speech) < 2:
            continue
        inner = quiet[speech[0]: speech[-1] + 1]
        best = run = 0
        for q in inner:
            run = run + 1 if q else 0; best = max(best, run)
        gap = best * .02
        if gap > a_['max_inner_gap_s']:
            out.append(Issue('audio', 'warn', 'gap_in_line', f'{gap:.2f}s gap inside the line (max {a_["max_inner_gap_s"]}s)', t=l['start'], t_end=l['end'],
                             detail=l['caption'], fix={'type': 'regen-voice', 'line': l['id']}, target=l['id']))
    return out


def sfx_qa(tl: dict, comp: Optional[str]) -> list[Issue]:
    """SFX land on their beat, are audible, don't bury the voice, and don't pile up (user, 29 Nov: QA must judge SFX)."""
    import numpy as np, soundfile as sf
    s_ = CFG['sfx']; out: list[Issue] = []
    if not comp or not os.path.exists(os.path.join(comp, 'cues.json')):
        return [Issue('audio', 'warn', 'sfx_none', 'No SFX cue sheet (cues.json): the video has no sound design', fix={'type': 'manual'})]
    cues = json.load(open(os.path.join(comp, 'cues.json')))
    beats = json.load(open(os.path.join(comp, 'beats.json'))) if os.path.exists(os.path.join(comp, 'beats.json')) else []
    beats = beats.get('beats', beats) if isinstance(beats, dict) else beats
    acc = [c for c in cues if c.get('register') != 'bed']
    for b in beats:
        if b.get('sfx') and not any(c['id'] == b['sfx'] and abs(c['t'] - b['t']) <= s_['max_offset_s'] for c in cues):
            out.append(Issue('audio', 'warn', 'sfx_missing', f'SFX "{b["sfx"]}" asked for at {fmt_t(b["t"])} is not in the mix', t=b['t'], fix={'type': 'manual'}, target='sfx' + str(b['t'])))
        elif b.get('beat') in s_['accent_beats'] and not any(abs(c['t'] - b['t']) <= s_['accent_window_s'] for c in cues):
            out.append(Issue('audio', 'warn', 'sfx_no_accent', f'No sound accent on the {b["beat"]} beat', t=b['t'], fix={'type': 'manual', 'hint': 'add a whoosh/ping/riser cue'}, target='acc' + str(b['t'])))
    # levels relative to the voice, using the same gains as the kit mix (voice x1.4, fx x.5)
    nar = os.path.join(comp, 'narration_fx.wav') if os.path.exists(os.path.join(comp, 'narration_fx.wav')) else os.path.join(comp, 'narration.wav')
    if os.path.exists(nar):
        v, sr = sf.read(nar, dtype='float32'); v = (v.mean(1) if v.ndim > 1 else v) * s_['voice_gain']
        spoken = [(l['start'], l['end']) for l in tl['lines']]
        vseg = np.concatenate([v[int(a * sr): int(b * sr)] for a, b in spoken if int(b * sr) <= len(v)] or [v])
        vdb = 20 * np.log10(np.sqrt(np.mean(vseg ** 2)) + 1e-9)
        for c in acc:
            f = c.get('file')
            if not f or not os.path.exists(f):
                continue
            a, csr = sf.read(f, dtype='float32'); a = (a.mean(1) if a.ndim > 1 else a) * float(c.get('gain', .3)) * s_['fx_gain']
            if not len(a):
                continue
            w = max(1, int(csr * .05)); n = max(1, len(a) // w)
            peak_rms = float(np.sqrt((a[:n * w].reshape(n, w) ** 2).mean(1)).max()) if len(a) >= w else float(np.sqrt(np.mean(a ** 2)))
            cdb = 20 * np.log10(peak_rms + 1e-9) - vdb
            over_voice = any(a0 - .05 <= c['t'] <= b0 for a0, b0 in spoken)
            if cdb < s_['min_rel_db']:
                out.append(Issue('audio', 'warn', 'sfx_inaudible', f'SFX "{c["id"]}" is {-cdb:.0f} dB under the voice: nobody will hear it', t=c['t'], fix={'type': 'manual', 'hint': 'raise its gain'}, target='lvl' + str(c['t'])))
            elif over_voice and cdb > s_['max_rel_db_over_voice']:
                out.append(Issue('audio', 'warn', 'sfx_masks_voice', f'SFX "{c["id"]}" is {cdb:+.0f} dB vs the voice while someone talks', t=c['t'], fix={'type': 'manual', 'hint': 'lower it or move it into a gap'}, target='lvl' + str(c['t'])))
    ts = sorted(c['t'] for c in acc)
    for i in range(len(ts) - 2):
        if ts[i + 2] - ts[i] < s_['clutter_window_s']:
            out.append(Issue('audio', 'warn', 'sfx_clutter', f'3 SFX within {s_["clutter_window_s"]}s', t=ts[i], fix={'type': 'manual'}, target='clut' + str(ts[i])))
            break
    beds = sorted((c['t'], c['t'] + float(c.get('duration', 0))) for c in cues if c.get('register') == 'bed')
    for (a0, a1), (b0, _) in zip(beds, beds[1:]):
        if b0 < a1 - .2:
            out.append(Issue('audio', 'warn', 'bed_overlap', 'Two SFX beds play at once', t=b0, fix={'type': 'manual'}, target='bed' + str(b0)))
    return out


SIGNOFF_CHECKS = ('faces_whole', 'speaker_on_screen', 'staging_makes_sense', 'voice_clear', 'captions_readable', 'new_toon_cast')


def signoff_qa(run: Optional[str]) -> list[Issue]:
    """The watch-through sign-off (qa/signoff.json) counts in the score: QA alone can't see a missing head or an empty stage."""
    p = os.path.join(run, 'qa', 'signoff.json') if run else ''
    if not p or not os.path.exists(p):
        return [Issue('visual', 'info', 'signoff_pending', 'Watch-through sign-off not written yet (qa/signoff.json); required before posting')]
    checks = json.load(open(p)).get('checks', {})
    return [Issue('visual', 'error', 'signoff_' + k, f'Watch-through check failed: {k.replace("_", " ")}', fix={'type': 'manual'}, target='signoff:' + k)
            for k in SIGNOFF_CHECKS if checks.get(k) is not True]


_WHISPER = None
_ASR_CACHE: dict = {}


def _phon(s: str) -> str:
    from indic_transliteration import sanscript
    if re.search(r'[\u0900-\u097F]', s):
        s = re.sub(r'[\u093C]', '', s)  # nukta
        s = sanscript.transliterate(s, sanscript.DEVANAGARI, sanscript.HK)
    for a, b in CFG['audio']['phon_map']:
        s = s.replace(a, b)
    s = s.lower()
    for a, b in CFG['audio']['phon_map']:
        s = s.replace(a, b)
    s = re.sub(r'[^a-z]', '', s)
    s = re.sub(r'(.)\1+', r'\1', s)
    return re.sub(r'[aeiouh]', '', s)


def asr_qa(mono, sr: int, lines: list[dict], comp: Optional[str], workdir: str) -> list[Issue]:
    import numpy as np, soundfile as sf
    from scipy.signal import resample_poly
    from rapidfuzz import fuzz
    global _WHISPER
    a_ = CFG['audio']; out: list[Issue] = []; rows = []
    try:
        if _WHISPER is None:
            from faster_whisper import WhisperModel
            _WHISPER = WhisperModel(a_['asr_model'], device='cpu', compute_type='int8')
    except Exception as e:  # model unavailable -> skip, never fail the whole QA
        return [Issue('audio', 'info', 'asr_skipped', 'Pronunciation check skipped (ASR model unavailable)', detail=str(e)[:200])]
    for l in lines:
        p = _voice_wav(comp, l['id'])
        if p:
            a, vsr = sf.read(p, dtype='float32')
            if a.ndim > 1:
                a = a.mean(1)
        else:
            a, vsr = mono[int(l['start'] * sr): int(l['end'] * sr)], sr
        g = math.gcd(int(vsr), 16000); a16 = resample_poly(a, 16000 // g, int(vsr) // g).astype(np.float32)
        ck = (p or f'mix:{l["start"]}:{l["end"]}:{len(mono)}', l['id'])
        if ck not in _ASR_CACHE:
            segs, _ = _WHISPER.transcribe(a16, language='hi', beam_size=3, vad_filter=False, condition_on_previous_text=False)
            _ASR_CACHE[ck] = ' '.join(s.text for s in segs).strip()
        hyp = _ASR_CACHE[ck]
        ref = l.get('voice') or l['caption']
        sc = fuzz.ratio(_phon(ref), _phon(hyp)) / 100
        hp = _phon(hyp)
        missing = [w for w in re.findall(r'[\w\u0900-\u097F]+', ref) if len(_phon(w)) >= 3 and fuzz.partial_ratio(_phon(w), hp) < a_['asr_word_min']]
        rows.append({'id': l['id'], 'ref': ref, 'heard': hyp, 'score': round(sc, 2), 'missing_words': missing})
        if missing and sc >= a_['asr_min_score']:
            out.append(Issue('audio', 'warn', 'word_unclear', f'Word(s) not heard clearly: {", ".join(missing)}', t=l['start'], t_end=l['end'],
                             detail=f'script: {ref} | heard: {hyp}', fix={'type': 'regen-voice', 'line': l['id']}, target=l['id']))
        if sc < a_['asr_min_score']:
            out.append(Issue('audio', 'error' if sc < a_['asr_bad_score'] else 'warn', 'mispronounced', f'Voice may not say the script clearly (match {sc:.0%})', t=l['start'], t_end=l['end'],
                             detail=f'script: {ref} | heard: {hyp}', fix={'type': 'regen-voice', 'line': l['id']}, target=l['id']))
    json.dump(rows, open(os.path.join(workdir, 'asr.json'), 'w'), ensure_ascii=False, indent=1)
    return out


# ----------------------------------------------------------------------------- vision-review pack
def frame_at(video: str, t: float, path: str) -> None:
    sh(['ffmpeg', '-y', '-v', 'error', '-ss', f'{t:.2f}', '-i', video, '-frames:v', '1', '-q:v', '3', path])


def build_sheets(video: str, tl: Optional[dict], issues: list[Issue], out: str) -> dict:
    """Key-frame sheets for the reviewer (Claude vision in the video thread) + flagged-frame sheet with boxes."""
    from PIL import Image, ImageDraw, ImageFont
    fd = os.path.join(out, 'frames'); os.makedirs(fd, exist_ok=True)
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
        small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17)
    except OSError:
        font = small = ImageFont.load_default()
    def tile(t: float, label: str, sub: str, boxes: list[dict]) -> Image.Image:
        p = os.path.join(fd, f'v_{t:.2f}.jpg')
        if not os.path.exists(p):
            frame_at(video, t, p)
        im = Image.open(p).convert('RGB') if os.path.exists(p) else Image.new('RGB', (1080, 1920))
        d = ImageDraw.Draw(im)
        for b in boxes:
            d.rectangle([b['x'], b['y'], b['x'] + b['w'], b['y'] + b['h']], outline=(255, 30, 60), width=8)
        sz = CFG['visual']['safe_zone']
        d.rectangle([sz['left'], sz['top'], sz['right'], sz['bottom']], outline=(0, 220, 255), width=3)
        im = im.resize((360, 640))
        canvas = Image.new('RGB', (360, 640 + 96), (20, 18, 30)); canvas.paste(im, (0, 0))
        d = ImageDraw.Draw(canvas); d.text((8, 646), label[:30], fill=(255, 220, 120), font=font)
        y = 674
        for k in range(0, min(len(sub), 105), 35):
            d.text((8, y), sub[k:k + 35], fill=(230, 230, 240), font=small); y += 20
        return canvas
    def grid(tiles: list[Image.Image], path: str, cols: int = 5) -> None:
        if not tiles:
            return
        rows_ = math.ceil(len(tiles) / cols)
        g = Image.new('RGB', (cols * 360, rows_ * 736), (10, 10, 14))
        for i, t in enumerate(tiles):
            g.paste(t, ((i % cols) * 360, (i // cols) * 736))
        g.save(path, quality=85)
    sheets: dict[str, Any] = {'key': [], 'flagged': None}
    if tl:
        tiles = [tile((l['start'] + l['end']) / 2, f'{fmt_t((l["start"] + l["end"]) / 2)} {l.get("who", "").upper()}', l.get('scene') or l['caption'], []) for l in tl['lines']]
        for k in range(0, len(tiles), 10):
            p = os.path.join(out, f'review_keyframes_{k // 10 + 1}.jpg'); grid(tiles[k:k + 10], p); sheets['key'].append(p)
    fl = [i for i in issues if i.t is not None and i.stage in ('visual', 'sync') and i.severity in ('error', 'warn')]
    seen: set = set(); ft = []
    for i in fl:
        k = round(i.t, 1)
        if k in seen or len(ft) >= 15:
            continue
        seen.add(k); ft.append(tile(min(i.t + 0.05, (i.t_end or i.t + 0.1) - 0.05), f'{fmt_t(i.t)} {i.code}', i.what, [i.box] if i.box else []))
    if ft:
        p = os.path.join(out, 'qa_flagged_frames.jpg'); grid(ft, p); sheets['flagged'] = p
    return sheets


REVIEW_PROMPT = """# Vision + script review (done by the Claude running the video thread)

Open each image below with the Read tool, then write `review.json` next to this file and re-run
`jack_qa.py check ... --review review.json` (or `loop`) so the findings join the report.

Key-frame sheets (one tile per voice line, mid-line; label = time + speaker; text under the tile = planned scene):
{sheets}

Check every tile against its planned scene and against the brand rules:
1. Semantic match: does the frame show what the scene needs? (e.g. a metro needs passengers; "dark tunnel" must be dark;
   Bit must be inside the machine; Harsh in the real world). Flag missing props/people, wrong setting, wrong mood.
2. Characters: Bit/Harsh on model (no broken limbs, missing face, wrong expression for the line), not cut by the frame.
3. Text: readable at phone size, no typos, Hinglish captions match the voice, no overlaps, nothing under the Reels UI.
4. Empty/boring frames: large empty areas, nothing happening, placeholder shapes, debug text.
5. Brand: no rangmanchai.com, follow handle is @thetechnologyfiction, palette consistent.

Script (all lines, in order):
{script}

Check the script for: natural Hinglish (no bookish/translated Hindi), hook strength in the first 2 s,
story format (Harsh moment → doubt → Bit "kabhi socha hai?" → visual adventure → takeaway → CTA),
factual accuracy of every claim (verify; cite a source URL for numbers/records), one useful takeaway.

review.json format — a list of issues (empty list = all good):
[{{"stage": "visual|script", "severity": "error|warn|info", "code": "semantic_mismatch|character_off_model|typo|boring_frame|hinglish|hook|fact|other",
   "t": 12.3, "what": "short problem", "detail": "what exactly", "fix": {{"type": "rewrite|manual", "hint": "how to fix"}}}}]
"""


# ----------------------------------------------------------------------------- report
SEV_W = {'error': 12, 'warn': 3, 'info': 0}


def score(issues: list[Issue]) -> int:
    return max(0, 100 - sum(SEV_W[i.severity] for i in issues))


def min_score() -> int:
    # production bar (user, 2026-11-28): only videos scoring 75+ with zero errors go to production
    return int(CFG.get('release', {}).get('min_score', 75))


def verdict(issues: list[Issue]) -> str:
    if any(i.severity == 'error' for i in issues):
        return 'FAIL'
    return 'PASS' if score(issues) >= min_score() else 'FAIL'


def write_report(out: str, meta: dict, issues: list[Issue], history: list[dict], sheets: dict) -> str:
    errs = [i for i in issues if i.severity == 'error']; warns = [i for i in issues if i.severity == 'warn']
    status = verdict(issues)
    json.dump({'meta': meta, 'status': status, 'score': score(issues), 'history': history,
               'issues': [asdict(i) for i in issues], 'sheets': sheets}, open(os.path.join(out, 'qa_report.json'), 'w'), ensure_ascii=False, indent=1)
    L = [f'# QA report — {meta.get("name", "")}', '',
         f'**{status}** · score {score(issues)}/100 (production bar {min_score()}+) · {len(errs)} errors · {len(warns)} warnings · {meta.get("duration", 0):.1f}s', '',
         *([f'Score is below the production bar of {min_score()}. Fix warnings until the score reaches {min_score()}+ before this goes to the user as final.', ''] if not errs and score(issues) < min_score() else []),
         f'Video: `{meta.get("video")}`  ', f'Checked: {meta.get("when")} · iterations: {len(history)}', '']
    if history:
        L += ['## Self-correction loop', '', '| Iter | Errors | Warnings | Score | Fixes applied |', '|---|---|---|---|---|']
        for h in history:
            L.append(f'| {h["iter"]} | {h["errors"]} | {h["warnings"]} | {h["score"]} | {"; ".join(h["fixes"]) or "—"} |')
        L.append('')
    for stage, title in (('script', 'Script'), ('visual', 'Visuals'), ('sync', 'Caption / voice sync'), ('audio', 'Audio')):
        items = [i for i in issues if i.stage == stage]
        L += [f'## {title}', '']
        if not items:
            L += ['No issues found.', '']; continue
        L += ['| Sev | Time | Problem | Detail | Fix |', '|---|---|---|---|---|']
        for i in sorted(items, key=lambda i: ({'error': 0, 'warn': 1, 'info': 2}[i.severity], i.t or 0)):
            tt = fmt_t(i.t) + (f'–{fmt_t(i.t_end)}' if i.t_end else '')
            fx = i.fix.get('type', '') + (': ' + i.fix['hint'] if i.fix.get('hint') else '')
            d = (i.detail or '').replace('|', '/').replace('\n', ' ')[:180]
            L.append(f'| {"🔴" if i.severity == "error" else "🟡" if i.severity == "warn" else "⚪"} | {tt} | {i.what} | {d} | {fx} |')
        L.append('')
    if meta.get('audio_stats'):
        L += ['## Audio stats', '', '```', meta['audio_stats'], '```', '']
    L += ['## Files', ''] + [f'- `{p}`' for p in sheets.get('key', [])] + ([f'- `{sheets["flagged"]}` (flagged frames, red = problem, cyan = safe zone)'] if sheets.get('flagged') else [])
    p = os.path.join(out, 'qa_report.md'); open(p, 'w').write('\n'.join(L) + '\n')
    return p


# ----------------------------------------------------------------------------- fixes
def build_css(fixes: list[dict]) -> str:
    rules = []
    for f in fixes:
        g = f['group']
        if f['rule'] == 'font':
            rules.append(f'#{g}, #{g} *{{font-size:{f["font_px"]}px !important}}')
        elif f['rule'] == 'shift':
            rules.append(f'#{g}{{translate:0 {f["dy"]}px}}')
        elif f['rule'] == 'outline':
            rules.append(f'#{g}, #{g} *{{-webkit-text-stroke:5px rgba(30,22,60,.92);paint-order:stroke fill;text-shadow:0 5px 0 rgba(30,22,60,.9),0 0 24px rgba(0,0,0,.45) !important}}')
    return '\n'.join(rules) + '\n'


def merge_fixes(old: list[dict], new: list[dict]) -> list[dict]:
    by = {(f['group'], f['rule']): f for f in old}
    for f in new:
        k = (f['group'], f['rule'])
        if k in by and f['rule'] == 'font':
            by[k] = dict(f, font_px=min(by[k]['font_px'], f['font_px']))
        elif k in by and f['rule'] == 'shift':
            by[k] = dict(f, dy=by[k]['dy'] + f['dy'])
        else:
            by[k] = f
    return list(by.values())


def fix_audio(video: str, out_path: str) -> str:
    a_ = CFG['audio']
    first = sh(['ffmpeg', '-hide_banner', '-i', video, '-af', f'loudnorm=I={a_["target_lufs"]}:TP={a_["max_true_peak"] - 0.5}:LRA=11:print_format=json', '-f', 'null', '-']).stderr
    m = json.loads(first[first.rfind('{'):first.rfind('}') + 1])
    af = (f'loudnorm=I={a_["target_lufs"]}:TP={a_["max_true_peak"] - 0.5}:LRA=11:measured_I={m["input_i"]}:measured_TP={m["input_tp"]}:'
          f'measured_LRA={m["input_lra"]}:measured_thresh={m["input_thresh"]}:offset={m["target_offset"]}:linear=true,alimiter=limit=0.89:level=false')
    sh(['ffmpeg', '-y', '-v', 'error', '-i', video, '-c:v', 'copy', '-af', af, '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', out_path])
    return out_path


def inject_css(comp: str, css_name: str = 'qa_fixes.css') -> None:
    p = os.path.join(comp, 'index.html'); s = open(p, encoding='utf-8').read()
    tag = f'<link rel="stylesheet" href="{css_name}">'
    if tag not in s:
        s = s.replace('</head>', tag + '\n</head>', 1); open(p, 'w', encoding='utf-8').write(s)


# ----------------------------------------------------------------------------- orchestration
def check(args, extra_css: Optional[str] = None, video_override: Optional[str] = None, probe_tag: str = '') -> tuple[list[Issue], dict, dict]:
    run = os.path.abspath(args.run) if args.run else None
    video, comp = find_inputs(run or '.', getattr(args, 'video', None), getattr(args, 'composition', None))
    video = video_override or video
    out = args.out; os.makedirs(out, exist_ok=True)
    tl = load_timeline(comp, getattr(args, 'timeline', None))
    rows = parse_script_md(args.script)
    if tl and rows:
        attach_script(tl['lines'], rows)
    issues: list[Issue] = []; meta: dict = {'name': os.path.basename(run.rstrip('/')) if run else '', 'video': video, 'composition': comp,
                                            'when': __import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M'), 'script': args.script}
    D = None
    if video and 'visual' in args.stages:
        fi, D = frame_qa(video, tl, out); issues += fi
    meta['duration'] = D or (tl or {}).get('duration', 0)
    if tl and 'script' in args.stages:
        issues += script_qa(tl, args.script, D)
    if comp and os.path.exists(os.path.join(comp, 'index.html')) and 'visual' in args.stages:
        pd = os.path.join(out, 'probe' + probe_tag)
        dom = run_probe(comp, pd, args.step, extra_css)
        issues += dom_qa(dom, tl, pd)
    if video and 'audio' in args.stages:
        issues += audio_qa(video, tl, comp, not args.no_asr, out)
        st = sh(['ffmpeg', '-hide_banner', '-nostats', '-i', os.path.join(out, 'mix_48k.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr
        meta['audio_stats'] = st[st.rfind('Summary:'):].strip()
    if args.review and os.path.exists(args.review):
        for r in json.load(open(args.review)):
            issues.append(Issue(r.get('stage', 'visual'), r.get('severity', 'warn'), r.get('code', 'review'), r.get('what', ''), t=r.get('t'), detail=r.get('detail', ''),
                                fix=r.get('fix', {'type': 'manual'}), target='review:' + str(r.get('t')) + r.get('code', '')))
    issues += signoff_qa(run)
    sheets = build_sheets(video, tl, issues, out) if video and tl else {'key': [], 'flagged': None}
    if tl:
        scr = '\n'.join(f'{i + 1:2d}. [{fmt_t(l["start"])}] {l.get("who", "").upper()}: {l["caption"]}' + (f'\n    scene: {l["scene"]}' if l.get('scene') else '') for i, l in enumerate(tl['lines']))
        open(os.path.join(out, 'review_prompt.md'), 'w').write(REVIEW_PROMPT.format(sheets='\n'.join(f'- `{p}`' for p in sheets['key']), script=scr))
    return issues, meta, sheets


def cmd_check(args) -> int:
    issues, meta, sheets = check(args)
    p = write_report(args.out, meta, issues, [], sheets)
    summary(issues, p)
    return 0 if verdict(issues) == 'PASS' else 1


def cmd_loop(args) -> int:
    """Self-correction loop: check -> auto-fix (CSS overrides for the composition, loudness for the mix) -> re-check.
    A fix that does not clear its issue is not retried; a fix that creates a new problem is reverted.
    Non-auto issues (rewrite / regen-voice / manual) are listed for the video thread to act on."""
    history: list[dict] = []; css_fixes: list[dict] = []; css_path = os.path.join(args.out, 'qa_fixes.css')
    tried: set = set(); banned: set = set(); last_fixed: set = set(); last_shifted: set = set(); video_override = None
    issues, meta, sheets = check(args, probe_tag='_0')
    prev_keys = {i.key() for i in issues}
    it = 0
    while True:
        h = {'iter': it, 'errors': sum(i.severity == 'error' for i in issues), 'warnings': sum(i.severity == 'warn' for i in issues), 'score': score(issues), 'fixes': []}
        # revert fixes that introduced new problems
        new_keys = {i.key() for i in issues} - prev_keys
        bad = {g for g in last_fixed if any(re.search(r'(^|[:& ])' + re.escape(g) + r'($|[:& ])', k) for k in new_keys)}
        if bad & last_shifted:
            bad &= last_shifted  # a move is the likely cause of a new overlap
        if bad:
            rules = {'shift'} if bad <= last_shifted else {'shift', 'font', 'outline'}
            css_fixes = [f for f in css_fixes if not (f['group'] in bad and f['rule'] in rules)]
            banned |= {(g, r) for g in bad for r in rules}
            h['fixes'].append('reverted ' + ', '.join(sorted(bad)) + ' (fix caused a new problem)')
        # auto fixes not yet tried
        todo = []
        for i in issues:
            if i.fix.get('type') != 'auto-css':
                continue
            k = (i.fix['group'], i.fix['rule'])
            if k in banned or k in tried:
                i.fix = {'type': 'manual', 'hint': 'auto-fix reverted (caused a new problem)' if k in banned else 'auto-fix tried and did not clear it'}
                continue
            todo.append(i.fix)
        auto_audio = video_override is None and any(i.fix.get('type') == 'auto-audio' for i in issues)
        if (not todo and not auto_audio and not bad) or it >= args.max_iter:
            if it >= args.max_iter and (todo or auto_audio):
                h['fixes'].append('(max iterations reached)')
            history.append(h); break
        last_fixed = set(); last_shifted = {f['group'] for f in todo if f['rule'] == 'shift'}
        if todo:
            css_fixes = merge_fixes(css_fixes, todo)
            for f in todo:
                tried.add((f['group'], f['rule'])); last_fixed.add(f['group'])
            h['fixes'].append(f'{len(todo)} CSS fixes: ' + ', '.join(sorted({f["rule"] + " " + f["group"] for f in todo})))
        open(css_path, 'w').write(build_css(css_fixes))
        if auto_audio:
            video_override = fix_audio(meta['video'], os.path.join(args.out, os.path.basename(meta['video']).replace('.mp4', '.qa-audio.mp4')))
            h['fixes'].append('loudness normalised to -14 LUFS / -1.5 dBTP (limiter)')
        history.append(h)
        prev_keys = {i.key() for i in issues}
        it += 1
        issues, meta, sheets = check(args, extra_css=css_path if css_fixes else None, video_override=video_override, probe_tag=f'_{it}')
    meta['css_fixes'] = css_path if css_fixes else None; meta['audio_fixed_video'] = video_override
    if css_fixes and args.apply and meta.get('composition'):
        shutil.copy(css_path, os.path.join(meta['composition'], 'qa_fixes.css')); inject_css(meta['composition'])
        meta['applied'] = True
        if args.render_cmd:
            r = subprocess.run(args.render_cmd, shell=True, cwd=meta['composition'])
            meta['render_rc'] = r.returncode
    p = write_report(args.out, meta, issues, history, sheets)
    summary(issues, p)
    return 0 if verdict(issues) == 'PASS' else 1


def summary(issues: list[Issue], report: str) -> None:
    e = sum(i.severity == 'error' for i in issues); w = sum(i.severity == 'warn' for i in issues)
    print(f'{verdict(issues)}  score {score(issues)} (bar {min_score()}+)  errors {e}  warnings {w}')
    for i in issues:
        if i.severity != 'info':
            print(f'  [{i.severity}] {i.stage}/{i.code} {fmt_t(i.t)} {i.what} — {(i.detail or "")[:90]}')
    print('report:', report)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('cmd', choices=['check', 'loop', 'script'])
    ap.add_argument('--run'); ap.add_argument('--video'); ap.add_argument('--composition'); ap.add_argument('--timeline')
    ap.add_argument('--script', help='script .md with the scene table (adds scene intent + Devanagari voice text)')
    ap.add_argument('--out'); ap.add_argument('--step', type=float, default=0.5)
    ap.add_argument('--no-asr', action='store_true'); ap.add_argument('--review')
    ap.add_argument('--stages', default='script,visual,audio')
    ap.add_argument('--max-iter', type=int, default=3); ap.add_argument('--apply', action='store_true'); ap.add_argument('--render-cmd')
    a = ap.parse_args()
    if a.cmd == 'script':
        a.stages = 'script'
    a.out = a.out or os.path.join(a.run or '.', 'qa')
    sys.exit(cmd_loop(a) if a.cmd == 'loop' else cmd_check(a))


if __name__ == '__main__':
    main()
