import { fakerZH_CN as faker } from '@faker-js/faker';
import fs from 'fs';
faker.seed(42);
const zones = ['写字楼区域', '居民区', '商业街', '大学城', '交通枢纽'];
const cities = ['上海', '北京', '广州', '深圳', '杭州'];
const stores = [];
for (let i = 0; i < 8; i++) {
  const rev = faker.number.int({ min: 3000, max: 26000 });
  stores.push({
    id: i + 1,
    name: ['老街称盘麻辣烫','巷子口现炒快餐','禾谷香米线','山茶花茶饮','炭火里烧烤','阿婆面馆','青禾烘焙','江湖小酒馆'][i] + '·' + (i + 1) + '号店',
    city: cities[i % cities.length],
    zone: zones[faker.number.int({ min: 0, max: 4 })],
    revenue: rev,
    profit: Math.round(rev * faker.number.float({ min: -0.05, max: 0.22 })),
    rating: faker.number.float({ min: 3.6, max: 4.9, fractionDigits: 1 }),
    staff: faker.number.int({ min: 6, max: 28 }),
    status: i === 6 ? '装修中' : '营业中',
    lat: 31.19 + faker.number.float({ min: 0, max: 0.09, fractionDigits: 4 }),
    lng: 121.42 + faker.number.float({ min: 0, max: 0.11, fractionDigits: 4 })
  });
}
const days = [], revSeries = [], profitSeries = [];
let base = 82000;
for (let d = 1; d <= 30; d++) {
  days.push('3/' + d);
  base += faker.number.int({ min: -6000, max: 9000 });
  revSeries.push(Math.max(40000, base));
  profitSeries.push(Math.round(base * faker.number.float({ min: 0.04, max: 0.16, fractionDigits: 3 })));
}
const feed = [
  { icon: '🔥', text: '上海 1号店午市爆单，出餐时长升至 18 分钟，建议增派 1 名后厨', time: '12:20', level: 'warn' },
  { icon: '📉', text: '生鲜采购价本周上涨 6.2%，毛利承压，供应链已给出替代供应商', time: '09:40', level: 'bad' },
  { icon: '⭐', text: '杭州 2号店口碑分升至 4.8，进入同城热榜前 10', time: '昨天', level: 'ok' },
  { icon: '🧾', text: '2 月月报已生成：营收 ¥241.6万，净利率 9.4%', time: '昨天', level: 'info' }
];
fs.writeFileSync('/home/hatch/workspace/game-dev/ui-framework/prototype/data.js',
  'window.MOCK = ' + JSON.stringify({ stores, days, revSeries, profitSeries, feed }, null, 1) + ';\n');
console.log('mock data written:', stores.length, 'stores');
