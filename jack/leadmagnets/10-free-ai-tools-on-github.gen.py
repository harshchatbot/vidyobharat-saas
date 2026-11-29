import base64, html
L='/mnt/project-files/jack-library'
def img(p): return 'data:image/png;base64,'+base64.b64encode(open(p,'rb').read()).decode()
bit=img(f'{L}/characters/bit/png/bit_wave.png'); bit2=img(f'{L}/characters/bit/png/bit_grin.png'); bit3=img(f'{L}/characters/bit/png/bit_think.png')
A=lambda n: img(f'{L}/packs/neon-glass-v1/png/{n}.png')
tools=[
("Ollama","ChatGPT, but offline on your own laptop","Paid AI chat subscriptions","llm","ollama/ollama","188K","MIT",
 "Windows, Mac or Linux. 8 GB RAM runs small models; 16 GB is comfortable.",
 ["Download the installer from the GitHub page (Releases) or the official site linked there.","Open a terminal and type: <code>ollama run llama3.2</code>","Wait for the one-time model download, then just chat. Nothing leaves your computer."],
 "Pair it with Open WebUI (160K stars) for a ChatGPT-style screen."),
("Jan","A ChatGPT-style desktop app that works with no internet","ChatGPT desktop app","chat","janhq/jan","46K","Open source",
 "Windows, Mac or Linux. 8 GB RAM or more.",
 ["Download Jan for your system from the GitHub Releases page.","Open it and pick a recommended model from the Hub.","Start chatting. Turn Wi-Fi off to prove it runs locally."],
 "Easiest option if you have never used a terminal."),
("AnythingLLM","Chat with your own PDFs, notes and docs","\"Chat with PDF\" subscriptions","doc_stack","Mintplex-Labs/anything-llm","69K","MIT",
 "Windows, Mac or Linux desktop app.",
 ["Download AnythingLLM Desktop from the GitHub page.","Choose a local model (it can use Ollama) when it asks.","Create a workspace, drag in your PDFs, and ask questions about them."],
 "Answers quote the part of your document they came from."),
("Fooocus","Type a prompt, get an image, like Midjourney","Midjourney","gpu","lllyasviel/Fooocus","54K","GPL-3.0",
 "Best on Windows with an NVIDIA GPU (4 GB+ VRAM). Works on Mac, but slowly.",
 ["Download the Windows package from the GitHub Releases page and unzip it.","Double-click <code>run.bat</code>. The first start downloads the model.","A browser tab opens: type a prompt and press Generate."],
 "Simplest free image generator. For full control, graduate to ComfyUI."),
("Upscayl","Make blurry or small photos sharp and big","Paid photo upscalers","magnifier","upscayl/upscayl","53K","AGPL-3.0",
 "Windows, Mac or Linux. Needs a GPU that supports Vulkan (most do).",
 ["Download Upscayl from the GitHub Releases page.","Open it and drop in a photo.","Pick a model (\"General Photo\" is a good start) and click Upscayl."],
 "Great for old family photos and low-res screenshots."),
("rembg","Remove any photo's background in one command","remove.bg","document","danielgatis/rembg","26K","MIT",
 "Any computer with Python 3.",
 ["Open a terminal and run: <code>pip install \"rembg[cli]\"</code>","Then run: <code>rembg i photo.jpg cutout.png</code>","Your cutout.png has a transparent background."],
 "Use <code>rembg p in_folder out_folder</code> to do a whole folder at once."),
("Buzz","Turn any audio or video into text, offline","Otter and paid transcription","terminal","chidiwilliams/buzz","23K","MIT",
 "Windows, Mac or Linux. Uses OpenAI's open Whisper model (114K stars).",
 ["Download Buzz from the GitHub Releases page.","Open it and import an audio or video file.","Choose a Whisper model size and language, then export text or subtitles."],
 "Supports Hindi and many other languages."),
("Stirling-PDF","Edit, merge, split, compress and OCR PDFs","Adobe Acrobat","document","Stirling-Tools/Stirling-PDF","98K","Open-core",
 "Runs in your browser from your own computer (desktop app or Docker).",
 ["Follow the install guide on the GitHub page (desktop app or Docker).","Open it in your browser.","Pick a tool such as Merge, Compress or OCR and drop in your PDF."],
 "Over 50 PDF tools, and your files stay on your machine."),
("AppFlowy","Notes, docs and task boards with AI built in","Notion and Notion AI","bar_chart","AppFlowy-IO/AppFlowy","80K","AGPL-3.0",
 "Windows, Mac, Linux, Android and iOS.",
 ["Download AppFlowy for your device from the GitHub page.","Create a workspace and import from Notion if you like.","Use the AI features, including local models, for writing help."],
 "Your data can stay on your own device."),
("ComfyUI","The free image and video studio the pros use","Paid AI image and video tools","gear","Comfy-Org/ComfyUI","149K","GPL-3.0",
 "Best with an NVIDIA GPU. Has a desktop installer for Windows and Mac.",
 ["Download ComfyUI Desktop from the GitHub page.","Open a built-in template workflow.","Click Queue to generate. Swap models and nodes as you learn."],
 "Steeper learning curve, but the most powerful free option."),
]
def card(i,t):
    n,what,repl,icon,repo,stars,lic,req,steps,tip=t
    li=''.join(f'<li>{s}</li>' for s in steps)
    return f'''<section class="tool"><div class="head"><img class="ic" src="{A(icon)}"><div><div class="num">{i:02d}</div><h2>{n}</h2><p class="what">{what}</p></div></div>
<div class="meta"><span>Replaces: <b>{repl}</b></span><span>&#9733; {stars} stars</span><span>{lic}</span></div>
<p class="req"><b>You need:</b> {req}</p><ol>{li}</ol><p class="tip">&#128161; {tip}</p>
<p class="link">github.com/{repo}</p></section>'''
cards=''.join(card(i+1,t) for i,t in enumerate(tools))
html_=f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page{{size:A4;margin:0}}*{{box-sizing:border-box}}body{{margin:0;font-family:"Inter","Helvetica Neue",Arial,sans-serif;background:#070b1a;color:#e8ecff}}
.page{{width:210mm;min-height:297mm;padding:18mm 16mm;page-break-after:always;position:relative;background:radial-gradient(circle at 85% 10%,#1d2a6b 0,#070b1a 55%)}}
.cover{{display:flex;flex-direction:column;justify-content:center}}
.cover h1{{font-size:44px;line-height:1.05;margin:0 0 14px;color:#7df9ff}}
.cover p{{font-size:17px;color:#b8c2f0;max-width:120mm}}.cover .bit{{position:absolute;right:14mm;bottom:30mm;width:70mm}}
.tag{{align-self:flex-start;display:inline-block;padding:6px 12px;border:1px solid #3d4fa8;border-radius:20px;color:#7df9ff;font-size:12px;letter-spacing:.08em;margin-bottom:22px}}
.grid{{display:grid;grid-template-columns:1fr;gap:10mm}}
.tool{{background:rgba(255,255,255,.04);border:1px solid rgba(125,249,255,.18);border-radius:14px;padding:24px 26px;break-inside:avoid}}
.head{{display:flex;gap:10px;align-items:center}}.ic{{width:88px;height:88px}}.num{{font-size:14px;color:#7df9ff}}
h2{{margin:0;font-size:36px}}.what{{margin:4px 0 0;font-size:19px;color:#b8c2f0}}
.meta{{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0 6px}}.meta span{{font-size:15px;background:#141c44;border-radius:8px;padding:3px 7px;color:#cfd6ff}}
.req{{font-size:17px;margin:6px 0;color:#cfd6ff}}ol{{margin:6px 0 8px 20px;padding:0;font-size:17px;line-height:1.6}}
code{{background:#0e1533;color:#7df9ff;padding:1px 4px;border-radius:4px;font-size:13px}}.tip{{font-size:16px;color:#ffd37d;margin:4px 0}}.link{{font-size:15px;color:#7df9ff;margin:2px 0 0}}
h3{{font-size:30px;margin:0 0 6mm}}.intro{{display:flex;gap:8mm;align-items:center;margin-bottom:6mm}}.intro img{{width:30mm}}.intro p{{font-size:15px;color:#cfd6ff;margin:0}}
.foot{{position:absolute;bottom:9mm;left:16mm;right:16mm;font-size:9px;color:#6f7bb8;display:flex;justify-content:space-between}}
.end p,.end li{{font-size:16px;color:#cfd6ff;line-height:1.6}}
</style></head><body>
<div class="page cover"><span class="tag">THE TECHNOLOGY FICTION &middot; FREE GUIDE</span><h1>10 free AI tools on GitHub that replace paid apps</h1>
<p>What each one does, what it replaces, what your computer needs, and the simplest way to install it. All free and open source.</p><img class="bit" src="{bit}"><div class="foot"><span>The Technology Fiction &middot; Real tech, told as stories</span><span>November 2026</span></div></div>
<div class="page"><div class="intro"><img src="{bit3}"><p><b>Hi, I'm Bit!</b> Every tool here is free and open source, and most run fully on your own computer, so your data stays with you. Star counts are from GitHub on 27 Nov 2026. Download only from the official GitHub page or the site it links to.</p></div>
<div class="grid">{card(1,tools[0])}{card(2,tools[1])}</div><div class="foot"><span>The Technology Fiction</span><span>2</span></div></div>
<div class="page"><div class="grid">{card(3,tools[2])}{card(4,tools[3])}</div><div class="foot"><span>The Technology Fiction</span><span>3</span></div></div>
<div class="page"><div class="grid">{card(5,tools[4])}{card(6,tools[5])}</div><div class="foot"><span>The Technology Fiction</span><span>7</span></div></div>
<div class="page"><div class="grid">{card(7,tools[6])}{card(8,tools[7])}</div><div class="foot"><span>The Technology Fiction</span><span>5</span></div></div>
<div class="page"><div class="grid">{card(9,tools[8])}{card(10,tools[9])}</div><div class="foot"><span>The Technology Fiction</span><span>6</span></div></div>
<div class="page"><div class="end"><h3>Before you start</h3><ul>
<li><b>Start small.</b> Try Jan or Ollama with a small model first. Bigger models need more RAM.</li>
<li><b>No GPU?</b> Chat, transcription and PDF tools run fine on a normal laptop. Image tools prefer an NVIDIA GPU.</li>
<li><b>Stay safe.</b> Never download "cracked" versions or installers from random links.</li>
<li><b>Licences.</b> All are free to use. Some also sell optional cloud plans.</li></ul>
<p>Want next week's free guide? Follow and comment on the next tool video. &#128075;</p></div>
<img src="{bit2}" style="position:absolute;right:16mm;bottom:16mm;width:60mm"><div class="foot"><span>The Technology Fiction</span><span>7</span></div></div>
</body></html>'''
open('guide.html','w').write(html_)
