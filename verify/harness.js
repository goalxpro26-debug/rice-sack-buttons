// Rice Sack Buttons - shared headless harness for verify.js
// and sweep_levels.js. Serves dist/html5/<bundle>/ on
// localhost, drives headless Chrome (Playwright), state via
// document.title (RSB|screen=|level=|placed=|slots=|gi=|
// garments=|clinks=|limit=|jar=|sel=|mission=|param=|
// missionok=|score=|stars=|unlocked=|endless=|wave=|fails=|
// paused=|muted=|auto=|dbg=). GUI point (x, y) y-up
// in 1136x640 is clicked at page (x, 640 - y); held clicks
// ~900ms, key taps 150ms, waits are state-driven.
const { chromium } = require(
  '/home/hatch/workspace/tools/pw-shot/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');
const http = require('http');
const zlib = require('zlib');

const OUT = __dirname;
const PROJ = path.join(OUT, '..');
const W = 1136, H = 640;

const XY = {
  titlePlay: [400, 268], titleLevels: [255, 178],
  titleEndless: [545, 178], titleHowto: [400, 106],
  titleMute: [1030, 600], howtoClose: [568, 80],
  levelsBack: [568, 70],
  hudMute: [918, 616], hudPause: [982, 616], hudMenu: [1062, 616],
  undo: [790, 84], reset: [970, 84],
  winNext: [568, 262], winReplay: [568, 188], winMenu: [568, 122],
  losePrimary: [568, 240], loseMenu: [568, 162],
  runoverNewRun: [568, 240], runoverMenu: [568, 162],
  pauseResume: [568, 410], pauseRestart: [568, 330],
  pauseMenu: [568, 256],
};
const levelXY = (n) => [218 + ((n - 1) % 4) * 240,
                        460 - Math.floor((n - 1) / 4) * 150];

function parseLevels() {
  const lua = fs.readFileSync(
    path.join(PROJ, 'main', 'levels.lua'), 'utf8');
  const defs = [];
  lua.split('\n').forEach((line) => {
    const m = line.match(/n = (\d+), limit = (\d+), mission = "(\w+)", param = (\d+), param2 = (\d+), bot_score = (\d+), bad_first = (-?\d+), jar = \{ ([\d, ]+) \}, bot_seq = "(\d+)"/);
    if (!m) return;
    defs.push({
      n: +m[1], limit: +m[2], mission: m[3],
      param: +m[4], param2: +m[5], botScore: +m[6],
      badFirst: +m[7],
      jar: m[8].split(',').map((v) => parseInt(v)),
      botSeq: m[9],
      garments: [...line.matchAll(
        /rule = "(\w+)", slots = (\d+)/g)]
        .map((g) => ({ rule: g[1], slots: +g[2] })),
    });
  });
  return defs;
}

function findBundleDir() {
  const base = path.join(PROJ, 'dist', 'html5');
  const candidates = [path.join(base, 'Rice Sack Buttons'), base];
  try {
    fs.readdirSync(base).sort()
      .forEach((d) => candidates.push(path.join(base, d)));
  } catch (e) { /* not built */ }
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'index.html'))) return c;
  }
  return null;
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript',
  '.wasm': 'application/wasm', '.css': 'text/css',
  '.png': 'image/png', '.json': 'application/json',
  '.txt': 'text/plain' };
function serveBundle(dir, port) {
  const server = http.createServer((req, res) => {
    let rel = decodeURIComponent(req.url.split('?')[0]);
    if (rel === '/') rel = '/index.html';
    const full = path.join(dir, rel);
    if (!full.startsWith(dir) || !fs.existsSync(full) ||
        fs.statSync(full).isDirectory()) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type':
      MIME[path.extname(full)] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function shot(page, name, strict) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await page.screenshot(
        { path: path.join(OUT, name), timeout: 120000 });
    } catch (e) {
      console.log('SHOT RETRY ' + name + ': ' +
        e.message.split('\n')[0]);
      await sleep(3000);
    }
  }
  if (strict) throw new Error('screenshot failed: ' + name);
  console.log('SHOT FAILED (non-fatal): ' + name);
  return null;
}

async function state(page) {
  const title = await page.title();
  const m = {};
  title.split('|').forEach((part) => {
    const kv = part.split('=');
    if (kv.length === 2) m[kv[0]] = kv[1];
  });
  m._title = title;
  return m;
}
async function waitState(page, pred, timeoutMs, quiet) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const s = await state(page);
    if (pred(s)) return s;
    await sleep(120);
  }
  const s = await state(page);
  if (!quiet) console.log('WAIT TIMEOUT last state: ' + s._title);
  return s;
}
async function clickHold(page, xy, pred, timeoutMs) {
  await page.mouse.move(xy[0], H - xy[1]);
  await page.mouse.down();
  const t0 = Date.now();
  let s = await state(page);
  while (Date.now() - t0 < (timeoutMs || 10000)) {
    s = await state(page);
    if (pred(s) && Date.now() - t0 >= 900) break;
    if (pred(s)) { await sleep(900 - (Date.now() - t0)); break; }
    await sleep(150);
  }
  await page.mouse.up();
  await sleep(400);
  return await state(page);
}
async function clickExpect(page, xy, pred, timeoutMs) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const s = await clickHold(page, xy, pred, timeoutMs || 15000);
    if (pred(s)) return s;
  }
  return await state(page);
}
async function clickOnce(page, xy, pred, timeoutMs, guard) {
  let s = await clickHold(page, xy, pred, timeoutMs || 15000);
  if (!pred(s) && guard && guard(s)) {
    s = await clickHold(page, xy, pred, timeoutMs || 15000);
  }
  return s;
}
async function tapKey(page, key) {
  await page.keyboard.down(key);
  await sleep(150);
  await page.keyboard.up(key);
  await sleep(300);
}
async function refocus(page, click) {
  await page.evaluate(() => {
    const c = document.getElementById('canvas') ||
      document.querySelector('canvas');
    if (c) { c.setAttribute('tabindex', '0'); c.focus(); }
  }).catch(() => {});
  if (click === false) return;
  // GUI (568, 580): pick-free gap on every screen (below HUD,
  // above segment cards / level cards).
  await page.mouse.move(416, 72);
  await page.mouse.down();
  await sleep(600);
  await page.mouse.up();
  await sleep(300);
}
async function tapKeyExpect(page, key, pred, timeoutMs) {
  await refocus(page);
  await sleep(300);
  for (let attempt = 0; attempt < 10; attempt++) {
    await tapKey(page, key);
    const s = await waitState(page, pred, timeoutMs || 10000, true);
    if (pred(s)) return s;
  }
  return await state(page);
}
const num = (s, k) => parseInt(s[k] || '0');
const isWin = (s) => s.screen === 'win';
const isLose = (s) => s.screen === 'lose';
const isRunover = (s) => s.screen === 'runover' ||
  s.dbg === 'runover';

async function setBot(page, on) {
  for (let attempt = 0; attempt < 16; attempt++) {
    const cur = await state(page);
    if (cur.auto === (on ? '1' : '0')) return cur;
    await refocus(page, attempt % 2 === 0);
    await page.keyboard.down('a');
    await sleep(300);
    await page.keyboard.up('a');
    await sleep(300);
    const s = await waitState(page,
      (x) => x.auto === (on ? '1' : '0'), 8000, true);
    if (s.auto === (on ? '1' : '0')) return s;
  }
  return await state(page);
}
async function botOff(page) {
  let s = await state(page);
  if (s.auto !== '1') return s;
  for (let attempt = 0; attempt < 4 && s.auto === '1'; attempt++) {
    await refocus(page, attempt % 2 === 0);
    await tapKey(page, 'x');
    s = await waitState(page, (x) => x.auto === '0', 6000, true);
  }
  if (s.auto === '1') s = await setBot(page, false);
  return s;
}
const JAR_XY = [[790, 380], [970, 380], [790, 235],
                [970, 235]];
const jarXY = (c) => JAR_XY[c];

function pngDistinctColors(buf) {
  if (!buf || buf.slice(0, 8).toString('hex') !==
      '89504e470d0a1a0a') return -1;
  let off = 8, width = 0, height = 0, bitDepth = 0, colorType = 6;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.slice(off + 4, off + 8).toString('ascii');
    const data = buf.slice(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    return -1;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const colors = new Set();
  const prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const filter = raw[rowStart];
    const row = Buffer.alloc(stride);
    for (let i = 0; i < stride; i++) {
      const v = raw[rowStart + 1 + i];
      const a = i >= bpp ? row[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let pred = 0;
      if (filter === 1) pred = a;
      else if (filter === 2) pred = b;
      else if (filter === 3) pred = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a),
          pb = Math.abs(p - b), pc = Math.abs(p - c);
        pred = (pa <= pb && pa <= pc) ? a
          : (pb <= pc ? b : c);
      }
      row[i] = (v + pred) & 0xff;
    }
    row.copy(prev);
    if (y % 4 !== 0) continue;
    for (let x = 0; x < width; x += 4) {
      const i = x * bpp;
      colors.add((row[i] >> 4) + ',' + (row[i + 1] >> 4) + ',' +
        (row[i + 2] >> 4));
    }
  }
  return colors.size;
}

async function launch(port) {
  const bundle = findBundleDir();
  if (!bundle) {
    console.error('No bundle under dist/html5 (build first)');
    process.exit(2);
  }
  const server = await serveBundle(bundle, port);
  fs.writeFileSync(path.join(OUT, 'redirect.html'),
    '<!doctype html>\n<html><body><div>redirecting to the ' +
    'game...</div>\n<script>location.href = ' +
    '\'http://localhost:' + port + '/index.html\';</script>\n' +
    '</body></html>\n');
  console.log('serving', bundle, 'on http://localhost:' + port);
  const browser = await chromium.launch({
    executablePath: '/opt/meta-chromium/chrome',
    args: ['--no-sandbox', '--disable-dev-shm-usage',
      '--allow-file-access-from-files',
      '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--hatch-webgl-allowed-domains-file=' +
        path.join(OUT, 'webgl-policy-all.txt'),
      '--hatch-webgl-allowed-domains-sha256=' +
        '8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-features=LocalNetworkAccessChecks,' +
        'BlockInsecurePrivateNetworkRequests,' +
        'local-network-access-check',
      '--proxy-server=http://127.0.0.1:3129',
      '--proxy-bypass-list=localhost,127.0.0.1',
      '--single-process',
      '--js-flags=--max-old-space-size=1024',
      '--ignore-certificate-errors'],
  });
  const context = await browser.newContext({
    viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  const logs = [];
  page.on('pageerror', (e) => {
    if (e.message.includes('browsingTopics') ||
        e.message === 'Event') {
      logs.push('IGNORED: ' + e.message); return;
    }
    errors.push('PAGEERROR: ' + e.message);
  });
  page.on('console', (m) => {
    const t = m.text();
    logs.push(m.type() + ': ' + t.slice(0, 300));
    if (t.includes('HeaderLift service response error')) return;
    if (t.includes('Cross-Origin-Opener-Policy header has ' +
        'been ignored')) return;
    if (t.includes('browsingTopics')) return;
    if (t.includes('Failed to load resource')) return;
    if (t.includes('prebid') || t.includes('cdn.jsdelivr') ||
        t.includes('CORS policy')) return;
    if (m.type() === 'error') {
      errors.push('CONSOLE: ' + t.slice(0, 300));
    }
  });
  page.on('requestfailed', (r) => {
    const u = r.url();
    let host = '';
    try { host = new URL(u).hostname; } catch (e) { host = u; }
    if (host !== 'localhost' && host !== '127.0.0.1') {
      logs.push('IGNORED-REQFAIL(ad): ' + u.slice(0, 160));
      return;
    }
    if (/favicon\.ico/.test(u)) {
      logs.push('IGNORED-REQFAIL(favicon)'); return;
    }
    errors.push('REQFAIL: ' + u.slice(0, 160) + ' ' +
      ((r.failure() || {}).errorText || ''));
  });
  await page.goto('file://' + path.join(OUT, 'redirect.html'),
    { waitUntil: 'load', timeout: 120000 });
  await sleep(9000); // wasm engine boot
  return { browser, server, page, errors, logs };
}

module.exports = {
  OUT, PROJ, W, H, XY, levelXY, parseLevels, sleep, shot, state,
  waitState, clickHold, clickExpect, clickOnce, tapKey,
  refocus, tapKeyExpect, num, isWin, isLose,
  isRunover, setBot, botOff, pngDistinctColors,
  launch, jarXY,
};
