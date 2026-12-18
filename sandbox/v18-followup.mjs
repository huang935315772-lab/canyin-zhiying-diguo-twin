/* v1.8 跟进复核探针：(c2) 现金差额取证 / (f2) 训话反馈+地图标记行为 /
 * (g2) 周一交易日买入 / (e2) 估值点生成报告 / (a2) 损益总览空态与 28.1 排查 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const SHOTS = '/home/hatch/workspace/v18-shots';
const URL = 'http://127.0.0.1:8898/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
let shotN = 20;
function rec(name, ok, detail = '') {
  results.push({ name, ok, detail: String(detail).slice(0, 600) });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + String(detail).slice(0, 300) : ''));
}
async function shot(page, tag) {
  shotN++;
  const p = `${SHOTS}/${String(shotN).padStart(2, '0')}-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(e => console.log('截图失败 ' + tag + ': ' + e.message));
  return p;
}
async function clickBodyBtn(page, text, scope = '#sheetBody') {
  return await page.evaluate(({ text, scope }) => {
    const root = document.querySelector(scope) || document;
    const b = [...root.querySelectorAll('button')].find(x => x.offsetParent !== null && x.textContent.trim().includes(text));
    if (!b) return false;
    b.click();
    return true;
  }, { text, scope });
}
// 关 immersion 弹层：优先点「知道了」；配送异常点「先晾着，等等看」（中性，不花钱）
async function dismissImm(page) {
  for (let i = 0; i < 4; i++) {
    const r = await page.evaluate(() => {
      const host = document.querySelector('#immHost');
      if (!host || !host.innerText.trim()) return 'none';
      const btns = [...host.querySelectorAll('button')].filter(b => b.offsetParent !== null);
      const pick = btns.find(b => b.textContent.trim() === '知道了')
        || btns.find(b => b.textContent.includes('先晾着'))
        || btns.find(b => b.textContent.trim() === '稍后再说')
        || btns.find(b => /关闭|离开/.test(b.textContent));
      if (pick) { pick.click(); return 'clicked:' + pick.textContent.trim().slice(0, 12); }
      return 'open:' + host.innerText.slice(0, 80).replace(/\s+/g, ' ');
    });
    if (r === 'none') return 'closed';
    if (r.startsWith('clicked')) { await sleep(1000); continue; }
    return r;
  }
  return 'still-open';
}
async function openRail(page, key) {
  await page.evaluate(k => { const b = document.querySelector(`#rail button[data-k="${k}"]`); if (b) b.click(); }, key);
  await sleep(1800);
}
async function openDept(page, deptName) {
  await openRail(page, 'hq');
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 }).catch(() => {});
  await sleep(1000);
  const ok = await page.evaluate(name => {
    const row = [...document.querySelectorAll('#deptTbl .tabulator-row')].find(r => r.textContent.includes(name));
    if (!row) return false;
    row.click();
    return true;
  }, deptName);
  await sleep(2000);
  return ok;
}
async function advanceDay(page, n = 1) {
  for (let i = 0; i < n; i++) {
    await page.evaluate(() => document.querySelector('#btnStep').click());
    await sleep(5000);
    await dismissImm(page);
  }
}
async function pauseGame(page) {
  await page.evaluate(() => { try { if (typeof SIM !== 'undefined') SIM.speed = 0; } catch (e) {} try { speed = 0; } catch (e) {} });
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

// ================= ctxA: (g2) 周一买入 =================
console.log('[fu] ctxA (g2) 周一买入');
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push('A:' + e.message.slice(0, 150)));
  page.on('console', m => { if (m.type() === 'error' && !BENIGN_CONSOLE.test(m.text())) consoleErrors.push('A:' + m.text().slice(0, 150)); });
  try {
    await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(12000);
    await pauseGame(page);
    await dismissImm(page);
    const d0 = await page.evaluate(() => (typeof SIM !== 'undefined' ? SIM.day : null));
    console.log('[fu] 起始天：', d0);
    // 银证转入 50 万
    await openRail(page, 'capital');
    await sleep(2000);
    await page.evaluate(() => { const el = document.querySelector('#capBankSecAmt'); if (el) { el.value = '500000'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    await page.evaluate(() => document.querySelector('#capBankSecIn').click());
    await sleep(1500);
    const tr = await page.evaluate(() => (document.querySelector('#capBankSecMsg') || {}).textContent || '');
    rec('(g2) 转入 ¥500,000', tr.includes('已转入证券账户'), tr);
    // 推进到周一（214 周四 → 218 周一）
    await advanceDay(page, 4);
    const d1 = await page.evaluate(() => ({ day: SIM.day, date: (typeof fmtDate === 'function' ? fmtDate(SIM.day) : '') }));
    console.log('[fu] 推进后：', JSON.stringify(d1));
    rec('(g2) 到达周一 12月7日（第218天）', d1.day === 218, JSON.stringify(d1));
    await openRail(page, 'capital');
    await sleep(2000);
    const mkt = await page.evaluate(() => {
      const txt = (document.querySelector('#sheetBody') || {}).innerText;
      return { open: txt.includes('交易中'), closed: txt.includes('已收盘'), snippet: (txt.match(/交易中[^·]*|已收盘[^·]*/g) || []).join(' / ') };
    });
    console.log('[fu] 市场状态：', JSON.stringify(mkt));
    rec('(g2) 周一市场交易中', mkt.open && !mkt.closed, mkt.snippet);
    await clickBodyBtn(page, '股票市场');
    await sleep(1500);
    const picked = await page.evaluate(() => {
      const row = document.querySelector('#sheetBody [data-capsym]');
      if (!row) return false;
      row.click();
      return true;
    });
    await sleep(2000);
    const buyReady = await page.evaluate(() => {
      const b = document.querySelector('[data-capbuy]');
      const q = document.querySelector('#capQty');
      const px = document.querySelector('#sheetBody') ? (document.querySelector('#sheetBody').innerText.match(/最新价\s*([¥\d,.]+)/) || [])[1] : null;
      return { buyBtn: !!b, qty: q ? q.value : null, price: px };
    });
    console.log('[fu] 买入就绪：', picked, JSON.stringify(buyReady));
    if (buyReady.buyBtn) {
      await page.evaluate(() => document.querySelector('[data-capbuy]').click());
      await sleep(400);
      const toastNow = await page.evaluate(() => [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean).slice(-3));
      await sleep(2500);
      const post = await page.evaluate(() => {
        const st = (typeof capState === 'function') ? capState() : null;
        if (!st) return null;
        const a = capAcct(st, capUiAcct);
        return { sym: capUiSym, pos: a.pos[capUiSym] || null, orders: (st.orders || []).filter(o => o.sym === capUiSym).slice(-3), availC: a.availC };
      });
      console.log('[fu] 买入 toast(即时)：', JSON.stringify(toastNow), '买入后：', JSON.stringify(post));
      const bought = !!(post && (post.pos || (post.orders && post.orders.length)));
      rec('(g2) 周一转入后买入 100 股成交/委托', bought, JSON.stringify(post) + ' toast=' + JSON.stringify(toastNow));
      await shot(page, 'capital-buy-mon');
    } else rec('(g2) 个股详情买入按钮在', false, JSON.stringify(buyReady));
  } catch (e) {
    console.log('  ❌ ctxA 异常：' + (e && e.message || e));
    results.push({ name: 'ctxA 异常', ok: false, detail: String(e && e.message || e).slice(0, 200) });
  } finally { await ctx.close().catch(() => {}); }
}

// ================= ctxB: (c2) 现金取证 + (f2) 训话/标记 + (a2) 损益总览 =================
console.log('[fu] ctxB (c2/f2/a2)');
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push('B:' + e.message.slice(0, 150)));
  page.on('console', m => { if (m.type() === 'error' && !BENIGN_CONSOLE.test(m.text())) consoleErrors.push('B:' + m.text().slice(0, 150)); });
  try {
    await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(12000);
    await pauseGame(page);
    await dismissImm(page);
    // --- (c2) 暂停 10 秒看现金是否漂移 ---
    const drift0 = await page.evaluate(() => ({ cash: GAME_CASH, todayRev: (typeof SIM !== 'undefined' ? SIM.today.rev : null) }));
    await sleep(10000);
    const drift1 = await page.evaluate(() => ({ cash: GAME_CASH, todayRev: (typeof SIM !== 'undefined' ? SIM.today.rev : null) }));
    console.log('[fu] 暂停漂移：', JSON.stringify(drift0), '→', JSON.stringify(drift1));
    rec('(c2) 暂停 10 秒现金不动（无后台偷跑）', drift0.cash === drift1.cash, `${drift0.cash} → ${drift1.cash}`);
    // --- (c2) 单日推进取证 ---
    const base = await page.evaluate(() => {
      const ms = (typeof finMoneyState === 'function') ? finMoneyState() : null;
      return {
        day: SIM.day, cash: GAME_CASH,
        journalLen: ms && Array.isArray(ms.journal) ? ms.journal.length : -1,
        lastSeq: ms && Array.isArray(ms.journal) && ms.journal.length ? ms.journal[ms.journal.length - 1].seq : -1,
        today: { rev: SIM.today.rev, orders: SIM.today.orders },
        deliv: (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.delivStats === 'function') ? GAME.sel.delivStats() : null,
        lastSettle: SIM.lastSettle ? { rev: SIM.lastSettle.rev, profit: SIM.lastSettle.profit } : null,
      };
    });
    console.log('[fu] 取证基线：', JSON.stringify(base));
    await page.evaluate(() => document.querySelector('#btnStep').click());
    await sleep(6000);
    const after = await page.evaluate(() => {
      const ms = (typeof finMoneyState === 'function') ? finMoneyState() : null;
      const j = (ms && Array.isArray(ms.journal)) ? ms.journal : [];
      const day = SIM.day;
      return {
        day, cash: GAME_CASH,
        settle: SIM.lastSettle ? { rev: SIM.lastSettle.rev, profit: SIM.lastSettle.profit, day: SIM.lastSettle.day } : null,
        journalDaily: ms && ms.journalDaily ? (ms.journalDaily[day] || null) : null,
        today: { rev: SIM.today.rev, orders: SIM.today.orders },
        deliv: (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.delivStats === 'function') ? GAME.sel.delivStats() : null,
        morningCount: (() => { try { const st = immState(); const all = [...(st.queue || []), ...(st.doneLog || [])]; return all.filter(q => q && q.kind === 'morning' && q.sourceKey === 'morning-' + day).length; } catch (e) { return -99; } })(),
        journalLen: j.length,
      };
    });
    // 取新增流水（基线之后 seq 更大的）
    const newEntries = await page.evaluate((lastSeq) => {
      const ms = (typeof finMoneyState === 'function') ? finMoneyState() : null;
      const j = (ms && Array.isArray(ms.journal)) ? ms.journal : [];
      return j.filter(e => e && typeof e.seq === 'number' && e.seq > lastSeq).map(e => ({ seq: e.seq, acct: e.acct, amountC: e.amountC, label: (e.label || e.title || e.note || '').slice(0, 40), day: e.day }));
    }, base.lastSeq);
    console.log('[fu] 推进后：', JSON.stringify(after));
    console.log('[fu] 新增流水（' + newEntries.length + ' 条）：', JSON.stringify(newEntries));
    const delta = after.cash - base.cash;
    const entrySum = newEntries.reduce((a, e) => a + (e.amountC || 0), 0) / 100;
    const settleProfit = after.settle ? after.settle.profit : null;
    rec('(c2) 晨报恰好递一次', after.morningCount === 1, '计数=' + after.morningCount);
    rec('(c2) 新增流水合计 = 现金变化（账实相符）', Math.abs(entrySum - delta) < 0.01, `流水和 ¥${entrySum.toFixed(2)} vs 现金变化 ¥${delta}`);
    const nonSettle = newEntries.filter(e => e.acct !== 'rev_store' && e.acct !== 'food' && e.acct !== 'rent' && e.acct !== 'labor' && e.acct !== 'util' && e.acct !== 'tax' && e.acct !== 'misc');
    const settleSum = newEntries.filter(e => ['rev_store', 'food', 'rent', 'labor', 'util', 'tax', 'misc'].includes(e.acct)).reduce((a, e) => a + (e.amountC || 0), 0) / 100;
    console.log('[fu] 结算类流水和：¥' + settleSum.toFixed(2) + ' vs 结算利润 ¥' + settleProfit + '；非结算流水：', JSON.stringify(nonSettle));
    rec('(c2) 结算利润在流水中只出现一次（无双算）', Math.abs(settleSum - settleProfit) < 1.01, `结算类流水和 ¥${settleSum.toFixed(2)} vs 结算利润 ¥${settleProfit}；现金变化 ¥${delta}（差额=非结算流水）`);
    await dismissImm(page);
    // --- (a2) 损益总览空态 + 28.1 排查 ---
    await openRail(page, 'analysis');
    await sleep(1200);
    const pl = await page.evaluate(() => {
      const txt = (document.querySelector('#sheetBody') || {}).innerText || '';
      return { has281: txt.includes('28.1'), len: txt.length, head: txt.slice(0, 300).replace(/\s+/g, ' ') };
    });
    console.log('[fu] 损益总览：', JSON.stringify(pl));
    rec('(a2) 经营分析全页不见 28.1', !pl.has281, pl.head.slice(0, 150));
    // --- (f2) 地图标记行为 ---
    await openRail(page, 'map');
    await sleep(3000);
    const marker = await page.evaluate(() => {
      const mk = [...document.querySelectorAll('.maplibregl-marker, [class*=marker]')].find(e => e.offsetParent !== null);
      if (!mk) return { found: false };
      mk.click();
      return { found: true, cls: (mk.className || '').slice(0, 60), title: mk.getAttribute('title') || mk.textContent.slice(0, 30) };
    });
    await sleep(2000);
    const afterMarker = await page.evaluate(() => ({
      sheetOn: document.querySelector('#sheetWrap').classList.contains('on'),
      sheetTitle: (document.querySelector('#sheetTitle') || {}).textContent || '',
      bodyHead: ((document.querySelector('#sheetBody') || {}).innerText || '').slice(0, 120).replace(/\s+/g, ' '),
      popup: (document.querySelector('.maplibregl-popup') || {}).innerText || '',
    }));
    console.log('[fu] 标记点击：', JSON.stringify(marker), '→', JSON.stringify(afterMarker));
    rec('(f2) 点地图标记有可见反馈（弹层/面板/详情）', marker.found && (afterMarker.sheetOn || !!afterMarker.popup), JSON.stringify(afterMarker));
    await shot(page, 'marker-click');
    // --- (f2) 训话反馈正文 ---
    await page.evaluate(() => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(1); });
    await sleep(2000);
    await clickBodyBtn(page, '推门进店');
    await sleep(2000);
    const sceneOpen = await page.evaluate(() => !!(document.querySelector('#immSceneHost') && document.querySelector('#immSceneHost').innerText.trim()));
    rec('(f2) 场景弹层打开', sceneOpen);
    if (sceneOpen) {
      await clickBodyBtn(page, '训话', '#immSceneHost');
      await sleep(1800);
      const msg = await page.evaluate(() => {
        const host = document.querySelector('#immSceneHost');
        const m = host.querySelector('[data-imm-scene-msg]');
        return { msgText: m ? m.textContent.trim() : '(空)', sceneStillOpen: !!host.innerText.trim() };
      });
      console.log('[fu] 训话反馈：', JSON.stringify(msg));
      rec('(f2) 点「训话」后场景内出现反馈文案', !!msg.msgText && msg.msgText !== '(空)', msg.msgText.slice(0, 120));
      await shot(page, 'scene-scold-msg');
      await page.evaluate(() => { const x = document.querySelector('[data-imm-scene-close]'); if (x) x.click(); });
      await sleep(800);
    }
  } catch (e) {
    console.log('  ❌ ctxB 异常：' + (e && e.message || e));
    results.push({ name: 'ctxB 异常', ok: false, detail: String(e && e.message || e).slice(0, 200) });
  } finally { await ctx.close().catch(() => {}); }
}

// ================= ctxC: (e2) 估值点生成报告 =================
console.log('[fu] ctxC (e2) 估值生成报告');
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push('C:' + e.message.slice(0, 150)));
  page.on('console', m => { if (m.type() === 'error' && !BENIGN_CONSOLE.test(m.text())) consoleErrors.push('C:' + m.text().slice(0, 150)); });
  try {
    await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(12000);
    await pauseGame(page);
    await dismissImm(page);
    const opened = await openDept(page, '财务管理中心');
    rec('(e2) 进入财务管理中心', opened);
    await clickBodyBtn(page, '三大报表与资金');
    await sleep(1200);
    await clickBodyBtn(page, '企业估值');
    await sleep(2000);
    const genClicked = await clickBodyBtn(page, '生成本期估值报告');
    await sleep(4000);
    const val = await page.evaluate(() => {
      const txt = (document.querySelector('#sheetBody') || {}).innerText || '';
      const m = txt.match(/备考净资产\s*([¥\-−\d,.\s]+)/);
      return {
        genClicked: true,
        len: txt.length,
        hasAssetBase: txt.includes('资产基础法补充提示'),
        hasNegativeNote: txt.includes('账面净资产为负'),
        hasLimit: txt.includes('局限') || txt.includes('不是交易价') || txt.includes('审慎'),
        netAssetsText: m ? m[0].slice(0, 60) : null,
        hasEquityValue: /股权价值/.test(txt),
        head: txt.slice(0, 600).replace(/\s+/g, ' '),
      };
    });
    console.log('[fu] 估值报告：', JSON.stringify(val));
    rec('(e2) 点生成后报告非空', val.len > 800, '正文 ' + val.len + ' 字');
    rec('(e2) 负净资产有资产基础法补充提示区块', val.hasAssetBase, val.head.slice(0, 250));
    rec('(e2) 局限性显著披露', val.hasLimit, val.head.slice(0, 250));
    console.log('[fu] 备考净资产：', val.netAssetsText, '股权价值行：', val.hasEquityValue);
    await shot(page, 'valuation-generated');
  } catch (e) {
    console.log('  ❌ ctxC 异常：' + (e && e.message || e));
    results.push({ name: 'ctxC 异常', ok: false, detail: String(e && e.message || e).slice(0, 200) });
  } finally { await ctx.close().catch(() => {}); }
}

await browser.close();
const passed = results.filter(r => r.ok).length;
console.log(`\n[fu] 汇总：${passed}/${results.length} 通过`);
console.log('[fu] pageerror：', pageErrors.length ? pageErrors.slice(0, 5) : '零');
console.log('[fu] console error：', consoleErrors.length ? consoleErrors.slice(0, 5) : '零');
rec('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
rec('全程零 console error', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
fs.writeFileSync('/home/hatch/workspace/v18-shots/v18-followup-results.json', JSON.stringify({ results, pageErrors, consoleErrors }, null, 2));
console.log('[fu] 结果已写 ~/workspace/v18-shots/v18-followup-results.json');
if (results.some(r => !r.ok)) process.exit(1);
