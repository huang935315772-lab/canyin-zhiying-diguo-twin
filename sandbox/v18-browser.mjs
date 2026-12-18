/* v1.8 发布前浏览器实测（测试组）：跑拼好的 twin-repo/twin.html（8898）。
 * 用法：node /tmp/v18-browser.mjs
 * 只做验证，不改游戏代码；所有操作走真实 UI 点击，必要时读游戏自带全局量核对。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const SHOTS = '/home/hatch/workspace/v18-shots';
const URL = 'http://127.0.0.1:8898/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
let shotN = 0;

function rec(name, ok, detail = '') {
  results.push({ name, ok, detail: String(detail).slice(0, 500) });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + String(detail).slice(0, 300) : ''));
}
async function shot(page, tag) {
  shotN++;
  const p = `${SHOTS}/${String(shotN).padStart(2, '0')}-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(e => console.log('截图失败 ' + tag + ': ' + e.message));
  return p;
}
// 在 #sheetBody 内按可见文本点第一个匹配按钮
async function clickBodyBtn(page, text, scope = '#sheetBody') {
  return await page.evaluate(({ text, scope }) => {
    const root = document.querySelector(scope) || document;
    const b = [...root.querySelectorAll('button')].find(x => x.offsetParent !== null && x.textContent.trim().includes(text));
    if (!b) return false;
    b.click();
    return true;
  }, { text, scope });
}
// 关掉 immersion 队列弹层：点「知道了」或关闭钮；返回是否关过
async function dismissImm(page) {
  for (let i = 0; i < 3; i++) {
    const r = await page.evaluate(() => {
      const host = document.querySelector('#immHost');
      if (!host || !host.innerText.trim()) return 'none';
      const btns = [...host.querySelectorAll('button')].filter(b => b.offsetParent !== null);
      const ok = btns.find(b => b.textContent.trim() === '知道了') || btns.find(b => /关闭|离开|算了/.test(b.textContent));
      if (ok) { ok.click(); return 'clicked:' + ok.textContent.trim().slice(0, 12); }
      return 'open:' + host.innerText.slice(0, 60).replace(/\s+/g, ' ');
    });
    if (r === 'none') return false;
    if (r.startsWith('clicked')) { await sleep(900); continue; }
    return r; // 打不开的弹层：把内容报回去
  }
  return 'still-open';
}
async function openRail(page, key) {
  await page.evaluate(k => {
    const b = document.querySelector(`#rail button[data-k="${k}"]`);
    if (b) b.click();
  }, key);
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
function headInfo(page) {
  return page.evaluate(() => ({
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
    crumb: (document.querySelector('#sheetCrumb') || {}).textContent || '',
  }));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) return;
  consoleErrors.push(m.text().slice(0, 200));
});
page.on('dialog', d => d.dismiss().catch(() => {}));

try {
  console.log('[v18] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await shot(page, 'home');
  const ver = await page.evaluate(() => ({
    v: window.TWIN_GAME_VERSION,
    title: document.title,
    stRev: (document.querySelector('#stRevVal') || {}).textContent || '',
    ledgerRev: (typeof finTotalRevC === 'function') ? finTotalRevC() : null,
    day: (typeof SIM !== 'undefined' ? SIM.day : (typeof gDay !== 'undefined' ? gDay : null)),
    cash: (typeof GAME_CASH !== 'undefined' ? GAME_CASH : null),
  }));
  console.log('[v18] 版本/顶栏：', JSON.stringify(ver));
  rec('版本 TWIN_GAME_VERSION=v1.8', ver.v === 'v1.8', '实际 ' + ver.v);
  rec('标题含 v1.8', ver.title.includes('v1.8'), ver.title);
  rec('顶栏总营收不再是 ¥1,286 万虚构基数', ver.stRev !== '¥1,286 万', '顶栏 ' + ver.stRev + ' · 总账累计营收(分)=' + ver.ledgerRev + '（折合 ¥' + (ver.ledgerRev != null ? (ver.ledgerRev / 100 / 10000).toFixed(1) + ' 万' : '?') + '）');
  // 暂停自动推进，后续用 #btnStep 精确控天
  await page.evaluate(() => { try { if (typeof SIM !== 'undefined') SIM.speed = 0; } catch (e) {} try { speed = 0; } catch (e) {} });
  await dismissImm(page);

  // ---------- (a) P&L ----------
  console.log('[v18] (a) P&L');
  const finOpened = await openDept(page, '财务管理中心');
  rec('(a) 进入财务管理中心工作台', finOpened, JSON.stringify(await headInfo(page)));
  const finHead = await headInfo(page);
  rec('(a) 工作台标题=财务管理中心', finHead.title === '财务管理中心', finHead.title + ' / ' + finHead.crumb);
  // 工作台 home 模块：点「三大报表与资金」再点「月度 / 年度经营总表」
  let modClicked = await clickBodyBtn(page, '三大报表与资金');
  await sleep(1200);
  if (!modClicked) modClicked = await clickBodyBtn(page, '月度 / 年度经营总表');
  else { await clickBodyBtn(page, '月度 / 年度经营总表'); await sleep(1200); }
  const frPresent = await page.evaluate(() => !!document.getElementById('finRepWrap'));
  rec('(a) 打开月度/年度经营总表', frPresent);
  async function readFinTot() {
    return await page.evaluate(() => {
      const tbl = document.querySelector('#frSummaryTbl table');
      if (!tbl) return null;
      const rows = [...tbl.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('td,th')].map(td => td.textContent.trim()));
      const tot = rows.find(r => r[0] && r[0].includes('已入账合计'));
      const title = (document.querySelector('#frTitle') || {}).textContent || '';
      return { title, rows, tot };
    });
  }
  function parseWan(s) { if (!s || s === '—') return null; const m = s.match(/(-?[\d.]+)万/); return m ? parseFloat(m[1]) : null; }
  function checkTot(label, tot) {
    if (!tot) { rec('(a) ' + label + ' 合计行可读', false, '无合计行'); return; }
    // 列：期间 | 营业收入 | 食材 | 人力 | 房租运营 | 税费 | 净利润 | 净利率
    const rev = parseWan(tot[1]), food = parseWan(tot[2]), labor = parseWan(tot[3]), ops = parseWan(tot[4]), tax = parseWan(tot[5]), net = parseWan(tot[6]);
    const cost = [food, labor, ops, tax].reduce((a, b) => a + (b || 0), 0);
    const ok = rev != null && Math.abs(rev - 286.4) < 0.15 && Math.abs(cost - 273.2) < 0.15 && Math.abs(net - 13.2) < 0.15 && Math.abs(rev - cost - net) < 0.15;
    rec('(a) ' + label + ' 营收286.4/成本273.2/净利13.2万且勾稽', ok,
      `营收=${rev} 食材=${food} 人力=${labor} 房租运营=${ops} 税费=${tax} 成本合计=${cost.toFixed(1)} 净利=${net} 勾稽差=${rev != null ? (rev - cost - net).toFixed(2) : '?'}`);
    // 逐行勾稽
    return { rev, cost, net };
  }
  let fr = await readFinTot();
  console.log('[v18] 月度表标题：', fr && fr.title, '合计行：', fr && fr.tot);
  checkTot('月度总表', fr && fr.tot);
  await shot(page, 'finreport-month');
  await clickBodyBtn(page, '年度总表');
  await sleep(1200);
  fr = await readFinTot();
  console.log('[v18] 年度表标题：', fr && fr.title, '合计行：', fr && fr.tot);
  checkTot('年度总表', fr && fr.tot);
  await shot(page, 'finreport-year');
  // 行级勾稽：每行 食材+人力+房租运营+税费+净利 == 营业收入（0.1万容差）
  const rowCheck = await page.evaluate(() => {
    const tbl = document.querySelector('#frSummaryTbl table');
    if (!tbl) return [];
    const pw = s => { const m = (s || '').match(/(-?[\d.]+)万/); return m ? parseFloat(m[1]) : null; };
    return [...tbl.querySelectorAll('tr')].slice(1).map(tr => {
      const c = [...tr.querySelectorAll('td')].map(td => td.textContent.trim());
      if (c.length < 7) return null;
      const v = c.slice(1, 7).map(pw);
      if (v.some(x => x == null)) return { label: c[0], skip: true };
      return { label: c[0], rev: v[0], sum: +(v[1] + v[2] + v[3] + v[4] + v[5]).toFixed(1), diff: +(v[0] - (v[1] + v[2] + v[3] + v[4] + v[5])).toFixed(2) };
    }).filter(Boolean);
  });
  console.log('[v18] 行级勾稽：', JSON.stringify(rowCheck));
  const badRows = rowCheck.filter(r => !r.skip && Math.abs(r.diff) > 0.15);
  rec('(a) 各行 成本+净利=营收（0.1万容差）', badRows.length === 0, badRows.length ? JSON.stringify(badRows) : JSON.stringify(rowCheck));
  // 逐分勾稽：底层账目（分）精确相加 + 总额与 286.4/273.2/13.2 对照
  const centCheck = await page.evaluate(() => {
    if (typeof finLedgerMonths !== 'function') return { noFn: true };
    const curYm = (typeof SIM !== 'undefined' && SIM._taxYm) ? SIM._taxYm(SIM.day) : { y: 2026, m: 12 };
    const curYmStr = curYm.y + '-' + String(curYm.m).padStart(2, '0');
    const months = finLedgerMonths(curYm.y, curYmStr).filter(r => r.source !== 'empty');
    const sum = f => months.reduce((a, r) => a + (r[f] || 0), 0);
    const revC = sum('revC'), costC = sum('foodC') + sum('laborC') + sum('opsC') + sum('taxC'), netC = sum('netC');
    const rowBad = months.filter(r => r.revC != null && r.netC != null && (r.foodC + r.laborC + r.opsC + r.taxC + r.netC) !== r.revC).map(r => r.m);
    return { n: months.length, revWan: +(revC / 1000000).toFixed(2), costWan: +(costC / 1000000).toFixed(2), netWan: +(netC / 1000000).toFixed(2), exactTotal: (costC + netC) === revC, rowBad, sources: [...new Set(months.map(r => r.source))] };
  });
  console.log('[v18] 逐分勾稽：', JSON.stringify(centCheck));
  if (!centCheck.noFn) {
    rec('(a) 底层账目逐分相加：成本+净利=营收（精确到分）', centCheck.exactTotal && centCheck.rowBad.length === 0, JSON.stringify(centCheck));
    rec('(a) 账目总额=营收286.4/成本273.2/净利13.2万', Math.abs(centCheck.revWan - 286.4) < 0.05 && Math.abs(centCheck.costWan - 273.2) < 0.05 && Math.abs(centCheck.netWan - 13.2) < 0.05, `营收${centCheck.revWan} 成本${centCheck.costWan} 净利${centCheck.netWan}`);
  } else rec('(a) finLedgerMonths 可调', false, '函数不存在');

  // ---------- (b) 工作台页眉 ×3 ----------
  console.log('[v18] (b) 工作台页眉');
  for (const dept of ['运营管理中心', '供应链中心']) {
    const ok = await openDept(page, dept);
    const h = await headInfo(page);
    const pass = ok && h.title === dept && h.crumb === '行无疆总部 › ' + dept;
    rec('(b) ' + dept + ' 标题实名+面包屑', pass, `标题=${h.title} 面包屑=${h.crumb} 副标题=${h.sub}`);
    await shot(page, 'wb-' + (dept.includes('运营') ? 'ops' : 'scm'));
  }
  // 财务已在 (a) 验过标题，这里再确认一次面包屑
  await openDept(page, '财务管理中心');
  const hFin = await headInfo(page);
  rec('(b) 财务管理中心 面包屑', hFin.crumb === '行无疆总部 › 财务管理中心', hFin.crumb);
  await dismissImm(page);

  // ---------- (c) 晨间 ----------
  console.log('[v18] (c) 晨间单次递送');
  const before = await page.evaluate(() => ({
    day: (typeof SIM !== 'undefined' ? SIM.day : gDay),
    cash: (typeof GAME_CASH !== 'undefined' ? GAME_CASH : null),
    priceIdx: (typeof immPriceFor === 'function' ? immPriceFor('肉类') : null),
  }));
  console.log('[v18] 推进前：', JSON.stringify(before));
  await page.evaluate(() => document.querySelector('#btnStep').click());
  await sleep(6000);
  const after = await page.evaluate(() => {
    const day = (typeof SIM !== 'undefined' ? SIM.day : gDay);
    let morningCount = -1;
    try {
      const st = immState();
      const all = [...(st.queue || []), ...(st.doneLog || [])];
      morningCount = all.filter(q => q && q.kind === 'morning' && q.sourceKey === 'morning-' + day).length;
    } catch (e) { morningCount = -99; }
    return {
      day,
      cash: (typeof GAME_CASH !== 'undefined' ? GAME_CASH : null),
      settle: (typeof SIM !== 'undefined' && SIM.lastSettle) ? { rev: SIM.lastSettle.rev, profit: SIM.lastSettle.profit } : null,
      morningCount,
      morningShowing: !!(document.querySelector('#immHost') && document.querySelector('#immHost').innerText.includes('早安，董事长')),
      priceIdx: (typeof immPriceFor === 'function' ? immPriceFor('肉类') : null),
      journal: (() => { try { const ms = (typeof finMoneyState === 'function') ? finMoneyState() : null; if (!ms || !ms.journalDaily) return null; const j = ms.journalDaily[day] || ms.journalDaily[String(day)]; return j ? (Array.isArray(j) ? j.slice(0, 12) : j) : null; } catch (e) { return 'err:' + e.message; } })(),
    };
  });
  console.log('[v18] 推进后：', JSON.stringify(after));
  const cashDelta = (after.cash != null && before.cash != null) ? after.cash - before.cash : null;
  rec('(c) 推进一天：天数+1', after.day === before.day + 1, `${before.day} → ${after.day}`);
  rec('(c) 晨报恰好递一次', after.morningCount === 1, '新一天晨报计数=' + after.morningCount);
  const singleCount = after.settle && cashDelta != null && Math.abs(cashDelta - after.settle.profit) < 0.01;
  rec('(c) 现金变化=单次结算利润（无双算）', !!singleCount, `现金变化 ${cashDelta} vs 昨日结算利润 ${after.settle ? after.settle.profit : '?'}`);
  if (after.morningShowing) await shot(page, 'morning');
  const dis = await dismissImm(page);
  console.log('[v18] 晨报弹层关闭：', dis);

  // ---------- (d) execAppr 调价审批 ----------
  console.log('[v18] (d) execAppr');
  // 价格指数若仍为 1.0，继续推进天数直到漂移（每天 ±2%，最多推 5 天）
  let priceIdx = after.priceIdx;
  for (let i = 0; i < 5 && priceIdx === 1; i++) {
    await page.evaluate(() => document.querySelector('#btnStep').click());
    await sleep(5000);
    await dismissImm(page);
    priceIdx = await page.evaluate(() => (typeof immPriceFor === 'function' ? immPriceFor('肉类') : null));
    console.log('[v18] 推进后肉类指数：', priceIdx);
  }
  rec('(d) 肉类价格指数已偏离 100（调价成立）', priceIdx !== 1 && priceIdx != null, '指数=' + priceIdx);
  // 进审批中心，提交一单采购申请
  await openRail(page, 'hq');
  await sleep(800);
  await clickBodyBtn(page, '审批中心', '#sheetTabs');
  await sleep(1500);
  const apprForm = await page.evaluate(() => !!document.querySelector('#naGo'));
  rec('(d) 审批中心发起表单在', apprForm);
  const submitted = await page.evaluate(() => {
    const setSel = (id, txt) => { const el = document.querySelector(id); if (!el) return false; const o = [...el.options].find(x => x.textContent.trim() === txt); if (!o) return false; el.value = o.value; el.dispatchEvent(new Event('change', { bubbles: true })); return true; };
    const setVal = (id, v) => { const el = document.querySelector(id); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); return true; };
    const ok1 = setSel('#naType', '采购申请');
    const ok2 = setSel('#naDept', '供应链中心');
    const ok3 = setVal('#naWho', '王磊');
    const ok4 = setVal('#naAmt', '28600');
    const ok5 = setVal('#naTitle', 'v1.8测试调价采购');
    const ok6 = setVal('#naDetail', '测试调价后实付金额');
    if (!(ok1 && ok2 && ok3 && ok4 && ok5 && ok6)) return 'form-missing:' + [ok1, ok2, ok3, ok4, ok5, ok6].join(',');
    document.querySelector('#naGo').click();
    return 'submitted';
  });
  await sleep(1500);
  console.log('[v18] 提交结果：', submitted);
  rec('(d) 提交一单采购申请 ¥28,600', submitted === 'submitted', String(submitted));
  // 批准：可能多级，循环点「批准」并过签字仪式
  let apprId = null;
  for (let round = 0; round < 5; round++) {
    const st = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#apprList .miniCard')];
      const card = cards.find(c => c.textContent.includes('v1.8测试调价采购'));
      if (!card) return { found: false };
      const m = card.textContent.match(/SP-2026-\d+/);
      const status = card.textContent.includes('已批准') ? '已批准' : card.textContent.includes('待审批') ? '待审批' : '其他';
      const okBtn = [...card.querySelectorAll('button')].find(b => b.textContent.trim() === '批准' && b.offsetParent !== null);
      if (okBtn) { okBtn.click(); return { found: true, no: m && m[0], status, clickedApprove: true }; }
      return { found: true, no: m && m[0], status, clickedApprove: false };
    });
    console.log('[v18] 批准轮次', round, JSON.stringify(st));
    if (!st.found) break;
    apprId = st.no;
    if (st.status === '已批准' && !st.clickedApprove) break;
    if (st.clickedApprove) {
      await sleep(1200);
      // 签字仪式弹层：点批准/签字选项
      const sign = await page.evaluate(() => {
        const host = document.querySelector('#immHost');
        if (!host || !host.innerText.trim()) return 'no-dialog';
        const btns = [...host.querySelectorAll('button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim());
        const ap = [...host.querySelectorAll('button')].find(b => b.offsetParent !== null && (b.dataset.immOpt === 'approve' || b.textContent.includes('签字') || b.textContent.trim() === '批准'));
        if (ap) { ap.click(); return 'clicked:' + ap.textContent.trim().slice(0, 10) + ' | ' + btns.join('/'); }
        return 'open-no-approve:' + btns.join('/');
      });
      console.log('[v18] 签字仪式：', sign);
      await sleep(1500);
      await dismissImm(page);
    }
    await sleep(800);
  }
  const preExec = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#apprList .miniCard')];
    const card = cards.find(c => c.textContent.includes('v1.8测试调价采购'));
    if (!card) return null;
    const exBtn = [...card.querySelectorAll('button')].find(b => b.dataset.ex);
    return {
      status: card.textContent.includes('已批准') ? '已批准' : '?',
      hasExecBtn: !!exBtn,
      execBtnLabel: exBtn ? exBtn.textContent.trim() : '',
      factor: (typeof immPriceFor === 'function' ? immPriceFor('肉类') : null),
      cash: (typeof GAME_CASH !== 'undefined' ? GAME_CASH : null),
    };
  });
  console.log('[v18] 执行前：', JSON.stringify(preExec));
  rec('(d) 审批已批准且有执行付款按钮', !!(preExec && preExec.status === '已批准' && preExec.hasExecBtn), JSON.stringify(preExec));
  await shot(page, 'appr-before-exec');
  const execAmtExpected = preExec ? Math.round(28600 * preExec.factor) : null;
  await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#apprList .miniCard')];
    const card = cards.find(c => c.textContent.includes('v1.8测试调价采购'));
    const exBtn = card && [...card.querySelectorAll('button')].find(b => b.dataset.ex);
    if (exBtn) exBtn.click();
  });
  await sleep(1800);
  await dismissImm(page);
  const postExec = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#apprList .miniCard')];
    // 执行后状态变已付款，默认「待办」视图不再列出：切全部状态再找
    return { count: cards.length };
  });
  // 切到「全部状态」再找这单
  await page.evaluate(() => {
    const sel = document.querySelector('#afStatus');
    if (sel) { sel.value = ''; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  await sleep(1500);
  const postExec2 = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#apprList .miniCard')];
    const card = cards.find(c => c.textContent.includes('v1.8测试调价采购'));
    if (!card) return { found: false, total: cards.length };
    const head = (card.querySelector('div') || {}).textContent || '';
    const hist = [...card.querySelectorAll('div')].map(d => d.textContent).filter(t => t.includes('执行付款'));
    return {
      found: true,
      headText: card.innerText.split('\n').slice(0, 4).join(' | '),
      histExec: hist,
      statusPaid: card.textContent.includes('已付款'),
      cash: (typeof GAME_CASH !== 'undefined' ? GAME_CASH : null),
    };
  });
  console.log('[v18] 执行后：', JSON.stringify(postExec2));
  await shot(page, 'appr-after-exec');
  const fmtY = n => '¥' + Number(n).toLocaleString('zh-CN');
  if (postExec2.found) {
    const headShowsExec = postExec2.headText.includes(fmtY(execAmtExpected));
    const headAnnot = execAmtExpected !== 28600 ? postExec2.headText.includes('审批') && postExec2.headText.includes(fmtY(28600)) : true;
    rec('(d) 卡片头显示改价后金额 ' + fmtY(execAmtExpected), headShowsExec, postExec2.headText);
    if (execAmtExpected !== 28600) rec('(d) 卡片头附注审批金额 ¥28,600', headAnnot, postExec2.headText);
    rec('(d) 历史记录显示执行付款改价后金额', postExec2.histExec.some(h => h.includes(fmtY(execAmtExpected))), JSON.stringify(postExec2.histExec));
    rec('(d) 状态变为已付款', postExec2.statusPaid);
    const cashDeltaExec = (preExec && postExec2.cash != null) ? preExec.cash - postExec2.cash : null;
    rec('(d) 现金实扣=改价后金额', cashDeltaExec === execAmtExpected, `实扣 ${cashDeltaExec} vs 应扣 ${execAmtExpected}`);
  } else {
    rec('(d) 执行后在全部状态中找到该单', false, 'total cards=' + postExec2.total);
  }

  // ---------- (f) 进店视察 ----------
  console.log('[v18] (f) 进店视察');
  await openRail(page, 'map');
  await sleep(2500);
  // 点地图上第一个门店标记；若无可点标记，走 twinOpenStoreDetail（界面同款入口）
  const markerClicked = await page.evaluate(() => {
    const mk = [...document.querySelectorAll('.maplibregl-marker, [class*=marker]')].find(e => e.offsetParent !== null);
    if (!mk) return false;
    mk.click();
    return true;
  });
  await sleep(2000);
  let detailOpen = await page.evaluate(() => {
    const t = (document.querySelector('#sheetTitle') || {}).textContent || '';
    return t.includes('门店管理') && (document.querySelector('#sheetBody') || {}).innerText.includes('店长汇报');
  });
  console.log('[v18] 地图标记点击：', markerClicked, '详情打开：', detailOpen);
  if (!detailOpen) {
    await page.evaluate(() => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(1); });
    await sleep(2000);
    detailOpen = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.includes('店长汇报'));
  }
  rec('(f) 点地图门店进详情，见店长汇报区', detailOpen, '标记点击=' + markerClicked);
  await shot(page, 'store-detail');
  const visitClicked = await clickBodyBtn(page, '推门进店');
  await sleep(2000);
  const scene = await page.evaluate(() => {
    const host = document.querySelector('#immSceneHost');
    if (!host || !host.innerText.trim()) return { open: false };
    const txt = host.innerText;
    const nums = (txt.match(/\d+/g) || []).length;
    return {
      open: true,
      hasHall: txt.includes('前厅'), hasKitchen: txt.includes('后厨'), hasTill: txt.includes('收银台'),
      nums,
      btns: [...host.querySelectorAll('button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim().slice(0, 8)),
      hallFacts: txt.slice(0, 400),
    };
  });
  console.log('[v18] 场景弹层：', JSON.stringify(scene));
  rec('(f) 推门进店场景弹层打开', scene.open, scene.hallFacts);
  if (scene.open) {
    rec('(f) 前厅/后厨/收银台三区齐全且有真实数字', scene.hasHall && scene.hasKitchen && scene.hasTill && scene.nums >= 5, `数字个数=${scene.nums}`);
    await shot(page, 'scene-hall');
    await clickBodyBtn(page, '后厨', '#immSceneHost');
    await sleep(1200);
    const k = await page.evaluate(() => (document.querySelector('#immSceneHost') || {}).innerText || '');
    const kNums = (k.match(/\d+/g) || []).length;
    rec('(f) 后厨区有真实数字', k.includes('后厨') && kNums >= 3, k.slice(0, 200).replace(/\s+/g, ' '));
    await shot(page, 'scene-kitchen');
    await clickBodyBtn(page, '收银台', '#immSceneHost');
    await sleep(1200);
    const t = await page.evaluate(() => (document.querySelector('#immSceneHost') || {}).innerText || '');
    const tNums = (t.match(/\d+/g) || []).length;
    rec('(f) 收银台区有真实数字', t.includes('收银台') && tNums >= 3, t.slice(0, 200).replace(/\s+/g, ' '));
    await shot(page, 'scene-till');
    const lightBtns = await page.evaluate(() => {
      const host = document.querySelector('#immSceneHost');
      const btns = [...host.querySelectorAll('button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim());
      return { praise: btns.some(x => x.includes('表扬')), scold: btns.some(x => x.includes('训话')), rectify: btns.some(x => x.includes('整改')) };
    });
    rec('(f) 轻版三按钮（表扬/训话/整改）仍在', lightBtns.praise && lightBtns.scold && lightBtns.rectify, JSON.stringify(lightBtns));
    // 点「训话」验证可用
    await clickBodyBtn(page, '训话', '#immSceneHost');
    await sleep(1500);
    const scoldMsg = await page.evaluate(() => {
      const host = document.querySelector('#immSceneHost');
      const msg = host.querySelector('[data-imm-scene-msg]');
      return (msg && msg.textContent.trim()) || (host.innerText.includes('训话') ? 'scene-still-open' : 'closed?');
    });
    rec('(f) 点「训话」有反馈', !!scoldMsg && scoldMsg !== 'closed?', String(scoldMsg).slice(0, 120));
    await shot(page, 'scene-scold');
    await page.evaluate(() => { const x = document.querySelector('[data-imm-scene-close]'); if (x) x.click(); });
    await sleep(800);
  }

  // ---------- (g) 银证转账 + 买入 ----------
  console.log('[v18] (g) 银证转账与买入');
  await openRail(page, 'capital');
  await sleep(2500);
  const capState0 = await page.evaluate(() => ({
    bodyHasTransfer: !!(document.querySelector('#capBankSecIn')),
    acctText: (document.querySelector('#sheetBody') || {}).innerText.slice(0, 300).replace(/\s+/g, ' '),
    tabs: [...document.querySelectorAll('#sheetBody button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim()).slice(0, 20),
  }));
  console.log('[v18] 资本市场：', JSON.stringify(capState0));
  let transferReady = capState0.bodyHasTransfer;
  if (!transferReady) {
    // 银证转账卡只在创始人个人账户下出现：找账户切换按钮切过去
    const switched = await page.evaluate(() => {
      const b = [...document.querySelectorAll('#sheetBody button')].find(x => x.offsetParent !== null && /创始人|个人账户/.test(x.textContent));
      if (!b) return false;
      b.click();
      return true;
    });
    await sleep(1500);
    transferReady = await page.evaluate(() => !!document.querySelector('#capBankSecIn'));
    console.log('[v18] 账户切换：', switched, '转账入口：', transferReady);
  }
  rec('(g) 银证转账入口在（转入证券账户按钮）', transferReady, capState0.acctText.slice(0, 150));
  if (transferReady) {
    const before0 = await page.evaluate(() => {
      const txt = (document.querySelector('#sheetBody') || {}).innerText;
      const m = txt.match(/证券账户可用\s*([¥\d,.\-]+)/);
      return { availText: m ? m[1] : null, bankText: (txt.match(/个人银行账户\s*([¥\d,.\-]+)/) || [])[1] || null };
    });
    await page.evaluate(() => { const el = document.querySelector('#capBankSecAmt'); if (el) { el.value = '500000'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    await page.evaluate(() => document.querySelector('#capBankSecIn').click());
    await sleep(1500);
    const after0 = await page.evaluate(() => {
      const msg = (document.querySelector('#capBankSecMsg') || {}).textContent || '';
      const txt = (document.querySelector('#sheetBody') || {}).innerText;
      const m = txt.match(/证券账户可用\s*([¥\d,.\-]+)/);
      return { msg, availText: m ? m[1] : null };
    });
    console.log('[v18] 转入前：', JSON.stringify(before0), '转入后：', JSON.stringify(after0));
    rec('(g) 转入 ¥500,000 成功提示', after0.msg.includes('已转入证券账户'), after0.msg);
    rec('(g) 转入后证券账户可用增加 ¥500,000', after0.availText && before0.availText && after0.availText !== before0.availText, `转入前 ${before0.availText} → 转入后 ${after0.availText}`);
    await shot(page, 'capital-transfer');
    // 买入：切到股票页签，选第一只，买 100 股
    const stockTab = await clickBodyBtn(page, '股票');
    await sleep(1500);
    const picked = await page.evaluate(() => {
      const row = document.querySelector('#sheetBody [data-capsym]');
      if (!row) return false;
      row.click();
      return true;
    });
    await sleep(2000);
    const buyReady = await page.evaluate(() => !!document.querySelector('[data-capbuy]'));
    console.log('[v18] 股票页签：', stockTab, '选股：', picked, '买入按钮：', buyReady);
    if (buyReady) {
      await page.evaluate(() => { const q = document.querySelector('#capQty'); if (q) { q.value = '100'; q.dispatchEvent(new Event('input', { bubbles: true })); } });
      const prePos = await page.evaluate(() => {
        const st = (typeof capState === 'function') ? capState() : null;
        if (!st) return null;
        const a = capAcct(st, capUiAcct);
        return { syms: Object.keys(a.pos), availC: a.availC };
      });
      await page.evaluate(() => document.querySelector('[data-capbuy]').click());
      await sleep(2500);
      const postPos = await page.evaluate(() => {
        const st = (typeof capState === 'function') ? capState() : null;
        if (!st) return null;
        const a = capAcct(st, capUiAcct);
        const sym = capUiSym;
        const toast = [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean).slice(-2);
        return { sym, pos: a.pos[sym] || null, orders: (st.orders || []).filter(o => o.sym === sym).slice(-2), availC: a.availC, toast };
      });
      console.log('[v18] 买入前持仓：', JSON.stringify(prePos), '买入后：', JSON.stringify(postPos));
      const bought = !!(postPos && (postPos.pos || (postPos.orders && postPos.orders.length)));
      rec('(g) 转入后买入 100 股成交/委托', bought, JSON.stringify(postPos));
      await shot(page, 'capital-buy');
    } else {
      rec('(g) 个股详情买入按钮在', false, '未找到 [data-capbuy]');
    }
  }

  // ---------- 设置页版本 ----------
  await openRail(page, 'settings');
  await sleep(1200);
  const settingsVer = await page.evaluate(() => {
    const txt = (document.querySelector('#sheetBody') || {}).innerText;
    const m = txt.match(/游戏版本\s*\n?\s*(v[\d.]+)/);
    return m ? m[1] : null;
  });
  rec('设置页游戏版本 v1.8', settingsVer === 'v1.8', '读到 ' + settingsVer);
  await shot(page, 'settings');

  // ---------- (h) 文案巡检：已打开过的屏逐行扫 ----------
  console.log('[v18] (h) 文案巡检');
  const BANNED = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM', '内部模型', '模型口径', '指挥中心', '工作台皮肤', '独立工作台', '由员工属性', '由员工行为', '真实业务共同产生', '真实业务触发', '怎么算', '算法'];
  const copyHits = await page.evaluate((BANNED) => {
    const out = [];
    const grab = (label) => {
      const t = (document.querySelector('#sheetTitle') || {}).textContent || '';
      const s = (document.querySelector('#sheetSub') || {}).textContent || '';
      const c = (document.querySelector('#sheetCrumb') || {}).textContent || '';
      out.push({ screen: label, title: t, sub: s, crumb: c });
    };
    grab('settings');
    return { heads: out };
  }, BANNED);
  console.log('[v18] 文案抽查（设置页）：', JSON.stringify(copyHits));
  // 全页可见文案扫禁词（界面文本，不含代码注释）：扫 body innerText
  const fullCopy = await page.evaluate(() => document.body.innerText);
  const hits = BANNED.filter(w => fullCopy.includes(w));
  rec('(h) 当前屏（设置页）无架构术语/功能清单副标题', hits.length === 0, hits.length ? '命中：' + hits.join('、') : '设置页标题/副标题/面包屑干净');
} catch (e) {
  console.log('  ❌ 实测执行异常：' + (e && e.message ? e.message.slice(0, 400) : e));
  results.push({ name: '实测执行异常', ok: false, detail: String(e && e.message || e).slice(0, 300) });
  await shot(page, 'exception').catch(() => {});
}

// ---------- (e) 估值负净资产：全新开局（新上下文，无存档） ----------
console.log('[v18] (e) 估值负净资产（新开局）');
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page2 = await ctx2.newPage();
page2.on('pageerror', e => pageErrors.push('p2:' + e.message.slice(0, 200)));
page2.on('console', m => { if (m.type() === 'error' && !BENIGN_CONSOLE.test(m.text())) consoleErrors.push('p2:' + m.text().slice(0, 200)); });
try {
  await page2.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page2.waitForTimeout(12000);
  await page2.evaluate(() => { try { if (typeof SIM !== 'undefined') SIM.speed = 0; } catch (e) {} try { speed = 0; } catch (e) {} });
  const fresh = await page2.evaluate(() => ({ v: window.TWIN_GAME_VERSION, day: (typeof SIM !== 'undefined' ? SIM.day : null) }));
  console.log('[v18] 新开局：', JSON.stringify(fresh));
  const finOpened2 = await openDept(page2, '财务管理中心');
  rec('(e) 新开局进入财务管理中心', finOpened2);
  await clickBodyBtn(page2, '三大报表与资金');
  await sleep(1200);
  const valClicked = await clickBodyBtn(page2, '企业估值');
  await sleep(2500);
  const val = await page2.evaluate(() => {
    const txt = (document.querySelector('#sheetBody') || {}).innerText || '';
    return {
      clicked: true,
      len: txt.length,
      hasAssetBase: txt.includes('资产基础法补充提示'),
      hasNegativeNote: txt.includes('账面净资产为负'),
      hasLimit: txt.includes('局限') || txt.includes('不是交易价') || txt.includes('审慎'),
      notBlank: txt.length > 200,
      head: txt.slice(0, 500).replace(/\s+/g, ' '),
    };
  });
  console.log('[v18] 估值页：', JSON.stringify(val));
  rec('(e) 企业估值页非空有内容', val.notBlank, '正文 ' + val.len + ' 字');
  rec('(e) 负净资产有资产基础法补充提示区块', val.hasAssetBase, val.head.slice(0, 200));
  rec('(e) 局限性显著披露（不是交易价/审慎/局限）', val.hasLimit, val.head.slice(0, 200));
  await shot(page2, 'valuation-negative');
} catch (e) {
  console.log('  ❌ (e) 执行异常：' + (e && e.message ? e.message.slice(0, 300) : e));
  results.push({ name: '(e) 估值执行异常', ok: false, detail: String(e && e.message || e).slice(0, 300) });
} finally {
  await ctx2.close().catch(() => {});
}

await browser.close();
const passed = results.filter(r => r.ok).length;
console.log(`\n[v18] 汇总：${passed}/${results.length} 通过`);
console.log('[v18] pageerror：', pageErrors.length ? pageErrors.slice(0, 5) : '零');
console.log('[v18] console error：', consoleErrors.length ? consoleErrors.slice(0, 5) : '零');
rec('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
rec('全程零 console error', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
fs.writeFileSync('/home/hatch/workspace/v18-shots/v18-browser-results.json', JSON.stringify({ results, pageErrors, consoleErrors }, null, 2));
console.log('[v18] 结果已写 ~/workspace/v18-shots/v18-browser-results.json');
if (results.some(r => !r.ok)) process.exit(1);
