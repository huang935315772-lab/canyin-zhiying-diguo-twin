/* twin v3.89 深查修复浏览器验证：三档主页与总部，
 * 六卡挂载、长卡收起、遮挡清零关键几何。先起本地
 * 服务指向 twin-repo（8896）再跑本脚本。 */
import { chromium } from 'playwright';

const BASE = process.env.TWIN_URL || 'http://127.0.0.1:8896/twin.html';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit'] });
let failures = 0;
const check = (name, ok, extra) => {
  console.log((ok ? '[PASS] ' : '[FAIL] ') + name +
    (extra ? ' — ' + extra : ''));
  if (!ok) failures++;
};

async function shot(page, path) {
  const cdp = await page.context().newCDPSession(page);
  const r = await cdp.send('Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: false });
  const fs = await import('node:fs');
  fs.writeFileSync(path, Buffer.from(r.data, 'base64'));
}
for (const w of (process.env.WIDTHS || '1920,1440,1280')
  .split(',').map(Number)) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message.slice(0, 120)));
  await page.goto(BASE, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(6000);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(9000);
  const info = await page.evaluate(() => {
    const q = s => document.querySelector(s);
    const rect = el => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y),
        w: Math.round(r.width), h: Math.round(r.height),
        right: Math.round(r.right), bottom: Math.round(r.bottom) };
    };
    const cs = (el, p) => el ? getComputedStyle(el)[p] : null;
    return {
      title: document.title,
      crLoad: q('#crLoad') ? {
        bgc: cs(q('#crLoad'), 'backgroundColor'),
        bgi: cs(q('#crLoad'), 'backgroundImage'),
        pe: cs(q('#crLoad'), 'pointerEvents'),
        card: rect(q('#crLoad .cr-load-card')),
      } : null,
      railBtnH: [...document.querySelectorAll('#rail button')]
        .map(b => Math.round(b.getBoundingClientRect().height)),
      bottomBtns: [...document.querySelectorAll('#bottom button')]
        .map(b => rect(b)),
      toast: q('#toast') ? { r: rect(q('#toast')),
        top: cs(q('#toast'), 'top') } : null,
      backTop: rect(q('#uiBackTop')),
      bodyScrollW: document.documentElement.scrollWidth,
      innerW: innerWidth,
    };
  });
  console.log('WIDTH', w, JSON.stringify(info), 'errs', errs.slice(0, 3));
  check(w + ' 标题 v3.89', info.title.includes('v3.89'), info.title);
  if (info.crLoad) {
    check(w + ' 加载层透明不接点击',
      (info.crLoad.bgc === 'rgba(0, 0, 0, 0)' ||
       info.crLoad.bgc === 'transparent') &&
      info.crLoad.pe === 'none',
      info.crLoad.bgc + ' pe=' + info.crLoad.pe);
  }
  check(w + ' 左导航钮高≥44',
    info.railBtnH.length > 0 && Math.min(...info.railBtnH) >= 44,
    'min=' + Math.min(...info.railBtnH));
  check(w + ' 底栏按钮不出屏',
    info.bottomBtns.every(r => r.right <= w + 1 && r.x >= -1),
    JSON.stringify(info.bottomBtns.map(r => r.right)));
  check(w + ' 整页无横溢', info.bodyScrollW <= w + 1,
    info.bodyScrollW + '/' + w);
  await shot(page, w === 1920 ? process.env.HOME + '/workspace/v389-live-main.png' : '/tmp/v389-main-' + w + '.png').catch(e => check(w + ' 主图截图', false, e.message.slice(0, 80)));

  await page.evaluate(() => {
    const b = document.querySelector('#rail button[data-k="hq"]');
    if (b) b.click();
  });
  await page.waitForTimeout(4000);
  const hq = await page.evaluate(() => {
    const q = s => document.querySelector(s);
    const rect = el => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y),
        w: Math.round(r.width), h: Math.round(r.height),
        right: Math.round(r.right), bottom: Math.round(r.bottom) };
    };
    const bar = q('#hqsplit370Bar');
    return {
      six: ['chain387aBox', 'chain387bBox', 'asset387Box',
        'chain388aBox', 'chain388bBox', 'asset388Box']
        .map(id => !!document.getElementById(id)),
      foldBtns: document.querySelectorAll('.v386FoldBtn').length,
      barTop: bar ? getComputedStyle(bar).top : null,
      barBtns: bar ? [...bar.querySelectorAll('button')].map(b => ({
        t: b.textContent.trim().slice(0, 18), r: rect(b),
        ov: getComputedStyle(b).overflow,
        ws: getComputedStyle(b).whiteSpace,
      })) : [],
      sheetPadB: q('#sheetBody')
        ? getComputedStyle(q('#sheetBody')).paddingBottom : null,
      stickyVar: q('#sheetBody')
        ? getComputedStyle(q('#sheetBody'))
          .getPropertyValue('--v382-sticky-h') : '',
    };
  });
  console.log('HQ', w, JSON.stringify(hq));
  check(w + ' 总部六卡都在', hq.six.every(Boolean), hq.six.join(','));
  check(w + ' 长卡收起钮挂上', hq.foldBtns > 0, 'n=' + hq.foldBtns);
  check(w + ' 分组条粘顶贴齐', hq.barTop === '0px', String(hq.barTop));
  check(w + ' 分组钮不裁字',
    hq.barBtns.every(b => b.ov !== 'hidden'),
    JSON.stringify(hq.barBtns.map(b => b.ov)));
  await shot(page, w === 1920 ? process.env.HOME + '/workspace/v389-live-hq.png' : '/tmp/v389-hq-' + w + '.png').catch(e => check(w + ' 总部截图', false, e.message.slice(0, 80)));
  await page.close();
}
await browser.close();
console.log(failures ? '[fail] ' + failures + ' 项未过' : '[ok] 全部通过');
process.exit(failures ? 1 : 0);
