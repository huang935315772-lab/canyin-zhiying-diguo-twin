import { chromium } from 'playwright';
const errs = [];
import fs from 'fs';
async function shot(page, path){ const cdp = await page.context().newCDPSession(page); const r = await cdp.send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(path, Buffer.from(r.data,'base64')); }
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await page.goto('http://127.0.0.1:8931/twin.html', { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(6000);
await page.keyboard.press('Enter');
await page.waitForTimeout(4000);
const info = await page.evaluate(() => ({
  title: document.title,
  ver: (typeof TWIN_GAME_VERSION !== 'undefined') ? TWIN_GAME_VERSION : null,
  socialFn: typeof social350CardHTML,
  people: (typeof social350People === 'function') ? (social350People().people || []).length : -1,
  hasKeyBefore: !!(GAME.state.cross && GAME.state.cross.social350),
}));
console.log(JSON.stringify(info));
await shot(page,'/home/hatch/workspace/v350-live-main.png');
// 打开创始人-私人生活
const opened = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')];
  const b = btns.find(x => x.textContent.trim() === '创始人');
  if (b) { b.click(); return 'clicked-founder'; }
  return 'no-founder-btn:' + btns.slice(0, 20).map(x => x.textContent.trim()).join('|');
});
console.log(opened);
await page.waitForTimeout(2500);
const tab = await page.evaluate(() => {
  const els = [...document.querySelectorAll('button, .tab, [data-tab]')];
  const t = els.find(x => x.textContent.trim() === '私人生活');
  if (t) { t.click(); return 'clicked-life'; }
  if (typeof fdrHome === 'function') { const B = document.querySelector('#sheetBody'); if (B) { fdrHome(B, '私人生活'); return 'fdrHome-direct'; } }
  return 'no-life-tab';
});
console.log(tab);
await page.waitForTimeout(2500);
const social = await page.evaluate(() => {
  const txt = document.body.innerText || '';
  return { hasCard: txt.includes('认识的人'), hasKeyAfterView: !!(GAME.state.cross && GAME.state.cross.social350) };
});
console.log(JSON.stringify(social));
// 点开第一个人详情
await page.evaluate(() => {
  const box = document.querySelector('#social350Box');
  if (box) box.scrollIntoView({block:'start'});
  const el = document.querySelector('[data-soc-person], [data-soc-open], .soc350-person, #social350Box button');
  if (el) el.click();
});
await page.waitForTimeout(1500);
await shot(page,'/home/hatch/workspace/v350-social.png');
console.log('errors:', JSON.stringify(errs.slice(0, 10)));
await browser.close();
