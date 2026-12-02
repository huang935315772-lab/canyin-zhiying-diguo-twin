/* UI 一致性巡检（一次性脚本）：渲染 twin.html → 逐个打开 9 个入口与主要页签 →
 * 截图存 desktop-shots/78-inspect-*.png，可见文本存 /tmp/inspect/text/，并检测横向溢出元素。
 * 用法：node /tmp/inspect-ui.mjs（需 8896/8897 在跑） */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots';
const TEXT = '/tmp/inspect/text';
fs.mkdirSync(TEXT, { recursive: true });
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error' && !BENIGN_CONSOLE.test(m.text())) consoleErrors.push(m.text().slice(0, 200)); });

async function dump(tag) {
  const t = await page.evaluate(() => {
    const b = document.querySelector('#sheetBody');
    return b ? b.innerText : document.body.innerText;
  });
  fs.writeFileSync(`${TEXT}/${tag}.txt`, t, 'utf8');
  return t.length;
}
async function overflow(tag) {
  const list = await page.evaluate(() => {
    const out = [];
    const root = document.querySelector('#sheetWrap') || document.body;
    root.querySelectorAll('*').forEach(el => {
      if (el.scrollWidth > el.clientWidth + 2 && el.children.length === 0 && el.textContent.trim()) {
        const r = el.getBoundingClientRect();
        if (r.width > 0) out.push(`${el.tagName}.${(el.className || '').toString().split(' ')[0]} [${Math.round(r.width)}px→${el.scrollWidth}px] ${(el.textContent || '').trim().slice(0, 40)}`);
      }
    });
    return out.slice(0, 30);
  });
  if (list.length) { console.log(`  [溢出 ${tag}]`); list.forEach(l => console.log('    ' + l)); }
  return list;
}
async function shot(name) { await page.screenshot({ path: `${SHOTS}/${name}.png`, timeout: 60000 }); }
async function clickTab(label) {
  return await page.evaluate(lbl => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === lbl);
    if (!b) return false; b.click(); return true;
  }, label);
}
async function waitBody(min = 50, ms = 8000) {
  try { await page.waitForFunction(m => (document.querySelector('#sheetBody') || {}).innerText.length > m, min, { timeout: ms }); } catch {}
  await page.waitForTimeout(1200);
}

try {
  console.log('[巡检] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await shot('78-inspect-map');
  await dump('00-map');
  console.log('[巡检] 地图主界面已截图');

  const NAV = [
    ['stores', '门店管理', ['门店总览', '单店详情']],
    ['analysis', '经营分析', ['损益总览', '单店对比', '成本中心']],
    ['hq', '总部管理', ['总部总览', '组织架构', '审批中心', '跨部门系统']],
    ['supply', '供应链', ['库存监控', '采购订单', '价格行情', '供应商']],
    ['hr', '人才管理', ['人才总览', '员工档案', '招聘与空缺', '组织编制', '管理层与继任', '薪酬与协作', '企业生态', '排班培训']],
    ['market', '营销活动', ['进行中活动', '会员CRM', '口碑评价', '竞品情报']],
    ['develop', '城市发展', ['全国版图', '选址评估', '开店管线']],
    ['settings', '系统设置', []],
  ];
  for (let i = 0; i < NAV.length; i++) {
    const [key, label, tabs] = NAV[i];
    const idx = i + 1; // rail[0] 是城市地图
    await page.evaluate(ix => document.querySelectorAll('#rail button')[ix].click(), idx);
    await waitBody();
    const len = await dump('10-' + key);
    await shot(`78-inspect-${key}`);
    console.log(`[巡检] ${label} 默认页 ${len} 字`);
    await overflow('10-' + key);
    for (const t of tabs) {
      const ok = await clickTab(t);
      if (!ok) { console.log(`  [页签未找到] ${label} / ${t}`); continue; }
      await waitBody();
      const l2 = await dump(`20-${key}-${t}`);
      await shot(`78-inspect-${key}-${t}`);
      console.log(`[巡检] ${label} / ${t} ${l2} 字`);
      await overflow(`20-${key}-${t}`);
    }
  }

  // 部门工作台：总部总览表第一行
  await page.evaluate(() => document.querySelectorAll('#rail button')[3].click());
  await waitBody();
  try { await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 }); } catch {}
  await page.evaluate(() => document.querySelector('#deptTbl .tabulator-row').click());
  await page.waitForTimeout(2000);
  await dump('30-workbench');
  await shot('78-inspect-workbench');
  await overflow('30-workbench');
  console.log('[巡检] 部门工作台已截图');

  console.log(`[巡检] pageerror ${pageErrors.length} / console error ${consoleErrors.length}`);
  if (pageErrors.length) console.log(pageErrors.slice(0, 5).join('\n'));
  if (consoleErrors.length) console.log(consoleErrors.slice(0, 5).join('\n'));
} catch (e) {
  console.log('[巡检] 异常：' + e.message.slice(0, 300));
} finally {
  await browser.close();
}
console.log('[巡检] 完成');
