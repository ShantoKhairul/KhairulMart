"""Run from the udf-v1 folder:  python3 fix_colors.py"""
import pathlib, re, subprocess, sys

SRC = pathlib.Path("applications/ecommerce-frontend/src")
NAME = "#FFFFFF"     # "KhairulMart" in the header
TAGLINE = "#000000"  # Bengali line under it (unchanged: black)
ORANGE = "#D84315"   # deep orange banner

# Any background / gradient / text COLOUR class (sizes like text-3xl are left alone)
SHADES = r"(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+)"
COLOUR = re.compile(
    rf"(?<!\S)(?:bg-\[[^\]]*\]|bg-(?:gradient|linear)-to-\w+|(?:bg|from|via|to|text)-{SHADES}|(?:from|via|to|text)-\[#[^\]]*\])(?:/\d+)?(?!\S)"
)

if not SRC.is_dir():
    sys.exit("Run this from the udf-v1 folder.")

# 1. Banner: repaint the <section> that contains "Big deals", whatever colour it is now
done = False
for f in SRC.rglob("*.jsx"):
    s = f.read_text(encoding="utf-8")
    text_at = s.find("Big deals")
    if text_at == -1:
        continue
    start = s.rfind("<section", 0, text_at)
    tag = re.compile(r'<section\s+className="([^"]*)"').match(s, start) if start != -1 else None
    end = s.find("</section>", text_at)
    if not tag or end == -1:
        continue
    classes = " ".join(COLOUR.sub("", tag.group(1)).split())
    opening = f'<section className="{classes} bg-[{ORANGE}] text-white"'
    # the "Shop now" button text follows the banner colour
    body = re.sub(r"text-\[#[0-9A-Fa-f]{3,8}\]", f"text-[{ORANGE}]", s[tag.end():end])
    f.write_text(s[:start] + opening + body + s[end:], encoding="utf-8")
    done = True

# 2. Header: brand name next to the logo
css = SRC / "index.css"
s = re.sub(r"\n/\* brand-colors \*/.*?/\* end \*/\n", "", css.read_text(encoding="utf-8"), flags=re.S)
s += f"""
/* brand-colors */
a[href="/"]:not(footer a) img + * > :first-child {{ color: {NAME} !important; }}
a[href="/"]:not(footer a) img + * > :last-child {{ color: {TAGLINE} !important; }}
/* end */
"""
css.write_text(s, encoding="utf-8")

subprocess.run(["docker", "compose", "up", "-d", "--build", "frontend"], check=True)
print("\nDone. Press Ctrl+Shift+R.")
if not done:
    print("Banner was NOT changed: send me the home page file.")
