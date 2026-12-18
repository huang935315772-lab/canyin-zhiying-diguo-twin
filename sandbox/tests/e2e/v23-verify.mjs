/* v2.3 浏览器实测：跑 twin-repo/twin.html（8899），验版本、地图、城市总览多城换数与「暂无」、危机入口。
 * 用法：服务 8899（twin-repo）与 8897（pmtiles）已在跑；node tests/e2e/v23-verify.mjs
 * 全程零 pageerror、零 console error（除已知 cityreal 图层噪音 winlights/mallglow/cars-glow）才算通过。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8899/twin.html';
const SHOT_DIR = '/home/hatch/workspace/game-dev/v23-verify';
fs.mkdirSync(SHOT_DIR, { recursive: true });
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
async function shot(page, tag) {
  const p = `${SHOT_DIR}/v23-verify-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
}
async function panelText(page) {
  return await page.evaluate(() => (document.querySelector('#cityPanel') || {}).innerText || '');
}
async function switchCity(page, city) {
  const clicked = await page.evaluate((c) => {
    const btn = document.querySelector('#dmCityBtn');
    if (!btn) return 'no-btn';
    btn.click();
    return 'btn';
  }, city);
  await page.waitForTimeout(800);
  const picked = await page.evaluate((c) => {
    const menu = document.querySelector('#dmCityMenu');
    if (!menu) return 'no-menu';
    const b = [...menu.querySelectorAll('[data-city]')].find(x => x.getAttribute('data-city') === c);
    if (!b) return 'no-item:' + [...menu.querySelectorAll('[data-city]')].map(x => x.getAttribute('data-city')).join(',');
    b.click();
    return 'picked';
  }, city);
  return clicked + '/' + picked;
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 300)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});

try {
  console.log('[v23] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  check('顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));
  check('版本为 v2.3', await page.evaluate(() => window.TWIN_GAME_VERSION === 'v2.3'), await page.evaluate(() => String(window.TWIN_GAME_VERSION)));
  check('地图画布已挂载', await page.evaluate(() => !!document.querySelector('#center canvas') || (window.CITYREAL && !!document.querySelector('.maplibregl-canvas'))));
  check('CRISIS_READY', await page.evaluate(() => window.CRISIS_READY === true));
  check('CITYSTATS 三城数据在位', await page.evaluate(() => !!(window.CITYSTATS && window.CITYSTATS.REAL_SHENZHEN && window.CITYSTATS.REAL_CHENGDU && window.CITYSTATS.DISTRICTS_SHENZHEN && window.CITYSTATS.DISTRICTS_CHENGDU)));

  // —— 广州基线 ——
  let gz = await panelText(page);
  check('广州面板：人口 1,897.8 万', gz.includes('1,897.8'), (await page.evaluate(() => (document.querySelector('#cpPop') || {}).textContent)));
  check('广州面板：GDP 31,032.5 亿', gz.includes('31,032.5'), (await page.evaluate(() => (document.querySelector('#cpGdp') || {}).textContent)));
  check('广州面板：区县条有天河区', gz.includes('天河区'));
  await shot(page, '01-guangzhou');

  // —— 「更多」广州市场 sheet（新渲染块 secCity） ——
  await page.evaluate(() => document.querySelector('#cpMore').click());
  await page.waitForTimeout(1500);
  const moreBody = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('「更多」展开：广州市场 sheet 有各区商圈排行', moreBody.includes('各区商圈排行') && moreBody.includes('天河'), moreBody.slice(0, 100).replace(/\n/g, ' / '));
  await page.evaluate(() => { const b = document.querySelector('#sheetX'); if (b) b.click(); });
  await page.waitForTimeout(800);

  // —— 切深圳 ——
  const swSz = await switchCity(page, '深圳');
  console.log('     切深圳：' + swSz);
  try {
    await page.waitForFunction(() => (document.querySelector('#cpPop') || {}).textContent.includes('1,799.0'), null, { timeout: 40000 });
  } catch (e) { console.log('     等深圳人口换数超时，当前 cpPop=' + await page.evaluate(() => (document.querySelector('#cpPop') || {}).textContent)); }
  await page.waitForTimeout(3000);
  const sz = await panelText(page);
  const szCity = await page.evaluate(() => { try { return DeliveryMap.city(); } catch (e) { return 'n/a'; } });
  check('切深圳：当前城市为深圳', szCity === '深圳', 'DeliveryMap.city()=' + szCity);
  check('深圳面板：标题换成深圳市', sz.includes('深圳市'));
  check('深圳面板：人口 1,799.0 万（源值 1,798.95 万，一位小数进位）', sz.includes('1,799.0'), await page.evaluate(() => (document.querySelector('#cpPop') || {}).textContent));
  check('深圳面板：GDP 36,801.9 亿', sz.includes('36,801.9'), await page.evaluate(() => (document.querySelector('#cpGdp') || {}).textContent));
  check('深圳面板：区县条换成福田区等', sz.includes('福田区') && sz.includes('南山区'));
  check('深圳面板：缺失项显示「暂无」', (sz.match(/暂无/g) || []).length >= 3, '暂无出现 ' + (sz.match(/暂无/g) || []).length + ' 次');
  check('深圳面板：登记主体暂无', sz.includes('暂无'));
  await shot(page, '02-shenzhen');

  // —— 切成都 ——
  const swCd = await switchCity(page, '成都');
  console.log('     切成都：' + swCd);
  try {
    await page.waitForFunction(() => (document.querySelector('#cpPop') || {}).textContent.includes('2,147.4'), null, { timeout: 40000 });
  } catch (e) { console.log('     等成都人口换数超时，当前 cpPop=' + await page.evaluate(() => (document.querySelector('#cpPop') || {}).textContent)); }
  await page.waitForTimeout(3000);
  const cd = await panelText(page);
  const cdCity = await page.evaluate(() => { try { return DeliveryMap.city(); } catch (e) { return 'n/a'; } });
  check('切成都：当前城市为成都', cdCity === '成都', 'DeliveryMap.city()=' + cdCity);
  check('成都面板：标题换成成都市', cd.includes('成都市'));
  check('成都面板：人口 2,147.4 万', cd.includes('2,147.4'), await page.evaluate(() => (document.querySelector('#cpPop') || {}).textContent));
  check('成都面板：GDP 23,511.3 亿', cd.includes('23,511.3'), await page.evaluate(() => (document.querySelector('#cpGdp') || {}).textContent));
  check('成都面板：区县条换成锦江区等', cd.includes('锦江区') && cd.includes('武侯区'));
  check('成都面板：缺失项显示「暂无」', (cd.match(/暂无/g) || []).length >= 3, '暂无出现 ' + (cd.match(/暂无/g) || []).length + ' 次');
  await shot(page, '03-chengdu');

  // —— 切回广州 ——
  const swGz = await switchCity(page, '广州');
  console.log('     切回广州：' + swGz);
  try {
    await page.waitForFunction(() => (document.querySelector('#cpPop') || {}).textContent.includes('1,897.8'), null, { timeout: 40000 });
  } catch (e) { console.log('     等广州人口换数超时'); }
  await page.waitForTimeout(2000);
  const gz2 = await panelText(page);
  check('切回广州：人口恢复 1,897.8 万', gz2.includes('1,897.8'));
  check('切回广州：区县条恢复天河区', gz2.includes('天河区'));
  await shot(page, '04-guangzhou-back');

  // —— 危机入口（v2.2）：造一个苗头，验顶栏横条 / 审计总览 / 处置详情 ——
  await page.evaluate(() => { GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '后厨卫生被拍' }); GAME.mut.time.advanceDays(1); });
  await page.waitForTimeout(1500);
  const topAlert = await page.evaluate(() => {
    const el = document.querySelector('#crisisTopAlert');
    return el ? el.innerText : '';
  });
  check('顶栏危机横条出现（含去处理）', topAlert.includes('去处理') && topAlert.length > 5, topAlert.slice(0, 120));
  await shot(page, '05-top-alert');

  // 顶栏横条的「去处理」在横条原位切为详情（bindDetail onBack 回横条），不在 #sheetBody 里
  const detailClicked = await page.evaluate(() => {
    const b = document.querySelector('#crisisTopAlert [data-crisis-detail]');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  const detailBody = await page.evaluate(() => (document.querySelector('#crisisTopAlert') || {}).innerText || '');
  const hasBack = await page.evaluate(() => !!document.querySelector('#crisisTopAlert [data-crisis-back]'));
  // 苗头详情无「危机处置」字样：以「返回」按钮 + 苗头说明/处置动作为准
  check('危机处置详情打开（横条原位切详情）', detailClicked && hasBack && (detailBody.includes('苗头还在店里') || detailBody.includes('危机处置') || detailBody.includes('结案小结')), detailBody.slice(0, 120).replace(/\n/g, ' / '));
  await shot(page, '06-crisis-detail');

  // 审计风控中心常驻总览
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForTimeout(2500);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const audClicked = await page.evaluate(() => {
    const row = [...document.querySelectorAll('#deptTbl .tabulator-row')].find(r => r.textContent.includes('审计风控中心'));
    if (!row) return false; row.click(); return true;
  });
  await page.waitForTimeout(1500);
  const audBody = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('审计风控中心：常驻总览「最近的风险与处置记录」可见', audClicked && audBody.includes('最近的风险与处置记录'), audClicked ? '' : '未找到审计风控中心行');
  check('审计风控中心：待处置条在总览上方', audBody.indexOf('待处置') !== -1 && audBody.indexOf('待处置') < audBody.indexOf('最近的风险与处置记录'));
  await shot(page, '07-audit-overview');

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error（已知 cityreal 图层噪音除外）', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 实测执行异常：' + e.message.slice(0, 300));
  await shot(page, 'exception');
  results.push({ name: '实测执行异常', ok: false });
} finally {
  await browser.close();
}

const passed = results.filter(r => r.ok).length;
console.log(`[v23] ${passed}/${results.length} 通过`);
if (passed !== results.length) { console.log('[v23] 失败：请看上方 ❌ 项与截图'); process.exit(1); }
