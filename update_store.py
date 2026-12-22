"""Run from the udf-v1 folder:  python3 update_store.py   (safe to run again)"""
import json, pathlib, re, subprocess, sys

WEB = pathlib.Path("applications/ecommerce-frontend")
SRC, PICS = WEB / "src", WEB / "public/products"
SEED = pathlib.Path("applications/node-app/src/ecommerce-api/seed.js")

SKY = "#7ACFD9"     # Benjamin Moore Baby Boy Blue 2056-50 (screen value)
PURPLE = "#7E22CE"  # "KhairulMart"
BLACK = "#000000"   # Bangla tagline

# photo file name, product name, category, price, discount price, flash sale
NEW = [
    ("monitor", "24-inch Full HD Monitor", "Electronics", 16500, 14200, False),
    ("webcam", "1080p HD Webcam", "Electronics", 2800, 2200, False),
    ("router", "Dual Band Wi-Fi Router", "Electronics", 3200, 2650, False),
    ("ssd", "Portable SSD 1TB", "Electronics", 9500, 8200, False),
    ("powerbank", "20000mAh Power Bank", "Gadgets", 2500, 1850, True),
    ("tripod", "Mobile Phone Tripod", "Gadgets", 1400, 990, False),
    ("drone", "Mini Camera Drone", "Gadgets", 8900, 7500, False),
    ("tshirt", "Cotton Crew Neck T-Shirt", "Fashion", 750, 550, False),
    ("jeans", "Slim Fit Denim Jeans", "Fashion", 1850, 1450, False),
    ("handbag", "Ladies Leather Handbag", "Fashion", 3200, 2390, True),
    ("cap", "Classic Baseball Cap", "Fashion", 550, 390, False),
    ("kettle", "Electric Kettle 1.8L", "Home & Living", 1600, 1190, True),
    ("blender", "Kitchen Blender 600W", "Home & Living", 3500, 2890, False),
    ("clock", "Silent Wall Clock", "Home & Living", 1100, 850, False),
    ("cookware", "Non-Stick Frying Pan", "Home & Living", 1300, 990, False),
]

if not SRC.is_dir() or not SEED.exists():
    sys.exit("Run this from the udf-v1 folder.")
problems = []
read = lambda p: p.read_text(encoding="utf-8")
write = lambda p, s: p.write_text(s, encoding="utf-8")

# 1. Blank space in cards: a tall photo must not stretch the square box
card = SRC / "components/ProductCard.jsx"
s = read(card)
if "absolute inset-0 h-full w-full object-cover" not in s:
    if 'className="h-full w-full object-cover"' in s:
        write(card, s.replace('className="h-full w-full object-cover"', 'className="absolute inset-0 h-full w-full object-cover"'))
    else:
        problems.append("ProductCard.jsx: image line not found")

# 2. Banner colour (dark text, because white is hard to read on light blue)
def banner():
    for f in SRC.rglob("*.jsx"):
        s = read(f)
        at = s.find("Big deals")
        if at < 0:
            continue
        if f"bg-[{SKY}]" in s:
            return True
        boxes = [m for m in re.finditer(r'className="([^"]*)"', s[:at]) if re.search(r"\bbg-(gradient|linear|\[|pink|rose|brand|primary)", m[1])]
        if not boxes:
            return False
        m = boxes[-1]
        keep = [c for c in m[1].split() if not re.match(r"(bg|from|via|to)-|text-white$", c)]
        new = " ".join(keep + [f"bg-[{SKY}]", "text-slate-900"])
        write(f, s[:m.start(1)] + new + s[m.end(1):])
        return True
    return False
if not banner():
    problems.append("Banner colour: could not find the banner box")

# 3. Header text colours
def colour(word, value):
    files = [f for f in SRC.rglob("*.jsx") if re.search("nav|header", f.name, re.I)]
    for f in files:
        s = read(f)
        m = re.search(r"<(span|p|h1|h2|div|small)\b([^<>]*)>\s*" + word, s)
        if m:
            if "style=" not in m[2]:
                i = m.start(2)
                write(f, s[:i] + " style={{ color: '%s' }}" % value + s[i:])
            return
    problems.append(f"Header: could not find '{word}' in the navbar file")
colour("KhairulMart", PURPLE)
colour("পছন্দ", BLACK)

# 4. Products: add to seed.js (for AWS later) and to the running database
photos = {f.stem.lower(): "/products/" + f.name for f in PICS.iterdir()
          if f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")}
items = []
for key, name, cat, price, sale, flash in NEW:
    p = dict(name=name, description=f"{name} with quality checked build.", category=cat,
             price=price, discountPrice=sale, stock=25, rating=4.6, isFlashSale=flash)
    if key in photos:
        p["image"] = photos[key]
    items.append(p)

seed = re.sub(r",\n  /\*more\*/.*?/\*end\*/", "", read(SEED), flags=re.S)
end = re.search(r"\n\s*\];", seed)
if end:
    block = ",\n  /*more*/\n  " + ",\n  ".join(json.dumps(p) for p in items) + "\n  /*end*/"
    write(SEED, seed[:end.start()].rstrip().rstrip(",") + block + seed[end.start():])
else:
    problems.append("seed.js: product list not found")

js = """
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./dist/models/Product');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const item of %s) {
    const old = await Product.findOne({ name: item.name });
    if (!old) await Product.create(item);
    else if (item.image) await Product.updateOne({ _id: old._id }, { image: item.image });
  }
  console.log('Total products:', await Product.countDocuments());
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
""" % json.dumps(items)

subprocess.run(["docker", "compose", "up", "-d", "--build", "frontend"], check=True)
subprocess.run(["docker", "exec", "-w", "/app", "khairulmart-backend", "node", "-e", js], check=True)

missing = [k for k, *_ in NEW if k not in photos]
print("\nPhotos still needed:", ", ".join(missing) or "none")
print("Could not change:" if problems else "All changes applied.", *problems, sep="\n  ")
