"""Run from the udf-v1 folder:  python3 fix_images.py"""
import pathlib, re, subprocess, sys

API = pathlib.Path("applications/node-app/src/ecommerce-api")
WEB = pathlib.Path("applications/ecommerce-frontend")
MODEL, SEED = API / "models/Product.js", API / "seed.js"

def run(*cmd, **kw):
    print(">", " ".join(cmd))
    subprocess.run(cmd, check=True, **kw)

if not MODEL.exists() or not WEB.exists():
    sys.exit("Run this from the udf-v1 folder.")
if "/products/keyboard.svg" not in SEED.read_text(encoding="utf-8"):
    sys.exit("seed.js does not use the local /products/ images. Nothing was changed.")

# 1. Product.js: valid regex that also accepts local paths such as /products/a.svg
line = r"match: [/^(\/(?!\/)|https?:\/\/|data:image\/)/i, 'Image must be an http(s) URL or a local path']"
code, n = re.subn(r"match: \[/.*'Image must be[^']*'\]", lambda m: line, MODEL.read_text(encoding="utf-8"))
if n != 1:
    sys.exit("Could not find the image 'match' line in Product.js. Nothing was changed.")
MODEL.write_text(code, encoding="utf-8")

# 2. Product pictures, with the correct SVG namespace
NS = "http://www." + "w3.org/2000/svg"
ITEMS = [
    ("keyboard", "RGB Mechanical Keyboard", "#1e293b", "#38bdf8", "⌨️"),
    ("headphones", "ANC Wireless Headphones", "#312e81", "#a78bfa", "🎧"),
    ("watch", "AMOLED Smart Watch", "#064e3b", "#34d399", "⌚"),
    ("mouse", "Wireless Gaming Mouse", "#4c0519", "#fb7185", "🖱️"),
    ("backpack", "Laptop Backpack", "#1e3a8a", "#60a5fa", "🎒"),
    ("sneakers", "Running Sneakers", "#7c2d12", "#fb923c", "👟"),
    ("speaker", "Bluetooth Speaker", "#134e4a", "#2dd4bf", "🔊"),
    ("sunglasses", "Aviator Sunglasses", "#3f3f46", "#facc15", "🕶️"),
    ("lamp", "LED Desk Lamp", "#3b0764", "#e879f9", "💡"),
    ("earbuds", "Wireless Earbuds Pro", "#0f172a", "#22d3ee", "🎵"),
    ("wallet", "Genuine Leather Wallet", "#451a03", "#f59e0b", "👛"),
    ("flask", "Steel Coffee Flask", "#14532d", "#4ade80", "🥤"),
]
out = WEB / "public/products"
out.mkdir(parents=True, exist_ok=True)
for name, title, bg, accent, icon in ITEMS:
    (out / f"{name}.svg").write_text(
        f'<svg xmlns="{NS}" width="600" height="600" viewBox="0 0 600 600">'
        f'<rect width="600" height="600" fill="{bg}"/>'
        f'<circle cx="300" cy="250" r="130" fill="{accent}" fill-opacity="0.2"/>'
        f'<text x="300" y="285" font-size="110" text-anchor="middle">{icon}</text>'
        f'<text x="300" y="460" font-family="sans-serif" font-size="28" font-weight="bold" fill="#fff" text-anchor="middle">{title}</text>'
        '</svg>', encoding="utf-8")

# 3. AdminPage: a "url" input rejects /products/... and blocks saving edits
admin = WEB / "src/pages/AdminPage.jsx"
text = admin.read_text(encoding="utf-8")
admin.write_text(text.replace('type="url" name="image"', 'type="text" name="image"'), encoding="utf-8")

# 4. Build, restart, seed
run("npm", "run", "build", cwd=str(API))
run("docker", "compose", "up", "-d", "--build", "backend", "frontend")
run("docker", "cp", str(SEED), "khairulmart-backend:/app/seed.js")
run("docker", "exec", "khairulmart-backend", "node", "seed.js")
print("\nDone. Press Ctrl+Shift+R on http://localhost:8080")
