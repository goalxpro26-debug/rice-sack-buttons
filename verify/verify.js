// Rice Sack Buttons - full gameplay verification drive.
// Title, SDK, how-to, level locks, manual sewing (jar tap,
// clink refusal, arrows + Space), undo/reset, pause/resume,
// mute, autoplay exact-score wins (L1, L12), next/menu/
// save/U, lose + retry, endless wave exact + wave 2 +
// pause/mute, 3 fails run-over, new run, zero errors
// beyond GD noise.
const fs = require('fs');
const path = require('path');
const h = require('./harness');
const { XY, levelXY, num, isWin, isLose, isRunover } = h;

let pass = 0, fail = 0;
const results = [];
function check(name, ok, detail) {
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + ' :: ' + detail); }
  results.push({ name, ok, detail: detail || '' });
}

async function clickJar(page, c, pred) {
  return h.clickOnce(page, h.jarXY(c), pred, 20000,
    (s) => s.screen === 'play');
}

// Lose by tapping a known dead first pick until the clink
// limit wakes grandmother (state only changes in clinks).
async function driveLose(page, deadColor, limit) {
  let s = await h.state(page);
  for (let i = 0; i < limit; i++) {
    const before = num(s, 'clinks');
    s = await clickJar(page, deadColor,
      (st) => num(st, 'clinks') > before ||
        st.screen !== 'play');
    if (s.screen !== 'play') break;
  }
  return await h.waitState(page,
    (x) => isLose(x) || isRunover(x), 30000, true);
}

(async () => {
  const levels = h.parseLevels();
  check('levels parsed 12', levels.length === 12,
    levels.length);
  const { browser, server, page, errors, logs } =
    await h.launch(8975);
  try {
    let s = await h.waitState(page,
      (x) => x.screen === 'title', 60000);
    check('title loads', s.screen === 'title', s._title);
    const buf = await h.shot(page, '01-title.png', true);
    const colors = h.pngDistinctColors(buf);
    check('canvas non-blank (colours > 40)', colors > 40,
      'colours=' + colors);

    const sdk = await page.evaluate(() => ({
      gdsdk: typeof window.gdsdk,
      options: typeof window.GD_OPTIONS,
      gameId: window.GD_OPTIONS && window.GD_OPTIONS.gameId,
      onEvent: window.GD_DEFOLD &&
        typeof window.GD_DEFOLD.onEvent,
    })).catch((e) => ({ err: e.message }));
    console.log('SDK probe:', JSON.stringify(sdk));
    check('SDK window.gdsdk present',
      sdk.gdsdk !== 'undefined', JSON.stringify(sdk));
    check('SDK GD_OPTIONS PLACEHOLDER',
      sdk.options === 'object' && sdk.gameId === 'PLACEHOLDER',
      JSON.stringify(sdk));
    check('SDK GD_DEFOLD.onEvent present',
      sdk.onEvent === 'function', JSON.stringify(sdk));
    let sdkReady = logs.some((l) => /SDK_READY/i.test(l));
    const sdkT0 = Date.now();
    while (!sdkReady && Date.now() - sdkT0 < 20000) {
      await h.sleep(1000);
      sdkReady = logs.some((l) => /SDK_READY/i.test(l));
    }
    check('SDK SDK_READY in console logs', sdkReady,
      'logs=' + logs.filter((l) => /SDK|GD_/i.test(l))
        .slice(0, 3).join(' | '));

    s = await h.clickExpect(page, XY.titleHowto,
      (x) => x.dbg === 'howto');
    check('how-to opens', s.dbg === 'howto', s._title);
    await h.shot(page, '02-howto.png');
    s = await h.clickExpect(page, XY.howtoClose,
      (x) => x.screen === 'title' && x.dbg !== 'howto');
    check('how-to closes', s.screen === 'title', s._title);

    s = await h.clickExpect(page, XY.titleLevels,
      (x) => x.screen === 'levels');
    check('level select opens', s.screen === 'levels',
      s._title);
    check('fresh unlock = 1', num(s, 'unlocked') === 1,
      s._title);
    await h.shot(page, '07-levels.png');
    s = await h.clickHold(page, levelXY(12),
      (x) => x.screen === 'play', 2500);
    check('locked L12 refused', s.screen === 'levels',
      s._title);
    s = await h.clickExpect(page, XY.levelsBack,
      (x) => x.screen === 'title');
    check('levels back to title', s.screen === 'title',
      s._title);

    const L1 = levels[0];
    const L1slots = L1.garments.reduce(
      (a, g) => a + g.slots, 0);
    s = await h.clickExpect(page, XY.titlePlay,
      (x) => x.screen === 'play' && num(x, 'level') === 1);
    check('play starts L1', s.screen === 'play', s._title);
    check('L1 start mirror', num(s, 'placed') === 0 &&
      num(s, 'clinks') === 0 && num(s, 'gi') === 1 &&
      num(s, 'slots') === L1slots && s.sel === '0' &&
      s.jar === L1.jar.join(','), s._title);
    check('L1 limit/mission mirror',
      num(s, 'limit') === L1.limit &&
      s.mission === L1.mission &&
      num(s, 'param') === L1.param, s._title);
    await h.shot(page, '03-play.png');

    // Dead first pick clinks, nothing sewn.
    s = await clickJar(page, L1.badFirst,
      (x) => x.dbg === 'clink');
    check('dead pick clinks refused',
      s.dbg === 'clink' && num(s, 'clinks') === 1 &&
      num(s, 'placed') === 0, s._title);
    await h.shot(page, '04-refuse.png');
    // First bot colour sews.
    const first = parseInt(L1.botSeq[0]);
    s = await clickJar(page, first,
      (x) => num(x, 'placed') === 1);
    check('jar tap sews button', num(s, 'placed') === 1 &&
      num(s, 'sel') === first, s._title);
    s = await h.clickExpect(page, XY.undo,
      (x) => num(x, 'placed') === 0);
    check('UNDO button unpicks', num(s, 'placed') === 0 &&
      num(s, 'clinks') === 1, s._title);
    // Arrows move selection; Space sews; Z unpicks.
    s = await h.tapKeyExpect(page, 'ArrowRight',
      (x) => num(x, 'sel') === (first + 1) % 4, 10000);
    check('arrow moves selection',
      num(s, 'sel') === (first + 1) % 4, s._title);
    s = await h.tapKeyExpect(page, 'ArrowLeft',
      (x) => num(x, 'sel') === first, 10000);
    check('arrow back', num(s, 'sel') === first, s._title);
    s = await h.tapKeyExpect(page, ' ',
      (x) => num(x, 'placed') === 1, 10000);
    check('Space sews selected', num(s, 'placed') === 1,
      s._title);
    s = await h.tapKeyExpect(page, 'z',
      (x) => num(x, 'placed') === 0, 10000);
    check('Z undo', num(s, 'placed') === 0, s._title);
    s = await h.clickHold(page, XY.undo,
      (x) => x.dbg === 'refused', 4000);
    check('undo empty refused', s.dbg === 'refused',
      s._title);
    // T cycles selection; R reset clears clinks.
    s = await h.tapKeyExpect(page, 't',
      (x) => num(x, 'sel') === (first + 1) % 4, 10000);
    check('T cycles selection',
      num(s, 'sel') === (first + 1) % 4, s._title);
    s = await h.tapKeyExpect(page, 'r',
      (x) => num(x, 'placed') === 0 &&
        num(x, 'clinks') === 0, 10000);
    check('R reset', num(s, 'clinks') === 0, s._title);
    s = await clickJar(page, first,
      (x) => num(x, 'placed') === 1);
    s = await h.clickExpect(page, XY.reset,
      (x) => num(x, 'placed') === 0);
    check('RESET button', num(s, 'placed') === 0, s._title);

    // Pause + mute in play (keys and HUD).
    s = await h.tapKeyExpect(page, 'p',
      (x) => x.paused === '1', 10000);
    check('P pause', s.paused === '1', s._title);
    await h.shot(page, '05-pause.png');
    s = await h.clickExpect(page, XY.pauseResume,
      (x) => x.paused === '0');
    check('pause resume button', s.paused === '0', s._title);
    s = await h.clickExpect(page, XY.hudPause,
      (x) => x.paused === '1');
    check('HUD pause', s.paused === '1', s._title);
    s = await h.tapKeyExpect(page, 'Escape',
      (x) => x.paused === '0', 10000);
    check('Esc resume', s.paused === '0', s._title);
    s = await h.tapKeyExpect(page, 'm',
      (x) => x.muted === '1', 10000);
    check('M mute', s.muted === '1', s._title);
    s = await h.clickExpect(page, XY.hudMute,
      (x) => x.muted === '0');
    check('HUD mute toggle back', s.muted === '0', s._title);

    // Thumbnail capture: sew the first outfit plus one
    // button by hand, then reset and let the bot win L1.
    for (let i = 0; i < 5; i++) {
      const c = parseInt(L1.botSeq[i]);
      s = await clickJar(page, c,
        (x) => num(x, 'placed') === i + 1);
    }
    check('manual sew 5 buttons', num(s, 'placed') === 5 &&
      num(s, 'gi') === 2, s._title);
    await h.sleep(600);
    await h.shot(page, '11-thumb-source.png', true);
    s = await h.clickExpect(page, XY.reset,
      (x) => num(x, 'placed') === 0);
    s = await h.setBot(page, true);
    s = await h.waitState(page, isWin, 120000);
    check('bot wins L1', isWin(s), s._title);
    check('L1 exact score ' + L1.botScore,
      num(s, 'score') === L1.botScore, s._title);
    check('L1 exact placed/clinks',
      num(s, 'placed') === L1slots &&
      num(s, 'clinks') === 0, s._title);
    check('L1 3 stars + mission',
      num(s, 'stars') === 3 && s.missionok === '1',
      s._title);
    check('save unlock after L1', num(s, 'unlocked') >= 2,
      s._title);
    await h.shot(page, '06-win.png');

    s = await h.clickExpect(page, XY.winNext,
      (x) => x.screen === 'play' && num(x, 'level') === 2);
    check('NEXT to L2', num(s, 'level') === 2, s._title);
    s = await h.clickExpect(page, XY.hudMenu,
      (x) => x.screen === 'title');
    check('MENU to title', s.screen === 'title', s._title);
    s = await h.tapKeyExpect(page, 'u',
      (x) => num(x, 'unlocked') === 12, 15000);
    check('U unlock all', num(s, 'unlocked') === 12,
      s._title);

    const L12 = levels[11];
    const L12slots = L12.garments.reduce(
      (a, g) => a + g.slots, 0);
    s = await h.clickExpect(page, XY.titleLevels,
      (x) => x.screen === 'levels');
    s = await h.clickExpect(page, levelXY(12),
      (x) => x.screen === 'play' && num(x, 'level') === 12);
    check('L12 opens after U', num(s, 'level') === 12,
      s._title);
    await h.shot(page, '09-l12.png');
    s = await h.setBot(page, true);
    s = await h.waitState(page, isWin, 120000);
    check('bot wins L12 exact',
      isWin(s) && num(s, 'score') === L12.botScore &&
      num(s, 'placed') === L12slots &&
      num(s, 'stars') === 3 && s.missionok === '1',
      s._title);
    s = await h.clickExpect(page, XY.winMenu,
      (x) => x.screen === 'title');
    check('win MENU', s.screen === 'title', s._title);

    // Lose L1 by clinking grandmother awake, then TRY AGAIN.
    s = await h.clickExpect(page, XY.titleLevels,
      (x) => x.screen === 'levels');
    s = await h.clickExpect(page, levelXY(1),
      (x) => x.screen === 'play' && num(x, 'level') === 1);
    s = await driveLose(page, L1.badFirst, L1.limit);
    check('lose by clinks', s && isLose(s),
      s ? s._title : 'no lose');
    await h.shot(page, '08-lose.png');
    s = await h.clickExpect(page, XY.losePrimary,
      (x) => x.screen === 'play' && num(x, 'placed') === 0 &&
        num(x, 'clinks') === 0);
    check('TRY AGAIN resets', s.screen === 'play' &&
      num(s, 'clinks') === 0, s._title);
    s = await h.clickExpect(page, XY.hudMenu,
      (x) => x.screen === 'title');

    // Endless wave 1: L1 template, colours rotated by 1.
    s = await h.clickExpect(page, XY.titleEndless,
      (x) => x.screen === 'play' && x.endless === '1' &&
        num(x, 'wave') === 1);
    check('endless wave 1 starts', num(s, 'wave') === 1,
      s._title);
    const rotJar = [0, 0, 0, 0];
    L1.jar.forEach((v, c) => { rotJar[(c + 1) % 4] = v; });
    check('endless jar/limit mirror',
      s.jar === rotJar.join(',') &&
      num(s, 'limit') === L1.limit &&
      num(s, 'slots') === L1slots, s._title);
    await h.shot(page, '10-endless.png');
    s = await h.tapKeyExpect(page, 'p',
      (x) => x.paused === '1', 10000);
    check('endless pause', s.paused === '1', s._title);
    s = await h.clickExpect(page, XY.pauseResume,
      (x) => x.paused === '0');
    s = await h.tapKeyExpect(page, 'm',
      (x) => x.muted === '1', 10000);
    check('endless mute', s.muted === '1', s._title);
    s = await h.tapKeyExpect(page, 'm',
      (x) => x.muted === '0', 10000);
    s = await h.setBot(page, true);
    s = await h.waitState(page, isWin, 120000);
    check('endless wave 1 bot exact ' + L1.botScore,
      isWin(s) && num(s, 'score') === L1.botScore &&
      num(s, 'placed') === L1slots &&
      num(s, 'clinks') === 0, s._title);
    s = await h.clickExpect(page, XY.winNext,
      (x) => x.screen === 'play' && num(x, 'wave') === 2);
    check('NEXT WAVE 2', num(s, 'wave') === 2, s._title);

    // Three fails on wave 2 end the run. Wave 2 is the L2
    // template rotated by 2, so its dead pick rotates too.
    const L2 = levels[1];
    const dead2 = (L2.badFirst + 2) % 4;
    for (let f = 1; f <= 3; f++) {
      s = await driveLose(page, dead2, L2.limit);
      if (f < 3) {
        check('endless fail ' + f, s && isLose(s) &&
          num(s, 'fails') === f, s ? s._title : 'none');
        s = await h.clickExpect(page, XY.losePrimary,
          (x) => x.screen === 'play' &&
            num(x, 'wave') === 2 && num(x, 'clinks') === 0);
        check('retry wave 2 after fail ' + f,
          num(s, 'wave') === 2, s._title);
      } else {
        check('third fail run over', s && isRunover(s),
          s ? s._title : 'none');
      }
    }
    await h.shot(page, '12-runover.png');
    s = await h.clickExpect(page, XY.runoverNewRun,
      (x) => x.screen === 'play' && x.endless === '1' &&
        num(x, 'wave') === 1 && num(x, 'fails') === 0);
    check('NEW RUN wave 1', num(s, 'wave') === 1, s._title);
    s = await h.clickExpect(page, XY.hudMenu,
      (x) => x.screen === 'title');
    check('final MENU', s.screen === 'title', s._title);
    s = await h.tapKeyExpect(page, 'Enter',
      (x) => x.screen === 'play', 15000);
    check('Enter primary on title', s.screen === 'play',
      s._title);

    check('zero page/console errors', errors.length === 0,
      errors.slice(0, 5).join(' | '));
  } catch (e) {
    check('verify completed without exception', false,
      e.message);
    console.log(e.stack);
  } finally {
    fs.writeFileSync(path.join(h.OUT, 'results.json'),
      JSON.stringify({ pass, fail, results, errors }, null, 1));
    console.log('VERIFY ' + pass + '/' + (pass + fail) +
      ' PASS');
    await browser.close().catch(() => {});
    server.close();
    process.exit(fail === 0 ? 0 : 1);
  }
})();
