#!/usr/bin/env python3
"""Rice Sack Buttons audio: numpy-synthesized only. 12 SFX + 2 loops.
Salon palette: button clinks, needle pops, soft chimes, hushed hum."""
import os, wave, struct
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WAV = os.path.join(ROOT, "sounds", "wav")
os.makedirs(WAV, exist_ok=True)
SR = 44100
rng = np.random.default_rng(44)

def env(n, a=0.01, d=None):
    t = np.linspace(0, 1, n)
    e = np.minimum(1, t / max(a, 1e-4))
    e *= np.exp(-3.2 * t) if d is None else np.exp(-d * t)
    return e

def tone(freq, dur, kind="sine", vol=0.5, slide=None):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = np.linspace(freq, slide, n) if slide else np.full(n, freq)
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == "sine":
        y = np.sin(ph)
    elif kind == "tri":
        y = 2 * np.abs(2 * (ph / (2 * np.pi) % 1) - 1) - 1
    elif kind == "square":
        y = np.sign(np.sin(ph)) * 0.6
    else:
        y = np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return y * env(n) * vol

def noise(dur, vol=0.4, lp=0.12):
    n = int(SR * dur)
    y = rng.standard_normal(n)
    out = np.zeros(n); acc = 0.0
    for i in range(n):
        acc += lp * (y[i] - acc); out[i] = acc
    return out / (np.max(np.abs(out)) + 1e-9) * env(n, 0.03, 2.2) * vol

def seq(notes, dur_each, kind="tri", vol=0.45):
    return np.concatenate([tone(f, dur_each, kind, vol) for f in notes])

def mix(*parts):
    n = max(len(p) for p in parts)
    y = np.zeros(n)
    for p in parts:
        y[:len(p)] += p
    return y

def write(name, y, group, gain=0.6, loop=0):
    y = np.clip(y, -0.95, 0.95)
    with wave.open(os.path.join(WAV, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(v * 32767)) for v in y))
    with open(os.path.join(ROOT, "sounds", name + ".sound"), "w") as f:
        f.write('sound: "/sounds/wav/%s.wav"\nlooping: %d\ngroup: "%s"\n'
                'gain: %.2f\npan: 0.0\nspeed: 1.0\n' % (name, loop, group, gain))
    print(name, round(len(y) / SR, 2), "s")

SFX = {
    "sfx_click": tone(760, 0.09, "tri", 0.4, 980),
    "sfx_select": tone(620, 0.12, "tri", 0.4, 840),
    "sfx_step": mix(tone(1180, 0.10, "sine", 0.42, 760),
                    noise(0.07, 0.22, 0.35)),  # needle pop
    "sfx_refuse": seq([220, 185], 0.14, "square", 0.26),
    "sfx_undo": tone(540, 0.16, "tri", 0.4, 360),
    "sfx_lamp": seq([1318, 1760], 0.11, "sine", 0.42),
    "sfx_noise": mix(tone(2637, 0.22, "sine", 0.4, 2093),
                     tone(3520, 0.16, "sine", 0.3, 2794),
                     noise(0.10, 0.3, 0.6)),  # button clink
    "sfx_plug": seq([784, 988, 1175], 0.12, "tri", 0.44),
    "sfx_star": seq([1318, 1760, 2349], 0.1, "sine", 0.4),
    "sfx_win": seq([523, 659, 784, 1046, 880, 1175], 0.16,
                   "tri", 0.48),
    "sfx_lose": seq([392, 349, 311, 262], 0.24, "tri", 0.42),
    "sfx_pause": tone(466, 0.14, "sine", 0.35, 466),
}

def music(base, pattern, dur=16.0, vol=0.30):
    step = 0.5
    n = int(SR * dur)
    y = np.zeros(n)
    scale = [0, 2, 4, 7, 9, 12, 9, 7]
    for i in range(int(dur / step)):
        f = base * 2 ** (scale[pattern[i % len(pattern)]] / 12)
        seg = tone(f, step * 0.95, "tri", vol)
        off = int(i * step * SR)
        y[off:off + len(seg)] += seg
        if i % 4 == 0:
            bass = tone(base / 2, step * 3.5, "sine", vol * 0.8)
            y[off:off + len(bass)] += bass
        if i % 2 == 1:  # soft shaker
            sh = noise(0.12, 0.10, 0.5)
            y[off:off + len(sh)] += sh
    fade = int(SR * 0.4)
    y[:fade] *= np.linspace(0, 1, fade)
    y[-fade:] *= np.linspace(1, 0, fade)
    return y

def main():
    for name, y in SFX.items():
        write(name, y, "sfx", 0.6)
    write("bgm_menu", music(233, [0, 3, 5, 7, 5, 3, 2, 3]), "music", 0.5, loop=1)
    write("bgm_game", music(262, [0, 4, 7, 4, 5, 7, 4, 2]), "music", 0.5, loop=1)
    names = list(SFX) + ["bgm_menu", "bgm_game"]
    with open(os.path.join(ROOT, "sounds", "sounds.go"), "w") as f:
        f.write('components {\n  id: "audio_manager"\n'
                '  component: "/audio/audio.script"\n}\n')
        for n in names:
            f.write('components {\n  id: "%s"\n  component: "/sounds/%s.sound"\n}\n' % (n, n))
    print("sounds:", len(names))

if __name__ == "__main__":
    main()
