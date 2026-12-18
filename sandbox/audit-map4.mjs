/* 审计第1路 v4：补测微块（地图城市/选址/图钉 + 门店详情全部按钮点测）
 * 用法：cd sandbox && HEADFUL=1 timeout 280 xvfb-run -a -s "-screen 0 1280x800x24" node audit-map4.mjs <chunk>
 * chunks: map2a map2b map2c stores3 ; 只审计不改代码 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const CHUNK = process.argv[2] || 'map2a';
const log = (s) => console.log(s);

async function chunkFn(kind) {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const out = [];
  const txt = (sel) => (document.querySelector(sel)?.innerText || '').trim();
  function snap() {
    const body = txt('#sheetBody');
    let h = 0; for (let i = 0; i < body.length; i++) h = (h * 31 + body.charCodeAt(i)) >>> 0;
    const toast = [...document.querySelectorAll('[class*=toast], [class*=Toast], #toast')].map(e => e.innerText.trim()).filter(Boolean).join('|').slice(0, 150);
    const modal = [...document.querySelectorAll('.modal, [class*=modal], [class*=dlg], [class*=popup]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 60 && r.height > 60 && getComputedStyle(e).display !== 'none'; }).map(e => (e.innerText || '').slice(0, 90).replace(/\n/g, ' / ')).join(' || ');
    return { cash: txt('#stCash'), title: txt('#sheetTitle'), on: !!document.querySelector('#sheetWrap')?.classList.contains('on'), len: body.length, hash: h, head: body.slice(0, 100).replace(/\n/g, ' / '), toast, modal };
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
  function storeFingerprint() {
    const body = txt('#sheetBody');
    const staff = (body.match(/在店员工\s*(\d+)\s*人/) || [])[1] || '?';
    const priceOn = ['降两档', '降一档', '平常价', '涨一档'].map(t => {
      const els = [...document.querySelectorAll('#sheetBody button')];
      const e = els.find(x => (x.textContent || '').trim() === t);
      return t + ':' + (e ? (e.className || '').toString().slice(0, 30) : '无');
    }).join(',');
    const around = (key, n) => { const i = body.indexOf(key); return i < 0 ? '无' : body.slice(Math.max(0, i - 10), i + (n || 80)).replace(/\n/g, ' / '); };
    return { staff, priceOn, bench: around('人手编制调整', 60), price: around('本店售价', 80), patrol: around('巡店', 100), deliv: around('本店配送工作台', 120) };
  }
  async function clickTest(area, label, fp) {
    const b = snap(); const fb = fp ? storeFingerprint() : null;
    if (!clickText(label, '#sheetBody')) { out.push(area + ' | ' + label + ' | 按钮已消失'); return; }
    await sleep(900);
    const a = snap(); const fa = fp ? storeFingerprint() : null;
    const d = [];
    if (b.cash !== a.cash) d.push('现金' + b.cash + '→' + a.cash);
    if (b.title !== a.title) d.push('标题→' + a.title.slice(0, 30));
    if (b.hash !== a.hash) d.push('内容变(' + b.len + '→' + a.len + '字)');
    if (b.on !== a.on) d.push('面板' + (a.on ? '打开' : '关闭'));
    if (a.toast && a.toast !== b.toast) d.push('提示:' + a.toast.slice(0, 90));
    if (a.modal && a.modal !== b.modal) d.push('弹窗:' + a.modal.slice(0, 100));
    if (fb && fa && JSON.stringify(fb) !== JSON.stringify(fa)) d.push('店内状态变:' + JSON.stringify(fa).slice(0, 200));
    if (!d.length) d.push('无任何变化');
    out.push(area + ' | ' + label + ' => ' + d.join(' ; '));
  }
  function hideMap() { const mc = document.querySelector('#crMap'); if (mc) mc.style.display = 'none'; }
  function closeSheet() { document.querySelector('#sheetWrap .close, [class*=sheetClose]')?.click(); }
  out.push('版本=' + (window.TWIN_GAME_VERSION || null) + ' 现金=' + txt('#stCash'));
  document.querySelector('#btnPause')?.click(); await sleep(300);

  if (kind === 'map2a') {
    hideMap();
    const b4 = snap();
    document.querySelector('#dmCityBtn')?.click(); await sleep(1200);
    const a4 = snap();
    out.push('[地图] 城市切换按钮: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 内容变=' + (b4.hash !== a4.hash) + ' 头=' + a4.head.slice(0, 100));
    out.push('[地图] 城市切换面板按钮: ' + JSON.stringify(visBtns('#sheetBody').slice(0, 20)));
    out.push('[地图] 城市切换面板全文头300: ' + txt('#sheetBody').slice(0, 300).replace(/\n/g, ' / '));
    const target = visBtns('#sheetBody').find(t => t.includes('上海'));
    if (target) { const bb = snap(); clickText(target, '#sheetBody'); await sleep(1500); const aa = snap(); out.push('[地图] 点「' + target + '」: 内容变=' + (bb.hash !== aa.hash) + ' 标题=' + aa.title.slice(0, 40) + ' 头=' + aa.head.slice(0, 110) + ' 顶栏城市钮=' + (document.querySelector('#dmCityBtn')?.textContent || '').trim()); }
    closeSheet(); await sleep(400);
    out.push('[地图] 更多城区按钮复查: ' + JSON.stringify([...document.querySelectorAll('button')].filter(x => x.textContent.includes('更多') && !x.closest('#sheetWrap')).map(x => x.textContent.trim())));
    const more = [...document.querySelectorAll('button')].find(x => x.textContent.trim().includes('更多') && !x.closest('#sheetWrap'));
    if (more) { more.click(); await sleep(900); const s = snap(); out.push('[地图] 点「更多」后: 面板on=' + s.on + ' 标题=' + s.title.slice(0, 30) + ' 头=' + s.head.slice(0, 100) + ' 下拉项=' + JSON.stringify([...document.querySelectorAll('[class*=drop], [class*=menu], [class*=pop]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 50 && r.height > 30; }).map(e => (e.innerText || '').slice(0, 80).replace(/\n/g, '/')).slice(0, 3))); }
  }
  if (kind === 'map2b') {
    hideMap();
    const b4 = snap();
    document.querySelector('#oppBtn')?.click(); await sleep(1200);
    const a4 = snap();
    out.push('[地图] 选址「立即查看」: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 头=' + a4.head.slice(0, 130));
    out.push('[地图] 选址面板全文头600: ' + txt('#sheetBody').slice(0, 600).replace(/\n/g, ' / '));
    const btns = visBtns('#sheetBody');
    out.push('[地图] 选址面板按钮: ' + JSON.stringify(btns.slice(0, 30)));
    for (const c of btns.filter(t => !/^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消|上一页|下一页|收起|展开)/.test(t) && !/删除|解雇|辞退|注销|关闭门店|清空|重置/.test(t)).slice(0, 5)) {
      await clickTest('[地图][选址]', c);
      const s2 = snap();
      if (!s2.on) { document.querySelector('#oppBtn')?.click(); await sleep(1000); }
    }
    closeSheet(); await sleep(400);
  }
  if (kind === 'map2c') {
    for (const name of ['立体建筑', '商圈热力', '交通流量', '外卖配送', '竞品', '候选铺位']) {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === name && !x.closest('#sheetWrap'));
      if (b && b.classList.contains('on')) b.click();
    }
    await sleep(600);
    const ms = [...document.querySelectorAll('.maplibregl-marker')];
    out.push('[地图] 图钉markers数量=' + ms.length + ' 示例=' + JSON.stringify(ms.slice(0, 6).map(m => ({ cls: (m.className || '').toString().slice(0, 40), txt: (m.innerText || m.title || '').trim().slice(0, 20) }))));
    if (ms.length) {
      const b4 = snap();
      ms[0].click(); await sleep(1500);
      const a4 = snap();
      out.push('[地图] 点第1个图钉: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 头=' + a4.head.slice(0, 130));
      out.push('[地图] 图钉弹出全文头500: ' + txt('#sheetBody').slice(0, 500).replace(/\n/g, ' / '));
      out.push('[地图] 图钉弹出按钮: ' + JSON.stringify(visBtns('#sheetBody').slice(0, 30)));
      for (const c of visBtns('#sheetBody').filter(t => !/^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消)/.test(t)).slice(0, 3)) await clickTest('[地图][图钉]', c);
      closeSheet(); await sleep(400);
    }
    for (const [id, name] of [['#btnStep', '单步'], ['#btnSave', '保存'], ['#btnReport', '经营报告']]) {
      const g4 = snap();
      document.querySelector(id)?.click(); await sleep(1000);
      const h4 = snap();
      out.push('[地图] 顶栏「' + name + '」: 现金' + g4.cash + '→' + h4.cash + ' 面板' + g4.on + '→' + h4.on + ' 标题=' + h4.title.slice(0, 30) + ' 提示=' + (h4.toast || '无') + ' 弹窗=' + (h4.modal ? h4.modal.slice(0, 70) : '无'));
      if (h4.on) { closeSheet(); await sleep(400); }
    }
  }
  if (kind === 'stores3') {
    hideMap();
    document.querySelector('#rail button[data-k="stores"]')?.click(); await sleep(1500);
    const totalBody = txt('#sheetBody');
    out.push('[门店总览] “共X家门店”行: ' + (totalBody.match(/共\s*\d+\s*家门店/g)?.join(',') || '未找到') + ' | 过滤器=' + (totalBody.match(/全部城市[\s\S]{0,60}/)?.[0]?.replace(/\n/g, '/') || ''));
    await clickTest('[门店总览]', '批量巡检');
    const sA = snap();
    if (!sA.on) { document.querySelector('#rail button[data-k="stores"]')?.click(); await sleep(1200); }
    await clickTest('[门店总览]', '一键续期证照');
    const rows = [...document.querySelectorAll('#sheetBody .tabulator-row')];
    out.push('[门店详情] 行数=' + rows.length);
    if (rows.length) {
      rows[0].click(); await sleep(1500);
      out.push('[门店详情] 指纹before: ' + JSON.stringify(storeFingerprint()));
      const btns = visBtns('#sheetBody');
      out.push('[门店详情] 按钮: ' + JSON.stringify(btns));
      for (const c of ['地图定位', '派巡店', '装修升级', '停业整顿', '-1 人', '+1 人', '降两档', '降一档', '平常价', '涨一档', '致歉补券']) {
        if (!btns.includes(c)) { out.push('[门店详情] | ' + c + ' | 本轮未见'); continue; }
        await clickTest('[门店详情]', c, true);
        const s2 = snap();
        if (!s2.on) { document.querySelector('#rail button[data-k="stores"]')?.click(); await sleep(1200); const r2 = [...document.querySelectorAll('#sheetBody .tabulator-row')]; if (r2.length) { r2[0].click(); await sleep(1200); } }
        else if (s2.title !== '门店管理') { document.querySelector('#rail button[data-k="stores"]')?.click(); await sleep(1200); const r2 = [...document.querySelectorAll('#sheetBody .tabulator-row')]; if (r2.length) { r2[0].click(); await sleep(1200); } }
      }
      out.push('[门店详情] 指纹after: ' + JSON.stringify(storeFingerprint()));
      out.push('[门店详情] 巡店段落: ' + txt('#sheetBody').slice(0, 0));
    }
  }

  async function auditWorkbench(deptName, area) {
    document.querySelector('#rail button[data-k="hq"]')?.click(); await sleep(2000);
    let rows = [];
    for (let i = 0; i < 60; i++) { rows = [...document.querySelectorAll('#deptTbl .tabulator-row')]; if (rows.length) break; await sleep(500); }
    out.push('[' + area + '] 总部总览行数=' + rows.length);
    const row = rows.find(r => (r.innerText || '').includes(deptName));
    if (!row) { out.push('[' + area + '] 未找到部门行「' + deptName + '」'); return; }
    row.click(); await sleep(1800);
    const s = snap();
    out.push('[' + area + '] 工作台标题=' + s.title + ' 内容' + s.len + '字 头=' + s.head.slice(0, 120));
    out.push('[' + area + '] 工作台页签=' + JSON.stringify([...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean)));
    const modBtns = visBtns('#sheetBody').slice(0, 40);
    out.push('[' + area + '] 工作台首页按钮: ' + JSON.stringify(modBtns));
    // 模块入口：取页签或首页按钮中非导航类的前 8 个
    const tabs = [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean);
    const entries = tabs.length ? tabs : modBtns.filter(t => !/^(返回|关闭|取消|导出|打印)/.test(t));
    for (const m of entries.slice(0, 8)) {
      const ok = clickText(m, tabs.length ? '#sheetTabs' : '#sheetBody');
      if (!ok) { out.push('[' + area + '][模块:' + m + '] 点不到'); continue; }
      await sleep(1000);
      const s2 = snap();
      const btns = visBtns('#sheetBody');
      out.push('[' + area + '][模块:' + m + '] 内容' + s2.len + '字 按钮' + btns.length + '个: ' + JSON.stringify(btns.slice(0, 40)));
      out.push('[' + area + '][模块:' + m + '] 内容头: ' + s2.head.slice(0, 110));
      const cand = btns.filter(t => /(采购|下单|派单|立案|调价|议价|谈判|签约|调度|补货|处理|审批|批准|驳回|确认|提交|指派|跟进|催办|处罚|约谈|招标|比价|退货|索赔|付款|开店|立项|考察|奖励|整改|招募|排班|调拨|上架|下架|核发|保存|应用|执行|开始|发起|新建|添加|创建|分配|转派|受理|结案|申诉|复核|催单|投诉|封存|召回|对账|结算|续约|解约|淘汰|评级)/.test(t) && !/^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消|上一页|下一页)/.test(t) && !/删除|解雇|辞退|注销|关闭门店|清空|重置/.test(t)).slice(0, 2);
      for (const c of cand) {
        await clickTest('[' + area + '][' + m + ']', c);
        const s3 = snap();
        if (!s3.on) { document.querySelector('#rail button[data-k="hq"]')?.click(); await sleep(1500); const r2 = [...document.querySelectorAll('#deptTbl .tabulator-row')]; const rw = r2.find(r => (r.innerText || '').includes(deptName)); if (rw) { rw.click(); await sleep(1500); } }
      }
    }
  }
  if (kind === 'delivery3') {
    hideMap();
    document.querySelector('#rail button[data-k="delivery"]')?.click(); await sleep(1500);
    const home = snap();
    out.push('[配送] 首页头: ' + home.head.slice(0, 130));
    // 来一单：点前记单数，点后看变化
    const countRe = /(\d+)\s*单/;
    const before = txt('#sheetBody');
    const bCount = (before.match(/今日配送[\s\S]{0,40}?(\d+)\s*单/) || [])[1] || '?';
    if (clickText('来一单外卖', '#sheetBody')) { await sleep(1200); const a1 = snap(); out.push('[配送] 点「来一单外卖」: 今日单数' + bCount + '→' + ((txt('#sheetBody').match(/今日配送[\s\S]{0,40}?(\d+)\s*单/) || [])[1] || '?') + ' 内容变=' + (home.hash !== a1.hash) + ' 提示=' + (a1.toast || '无') + ' 弹窗=' + (a1.modal ? a1.modal.slice(0, 70) : '无')); }
    if (clickText('来一单自提', '#sheetBody')) { await sleep(1200); const a2 = snap(); out.push('[配送] 点「来一单自提」: 内容变=' + (home.hash !== a2.hash) + ' 提示=' + (a2.toast || '无')); }
    const tabs = [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean);
    out.push('[配送] 页签=' + JSON.stringify(tabs));
    for (const tab of tabs) {
      if (!clickText(tab, '#sheetTabs')) continue; await sleep(1000);
      const s = snap();
      const btns = visBtns('#sheetBody');
      out.push('[配送][' + tab + '] 内容' + s.len + '字 按钮' + btns.length + '个: ' + JSON.stringify(btns.slice(0, 40)));
      out.push('[配送][' + tab + '] 内容头: ' + s.head.slice(0, 120));
      const cand = btns.filter(t => /(派单|指派|转派|调度|排班|催单|投诉|处理|结算|付款|对账|确认|提交|审批|跟进|申诉|复核|奖励|处罚)/.test(t) && !/^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消)/.test(t)).slice(0, 4);
      for (const c of cand) await clickTest('[配送][' + tab + ']', c);
    }
  }
  if (kind === 'delivery4') { hideMap(); await auditWorkbench('配送管理中心', '配送中心'); }
  if (kind === 'supply3') { hideMap(); await auditWorkbench('供应链中心', '供应链中心'); }

  if (kind === 'immer2') {
    hideMap();
    document.querySelector('#rail button[data-k="stores"]')?.click(); await sleep(2000);
    let rows = [];
    for (let i = 0; i < 40; i++) { rows = [...document.querySelectorAll('#sheetBody .tabulator-row')]; if (rows.length) break; await sleep(500); }
    out.push('[沉浸] 门店行数=' + rows.length);
    if (rows.length) {
      rows[0].click(); await sleep(1800);
      const body = txt('#sheetBody');
      out.push('[沉浸] 单店详情全文前1500字: ' + body.slice(0, 1500).replace(/\n/g, ' / '));
      out.push('[沉浸] 人称/请示词: 请示=' + (body.includes('请示') ? '有' : '无') + ' 汇报=' + (body.includes('汇报') ? '有' : '无') + ' “你”=' + (body.includes('你') ? '有' : '无') + ' 对话引号=' + (body.includes('“') ? '有' : '无') + ' 老板=' + (body.includes('老板') ? '有' : '无') + ' 视察=' + (body.includes('视察') ? '有' : '无') + ' 巡店=' + (body.includes('巡店') ? '有' : '无'));
      out.push('[沉浸] 详情内img数=' + document.querySelectorAll('#sheetBody img').length + ' 头像数=' + document.querySelectorAll('#sheetBody img[src*=portrait], #sheetBody [class*=avatar], #sheetBody [class*=portrait]').length);
      const i = body.indexOf('本店配送工作台');
      out.push('[沉浸] 本店配送工作台段落: ' + (i < 0 ? '无' : body.slice(i, i + 400).replace(/\n/g, ' / ')));
      const j = body.indexOf('最新评价');
      out.push('[沉浸] 最新评价段落: ' + (j < 0 ? '无' : body.slice(j, j + 350).replace(/\n/g, ' / ')));
    }
  }

  async function auditModules(deptName, area, mods) {
    const VERB2 = /(采购|下单|派单|立案|调价|议价|谈判|签约|调度|补货|处理|审批|批准|驳回|确认|提交|指派|跟进|催办|处罚|约谈|招标|比价|退货|索赔|付款|开店|立项|考察|奖励|整改|招募|排班|调拨|上架|下架|核发|保存|应用|执行|开始|发起|新建|添加|创建|分配|转派|受理|结案|申诉|复核|催单|投诉|封存|召回|对账|结算|续约|解约|淘汰|评级|派车|发车|盘点|报损|入库|出库|调价|选址|建设|扩建|招工)/;
    for (const m of mods) {
      document.querySelector('#rail button[data-k="hq"]')?.click(); await sleep(1500);
      let rows = [];
      for (let i = 0; i < 40; i++) { rows = [...document.querySelectorAll('#deptTbl .tabulator-row')]; if (rows.length) break; await sleep(500); }
      const row = rows.find(r => (r.innerText || '').includes(deptName));
      if (!row) { out.push('[' + area + '][模块:' + m + '] 未找到部门行'); continue; }
      row.click(); await sleep(1500);
      if (!clickText(m, '#sheetBody')) { out.push('[' + area + '][模块:' + m + '] 工作台首页无此按钮'); continue; }
      await sleep(1100);
      const s = snap();
      const btns = visBtns('#sheetBody');
      out.push('[' + area + '][模块:' + m + '] 内容' + s.len + '字 按钮' + btns.length + '个: ' + JSON.stringify(btns.slice(0, 40)));
      out.push('[' + area + '][模块:' + m + '] 内容头: ' + s.head.slice(0, 120));
      const cand = btns.filter(t => VERB2.test(t) && !/^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消|上一页|下一页|收起|展开)/.test(t) && !/删除|解雇|辞退|注销|关闭门店|清空|重置/.test(t)).slice(0, 2);
      for (const c of cand) {
        await clickTest('[' + area + '][' + m + ']', c);
        const s2 = snap();
        if (!s2.on) break;
      }
      const danger = btns.filter(t => /删除|解雇|辞退|注销|关闭门店|清空|重置/.test(t));
      if (danger.length) out.push('[' + area + '][模块:' + m + '] 破坏性按钮（未点）: ' + JSON.stringify(danger));
    }
  }
  if (kind === 'delivery5a') { hideMap(); await auditModules('配送管理中心', '配送中心', ['实时配送地图', '订单调度', '运力管理', '配送区域', '配送时效']); }
  if (kind === 'delivery5b') { hideMap(); await auditModules('配送管理中心', '配送中心', ['配送费用', '配送质量', '服务商管理', '数据分析', '平台运营']); }
  if (kind === 'supply4a') { hideMap(); await auditModules('供应链中心', '供应链中心', ['中央厨房', '采购舞弊监控', '供应商管理', '仓储与冷链']); }
  if (kind === 'supply4b') { hideMap(); await auditModules('供应链中心', '供应链中心', ['厂房与园区', '半成品目录', '冷链车队']); }

  if (kind === 'map2a2') {
    // 不隐藏地图、不拦截瓦片，干净重测城市切换
    const b4 = snap();
    document.querySelector('#dmCityBtn')?.click(); await sleep(1500);
    const a4 = snap();
    out.push('[地图] 城市切换按钮: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 内容变=' + (b4.hash !== a4.hash) + ' 头=' + a4.head.slice(0, 100));
    out.push('[地图] 城市切换面板按钮: ' + JSON.stringify(visBtns('#sheetBody').slice(0, 20)));
    out.push('[地图] 城市切换后面板外下拉: ' + JSON.stringify([...document.querySelectorAll('body > div, body [class*=drop], body [class*=menu]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 80 && r.height > 40 && getComputedStyle(e).display !== 'none' && !e.closest('#sheetWrap') && !e.closest('#rail'); }).map(e => (e.innerText || '').slice(0, 120).replace(/\n/g, '/')).slice(0, 4)));
    const target = visBtns('#sheetBody').find(t => t.includes('上海'));
    if (target) { const bb = snap(); clickText(target, '#sheetBody'); await sleep(1500); const aa = snap(); out.push('[地图] 点「' + target + '」: 内容变=' + (bb.hash !== aa.hash) + ' 标题=' + aa.title.slice(0, 40) + ' 头=' + aa.head.slice(0, 110) + ' 顶栏城市钮=' + (document.querySelector('#dmCityBtn')?.textContent || '').trim()); }
    else out.push('[地图] 面板内无上海选项；顶栏城市钮=' + (document.querySelector('#dmCityBtn')?.textContent || '').trim());
    closeSheet(); await sleep(400);
    const more = [...document.querySelectorAll('button')].find(x => x.textContent.trim().includes('更多') && !x.closest('#sheetWrap'));
    if (more) { more.click(); await sleep(1000); const s = snap(); out.push('[地图] 点「更多」后: 面板on=' + s.on + ' 标题=' + s.title.slice(0, 30) + ' 头=' + s.head.slice(0, 100)); out.push('[地图] 更多后面板外下拉: ' + JSON.stringify([...document.querySelectorAll('body [class*=drop], body [class*=menu], body [class*=list]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 80 && r.height > 40 && getComputedStyle(e).display !== 'none'; }).map(e => (e.innerText || '').slice(0, 100).replace(/\n/g, '/')).slice(0, 4))); }
  }
  if (kind === 'map2b2') {
    const b4 = snap();
    document.querySelector('#oppBtn')?.click(); await sleep(1500);
    const a4 = snap();
    out.push('[地图] 选址「立即查看」: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 头=' + a4.head.slice(0, 130));
    out.push('[地图] 选址面板全文头600: ' + txt('#sheetBody').slice(0, 600).replace(/\n/g, ' / '));
    const btns = visBtns('#sheetBody');
    out.push('[地图] 选址面板按钮: ' + JSON.stringify(btns.slice(0, 30)));
    for (const c of btns.filter(t => !/^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消|上一页|下一页|收起|展开)/.test(t) && !/删除|解雇|辞退|注销|关闭门店|清空|重置/.test(t)).slice(0, 5)) {
      await clickTest('[地图][选址]', c);
      const s2 = snap();
      if (!s2.on) { document.querySelector('#oppBtn')?.click(); await sleep(1200); }
    }
    closeSheet(); await sleep(400);
  }

  if (kind === 'map2d') {
    // 真实鼠标点图钉（不用 DOM click），验证图钉到底有没有反应
    const pins = await Promise.resolve(null);
    const info = (() => {
      const ms = [...document.querySelectorAll('.maplibregl-marker.cr-pin')];
      const vis = ms.map(m => { const r = m.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, txt: (m.innerText || '').trim().slice(0, 30).replace(/\n/g, '/') }; }).filter(p => p.w > 0 && p.h > 0 && p.x > 80 && p.x < 1152 && p.y > 60 && p.y < 720);
      return { total: ms.length, visN: vis.length, first: vis[0] || null };
    })();
    out.push('[地图] 店图钉总数=' + info.total + ' 视口内=' + info.visN + ' 首个=' + JSON.stringify(info.first));
    // 把坐标存在 window 上供 node 侧鼠标点击
    window.__pinXY = info.first ? [info.first.x, info.first.y] : null;
    return out.join('\n') + '\n__NEED_MOUSE__';
  }

  if (kind === 'map2e') {
    const menuState = () => { const m = document.querySelector('#dmCityMenu'); return m ? ('display=' + m.style.display + ' 按钮=' + JSON.stringify([...m.querySelectorAll('button')].map(b => b.textContent.trim()))) : '无#dmCityMenu'; };
    const tradeState = () => { const t = document.querySelector('#tradeCard'); return t ? ('display=' + (t.style.display || '默认') + ' 文本=' + (t.innerText || '').slice(0, 150).replace(/\n/g, ' / ')) : '无#tradeCard'; };
    out.push('[地图] 城市菜单初始: ' + menuState());
    out.push('[地图] 商圈卡片初始: ' + tradeState());
    document.querySelector('#dmCityBtn')?.click(); await sleep(1200);
    out.push('[地图] 点城市钮后菜单: ' + menuState());
    const shBtn = [...document.querySelectorAll('#dmCityMenu button')].find(b => b.textContent.includes('上海'));
    if (shBtn) {
      const b4 = snap();
      shBtn.click(); await sleep(2000);
      const a4 = snap();
      out.push('[地图] 点菜单「上海」: 顶栏钮=' + (document.querySelector('#dmCityBtn')?.textContent || '').trim() + ' 菜单=' + menuState().slice(0, 80) + ' 商圈卡=' + tradeState().slice(0, 120) + ' 内容变=' + (b4.hash !== a4.hash));
      document.querySelector('#dmCityBtn')?.click(); await sleep(800);
      const gzBtn = [...document.querySelectorAll('#dmCityMenu button')].find(b => b.textContent.includes('广州'));
      if (gzBtn) { gzBtn.click(); await sleep(1500); out.push('[地图] 切回广州: 顶栏钮=' + (document.querySelector('#dmCityBtn')?.textContent || '').trim()); }
    } else out.push('[地图] 菜单里无上海选项');
    const t0 = tradeState();
    document.querySelector('#oppBtn')?.click(); await sleep(1500);
    out.push('[地图] 点选址「立即查看」: 商圈卡变化=' + (t0 !== tradeState()) + ' 卡片now=' + tradeState().slice(0, 160));
    const t1 = tradeState();
    const more = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '更多 ▾' && !x.closest('#sheetWrap'));
    if (more) { more.click(); await sleep(1200); out.push('[地图] 点城区「更多 ▾」: 面板on=' + snap().on + ' 商圈卡变化=' + (t1 !== tradeState()) + ' 卡片=' + tradeState().slice(0, 120)); }
    const dl = document.querySelector('#dmLayerBtn');
    if (dl) { const c0 = dl.className; dl.click(); await sleep(700); out.push('[地图] 顶栏「配送」图层钮: class ' + c0 + ' → ' + dl.className); dl.click(); await sleep(500); }
    else out.push('[地图] 无#dmLayerBtn');
  }

  if (kind === 'map2f') {
    // 图钉卡片正确测法：看 #crSheet（地图侧信息卡），不是 #sheetBody
    const sheetInfo = () => { const s = document.querySelector('#crSheet'); if (!s) return '无#crSheet'; return 'on=' + s.classList.contains('on') + ' 按钮=' + JSON.stringify([...s.querySelectorAll('button')].map(b => b.textContent.trim())) + ' 文本头=' + (s.innerText || '').slice(0, 300).replace(/\n/g, ' / '); };
    const pinPoint = (sel) => {
      const els = [...document.querySelectorAll(sel)];
      for (const el of els) { const dot = el.querySelector('.dot') || el; const r = dot.getBoundingClientRect(); if (r.width > 0 && r.x > 60 && r.x < 1152 && r.y > 60 && r.y < 720) return { x: r.x + r.width / 2, y: r.y + r.height / 2, txt: (el.innerText || '').trim().slice(0, 30).replace(/\n/g, '/'), el }; }
      return null;
    };
    out.push('[地图] 图钉卡初始: ' + sheetInfo().slice(0, 120));
    const storePin = pinPoint('.maplibregl-marker.cr-pin:not(.rival):not(.cand)');
    out.push('[地图] 店图钉定位: ' + JSON.stringify(storePin ? { x: Math.round(storePin.x), y: Math.round(storePin.y), txt: storePin.txt } : null));
    if (storePin) {
      storePin.el.click(); await sleep(1500);
      out.push('[地图] DOM点店图钉后卡片: ' + sheetInfo());
      const msg0 = document.querySelector('#crActMsg')?.textContent || '';
      const insp = document.querySelector('#crInspect');
      if (insp) { insp.click(); await sleep(900); out.push('[地图] 卡片点「派巡店」: 提示=' + (document.querySelector('#crActMsg')?.textContent || '无') + ' 卡片头=' + (document.querySelector('#crSheet')?.innerText || '').slice(0, 150).replace(/\n/g, ' / ')); }
      const go = document.querySelector('#crGoDetail');
      if (go) { go.click(); await sleep(1500); const s = snap(); out.push('[地图] 卡片点「单店详情 →」: 面板on=' + s.on + ' 标题=' + s.title.slice(0, 30) + ' 内容' + s.len + '字 头=' + s.head.slice(0, 100)); }
    }
    const rivalPin = pinPoint('.maplibregl-marker.cr-pin.rival');
    out.push('[地图] 竞品图钉定位: ' + JSON.stringify(rivalPin ? { x: Math.round(rivalPin.x), y: Math.round(rivalPin.y), txt: rivalPin.txt } : null));
    if (rivalPin) { rivalPin.el.click(); await sleep(1500); out.push('[地图] DOM点竞品图钉后卡片: ' + sheetInfo()); }
    const candPin = pinPoint('.maplibregl-marker.cr-pin.cand');
    out.push('[地图] 候选铺位图钉定位: ' + JSON.stringify(candPin ? { x: Math.round(candPin.x), y: Math.round(candPin.y), txt: candPin.txt } : null));
    if (candPin) { candPin.el.click(); await sleep(1500); out.push('[地图] DOM点候选铺位图钉后卡片: ' + sheetInfo()); }
  }

  async function auditModVerbs(deptName, area, mods, navNames) {
    const NAVSET = new Set(['← 返回总部总览', '部门工作台', '组织架构', '招聘配置', '部门预算', '项目管理', '审批管理', '培训管理', '部门档案', '人员编制', '岗位管理', '工资预算', '绩效考核', '任务管理', '会议管理', '工作报告', '部门设置', ...navNames]);
    for (const m of mods) {
      document.querySelector('#rail button[data-k="hq"]')?.click(); await sleep(1500);
      let rows = [];
      for (let i = 0; i < 40; i++) { rows = [...document.querySelectorAll('#deptTbl .tabulator-row')]; if (rows.length) break; await sleep(500); }
      const row = rows.find(r => (r.innerText || '').includes(deptName));
      if (!row) { out.push('[' + area + '][模块:' + m + '] 未找到部门行'); continue; }
      row.click(); await sleep(1500);
      if (!clickText(m, '#sheetBody')) { out.push('[' + area + '][模块:' + m + '] 工作台首页无此按钮'); continue; }
      await sleep(1100);
      const s = snap();
      const btns = visBtns('#sheetBody');
      const own = btns.filter(t => !NAVSET.has(t));
      const body = txt('#sheetBody');
      const bodyMid = body.slice(200, 1000).replace(/\n/g, ' / ');
      out.push('[' + area + '][模块:' + m + '] 内容' + s.len + '字 模块自有按钮: ' + JSON.stringify(own) + ' | 正文(200-1000字): ' + bodyMid.slice(0, 700));
      for (const c of [...new Set(own)].filter(t => !/删除|解雇|辞退|注销|关闭门店|清空|重置/.test(t)).slice(0, 3)) {
        await clickTest('[' + area + '][' + m + ']', c);
        const s2 = snap();
        if (!s2.on) break;
        // 点后若跳到别的模块/页，回到本模块
        if (s2.title !== s.title) { document.querySelector('#rail button[data-k="hq"]')?.click(); await sleep(1300); const r2 = [...document.querySelectorAll('#deptTbl .tabulator-row')]; const rw = r2.find(r => (r.innerText || '').includes(deptName)); if (rw) { rw.click(); await sleep(1300); clickText(m, '#sheetBody'); await sleep(900); } }
      }
    }
  }
  if (kind === 'modverbs-dlv') { hideMap(); await auditModVerbs('配送管理中心', '配送中心', ['实时配送地图', '订单调度', '运力管理', '配送区域', '配送时效', '配送费用', '配送质量', '服务商管理', '数据分析', '平台运营'], ['实时配送地图', '订单调度', '运力管理', '配送区域', '配送时效', '配送费用', '配送质量', '服务商管理', '数据分析', '平台运营']); }
  if (kind === 'modverbs-sup') { hideMap(); await auditModVerbs('供应链中心', '供应链中心', ['中央厨房', '采购舞弊监控', '供应商管理', '仓储与冷链', '厂房与园区', '半成品目录', '冷链车队'], ['中央厨房', '采购舞弊监控', '供应商管理', '仓储与冷链', '厂房与园区', '半成品目录', '冷链车队']); }

  if (kind === 'map2g') {
    const sheetInfo = () => { const s = document.querySelector('#crSheet'); if (!s) return '无#crSheet'; return 'on=' + s.classList.contains('on') + ' 按钮=' + JSON.stringify([...s.querySelectorAll('button')].map(b => b.textContent.trim())) + ' 文本=' + (s.innerText || '').slice(0, 260).replace(/\n/g, ' / '); };
    const pinPoint = (sel) => {
      const els = [...document.querySelectorAll(sel)];
      for (const el of els) { const dot = el.querySelector('.dot') || el; const r = dot.getBoundingClientRect(); if (r.width > 0 && r.x > 60 && r.x < 1152 && r.y > 60 && r.y < 720) return { x: r.x + r.width / 2, y: r.y + r.height / 2, txt: (el.innerText || '').trim().slice(0, 30).replace(/\n/g, '/'), el }; }
      return null;
    };
    // 候选铺位 → 去选址立项
    const cand = pinPoint('.maplibregl-marker.cr-pin.cand');
    out.push('[地图] 候选铺位定位: ' + JSON.stringify(cand ? { x: Math.round(cand.x), y: Math.round(cand.y), txt: cand.txt } : null));
    if (cand) {
      cand.el.click(); await sleep(1500);
      out.push('[地图] 点候选铺位后卡片: ' + sheetInfo());
      const go = [...document.querySelectorAll('#crSheet button')].find(b => b.textContent.includes('去选址立项'));
      if (go) {
        const b4 = snap();
        go.click(); await sleep(1800);
        const a4 = snap();
        out.push('[地图] 点「去选址立项 →」: 面板' + b4.on + '→' + a4.on + ' 标题=' + a4.title.slice(0, 40) + ' 内容' + b4.len + '→' + a4.len + '字 头=' + a4.head.slice(0, 130));
        out.push('[地图] 立项后面板全文头500: ' + txt('#sheetBody').slice(0, 500).replace(/\n/g, ' / '));
        out.push('[地图] 立项后面板按钮: ' + JSON.stringify(visBtns('#sheetBody').slice(0, 25)));
        out.push('[地图] 立项后地图卡: ' + sheetInfo().slice(0, 200));
      } else out.push('[地图] 卡片内无「去选址立项」按钮');
    }
    // 店图钉卡片派巡店复核：记健康度前后
    const sp = pinPoint('.maplibregl-marker.cr-pin:not(.rival):not(.cand)');
    if (sp) {
      sp.el.click(); await sleep(1500);
      const h0 = (document.querySelector('#crSheet')?.innerText || '').match(/健康度[^\d]*(\d+)/)?.[1] || '?';
      const insp = document.querySelector('#crInspect');
      out.push('[地图] 复核派巡店：卡片健康度before=' + h0 + ' 按钮在=' + !!insp);
      if (insp) { insp.click(); await sleep(1500); const h1 = (document.querySelector('#crSheet')?.innerText || '').match(/健康度[^\d]*(\d+)/)?.[1] || '?'; out.push('[地图] 复核派巡店后：健康度=' + h1 + ' 提示语=' + (document.querySelector('#crActMsg')?.textContent || '无')); }
    }
  }

  if (kind === 'modverbs-key') {
    hideMap();
    await auditModVerbs('配送管理中心', '配送中心', ['服务商管理', '配送区域', '平台运营'], ['实时配送地图', '订单调度', '运力管理', '配送区域', '配送时效', '配送费用', '配送质量', '服务商管理', '数据分析', '平台运营']);
  }
  return out.join('\n');
}

const browser = await chromium.launch({ headless: process.env.HEADFUL ? false : true, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', '--no-sandbox', '--window-size=1152,720'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 720 } });
const errs = [];
page.on('pageerror', e => { errs.push(e.message.slice(0, 200)); log('[PAGEERROR] ' + e.message.slice(0, 200)); });
page.on('console', m => { if (m.type() === 'error' && !/Cannot style non-existing layer/.test(m.text()) && !/404/.test(m.text())) { errs.push(m.text().slice(0, 200)); log('[CONSOLE-ERR] ' + m.text().slice(0, 200)); } });
page.on('dialog', d => d.dismiss().catch(() => {}));
try {
  log('\n===== chunk ' + CHUNK + ' =====');
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(8000);
  if (CHUNK === 'map2a' || CHUNK === 'map2b') {
    await page.route('**://127.0.0.1:8897/**', route => route.abort());
    await page.route('**/*.pmtiles*', route => route.abort());
  }
  let result = await page.evaluate(chunkFn, CHUNK, { timeout: 240000 });
  log(result);
  if (CHUNK === 'map2d' && result.includes('__NEED_MOUSE__')) {
    const xy = await page.evaluate(() => window.__pinXY);
    log('[地图] 鼠标点击坐标=' + JSON.stringify(xy));
    if (xy) {
      await page.mouse.click(xy[0], xy[1]);
      await page.waitForTimeout(1500);
      const after = await page.evaluate(() => {
        const body = (document.querySelector('#sheetBody')?.innerText || '').trim();
        const pop = [...document.querySelectorAll('.maplibregl-popup, [class*=popup]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 20; }).map(e => (e.innerText || '').slice(0, 150).replace(/\n/g, ' / ')).join(' || ');
        return '面板on=' + (document.querySelector('#sheetWrap')?.classList.contains('on')) + ' 标题=' + (document.querySelector('#sheetTitle')?.textContent || '') + ' 头=' + body.slice(0, 130).replace(/\n/g, ' / ') + ' 弹窗=' + (pop || '无') + ' 弹窗按钮=' + JSON.stringify([...document.querySelectorAll('.maplibregl-popup button')].map(b => b.textContent.trim()));
      });
      log('[地图] 真实鼠标点图钉后: ' + after);
    }
  }
  if (errs.length) log('[chunk ' + CHUNK + '] 异常数=' + errs.length);
} catch (e) {
  log('[chunk ' + CHUNK + ' 异常] ' + e.message.slice(0, 300));
} finally {
  await browser.close().catch(() => {});
  log('[chunk ' + CHUNK + ' 完成]');
}
