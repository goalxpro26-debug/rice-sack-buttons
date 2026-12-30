// Rice Sack Buttons - full-level autoplay sweep.
// Fresh profile: PLAY starts L1, the A-key bot must win
// every level at the exact generator score with 3 stars,
// mission met and zero clinks, NEXT chains to L12.
const fs = require('fs');
const path = require('path');
const h = require('./harness');
const { XY, num, isWin } = h;

(async () => {
  const levels = h.parseLevels();
  const { browser, server, page, errors } =
    await h.launch(8976);
  const rows = [];
  try {
    let s = await h.waitState(page,
      (x) => x.screen === 'title', 60000);
    s = await h.clickExpect(page, XY.titlePlay,
      (x) => x.screen === 'play' && num(x, 'level') === 1,
      30000);
    for (let lvl = 1; lvl <= 12; lvl++) {
      s = await h.setBot(page, true);
      s = await h.waitState(page, isWin, 150000);
      const def = levels[lvl - 1];
      const slots = def.garments.reduce(
        (a, g) => a + g.slots, 0);
      const ok = isWin(s) && num(s, 'level') === lvl &&
        num(s, 'score') === def.botScore &&
        num(s, 'placed') === slots &&
        num(s, 'clinks') === 0 &&
        num(s, 'stars') === 3 && s.missionok === '1';
      rows.push({ level: lvl, ok, score: num(s, 'score'),
        expected: def.botScore, placed: num(s, 'placed'),
        slots, clinks: num(s, 'clinks'),
        stars: num(s, 'stars'), missionok: s.missionok,
        title: s._title });
      console.log((ok ? 'PASS' : 'FAIL') + '  L' + lvl +
        ' score=' + num(s, 'score') + '/' + def.botScore +
        ' placed=' + num(s, 'placed') + '/' + slots +
        ' clinks=' + num(s, 'clinks') +
        ' stars=' + num(s, 'stars') +
        ' mission=' + s.missionok);
      if (!ok) break;
      if (lvl < 12) {
        s = await h.clickExpect(page, XY.winNext,
          (x) => x.screen === 'play' &&
            num(x, 'level') === lvl + 1, 30000);
        if (!(s.screen === 'play' &&
            num(s, 'level') === lvl + 1)) {
          console.log('FAIL NEXT to L' + (lvl + 1) +
            ' [' + s._title + ']');
          rows.push({ level: lvl + 1, ok: false,
            title: s._title });
          break;
        }
        await h.sleep(1200);
      }
    }
  } catch (e) {
    console.log('SWEEP CRASH', e.message);
    rows.push({ level: 0, ok: false, title: e.message });
  }
  const passed = rows.filter((r) => r.ok).length;
  console.log('SWEEP ' + passed + '/12 PASS errors=' +
    errors.length);
  fs.writeFileSync(path.join(h.OUT, 'sweep_results.json'),
    JSON.stringify({ passed, total: 12, rows, errors },
      null, 2));
  await browser.close().catch(() => {});
  server.close();
  process.exit(passed === 12 && errors.length === 0 ? 0 : 1);
})();
