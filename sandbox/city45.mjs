import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
const cities = ['广州市','上海市','北京市','天津市','重庆市','石家庄市','太原市','沈阳市','长春市','哈尔滨市','南京市','杭州市','合肥市','福州市','南昌市','济南市','郑州市','武汉市','长沙市','海口市','成都市','贵阳市','昆明市','西安市','兰州市','西宁市','台北市','呼和浩特市','南宁市','拉萨市','银川市','乌鲁木齐市','香港','澳门','深圳市'];
const results = [];
for (const city of cities) {
  await p.evaluate(c => window.CITYREAL.open({ province: '', city: c, status: 'new', stores: [], rev: 0, score: 70 }), city);
  let segs = 0;
  try {
    await p.waitForFunction(() => window.CITYREAL.state().segs > 0, null, { timeout: 25000 });
    segs = await p.evaluate(() => window.CITYREAL.state().segs);
  } catch (e) { segs = 0; }
  const pins = await p.evaluate(() => document.querySelectorAll('#crStage .cr-pin').length);
  results.push(city + ':' + segs + '段/' + pins + '钉');
  if (city === '北京市') await p.screenshot({ path: '../ui-framework/fw27-beijing.png', timeout: 60000 });
  if (city === '乌鲁木齐市') await p.screenshot({ path: '../ui-framework/fw27-wulumuqi.png', timeout: 60000 });
  await p.evaluate(() => window.CITYREAL.close());
  await p.waitForTimeout(300);
}
console.log(results.join('\n'));
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
