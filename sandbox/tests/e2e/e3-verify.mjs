/* E3 独立复验（一次性）：B5 真鼠标拖拽+点标记、B6 排名卡、星火残留、窄屏横屏排名压缩。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/e3-verify.mjs
 * 自起 rangeserver（8898，服务 build-out/）。只用 Playwright 真鼠标事件
 * （page.mouse 拖拽 / 按坐标点击），不用 DOM .click() 断言交互。
 * 不改构建脚本与游戏文件；失败截图存 tests/e2e/last-failure-e3-*.png。
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)); // sandbox/tests/e2e
const SB = path.resolve(HERE, '../..');
const OUT = path.join(SB, 'build-out');
const URL = 'http://127.0.0.1:8898/v24-index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pageErrors = [];
let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
  if (ok) pass++; else fail++;
}

const server = spawn('node', ['rangeserver.mjs', OUT, '8898'], { cwd: SB, stdio: 'ignore' });
let serverUp = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try { const r = await fetch(URL, { method: 'HEAD' }); if (r.ok) { serverUp = true; break; } } catch (e) {}
}
if (!serverUp) { console.error('[E3] rangeserver 启动失败'); server.kill(); process.exit(1); }

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 300)));
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  // 种子 8 家店（与 v24-accept FIXTURE 同款），存档后刷新读档
  await page.evaluate(() => {
    G = defaultState(); G.started = true;
    const defs = [
      ['shanghai', 'east', 'commercial', '上海', 1], ['beijing', 'north', 'commercial', '北京', 1],
      ['guangzhou', 'south', 'commercial', '广州', 1], ['shenzhen', 'south', 'office', '深圳', 1],
      ['hangzhou', 'east', 'residential', '杭州', 1], ['shanghai', 'east', 'office', '上海', 2],
      ['beijing', 'north', 'residential', '北京', 2], ['guangzhou', 'south', 'office', '广州', 2],
    ];
    defs.forEach(([cityId, regionId, zoneId, cityName, n]) => {
      const st = createStoreObj({ name: formatStoreName(regionId, zoneId, n, cityName), zoneId, area: 120, renoId: 'standard', plotId: null, regionId, cityId });
      st.open = true; st.openDay = 1; st.renoDaysLeft = 0; st.firePassed = true; st.envPassed = true; st.openKitchen = true;
      G.stores.push(st);
    });
    saveGame(true);
  });
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  const desk = await page.evaluate(() => ({
    desktop: document.body.classList.contains('v24-desktop'),
    build: (window.__v24Build || {}).version,
    bridge: window.__v24BridgeInstalled === true,
  }));
  check('E3 桌面 twin + Bridge 已安装', desk.desktop && desk.bridge, JSON.stringify(desk));
  check('E3 构建版本 v24-7', desk.build === 'v24-7', desk.build);

  await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 60000 });
  await page.waitForTimeout(4000);
  const centerOf = () => page.evaluate(() => {
    try { const m = (window.CITYREAL && typeof CITYREAL._map === 'function') ? CITYREAL._map() : null; if (!m) return null; const c = m.getCenter(); return [+c.lng.toFixed(4), +c.lat.toFixed(4)]; } catch (e) { return 'ERR ' + e.message; }
  });

  // ---------- B5a 真鼠标拖拽 ----------
  const c0 = await centerOf();
  await page.mouse.move(720, 450);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(720 + i * 20, 450); await sleep(60); }
  await page.mouse.up();
  await page.waitForTimeout(1800);
  const c1 = await centerOf();
  const moved = Array.isArray(c0) && Array.isArray(c1) && Math.abs(c1[0] - c0[0]) > 0.01;
  check('B5 拖拽：真鼠标拖 720,450→920,450 后地图中心移动', moved, `before=[${c0}] after=[${c1}]`);
  await page.evaluate(() => { try { CITYREAL.flyTo(113.30, 23.175, 11.4, 52); } catch (e) {} });
  await page.waitForTimeout(2500);

  // ---------- B5b 真鼠标点门店标记 + 信息卡标题无星火 ----------
  const pin = await page.evaluate(() => {
    const pins = [...document.querySelectorAll('.cr-pin')].filter((el) => (el.textContent || '').includes('广州'));
    if (!pins.length) return null;
    const r = pins[0].getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, label: pins[0].textContent.trim() };
  });
  check('E3 找到广州门店标记 pin', !!pin, JSON.stringify(pin));
  let cardTitle = '';
  if (pin) {
    const before = await page.evaluate(() => document.getElementById('crSheet').classList.contains('on'));
    await page.mouse.click(pin.x, pin.y);
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => {
      const sheet = document.getElementById('crSheet');
      const h = sheet.querySelector('h3,h2,.crTitle,[class*=title]') || sheet;
      return { on: sheet.classList.contains('on'), txt: (sheet.textContent || '').slice(0, 200), title: (h.textContent || '').trim().slice(0, 80) };
    });
    cardTitle = after.title;
    check('B5 点标记：真鼠标点击后信息卡打开且含月营收', !before && after.on && after.txt.includes('月营收'), `before=${before} on=${after.on} txt=${after.txt.slice(0, 80)}`);
    check('星火修复：信息卡标题不含“星火”', !after.txt.includes('星火'), `title=${after.title}`);
    check('星火修复：信息卡标题为真实店名（行无疆·广州）', /行无疆·广州/.test(after.title), `title=${after.title}`);
    await page.evaluate(() => document.getElementById('crSheet').classList.remove('on'));
  }

  // ---------- B6 排名卡：跑 3 天 ----------
  // 注意：advanceDays(3) 本身同步阻塞约 6 秒（3×simulateOneDay+存档+全量渲染），
  // 且遇待拍板决策事件会提前截断（游戏既有行为，日数 1→2/3/4 均可能）；
  // 排名卡靠 500ms interval 重渲染，实测更新延迟约 1–1.5 秒，故轮询至多 10 秒判定，
  // 单次 2.5 秒读数在负载下可能撞上旧渲染（E3 首轮即因此误报一次）。
  const day0 = await page.evaluate(() => G.day);
  await page.evaluate(() => { try { advanceDays(3, true); } catch (e) { return 'ERR ' + e.message; } });
  let rank = null, rankLatency = null;
  for (let t = 500; t <= 10000; t += 500) {
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#rankList .rankRow')].map((r) => ({
        name: (r.querySelector('.rn') || {}).textContent || '',
        rev: (r.querySelector('.rv2') || {}).textContent || '',
        visible: getComputedStyle(r).display !== 'none' && r.getBoundingClientRect().height > 0,
      }));
      const stores = (window.MOCK && window.MOCK.stores ? window.MOCK.stores : []).map((s) => ({ name: s.name, revenue: s.revenue }));
      return { day: G.day, rows, stores: stores.sort((a, b) => b.revenue - a.revenue) };
    });
    const revNums = r.rows.map((x) => parseInt((x.rev || '').replace(/[¥,]/g, ''), 10) || 0);
    const topOk = r.rows.length === 3 && r.rows.every((x) => x.visible) && revNums.every((n) => n > 0) &&
      r.rows.map((x) => x.name).join('|') === r.stores.slice(0, 3).map((s) => s.name.replace(/（.*?）/, '')).join('|');
    if (topOk) { rank = r; rankLatency = t; break; }
    rank = r;
  }
  console.log('     [B6] day ' + day0 + ' -> ' + rank.day + ' 首次一致 +'+ rankLatency + 'ms rows=' + JSON.stringify(rank.rows));
  console.log('     [B6] stores by revenue=' + JSON.stringify(rank.stores));
  const revNums = rank.rows.map((r) => parseInt((r.rev || '').replace(/[¥,]/g, ''), 10) || 0);
  check('B6 排名卡：3 天后桌面有 3 行可见真实数据', rank.rows.length === 3 && rank.rows.every((r) => r.visible), JSON.stringify(rank.rows));
  check('B6 排名卡：店名均为真实行无疆店名', rank.rows.every((r) => r.name.startsWith('行无疆·')), rank.rows.map((r) => r.name).join(' / '));
  check('B6 排名卡：营收均为真实正数且降序', revNums.every((n) => n > 0) && revNums[0] >= revNums[1] && revNums[1] >= revNums[2], 'revenues=' + revNums.join(','));
  check('B6 排名卡：与 MOCK.stores revenue Top3 一致', rank.rows.map((r) => r.name).join('|') === rank.stores.slice(0, 3).map((s) => s.name.replace(/（.*?）/, '')).join('|'),
    'top3=' + rank.stores.slice(0, 3).map((s) => s.name).join(' / '));

  // ---------- 可见文本禁令：桌面 twin 可见文本 ----------
  const visDesk = await page.evaluate(() => document.body.innerText || '');
  check('星火残留：桌面可见文本无“星火”', !visDesk.includes('星火'), visDesk.includes('星火') ? visDesk.slice(visDesk.indexOf('星火') - 40, visDesk.indexOf('星火') + 40) : '');
  check('星火残留：桌面可见文本无“指挥中心”', !visDesk.includes('指挥中心'), '');

  // ---------- 窄屏横屏 932×430：排名只显第 1 名（媒体查询有意压缩） ----------
  await page.setViewportSize({ width: 932, height: 430 });
  await page.waitForTimeout(1500);
  const narrow = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#rankList .rankRow')].map((r) => getComputedStyle(r).display);
    return { rows, mq: window.matchMedia('(max-width:960px) and (orientation:landscape)').matches };
  });
  console.log('     [窄屏] mq=' + narrow.mq + ' row displays=' + JSON.stringify(narrow.rows));
  check('B6 窄屏横屏：媒体查询命中且只显第 1 名（有意压缩）', narrow.mq && narrow.rows.length === 3 && narrow.rows[0] !== 'none' && narrow.rows[1] === 'none' && narrow.rows[2] === 'none',
    JSON.stringify(narrow));

  // ---------- 手机竖屏 390×844：可见文本同样无禁令词 ----------
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1500);
  const visMob = await page.evaluate(() => document.body.innerText || '');
  check('星火残留：手机可见文本无“星火”', !visMob.includes('星火'), '');
  check('星火残留：手机可见文本无“指挥中心”', !visMob.includes('指挥中心'), '');

  check('E3 全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
} catch (e) {
  console.log('  ❌ 验证异常：' + (e && e.message));
  await page.screenshot({ path: 'tests/e2e/last-failure-e3-verify.png', timeout: 60000 }).catch(() => {});
  fail++;
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
console.log(`[E3] ${pass} 通过 / ${fail} 失败`);
process.exit(fail ? 1 : 0);
