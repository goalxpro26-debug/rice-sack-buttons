# Rice Sack Buttons - GamePix conversion notes

GamePix build: upload pack `dist/gpx-upload/` (zip
5,330,297 bytes, cover 1360x850, icon 256x256,
description/instructions/tags). GamePix SDK v3, manual
lifecycle. No GameDistribution portal entry yet (game_id was
PLACEHOLDER; GD pack in `dist/gd-upload/` untouched,
md5-verified before/after). Converted Dec 29, 2026 (owner
standing authorization Dec 27; dashboard submission is the
parent step).

## Changes

- `main/gpx.lua` + `tools/inject_gamepix.py`: copied verbatim
  from Planks Before Dawn (soundOff/soundOn handlers in all
  three SDK v3 forms, `__gpx_sound_off` polled in update,
  player mute never overwrites saved preference).
- `main/game.script`: GD listener removed; `update()` polls
  `gpx.poll_paused()` / `gpx.poll_sound_off()`;
  interstitial pre-roll on first Play/Endless and on Next;
  `gpx.loaded()` in show_title; `gpx.game_start()` in
  start_level/start_wave; happy/sad moments on win/lose;
  `apply_mute` = saved OR ad OR user OR player mute.
- `main/gui.gui_script`: `set_player_mute` handler added,
  `pmuted=` in verify title string, `player_muted` init.
  ad_pause/ad_resume already existed. No timed banner or
  backing box in this game (audited). Zero colon functions.
- `main/gd_ads.lua` deleted; `game.project` GD lines removed;
  `gamedistribution/` moved to sibling
  `rice-sack-buttons-gd-extension/`.
- Save already correct: `sys.get_save_file(
  "rice-sack-buttons", "rice-sack-buttons.save")`,
  reload-proven (muted 1->1, unlocked 12->12, IndexedDB
  `/data/.rice-sack-buttons/rice-sack-buttons.save`). GD pack
  carries no save defect.

## Build + verify

Disk quota (EDQUOT) blocked in-workspace builds Dec 29:
built and verified in a /tmp copy, pack synced back after
freeing regenerable verify screenshots of live games and
zentra-daily/dist. Bundle dir `dist/html5/Rice Sack
Buttons/` is NOT synced back (regenerable; rebuild +
inject to recreate).

Verify run 2 (final build): **75/75 PASS** (run 1 71/72,
sole fail page.reload LNA-blocked on localhost, harness
fixed to reload via file:// redirect). SDK/API,
soundOff/soundOn declared + pmuted 0->1->0 own mute
unchanged, no warning, still declared after reload,
loaded()/gameStart(), pre-roll + level-complete + endless
NEXT interstitials sawPause=true, no GD residue, how-to,
locked L12 refused, clink refusal, manual sew/undo/arrows/
Space/Z/T/R/RESET, P/HUD pause, Esc, M/HUD mute, autoplay
L1 380 + L12 530 exact, NEXT/MENU/U, lose + TRY AGAIN,
endless wave 1 exact 380 + NEXT wave 2 + 3 fails run-over
+ NEW RUN, Enter, save reload. See verify/gpx/results.json
+ verify/gpx/gpx-run.log.

Sweep: **12/12 exact bot score, 3 stars, missions, 0
errors** (380/390/430/440/440/450/460/470/490/510/520/530).
See verify/gpx/sweep-gpx.log.

## Assets + listing

- Cover 179,237 B, icon 21,300 B from shot 11 (real
  gameplay, visually checked), via make_gpx_assets.py
  build() with crops (0,40,1024,640) / (0,60,560,600).
- Title: Rice Sack Buttons (fallback "Rice Sack Buttons
  Salon" if taken). Main tag casual (dress-up proven only
  as extra), extra dress-up/brain/arcade. Description 300
  chars, instructions 302 chars, GD copy verbatim, zero
  em-dashes. Landscape, HTML5-JS, SDK checked, Desktop +
  Mobile, Allow Distribution ON.
- Owed at submission: preview play-test incl. Player sound
  toggle, title-taken check. Headless gaps (standing):
  real-device input, live ad fill, audio audition.

## Re-enable GameDistribution

Copy `rice-sack-buttons-gd-extension/` contents back as
`gamedistribution/`, restore game.project GD lines +
`[gamedistribution] game_id`, restore gd_ads.lua + GD
listener in game.script, rebuild with extender, re-zip
dist/gd-upload/.
