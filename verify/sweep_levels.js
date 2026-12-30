// Rice Sack Buttons - full-level autoplay sweep.
// Fresh profile: PLAY starts L1, the A-key bot must win
// every level at the exact generator score with 3 stars,
// mission met and zero clinks, NEXT chains to L12.
const fs = require('fs');
const path = require('path');
const h = require('./harness');
const { XY, num, isWin } = h;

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

(async () => {
  const levels = h.parseLevels();
  await startProxyForwarder();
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
  const passed = rows.filter((r) => r.ok).length;
  console.log('SWEEP ' + passed + '/12 PASS errors=' +
    realErrors.length);
  fs.writeFileSync(path.join(h.OUT, 'sweep_results.json'),
    JSON.stringify({ passed, total: 12, rows, errors },
      null, 2));
  await browser.close().catch(() => {});
  server.close();
  process.exit(passed === 12 && realErrors.length === 0 ? 0 : 1);
})();
