/* 日期改造验收：打开每个改动过的界面，读可见文本（供文案审计）、截图、统计 pageerror。
 * 用法：node tests/e2e/date-check.mjs（需 8896/8897 服务在跑） */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots';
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

async function sheetText() {
  return await page.evaluate(() => {
    const w = document.querySelector('#sheetWrap');
    return w ? w.innerText : '';
  });
}
async function clickTab(text) {
  return await page.evaluate((t) => {
    const els = [...document.querySelectorAll('#sheetWrap button, #sheetWrap .tab, #sheetWrap [data-tab]')];
    const el = els.find(e => e.textContent.trim() === t) || els.find(e => e.textContent.trim().startsWith(t));
    if (el) { el.click(); return true; }
    return false;
  }, text);
}
async function clickRail(idx) {
  await page.evaluate(i => document.querySelectorAll('#rail button')[i].click(), idx);
  await page.waitForTimeout(1500);
}
// 按文字点左栏：不要用序号——第 ② 步插入「配送」后人才管理 5→6、城市发展 7→8、系统设置 8→9，序号已全错位。
async function clickRailText(text) {
  await page.evaluate(t => { const b = [...document.querySelectorAll('#rail button')].find(x => (x.textContent || '').includes(t)); if (b) b.click(); }, text);
  await page.waitForTimeout(1500);
}
async function shot(name) {
  const p = `${SHOTS}/${name}.png`;
  await page.screenshot({ path: p, timeout: 60000 });
  console.log('     截图：' + p);
  return p;
}
function dumpSheet(label) {
  return sheetText().then(t => {
    const lines = t.split('\n').map(s => s.trim()).filter(Boolean);
    console.log(`--- ${label}（${lines.length} 行）---`);
    lines.slice(0, 60).forEach(l => console.log('    | ' + l.slice(0, 160)));
    return t;
  });
}

try {
  console.log('[日期验收] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);

  // 1) 顶栏
  const top = await page.evaluate(() => ({
    day: (document.querySelector('#ckDay') || {}).textContent,
    time: (document.querySelector('#ckTime') || {}).textContent,
    wk: (document.querySelector('#ckWk') || {}).textContent,
    cash: (document.querySelector('#stCash') || {}).textContent,
  }));
  check('顶栏日期 = 2026年12月3日 10:30 周四', top.day === '2026年12月3日' && top.wk === '周四', JSON.stringify(top));
  await shot('90-date-topbar');

  // 2) 经营分析 · 损益总览（副标题）
  await clickRail(2);
  let t = await dumpSheet('经营分析');
  check('经营分析副标题含 2026年12月3日', t.includes('2026年12月3日'));
  check('经营分析无“第 214 天”', !t.includes('第 214 天'));
  await shot('90-date-analysis');

  // 3) 总部管理 → 审批中心
  await clickRail(3);
  console.log('     点审批中心：' + await clickTab('审批中心'));
  await page.waitForTimeout(1200);
  t = await dumpSheet('审批中心');
  check('审批记录时间含 2026年12月3日', /2026年12月3日/.test(t));
  check('审批中心无“第 214 天”', !t.includes('第 214 天'));
  await shot('90-date-approval');

  // 4) 总部管理 → 跨部门系统 → 会议管理中心 / 项目管理中心（hub 卡片用 data-sys 进入）
  console.log('     点跨部门系统：' + await clickTab('跨部门系统'));
  await page.waitForTimeout(1200);
  const meetOk = await page.evaluate(() => { const b = document.querySelector('[data-sys="meet"]'); if (b) { b.click(); return true; } return false; });
  console.log('     进会议管理中心：' + meetOk);
  await page.waitForTimeout(1200);
  t = await dumpSheet('跨部门·会议');
  check('会议时间含 2026年12月4日', t.includes('2026年12月4日'));
  const mtPh = await page.evaluate(() => (document.querySelector('#mtWhen') || {}).placeholder || '');
  check('会议表单示例为 2027年1月6日', mtPh.includes('2027年1月6日'), mtPh);
  check('会议无“第 215 天”', !t.includes('第 215 天'));
  await shot('90-date-cross-meet');
  await page.evaluate(() => { const b = document.querySelector('#bkCross'); if (b) b.click(); });
  await page.waitForTimeout(1000);
  const projOk = await page.evaluate(() => { const b = document.querySelector('[data-sys="proj"]'); if (b) { b.click(); return true; } return false; });
  console.log('     进项目管理中心：' + projOk);
  await page.waitForTimeout(1200);
  t = await dumpSheet('跨部门·项目');
  check('项目截止含年月日', /2026年|2027年/.test(t));
  check('项目无“第 ”+天', !/第 \d+ 天/.test(t));
  await shot('90-date-cross-proj');

  // 5) 项目详情 → 甘特 / 费用 / 结项
  const opened = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetWrap button')].find(e => e.textContent.trim() === '进入项目');
    if (b) { b.click(); return true; } return false;
  });
  console.log('     进入项目：' + opened);
  await page.waitForTimeout(1500);
  t = await dumpSheet('项目详情·甘特');
  check('甘特标题含短日期', /\d{1,2}\/\d{1,2} → \d{1,2}\/\d{1,2}/.test(t));
  check('甘特脚注含 2026年12月3日', t.includes('2026年12月3日'));
  check('甘特无“第 ”+天', !/第 \d+ 天/.test(t));
  await shot('90-date-gantt');
  console.log('     点费用管理：' + await clickTab('费用管理'));
  await page.waitForTimeout(1000);
  t = await dumpSheet('项目详情·费用');
  check('费用无“第 ”+天', !/第 \d+ 天/.test(t));
  console.log('     点验收与结项：' + await clickTab('验收与结项'));
  await page.waitForTimeout(1000);
  t = await dumpSheet('项目详情·结项');
  check('结项无“第 ”+天（时长保留天数除外）', !/于第 |，第 \d+ 天验收/.test(t));

  // 6) 人才管理 → 人员变动 / 组织编制
  await clickRailText('人才管理');
  console.log('     点人才总览/人员变动：' + await clickTab('人才总览'));
  await page.waitForTimeout(1200);
  t = await dumpSheet('人才管理');
  check('人才管理无“第 ”+天', !/第 \d+ 天/.test(t));
  await shot('90-date-talent');

  // 7) 人才管理 → 企业生态（先注入一条动态再验日期，否则动态为空）
  console.log('     点企业生态：' + await clickTab('企业生态'));
  await page.waitForTimeout(1500);
  await page.evaluate(() => { SIM.say('运营管理中心', '张伟', '测试动态：门店巡检完成', '经营'); });
  await page.waitForTimeout(500);
  console.log('     重刷企业生态：' + await clickTab('企业生态'));
  await page.waitForTimeout(1200);
  t = await dumpSheet('企业生态');
  check('生态动态含 2026年12月3日', t.includes('2026年12月3日'));
  check('生态无“第 214 天”', !t.includes('第 214 天'));
  await shot('90-date-eco');

  // 8) 城市发展 → 开店管线：先立项一个 2 家店计划（现金够，不阻塞），再验计划卡日期
  await clickRailText('城市发展');
  console.log('     点开店管线：' + await clickTab('开店管线'));
  await page.waitForTimeout(1500);
  const planOk = await page.evaluate(() => {
    const c = document.querySelector('#npCount'); if (c) c.value = '2';
    const b = document.querySelector('#npGo'); if (b) { b.click(); return true; } return false;
  });
  console.log('     立项启动：' + planOk);
  await page.waitForTimeout(1500);
  t = await dumpSheet('城市发展·开店管线');
  check('扩张计划立项含年月日', /立项 2026年12月3日/.test(t));
  check('城市发展无“第 214 天”', !t.includes('第 214 天'));
  await shot('90-date-expand');

  // 9) 系统设置 → 手动保存（toast + 保存信息）
  await clickRailText('系统设置');
  await page.waitForTimeout(1000);
  const saved = await page.evaluate(() => {
    const b = document.querySelector('#btnSaveSettings');
    if (b) { b.click(); return true; } return false;
  });
  console.log('     点保存进度：' + saved);
  await page.waitForTimeout(1500);
  const saveInfo = await page.evaluate(() => ({
    info: (document.querySelector('#saveInfo') || {}).textContent,
    toast: (document.querySelector('#toast') || {}).textContent || (document.querySelector('.toast') || {}).textContent || '',
  }));
  check('设置保存信息含 2026年12月3日', (saveInfo.info || '').includes('2026年12月3日'), JSON.stringify(saveInfo));
  t = await dumpSheet('系统设置');
  await shot('90-date-settings');

  // 10) 快进一天，顶栏日期应变为 2026年12月4日 周五
  await page.evaluate(() => { if (typeof SIM !== 'undefined') { SIM.tick(1440); } });
  await page.waitForTimeout(2000);
  const top2 = await page.evaluate(() => ({
    day: (document.querySelector('#ckDay') || {}).textContent,
    wk: (document.querySelector('#ckWk') || {}).textContent,
  }));
  check('快进 1 天后顶栏 = 2026年12月4日 周五', top2.day === '2026年12月4日' && top2.wk === '周五', JSON.stringify(top2));
  await shot('90-date-nextday');

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 300));
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));
  console.log(`[日期验收] ${results.filter(r => r.ok).length}/${results.length} 通过，pageerror ${pageErrors.length}，console error ${consoleErrors.length}（无害噪音 ${benignConsole} 条已过滤）`);
  if (results.some(r => !r.ok)) process.exitCode = 1;
} catch (e) {
  console.error('[日期验收] 异常：', e.message);
  await page.screenshot({ path: 'tests/e2e/last-failure-date-check.png', timeout: 60000 }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
