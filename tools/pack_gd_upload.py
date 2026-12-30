#!/usr/bin/env python3
"""Rice Sack Buttons GameDistribution upload pack.
Zip of the HTML5 bundle with index.html at root, thumbnails,
listing copy. Zero em/en dashes in all copy (asserted)."""
import os, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "dist", "gd-upload")
os.makedirs(OUT, exist_ok=True)

DESCRIPTION = (
    "The family must dress for the rice festival photo, but "
    "grandmother is asleep in the salon chair. Sew the "
    "missing buttons onto every outfit from the one jar "
    "kept in the rice sack. Each outfit follows a pattern "
    "rule, the jar is shared, and a careless pick clinks. "
    "Too many clinks and grandmother wakes!"
)
DESCRIPTION_LONG = (
    "Rice Sack Buttons is a cozy dress-up puzzle in a "
    "Nigerian family hair salon. The rice festival photo "
    "is today, every outfit is missing its buttons, and "
    "grandmother is asleep in the salon chair, so the "
    "sewing has to happen in silence.\n\n"
    "Tap a button from the jar kept in the rice sack to "
    "sew it into the next empty hole. Each outfit follows "
    "its own pattern rule: alternate colours, matching "
    "pairs, a three-colour cycle, a mirror pattern, "
    "colour steps, or all one colour. The jar is shared "
    "by the whole family, so a button that fits this "
    "outfit can starve a later one. That pick clinks, "
    "and too many clinks wake grandmother.\n\n"
    "12 fittings plus endless waves, 6 rotating missions, "
    "star ratings, undo and reset, pause and mute, and "
    "saved progress. Original hand drawn art and "
    "synthesized audio."
)
INSTRUCTIONS = (
    "Tap a jar button to sew it into the next empty hole, "
    "or pick with the arrow keys and press Space. Follow "
    "the pattern rule on the card for each outfit. The jar "
    "is shared, so plan ahead: a pick that starves a "
    "later outfit clinks. Z unpicks, R resets. Finish "
    "every outfit and the mission for bonus points."
)
TAGS = ["matching", "logic", "thinking", "relaxing",
        "point-and-click"]
ACTIVATION = """Game: Rice Sack Buttons
Genre: Dress-up
Sub Type: Javascript
Language: English
Age Group: check all five Age Groups
Intended Target Audience: Male and Female
HTTPS Ready: checked
game_id: PLACEHOLDER (replace with the HEX Game ID from the portal Upload tab, rebuild, re-verify, re-zip)
Change Log v1.0.0: First release. 12 fittings plus endless waves, sew missing buttons from the shared rice sack jar onto family outfits, each with its own pattern rule, quietly so grandmother stays asleep, 6 rotating missions, stars and saved progress.
Activation: upload the zip, save the listing, check HTTPS Ready, preview in the portal iframe, watch a complete ad, re-read Age Group and Intended Target Audience on the saved edit page, then Request Activation. Weekly limit is 2 submissions.
"""


def find_bundle():
    base = os.path.join(ROOT, "dist", "html5")
    for c in [os.path.join(base, "Rice Sack Buttons"), base]:
        if os.path.exists(os.path.join(c, "index.html")):
            return c
    for d in sorted(os.listdir(base)):
        c = os.path.join(base, d)
        if os.path.exists(os.path.join(c, "index.html")):
            return c
    raise SystemExit("no bundle under dist/html5 (build first)")


def main():
    for label, text in [("description", DESCRIPTION),
                        ("description-long", DESCRIPTION_LONG),
                        ("instructions", INSTRUCTIONS),
                        ("activation", ACTIVATION)]:
        assert "\u2014" not in text and "\u2013" not in text, label
    assert 200 <= len(DESCRIPTION) <= 500, len(DESCRIPTION)
    assert 200 <= len(INSTRUCTIONS) <= 500, len(INSTRUCTIONS)
    bundle = find_bundle()
    zip_path = os.path.join(OUT, "RiceSackButtons-gd-upload.zip")
    entries = 0
    with zipfile.ZipFile(zip_path, "w",
                         zipfile.ZIP_DEFLATED) as z:
        for dirpath, _dirs, files in os.walk(bundle):
            for f in sorted(files):
                full = os.path.join(dirpath, f)
                arc = os.path.relpath(full, bundle)
                z.write(full, arc)
                entries += 1
    with zipfile.ZipFile(zip_path) as z:
        bad = z.testzip()
        names = z.namelist()
    assert bad is None, bad
    assert "index.html" in names, names
    print("zip", zip_path, os.path.getsize(zip_path), "bytes,",
          entries, "entries, testzip clean, index.html at root")
    files = {
        "description.txt": DESCRIPTION + "\n",
        "description-long.txt": DESCRIPTION_LONG + "\n",
        "instructions.txt": INSTRUCTIONS + "\n",
        "tags.txt": "\n".join(TAGS) + "\n",
        "activation.txt": ACTIVATION,
    }
    for name, text in files.items():
        with open(os.path.join(OUT, name), "w") as f:
            f.write(text)
        print(name, len(text), "chars")
    print("description chars", len(DESCRIPTION),
          "instructions chars", len(INSTRUCTIONS))
    print("tags", ", ".join(TAGS))
    for name in sorted(os.listdir(OUT)):
        print("pack:", name,
              os.path.getsize(os.path.join(OUT, name)))


if __name__ == "__main__":
    main()
