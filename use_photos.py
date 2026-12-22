"""Run from the udf-v1 folder:  python3 use_photos.py"""
import json, pathlib, re, subprocess, sys

DIR = pathlib.Path("applications/ecommerce-frontend/public/products")
SEED = pathlib.Path("applications/node-app/src/ecommerce-api/seed.js")
# file name -> word that appears in the product name
KEYS = {"keyboard": "Keyboard", "headphones": "Headphones", "watch": "Watch", "mouse": "Mouse",
        "backpack": "Backpack", "sneakers": "Sneakers", "speaker": "Speaker", "sunglasses": "Sunglasses",
        "lamp": "Lamp", "earbuds": "Earbuds", "wallet": "Wallet", "flask": "Flask"}

if not DIR.is_dir():
    sys.exit("Run this from the udf-v1 folder.")

found = {}
for f in sorted(DIR.iterdir()):
    name = f.stem.lower()
    if name in KEYS and f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
        found[name] = "/products/" + f.name
if not found:
    sys.exit(f"No photos found in {DIR}. Save them as keyboard.jpg, watch.jpg, ...")
print("Photos found:", ", ".join(found))
print("Still missing:", ", ".join(k for k in KEYS if k not in found) or "none")

# keep seed.js in step, so reseeding does not bring the drawings back
seed = SEED.read_text(encoding="utf-8")
for name, path in found.items():
    seed = re.sub(rf"/products/{name}\.\w+", path, seed)
SEED.write_text(seed, encoding="utf-8")

# update only the image of each product (nothing is deleted)
js = """
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./dist/models/Product');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const [word, image] of %s) {
    const r = await Product.updateMany({ name: new RegExp('\\\\b' + word + '\\\\b', 'i') }, { image });
    console.log(word, '->', image, '(' + r.matchedCount + ' product)');
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
""" % json.dumps([[KEYS[n], p] for n, p in found.items()])

subprocess.run(["docker", "compose", "up", "-d", "--build", "frontend"], check=True)
subprocess.run(["docker", "exec", "-w", "/app", "khairulmart-backend", "node", "-e", js], check=True)
print("\nDone. Press Ctrl+Shift+R on http://localhost:8080")
