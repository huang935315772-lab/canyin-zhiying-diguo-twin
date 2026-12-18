import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(16000);
const rail = async k => { await p.evaluate(kk => { const btn = document.querySelector('#rail button[data-k="' + kk + '"]'); if (btn) btn.click(); }, k); await p.waitForTimeout(2200); };
const R = [];
const chk = (name, ok, extra) => R.push([name, ok, extra || '']);

// 1. 财务工作台三级核算四行标签
await rail('hq');
await p.evaluate(() => { const d = DEPTS.find(x => x.id === 'fin'); curDept = d; deptWorkbench(document.querySelector('#sheetBody'), d, 0); });
await p.waitForTimeout(2000);
const fin = await p.evaluate(() => document.querySelector('#sheetBody').innerText);
chk('1 HQ 三级核算新标签', fin.includes('总部汇总') && fin.includes('华南大区') && fin.includes('华东大区') && fin.includes('门店逐店'));
chk('1 HQ 旧标签清零', !/总部口径|区域口径|门店口径/.test(fin));

// 2+5. 供应链库存监控：副标题 + 在售菜占用列
await rail('supply');
const sup = await p.evaluate(() => ({ sub: document.querySelector('#sheetSub').textContent, body: document.querySelector('#sheetBody').innerText }));
chk('2 库存副标题', sup.sub === '中央厨房 + 城市仓', 'sub=' + sup.sub);
chk('5 在用/在吃', sup.body.includes('在用') && !sup.body.includes('在吃'));
const mDays = sup.body.match(/还够 [0-9.]+ 天/g) || [];
chk('5 还够天数一位小数', mDays.length > 0 && mDays.every(s => /^还够 \d+\.\d 天$/.test(s)), mDays.join(' | '));

// 3. 经营分析副标题
await rail('analysis');
const anaSub = await p.evaluate(() => document.querySelector('#sheetSub').textContent);
chk('3 经营分析副标题', anaSub.startsWith('本月账目') && !anaSub.includes('口径'), 'sub=' + anaSub);

// 4. 单店详情调价四档按钮
await rail('stores');
await p.evaluate(() => { window.twinOpenStoreDetail(BIZ.storesX[0].id); });
await p.waitForTimeout(2500);
const pf = await p.evaluate(() => [...document.querySelectorAll('#sheetBody [data-pf]')].map(x => ({ t: x.textContent.trim(), title: x.title, v: x.dataset.pf })));
chk('4 调价按钮标签', JSON.stringify(pf.map(x => x.t)) === JSON.stringify(['降两档', '降一档', '平常价', '涨一档']), JSON.stringify(pf));

// 6. 资本市场壳层残留：三入口
for (const [from, k] of [['营销活动', 'market'], ['门店管理', 'stores'], ['总部', 'hq']]) {
  await rail(k);
  const before = await p.evaluate(() => ({ sub: document.querySelector('#sheetSub').textContent, tabs: document.querySelector('#sheetTabs').innerText.trim() }));
  await rail('capital');
  const cap = await p.evaluate(() => ({ sub: document.querySelector('#sheetSub').textContent, tabs: document.querySelector('#sheetTabs').innerText.trim(), title: document.querySelector('#sheetTitle').textContent, bodyLen: document.querySelector('#sheetBody').innerText.length }));
  chk('6 资本残留<' + from + '>', cap.sub === '' && cap.tabs === '' && cap.title === '资本市场' && cap.bodyLen > 100, '前sub=' + before.sub + ' 前tabs=' + before.tabs.slice(0, 30) + ' | 后sub=[' + cap.sub + '] tabs=[' + cap.tabs + '] bodyLen=' + cap.bodyLen);
}

let fail = 0;
for (const [n, ok, x] of R) { console.log((ok ? 'PASS' : 'FAIL') + ' ' + n + (x ? ' :: ' + x : '')); if (!ok) fail++; }
console.log('pageerrors:', errs.length, JSON.stringify(errs.slice(0, 3)));
console.log(fail === 0 && errs.length === 0 ? 'ALL OK' : 'HAS FAILURES');
await b.close();
