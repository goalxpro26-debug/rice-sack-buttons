#!/usr/bin/env python3
"""Rice Sack Buttons thumbnails from the real gameplay screenshot
verify/11-thumb-source.png. Bold outlined title on 512x384,
512x512, 1280x720; none on 1280x550; 200x120 is a clean
gameplay crop with no text, logo or buttons."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "verify", "11-thumb-source.png")
OUT = os.path.join(ROOT, "dist", "gd-upload")
os.makedirs(OUT, exist_ok=True)
TITLE = "RICE SACK BUTTONS"

def font(sz):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
              "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

def cover(img, w, h, focus_y=0.45):
    scale = max(w / img.width, h / img.height)
    nw, nh = int(img.width * scale + 0.5), int(img.height * scale + 0.5)
    r = img.resize((nw, nh), Image.LANCZOS)
    x = (nw - w) // 2
    y = int((nh - h) * focus_y)
    return r.crop((x, y, x + w, y + h))

def titled(img, w, h):
    out = cover(img, w, h)
    d = ImageDraw.Draw(out, "RGBA")
    band = int(h * 0.20)
    d.rectangle([0, h - band, w, h], fill=(24, 16, 20, 255))
    size = int(w * 0.085)
    f = font(size)
    while d.textlength(TITLE, font=f) > w * 0.94 and size > 12:
        size -= 2
        f = font(size)
    tw = d.textlength(TITLE, font=f)
    d.text(((w - tw) / 2, h - band + (band - size) / 2 - 2), TITLE,
           font=f, fill=(250, 240, 214), stroke_width=max(2, size // 14),
           stroke_fill=(20, 30, 34))
    return out

def main():
    src = Image.open(SRC).convert("RGB")
    print("source", src.size)
    jobs = [
        ("thumb-512x384.jpg", titled(src, 512, 384)),
        ("thumb-512x512.jpg", titled(src, 512, 512)),
        ("thumb-1280x720.jpg", titled(src, 1280, 720)),
        ("thumb-1280x550.jpg", cover(src, 1280, 550)),
    ]
    # Clean crop: family member and sewn buttons only, no
    # HUD, side panel, text or UI buttons in frame. The
    # rule card sits at y 532..584 in GUI coords, i.e.
    # image y 56..108, so start below it.
    crop = src.crop((150, 120, 570, 520))
    jobs.append(("thumb-200x120.jpg",
                 crop.resize((200, 120), Image.LANCZOS)))
    for name, img in jobs:
        path = os.path.join(OUT, name)
        img.save(path, "JPEG", quality=90)
        print(name, img.size, os.path.getsize(path))

if __name__ == "__main__":
    main()
