/* v1.7 测试组浏览器重验：A 财务总表范围按钮 / B 审批提交 / C 银证转账+买入。
 * 用法：node v17-verify.mjs（服务 http://127.0.0.1:8931/twin.html 需在跑） */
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
  console.log('[v17] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await sleep(12000);
  check('页面加载，顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));

  // ---------- A. 财务总表范围按钮 ----------
  console.log('[v17-A] 财务总表范围按钮');
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(3000);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const finRow = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#deptTbl .tabulator-row')];
    const r = rows.find(x => x.textContent.includes('财务管理中心'));
    if (!r) return false;
    r.click(); return true;
  });
  check('A0 进入财务管理中心工作台', finRow);
  await sleep(1500);
  const finMod = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody [data-mod]')].find(x => x.textContent.trim() === '月度 / 年度经营总表');
    if (!b) return false;
    b.click(); return true;
  });
  check('A1 打开「月度 / 年度经营总表」', finMod);
  await sleep(1500);
  check('A2 总表容器渲染', await page.evaluate(() => !!document.querySelector('#finRepWrap')));
  const rangeTexts = {};
  let rangeOk = true;
  for (const d of [7, 15, 30, 60, 90]) {
    const clicked = await page.evaluate(dd => {
      const b = document.querySelector(`#frDaysBtns button[data-frd="${dd}"]`);
      if (!b) return false;
      b.click(); return true;
    }, d);
    await sleep(600);
    const info = await page.evaluate(dd => {
      const txt = (document.querySelector('#frRangeMetrics') || {}).textContent || '';
      const btns = [...document.querySelectorAll('#frDaysBtns button')].map(b => ({ d: +b.dataset.frd, active: !b.className.includes('blue') }));
      return { txt, active: btns.filter(x => x.active).map(x => x.d) };
    }, d);
    rangeTexts[d] = info.txt;
    const hasX = info.txt.includes('近 ' + d + ' 天暂无逐日账目');
    const highlight = info.active.length === 1 && info.active[0] === d;
    if (!clicked || !hasX || !highlight) rangeOk = false;
    check(`A3-${d}天：文案含「近 ${d} 天暂无逐日账目」且仅该按钮高亮`, clicked && hasX && highlight, `文案=${JSON.stringify(info.txt.slice(0, 80))} 高亮=${JSON.stringify(info.active)}`);
  }
  const allDistinct = new Set(Object.values(rangeTexts)).size === 5;
  check('A4 五档文案各不相同', allDistinct);
  await shot('A-finreport-90d');
  console.log('     A 文案：' + JSON.stringify(rangeTexts));

  // ---------- B. 审批中心提交审批 ----------
  console.log('[v17-B] 审批中心提交审批');
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(1500);
  const apprTab = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '审批中心');
    if (!b) return false;
    b.click(); return true;
  });
  check('B0 打开审批中心页签', apprTab);
  await sleep(1500);
  const readKpis = () => page.evaluate(() => {
    const kpis = [...document.querySelectorAll('#sheetBody .kpiS')].map(k => ({
      l: (k.querySelector('.l') || {}).textContent || '',
      v: (k.querySelector('.v') || {}).textContent || '',
    }));
    const pend = (kpis.find(k => k.l === '待审批') || {}).v || '';
    const held = (kpis.find(k => k.l === '预算占用合计') || {}).v || '';
    const firstNo = (document.querySelector('#apprList .miniCard') || {}).textContent || '';
    return { pend, held, firstNo: firstNo.slice(0, 60) };
  });
  const before = await readKpis();
  console.log('     B 提交前：待审批=' + before.pend + ' 预算占用=' + before.held);
  check('B1 提交前待审批 40 件', before.pend.trim() === '40 件', before.pend);
  // 空表单提交
  await page.evaluate(() => document.querySelector('#naGo').click());
  await sleep(800);
  const emptyMsg = await page.evaluate(() => {
    const m = document.querySelector('#naMsg');
    return m ? { text: m.textContent, color: m.style.color || getComputedStyle(m).color } : null;
  });
  check('B2 空表单提交：常驻红色「请先填申请人与具体事项。」', emptyMsg && emptyMsg.text === '请先填申请人与具体事项。' && /255, 157, 157|#FF9D9D/i.test(emptyMsg.color), JSON.stringify(emptyMsg));
  await shot('B-appr-empty');
  // 填表提交
  await page.fill('#naWho', '王磊');
  await page.fill('#naTitle', '11 月蔬菜批量采购');
  await page.fill('#naAmt', '10000');
  await page.evaluate(() => document.querySelector('#naGo').click());
  await sleep(1000);
  const okMsg = await page.evaluate(() => {
    const m = document.querySelector('#naMsg');
    return m ? { text: m.textContent, color: m.style.color || getComputedStyle(m).color } : null;
  });
  const after = await readKpis();
  console.log('     B 提交后：待审批=' + after.pend + ' 预算占用=' + after.held + ' 列表首条=' + after.firstNo);
  check('B3 提交后按钮旁常驻绿色确认含 SP-2026-141', okMsg && okMsg.text.includes('✔ 已提交 SP-2026-141') && /123, 201, 143|#7BC98F/i.test(okMsg.color), JSON.stringify(okMsg));
  check('B4 待审批 40→41', after.pend.trim() === '41 件', after.pend);
  check('B5 列表顶部出现新单 SP-2026-141', after.firstNo.includes('SP-2026-141'), after.firstNo);
  // 预算占用：解析 ¥ 数值比较
  const parseY = s => { const m = (s || '').replace(/,/g, '').match(/¥?([\d.]+)/); return m ? +m[1] : NaN; };
  const heldDelta = parseY(after.held) - parseY(before.held);
  check('B6 预算占用 +¥10,000', heldDelta === 10000, `前=${before.held} 后=${after.held} 差=${heldDelta}`);
  await shot('B-appr-submitted');

  // ---------- C. 银证转账 + 买入 ----------
  console.log('[v17-C] 银证转账 + 买入');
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
    const marketOpen = body.includes('沪深两市交易中');
    return { bank: bankM ? bankM[1] : null, avail: availM ? availM[1] : null, msg, marketOpen };
  });
  const capBefore = await readCap();
  console.log('     C 转前：银行=' + capBefore.bank + ' 证券可用=' + capBefore.avail + ' 市场开=' + capBefore.marketOpen);
  check('C1 转前银行 ¥1,500,000、证券可用 ¥0', capBefore.bank === '1,500,000' && capBefore.avail === '0', JSON.stringify(capBefore));
  await page.fill('#capBankSecAmt', '100000');
  await page.evaluate(() => document.querySelector('#capBankSecIn').click());
  await sleep(1000);
  const capAfter = await readCap();
  console.log('     C 转后：银行=' + capAfter.bank + ' 证券可用=' + capAfter.avail + ' 提示=' + capAfter.msg);
  check('C2 转入 ¥100,000：银行→¥1,400,000、证券可用→¥100,000', capAfter.bank === '1,400,000' && capAfter.avail === '100,000', JSON.stringify(capAfter));
  check('C3 转入成功提示', capAfter.msg.includes('✔ 已转入证券账户'), capAfter.msg);
  await shot('C-transfer-done');
  // 买入
  check('C4 市场处于交易时段', capAfter.marketOpen, '若收盘需等游戏时间进入 9:30–11:30 / 13:00–15:00');
  let buyOk = false, buyDetail = '';
  if (capAfter.marketOpen) {
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('#sheetBody [data-captab]')].find(x => x.textContent.trim() === '股票市场');
      if (b) b.click();
    });
    await sleep(1500);
    const stock = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#sheetBody [data-capsym]')];
      if (!rows.length) return null;
      const r = rows[0];
      const sym = r.dataset.capsym;
      const name = r.textContent.slice(0, 40);
      r.click();
      return { sym, name };
    });
    check('C5 打开一只股票详情', !!stock, JSON.stringify(stock));
    await sleep(1500);
    const detail = await page.evaluate(() => ({
      hasQty: !!document.querySelector('#capQty'),
      qty: (document.querySelector('#capQty') || {}).value,
      hasBuy: !!document.querySelector('[data-capbuy]'),
      acct: (document.querySelector('#sheetBody') || {}).innerText.includes('创始人个人账户'),
    }));
    check('C6 详情有买入控件（数量默认 100、当前创始人个人账户）', detail.hasQty && detail.qty === '100' && detail.hasBuy && detail.acct, JSON.stringify(detail));
    if (detail.hasBuy) {
      await page.evaluate(() => document.querySelector('[data-capbuy]').click());
      await sleep(1500);
      const toast = await page.evaluate(() => (document.querySelector('#toast') || {}).textContent || '');
      buyDetail = 'toast=' + toast;
      check('C7 买入委托提交成功（toast「委托已提交」）', toast.includes('委托已提交'), toast);
      buyOk = toast.includes('委托已提交');
    }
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
      return { capPos: capPos.slice(0, 200), avail: availM ? availM[1] : null };
    });
    console.log('     C 持仓区：' + JSON.stringify(pos));
    const hasPos = stock && pos.capPos.includes(stock.sym === undefined ? '' : '') && !pos.capPos.includes('还没有持仓');
    check('C8 持仓出现（不再是「还没有持仓」）', !pos.capPos.includes('还没有持仓'), pos.capPos.slice(0, 120));
    const availNum = pos.avail ? +pos.avail.replace(/,/g, '') : NaN;
    check('C9 证券可用相应减少（< ¥100,000）', !isNaN(availNum) && availNum < 100000, '可用=' + pos.avail);
    await shot('C-buy-done');
  }

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 5).join(' | ') : '');
  check('全程零 console error（除已知 winlights/mallglow/cars-glow 噪音）', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 5).join(' | ') : (benignConsole ? `已过滤已知噪音 ${benignConsole} 条` : ''));
} catch (e) {
  console.log('  ❌ 重验执行异常：' + e.message.slice(0, 500));
  await shot('exception');
  results.push({ name: '重验执行异常', ok: false, detail: e.message.slice(0, 200) });
} finally {
  await browser.close();
}

const passed = results.filter(r => r.ok).length;
console.log(`[v17] ${passed}/${results.length} 通过`);
if (passed !== results.length) { console.log('[v17] 失败项见上方 ❌'); process.exit(1); }
