var BRAND = '行无疆'; // 直营品牌（全局常量，data.js 顶部定义，供门店名与扩张生成器共用）
var COMPANY = '行无疆餐饮管理有限公司'; // 公司全称（全局常量，供品牌块与员工履历等公司身份处复用）
window.MOCK = {
 "stores": [
  {
   "id": 1,
   "name": BRAND + '·上海1店',
   "kind": "粉面",
   "city": "上海",
   "zone": "交通枢纽",
   "revenue": 11614,
   "profit": 1715,
   "rating": 4.4,
   "staff": 9,
   "status": "营业中",
   "lat": 31.204,
   "lng": 121.4263
  },
  {
   "id": 2,
   "name": BRAND + '·北京1店',
   "kind": "快餐",
   "city": "北京",
   "zone": "大学城",
   "revenue": 22922,
   "profit": 3236,
   "rating": 3.6,
   "staff": 28,
   "status": "营业中",
   "lat": 39.991,
   "lng": 116.352
  },
  {
   "id": 3,
   "name": BRAND + '·广州1店',
   "kind": "米线",
   "city": "广州",
   "zone": "写字楼区域",
   "revenue": 7182,
   "profit": 231,
   "rating": 4.3,
   "staff": 15,
   "status": "营业中",
   "lat": 23.125,
   "lng": 113.319
  },
  {
   "id": 4,
   "name": BRAND + '·深圳1店',
   "kind": "茶饮",
   "city": "深圳",
   "zone": "居民区",
   "revenue": 6208,
   "profit": 304,
   "rating": 4.2,
   "staff": 24,
   "status": "营业中",
   "lat": 22.518,
   "lng": 113.937
  },
  {
   "id": 5,
   "name": BRAND + '·杭州1店',
   "kind": "烧烤",
   "city": "杭州",
   "zone": "写字楼区域",
   "revenue": 16626,
   "profit": 1896,
   "rating": 3.8,
   "staff": 7,
   "status": "营业中",
   "lat": 30.252,
   "lng": 120.213
  },
  {
   "id": 6,
   "name": BRAND + '·上海2店',
   "kind": "面馆",
   "city": "上海",
   "zone": "居民区",
   "revenue": 21593,
   "profit": -510,
   "rating": 4.5,
   "staff": 16,
   "status": "营业中",
   "lat": 31.2009,
   "lng": 121.4745
  },
  {
   "id": 7,
   "name": BRAND + '·北京2店',
   "kind": "烘焙",
   "city": "北京",
   "zone": "交通枢纽",
   "revenue": 3790,
   "profit": 75,
   "rating": 4.5,
   "staff": 13,
   "status": "装修中",
   "lat": 39.863,
   "lng": 116.378
  },
  {
   "id": 8,
   "name": BRAND + '·广州2店',
   "kind": "酒馆",
   "city": "广州",
   "zone": "交通枢纽",
   "revenue": 7251,
   "profit": 1155,
   "rating": 4.9,
   "staff": 26,
   "status": "营业中",
   "lat": 22.989,
   "lng": 113.27
  }
 ],
 "days": [
  "3/1",
  "3/2",
  "3/3",
  "3/4",
  "3/5",
  "3/6",
  "3/7",
  "3/8",
  "3/9",
  "3/10",
  "3/11",
  "3/12",
  "3/13",
  "3/14",
  "3/15",
  "3/16",
  "3/17",
  "3/18",
  "3/19",
  "3/20",
  "3/21",
  "3/22",
  "3/23",
  "3/24",
  "3/25",
  "3/26",
  "3/27",
  "3/28",
  "3/29",
  "3/30"
 ],
 "feed": [
  {
   "icon": "🔥",
   "text": "行无疆·上海1店午市爆单，出餐时长升至 18 分钟，建议增派 1 名后厨",
   "time": "12:20",
   "level": "warn"
  },
  {
   "icon": "📉",
   "text": "生鲜采购价本周上涨 6.2%，毛利承压，供应链已给出替代供应商",
   "time": "09:40",
   "level": "bad"
  },
  {
   "icon": "⭐",
   "text": "杭州 2号店口碑分升至 4.8，进入同城热榜前 10",
   "time": "昨天",
   "level": "ok"
  },
  {
   "icon": "🧾",
   "text": "2 月月报已生成：营收 ¥241.6万，净利率 9.4%",
   "time": "昨天",
   "level": "info"
  }
 ]
};

// ---- finance ----
window.MOCK.months = ['10月', '11月', '12月', '1月', '2月', '3月'];
window.MOCK.finRev = [168.4, 182.9, 205.3, 196.8, 218.5, 241.6];
window.MOCK.finProfit = [11.8, 14.6, 19.2, 15.4, 18.9, 22.7];
window.MOCK.pl = [
  { lb: '营业收入', amt: '¥241.6万', pct: 100, c: '#E8890C' },
  { lb: '食材成本', amt: '-¥86.9万', pct: 36, c: '#D98E04' },
  { lb: '人力成本', amt: '-¥55.5万', pct: 23, c: '#2F7FE0' },
  { lb: '租金物业', amt: '-¥28.9万', pct: 12, c: '#7C5CE0' },
  { lb: '水电损耗等', amt: '-¥47.6万', pct: 20, c: '#93A1B0' },
  { lb: '净利润', amt: '¥22.7万', pct: 9, c: '#1F9D66' }
];
// ---- hr ----
window.MOCK.staff = [
  { n: '王建军', r: '运营总监', s: '总部', st: '在职', c: '#2F7FE0' },
  { n: '李秀英', r: '财务总监', s: '总部', st: '在职', c: '#7C5CE0' },
  { n: '张大厨', r: '行政总厨', s: '行无疆·上海1店', st: '在职', c: '#E8890C' },
  { n: '刘小妹', r: '店长', s: '杭州 2 号店', st: '在职', c: '#1F9D66' },
  { n: '陈阿强', r: '供应链经理', s: '总部', st: '在职', c: '#149FB8' },
  { n: '赵新宇', r: '储备店长', s: '行无疆·广州1店', st: '培训中', c: '#D98E04' }
];
window.MOCK.hiring = [
  { job: '店长（滨江新区）', got: 2, need: 3 }, { job: '后厨帮工', got: 4, need: 6 },
  { job: '外卖运营专员', got: 1, need: 1 }, { job: '财务出纳', got: 0, need: 1 }
];
// ---- supply ----
window.MOCK.inv = [
  { n: '牛肉（牛腩）', q: '剩余 42kg', pct: 18, lv: '告急', c: '#DE4B39' },
  { n: '土豆', q: '剩余 260kg', pct: 64, lv: '充足', c: '#1F9D66' },
  { n: '食用油', q: '剩余 18 桶', pct: 30, lv: '偏低', c: '#D98E04' },
  { n: '秘制底料', q: '剩余 95 份', pct: 78, lv: '充足', c: '#1F9D66' },
  { n: '叶菜类', q: '剩余 36kg', pct: 22, lv: '偏低', c: '#D98E04' }
];
window.MOCK.prices = [
  { n: '牛肉', p: '¥68.0/kg', d: '+2.3%', up: true }, { n: '叶菜', p: '¥6.4/kg', d: '-5.6%', up: false },
  { n: '食用油', p: '¥142/桶', d: '+0.8%', up: true }, { n: '大米', p: '¥5.9/kg', d: '-1.2%', up: false }
];
window.MOCK.suppliers = [
  { n: '绿源生鲜配送', cat: '蔬菜 · 肉类', star: '★★★★★', term: '月结 30 天' },
  { n: '老陈调味品行', cat: '底料 · 干货', star: '★★★★☆', term: '月结 15 天' },
  { n: '汇通冷链', cat: '冷链物流', star: '★★★★☆', term: '周结' }
];
// ---- capital ----
window.MOCK.holdings = [
  { n: '餐饮 ETF', code: '516650', p: '1.284', chg: '+1.82%', up: true, val: '¥5.14万' },
  { n: '海天味业', code: '603288', p: '38.62', chg: '+0.94%', up: true, val: '¥3.86万' },
  { n: '绝味食品', code: '603517', p: '21.47', chg: '-1.26%', up: false, val: '¥2.15万' },
  { n: '黄金 ETF', code: '518880', p: '6.912', chg: '+0.37%', up: true, val: '¥1.45万' }
];
