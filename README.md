# Rice Sack Buttons

Game 44 of the GameDistribution factory. Dress-up, DIY
theme. Defold 1.14.0, HTML5 `wasm-web`, 1136x640 stretch.

A Nigerian family must dress for the rice festival photo,
but grandmother is asleep in the salon chair. Sew the
missing buttons onto every outfit from the one jar kept
in the rice sack. Each outfit follows its own pattern
rule (alternate, matching pairs, a three-colour cycle, a
mirror, colour steps, all one colour) and the jar is
shared, so a button that fits here can starve a later
outfit. That pick clinks; too many clinks wake her.

12 fittings + endless waves, 6 rotating missions, stars,
saved progress, level select, how to play, pause, mute,
undo/reset. All art original PIL-drawn
(`tools/make_art.py`, 18 sprites), all audio
numpy-synthesized (`tools/synth_audio.py`, 12 SFX + 2
music loops), no AI-generated assets.

## Proof

`python3 tools/gen_levels.py` regenerates
`main/levels.lua` and proves: the colour-order solver
wins all 12 levels with the mission at the exact
`bot_score` values; a naive player tapping colours in
order 0..3, clinking on every dead pick and never
undoing, hits the clink limit on all 12; every level has
a dead first pick. Endless waves 1-10 are winnable by
the rotated bot sequence. The Lua model
(`main/model.lua`) mirrors the Python generator, rules,
solver and endless construction exactly.

## Build

Proxies first (extender reverse proxy 127.0.0.1:8080,
egress forwarder 127.0.0.1:3129), then:

```bash
setsid nohup python3 ~/workspace/tools/extender-reverse-proxy.py \
  >/tmp/extender-rproxy.log 2>&1 &
setsid nohup python3 ~/workspace/tools/egress-proxy-forward.py \
  >/tmp/egress-forward.log 2>&1 &
cd ~/workspace/defold/projects/rice-sack-buttons
export JAVA_TOOL_OPTIONS="-Djava.net.preferIPv4Stack=true \
  -Djavax.net.ssl.trustStore=$HOME/workspace/tools/egress-truststore.jks \
  -Djavax.net.ssl.trustStorePassword=changeit"
~/workspace/defold/run-bob.sh --build-server http://127.0.0.1:8080 \
  --platform wasm-web --variant release --archive \
  --bundle-output dist/html5 resolve build bundle
```

## Verify

```bash
node verify/verify.js        # full gameplay drive, SDK 4/4
node verify/sweep_levels.js  # autoplay wins all 12, exact scores
python3 tools/make_thumbnails.py
python3 tools/pack_gd_upload.py
```

## QA aids (hidden, documented)

A autoplay bot (proven bot sequence, resets board first),
X bot-hold (stop bot), U on title unlocks all levels,
Z undo, R reset, T cycle jar colour, P/Esc pause,
M mute, arrows cycle colour, Space/Enter sew.
State is reported in `document.title` (see SPEC.md).

## Portal state

`game_id = PLACEHOLDER`: the GameDistribution portal
session is expired and the owner must sign in. Replace
PLACEHOLDER with the HEX Game ID from the portal Upload
tab, rebuild, re-verify, then upload
`dist/gd-upload/RiceSackButtons-gd-upload.zip`.
