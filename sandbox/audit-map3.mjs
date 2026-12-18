/* 审计第1路 v3：分块短会话（每块独立浏览器，防渲染器崩溃丢结果）
 * 用法：cd sandbox && node audit-map3.mjs <chunk>
 * chunks: map1 map2 stores1 stores2 delivery1 delivery2 supply1 supply2 immer1
 * 进度追加写 /tmp/audit3.log；只审计不改代码 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const LOG = '/tmp/audit3.log';
const CHUNK = process.argv[2] || 'map1';
const log = (s) => { fs.appendFileSync(LOG, s + '\n'); console.log(s); };

async function chunkFn(kind) {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const out = [];
  const txt = (sel) => (document.querySelector(sel)?.innerText || '').trim();
  out.push('版本=' + (window.TWIN_GAME_VERSION || null) + ' 现金=' + txt('#stCash'));
  if (!kind.startsWith('map')) { const mc = document.querySelector('#crMap'); if (mc) mc.style.display = 'none'; } // 测试减负：隐藏地图画布，面板/DOM照常测
  document.querySelector('#btnPause')?.click(); await sleep(300);
  function snap() {
    const body = txt('#sheetBody');
    let h = 0; for (let i = 0; i < body.length; i++) h = (h * 31 + body.charCodeAt(i)) >>> 0;
    const toast = [...document.querySelectorAll('[class*=toast], [class*=Toast], #toast')].map(e => e.innerText.trim()).filter(Boolean).join('|').slice(0, 150);
    const modal = [...document.querySelectorAll('.modal, [class*=modal], [class*=dlg], [class*=popup]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 60 && r.height > 60 && getComputedStyle(e).display !== 'none'; }).map(e => (e.innerText || '').slice(0, 80).replace(/\n/g, ' / ')).join(' || ');
    return { cash: txt('#stCash'), title: txt('#sheetTitle'), on: !!document.querySelector('#sheetWrap')?.classList.contains('on'), len: body.length, hash: h, head: body.slice(0, 110).replace(/\n/g, ' / '), toast, modal };
  }
  function visBtns(rootSel) {
    return [...document.querySelectorAll(rootSel + ' button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
      .map(e => (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean);
  }
  function clickText(text, rootSel) {
    const els = [...document.querySelectorAll((rootSel || 'body') + ' button')];
    const e = els.find(x => (x.textContent || '').trim() === text);
    if (!e) return false;
    e.scrollIntoView({ block: 'center' }); e.click(); return true;
  }
  const SKIP = /删除|解雇|辞退|注销|关闭门店|清空|重置/;
  const NAVLIKE = /^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消|上一页|下一页|收起|展开)/;
  const VERB = /(采购|下单|派单|立案|调价|议价|谈判|签约|调度|补货|处理|审批|批准|驳回|确认|提交|指派|跟进|催办|处罚|约谈|招标|比价|退货|索赔|付款|开店|立项|考察|奖励|整改|招募|排班|调拨|上架|下架|核发|保存|应用|执行|开始|发起|新建|添加|创建|分配|转派|受理|结案|申诉|复核)/;
  async function clickTest(area, label) {
    const b = snap();
    if (!clickText(label, '#sheetBody')) { out.push(area + ' | ' + label + ' | 按钮已消失'); return; }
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
    if (b.hash !== a.hash) out.push('    内容头 now: ' + a.head.slice(0, 110));
  }
  function nav(k) { document.querySelector('#rail button[data-k="' + k + '"]')?.click(); }
  function closeSheet() { document.querySelector('#sheetWrap .close, [class*=sheetClose]')?.click(); }
  async function tabInventory(area) {
    const s0 = snap();
    const tabList = [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean);
    out.push('## ' + area + ' | 标题=' + s0.title + ' | 页签=' + JSON.stringify(tabList));
    const tabsToTest = tabList.length ? tabList : ['(当前页)'];
    for (const tab of tabsToTest) {
      if (tab !== '(当前页)') { if (!clickText(tab, '#sheetTabs')) { out.push('[' + area + '][' + tab + '] 点不到'); continue; } await sleep(900); }
      const s = snap();
      const btns = visBtns('#sheetBody');
      out.push('[' + area + '][' + tab + '] 内容' + s.len + '字 按钮' + btns.length + '个: ' + JSON.stringify(btns));
      out.push('[' + area + '][' + tab + '] 内容头: ' + s.head.slice(0, 110));
    }
    return tabList;
  }
  async function tabClickTests(area, perTab) {
    const tabList = [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean);
    const tabsToTest = tabList.length ? tabList : ['(当前页)'];
    for (const tab of tabsToTest) {
      if (tab !== '(当前页)') { if (!clickText(tab, '#sheetTabs')) continue; await sleep(900); }
      const s = snap();
      const btns = visBtns('#sheetBody');
      const cand = btns.filter(t => VERB.test(t) && !NAVLIKE.test(t) && !SKIP.test(t));
      const rest = btns.filter(t => !VERB.test(t) && !NAVLIKE.test(t) && !SKIP.test(t));
      const pick = cand.slice(0, perTab).concat(cand.length ? [] : rest.slice(0, 2));
      for (const c of pick) {
        await clickTest('[' + area + '][' + tab + ']', c);
        const s2 = snap();
        if (!s2.on || s2.title !== s.title) { nav(area === '门店管理' ? 'stores' : area === '配送' ? 'delivery' : 'supply'); await sleep(1200); if (tab !== '(当前页)') { clickText(tab, '#sheetTabs'); await sleep(900); } }
      }
      const danger = btns.filter(t => SKIP.test(t));
      if (danger.length) out.push('[' + area + '][' + tab + '] 破坏性按钮（未点）: ' + JSON.stringify(danger));
    }
  }

  if (kind === 'map1') {
    for (const name of ['立体建筑', '商圈热力', '交通流量', '外卖配送', '竞品', '候选铺位', '公交', '视角复位']) {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === name && !x.closest('#sheetWrap'));
      if (!b) { out.push('[地图] 图层「' + name + '」未找到'); continue; }
      const before = b.classList.contains('on'); b.click(); await sleep(500);
      out.push('[地图] 图层「' + name + '」 on:' + before + '→' + b.classList.contains('on'));
    }
    for (const name of ['天河区', '越秀区', '海珠区', '白云区']) {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === name && !x.closest('#sheetWrap'));
      if (!b) { out.push('[地图] 城区「' + name + '」未找到'); continue; }
      b.click(); await sleep(700);
      out.push('[地图] 城区「' + name + '」 点击后on=' + b.classList.contains('on') + ' 面板on=' + snap().on);
    }
    const all = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '全市' && !x.closest('#sheetWrap')); all?.click(); await sleep(400);
    const more = [...document.querySelectorAll('button')].find(x => x.textContent.trim().includes('更多') && !x.closest('#sheetWrap'));
    if (more) { more.click(); await sleep(800); out.push('[地图] 「更多」城区展开后面板on=' + snap().on + ' 标题=' + snap().title.slice(0, 30) + ' 头=' + snap().head.slice(0, 100)); }
  }

  if (kind === 'map2') {
    const b4 = snap();
    document.querySelector('#dmCityBtn')?.click(); await sleep(1000);
    const a4 = snap();
    out.push('[地图] 城市切换: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 内容变=' + (b4.hash !== a4.hash));
    const cityBtns = visBtns('#sheetBody');
    out.push('[地图] 城市切换面板按钮: ' + JSON.stringify(cityBtns.slice(0, 20)));
    const target = cityBtns.find(t => t.includes('上海'));
    if (target) { const bb = snap(); clickText(target, '#sheetBody'); await sleep(1200); const aa = snap(); out.push('[地图] 点「' + target + '」: 内容变=' + (bb.hash !== aa.hash) + ' 标题=' + aa.title.slice(0, 40) + ' 头=' + aa.head.slice(0, 100)); }
    closeSheet(); await sleep(400);
    const c4 = snap();
    document.querySelector('#oppBtn')?.click(); await sleep(1200);
    const d4 = snap();
    out.push('[地图] 选址「立即查看」: 面板' + c4.on + '→' + d4.on + ' 标题=' + d4.title.slice(0, 40) + ' 头=' + d4.head.slice(0, 120));
    const oppBtns = visBtns('#sheetBody');
    out.push('[地图] 选址面板按钮: ' + JSON.stringify(oppBtns.slice(0, 30)));
    const cand = oppBtns.filter(t => VERB.test(t) && !SKIP.test(t)).slice(0, 4);
    for (const c of cand) await clickTest('[地图][选址]', c);
    closeSheet(); await sleep(400);
    const ms = [...document.querySelectorAll('.maplibregl-marker')];
    out.push('[地图] 图钉markers数量=' + ms.length + ' 示例=' + JSON.stringify(ms.slice(0, 4).map(m => (m.innerText || m.title || '').trim().slice(0, 20))));
    if (ms.length) {
      const e4 = snap();
      ms[0].click(); await sleep(1200);
      const f4 = snap();
      out.push('[地图] 点第1个图钉: 面板' + e4.on + '→' + f4.on + ' 标题=' + f4.title.slice(0, 40) + ' 头=' + f4.head.slice(0, 120));
      out.push('[地图] 图钉弹出按钮: ' + JSON.stringify(visBtns('#sheetBody').slice(0, 30)));
    }
    for (const [id, name] of [['#btnStep', '单步'], ['#btnSave', '保存'], ['#btnReport', '经营报告']]) {
      const g4 = snap();
      document.querySelector(id)?.click(); await sleep(900);
      const h4 = snap();
      out.push('[地图] 顶栏「' + name + '」: 现金' + g4.cash + '→' + h4.cash + ' 面板' + g4.on + '→' + h4.on + ' 标题=' + h4.title.slice(0, 30) + ' 提示=' + (h4.toast || '无') + ' 弹窗=' + (h4.modal ? h4.modal.slice(0, 60) : '无'));
      if (h4.on) { closeSheet(); await sleep(400); }
    }
  }

  if (kind === 'stores1') { nav('stores'); await sleep(1500); await tabInventory('门店管理'); }
  if (kind === 'stores2') {
    nav('stores'); await sleep(1500);
    const rows = [...document.querySelectorAll('#sheetBody .tabulator-row')];
    out.push('[门店详情] 表格行数=' + rows.length + ' 首行=' + (rows[0]?.innerText || '').slice(0, 100).replace(/\n/g, ' / '));
    if (rows.length) {
      const b4 = snap();
      rows[0].click(); await sleep(1500);
      const a4 = snap();
      out.push('[门店详情] 点首行: 标题 ' + b4.title + '→' + a4.title + ' 内容' + b4.len + '→' + a4.len + '字');
      out.push('[门店详情] 详情头500字: ' + txt('#sheetBody').slice(0, 500).replace(/\n/g, ' / '));
      const btns = visBtns('#sheetBody');
      out.push('[门店详情] 详情内按钮' + btns.length + '个: ' + JSON.stringify(btns));
      const cand = btns.filter(t => VERB.test(t) && !NAVLIKE.test(t) && !SKIP.test(t)).slice(0, 10);
      const rest = btns.filter(t => !VERB.test(t) && !NAVLIKE.test(t) && !SKIP.test(t));
      const pick = cand.length ? cand : rest.slice(0, 4);
      for (const c of pick) await clickTest('[门店详情]', c);
      const danger = btns.filter(t => SKIP.test(t));
      if (danger.length) out.push('[门店详情] 破坏性按钮（未点）: ' + JSON.stringify(danger));
    }
  }
  if (kind === 'delivery1') {
    nav('delivery'); await sleep(1500);
    const s0 = snap();
    out.push('## 配送 | 标题=' + s0.title + ' | 内容头=' + s0.head.slice(0, 120));
    const modBtns = visBtns('#sheetBody');
    out.push('[配送] 首页模块按钮: ' + JSON.stringify(modBtns));
    const tabs = [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean);
    out.push('[配送] 页签=' + JSON.stringify(tabs));
    // 逐个点模块按钮，记库存
    for (const m of modBtns.slice(0, 12)) {
      if (/^(返回|关闭|取消|导出)/.test(m)) continue;
      const ok = clickText(m, '#sheetBody'); if (!ok) continue; await sleep(1000);
      const s = snap();
      out.push('[配送][模块:' + m + '] 内容' + s.len + '字 按钮: ' + JSON.stringify(visBtns('#sheetBody').slice(0, 40)));
      out.push('[配送][模块:' + m + '] 内容头: ' + s.head.slice(0, 110));
      nav('delivery'); await sleep(1200);
    }
  }
  if (kind === 'delivery2') {
    nav('delivery'); await sleep(1500);
    const modBtns = visBtns('#sheetBody').filter(t => !/^(返回|关闭|取消|导出)/.test(t));
    for (const m of modBtns.slice(0, 10)) {
      if (!clickText(m, '#sheetBody')) continue; await sleep(1000);
      const s = snap();
      const btns = visBtns('#sheetBody');
      const cand = btns.filter(t => VERB.test(t) && !NAVLIKE.test(t) && !SKIP.test(t)).slice(0, 3);
      for (const c of cand) {
        await clickTest('[配送][' + m + ']', c);
        const s2 = snap();
        if (!s2.on || s2.title !== s.title) { nav('delivery'); await sleep(1200); clickText(m, '#sheetBody'); await sleep(900); }
      }
      nav('delivery'); await sleep(1000);
    }
  }
  if (kind === 'supply1') { nav('supply'); await sleep(1500); await tabInventory('供应链'); }
  if (kind === 'supply2') { nav('supply'); await sleep(1500); await tabClickTests('供应链', 3); }
  if (kind === 'immer1') {
    nav('stores'); await sleep(1500);
    const rows = [...document.querySelectorAll('#sheetBody .tabulator-row')];
    if (rows.length) {
      rows[0].click(); await sleep(1500);
      const body = txt('#sheetBody');
      out.push('[沉浸] 单店详情全文前1200字: ' + body.slice(0, 1200).replace(/\n/g, ' / '));
      out.push('[沉浸] 详情是否出现人称/请示词: 请示=' + (body.includes('请示') ? '有' : '无') + ' 汇报=' + (body.includes('汇报') ? '有' : '无') + ' 店长说=' + (body.includes('店长') ? '有' : '无') + ' “你”=' + (body.includes('你') ? '有' : '无') + ' 对话引号=' + (body.includes('“') ? '有' : '无'));
      out.push('[沉浸] 详情内头像img数=' + document.querySelectorAll('#sheetBody img').length);
    }
    nav('delivery'); await sleep(1500);
    const dBody = txt('#sheetBody');
    out.push('[沉浸] 配送中心首页前800字: ' + dBody.slice(0, 800).replace(/\n/g, ' / '));
    const orderBtn = visBtns('#sheetBody').find(t => t.includes('订单调度'));
    if (orderBtn) { clickText(orderBtn, '#sheetBody'); await sleep(1200); const oBody = txt('#sheetBody'); out.push('[沉浸] 订单调度页前800字: ' + oBody.slice(0, 800).replace(/\n/g, ' / ')); out.push('[沉浸] 订单页异常/人称词: 异常=' + (oBody.includes('异常') ? '有' : '无') + ' 投诉=' + (oBody.includes('投诉') ? '有' : '无') + ' 骑手名示例=' + (oBody.match(/[\u4e00-\u9fa5]{2,3}（骑手）|骑手[\u4e00-\u9fa5]{2,3}/g)?.slice(0, 3)?.join(',') || '无')); }
    nav('supply'); await sleep(1500);
    const sBody = txt('#sheetBody');
    out.push('[沉浸] 供应链首页前800字: ' + sBody.slice(0, 800).replace(/\n/g, ' / '));
    const tabs = [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean);
    out.push('[沉浸] 供应链页签=' + JSON.stringify(tabs));
    const fraudTab = tabs.find(t => /舞弊|供应商|谈判|采购/.test(t));
    if (fraudTab) { clickText(fraudTab, '#sheetTabs'); await sleep(1200); const fBody = txt('#sheetBody'); out.push('[沉浸] 供应链「' + fraudTab + '」前800字: ' + fBody.slice(0, 800).replace(/\n/g, ' / ')); }
  }
  return out.join('\n');
}

const browser = await chromium.launch({ headless: process.env.HEADFUL ? false : true, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', '--no-sandbox', '--window-size=1152,720'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 720 } });
const errs = [];
page.on('pageerror', e => { errs.push(e.message.slice(0, 200)); log('[PAGEERROR] ' + e.message.slice(0, 200)); });
page.on('console', m => { if (m.type() === 'error' && !/Cannot style non-existing layer/.test(m.text())) { errs.push(m.text().slice(0, 200)); log('[CONSOLE-ERR] ' + m.text().slice(0, 200)); } });
page.on('dialog', d => d.dismiss().catch(() => {}));
try {
  log('\n===== chunk ' + CHUNK + ' =====');
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(8000);
  if (!CHUNK.startsWith('map')) {
    await page.route('**://127.0.0.1:8897/**', route => route.abort());
    await page.route('**/*.pmtiles*', route => route.abort());
  }
  const result = await page.evaluate(chunkFn, CHUNK, { timeout: 240000 });
  log(result);
  if (errs.length) log('[chunk ' + CHUNK + '] 异常数=' + errs.length);
} catch (e) {
  log('[chunk ' + CHUNK + ' 异常] ' + e.message.slice(0, 300));
} finally {
  await browser.close().catch(() => {});
  log('[chunk ' + CHUNK + ' 完成]');
}
