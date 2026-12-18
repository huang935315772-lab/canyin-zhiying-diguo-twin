import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8896/twin.html';
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('PAGEERR:', e.message.slice(0, 150)));
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
await page.waitForTimeout(5000);
await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 180000 });
await page.evaluate(() => document.querySelector('#deptTbl .tabulator-row').click());
await page.waitForTimeout(4000);
console.log('SUB:', await page.evaluate(() => document.querySelector('#sheetSub')?.textContent));
console.log('TABS:', await page.evaluate(() => [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).join(' | ')));
// 找“招聘配置”等 WBNAV 文本在 DOM 里的形态
const probe = await page.evaluate(() => {
  const out = [];
  const targets = ['招聘配置', '部门预算', '绩效考核', '部门工作台', '组织架构'];
  for (const t of targets) {
    const els = [...document.querySelectorAll('#sheetBody *')].filter(e => e.children.length === 0 && (e.textContent || '').trim() === t);
    out.push(t + ' => ' + els.map(e => e.tagName + '.' + (typeof e.className === 'string' ? e.className : '') + ' parent=' + e.parentElement.tagName + '.' + (typeof e.parentElement.className === 'string' ? e.parentElement.className : '')).join(' ; '));
  }
  return out.join('\n');
});
console.log(probe);
// sheetBody 直属子结构
console.log('BODY STRUCTURE:', await page.evaluate(() => {
  const b = document.querySelector('#sheetBody');
  const walk = (el, d) => {
    if (d > 2) return '';
    const kids = [...el.children].slice(0, 12);
    return kids.map(k => '  '.repeat(d) + k.tagName + '.' + (typeof k.className === 'string' ? k.className.split(' ').slice(0, 3).join('.') : '') + ' "' + (k.textContent || '').trim().slice(0, 25) + '"' + (k.children.length ? '\n' + walk(k, d + 1) : '')).join('\n');
  };
  return walk(b, 0);
}));
await browser.close();
