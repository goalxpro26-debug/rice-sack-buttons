# Rice Sack Buttons - spec

Game 44, Dress-up, DIY theme. Defold 1.14.0, HTML5
`wasm-web`, 1136x640 stretch. GD SDK vendored in
`gamedistribution/`, game_id PLACEHOLDER (portal session
expired since Nov 27).

Antialgorithm seed: steal / it must be done in silence /
a family / a rule that changes / a hair salon / Nigeria /
rice. Default rejected: theme-match boutique outfit
picker. Move: grandmother asleep in the salon chair, sew
missing buttons from the shared rice-sack jar onto family
outfits, each garment follows a changing pattern rule,
greedy picks starve later garments and dead picks clink
toward waking her.

## Mechanic

2-4 family outfits per fitting, 4-6 missing buttons each.
Tap a jar colour to sew it into the next empty hole.
Rules: alt (never two alike), same (all one colour),
pairs (matching pairs, pairs differ), steps (red, gold,
teal, plum, red...), cycle (three-colour cycle repeated),
mirror (palindrome, neighbours differ). The jar is shared
across outfits with 2-3 decoy buttons. A pick that cannot
lead to a full solution (solver-checked) is refused with a
clink; 4 clinks lose. Empty jar colour refused free.
Undo unpicks (counts), reset restarts the fitting.
Score = 150 + 10 x buttons - 15 x clinks - 5 x undos
+ 150 if mission complete. Stars: 3 at zero clinks with
mission, 2 at at most 1 clink or mission, else 1.

## Missions (one per level, cycle of six)

- quiet: at most param clinks
- rainbow: sew all 4 colours
- thrifty: leave at least param buttons in the jar
- pairs: at least param matching neighbours
- bold: sew at least param buttons of colour param2
- gentle: clinks + undos at most param

Generator, param logic and solver: `tools/gen_levels.py`
(colour-order DFS with memo, mirrored exactly by
`main/model.lua`). The naive in-order tapper hits the
clink limit on all 12 levels. Endless: the 12 templates
cycle with colours rotated by wave, clink limit shrinks
by 1 per cycle (floor 2), 3 fails end the run.

## Screens and input

Title (PLAY / LEVELS / ENDLESS / HOW TO PLAY / sound),
how-to overlay, level select with locks and stars, play
(family member with button strip, rule card, family
queue, jar, clink meter, UNDO/RESET, pause, mute, menu),
win panel (stars, score, NEXT/REPLAY/MENU), lose panel
(TRY AGAIN/MENU), pause overlay (RESUME/RESTART/MENU),
run-over (NEW RUN/MENU). Keys: arrows cycle jar colour,
Space/Enter sew, T cycle, P/Esc pause, M mute, Z undo,
R reset. QA aids: A autoplay bot, X bot-hold, U unlock.

## Ads (GD)

Pre-roll on first Play tap only, interstitial on Next
after a level/wave complete. SDK_GAME_PAUSE pauses +
mutes; SDK_GAME_START / CONTENT_RESUME_REQUESTED resumes;
SDK_ERROR / AD_ERROR / AD_SDK_CANCELED resume if
ad-paused. Stale-pause fix: show_play and show_title
reset paused, user_paused and ad_paused. All
pcall-guarded in `main/gd_ads.lua`.

## Save

`sys.get_save_file("rice-sack-buttons",
"rice-sack-buttons.save")`: unlocked, stars per level,
endless best wave/score, muted, played_once.

## document.title state (verify harness)

RSB|screen=|level=|placed=|slots=|gi=|garments=|clinks=|
limit=|jar=|sel=|mission=|param=|missionok=|score=|
stars=|unlocked=|endless=|wave=|fails=|paused=|muted=|
auto=|dbg=

## Assets

Art: original PIL-drawn (`tools/make_art.py`, 18 sprites).
Audio: numpy-synthesized (`tools/synth_audio.py`, 12 SFX +
2 music loops). No AI-generated images, text or audio.
English only, no external links, no non-GD ads, no
watermarks.
