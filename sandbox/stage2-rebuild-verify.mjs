// stage2-rebuild-verify.mjs — 阶段 2 统一重拼复验（集成组）
// 验：① credit 借款发生落账 ② finHistory live 快照（SIM.tick 路径跨月末）
//     ③ 3 处文案改后在位/旧串清零 ④ 财务三页签 + 资本市场点击无回归。全程收 pageerror。
import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8896/twin.html';
const errs = [];
let fails = 0;
function rec(name, pass, detail) { if (!pass) fails++; console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${String(detail ?? '').slice(0, 500)}`); }
async function load(browser, label) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => { errs.push(`[${label}] ` + e.message.slice(0, 250)); console.log('PAGEERROR[' + label + ']:', e.message.slice(0, 250)); });
  await p.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await p.waitForTimeout(12000);
  return p;
}
const ONLY = process.argv[2] || 'all';
const browser = await chromium.launch();

// ---------- A. 信用修复 ----------
if (ONLY === 'all' || ONLY === 'credit') {
  const p = await load(browser, 'credit');
  const r = await p.evaluate(() => {
    const out = {};
    out.day0 = GAME.state.time.day;
    out.borrow = GAME.mut.money.borrowOp385(100000);
    GAME.mut.time.advanceDays(1);
    out.day1 = GAME.state.time.day;
    const led = (GAME.state.credit.ledger || []).filter(e => e.cat === '信贷' && e.kind === '借款发生');
    out.ledgerHit = led;
    const ln = GAME.state.credit.loanNotes || {};
    out.loanNotes = Array.isArray(ln) ? ln.map(n => n.id || n.ref || JSON.stringify(n).slice(0, 80)) : Object.keys(ln);
    return out;
  });
  rec('credit borrowOp385 ok', !!(r.borrow && (r.borrow.ok !== false)), JSON.stringify(r.borrow).slice(0, 160));
  rec('credit ledger 借款发生条目', r.ledgerHit.length >= 1 && r.ledgerHit.some(e => e.amount === 100000), JSON.stringify(r.ledgerHit));
  rec('credit loanNotes 含新贷款', r.loanNotes.some(x => String(x).includes('op385')), JSON.stringify(r.loanNotes) + ' day ' + r.day0 + '->' + r.day1);
  await p.close();
}

// ---------- B. 估值修复：SIM 路径跨月末 ----------
if (ONLY === 'all' || ONLY === 'val') {
  const p = await load(browser, 'valuation');
  const r = await p.evaluate(async () => {
    const out = { day0: GAME.state.time.day, hasFF: typeof SIM.fastForwardAsync };
    if (typeof SIM.fastForwardAsync === 'function') { await SIM.fastForwardAsync(32 * 1440, { chunkMin: 1440 }); }
    else { for (let i = 0; i < 35; i++) SIM.tick(1440); }
    out.day1 = GAME.state.time.day;
    const fh = (GAME.state.valuation && GAME.state.valuation.finHistory) || [];
    out.finHistory = fh.map(x => ({ ym: x.ym, source: x.source, days: x.days, closedDay: x.closedDay }));
    return out;
  });
  rec('valuation finHistory >=1 live', r.finHistory.filter(x => x.source === 'live').length >= 1, JSON.stringify(r.finHistory) + ' day ' + r.day0 + '->' + r.day1 + ' ff=' + r.hasFF);
  await p.close();
}

// ---------- C. 文案 + 财务三页签 + 资本市场 ----------
if (ONLY === 'all' || ONLY === 'copy') {
  const p = await load(browser, 'copy');
  const r = await p.evaluate(() => {
    const out = {};
    out.staticCap = document.querySelector('.cpCap') ? document.querySelector('.cpCap').textContent : null;
    const caps = [...document.querySelectorAll('.cpCap')].map(e => e.textContent);
    out.caps = caps;
    try { out.marketHTML = cityMarketBlocksHTML(); } catch (e) { out.marketHTML = 'THREW:' + e.message; }
    // 损益总览渲染（经营分析）：走真实导航渲染后读 DOM
    try { renderSection('analysis'); } catch (e) { out.analysisErr = e.message; }
    out.sheetText = document.getElementById('sheetBody') ? document.getElementById('sheetBody').innerText.slice(0, 400) : null;
    return out;
  });
  rec('文案1 门店数来源 在位', r.caps.some(c => c.includes('门店数来源：《2024年广州国际美食餐饮产业大数据报告》')), JSON.stringify(r.caps));
  rec('文案1 旧串清零', !r.caps.some(c => c.includes('门店数口径')), JSON.stringify(r.caps));
  rec('文案2 数据来源 在位', typeof r.marketHTML === 'string' && r.marketHTML.includes('数据来源：人口/GDP') && r.marketHTML.includes('来自行业报告，非政府统计'), String(r.marketHTML).slice(-420));
  rec('文案2 旧串清零', typeof r.marketHTML === 'string' && !r.marketHTML.includes('数据口径：') && !r.marketHTML.includes('非政府统计口径'), '');
  rec('文案3 扣税后净利 在位/旧串清零', !!(r.sheetText && r.sheetText.includes('扣税后净利') && !r.sheetText.includes('扣税后净利口径')), String(r.sheetText).slice(0, 300));

  // 财务中心三页签
  const fin = await p.evaluate(() => {
    const out = {};
    for (const [k, f] of [['bank', 'bankFinanceHome'], ['credit', 'creditCenterHome'], ['val', 'valRenderReportPage']]) {
      try { const h = window[f](); out[k] = typeof h === 'string' ? h.length : typeof h; } catch (e) { out[k] = 'THREW:' + e.message; }
    }
    return out;
  });
  rec('财务三页签渲染无报错', Object.values(fin).every(v => typeof v !== 'string' || !v.startsWith('THREW')), JSON.stringify(fin));

  // 资本市场：点左栏导航（走真实导航路径，标题由导航处理器设置）+ 逐页签点一遍
  await p.evaluate(() => { const b = document.querySelector('#rail button[data-k="capital"]'); if (b) b.click(); });
  await p.waitForTimeout(2500);
  const cap = await p.evaluate(() => {
    const out = {};
    out.title = document.querySelector('#sheetTitle') ? document.querySelector('#sheetTitle').textContent : null;
    out.tabs = [...document.querySelectorAll('[data-captab]')].map(b => b.dataset.captab);
    return out;
  });
  rec('资本市场打开', cap.title === '资本市场' && cap.tabs.length >= 5, JSON.stringify(cap));
  for (const t of cap.tabs) {
    const rr = await p.evaluate((tab) => {
      const b = document.querySelector(`[data-captab="${tab}"]`);
      if (!b) return 'no-btn';
      b.click();
      return document.getElementById('sheetBody') ? document.getElementById('sheetBody').innerText.length : -1;
    }, t);
    rec('资本页签 ' + t + ' 可点', typeof rr === 'number' && rr > 0, 'bodyLen=' + rr);
  }
  await p.close();
}

await browser.close();
console.log('PAGEERROR_COUNT=' + errs.length);
console.log(fails === 0 && errs.length === 0 ? 'ALL PASS' : 'HAS FAILURES fails=' + fails);
process.exit(fails === 0 && errs.length === 0 ? 0 : 1);
