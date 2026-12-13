#!/usr/bin/env bash
# Storefront Anti-Slop & Banned Vocabulary Gate
# Fails if any storefront HTML/JS/config/llms file contains:
#   1. Any banned legacy vocabulary in user-facing text, meta, JSON-LD, alt, aria-label, title, placeholder, or JS strings.
#   2. Any banned emoji or slop directional arrow (➔ ↳ ↗).
#   3. Any motion-slop library/gimmick references (lenis, gsap, ScrollTrigger, CustomEase, hero-asmr, yh-cursor-pill, yh-scroll-progress).
# Admin operations UI (admin.html) is excluded.
set -euo pipefail

python3 - <<'PY'
import glob, os, re, sys
from html.parser import HTMLParser

SACRED_HTML = {"admin.html"}
html_files = sorted(
    [f for f in glob.glob("*.html") if os.path.basename(f) not in SACRED_HTML]
    + glob.glob("partials/*.html")
)
js_files = sorted(
    [f for f in ("app.js", "data.js", "firebase-config.js") if os.path.isfile(f)]
    + glob.glob("js/*.js")
)
text_files = [f for f in ("llms.txt",) if os.path.isfile(f)]
css_files = sorted(glob.glob("css/**/*.css", recursive=True))

BANNED_VOCAB = re.compile(
    r"\b(couture|atelier|pâtisserie|patisserie|bespoke|lambeth|artisanal|artisan|editorial|haute|velvety|luxe|concierge|heirloom|monolith|manifesto|calibrated|curated|patron|patrons|monument|monumental|architecture|surplus\s+vault|zero[\-\s]waste|trial\s+protocol)\b",
    re.I,
)
BANNED_GLYPHS = re.compile(r"[🏠🎄🍰📞📦🖼️📍❓⚡✨🎂👤📸📋➔↳↗]")
MOTION_SLOP = re.compile(
    r"lenis|gsap|ScrollTrigger|CustomEase|hero-asmr|yh-cursor-pill|yh-scroll-progress",
    re.I,
)

# Strip only technical identifiers/filenames (never skip entire lines containing visible copy)
TECH_TOKENS = re.compile(
    r"(assets/[A-Za-z0-9._/\-]+|id:\s*\"[^\"]+\"|zero-waste-saver-mount|querySelector(?:All)?\([^\)]*\))"
)

class VisibleTextScanner(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_style = False
        self.in_script = False
        self.script_type = ""
        self.hits = []

    def handle_starttag(self, tag, attrs):
        if tag == "style":
            self.in_style = True
        if tag == "script":
            self.in_script = True
            self.script_type = dict(attrs).get("type", "")
        for k, v in attrs:
            if not v:
                continue
            if k in ("alt", "aria-label", "title", "placeholder", "content", "data-title", "data-subtitle", "data-label", "data-quote", "data-desc"):
                if BANNED_VOCAB.search(v):
                    self.hits.append((self.getpos()[0], f"attr:{k}", v[:100]))

    def handle_endtag(self, tag):
        if tag == "style":
            self.in_style = False
        if tag == "script":
            self.in_script = False
            self.script_type = ""

    def handle_data(self, data):
        if self.in_style:
            return
        if self.in_script and self.script_type != "application/ld+json":
            return
        s = " ".join(data.split())
        if s and BANNED_VOCAB.search(s):
            self.hits.append((self.getpos()[0], "jsonld" if self.in_script else "text", s[:100]))

vocab_hits = []
glyph_hits = []
motion_hits = []

for hf in html_files:
    text = open(hf, encoding="utf-8").read()
    scanner = VisibleTextScanner()
    scanner.feed(text)
    for ln, kind, snippet in scanner.hits:
        vocab_hits.append((hf, ln, kind, snippet))
    for i, line in enumerate(text.splitlines(), 1):
        if BANNED_GLYPHS.search(line):
            glyph_hits.append((hf, i, line.strip()[:100]))
        if MOTION_SLOP.search(line):
            motion_hits.append((hf, i, line.strip()[:100]))

for jf in js_files:
    for i, line in enumerate(open(jf, encoding="utf-8"), 1):
        if BANNED_GLYPHS.search(line):
            glyph_hits.append((jf, i, line.strip()[:100]))
        if MOTION_SLOP.search(line):
            motion_hits.append((jf, i, line.strip()[:100]))
        stripped = TECH_TOKENS.sub("", line)
        if BANNED_VOCAB.search(stripped):
            vocab_hits.append((jf, i, "js", line.strip()[:100]))

for tf in text_files:
    for i, line in enumerate(open(tf, encoding="utf-8"), 1):
        if BANNED_GLYPHS.search(line):
            glyph_hits.append((tf, i, line.strip()[:100]))
        if BANNED_VOCAB.search(line):
            vocab_hits.append((tf, i, "text", line.strip()[:100]))

for cf in css_files:
    for i, line in enumerate(open(cf, encoding="utf-8"), 1):
        if MOTION_SLOP.search(line):
            motion_hits.append((cf, i, line.strip()[:100]))

print("=== Banned Vocabulary & Anti-Slop Gate (scripts/check-banned-vocab.sh) ===")
print(f"User-facing banned vocabulary hits: {len(vocab_hits)}")
for h in vocab_hits[:20]:
    print(f"  - {h[0]}:{h[1]} [{h[2]}] {h[3]}")

print(f"Storefront emoji / slop-arrow hits: {len(glyph_hits)}")
for h in glyph_hits[:20]:
    print(f"  - {h[0]}:{h[1]} {h[2]}")

print(f"Motion-slop library/gimmick hits:   {len(motion_hits)}")
for h in motion_hits[:20]:
    print(f"  - {h[0]}:{h[1]} {h[2]}")

if vocab_hits or glyph_hits or motion_hits:
    print("FAIL: Anti-slop gate violated.")
    sys.exit(1)

print("PASS: 0 banned vocabulary, 0 emojis/slop-arrows, 0 motion-slop references.")
sys.exit(0)
PY
