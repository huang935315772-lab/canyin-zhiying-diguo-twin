/* 审计第1路 v2：批量 in-page 审计（CDP 往返在 1.5CPU+软渲染下每次 10-36s，
 * 故把点击序列放进页面内一次 evaluate 跑完，每区返回一个 JSON；只审计不改代码）
 * 用法：cd sandbox && node audit-map2.mjs ; 进度写 /tmp/audit2.log */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const LOG = '/tmp/audit2.log';
fs.writeFileSync(LOG, '');
const log = (s) => { fs.appendFileSync(LOG, s + '\n'); console.log(s); };

async function inPageAudit() {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const out = [];
  const txt = (sel) => (document.querySelector(sel)?.innerText || '').trim();
  const cash = () => txt('#stCash');
  function snap() {
    const body = txt('#sheetBody');
    let h = 0; for (let i = 0; i < body.length; i++) h = (h * 31 + body.charCodeAt(i)) >>> 0;
    const toast = [...document.querySelectorAll('[class*=toast], [class*=Toast], #toast')].map(e => e.innerText.trim()).filter(Boolean).join('|').slice(0, 150);
    const modal = [...document.querySelectorAll('.modal, [class*=modal], [class*=dlg], [class*=popup]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 60 && r.height > 60 && getComputedStyle(e).display !== 'none'; }).map(e => (e.innerText || '').slice(0, 80).replace(/\n/g, ' / ')).join(' || ');
    return { cash: cash(), title: txt('#sheetTitle'), sub: txt('#sheetSub'), on: !!document.querySelector('#sheetWrap')?.classList.contains('on'), len: body.length, hash: h, head: body.slice(0, 100).replace(/\n/g, ' / '), toast, modal };
  }
  function visBtns(rootSel) {
    return [...document.querySelectorAll(rootSel + ' button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
      .map(e => (e.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40)).filter(Boolean);
  }
  function clickBtnByText(text, rootSel) {
    const els = [...document.querySelectorAll((rootSel || 'body') + ' button')];
    const e = els.find(x => (x.textContent || '').trim() === text);
    if (!e) return '未找到';
    e.scrollIntoView({ block: 'center' }); e.click(); return '已点';
  }
  const SKIP = /删除|解雇|辞退|注销|关闭门店|清空|重置|退出登录/;
  const NAVLIKE = /^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消|上一页|下一页|收起|展开)/;
  async function clickTest(area, label) {
    const b = snap();
    const r = clickBtnByText(label, '#sheetBody');
    if (r === '未找到') { out.push(area + ' | ' + label + ' | 按钮已消失'); return; }
    await sleep(800);
    const a = snap();
    const d = [];
    if (b.cash !== a.cash) d.push('现金' + b.cash + '→' + a.cash);
    if (b.title !== a.title) d.push('标题→' + a.title.slice(0, 30));
    if (b.hash !== a.hash) d.push('内容变(' + b.len + '→' + a.len + '字)');
    if (b.on !== a.on) d.push('面板' + (a.on ? '打开' : '关闭'));
    if (a.toast && a.toast !== b.toast) d.push('提示:' + a.toast.slice(0, 80));
    if (a.modal && a.modal !== b.modal) d.push('弹窗:' + a.modal.slice(0, 90));
    if (!d.length) d.push('无任何变化');
    out.push(area + ' | ' + label + ' => ' + d.join(' ; '));
    if (a.head !== b.head && b.hash !== a.hash) out.push('    内容头 now: ' + a.head.slice(0, 110));
  }
  async function auditNav(navKey, area, maxClicksPerTab) {
    document.querySelector('#rail button[data-k="' + navKey + '"]')?.click();
    await sleep(1500);
    const s0 = snap();
    const tabList = [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean);
    out.push('## ' + area + ' | 标题=' + s0.title + ' | 页签=' + JSON.stringify(tabList) + ' | 现金=' + s0.cash);
    const tabsToTest = tabList.length ? tabList : ['(当前页)'];
    for (const tab of tabsToTest) {
      if (tab !== '(当前页)') {
        const ok = clickBtnByText(tab, '#sheetTabs');
        if (ok === '未找到') { out.push(area + ' | 页签「' + tab + '」点不到'); continue; }
        await sleep(1000);
      }
      const s = snap();
      const btns = visBtns('#sheetBody');
      out.push('[' + area + '][' + tab + '] 内容' + s.len + '字 按钮' + btns.length + '个: ' + JSON.stringify(btns));
      const cand = btns.filter(t => !NAVLIKE.test(t) && !SKIP.test(t)).slice(0, maxClicksPerTab || 8);
      for (const c of cand) {
        await clickTest('[' + area + '][' + tab + ']', c);
        const s2 = snap();
        if (!s2.on || s2.title !== s.title) { // 点测后跳页/关面板，回到本页签
          document.querySelector('#rail button[data-k="' + navKey + '"]')?.click(); await sleep(1200);
          if (tab !== '(当前页)') { clickBtnByText(tab, '#sheetTabs'); await sleep(900); }
        }
      }
      const danger = btns.filter(t => SKIP.test(t));
      if (danger.length) out.push('[' + area + '][' + tab + '] 破坏性按钮（未点）: ' + JSON.stringify(danger));
    }
  }
  // ===== 地图区 =====
  const layerNames = ['立体建筑', '商圈热力', '交通流量', '外卖配送', '竞品', '候选铺位', '公交', '视角复位'];
  for (const name of layerNames) {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === name && !x.closest('#sheetWrap'));
    if (!b) { out.push('[地图] 图层「' + name + '」未找到'); continue; }
    const before = b.classList.contains('on'); b.click(); await sleep(500);
    out.push('[地图] 图层「' + name + '」 on:' + before + '→' + b.classList.contains('on'));
  }
  for (const name of ['天河区', '越秀区', '海珠区', '白云区']) {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === name && !x.closest('#sheetWrap'));
    if (!b) { out.push('[地图] 城区「' + name + '」未找到'); continue; }
    b.click(); await sleep(700);
    const s = snap();
    out.push('[地图] 城区「' + name + '」 on=' + b.classList.contains('on') + ' 面板on=' + s.on + ' 标题=' + s.title.slice(0, 30));
  }
  { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '全市' && !x.closest('#sheetWrap')); b?.click(); await sleep(500); }
  { // 城市切换
    const b4 = snap();
    document.querySelector('#dmCityBtn')?.click(); await sleep(1000);
    const a4 = snap();
    out.push('[地图] 城市切换按钮: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 内容变=' + (b4.hash !== a4.hash) + ' 头=' + a4.head.slice(0, 90));
    const cityBtns = visBtns('#sheetBody');
    out.push('[地图] 城市切换面板内按钮: ' + JSON.stringify(cityBtns.slice(0, 20)));
    // 点一个非广州城市试试
    const target = ['上海', '深圳', '北京', '杭州', '成都'].find(c => cityBtns.some(t => t.includes(c)));
    if (target) { const bb = snap(); clickBtnByText(cityBtns.find(t => t.includes(target)), '#sheetBody'); await sleep(1200); const aa = snap(); out.push('[地图] 点城市「' + target + '」: 标题=' + aa.title.slice(0, 40) + ' 内容变=' + (bb.hash !== aa.hash) + ' 头=' + aa.head.slice(0, 90)); }
    document.querySelector('#sheetWrap .close, [class*=sheetClose]')?.click(); await sleep(400);
  }
  { // 选址机会
    const b4 = snap();
    document.querySelector('#oppBtn')?.click(); await sleep(1200);
    const a4 = snap();
    out.push('[地图] 选址「立即查看」: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 头=' + a4.head.slice(0, 110));
    const btns = visBtns('#sheetBody');
    out.push('[地图] 选址面板内按钮: ' + JSON.stringify(btns.slice(0, 30)));
    const cand = btns.filter(t => !NAVLIKE.test(t) && !SKIP.test(t)).slice(0, 6);
    for (const c of cand) await clickTest('[地图][选址]', c);
    document.querySelector('#sheetWrap .close, [class*=sheetClose]')?.click(); await sleep(400);
  }
  { // 门店图钉
    const ms = [...document.querySelectorAll('.maplibregl-marker')];
    out.push('[地图] 图钉markers数量=' + ms.length);
    if (ms.length) {
      const b4 = snap();
      ms[0].click(); await sleep(1200);
      const a4 = snap();
      out.push('[地图] 点第1个图钉: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 头=' + a4.head.slice(0, 110));
      const btns = visBtns('#sheetBody');
      out.push('[地图] 图钉弹出内容按钮: ' + JSON.stringify(btns.slice(0, 30)));
    }
  }
  for (const [id, name] of [['#btnPause', '暂停'], ['#btnStep', '单步'], ['#btnSave', '保存'], ['#btnReport', '经营报告']]) {
    const b4 = snap();
    document.querySelector(id)?.click(); await sleep(900);
    const a4 = snap();
    out.push('[地图] 顶栏「' + name + '」: 现金' + b4.cash + '→' + a4.cash + ' 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 30) + ' 提示=' + (a4.toast || '无') + ' 弹窗=' + (a4.modal ? a4.modal.slice(0, 60) : '无'));
    if (a4.on) { document.querySelector('#sheetWrap .close, [class*=sheetClose]')?.click(); await sleep(400); }
  }
  await auditNav('stores', '门店管理', 8);
  // 门店详情
  {
    document.querySelector('#rail button[data-k="stores"]')?.click(); await sleep(1500);
    const rows = [...document.querySelectorAll('#sheetBody .tabulator-row')];
    out.push('[门店详情] 表格行数=' + rows.length + ' 首行=' + (rows[0]?.innerText || '').slice(0, 90).replace(/\n/g, ' / '));
    if (rows.length) {
      const b4 = snap();
      rows[0].click(); await sleep(1500);
      const a4 = snap();
      out.push('[门店详情] 点首行: 标题 ' + b4.title + '→' + a4.title + ' 内容' + b4.len + '→' + a4.len + '字 头=' + a4.head.slice(0, 110));
      const btns = visBtns('#sheetBody');
      out.push('[门店详情] 详情内按钮' + btns.length + '个: ' + JSON.stringify(btns));
      const cand = btns.filter(t => !NAVLIKE.test(t) && !SKIP.test(t)).slice(0, 12);
      for (const c of cand) await clickTest('[门店详情]', c);
      const danger = btns.filter(t => SKIP.test(t));
      if (danger.length) out.push('[门店详情] 破坏性按钮（未点）: ' + JSON.stringify(danger));
    }
  }
  await auditNav('delivery', '配送', 8);
  await auditNav('supply', '供应链', 8);
  return out.join('\n')
}


const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => { errs.push(e.message.slice(0, 200)); log('[PAGEERROR] ' + e.message.slice(0, 200)); });
page.on('console', m => { if (m.type() === 'error' && !/Cannot style non-existing layer/.test(m.text())) { errs.push(m.text().slice(0, 200)); log('[CONSOLE-ERR] ' + m.text().slice(0, 200)); } });
try {
  log('[0] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  const ver = await page.evaluate(() => ({ ver: window.TWIN_GAME_VERSION || null, title: document.title, cash: document.querySelector('#stCash')?.textContent }));
  log('[0] 版本=' + JSON.stringify(ver));
  log('[1] 开始 in-page 批量审计（单次 evaluate，超时 25 分钟）…');
  const result = await page.evaluate(inPageAudit, null, { timeout: 1500000 });
  log(result);
  log('\n[汇总] pageerror/console-error 总数=' + errs.length);
  errs.slice(0, 10).forEach(e => log('  ERR: ' + e));
} catch (e) {
  log('[异常] ' + e.message.slice(0, 500));
} finally {
  await browser.close().catch(() => {});
  log('[完成]');
}
