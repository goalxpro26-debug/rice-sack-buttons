#!/usr/bin/env python3
"""Rice Sack Buttons level generator + proof.

Mechanic: sew missing buttons onto family outfits from one
shared jar (the rice sack). Each garment follows a pattern
rule; the jar is shared, so a colour that fits this garment
can starve a later one. A tap that cannot lead to a full
solution clinks (grandmother asleep in the salon chair);
clink limit loses.

Proof per level: the colour-order solver (mirrored exactly
by main/model.lua) wins with the mission at bot_score; a
naive player who taps colours in order 0..3, clinking on
every dead pick and never undoing, reaches the clink limit
before finishing; at least one first pick is a dead end.
Endless waves cycle the 12 templates with rotated colours
and a shrinking clink limit, so waves 1-10 stay winnable
by the rotated bot sequence (checked here).
"""
import json, os, random, sys
sys.setrecursionlimit(10000)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ["Adaeze", "Chidi", "Ngozi", "Emeka", "Funke", "Tunde"]
CLOTH = ["ankara dots", "stripe tunic", "diamond dress",
         "check blouse"]
RULES = ["alt", "same", "pairs", "steps", "cycle", "mirror"]
MISSIONS = ["quiet", "rainbow", "thrifty", "pairs", "bold",
            "gentle"]
# (garment rules, slots, mission) per level
CONFIG = [
    (["alt", "same"], [4, 4], "quiet"),
    (["alt", "pairs"], [4, 5], "rainbow"),
    (["pairs", "steps", "alt"], [4, 4, 5], "thrifty"),
    (["cycle", "alt", "pairs"], [5, 4, 5], "pairs"),
    (["steps", "mirror", "same"], [5, 5, 4], "bold"),
    (["mirror", "cycle", "alt"], [5, 5, 5], "gentle"),
    (["alt", "pairs", "steps"], [6, 5, 5], "quiet"),
    (["cycle", "mirror", "pairs"], [6, 6, 5], "rainbow"),
    (["pairs", "alt", "cycle", "same"], [5, 5, 4, 5],
     "thrifty"),
    (["steps", "mirror", "alt", "pairs"], [5, 6, 5, 5],
     "pairs"),
    (["mirror", "cycle", "steps", "alt"], [6, 5, 6, 5],
     "bold"),
    (["cycle", "pairs", "mirror", "steps"], [6, 6, 6, 5],
     "gentle"),
]
LIMIT = 4


def local_ok(rule, slots, seq, c):
    p = len(seq)
    if rule == "alt":
        return p == 0 or c != seq[-1]
    if rule == "same":
        return p == 0 or c == seq[0]
    if rule == "pairs":
        if p % 2 == 1:
            return c == seq[p - 1]
        return p == 0 or c != seq[p - 2]
    if rule == "steps":
        return p == 0 or c == (seq[-1] + 1) % 4
    if rule == "cycle":
        if p < 3:
            return c not in seq
        return c == seq[p - 3]
    if rule == "mirror":
        if p < (slots + 1) // 2:
            return p == 0 or c != seq[-1]
        return c == seq[slots - 1 - p]
    raise ValueError(rule)


def solve(garments, jar, gi=0, seq=(), memo=None):
    """First full solution, colours tried 0..3 (Lua parity).
    garments: list of (rule, slots). Returns flat list/None."""
    if memo is None:
        memo = {}
    if gi >= len(garments):
        return []
    rule, slots = garments[gi]
    if len(seq) == slots:
        return solve(garments, jar, gi + 1, (), memo)
    key = (gi, seq, jar)
    if key in memo:
        return memo[key]
    out = None
    for c in range(4):
        if jar[c] > 0 and local_ok(rule, slots, seq, c):
            nj = list(jar); nj[c] -= 1
            rest = solve(garments, tuple(nj), gi,
                         seq + (c,), memo)
            if rest is not None:
                out = [c] + rest
                break
    memo[key] = out
    return out


def feasible(garments, jar, gi, seq):
    return solve(garments, tuple(jar), gi, tuple(seq)) \
        is not None


def stats(flat, garments):
    counts = [0, 0, 0, 0]
    pairs = 0
    i = 0
    for _rule, slots in garments:
        part = flat[i:i + slots]; i += slots
        for c in part:
            counts[c] += 1
        for a, b in zip(part, part[1:]):
            if a == b:
                pairs += 1
    return counts, pairs


def mission_param(mission, flat, garments, decoys):
    counts, pairs = stats(flat, garments)
    if mission == "quiet":
        return 1, 0, True
    if mission == "gentle":
        return 1, 0, True
    if mission == "rainbow":
        return 4, 0, all(v > 0 for v in counts)
    if mission == "thrifty":
        return decoys, 0, decoys >= 2
    if mission == "pairs":
        return pairs, 0, pairs >= 2
    if mission == "bold":
        c = max(range(4), key=lambda k: counts[k])
        return counts[c], c, counts[c] >= 4
    raise ValueError(mission)


def naive_clinks(garments, jar, limit):
    """Tap colours 0..3 in order each slot; dead picks clink,
    never undo. Returns clinks when limit hit or finished."""
    jar = list(jar)
    clinks = 0
    for gi, (rule, slots) in enumerate(garments):
        seq = []
        while len(seq) < slots:
            placed = False
            for c in range(4):
                if jar[c] == 0 or not local_ok(
                        rule, slots, seq, c):
                    continue
                nj = list(jar); nj[c] -= 1
                if feasible(garments, nj, gi, seq + [c]):
                    jar = nj; seq.append(c); placed = True
                    break
                clinks += 1
                if clinks >= limit:
                    return clinks
            if not placed:
                return limit  # stuck counts as failure
    return clinks


def random_seq(rule, slots, rng):
    seq = []
    def go():
        if len(seq) == slots:
            return True
        order = list(range(4)); rng.shuffle(order)
        for c in order:
            if local_ok(rule, slots, seq, c):
                seq.append(c)
                if go():
                    return True
                seq.pop()
        return False
    assert go()
    return seq


def gen_level(n, rules, slot_list, mission):
    garments = list(zip(rules, slot_list))
    total = sum(slot_list)
    for attempt in range(20000):
        rng = random.Random(44000 + n * 1000 + attempt)
        intended = []
        for rule, slots in garments:
            intended += random_seq(rule, slots, rng)
        counts, _ = stats(intended, garments)
        decoys = rng.choice([2, 2, 3])
        jar = list(counts)
        for _ in range(decoys):
            jar[rng.randrange(4)] += 1
        sol = solve(garments, tuple(jar))
        if sol is None or len(sol) != total:
            continue
        param, param2, ok = mission_param(
            mission, sol, garments, decoys)
        if not ok:
            continue
        if naive_clinks(garments, jar, LIMIT) < LIMIT:
            continue
        bad_first = -1
        for c in range(4):
            if jar[c] > 0 and local_ok(rules[0], slot_list[0],
                                       [], c):
                nj = list(jar); nj[c] -= 1
                if not feasible(garments, nj, 0, [c]):
                    bad_first = c
                    break
        if bad_first < 0:
            continue
        score = 150 + 10 * total + 150
        return {
            "n": n, "limit": LIMIT, "mission": mission,
            "param": param, "param2": param2,
            "bot_score": score, "bot_seq": "".join(
                str(c) for c in sol),
            "bad_first": bad_first, "jar": jar,
            "decoys": decoys,
            "garments": [
                {"rule": r, "slots": s,
                 "who": (n + i) % len(NAMES),
                 "cloth": (n + 2 * i) % 4}
                for i, (r, s) in enumerate(garments)],
            "attempt": attempt,
        }
    raise SystemExit("no level %d found" % n)


def endless_wave(wave, levels):
    lv = levels[(wave - 1) % 12]
    cycle = (wave - 1) // 12
    rot = wave % 4
    jar = [0, 0, 0, 0]
    for c in range(4):
        jar[(c + rot) % 4] = lv["jar"][c]
    seq = [(int(ch) + rot) % 4 for ch in lv["bot_seq"]]
    garments = [(g["rule"], g["slots"]) for g in lv["garments"]]
    # rotated bot sequence must still satisfy every rule and
    # the jar (steps wraps mod 4, so rotation preserves it)
    i = 0
    for rule, slots in garments:
        part = seq[i:i + slots]; i += slots
        for p, c in enumerate(part):
            assert local_ok(rule, slots, part[:p], c), wave
    counts, _ = stats(seq, garments)
    assert all(counts[c] <= jar[c] for c in range(4)), wave
    return {"wave": wave, "template": lv["n"], "rot": rot,
            "limit": max(2, LIMIT - cycle),
            "bot_score": lv["bot_score"]}


def main():
    levels = [gen_level(i + 1, *CONFIG[i]) for i in range(12)]
    waves = [endless_wave(w, levels) for w in range(1, 11)]
    for lv in levels:
        print("L%d %s param=%d param2=%d jar=%s seq=%s "
              "score=%d bad_first=%d attempt=%d" % (
                  lv["n"], lv["mission"], lv["param"],
                  lv["param2"], lv["jar"], lv["bot_seq"],
                  lv["bot_score"], lv["bad_first"],
                  lv["attempt"]))
    print("endless waves 1-10 winnable, scores",
          [w["bot_score"] for w in waves])
    lines = ["-- Generated by tools/gen_levels.py. "
             "Do not edit.", "local M = {}", "M.LEVELS = {"]
    for lv in levels:
        gs = ", ".join(
            '{ rule = "%s", slots = %d, who = %d, cloth = %d }'
            % (g["rule"], g["slots"], g["who"], g["cloth"])
            for g in lv["garments"])
        lines.append(
            '  { n = %d, limit = %d, mission = "%s", '
            'param = %d, param2 = %d, bot_score = %d, '
            'bad_first = %d, jar = { %s }, bot_seq = "%s", '
            'garments = { %s } },' % (
                lv["n"], lv["limit"], lv["mission"], lv["param"],
                lv["param2"], lv["bot_score"], lv["bad_first"],
                ", ".join(str(v) for v in lv["jar"]),
                lv["bot_seq"], gs))
    lines += ["}", "return M", ""]
    with open(os.path.join(ROOT, "main", "levels.lua"),
              "w") as f:
        f.write("\n".join(lines))
    with open(os.path.join(ROOT, "tools",
                           "levels_proof.json"), "w") as f:
        json.dump({"levels": levels, "endless": waves}, f,
                  indent=1)
    print("wrote main/levels.lua + tools/levels_proof.json")


if __name__ == "__main__":
    main()
