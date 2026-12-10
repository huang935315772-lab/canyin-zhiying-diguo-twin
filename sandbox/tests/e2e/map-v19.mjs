/* 地图组 v1.9 验收：twin-repo/twin.html（8896）+ 瓦片 8897。
 * 逐项验：首屏真实加载进度、cityreal 三报错清零、公交图层开关与切城跟随（广州/深圳/成都）、
 * 城市切换三城+全国、门店图钉 geobase 坐标。
 * 全程零 pageerror、零 console error（本批不设无害噪音过滤）才算通过。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/map-v19.mjs */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const SHOTS = '/home/hatch/workspace/map-v19-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const results = [];
const pageErrors = [];
const consoleErrors = [];
const loadSamples = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const coordNear = (c, exp, tol = 0.005) => c && near(c[0], exp[0], tol) && near(c[1], exp[1], tol);
// 地图玩法层就绪才断言：无头环境帧率低，固定 sleep 会撞上图层未建好的中间态；用定时轮询，不依赖 rAF
async function waitReady(tag) {
  try {
    await page.waitForFunction(() => { const m = window.CITYREAL && CITYREAL._map(); return m && !!m.getLayer('trade-fill'); }, null, { timeout: 60000, polling: 500 });
    await page.waitForTimeout(2000);
    return true;
  } catch (e) { console.log('  ❌ 地图玩法层未就绪：' + tag); return false; }
}
async function shot(name) {
  try { await page.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 60000 }); }
  catch (e) { console.log('  ⚠ 截图超时（不计入失败）：' + name + ' — ' + String(e.message || e).slice(0, 120)); }
}
// 公交重建是事件驱动的（视角转完 idle 后才按真实视野重建），等视野内线路与站点都大于 0 再断言
async function waitBus(tag) {
  try {
    await page.waitForFunction(() => { const s = window.CITYREAL && CITYREAL.state(); return s && s.busRoutes > 0 && s.busStops > 0; }, null, { timeout: 20000, polling: 500 });
    return true;
  } catch (e) { console.log('  ❌ 公交图层未在视野内出现：' + tag); return false; }
}
// 公交计数在切城/开关后会重建多次（先按旧视野或飞行途中的大视野算一次，idle/moveend
// 后再按真实视野重建）：读数须等连续两次采样一致才采信，否则中间态读数会把验收带偏
// （2026-12-10 v2.0：三城 busStops 均读 420，即渲染上限的旧值/截断值被当成视野计数）。
async function waitBusSettled(tag) {
  let prev = null;
  for (let i = 0; i < 10; i++) {
    const s = await page.evaluate(() => { const st = window.CITYREAL && CITYREAL.state(); return st ? [st.busRoutes, st.busStops, st.busStopsRendered] : null; });
    if (s && prev && s[0] === prev[0] && s[1] === prev[1] && s[2] === prev[2]) return true;
    prev = s;
    await page.waitForTimeout(1500);
  }
  console.log('  ⚠ 公交计数未收敛：' + tag + '（取最后一次读数继续验收）');
  return false;
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(String(e.message || e).slice(0, 300)));
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)); });

try {
  console.log('[map-v19] 加载 ' + URL);
  const navP = page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  // 首屏加载进度：导航起就高频采样 #crLoad（事件驱动的真实进度，稍纵即逝）
  for (let i = 0; i < 50; i++) {
    const s = await page.evaluate(() => {
      const el = document.querySelector('#crLoad');
      if (!el) return null;
      const bar = el.querySelector('.cr-load-bar i');
      const sub = el.querySelector('.cr-load-s');
      return { on: el.classList.contains('on'), w: bar ? bar.style.width : '', sub: sub ? sub.textContent : '' };
    }).catch(() => null);
    if (s) loadSamples.push(s);
    if (s && !s.on && loadSamples.some(x => x.on)) break;
    await page.waitForTimeout(120);
  }
  await navP;
  await page.waitForTimeout(10000);
  await waitReady('广州首屏');
  const sawProgress = loadSamples.some(x => x.on) && loadSamples.some(x => x.on && x.w && x.w !== '0%');
  const subTexts = [...new Set(loadSamples.filter(x => x.on).map(x => x.sub))];
  check('首屏加载进度：出现过真实进度条与文案', sawProgress, '采样文案：' + subTexts.join(' / '));
  check('首屏加载完成：进度层已隐藏', await page.evaluate(() => !(document.querySelector('#crLoad') || {}).classList?.contains('on')));

  const st0 = await page.evaluate(() => (window.CITYREAL ? CITYREAL.state() : null));
  check('地图启动：CITYREAL.state() 可读，当前广州', !!st0 && st0.zoom > 10, st0 ? `zoom=${st0.zoom} tier=${st0.tier} pins=${st0.pins.length}` : 'CITYREAL 缺失');
  check('首屏加载进度：瓦片计数真实推进过（tile 事件）', !!st0 && st0.loadTiles > 0, st0 ? `loadTiles=${st0.loadTiles}` : 'state 缺失');
  // 门店图钉：广州两家店须落在 geobase 真实坐标上
  const gzPins = st0 ? st0.pins : [];
  const gz1 = gzPins.find(p => p.name.includes('广州1店'));
  const gz2 = gzPins.find(p => p.name.includes('广州2店'));
  check('门店图钉：广州1店 [113.319, 23.125]', !!gz1 && coordNear(gz1.coord, [113.319, 23.125]), gz1 ? gz1.coord.join(',') : '无图钉');
  check('门店图钉：广州2店 [113.270, 22.989]', !!gz2 && coordNear(gz2.coord, [113.270, 22.989]), gz2 ? gz2.coord.join(',') : '无图钉');
  await shot('gz');

  // 公交图层：广州开
  await page.evaluate(() => window.CITYREAL.toggleLayer('bus'));
  await waitBus('广州');
  await waitBusSettled('广州');
  const stBus = await page.evaluate(() => CITYREAL.state());
  const busLayer = await page.evaluate(() => { const m = CITYREAL._map(); return m && m.getLayer('bus-lines') ? m.getLayoutProperty('bus-lines', 'visibility') : 'missing'; });
  // 计数口径（2026-12-10 v2.0 修正）：busStops 是视野内全部站点（广州实测数千，必 > 420），
  // busStopsRendered 是实际画出的站数（上限 420）；此前 busStops 取的是截断后的长度，三城恒为 420。
  check('公交图层：广州开后有真实线路', stBus.busRoutes > 50 && stBus.busStops > 420 && stBus.busStopsRendered === 420, `视野内 ${stBus.busRoutes} 条线 / ${stBus.busStops} 个站（画出 ${stBus.busStopsRendered} 个，上限 420）`);
  check('公交图层：bus-lines 图层可见', busLayer === 'visible', 'visibility=' + busLayer);
  await shot('bus-gz');

  // 切城：深圳（公交开关保持开着，图层须跟随）
  const swSz = await page.evaluate(() => (window.DeliveryMap ? DeliveryMap.switchCity('深圳') : false));
  await waitReady('深圳');
  await waitBus('深圳');
  await waitBusSettled('深圳');
  const stSz = await page.evaluate(() => CITYREAL.state());
  const szCenter = await page.evaluate(() => CITYREAL._map().getCenter().toArray());
  const szBtn = await page.evaluate(() => (document.querySelector('#dmCityBtn') || {}).textContent || '');
  const szTitle = await page.evaluate(() => (document.querySelector('#crTitle') || {}).textContent || '');
  check('城市切换：深圳 switchCity 返回 true', swSz === true);
  check('城市切换：深圳地图中心 [114.057, 22.543]', coordNear(szCenter, [114.057, 22.543], 0.02), szCenter.map(v => +v.toFixed(3)).join(','));
  check('城市切换：深圳门店图钉 深圳1店 [113.937, 22.518]', (stSz.pins.find(p => p.name.includes('深圳1店')) || {}).coord && coordNear(stSz.pins.find(p => p.name.includes('深圳1店')).coord, [113.937, 22.518]), JSON.stringify(stSz.pins));
  check('城市切换：深圳顶栏按钮与地图标题跟上', szBtn.includes('深圳') && szTitle.includes('深圳市'), `btn=${szBtn} title=${szTitle}`);
  // 深圳视野内站点不足 420（bus-gz.json 只覆盖到经度 113.95 以西，深市中心以东无站；
  // 默认视野内约 150–335 个）：busStops 须等于实际画出的站数，不许再顶在 420 上限。
  check('公交图层：切到深圳后仍有真实线路（开关保持开）', stSz.busRoutes > 0 && stSz.busStops > 0 && stSz.busStops === stSz.busStopsRendered && stSz.busStopsRendered <= 420, `视野内 ${stSz.busRoutes} 条线 / ${stSz.busStops} 个站（画出 ${stSz.busStopsRendered} 个）`);
  await shot('sz');

  // 切城：成都（bus-cd.json 真实数据，OSM 覆盖较薄）
  const swCd = await page.evaluate(() => (window.DeliveryMap ? DeliveryMap.switchCity('成都') : false));
  await waitReady('成都');
  await waitBus('成都');
  await waitBusSettled('成都');
  const stCd = await page.evaluate(() => CITYREAL.state());
  const cdCenter = await page.evaluate(() => CITYREAL._map().getCenter().toArray());
  const cdTitle = await page.evaluate(() => (document.querySelector('#crTitle') || {}).textContent || '');
  check('城市切换：成都 switchCity 返回 true', swCd === true);
  check('城市切换：成都地图中心 [104.066, 30.660]', coordNear(cdCenter, [104.066, 30.660], 0.02), cdCenter.map(v => +v.toFixed(3)).join(','));
  check('城市切换：成都标题跟上', cdTitle.includes('成都市'), 'title=' + cdTitle);
  // 成都视野内站点约 750–1000 个（bus-cd.json 全市 1605 站）：busStops 须 > 420，画出恒为上限 420。
  check('公交图层：成都有真实线路（bus-cd.json）', stCd.busRoutes > 0 && stCd.busStops > 420 && stCd.busStopsRendered === 420, `视野内 ${stCd.busRoutes} 条线 / ${stCd.busStops} 个站（画出 ${stCd.busStopsRendered} 个） busNoData=${stCd.busNoData}`);
  await shot('cd');

  // 切回广州：图钉与公交恢复
  await page.evaluate(() => window.DeliveryMap.switchCity('广州'));
  await waitReady('切回广州');
  await waitBus('切回广州');
  await waitBusSettled('切回广州');
  const stBack = await page.evaluate(() => CITYREAL.state());
  check('城市切换：切回广州，广州图钉与公交恢复', stBack.pins.some(p => p.name.includes('广州1店')) && stBack.busRoutes > 50, `pins=${stBack.pins.length} bus=${stBack.busRoutes}`);
  // 三城站数互不相同（v2.0 前三城 busStops 恒为 420 的旧症复发即失败）
  check('公交计数口径：三城视野内站数互不相同', new Set([stBus.busStops, stSz.busStops, stCd.busStops]).size === 3, `广州 ${stBus.busStops} / 深圳 ${stSz.busStops} / 成都 ${stCd.busStops}`);

  // 全国档：缩到 nation
  await page.evaluate(() => { const m = CITYREAL._map(); m.setZoom(4.5); });
  await page.waitForTimeout(4000);
  const stNat = await page.evaluate(() => CITYREAL.state());
  check('全国图：缩到 nation 档', stNat.tier === 'nation', 'tier=' + stNat.tier + ' zoom=' + stNat.zoom);
  await shot('nation');

  // 快速连续切城（setup 实例守卫回归）：广州→深圳→成都，不抛错
  await page.evaluate(() => { window.DeliveryMap.switchCity('广州'); window.DeliveryMap.switchCity('深圳'); window.DeliveryMap.switchCity('成都'); });
  await waitReady('快速连续切城');
  const stRapid = await page.evaluate(() => CITYREAL.state());
  check('快速连续切城后地图仍正常', !!stRapid && stRapid.tier === 'city', stRapid ? `pins=${stRapid.pins.length}` : 'state 缺失');

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error（含 winlights/mallglow/cars-glow）', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 5).join(' | ') : '');
} catch (e) {
  console.log('  ❌ 验收执行异常：' + e.message.slice(0, 300));
  await page.screenshot({ path: SHOTS + '/last-failure.png' }).catch(() => {});
  results.push({ name: '验收执行异常', ok: false });
} finally {
  await browser.close();
}
const passed = results.filter(r => r.ok).length;
console.log(`[map-v19] ${passed}/${results.length} 通过；pageerror ${pageErrors.length} 条，console error ${consoleErrors.length} 条`);
if (passed !== results.length) process.exit(1);
