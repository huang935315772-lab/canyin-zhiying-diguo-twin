/* 审计第1路：地图+门店+配送+供应链 —— 动词盘点 + 点测（只审计不改代码）
 * 用法：cd sandbox && node audit-map1.mjs ; 进度实时写 /tmp/audit1.log */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const LOG = '/tmp/audit1.log';
fs.writeFileSync(LOG, '');
const log = (s) => { fs.appendFileSync(LOG, s + '\n'); console.log(s); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => { errs.push(e.message.slice(0, 200)); log('[PAGEERROR] ' + e.message.slice(0, 200)); });
page.on('console', m => { if (m.type() === 'error' && !/Cannot style non-existing layer/.test(m.text())) { errs.push(m.text().slice(0, 200)); log('[CONSOLE-ERR] ' + m.text().slice(0, 200)); } });

// ---- helpers (all evaluate in page) ----
async function snap() {
  return await page.evaluate(() => {
    const txt = (sel) => (document.querySelector(sel)?.innerText || '').trim();
    const toast = [...document.querySelectorAll('[class*=toast], [class*=Toast], #toast, [class*=tip]')].map(e => e.innerText.trim()).filter(Boolean).join('|').slice(0, 200);
    const modal = [...document.querySelectorAll('.modal, [class*=modal], [class*=dlg], [class*=popup], [class*=pop]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 50 && r.height > 50 && getComputedStyle(e).display !== 'none'; }).map(e => (e.className || '').toString().slice(0, 40) + ':' + (e.innerText || '').slice(0, 60)).join(' || ');
    const body = txt('#sheetBody');
    let h = 0; for (let i = 0; i < body.length; i++) h = (h * 31 + body.charCodeAt(i)) >>> 0;
    return { cash: txt('#stCash'), title: txt('#sheetTitle'), sub: txt('#sheetSub'), sheetOn: !!document.querySelector('#sheetWrap')?.classList.contains('on'), bodyLen: body.length, bodyHash: h, bodyHead: body.slice(0, 120).replace(/\n/g, ' / '), toast, modal };
  });
}
async function tabs() {
  return await page.evaluate(() => [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).filter(Boolean));
}
async function sheetButtons(max = 60) {
  return await page.evaluate((max) => {
    const els = [...document.querySelectorAll('#sheetBody button, #sheetBody input[type=button], #sheetBody input[type=submit], #sheetBody select, #sheetBody a')];
    return els.slice(0, max).map((e, i) => {
      const r = e.getBoundingClientRect();
      return { i, tag: e.tagName, txt: (e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 40), vis: r.width > 0 && r.height > 0, cls: (e.className || '').toString().slice(0, 30) };
    });
  }, max);
}
async function nav(k) {
  await page.evaluate((k) => { document.querySelector(`#rail button[data-k="${k}"]`)?.click(); }, k);
  await sleep(1800);
}
async function clickTab(label) {
  const ok = await page.evaluate((label) => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === label || x.textContent.trim().includes(label));
    if (!b) return false; b.click(); return true;
  }, label);
  await sleep(1200);
  return ok;
}
// click-test one button inside #sheetBody by index; returns diff summary
async function clickTest(area, label, idx) {
  const before = await snap();
  const clicked = await page.evaluate((idx) => {
    const els = [...document.querySelectorAll('#sheetBody button')];
    const e = els[idx]; if (!e) return 'no-el';
    e.scrollIntoView({ block: 'center' }); e.click(); return 'clicked:' + (e.textContent || '').trim().slice(0, 30);
  }, idx);
  await sleep(900);
  const after = await snap();
  const diffs = [];
  if (before.cash !== after.cash) diffs.push(`现金 ${before.cash}→${after.cash}`);
  if (before.title !== after.title) diffs.push(`标题变:${after.title.slice(0, 30)}`);
  if (before.bodyHash !== after.bodyHash) diffs.push(`内容变(${before.bodyLen}→${after.bodyLen}字)`);
  if (before.sheetOn !== after.sheetOn) diffs.push(`面板${after.sheetOn ? '打开' : '关闭'}`);
  if (after.toast && after.toast !== before.toast) diffs.push(`提示:${after.toast.slice(0, 80)}`);
  if (after.modal && after.modal !== before.modal) diffs.push(`弹窗:${after.modal.slice(0, 100)}`);
  if (!diffs.length) diffs.push('无任何变化');
  log(`  [点测] ${area} | ${label} | ${clicked} => ${diffs.join(' ; ')}`);
  return { label, clicked, diffs: diffs.join(' ; ') };
}
const SKIP_CLICK = /删除|解雇|辞退|注销|关闭门店|清空|重置/;
const NAV_LIKE = /^(查看|详情|进入|打开|更多|全部|导出|打印|返回|关闭|取消|上一页|下一页)/;

try {
  log('[0] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await sleep(12000);
  const ver = await page.evaluate(() => ({ ver: window.TWIN_GAME_VERSION || null, title: document.title, cash: document.querySelector('#stCash')?.textContent, gameKeys: window.GAME ? Object.keys(window.GAME) : null }));
  log('[0] 版本=' + JSON.stringify(ver));

  // ============ 1. 地图 ============
  log('\n===== 1. 城市地图 =====');
  const mapBtns = await page.evaluate(() => {
    const pick = (sel) => [...document.querySelectorAll(sel)].map(e => ({ txt: (e.textContent || '').trim().slice(0, 24), on: e.classList.contains('on'), id: e.id || '' }));
    return { layers: pick('#mapLayers button, [class*=layer] button').slice(0, 20), districts: pick('[class*=dist] button').slice(0, 12) };
  });
  log('[地图] 图层/城区候选: ' + JSON.stringify(mapBtns));
  // 图层开关逐个点
  const layerNames = ['立体建筑', '商圈热力', '交通流量', '外卖配送', '竞品', '候选铺位', '公交', '视角复位'];
  for (const name of layerNames) {
    const r = await page.evaluate((name) => {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === name && !x.closest('#sheetWrap'));
      if (!b) return '未找到';
      const before = b.classList.contains('on'); b.click();
      return `点击前on=${before} 点击后on=${b.classList.contains('on')}`;
    }, name);
    await sleep(600);
    log(`[地图] 图层「${name}」: ${r}`);
  }
  // 城区切换
  for (const name of ['天河区', '越秀区', '海珠区', '白云区', '更多 ▾']) {
    const r = await page.evaluate((name) => {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === name && !x.closest('#sheetWrap'));
      if (!b) return '未找到';
      b.click(); return `点击后on=${b.classList.contains('on')}`;
    }, name);
    await sleep(700);
    const s = await snap();
    log(`[地图] 城区「${name}」: ${r} | 面板on=${s.sheetOn} 标题=${s.title.slice(0, 30)}`);
    if (name === '更多 ▾') { // 可能弹出更多城区列表，记录可见文本
      const extra = await page.evaluate(() => document.body.innerText.match(/番禺区|黄埔区|南沙区|花都区|增城区|从化区|荔湾区/g)?.join(',') || '无');
      log(`[地图] 更多城区展开后可见: ${extra}`);
      await page.keyboard.press('Escape'); await sleep(400);
    }
  }
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '全市' && !x.closest('#sheetWrap')); b?.click(); });
  await sleep(600);
  // 城市切换按钮
  {
    const b4 = await snap();
    await page.evaluate(() => document.querySelector('#dmCityBtn')?.click());
    await sleep(1000);
    const a4 = await snap();
    const cities = await page.evaluate(() => { const t = document.body.innerText; return ['上海', '北京', '深圳', '杭州', '成都'].map(c => c + ':' + (t.includes(c) ? '见' : '无')).join(' '); });
    log(`[地图] 城市切换按钮: 面板${b4.sheetOn}→${a4.sheetOn} 标题:${a4.title.slice(0, 40)} 内容变:${b4.bodyHash !== a4.bodyHash} | ${cities}`);
    await page.keyboard.press('Escape'); await sleep(400);
  }
  // 选址机会按钮
  {
    const b4 = await snap();
    await page.evaluate(() => document.querySelector('#oppBtn')?.click());
    await sleep(1200);
    const a4 = await snap();
    log(`[地图] 选址机会「立即查看」: 面板${b4.sheetOn}→${a4.sheetOn} 标题:${a4.title.slice(0, 40)} 内容:${a4.bodyHead.slice(0, 100)}`);
    await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetBody button')].find(x => /开店|立项|选址|签约|考察/.test(x.textContent)); if (b) log2(b); function log2() {} });
    const oppBtns = await sheetButtons(40);
    log('[地图] 选址面板内按钮: ' + JSON.stringify(oppBtns.filter(b => b.vis).map(b => b.txt)));
    await page.evaluate(() => document.querySelector('#sheetWrap .close, [class*=sheetClose]')?.click());
    await sleep(500);
  }
  // 门店图钉：找地图 marker
  {
    const markers = await page.evaluate(() => {
      const ms = [...document.querySelectorAll('.maplibregl-marker, [class*=marker], [class*=store-pin], [class*=pin]')];
      return { n: ms.length, sample: ms.slice(0, 8).map(m => ({ cls: (m.className || '').toString().slice(0, 40), txt: (m.innerText || m.title || '').trim().slice(0, 20) })) };
    });
    log('[地图] 图钉markers: ' + JSON.stringify(markers));
    // 真实鼠标点第一个 marker 中心
    const box = await page.evaluate(() => {
      const m = document.querySelector('.maplibregl-marker');
      if (!m) return null; const r = m.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    if (box) {
      const b4 = await snap();
      await page.mouse.click(box.x, box.y);
      await sleep(1200);
      const a4 = await snap();
      log(`[地图] 真实点击图钉(${Math.round(box.x)},${Math.round(box.y)}): 面板${b4.sheetOn}→${a4.sheetOn} 标题:${a4.title.slice(0, 40)} 内容:${a4.bodyHead.slice(0, 100)}`);
    } else log('[地图] 未找到 .maplibregl-marker，图钉可能画在 canvas 上');
  }
  // 顶栏操作
  for (const [id, name] of [['#btnPause', '暂停'], ['#btnStep', '单步'], ['#btnSave', '保存'], ['#btnReport', '经营报告']]) {
    const b4 = await snap();
    await page.evaluate((id) => document.querySelector(id)?.click(), id);
    await sleep(900);
    const a4 = await snap();
    log(`[地图] 顶栏「${name}」: 现金${b4.cash}→${a4.cash} 面板${b4.sheetOn}→${a4.sheetOn} 标题:${a4.title.slice(0, 30)} 提示:${a4.toast || '无'} 弹窗:${a4.modal ? a4.modal.slice(0, 60) : '无'}`);
  }

  // ============ 2/3/4 通用：导航→页签清单→每页签按钮清单→动作按钮点测 ============
  async function auditNav(navKey, areaName) {
    log(`\n===== ${areaName} =====`);
    await nav(navKey);
    const t0 = await snap();
    log(`[${areaName}] 面板标题=${t0.title} 副标题=${t0.sub} 页签=${JSON.stringify(await tabs())}`);
    const tabList = await tabs();
    // 无页签时也测当前页
    const tabsToTest = tabList.length ? tabList : ['(当前页)'];
    for (const tab of tabsToTest) {
      if (tab !== '(当前页)') { const ok = await clickTab(tab); if (!ok) { log(`[${areaName}] 页签「${tab}」点不到`); continue; } }
      const s = await snap();
      const btns = await sheetButtons(80);
      const visBtns = btns.filter(b => b.vis);
      log(`[${areaName}][${tab}] 内容${s.bodyLen}字 按钮${visBtns.length}个: ${JSON.stringify(visBtns.map(b => b.txt))}`);
      // 点测：跳过页签/关闭类，跳过破坏性，优先动作类，每页签最多点 10 个
      const cand = visBtns.filter(b => !NAV_LIKE.test(b.txt) && !SKIP_CLICK.test(b.txt));
      const toClick = cand.slice(0, 10);
      for (const c of toClick) {
        // 重新取索引（内容可能已变）：按文本找当前索引
        const idx = await page.evaluate((txt) => {
          const els = [...document.querySelectorAll('#sheetBody button')];
          return els.findIndex(e => (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) === txt);
        }, c.txt);
        if (idx < 0) { log(`  [点测] ${areaName}[${tab}] | ${c.txt} | 按钮已消失，跳过`); continue; }
        await clickTest(`${areaName}[${tab}]`, c.txt, idx);
        // 点测后若面板关了/跳页了，回到本页签
        const s2 = await snap();
        if (!s2.sheetOn || s2.title !== s.title) {
          await nav(navKey); if (tab !== '(当前页)') await clickTab(tab);
        }
      }
      // 破坏性按钮只登记
      const danger = visBtns.filter(b => SKIP_CLICK.test(b.txt));
      if (danger.length) log(`[${areaName}][${tab}] 破坏性按钮（未点，只登记）: ${JSON.stringify(danger.map(b => b.txt))}`);
    }
  }

  await auditNav('stores', '门店管理');
  // 门店详情：点第一行/第一家店
  log('\n===== 门店详情（单店） =====');
  await nav('stores');
  await sleep(1000);
  const rowInfo = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#sheetBody .tabulator-row, #sheetBody tr, #sheetBody [class*=store-card], #sheetBody [class*=card]')];
    return { n: rows.length, first: rows[0]?.innerText?.slice(0, 80).replace(/\n/g, ' / ') || '' };
  });
  log('[门店详情] 行/卡片: ' + JSON.stringify(rowInfo));
  {
    const b4 = await snap();
    await page.evaluate(() => { const r = document.querySelector('#sheetBody .tabulator-row, #sheetBody tr'); r?.click(); });
    await sleep(1500);
    const a4 = await snap();
    log(`[门店详情] 点首行: 标题 ${b4.title}→${a4.title} 内容${b4.bodyLen}→${a4.bodyLen}字 头:${a4.bodyHead.slice(0, 120)}`);
    const btns = await sheetButtons(80);
    const visBtns = btns.filter(b => b.vis);
    log(`[门店详情] 详情内按钮${visBtns.length}个: ${JSON.stringify(visBtns.map(b => b.txt))}`);
    const cand = visBtns.filter(b => !NAV_LIKE.test(b.txt) && !SKIP_CLICK.test(b.txt)).slice(0, 12);
    for (const c of cand) {
      const idx = await page.evaluate((txt) => [...document.querySelectorAll('#sheetBody button')].findIndex(e => (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) === txt), c.txt);
      if (idx < 0) continue;
      await clickTest('门店详情', c.txt, idx);
    }
    const danger = visBtns.filter(b => SKIP_CLICK.test(b.txt));
    if (danger.length) log(`[门店详情] 破坏性按钮（未点）: ${JSON.stringify(danger.map(b => b.txt))}`);
  }

  await auditNav('delivery', '配送');
  await auditNav('supply', '供应链');

  log('\n[汇总] pageerror/console-error 总数=' + errs.length);
  if (errs.length) errs.slice(0, 10).forEach(e => log('  ERR: ' + e));
} catch (e) {
  log('[异常] ' + e.message.slice(0, 500) + '\n' + (e.stack || '').slice(0, 500));
} finally {
  await browser.close();
  log('[完成]');
}
