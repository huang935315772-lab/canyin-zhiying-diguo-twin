/* v1.7 重验补测 C（买入链路）：全新加载后直奔资本市场，避免 A/B 耗时把游戏时钟推过收盘。
 * 种子时间 10:30（上午交易时段 9:30–11:30），1× 速度下约 60 个真实分钟窗口。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8931/twin.html';
const SHOT_DIR = 'tests/e2e/v17-verify';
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

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 300)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
const shot = async tag => { const p = `${SHOT_DIR}/${tag}.png`; await page.screenshot({ path: p, timeout: 60000 }).catch(() => {}); return p; };
const sleep = ms => page.waitForTimeout(ms);

try {
  console.log('[v17-C2] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await sleep(12000);
  check('页面加载，顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));
  const clock = await page.evaluate(() => (document.querySelector('#ckTime') || {}).textContent || '');
  console.log('     游戏时钟：' + clock);

  await page.evaluate(() => document.querySelector('#rail button[data-k="capital"]').click());
  await sleep(2000);
  const capCard = await page.evaluate(() => {
    const h = [...document.querySelectorAll('#sheetBody h4')].find(x => x.textContent.trim() === '银行与证券账户之间转钱');
    return !!h;
  });
  check('C0 创始人个人页有「银行与证券账户之间转钱」卡片', capCard);
  const readCap = () => page.evaluate(() => {
    const body = (document.querySelector('#sheetBody') || {}).innerText || '';
    const cardLine = [...document.querySelectorAll('#sheetBody .miniCard')].map(c => c.innerText).find(t => t.includes('银行与证券账户之间转钱')) || '';
    const bankM = cardLine.match(/个人银行账户\s*¥([\d,]+)/);
    const availM = cardLine.match(/证券账户可用\s*¥([\d,]+)/);
    const msg = (document.querySelector('#capBankSecMsg') || {}).textContent || '';
    return { bank: bankM ? bankM[1] : null, avail: availM ? availM[1] : null, msg, marketOpen: body.includes('沪深两市交易中') };
  });
  const capBefore = await readCap();
  console.log('     C 转前：银行=' + capBefore.bank + ' 证券可用=' + capBefore.avail + ' 市场开=' + capBefore.marketOpen);
  check('C1 转前银行 ¥1,500,000、证券可用 ¥0、市场交易中', capBefore.bank === '1,500,000' && capBefore.avail === '0' && capBefore.marketOpen === true, JSON.stringify(capBefore));
  await page.fill('#capBankSecAmt', '100000');
  await page.evaluate(() => document.querySelector('#capBankSecIn').click());
  await sleep(1000);
  const capAfter = await readCap();
  console.log('     C 转后：银行=' + capAfter.bank + ' 证券可用=' + capAfter.avail + ' 提示=' + capAfter.msg);
  check('C2 转入 ¥100,000：银行→¥1,400,000、证券可用→¥100,000', capAfter.bank === '1,400,000' && capAfter.avail === '100,000', JSON.stringify(capAfter));
  check('C3 转入成功提示', capAfter.msg.includes('✔ 已转入证券账户'), capAfter.msg);

  // 买入
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody [data-captab]')].find(x => x.textContent.trim() === '股票市场');
    if (b) b.click();
  });
  await sleep(1500);
  const stock = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#sheetBody [data-capsym]')];
    if (!rows.length) return null;
    const r = rows[0];
    const out = { sym: r.dataset.capsym, name: r.textContent.slice(0, 40) };
    r.click();
    return out;
  });
  check('C5 打开一只股票详情', !!stock, JSON.stringify(stock));
  await sleep(1500);
  const detail = await page.evaluate(() => ({
    hasQty: !!document.querySelector('#capQty'),
    qty: (document.querySelector('#capQty') || {}).value,
    hasBuy: !!document.querySelector('[data-capbuy]'),
    acct: (document.querySelector('#sheetBody') || {}).innerText.includes('创始人个人账户'),
    price: ((document.querySelector('#sheetBody') || {}).innerText.match(/最新价\s*([\d.]+)\s*元/) || [])[1] || null,
  }));
  console.log('     C 详情：' + JSON.stringify(detail) + ' 股票=' + JSON.stringify(stock));
  check('C6 详情有买入控件（数量默认 100、当前创始人个人账户）', detail.hasQty && detail.qty === '100' && detail.hasBuy && detail.acct, JSON.stringify(detail));
  await page.evaluate(() => document.querySelector('[data-capbuy]').click());
  await sleep(1500);
  const toast = await page.evaluate(() => (document.querySelector('#toast') || {}).textContent || '');
  check('C7 买入委托提交成功（toast「委托已提交」）', toast.includes('委托已提交'), toast);
  await shot('C2-buy-submitted');
  // 回总览核对持仓与可用减少
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody [data-captab]')].find(x => x.textContent.trim() === '市场总览');
    if (b) b.click();
  });
  await sleep(1500);
  const pos = await page.evaluate(() => {
    const capPos = (document.querySelector('#capPos') || {}).innerText || '';
    const cardLine = [...document.querySelectorAll('#sheetBody .miniCard')].map(c => c.innerText).find(t => t.includes('银行与证券账户之间转钱')) || '';
    const availM = cardLine.match(/证券账户可用\s*¥([\d,]+)/);
    return { capPos, avail: availM ? availM[1] : null };
  });
  console.log('     C 持仓区：' + JSON.stringify(pos).slice(0, 400));
  check('C8 持仓出现（不再是「还没有持仓」，含 100 股）', !pos.capPos.includes('还没有持仓') && pos.capPos.includes('100'), pos.capPos.slice(0, 200));
  const availNum = pos.avail ? +pos.avail.replace(/,/g, '') : NaN;
  check('C9 证券可用相应减少（< ¥100,000）', !isNaN(availNum) && availNum < 100000, '可用=' + pos.avail);
  await shot('C2-buy-done');

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 5).join(' | ') : '');
  check('全程零 console error（除已知 winlights/mallglow/cars-glow 噪音）', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 5).join(' | ') : (benignConsole ? `已过滤已知噪音 ${benignConsole} 条` : ''));
} catch (e) {
  console.log('  ❌ 重验执行异常：' + e.message.slice(0, 500));
  await shot('C2-exception');
  results.push({ name: '重验执行异常', ok: false, detail: e.message.slice(0, 200) });
} finally {
  await browser.close();
}

const passed = results.filter(r => r.ok).length;
console.log(`[v17-C2] ${passed}/${results.length} 通过`);
if (passed !== results.length) { console.log('[v17-C2] 失败项见上方 ❌'); process.exit(1); }
