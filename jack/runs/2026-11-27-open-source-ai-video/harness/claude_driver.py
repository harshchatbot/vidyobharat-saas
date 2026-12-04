"""Run JACK run_faceless with Claude (via replay files) as the LLM, Kokoro as TTS.

Every chat/responses call is keyed by a hash of its request. If a response file
exists it is replayed; otherwise the request is dumped for Claude to answer and
the process exits with code 42. Re-running resumes from cached research.
"""
import base64, hashlib, json, math, os, re, shutil, sys, types
from pathlib import Path

S = Path(__file__).resolve().parent
JH = Path("/home/user/vidyobharat-saas/apps/api/scripts/jack_hyperframes")
sys.path[:0] = [str(JH), str(JH.parent.parent)]
RESP = S / "claude_responses"; RESP.mkdir(exist_ok=True)
PEND = S / "claude_pending"; PEND.mkdir(exist_ok=True)
LOG = S / "claude_calls.jsonl"
TTS_CACHE = S / "tts_cache"; TTS_CACHE.mkdir(exist_ok=True)
LAST_TIMING = {}


def key_of(kind, kw):
    clean = {k: v for k, v in kw.items() if k not in ("max_completion_tokens", "max_output_tokens", "model")}
    text = json.dumps(clean, sort_keys=True, default=str)
    text = re.sub(r'data:image[^"]*', 'IMG', text)
    text = re.sub(r'observed_at[^,]*,', 'observed_at,', text)
    return kind + "-" + hashlib.sha256(text.encode()).hexdigest()[:16]


def dump_images(key, obj):
    n = [0]
    def walk(x):
        if isinstance(x, dict):
            return {k: walk(v) for k, v in x.items()}
        if isinstance(x, list):
            return [walk(v) for v in x]
        if isinstance(x, str) and x.startswith("data:image"):
            n[0] += 1
            p = PEND / f"{key}-img{n[0]:02d}.jpg"
            p.write_bytes(base64.b64decode(x.split(",", 1)[1]))
            return f"<image {p.name}>"
        return x
    return walk(obj)


def answer(kind, kw):
    key = key_of(kind, kw)
    f = RESP / f"{key}.json"
    with LOG.open("a") as h:
        h.write(json.dumps({"key": key, "replayed": f.exists()}) + "\n")
    if f.exists():
        return f.read_text()
    (PEND / f"{key}.request.json").write_text(json.dumps(dump_images(key, kw), indent=2, default=str))
    print(f"CLAUDE_PENDING {key}", flush=True)
    sys.exit(42)


class Usage:  # no paid usage
    prompt_tokens = 0; completion_tokens = 0


def chat_create(**kw):
    raw = answer("chat", kw)
    msg = types.SimpleNamespace(content=raw)
    return types.SimpleNamespace(choices=[types.SimpleNamespace(message=msg)], usage=None)


def responses_create(**kw):
    raw = answer("resp", kw)
    return types.SimpleNamespace(output_text=raw, usage=None)


def embeddings_create(model, input):
    # Local bag-of-words hashing embedding (no network model available).
    out = []
    for i, text in enumerate(input):
        v = [0.0] * 256
        for tok in re.findall(r"[a-z0-9]+", str(text).lower()):
            v[int(hashlib.md5(tok.encode()).hexdigest(), 16) % 256] += 1
        out.append(types.SimpleNamespace(index=i, embedding=v))
    return types.SimpleNamespace(data=out, usage=None)


_kokoro = None
def kokoro():
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro
        _kokoro = Kokoro(str(S / "kokoro/kokoro-v1.0.onnx"), str(S / "kokoro/voices-v1.0.bin"))
    return _kokoro

VOICE = os.getenv("JACK_KOKORO_VOICE", "am_michael")
SPEED = float(os.getenv("JACK_KOKORO_SPEED", "1.08"))


def synthesize(text, path):
    """Per-sentence synthesis; word times estimated by phoneme share inside each sentence."""
    import numpy as np, soundfile as sf
    h = hashlib.sha256(f"{VOICE}|{SPEED}|{text}".encode()).hexdigest()[:16]
    wav_c, tim_c = TTS_CACHE / f"{h}.wav", TTS_CACHE / f"{h}.json"
    if not wav_c.exists():
        k = kokoro()
        sentences = [s for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s]
        sr = 24000; chunks = []; words = []; t = 0.0
        for s in sentences:
            audio, sr = k.create(s, voice=VOICE, speed=SPEED, lang="en-us")
            audio = np.asarray(audio, dtype=np.float32)
            env = np.abs(audio); thr = max(env.max() * 0.02, 1e-4)
            nz = np.nonzero(env > thr)[0]
            a0, a1 = (nz[0], nz[-1] + 1) if len(nz) else (0, len(audio))
            a0 = max(0, a0 - int(0.02 * sr)); a1 = min(len(audio), a1 + int(0.03 * sr))
            audio = audio[a0:a1]
            dur = len(audio) / sr
            toks = s.split()
            weights = []
            for w in toks:
                core = re.sub(r"[^\w]", "", w)
                weights.append(max(1, len(core)) + (2.5 if re.search(r"[,;:]$", w) else 0))
            total = sum(weights); cur = t
            for w, wt in zip(toks, weights):
                span = dur * wt / total
                words.append({"word": w, "start": round(cur, 3), "end": round(cur + span * 0.92, 3)})
                cur += span
            chunks.append(audio)
            gap = 0.28 if s.endswith(("?", "!")) else 0.22
            chunks.append(np.zeros(int(gap * sr), dtype=np.float32))
            t += dur + gap
        sf.write(str(wav_c), np.concatenate(chunks), sr)
        tim_c.write_text(json.dumps({"words": words, "timing": "sentence boundaries exact; words estimated by character share"}))
    shutil.copyfile(wav_c, path)
    LAST_TIMING["words"] = json.loads(tim_c.read_text())["words"]


class Speech:
    def __init__(self, **kw): self.kw = kw
    def __enter__(self): return self
    def __exit__(self, *a): return False
    def stream_to_file(self, path): synthesize(self.kw["input"], path)


def client_factory(**_):
    return types.SimpleNamespace(
        chat=types.SimpleNamespace(completions=types.SimpleNamespace(create=chat_create)),
        responses=types.SimpleNamespace(create=responses_create),
        embeddings=types.SimpleNamespace(create=embeddings_create),
        audio=types.SimpleNamespace(speech=types.SimpleNamespace(with_streaming_response=types.SimpleNamespace(create=lambda **kw: Speech(**kw)))),
    )


class Aligner:
    def __init__(self, *a, **k): pass
    def transcribe(self, path, **k):
        ws = [types.SimpleNamespace(word=w["word"], start=w["start"], end=w["end"]) for w in LAST_TIMING["words"]]
        return [types.SimpleNamespace(words=ws)], None


class NoBudget:  # Claude is the model here: there is no paid provider call to bound.
    def __init__(self, a): pass
    def wrap(self, c): return c


if __name__ == "__main__":
    import argparse, run_faceless
    run_faceless.Budget = NoBudget
    p = argparse.ArgumentParser()
    p.add_argument("--topic", required=True); p.add_argument("--output", required=True)
    p.add_argument("--target-duration", type=int, default=45)
    p.add_argument("--creative-bible", action="store_true")
    p.add_argument("--browser-modules")
    p.add_argument("--audience", default="English-speaking developers and AI creators")
    args = p.parse_args()
    out = Path(args.output)
    for suffix in ("-render", "-acceptance"):
        d = out.parent / (out.name + suffix)
        if d.exists(): shutil.rmtree(d)
    import time as _t
    for leftover in (S / "hfw" / "cdc-benchmark").glob("jack-faceless-*.html"):
        leftover.rename(S / "trash" / f"{leftover.name}.{_t.time()}")
    a = argparse.Namespace(
        topic=args.topic, workspace=str(S / "hfw"), output=str(out), spatial_preview=False,
        comment_keyword=None, no_resource_cta=True, resume=True, audience=args.audience,
        content_only=False, assets_root=None, product_manifest=None, sfx_manifest=None,
        voice="ash", music=None, display_font=None, body_font=None, model="gpt-4.1-mini",
        target_duration=args.target_duration, research_ttl=86400, corroboration=None,
        approved_assets=None, creative_bible=args.creative_bible, pricing_file=None, max_budget=None,
        browser_modules=args.browser_modules, preflight=None, approval=None)
    os.environ.setdefault("JACK_COMMIT", "1bdaa8a")
    run_faceless.run(a, client_factory=client_factory, aligner_factory=Aligner)
    print("JACK_RUN_COMPLETE", flush=True)
