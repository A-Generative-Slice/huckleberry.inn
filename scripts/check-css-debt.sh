#!/usr/bin/env bash
# Storefront CSS Debt Gate
# Fails if:
#   1. Any !important exists in css/, legacy CSS, or storefront *.html outside
#      @media (prefers-reduced-motion: reduce) { ... }.
#   2. Any inline style="..." attribute exists in storefront *.html or partials/*.html.
# Sacred backend/admin file admin.html is intentionally excluded.
set -euo pipefail

python3 - <<'PY'
import glob, os, re, sys

SACRED_HTML = {"admin.html"}

css_files = sorted(
    glob.glob("css/**/*.css", recursive=True)
    + [f for f in ("style.css", "atelier-theme.css") if os.path.isfile(f)]
)
html_files = sorted(
    [f for f in glob.glob("*.html") if os.path.basename(f) not in SACRED_HTML]
    + glob.glob("partials/*.html")
)

def count_important_in_css(path):
    """Returns (total_imp, allowed_reduced_motion_imp, disallowed_lines)."""
    text = open(path, encoding="utf-8").read()
    # Strip CSS comments while preserving line count
    clean = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), text, flags=re.S)
    total = 0
    allowed = 0
    disallowed = []

    in_rm = False
    rm_depth = 0
    brace_depth = 0
    rm_pending = False

    for lineno, line in enumerate(clean.splitlines(), 1):
        if re.search(r"@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)", line):
            rm_pending = True

        # Track !important occurrences on this line
        imps = len(re.findall(r"!important\b", line, re.I))
        if imps:
            total += imps
            if in_rm:
                allowed += imps
            else:
                disallowed.append((lineno, line.strip()[:120]))

        for ch in line:
            if ch == "{":
                brace_depth += 1
                if rm_pending:
                    in_rm = True
                    rm_depth = brace_depth
                    rm_pending = False
            elif ch == "}":
                if in_rm and brace_depth == rm_depth:
                    in_rm = False
                    rm_depth = 0
                brace_depth = max(0, brace_depth - 1)

    return total, allowed, disallowed

tot_imp_css = 0
tot_allowed_rm = 0
tot_disallowed_imp = 0
imp_details = []

for cf in css_files:
    t, a, dis = count_important_in_css(cf)
    tot_imp_css += t
    tot_allowed_rm += a
    tot_disallowed_imp += len(dis)
    if dis:
        imp_details.append((cf, t, a, len(dis)))

tot_imp_html = 0
tot_inline_style = 0
inline_details = []

for hf in html_files:
    text = open(hf, encoding="utf-8").read()
    # Check !important inside HTML
    h_imp = len(re.findall(r"!important\b", text, re.I))
    tot_imp_html += h_imp
    if h_imp:
        tot_disallowed_imp += h_imp
        imp_details.append((hf, h_imp, 0, h_imp))

    # Check inline style="..." attributes in HTML
    inlines = re.findall(r'\bstyle\s*=\s*["\']', text, re.I)
    if inlines:
        tot_inline_style += len(inlines)
        inline_details.append((hf, len(inlines)))

print("=== CSS Debt Gate (scripts/check-css-debt.sh) ===")
print(f"Scanned CSS files ({len(css_files)}): {', '.join(css_files) or '(none)'}")
print(f"Scanned HTML files ({len(html_files)}): {', '.join(html_files)}")
print(f"Total !important (CSS + HTML):       {tot_imp_css + tot_imp_html}")
print(f"  Allowed (prefers-reduced-motion):  {tot_allowed_rm}")
print(f"  Disallowed !important:             {tot_disallowed_imp}")
if imp_details:
    for f, t, a, d in imp_details:
        print(f"    - {f}: total={t}, allowed_rm={a}, disallowed={d}")

print(f"Total inline style=\"\" (storefront):  {tot_inline_style}")
if inline_details:
    for f, n in inline_details:
        print(f"    - {f}: {n}")

if tot_disallowed_imp > 0 or tot_inline_style > 0:
    print("FAIL: CSS debt gate violated (disallowed !important or inline style=\"\" found).")
    sys.exit(1)

print("PASS: 0 disallowed !important and 0 inline style=\"\" across storefront.")
sys.exit(0)
PY
