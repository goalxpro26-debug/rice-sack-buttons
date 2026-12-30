#!/usr/bin/env python3
"""Rice Sack Buttons art: original PIL-drawn sprites only.
Nigerian family hair salon: warm wall, mirror, shelves,
rice sack, grandmother asleep in the chair, four outfit
variants, four button colours. No AI-generated images."""
import os, math, random
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "art")
os.makedirs(ART, exist_ok=True)
rng = random.Random(44)

SKIN = [(122, 74, 44), (96, 56, 34), (140, 90, 56),
        (84, 48, 30)]
HAIR = [(24, 18, 16), (16, 12, 12), (40, 26, 20),
        (20, 16, 14)]
CLOTH = [((196, 52, 44), (246, 198, 84)),    # red / gold dots
         ((22, 128, 126), (240, 230, 200)),  # teal stripes
         ((104, 52, 140), (246, 198, 84)),   # plum diamonds
         ((232, 148, 32), (120, 52, 40))]    # gold checks
BTN = [(206, 48, 42), (240, 178, 44), (26, 140, 136),
       (128, 64, 160)]


def save(img, name):
    img.save(os.path.join(ART, name + ".png"))
    print(name, img.size)


def person(cloth_idx, w=380, h=460):
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    skin, hair = SKIN[cloth_idx], HAIR[cloth_idx]
    base, accent = CLOTH[cloth_idx]
    cx = w // 2
    # garment: trapezoid body with sleeves
    d.polygon([(cx - 150, h), (cx - 118, 150), (cx - 52, 118),
               (cx + 52, 118), (cx + 118, 150), (cx + 150, h)],
              fill=base + (255,))
    d.polygon([(cx - 118, 150), (cx - 168, 300),
               (cx - 118, 330), (cx - 96, 190)],
              fill=base + (255,))
    d.polygon([(cx + 118, 150), (cx + 168, 300),
               (cx + 118, 330), (cx + 96, 190)],
              fill=base + (255,))
    # hands
    d.ellipse([cx - 172, 318, cx - 128, 362], fill=skin + (255,))
    d.ellipse([cx + 128, 318, cx + 172, 362], fill=skin + (255,))
    # pattern, clipped roughly inside the body
    for yy in range(170, h - 24, 44):
        half = 118 + (yy - 150) * 32 // max(1, h - 150)
        for xx in range(cx - half + 18, cx + half - 12, 44):
            if abs(xx - cx) < 42:
                continue
            if cloth_idx == 0:
                d.ellipse([xx - 9, yy - 9, xx + 9, yy + 9],
                          fill=accent + (255,))
                d.ellipse([xx - 3, yy - 3, xx + 3, yy + 3],
                          fill=base + (255,))
            elif cloth_idx == 1:
                d.rectangle([xx - 5, yy - 18, xx + 5, yy + 18],
                            fill=accent + (200,))
            elif cloth_idx == 2:
                d.polygon([(xx, yy - 14), (xx + 11, yy),
                           (xx, yy + 14), (xx - 11, yy)],
                          fill=accent + (255,))
            else:
                d.rectangle([xx - 11, yy - 11, xx + 11, yy + 11],
                            outline=accent + (255,), width=4)
    # placket strip where buttons go
    d.rectangle([cx - 34, 132, cx + 34, h - 6],
                fill=(248, 240, 222, 255))
    d.rectangle([cx - 34, 132, cx - 28, h - 6],
                fill=accent + (255,))
    d.rectangle([cx + 28, 132, cx + 34, h - 6],
                fill=accent + (255,))
    # neck + head
    d.rectangle([cx - 20, 92, cx + 20, 140], fill=skin + (255,))
    d.ellipse([cx - 54, 6, cx + 54, 122], fill=skin + (255,))
    # hair styles per variant
    if cloth_idx == 0:      # headwrap
        d.pieslice([cx - 62, -14, cx + 62, 84], 180, 360,
                   fill=accent + (255,))
        d.ellipse([cx + 34, 2, cx + 72, 40], fill=base + (255,))
    elif cloth_idx == 1:    # short crop
        d.pieslice([cx - 56, -6, cx + 56, 92], 180, 360,
                   fill=hair + (255,))
    elif cloth_idx == 2:    # braids
        d.pieslice([cx - 58, -10, cx + 58, 88], 180, 360,
                   fill=hair + (255,))
        for dx in (-58, -44, 44, 58):
            d.line([cx + dx, 40, cx + dx, 150],
                   fill=hair + (255,), width=9)
            d.ellipse([cx + dx - 6, 146, cx + dx + 6, 162],
                      fill=accent + (255,))
    else:                   # cap
        d.pieslice([cx - 58, -8, cx + 58, 86], 180, 360,
                   fill=accent + (255,))
        d.rectangle([cx - 58, 34, cx + 58, 46],
                    fill=base + (255,))
    # face: eyes, brows, smile, cheeks
    for dx in (-22, 22):
        d.ellipse([cx + dx - 6, 62, cx + dx + 6, 76],
                  fill=(24, 16, 14, 255))
        d.arc([cx + dx - 12, 46, cx + dx + 12, 64], 200, 340,
              fill=hair + (255,), width=4)
    d.arc([cx - 18, 78, cx + 18, 106], 15, 165,
          fill=(90, 40, 34, 255), width=5)
    for dx in (-38, 38):
        d.ellipse([cx + dx - 10, 80, cx + dx + 10, 94],
                  fill=(214, 110, 84, 160))
    # collar V
    d.polygon([(cx - 52, 118), (cx + 52, 118), (cx, 168)],
              fill=accent + (255,))
    d.polygon([(cx - 34, 122), (cx + 34, 122), (cx, 158)],
              fill=(248, 240, 222, 255))
    return img


def button(c, s=120):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    col = BTN[c]
    dark = tuple(int(v * 0.62) for v in col)
    light = tuple(min(255, int(v * 1.35)) for v in col)
    d.ellipse([4, 6, s - 4, s - 2], fill=dark + (255,))
    d.ellipse([4, 2, s - 4, s - 8], fill=col + (255,))
    d.ellipse([16, 14, s - 16, s - 20], outline=light + (255,),
              width=5)
    for dx, dy in ((-14, -14), (14, -14), (-14, 14), (14, 14)):
        x, y = s // 2 + dx, s // 2 + dy - 4
        d.ellipse([x - 7, y - 7, x + 7, y + 7],
                  fill=(40, 28, 24, 255))
    d.line([s // 2 - 14, s // 2 - 18, s // 2 + 14, s // 2 + 10],
           fill=(248, 240, 222, 255), width=5)
    d.line([s // 2 + 14, s // 2 - 18, s // 2 - 14, s // 2 + 10],
           fill=(248, 240, 222, 255), width=5)
    d.arc([14, 10, 64, 52], 150, 300, fill=(255, 255, 255, 190),
          width=7)
    return img


def sack(s=220):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(40, s - 8), (52, 70), (78, 34), (142, 34),
               (168, 70), (180, s - 8)], fill=(196, 158, 104, 255))
    d.polygon([(52, 70), (168, 70), (162, 104), (58, 104)],
              fill=(168, 128, 78, 255))
    for i in range(46):  # rice grains spilling at the mouth
        x = rng.randint(66, 154); y = rng.randint(24, 58)
        d.ellipse([x, y, x + 12, y + 5],
                  fill=(250, 244, 224, 255))
    # stitched patch with buttons
    d.rectangle([72, 126, 148, 190], fill=(150, 108, 66, 255))
    for x in range(76, 146, 12):
        d.line([x, 130, x + 6, 130], fill=(250, 240, 214, 255),
               width=3)
        d.line([x, 186, x + 6, 186], fill=(250, 240, 214, 255),
               width=3)
    for i, c in enumerate(BTN):
        x, y = 92 + (i % 2) * 38, 144 + (i // 2) * 34
        d.ellipse([x - 13, y - 13, x + 13, y + 13],
                  fill=c + (255,))
    return img


def grandma(s=220):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # salon chair
    d.rounded_rectangle([34, 66, 186, 196], 26,
                        fill=(92, 52, 96, 255))
    d.rounded_rectangle([48, 80, 172, 182], 20,
                        fill=(118, 70, 122, 255))
    d.rectangle([100, 192, 120, s - 4], fill=(70, 70, 78, 255))
    # body in wrapper cloth
    d.polygon([(58, 196), (72, 116), (148, 116), (162, 196)],
              fill=(22, 128, 126, 255))
    for yy in range(128, 192, 22):
        for xx in range(72, 156, 26):
            d.ellipse([xx - 6, yy - 6, xx + 6, yy + 6],
                      fill=(246, 198, 84, 255))
    # head tilted, eyes closed, grey bun + headwrap
    d.ellipse([66, 26, 154, 122], fill=(110, 66, 40, 255))
    d.pieslice([60, 8, 160, 92], 180, 360,
               fill=(196, 52, 44, 255))
    d.ellipse([138, 10, 176, 48], fill=(210, 205, 198, 255))
    for dx in (-24, 24):
        d.arc([110 + dx - 13, 62, 110 + dx + 13, 82], 20, 160,
              fill=(30, 20, 16, 255), width=5)
    d.arc([96, 88, 124, 112], 15, 165, fill=(90, 40, 34, 255),
          width=4)
    # spectacles on a cord
    d.ellipse([76, 132, 104, 156], outline=(240, 220, 160, 255),
              width=4)
    d.ellipse([116, 132, 144, 156],
              outline=(240, 220, 160, 255), width=4)
    return img


def background(w=1136, h=640):
    img = Image.new("RGB", (w, h), (244, 214, 168))
    d = ImageDraw.Draw(img)
    for y in range(h):  # warm wall gradient
        t = y / h
        d.line([0, y, w, y], fill=(int(248 - 34 * t),
                                   int(218 - 40 * t),
                                   int(172 - 36 * t)))
    # floor boards
    d.rectangle([0, h - 92, w, h], fill=(146, 96, 60))
    for x in range(0, w, 92):
        d.line([x, h - 92, x - 30, h], fill=(122, 78, 48),
               width=4)
    d.rectangle([0, h - 98, w, h - 92], fill=(110, 68, 42))
    # salon mirrors with frames
    for mx in (120, 430, 740):
        d.rounded_rectangle([mx, 66, mx + 230, 330], 18,
                            fill=(120, 76, 44))
        d.rounded_rectangle([mx + 14, 80, mx + 216, 316], 12,
                            fill=(196, 226, 224))
        d.polygon([(mx + 40, 316), (mx + 130, 80),
                   (mx + 176, 80), (mx + 86, 316)],
                  fill=(224, 242, 240))
    # shelf with bottles and spools
    d.rectangle([60, 392, 1076, 408], fill=(120, 76, 44))
    cols = [(206, 48, 42), (240, 178, 44), (26, 140, 136),
            (128, 64, 160), (240, 240, 235)]
    for i in range(18):
        x = 84 + i * 56
        c = cols[i % len(cols)]
        if i % 3 == 2:  # spool
            d.rectangle([x, 352, x + 26, 392],
                        fill=(226, 200, 160))
            for yy in range(356, 390, 7):
                d.line([x, yy, x + 26, yy], fill=c, width=4)
        else:           # bottle
            d.rounded_rectangle([x, 340, x + 28, 392], 7,
                                fill=c)
            d.rectangle([x + 9, 326, x + 19, 342],
                        fill=(70, 52, 40))
    # bunting
    pts = []
    for x in range(0, w + 1, 24):
        y = 26 + int(20 * math.sin(x / w * math.pi))
        pts.append((x, y))
    d.line(pts, fill=(110, 68, 42), width=3)
    for i, x in enumerate(range(40, w - 20, 76)):
        y = 26 + int(20 * math.sin(x / w * math.pi))
        d.polygon([(x, y), (x + 38, y + 4), (x + 19, y + 44)],
                  fill=cols[i % len(cols)])
    # wall clock
    d.ellipse([1016, 96, 1104, 184], fill=(250, 244, 226),
              outline=(120, 76, 44), width=7)
    d.line([1060, 140, 1060, 112], fill=(60, 40, 30), width=6)
    d.line([1060, 140, 1082, 152], fill=(60, 40, 30), width=6)
    return img


def title_art(w=520, h=279):
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([4, 4, w - 4, h - 4], 24,
                        fill=(250, 232, 196, 255))
    for i, x in enumerate((86, 226, 366)):
        p = person(i, 190, 230)
        img.alpha_composite(p, (x - 95, 34))
    sk = sack().resize((130, 130), Image.LANCZOS)
    img.alpha_composite(sk, (8, h - 126))
    gm = grandma().resize((120, 120), Image.LANCZOS)
    img.alpha_composite(gm, (w - 124, h - 118))
    for c in range(4):
        b = button(c, 54)
        img.alpha_composite(b, (196 + c * 62, h - 62))
    return img


def star(s=96):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pts = []
    for i in range(10):
        r = s * 0.46 if i % 2 == 0 else s * 0.20
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((s / 2 + r * math.cos(a),
                    s / 2 + r * math.sin(a)))
    d.polygon(pts, fill=(246, 190, 52, 255))
    d.line(pts + [pts[0]], fill=(176, 120, 24, 255), width=4)
    return img


def lock(s=72):
    img = Image.new("RGBA", (s, int(s * 1.22)), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.arc([14, 4, s - 14, 52], 180, 360, fill=(90, 90, 100, 255),
          width=9)
    d.rounded_rectangle([6, 34, s - 6, s + 12], 10,
                        fill=(120, 124, 134, 255))
    d.ellipse([s // 2 - 8, 52, s // 2 + 8, 68],
              fill=(50, 50, 58, 255))
    d.rectangle([s // 2 - 4, 62, s // 2 + 4, 78],
                fill=(50, 50, 58, 255))
    return img


def check(s=72):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([3, 3, s - 3, s - 3], fill=(46, 158, 82, 255))
    d.line([(18, 38), (31, 52), (55, 22)],
           fill=(255, 255, 255, 255), width=10)
    return img


def particle(s=28):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([2, 2, s - 2, s - 2], fill=(255, 255, 255, 255))
    return img


def spool(s=120):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([34, 14, 86, 106], fill=(226, 200, 160, 255))
    for yy in range(24, 100, 9):
        d.line([34, yy, 86, yy], fill=(206, 48, 42, 255),
               width=6)
    d.rectangle([26, 6, 94, 20], fill=(160, 116, 72, 255))
    d.rectangle([26, 100, 94, 114], fill=(160, 116, 72, 255))
    d.line([(86, 60), (112, 84), (104, 108)],
           fill=(206, 48, 42, 255), width=4)
    return img


def mirror(s=140):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([18, 6, s - 18, s - 34], 16,
                        fill=(120, 76, 44, 255))
    d.rounded_rectangle([30, 18, s - 30, s - 46], 10,
                        fill=(196, 226, 224, 255))
    d.polygon([(44, s - 46), (84, 18), (104, 18),
               (64, s - 46)], fill=(224, 242, 240, 255))
    d.rectangle([s // 2 - 8, s - 34, s // 2 + 8, s - 6],
                fill=(92, 56, 32, 255))
    return img


def main():
    save(background(), "background")
    save(title_art(), "title")
    for i in range(4):
        save(person(i), "person%d" % i)
    for c in range(4):
        save(button(c), "button%d" % c)
    save(sack(), "sack")
    save(grandma(), "grandma")
    save(star(), "star")
    save(lock(), "lock")
    save(check(), "check")
    save(particle(), "particle")
    save(spool(), "spool")
    save(mirror(), "mirror")
    names = (["background", "title"]
             + ["person%d" % i for i in range(4)]
             + ["button%d" % c for c in range(4)]
             + ["sack", "grandma", "star", "lock", "check",
                "particle", "spool", "mirror"])
    with open(os.path.join(ART, "atlas.atlas"), "w") as f:
        for n in names:
            f.write('images {\n  image: "/art/%s.png"\n}\n' % n)
    print("sprites:", len(names))


if __name__ == "__main__":
    main()
