/* 审计第2路系统扫 v2：总部13中心 + 跨部门系统 + 审批流 + 人力 + 财务/银行
* 增量 JSONL 输出（audit-sweep-raw.jsonl），断点续跑（audit-sweep-done.json）。
* 地图瓦片已拦截（本路不测地图，只测面板交互）；等待上限放宽到 180s（实测 Tabulator 约 30s 才出
* 行，机器争用时更慢）。只审计不改代码。
* 用法：node audit-sweep.mjs [hq|cross|hr|finance|bank|all] */
import { chromium} from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const MODE = process.argv[2] || 'hq';
const OUT = 'audit-sweep-raw.jsonl';
const DONE_FILE = 'audit-sweep-done.json';
const SHOTS = '../team-prep/audit-shots';
fs.mkdirSync(SHOTS, { recursive: true});
const DESTRUCTIVE = /删除|解雇|开除|辞退|注销|清空|解散/;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const pageErrors = [];
let shotN = 0;
let done = new Set();
try { done = new Set(JSON.parse(fs.readFileSync(DONE_FILE, 'utf8')));} catch {}
function markDone(k) { done.add(k); fs.writeFileSync(DONE_FILE, JSON.stringify([...done]));}
function record(rec) {
results.push(rec);
fs.appendFileSync(OUT, JSON.stringify(rec) + '\n');
}

const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage']});
const page = await browser.newPage({ viewport: { width: 1440, height: 900}});
page.on('pageerror', e => pageErrors.push('PAGEERR: ' + e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error' &&!/Cannot style non-existing layer|pmtiles|tile|Failed to load resource/i.test(m.text())) pageErrors.push('CONSOLE: ' + m.text().slice(0, 200));});
page.on('dialog', d => d.dismiss().catch(() => {}));
page.on('crash', () => console.log('PAGE CRASHED'));

async function state() {
return await page.evaluate(() => {
const body = document.querySelector('#sheetBody');
const txt = body? body.textContent: '';
const toast = [...document.querySelectorAll('.toast, [class*=toast], [class*=tip], [class*=notice]')].map(e => e.innerText.trim()).filter(Boolean).slice(-3);
const modal =!!document.querySelector('.modal.on, [class*=modal].on,.dlg.on, #modalWrap.on,.popup.on, [class*=dialog].on');
return { len: txt.length, head: txt.slice(0, 150), toast, modal,
cash: (document.querySelector('#stCash') || {}).textContent || '',
tabs: [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()),
title: (document.querySelector('#sheetTitle') || {}).textContent || '',
sub: (document.querySelector('#sheetSub') || {}).textContent || ''};
});
}

async function shot(tag) {
shotN++;
const p = `${SHOTS}/sweep-${String(shotN).padStart(3, '0')}-${tag}.png`;
await page.screenshot({ path: p, timeout: 30000}).catch(() => {});
return p;
}

async function panelInventory(ctx) {
const inv = await page.evaluate(() => {
const body = document.querySelector('#sheetBody');
if (!body) return null;
const txt = body.textContent || '';
return {
textLen: txt.length,
buttons: [...body.querySelectorAll('button')].filter(b => b.offsetParent!== null).length,
links: body.querySelectorAll('a').length,
tables: body.querySelectorAll('table,.tabulator').length,
canvases: body.querySelectorAll('canvas').length,
svgs: body.querySelectorAll('svg').length,
inputs: body.querySelectorAll('input, select, textarea').length,
headings: [...body.querySelectorAll('h1,h2,h3,h4,.sec-t,.card-t,[class*=title]')].map(h => h.textContent.trim().slice(0, 30)).filter(Boolean).slice(0, 30),
rows: body.querySelectorAll('.tabulator-row').length,
};
});
record({ ctx, btn: '', tag: 'INVENTORY',...inv});
console.log(` [盘点 ${ctx}] 按钮${inv?.buttons} 表格${inv?.tables} 画布${inv?.canvases} 输入${inv?.inputs} 行${inv?.rows} 字${inv?.textLen}`);
console.log(` 标题：${(inv?.headings || []).join(' / ')}`);
return inv;
}

async function listButtons() {
return await page.evaluate(() => {
const els = [...document.querySelectorAll('#sheetBody button, #sheetBody a, #sheetBody [role=button]')];
const seen = new Set(); const out = [];
for (const el of els) {
if (el.offsetParent === null) continue;
const t = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
if (!t) continue;
const key = t + '|' + (el.className || '').toString().slice(0, 25);
if (seen.has(key)) continue; seen.add(key);
const r = el.getBoundingClientRect();
out.push({ text: t, tag: el.tagName, cls: (el.className || '').toString().slice(0, 40), x: Math.round(r.x), y: Math.round(r.y)});
}
return out;
});
}

async function clickButton(b, ctx) {
const before = await state();
const errBefore = pageErrors.length;
let clicked = false, clickErr = '';
try {
clicked = await page.evaluate(({ x, y}) => {
const el = document.elementFromPoint(x + 2, y + 2);
if (!el) return false;
const btn = el.closest('button, a, [role=button]') || el;
btn.click();
return true;
}, { x: b.x, y: b.y});
} catch (e) { clickErr = e.message.slice(0, 120);}
await sleep(700);
const after = await state();
const newErrs = pageErrors.slice(errBefore);
const changed = before.head!== after.head || before.len!== after.len;
if (after.modal) {
await page.evaluate(() => {
const c = document.querySelector('.modal.on [class*=close], #modalWrap.on [class*=close],.dlg.on [class*=close],.popup.on [class*=close]');
if (c) c.click();
});
await page.keyboard.press('Escape').catch(() => {});
await sleep(300);
}
const rec = { ctx, btn: b.text, tag: b.tag, clicked, clickErr,
bodyLenBefore: before.len, bodyLenAfter: after.len, bodyChanged: changed,
toast: after.toast, modalOpened: after.modal, cashBefore: before.cash, cashAfter: after.cash, errors: newErrs};
record(rec);
return rec;
}

async function clickTab(label, ctx) {
const before = await state();
const ok = await page.evaluate((label) => {
const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === label);
if (!b) return false; b.click(); return true;
}, label);
await sleep(1000);
const after = await state();
record({ ctx, btn: '' + label, tag: 'TAB', clicked: ok, bodyLenBefore: before.len, bodyLenAfter: after.len, bodyChanged: before.head!== after.head || before.len!== after.len, toast: after.toast, modalOpened: after.modal, cashBefore: before.cash, cashAfter: after.cash, errors: []});
return ok;
}

async function openRail(k) {
await page.evaluate((k) => {
const b = document.querySelector(`#rail button[data-k="${k}"]`);
if (b) b.click();
}, k);
await sleep(1500);
}

async function sweepPanelButtons(ctx, maxButtons = 100) {
  const recs = await page.evaluate(async ({ ctx, maxButtons }) => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const DESTRUCTIVE = /删除|解雇|开除|辞退|注销|清空|解散/;
    const SKIP = /返回总部总览|返回跨部门系统/;
    const snap = () => {
      const body = document.querySelector('#sheetBody');
      const txt = body ? body.textContent : '';
      const toast = [...document.querySelectorAll('.toast, [class*=toast], [class*=tip], [class*=notice]')].map(e => e.textContent.trim()).filter(Boolean).slice(-3);
      const modal = !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on, .popup.on, [class*=dialog].on');
      return { len: txt.length, head: txt.slice(0, 150), toast, modal, cash: (document.querySelector('#stCash') || {}).textContent || '' };
    };
    const closeModal = () => {
      const c = document.querySelector('.modal.on [class*=close], #modalWrap.on [class*=close], .dlg.on [class*=close], .popup.on [class*=close]');
      if (c) { c.click(); return true; }
      return false;
    };
    const out = [];
    const clicked = new Set();
    for (let round = 0; round < maxButtons; round++) {
      const btns = [...document.querySelectorAll('#sheetBody button, #sheetBody a, #sheetBody [role=button]')]
        .filter(el => el.offsetParent !== null)
        .filter(el => !el.closest('.wbNav'))
        .map(el => ({ el, t: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) }))
        .filter(b => b.t && !clicked.has(b.t));
      if (!btns.length) break;
      const b = btns[0];
      clicked.add(b.t);
      if (DESTRUCTIVE.test(b.t)) { out.push({ ctx, btn: b.t, tag: b.el.tagName, clicked: false, clickErr: 'SKIP-破坏性操作未点', bodyChanged: false, toast: [], modalOpened: false, errors: [] }); continue; }
      if (SKIP.test(b.t)) { out.push({ ctx, btn: b.t, tag: b.el.tagName, clicked: false, clickErr: 'SKIP-导航返回按钮（出入路径已验证）', bodyChanged: false, toast: [], modalOpened: false, errors: [] }); continue; }
      const before = snap();
      let clickErr = '';
      try { b.el.click(); } catch (e) { clickErr = String(e).slice(0, 120); }
      await sleep(600);
      const after = snap();
      let modalStuck = false;
      if (after.modal) { closeModal(); await sleep(300); const again = snap(); modalStuck = again.modal; }
      out.push({ ctx, btn: b.t, tag: b.el.tagName, clicked: !clickErr, clickErr,
        bodyLenBefore: before.len, bodyLenAfter: after.len,
        bodyChanged: before.head !== after.head || before.len !== after.len,
        toast: after.toast, modalOpened: after.modal, modalStuck,
        cashBefore: before.cash, cashAfter: after.cash, errors: [] });
      if (modalStuck) break;
    }
    return out;
  }, { ctx, maxButtons });
  for (const rec of recs) {
    record(rec);
    const flag = !rec.clicked ? (rec.clickErr || '未点上') : (!rec.bodyChanged && !rec.toast.length && !rec.modalOpened) ? '疑似无反应' : (rec.toast.length || rec.modalOpened) ? '有反馈' : '内容变';
    console.log(`    ${rec.clicked ? '·' : '✗'} ${rec.btn} → ${flag}${rec.cashBefore !== rec.cashAfter ? ' [现金变:' + rec.cashBefore + '→' + rec.cashAfter + ']' : ''}`);
  }
  console.log(`  [${ctx}] 批量点完 ${recs.length} 个按钮`);
  return recs.length;
}

async function sweepWorkbench(deptName, onlyNavs) {
const navs = await page.evaluate(() => {
const sels = ['#sheetBody .wbNav button', '#sheetBody .wbnav button', '#sheetBody .wb-nav button', '#sheetBody [class*=wbnav] button', '#sheetBody nav button', '#sheetBody .subnav button', '#sheetBody .wbtabs button', '#sheetBody .wb-tabs button'];
for (const s of sels) {
const c = [...document.querySelectorAll(s)];
if (c.length >= 2) return { sel: s, items: c.map(b => b.textContent.trim()).filter(Boolean)};
}
return { sel: '', items: []};
});
if (onlyNavs) navs.items = navs.items.filter(n => onlyNavs.includes(n));
console.log(` 工作台「${deptName}」内部导航(${navs.sel || '无'}) ${navs.items.length} 项：${navs.items.join(' / ')}`);
record({ ctx: `工作台-${deptName}`, btn: '', tag: 'NAVLIST', navSel: navs.sel, navItems: navs.items});
await panelInventory(`工作台-${deptName}/默认`);
if (!navs.items.length) { await sweepPanelButtons(`工作台-${deptName}`); return;}
for (const nav of navs.items) {
const before = await state();
const ok = await page.evaluate(({ sel, nav}) => {
const b = [...document.querySelectorAll(sel)].find(x => x.textContent.trim() === nav);
if (!b) return false; b.click(); return true;
}, { sel: navs.sel, nav});
await sleep(1000);
const after = await state();
record({ ctx: `工作台-${deptName}`, btn: '' + nav, tag: 'NAV', clicked: ok, bodyLenBefore: before.len, bodyLenAfter: after.len, bodyChanged: before.head!== after.head || before.len!== after.len, toast: after.toast, modalOpened: after.modal, errors: []});
console.log(` 导航「${nav}」→ ${ok? (before.head!== after.head? '内容切换': '内容未变'): '未找到'}`);
await panelInventory(`工作台-${deptName}/${nav}`);
await sweepPanelButtons(`工作台-${deptName}/${nav}`);
const still = await page.evaluate(() => (document.querySelector('#sheetSub') || {}).textContent || '');
if (still === '14 大中心' || still === '') {
console.log(' 面板已离开工作台，返回…');
await openDeptRow(deptName);
}
}
}

async function waitDeptRows() {
for (let attempt = 1; attempt <= 6; attempt++) {
try {
await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 180000 })
return true
} catch {
console.log(`  部门表等待超时（第${attempt}次），重进总部…`)
await openRail('hq'); await sleep(3000)
}
}
return false
}

async function openDeptRow(deptName) {
await openRail('hq'); await sleep(1500);
const ok = await page.evaluate((d) => {
const dept = DEPTS.find(x => d.includes(x.name) || x.name.includes(d));
if (!dept) return false;
curDept = dept;
renderSection('hq', '');
return true;
}, deptName);
await sleep(2000);
if (!ok) return false;
return await page.evaluate((d) => {
const sub = (document.querySelector('#sheetSub') || {}).textContent || '';
return DEPTS.some(x => (d.includes(x.name) || x.name.includes(d)) && sub.includes(x.name));
}, deptName)
}

try {
console.log('[扫] 加载 ' + URL + ' 模式=' + MODE);
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000});
await page.waitForFunction(() =>!!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000});
await page.waitForTimeout(5000);
const ver = await page.evaluate(() => window.TWIN_GAME_VERSION?? 'unknown');
console.log('[扫] 版本：' + ver);
record({ ctx: '全局', btn: '' + ver, tag: 'META'});
// 沉浸感探针：开局有无晨报/秘书汇报弹窗；全页搜晨报/秘书/请示
const morning = await page.evaluate(() => {
const txt = document.body.innerText || '';
return {
hasMorningWord: /晨报|早报|晨会|秘书/.test(txt),
morningSnippet: (txt.match(/.{0,40}(晨报|早报|晨会|秘书).{0,60}/) || [''])[0],
modalOpen:!!document.querySelector('.modal.on, #modalWrap.on,.dlg.on'),
modalText: (document.querySelector('.modal.on, #modalWrap.on,.dlg.on') || {}).innerText?.slice(0, 300) || '',
};
});
console.log('[沉浸探针] 开局晨报/秘书：' + JSON.stringify(morning));
record({ ctx: '全局', btn: '', tag: 'IMMERSION',...morning});

if (MODE === 'all' || MODE === 'hq') {
await openRail('hq'); await sleep(3000);
let depts = null;
try {
await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 120000 });
depts = await page.evaluate(() => [...document.querySelectorAll('#deptTbl .tabulator-row')].map(r => r.innerText.split('\n')[0].trim()));
} catch {
console.log('[总部] 总览表 120s 未出，改用 DEPTS 直读（总览行点进工作台已在摸底脚本实测通过）');
await page.waitForFunction(() => typeof DEPTS !== 'undefined' && DEPTS.length > 0, null, { timeout: 60000 });
depts = await page.evaluate(() => DEPTS.map(d => d.name));
}
if (!depts) { console.log('[总部] 部门表始终未出，跳过 hq') }
else {
console.log(`[总部] 部门 ${depts.length} 个：${depts.join(' / ')}`);
record({ ctx: '总部', btn: '', tag: 'METALIST', items: depts});
for (const d of depts) {
if (done.has('hq:' + d)) { console.log(`[总部] 跳过已完成 ${d}`); continue;}
console.log(`[总部] 进入 ${d}`);
const ok = await openDeptRow(d);
if (!ok) { console.log(' 行未找到'); continue;}
const full = ['CEO'].some(k => d.includes(k));
await sweepWorkbench(d, full ? null : ['部门工作台', '招聘配置', '项目管理', '审批管理']);
markDone('hq:' + d);
}
}
}

if (MODE === 'all' || MODE === 'cross') {
await openRail('hq'); await sleep(3000);
const tabs = await page.evaluate(() => [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()));
console.log('[跨部门] 总部页签：' + tabs.join(' / '));
const crossTab = tabs.find(t => t.includes('跨部门'));
if (crossTab &&!done.has('cross:main')) {
await clickTab(crossTab, '总部-跨部门系统');
await sleep(1500);
await panelInventory('跨部门系统/默认');
const sysBtns = await listButtons();
console.log(` 跨部门系统入口 ${sysBtns.length} 个：${sysBtns.map(b => b.text).join(' / ')}`);
record({ ctx: '总部-跨部门系统', btn: '', tag: 'METALIST', items: sysBtns.map(b => b.text)});
for (const b of sysBtns) {
if (done.has('cross:' + b.text)) { console.log(` 跳过已完成 ${b.text}`); continue;}
const rec = await clickButton(b, '总部-跨部门系统');
console.log(` · ${b.text} → ${rec.bodyChanged? '内容变': ''}${rec.toast.length? '提示:' + rec.toast.join(';'): ''}${rec.modalOpened? '弹窗': ''}${(!rec.bodyChanged &&!rec.toast.length &&!rec.modalOpened)? '疑似无反应': ''}`);
await panelInventory(`跨部门系统/${b.text}`);
await sweepPanelButtons(`跨部门系统/${b.text}`, 50);
markDone('cross:' + b.text);
await clickTab(crossTab, '总部-跨部门系统');
}
markDone('cross:main');
}
// 审批中心页签：审批流全链路探针
const apprTab = tabs.find(t => t.includes('审批'));
if (apprTab &&!done.has('cross:approval')) {
await clickTab(apprTab, '总部-审批中心');
await sleep(1500);
await panelInventory('审批中心/默认');
const appr = await page.evaluate(() => {
const body = document.querySelector('#sheetBody');
const txt = body? body.textContent: '';
return { textHead: txt.slice(0, 800), rows: body? body.querySelectorAll('.tabulator-row').length: 0,
approveBtns: [...body.querySelectorAll('button')].filter(b => /批准|同意|通过/.test(b.textContent)).length,
rejectBtns: [...body.querySelectorAll('button')].filter(b => /驳回|拒绝|否决/.test(b.textContent)).length,
submitBtns: [...body.querySelectorAll('button')].filter(b => /提交|发起|新建|申请/.test(b.textContent)).length};
});
console.log('[审批] ' + JSON.stringify(appr));
record({ ctx: '审批中心', btn: '', tag: 'APPROVAL',...appr});
await sweepPanelButtons('审批中心', 60);
markDone('cross:approval');
}
}

if (MODE === 'all' || MODE === 'hr') {
await openRail('hr'); await sleep(2000);
const tabs = await page.evaluate(() => [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()));
console.log('[人力] 页签：' + tabs.join(' / '));
record({ ctx: '人力', btn: '', tag: 'METALIST', items: tabs});
for (const t of tabs) {
if (done.has('hr:' + t)) { console.log(` 跳过已完成 ${t}`); continue;}
await clickTab(t, '人力');
await panelInventory(`人力/${t}`);
await sweepPanelButtons(`人力/${t}`, 70);
markDone('hr:' + t);
}
// 沉浸探针：人力页搜“请示/求助/邀功/主动”
const hrImm = await page.evaluate(() => {
const txt = document.body.innerText || '';
return { proactive: /请示|求助|邀功|主动汇报|找你|等你|请求/.test(txt),
snippet: (txt.match(/.{0,30}(请示|求助|邀功|主动汇报).{0,50}/) || [''])[0]};
});
console.log('[沉浸探针] 人力主动请示：' + JSON.stringify(hrImm));
record({ ctx: '人力', btn: '', tag: 'IMMERSION',...hrImm});
}

if (MODE === 'all' || MODE === 'finance' || MODE === 'bank') {
const ok = await openDeptRow('财务');
console.log('[财务] 进入财务部工作台：' + ok);
if (ok &&!done.has('finance:wb')) { await sweepWorkbench('财务部', null); markDone('finance:wb');}
// 银行入口探测：财务工作台内 + 资本市场 rail
const bankProbe = await page.evaluate(() => {
const txt = document.body.innerText || '';
const btns = [...document.querySelectorAll('#sheetBody button')].map(b => b.textContent.trim()).filter(t => /银行|贷款|还款|授信|利率/.test(t));
return { bankBtnsInPanel: btns, hasLoanWord: /贷款|银行/.test(txt)};
});
console.log('[银行] 财务工作台内银行按钮：' + JSON.stringify(bankProbe));
record({ ctx: '银行', btn: '', tag: 'BANK',...bankProbe});
await openRail('capital'); await sleep(2000);
await panelInventory('资本市场/默认');
const capTabs = await page.evaluate(() => [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()));
console.log('[银行] 资本市场页签：' + capTabs.join(' / '));
for (const t of capTabs) {
if (!/银行|贷款|融资|信贷/.test(t)) continue;
if (done.has('bank:' + t)) continue;
await clickTab(t, '资本市场');
await panelInventory(`银行/${t}`);
await sweepPanelButtons(`银行/${t}`, 70);
markDone('bank:' + t);
}
}

console.log(`[扫] 模式 ${MODE} 完成，共 ${results.length} 条记录，pageerror ${pageErrors.length} 条`);
if (pageErrors.length) console.log(pageErrors.slice(0, 10).join('\n'));
fs.writeFileSync('audit-sweep-errors.json', JSON.stringify(pageErrors, null, 1));
} catch (e) {
console.log('[扫] 异常：' + e.message.slice(0, 500));
try { await shot('exception');} catch {}
fs.writeFileSync('audit-sweep-errors.json', JSON.stringify(pageErrors.concat(['FATAL: ' + e.message.slice(0, 300)]), null, 1));
} finally {
await browser.close().catch(() => {});
}
