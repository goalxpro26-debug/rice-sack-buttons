// Rice Sack Buttons (Game 44, Dress-up) - GamePix build
// verification. Adapted from verify.js (GD flow) plus GamePix
// checks: SDK load/API, soundOff/soundOn declaration + toggle,
// loaded()/gameStart() flags, pre-roll + level-complete +
// endless NEXT interstitials with sawPause, no GD residue,
// save/load across reload with IndexedDB key check.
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

async function gpxFlag(page, name) {
  try { return await page.evaluate((n) => (window[n] ? 1 : 0), name); }
  catch (e) { return 0; }
}
async function observeAd(page, timeoutMs, label) {
  const t0 = Date.now(); let sawPause = false; let unpaused = false;
  while (Date.now() - t0 < timeoutMs) {
    const p = await gpxFlag(page, '__gpx_paused');
    if (p === 1) sawPause = true;
    if (sawPause && p === 0) { unpaused = true; break; }
    if (!sawPause && Date.now() - t0 > 8000) { unpaused = true; break; }
    await h.sleep(200);
  }
  if (!unpaused) unpaused = (await gpxFlag(page, '__gpx_paused')) === 0;
  check(label, sawPause && unpaused,
    'sawPause=' + sawPause + ' unpaused=' + unpaused);
  return { sawPause, unpaused };
}
// Local CONNECT forwarder 127.0.0.1:3129 -> egress proxy from env
// (Rice at Closing fix; Chrome cannot auth to the egress proxy).
function startProxyForwarder() {
  return new Promise((resolve) => {
    let u;
    try { u = new URL(process.env.https_proxy || process.env.HTTPS_PROXY || ''); }
    catch (e) { return resolve(null); }
    if (!u.hostname) return resolve(null);
    const net = require('net');
    const auth = 'Basic ' + Buffer.from(
      decodeURIComponent(u.username) + ':' +
      decodeURIComponent(u.password)).toString('base64');
    const srv = net.createServer((client) => {
      client.once('data', (buf) => {
        const head = buf.toString('latin1');
        const m = head.match(/^CONNECT ([^ ]+) HTTP/);
        const up = net.connect(parseInt(u.port || '3128'), u.hostname, () => {
          if (m) {
            up.write('CONNECT ' + m[1] + ' HTTP/1.1\r\nHost: ' + m[1] +
              '\r\nProxy-Authorization: ' + auth + '\r\n\r\n');
            let resp = Buffer.alloc(0);
            const onData = (d) => {
              resp = Buffer.concat([resp, d]);
              const idx = resp.indexOf('\r\n\r\n');
              if (idx < 0) return;
              up.removeListener('data', onData);
              if (/ 200 /.test(resp.slice(0, idx).toString())) {
                client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
                const rest = resp.slice(idx + 4);
                if (rest.length) client.write(rest);
                up.pipe(client); client.pipe(up);
              } else { client.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'); up.destroy(); }
            };
            up.on('data', onData);
          } else {
            const lines = head.split('\r\n');
            lines.splice(1, 0, 'Proxy-Authorization: ' + auth);
            up.write(Buffer.from(lines.join('\r\n'), 'latin1'));
            up.pipe(client); client.pipe(up);
          }
        });
        up.on('error', () => client.destroy());
      });
      client.on('error', () => {});
    });
    srv.on('error', () => resolve(null));
    srv.listen(3129, '127.0.0.1', () => resolve(srv));
  });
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
  await startProxyForwarder();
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

    for (let i = 0; i < 30; i++) {
      if (await page.evaluate(
        () => typeof window.GamePix === 'object')
          .catch(() => false)) break;
      await h.sleep(1000);
    }
    const gpxApi = await page.evaluate(() => ({
      obj: typeof window.GamePix,
      lifecycle: (window.GamePix && window.GamePix.lifecycle)
        ? typeof window.GamePix.lifecycle.loaded : 'missing',
      ads: (window.GamePix && window.GamePix.ads)
        ? typeof window.GamePix.ads.interstitial : 'missing',
      events: (window.GamePix && window.GamePix.events)
        ? typeof window.GamePix.events.on : 'missing',
      soundOff: window.GamePix
        ? typeof window.GamePix.soundOff : 'missing',
      soundOn: window.GamePix
        ? typeof window.GamePix.soundOn : 'missing',
      onSoundOff: (window.GamePix && window.GamePix.on)
        ? typeof window.GamePix.on.soundOff : 'missing',
      onSoundOn: (window.GamePix && window.GamePix.on)
        ? typeof window.GamePix.on.soundOn : 'missing',
    })).catch(() => ({ obj: 'error' }));
    check('GamePix SDK loads (window.GamePix object)',
      gpxApi.obj === 'object', JSON.stringify(gpxApi));
    check('GamePix lifecycle/ads/events API present',
      gpxApi.lifecycle === 'function' &&
      gpxApi.ads === 'function' &&
      gpxApi.events === 'function', JSON.stringify(gpxApi));
    check('soundOff/soundOn handlers declared',
      gpxApi.soundOff === 'function' &&
      gpxApi.soundOn === 'function' &&
      gpxApi.onSoundOff === 'function' &&
      gpxApi.onSoundOn === 'function', JSON.stringify(gpxApi));
    check('GamePix loaded() reported from Lua at title',
      (await gpxFlag(page, '__gpx_loaded_called')) === 1,
      'flag=' + (await gpxFlag(page, '__gpx_loaded_called')));
    const gdResidue = await page.evaluate(() => ({
      gdOptions: typeof window.GD_OPTIONS,
      gdsdk: typeof window.gdsdk,
    })).catch(() => ({ gdOptions: 'error', gdsdk: 'error' }));
    check('no GameDistribution residue in page',
      gdResidue.gdOptions === 'undefined' &&
      gdResidue.gdsdk === 'undefined',
      JSON.stringify(gdResidue));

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
    const prerollAd = observeAd(page, 30000,
      'pre-roll interstitial pauses then resumes');
    s = await h.clickExpect(page, XY.titlePlay,
      (x) => x.screen === 'play' && num(x, 'level') === 1, 30000);
    await prerollAd;
    check('GamePix gameStart() reported from Lua',
      (await gpxFlag(page, '__gpx_started')) === 1,
      'flag=' + (await gpxFlag(page, '__gpx_started')));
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

    const nextAd = observeAd(page, 30000,
      'level-complete interstitial pauses then resumes');
    s = await h.clickExpect(page, XY.winNext,
      (x) => x.screen === 'play' && num(x, 'level') === 2, 30000);
    await nextAd;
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
    const waveAd = observeAd(page, 30000,
      'endless NEXT interstitial pauses then resumes');
    s = await h.clickExpect(page, XY.winNext,
      (x) => x.screen === 'play' && num(x, 'wave') === 2, 30000);
    await waveAd;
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

    s = await h.clickExpect(page, XY.hudMenu,
      (x) => x.screen === 'title');
    check('MENU after Enter', s.screen === 'title', s._title);
    {
      const ownMuted = (await h.state(page)).muted;
      await page.evaluate(() => {
        if (window.GamePix && window.GamePix.soundOff) {
          window.GamePix.soundOff();
        }
      });
      s = await h.waitState(page, (x) => x.pmuted === '1',
        15000, true);
      check('soundOff handler mutes (pmuted=1, own unchanged)',
        s.pmuted === '1' && s.muted === ownMuted, s._title);
      await page.evaluate(() => {
        if (window.GamePix && window.GamePix.on) {
          window.GamePix.on.soundOn();
        }
      });
      s = await h.waitState(page, (x) => x.pmuted === '0',
        15000, true);
      check('soundOn handler unmutes (pmuted=0, own unchanged)',
        s.pmuted === '0' && s.muted === ownMuted, s._title);
      check('no soundOff-not-declared warning in logs',
        !logs.some((l) =>
          /soundOff function not declared/i.test(l)),
        logs.filter((l) => /soundOff/i.test(l))
          .slice(0, 2).join(' | '));
    }
    {
      if ((await h.state(page)).muted !== '1') {
        await h.tapKeyExpect(page, 'm',
          (x) => x.muted === '1', 30000);
      }
      const mutedSaved = (await h.state(page)).muted;
      const unlockedSaved = (await h.state(page)).unlocked;
      await h.sleep(5000);
      const idbKeys = await page.evaluate(async () => {
        try {
          const dbs = await indexedDB.databases();
          let out = dbs.map((d) => d.name).join(',');
          for (const d of dbs) {
            out += await new Promise((res) => {
              const rq = indexedDB.open(d.name);
              rq.onsuccess = () => {
                const db = rq.result;
                const stores = [...db.objectStoreNames];
                let str = ' stores=' + stores.join('/');
                let pending = stores.length;
                if (!pending) return res(str);
                for (const st of stores) {
                  const kr = db.transaction(st, 'readonly')
                    .objectStore(st).getAllKeys();
                  kr.onsuccess = () => {
                    str += ' ' + st + ' keys=' +
                      JSON.stringify(kr.result).slice(0, 400);
                    if (--pending === 0) res(str);
                  };
                  kr.onerror = () => {
                    if (--pending === 0) res(str);
                  };
                }
              };
              rq.onerror = () => res(' open-err');
            });
          }
          return out;
        } catch (e) { return 'err ' + e.message; }
      }).catch((e) => 'err ' + e.message);
      console.log('indexedDB before reload:', idbKeys);
      check('save file in IndexedDB (rice-sack-buttons)',
        /rice-sack-buttons/.test(idbKeys),
        idbKeys.slice(0, 300));
      await page.goto('file://' + path.join(h.OUT,
        'redirect.html'), { waitUntil: 'load',
        timeout: 120000 });
      await h.sleep(9000);
      s = await h.waitState(page,
        (x) => x.screen === 'title', 60000, true);
      check('save/load: muted + unlocked persist',
        s.screen === 'title' && s.muted === mutedSaved &&
        mutedSaved === '1' &&
        num(s, 'unlocked') >= parseInt(unlockedSaved || '1'),
        'muted ' + mutedSaved + ' -> ' + s.muted +
        ' unlocked ' + unlockedSaved + ' -> ' + s.unlocked);
      check('GamePix loaded() again after reload',
        (await gpxFlag(page, '__gpx_loaded_called')) === 1,
        'flag=' + (await gpxFlag(page, '__gpx_loaded_called')));
      let soundDeclared = false;
      for (let i = 0; i < 30 && !soundDeclared; i++) {
        soundDeclared = await page.evaluate(() =>
          !!(window.GamePix &&
            typeof window.GamePix.soundOff === 'function' &&
            window.GamePix.on &&
            typeof window.GamePix.on.soundOn === 'function'))
          .catch(() => false);
        if (!soundDeclared) await h.sleep(1000);
      }
      check('soundOff/soundOn still declared after reload',
        soundDeclared, '');
    }

    const realErrors = errors.filter((e) =>
      !/favicon/i.test(e) && !/gamepix/i.test(e) &&
      !/frame-ancestors|Framing .* violates/i.test(e) &&
      !/ERR_TIMED_OUT/.test(e) &&
      !/^CONSOLE: Failed to load resource/.test(e) &&
      !/imasdk|IMA/i.test(e) &&
      !/\[object Object\]|object%20Object/i.test(e) &&
      !/pubmatic|googlesyndication|doubleclick|googleads|adsense/i
        .test(e) &&
      !/Failed to fetch/.test(e) && !/headerlift/i.test(e) &&
      !/loudecho|X-Frame-Options/i.test(e));
    check('no page/console errors (excl SDK noise)',
      realErrors.length === 0,
      realErrors.slice(0, 5).join(' | '));
  } catch (e) {
    check('verify completed without exception', false,
      e.message);
    console.log(e.stack);
  } finally {
    fs.mkdirSync(path.join(h.OUT, 'gpx'), { recursive: true });
    fs.writeFileSync(path.join(h.OUT, 'gpx', 'results.json'),
      JSON.stringify({ pass, fail, results, errors }, null, 1));
    console.log('VERIFY ' + pass + '/' + (pass + fail) +
      ' PASS');
    await browser.close().catch(() => {});
    server.close();
    process.exit(fail === 0 ? 0 : 1);
  }
})();
