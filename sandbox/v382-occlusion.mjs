/* v3.82 UI 遮挡审计：左导航全部页面 × 1280/1440/1920 三档
 * 检测：①横溢（页面级未裁切元素 + 内部横滚容器）②elementFromPoint 抽样遮挡
 *       （标题/按钮/输入框/表头，中心+四分点；含 scrollIntoView 后被粘性条盖住）
 *       ③半切行（滚动区上下沿半切 + overflow:hidden 文本截断）
 * 截图：~/workspace/v382-ui-<页key>-<宽>.png（animations disabled，超时走 CDP）
 * 只读审计：不改游戏源码；页面内仅注入关动画样式与点暂停。
 */
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/home/hatch/workspace/twin-repo';
const OUT = '/home/hatch/workspace';
const WIDTHS = [
  { w: 1280, h: 800 },
  { w: 1440, h: 900 },
  { w: 1920, h: 1080 },
];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.pmtiles': 'application/octet-stream' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/twin.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PAGE_URL = `http://127.0.0.1:${server.address().port}/twin.html`;
console.log('URL', PAGE_URL);

/* ---------- 页面内检测（自包含，Playwright 序列化传入） ---------- */
function detectInPage() {
  const vw = innerWidth, vh = innerHeight;
  const desc = el => {
    if (!el || !el.tagName) return String(el);
    const cls = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.');
    const txt = (el.innerText || el.value || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 36);
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (cls ? '.' + cls : '') + (txt ? '「' + txt + '」' : '');
  };
  const rectOf = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
  const visible = el => {
    const r = el.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.02;
  };
  const inView = r => r.right > 0 && r.bottom > 0 && r.x < vw && r.y < vh;
  const clippedByAncestor = el => {
    let a = el.parentElement;
    while (a && a !== document.body) {
      const cs = getComputedStyle(a);
      if (['auto', 'scroll', 'hidden', 'clip'].includes(cs.overflowX)) {
        const ar = a.getBoundingClientRect();
        if (ar.right <= vw + 1 && ar.x >= -1) return desc(a);
      }
      a = a.parentElement;
    }
    return null;
  };

  /* ① 横溢（扫描范围收窄到主界面区域，避开地图海量节点） */
  const roots = ['sheet', 'top', 'bottom', 'rail', 'cityPanel', 'center']
    .map(id => document.getElementById(id)).filter(Boolean);
  const scanAll = sel => { const set = new Set(); roots.forEach(r => r.querySelectorAll(sel).forEach(el => set.add(el))); return [...set]; };
  const offenders = [], clipped = [];
  scanAll('*').forEach(el => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    const over = Math.max(r.right - vw, -r.x);
    if (over > 1 && r.width <= vw * 1.6) {
      const item = { el: desc(el), rect: rectOf(el), over: Math.round(over) };
      const clip = clippedByAncestor(el);
      if (clip) clipped.push({ ...item, clip }); else offenders.push(item);
    }
  });
  offenders.sort((a, b) => b.over - a.over);
  /* 去掉父子重复：保留最外层的大溢出 + 独立小元素，截断展示 */
  const hScroll = [];
  scanAll('*').forEach(el => {
    if (!visible(el) || el.clientWidth < 60) return;
    if (el.scrollWidth > el.clientWidth + 4) {
      const cs = getComputedStyle(el);
      hScroll.push({ el: desc(el), sw: el.scrollWidth, cw: el.clientWidth, overflowX: cs.overflowX });
    }
  });
  hScroll.sort((a, b) => (b.sw - b.cw) - (a.sw - a.cw));

  /* 粘性/固定条清单 + 主区域几何重叠 */
  const bars = [];
  [...document.body.children, ...scanAll('*')].forEach(el => {
    const cs = getComputedStyle(el);
    if ((cs.position === 'fixed' || cs.position === 'sticky') && visible(el)) {
      const r = el.getBoundingClientRect();
      if (inView(r) && r.width > 40 && r.height > 8) bars.push({ el: desc(el), pos: cs.position, z: cs.zIndex, rect: rectOf(el) });
    }
  });
  const geom = {};
  for (const id of ['top', 'rail', 'sheet', 'sheetTabs', 'sheetBody', 'bottom', 'cityPanel', 'center']) {
    const el = document.getElementById(id);
    if (el && visible(el)) geom[id] = rectOf(el);
  }
  const overlap = (a, b) => a && b ? Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y)) : 0;

  /* ② elementFromPoint 抽样 */
  const sheet = document.getElementById('sheet');
  const sheetOpen = !!(sheet && visible(sheet) && sheet.getBoundingClientRect().width > 100);
  const scope = sheetOpen ? sheet : document.body;
  const pick = (sel, cap) => [...scope.querySelectorAll(sel)].filter(el => visible(el) && inView(el.getBoundingClientRect())).slice(0, cap);
  const sampled = [
    ...pick('h1,h2,h3,h4', 40).map(el => [el, '标题']),
    ...pick('button,[role="button"]', 70).map(el => [el, '按钮']),
    ...pick('input,select,textarea', 20).map(el => [el, '输入']),
    ...pick('th', 20).map(el => [el, '表头']),
    ...pick('a', 10).map(el => [el, '链接']),
  ];
  const occluded = [];
  let sampledCount = 0;
  for (const [el, kind] of sampled) {
    const r = el.getBoundingClientRect();
    const pts = [[.5, .5], [.25, .25], [.75, .25], [.25, .75], [.75, .75]]
      .map(([fx, fy]) => [r.x + r.width * fx, r.y + r.height * fy])
      .filter(([x, y]) => x >= 1 && y >= 1 && x < vw - 1 && y < vh - 1);
    if (!pts.length) continue;
    sampledCount++;
    const bad = {};
    let badN = 0;
    for (const [x, y] of pts) {
      const hit = document.elementFromPoint(x, y);
      if (!hit || hit === el || el.contains(hit)) continue;
      if (hit.contains(el)) continue; /* 祖先命中=自身不可点透，非视觉遮挡 */
      badN++;
      const cs = getComputedStyle(hit);
      const key = desc(hit) + ' [' + cs.position + '/z' + cs.zIndex + ']';
      bad[key] = (bad[key] || 0) + 1;
    }
    if (badN) occluded.push({ kind, el: desc(el), rect: rectOf(el), bad: badN, total: pts.length, by: Object.entries(bad).map(([k, v]) => k + '×' + v) });
  }
  occluded.sort((a, b) => b.bad / b.total - a.bad / a.total);

  /* ③ 半切行 + 文本截断 */
  const sb = document.getElementById('sheetBody');
  const halfCut = [];
  if (sheetOpen && sb) {
    const sr = sb.getBoundingClientRect();
    sb.querySelectorAll('tr,li,h1,h2,h3,h4,button,.card,.miniCard,[class*="Card"],[class*="row"],[class*="Row"]').forEach(el => {
      if (!visible(el)) return;
      const r = el.getBoundingClientRect();
      if (r.height < 10 || r.height > sr.height) return;
      const cutTop = r.y < sr.y - 1 && r.bottom > sr.y + 4;
      const cutBottom = r.y < sr.bottom - 4 && r.bottom > sr.bottom + 1;
      if (cutTop || cutBottom) halfCut.push({ el: desc(el), edge: cutTop ? '上沿' : '下沿', rect: rectOf(el), clip: { top: Math.round(sr.y), bottom: Math.round(sr.bottom) }, visiblePx: Math.round(Math.min(r.bottom, sr.bottom) - Math.max(r.y, sr.y)) + '/' + Math.round(r.height) });
    });
  }
  const trunc = [];
  scope.querySelectorAll('*').forEach(el => {
    if (!visible(el) || el.children.length > 3) return;
    const cs = getComputedStyle(el);
    if (cs.overflow !== 'hidden' && cs.overflowX !== 'hidden' && cs.overflowY !== 'hidden') return;
    const txt = (el.innerText || '').trim(); if (!txt) return;
    if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) {
      trunc.push({ el: desc(el), sw: el.scrollWidth + '/' + el.clientWidth, sh: el.scrollHeight + '/' + el.clientHeight, ellipsis: cs.textOverflow });
    }
  });

  return {
    vw, vh, sheetOpen,
    docSW: document.documentElement.scrollWidth, bodySW: document.body ? document.body.scrollWidth : -1,
    offenders: offenders.slice(0, 15), offenderCount: offenders.length, clippedCount: clipped.length,
    hScroll: hScroll.slice(0, 8), hScrollCount: hScroll.length,
    bars: bars.slice(0, 20), geom,
    geomOverlap: { sheet_top: overlap(geom.sheet, geom.top), sheet_bottom: overlap(geom.sheet, geom.bottom), sheet_rail: overlap(geom.sheet, geom.rail), sheet_cityPanel: overlap(geom.sheet, geom.cityPanel) },
    sampledCount, occluded: occluded.slice(0, 20), occludedCount: occluded.length,
    halfCut: halfCut.slice(0, 15), halfCutCount: halfCut.length,
    trunc: trunc.slice(0, 12), truncCount: trunc.length,
    sheetTitle: (document.querySelector('#sheetTitle,#sheet h2,#sheet h3') || {}).textContent?.trim().slice(0, 40) || '',
    tabs: [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).slice(0, 20),
  };
}

/* scrollIntoView 后是否被粘性/固定条盖住（scroll-margin 缺失类遮挡） */
function scrollCheckInPage() {
  const vw = innerWidth, vh = innerHeight;
  const desc = el => {
    const cls = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.');
    const txt = (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 36);
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (cls ? '.' + cls : '') + (txt ? '「' + txt + '」' : '');
  };
  const sb = document.getElementById('sheetBody');
  const sheet = document.getElementById('sheet');
  if (!sb || !sheet || sheet.getBoundingClientRect().width < 100) return { skipped: 'sheet未开', hits: [] };
  if (sb.scrollHeight <= sb.clientHeight + 40) return { skipped: '内容不滚动', hits: [] };
  const sr = sb.getBoundingClientRect();
  const cands = [...sb.querySelectorAll('h1,h2,h3,h4,button')]
    .filter(el => { const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3 && r.y > sr.bottom + 60; })
    .slice(0, 8);
  const hits = [];
  for (const el of cands) {
    el.scrollIntoView({ block: 'start', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    const x = Math.min(vw - 2, Math.max(2, r.x + r.width / 2));
    const yTop = Math.min(vh - 2, Math.max(2, r.y + Math.min(6, r.height / 2)));
    const yMid = Math.min(vh - 2, Math.max(2, r.y + r.height / 2));
    for (const [label, y] of [['顶部', yTop], ['中心', yMid]]) {
      const hit = document.elementFromPoint(x, y);
      if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
        const cs = getComputedStyle(hit);
        hits.push({ el: desc(el), at: label, y: Math.round(r.y), by: desc(hit) + ' [' + cs.position + '/z' + cs.zIndex + ']' });
        break;
      }
    }
  }
  sb.scrollTop = 0;
  return { checked: cands.length, hits };
}

/* ---------- 主流程 ---------- */
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const allShots = [];
const totals = { pages: 0, offenderPages: 0, occludedPages: 0, halfCutPages: 0, scrollHitPages: 0 };
try {
  for (const { w, h } of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message.slice(0, 160)));
    page.on('dialog', d => d.dismiss().catch(() => {}));
    await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
    /* rAF 轮询会被 WebGL 主循环饿死，必须用 interval 轮询 */
    await page.waitForFunction(() => document.querySelectorAll('#rail button[data-k]').length >= 10, null, { timeout: 90000, polling: 500 });
    await sleep(2500);
    const started = await page.evaluate(() => {
      const el = document.querySelector('#twin-start-screen');
      if (!el || getComputedStyle(el).display === 'none') return '无启动屏';
      const b = [...el.querySelectorAll('button')].find(x => x.textContent.includes('开始经营'));
      if (b) { b.click(); return '已点开始经营'; }
      return '启动屏无开始钮';
    }).catch(e => '启动屏处理异常:' + e.message.slice(0, 80));
    console.log(`[${w}] 启动屏: ${started}`);
    await page.waitForFunction(() => {
      const el = document.querySelector('#twin-start-screen');
      return document.querySelectorAll('#rail button[data-k]').length >= 10 && (!el || getComputedStyle(el).display === 'none');
    }, null, { timeout: 90000, polling: 500 });
    await sleep(3500);
    const version = await page.evaluate(() => window.TWIN_GAME_VERSION || '(无)');
    const nav = await page.evaluate(() => [...document.querySelectorAll('#rail button')].map(b => ({
      k: b.dataset.k || '(无data-k:' + (b.id || b.className) + ')',
      label: b.textContent.replace(/\s+/g, ' ').trim(),
    })));
    console.log(`\n===== 宽 ${w}×${h} 版本 ${version} 左导航 ${nav.length} 钮 =====`);
    console.log('NAV ' + nav.map(n => `${n.k}=${n.label}`).join(' | '));
    await page.evaluate(() => { const b = document.querySelector('#btnPause'); if (b) b.click(); }).catch(() => {});
    const cdp = await ctx.newCDPSession(page);

    for (const item of nav.filter(n => !n.k.startsWith('('))) {
      totals.pages++;
      await page.evaluate(k => { const b = document.querySelector(`#rail button[data-k="${k}"]`); if (b) b.click(); }, item.k);
      await sleep(item.k === 'map' ? 1600 : 2100);
      await page.evaluate(() => {
        if (!document.getElementById('v382-occ-style')) {
          const s = document.createElement('style'); s.id = 'v382-occ-style';
          s.textContent = '*{animation:none!important;transition:none!important;scroll-behavior:auto!important}';
          document.head.appendChild(s);
        }
        const sb = document.getElementById('sheetBody'); if (sb) sb.scrollTop = 0;
      }).catch(() => {});
      await sleep(500);

      const d = await page.evaluate(detectInPage).catch(e => ({ error: e.message.slice(0, 200) }));
      const sc = await page.evaluate(scrollCheckInPage).catch(e => ({ error: e.message.slice(0, 200), hits: [] }));
      await sleep(400);

      const shot = `${OUT}/v382-ui-${item.k}-${w}.png`;
      /* Playwright screenshot 卡在 waiting for fonts（实测>60s），CDP 为主、Playwright 兜底 */
      let shotHow = 'CDP';
      const shotT0 = Date.now();
      try {
        const r = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
        fs.writeFileSync(shot, Buffer.from(r.data, 'base64'));
      } catch (e) {
        try {
          await page.screenshot({ path: shot, timeout: 45000, animations: 'disabled', caret: 'hide' });
          shotHow = 'Playwright(CDP失败:' + e.message.slice(0, 60) + ')';
        } catch (e2) { shotHow = '失败:' + e2.message.slice(0, 120); }
      }
      shotHow += ' ' + (Date.now() - shotT0) + 'ms';
      if (fs.existsSync(shot)) allShots.push(shot);

      if (d.error) { console.log(`\n[${w}] ${item.k} ${item.label} 检测异常 ${d.error} 截图=${shot}(${shotHow})`); continue; }
      if (d.offenderCount) totals.offenderPages++;
      if (d.occludedCount) totals.occludedPages++;
      if (d.halfCutCount) totals.halfCutPages++;
      if (sc.hits && sc.hits.length) totals.scrollHitPages++;
      console.log(`\n[${w}] ${item.k} ${item.label} sheet=${d.sheetOpen ? '开' : '关'} 标题「${d.sheetTitle}」 tabs=[${d.tabs.join('/')}]`);
      console.log(`  横溢: docSW=${d.docSW} bodySW=${d.bodySW} vw=${d.vw} 未裁切溢出元素=${d.offenderCount} 被祖先裁切=${d.clippedCount} 内部横滚容器=${d.hScrollCount}`);
      for (const o of d.offenders.slice(0, 8)) console.log(`    溢出 ${o.el} rect=${JSON.stringify(o.rect)} 超出${o.over}px`);
      for (const o of d.hScroll.slice(0, 4)) console.log(`    横滚 ${o.el} scrollW=${o.sw} clientW=${o.cw} overflowX=${o.overflowX}`);
      console.log(`  遮挡: 抽样=${d.sampledCount} 被遮元素=${d.occludedCount} 几何重叠 sheet∩top=${d.geomOverlap.sheet_top} sheet∩bottom=${d.geomOverlap.sheet_bottom} sheet∩rail=${d.geomOverlap.sheet_rail} sheet∩cityPanel=${d.geomOverlap.sheet_cityPanel}`);
      for (const o of d.occluded.slice(0, 10)) console.log(`    遮挡 ${o.kind} ${o.el} rect=${JSON.stringify(o.rect)} ${o.bad}/${o.total}点 被 ${o.by.join(' ; ')}`);
      console.log(`  粘性/固定条(${d.bars.length}): ` + d.bars.slice(0, 8).map(b => `${b.el}[${b.pos}/z${b.z}@${b.rect.x},${b.rect.y} ${b.rect.w}×${b.rect.h}]`).join(' | '));
      console.log(`  scrollIntoView检查: ${sc.skipped || ('查' + sc.checked + '个')} 命中=${(sc.hits || []).length}`);
      for (const x of (sc.hits || [])) console.log(`    滚后遮挡 ${x.el} ${x.at} y=${x.y} 被 ${x.by}`);
      console.log(`  半切行=${d.halfCutCount} 文本截断=${d.truncCount}`);
      for (const x of d.halfCut.slice(0, 8)) console.log(`    半切 ${x.edge} ${x.el} rect=${JSON.stringify(x.rect)} 可见${x.visiblePx}px 滚动区=${x.clip.top}~${x.clip.bottom}`);
      for (const x of d.trunc.slice(0, 6)) console.log(`    截断 ${x.el} w=${x.sw} h=${x.sh} ellipsis=${x.ellipsis}`);
      console.log(`  截图 ${shot} (${shotHow})`);
    }
    console.log(`\n[${w}] pageerror ${errors.length} 条` + (errors.length ? ': ' + [...new Set(errors)].slice(0, 5).join(' || ') : ''));
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log('\n===== 汇总 =====');
console.log(JSON.stringify({ ...totals, shots: allShots.length }, null, 1));
console.log('SHOTS\n' + allShots.join('\n'));
