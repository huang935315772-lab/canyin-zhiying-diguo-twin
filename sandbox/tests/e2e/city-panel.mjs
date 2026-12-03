/* 城市总览面板 e2e：真实广州数据 + 9 项动态联动 + 更多/经营分析。
 * 真实浏览器加载原型 twin.html（8896），断言面板新数进、旧数出，
 * 更多 sheet 三页签与经营分析·城市市场可打开，份额历史快进 2 天后成图。
 * 全程零 pageerror、零 console error（过滤已知无害噪音）才算通过。
 * 用法：node tests/e2e/city-panel.mjs（需 8896/8897 服务在跑，见 test-all.sh）
 * 截图：ui-framework/desktop-shots/91-city-panel-{main,more,analysis}.png */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const URL = 'http://127.0.0.1:8896/twin.html';
const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'ui-framework', 'desktop-shots');
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 200));
});

const panelText = () => page.evaluate(() => (document.getElementById('cityPanel') || {}).innerText || '');
const sheetText = () => page.evaluate(() => (document.getElementById('sheetBody') || {}).innerText || '');
const clickTab = t => page.evaluate(tt => {
  const b = document.querySelector('#sheetTabs button[data-t="' + tt + '"]');
  if (b) { b.click(); return true; } return false;
}, t);

try {
  console.log('[城市面板] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(14000); // 地图启动（PMtiles + WebGL）+ 面板刷新
  await page.waitForTimeout(2500); // 再等一个 2 秒刷新间隔，确保 refreshCityPanel 跑过

  // ---- 面板本体：新数进、旧数出 ----
  const txt = await panelText();
  check('面板：人口 1,897.8 万', txt.includes('1,897.8'));
  check('面板：GDP 31,032.5 亿', txt.includes('31,032.5'));
  check('面板：人均 GDP ¥164,171', txt.includes('164,171'));
  check('面板：登记主体 24.8 万家（单独一行）', txt.includes('24.8'));
  check('面板：全市餐饮门店 18.9 万家', txt.includes('18.9'));
  check('面板：门店数口径注明产业大数据报告', txt.includes('美食餐饮产业大数据报告'));
  check('面板：行无疆在广州（门店/营收/份额）', txt.includes('行无疆在广州') && txt.includes('占全市份额'));
  check('面板：旧数 ¥512 亿不在', !txt.includes('512'));
  check('面板：旧数 12.8 万家不在', !txt.includes('12.8'));
  check('面板：旧数 1,883 万不在', !txt.includes('1,883'));
  const curve = await page.evaluate(() => {
    const cv = document.getElementById('cpCurveCv');
    return cv ? { w: cv.width, h: cv.height } : null;
  });
  check('面板：今日客流曲线画布', !!curve && curve.w === 520 && curve.h === 120, JSON.stringify(curve));
  const distRows = await page.evaluate(() => document.querySelectorAll('#cpDistricts .cpTbl tr').length);
  check('面板：各区商圈排行 5 区 + 表头', distRows === 6, distRows + ' 行');
  const rival = await page.evaluate(() => (document.getElementById('cpRivals') || {}).innerText || '');
  check('面板：竞争动态有内容', rival.length > 10 && rival.includes('口碑'), rival.slice(0, 40));
  const heatDrawn = await page.evaluate(() => {
    const cv = document.getElementById('heatCv');
    if (!cv) return false;
    const x = cv.getContext('2d');
    const d = x.getImageData(0, 0, cv.width, cv.height).data;
    for (let i = 0; i < d.length; i += 400) { if (d[i] > 20 || d[i + 1] > 20 || d[i + 2] > 20) return true; }
    return false;
  });
  check('面板：商圈热力图已绘制（真数据驱动）', heatDrawn);
  await page.screenshot({ path: path.join(SHOTS, '91-city-panel-main.png'), timeout: 60000 });

  // ---- 更多：广州市场 ----
  await page.evaluate(() => document.getElementById('cpMore').click());
  await page.waitForTimeout(1500);
  check('更多：点击打开广州市场 sheet', await page.evaluate(() => document.getElementById('sheetWrap').classList.contains('on')));
  let st = await sheetText();
  check('更多·广州市场：各区全表 5 区', ['天河区', '越秀区', '海珠区', '白云区', '番禺区'].every(n => st.includes(n)));
  check('更多·广州市场：口径说明（统计公报/产业报告/商务局）', st.includes('统计公报') && st.includes('美食餐饮产业大数据报告') && st.includes('商务局'));
  check('更多·广州市场：份额走势收集中（新档 0 天）', st.includes('收集中') || st.includes('已记录'));
  await page.screenshot({ path: path.join(SHOTS, '91-city-panel-more.png'), timeout: 60000 });

  // ---- 更多：天气与品类 ----
  check('更多·天气与品类：页签可点', await clickTab('天气与品类'));
  await page.waitForTimeout(800);
  st = await sheetText();
  check('更多·天气与品类：天气 + 系数', st.includes('今日天气') && st.includes('今日系数'));
  check('更多·天气与品类：品类热度 8 品类', ['粉面', '快餐', '米线', '茶饮', '烧烤', '面馆', '烘焙', '酒馆'].every(n => st.includes(n)));
  check('更多·天气与品类：外卖 vs 堂食', st.includes('外卖') && st.includes('堂食'));

  // ---- 更多：价格与事件 ----
  check('更多·价格与事件：页签可点', await clickTab('价格与事件'));
  await page.waitForTimeout(800);
  st = await sheetText();
  check('更多·价格与事件：四项食材价', ['五花肉', '鸡蛋', '大豆油', '高筋面粉'].every(n => st.includes(n)));
  check('更多·价格与事件：城市事件区', st.includes('城市事件'));

  // ---- 经营分析 · 城市市场 ----
  await page.evaluate(() => document.querySelectorAll('#rail button')[2].click()); // 经营分析
  await page.waitForTimeout(1200);
  check('经营分析：城市市场页签可点', await clickTab('城市市场'));
  await page.waitForTimeout(1200);
  st = await sheetText();
  check('经营分析·城市市场：各区全表', st.includes('天河区') && st.includes('番禺区'));
  check('经营分析·城市市场：份额走势区', st.includes('份额走势'));
  await page.screenshot({ path: path.join(SHOTS, '91-city-panel-analysis.png'), timeout: 60000 });

  // ---- 份额历史：快进 2 天，午夜结算后应记 2 条，成图 ----
  await page.evaluate(() => document.getElementById('btnStep').click());
  await page.waitForTimeout(3000);
  await page.evaluate(() => document.getElementById('btnStep').click());
  await page.waitForTimeout(4000); // 等 2 秒刷新跑 cityHistRecord
  await page.evaluate(() => document.getElementById('cpMore').click());
  await page.waitForTimeout(1500);
  st = await sheetText();
  check('份额历史：快进 2 天后已记录 2 天', st.includes('已记录 2 天'), st.slice(0, 120));

  // ---- 零错误 ----
  check('全程零 pageerror', pageErrors.length === 0, pageErrors.join(' | '));
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.join(' | '));
} catch (e) {
  check('测试未抛异常', false, e.message.slice(0, 300));
  await page.screenshot({ path: 'tests/e2e/last-failure-city-panel.png', timeout: 60000 }).catch(() => {});
} finally {
  await browser.close();
}
const failed = results.filter(r => !r.ok);
console.log(`[城市面板] ${results.length - failed.length}/${results.length} 通过（无害噪音 ${benignConsole} 条已过滤）`);
if (failed.length || pageErrors.length || consoleErrors.length) process.exit(1);
