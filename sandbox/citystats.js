/* ================= 城市数据 · 六城真实数据 + 游戏动态联动 =================
 * 右侧「城市总览」面板的数据层（广州 / 深圳 / 成都 / 上海 / 北京 / 杭州，
 * 当前城市由 delivery-map
 * 的城市状态定，见 _cityCurrent；无参调用默认广州，老调用兼容）。
 * 规则：
 *  - 真实城市数据只用已核实的官方/公开数（2024 年广州市统计公报等），
 *    门店数 18.9 万家另见《2024年广州国际美食餐饮产业大数据报告》
 *    （2024 年上半年在营门店数，非政府统计口径），登记主体 24.8 万家
 *    为广州市商务局口径（登记主体≠门店）；查不到的数宁可不写；
 *    所有游戏内数字只读 GAME / SIM / BIZ / CITYREAL 等已有系统算出来的，
 *    不编数、不用 Math.random 裸随机（确定性种子）。
 *  - 派生指标只在这里算一次；GAME.sel 里只留薄代理（见 store.js），
 *    渲染函数只读这里，不自己重算（DATA-ARCHITECTURE.md 规则 1/2）。
 *  - 本文件不碰 DOM（渲染与画布绘制另见 cityPanelValues / cityDrawHeat /
 *    cityDrawCurve，调用方传 ctx/元素进来），可在 node:vm 测试沙箱直接加载。
 *  - 游戏内日历锚点与 store.js 一致：第 214 天 = 2026-12-03（周四），
 *    第 1 天 = 2026-05-04（周一）；天数逻辑仍用数字天，只显示换算。
 */

/* ---- 广州真实数据（2024 年，来源见 source） ---- */
var CITY_REAL = {
  name: '广州市', year: 2024,
  source: '广州市统计局《2024年广州市国民经济和社会发展统计公报》',
  /* 2024 年末常住人口 1,897.8 万，比上年末 +15.1 万（约 +0.8%） */
  population: 18978000, populationDelta: 151000, populationGrowth: 0.008,
  /* 2024 年 GDP 31,032.5 亿，同比 +2.1%；人均 GDP ¥164,171（按年平均人口算，
   * 与年末人口直接相除略有出入，故人均单列，不由年末人口重算） */
  gdp: 3103250000000, gdpGrowth: 0.021, gdpPerCapita: 164171,
  /* 2024 年社会消费品零售总额 11,055.8 亿 */
  retailSales: 1105580000000,
  /* 2024 年全市餐饮营业额超 ¥1,000 亿（已公布的是下限，取 1,000 亿为基数），
   * 增速居一线城市第一；住宿餐饮业零售额 964.93 亿（+1.8%） */
  cateringTurnover: 100000000000, cateringRetail: 96493000000,
  /* 餐饮门店 18.9 万家，一线城市第一。
   * 口径注意：该数出自《2024年广州国际美食餐饮产业大数据报告》
   * （2024 年上半年在营门店数；时代周报/格隆汇 2025-04-13 报道），
   * 不是政府统计口径，不要把它写成统计局数。 */
  cateringStores: 189000,
  storeSource: '《2024年广州国际美食餐饮产业大数据报告》（2024年上半年在营门店数）',
  /* 餐饮商事登记市场主体 24.8 万家（广州市商务局口径，截至 2024 年底）。
   * 这是登记主体数，不是门店数，两者不要混用；面板上如提，单写「登记主体」。 */
  cateringEntities: 248000,
  entitiesSource: '广州市商务局（截至2024年底餐饮商事登记市场主体）',
  /* 人均年餐饮消费近 ¥7,000（2023 年，全国第一） */
  cateringPerCapita: 7000,
  /* 广州全市餐饮客流 186 万/日（游戏内商圈卡「广州全市」） */
  cityFlowDay: 1860000,
};
/* ---- 深圳真实数据（2024 年，来源见 source；草稿 citystats-sz-cd-draft.js 并入） ---- */
var CITY_REAL_SHENZHEN = {
  name: '深圳市', year: 2024,
  source: '深圳市统计局《2024年深圳经济运行情况》（2025-01-26）；人口数另见深圳市人民政府门户网站 2025-02-19',
  /* 2024 年末常住人口 1,798.95 万，比上年末 +19.94 万（+1.12%）。
   * 来源：深圳市人民政府门户网站 2025-02-19《去年末我市常住人口 1798.95 万人
   * 同比增长 1.12%》（经广东省统计局核定反馈） */
  population: 17989500, populationDelta: 199400, populationGrowth: 0.0112,
  /* 2024 年 GDP 36,801.87 亿，同比 +5.8%（按不变价格）；人均 GDP ¥205,714
   * （按年平均人口 1,788.98 万算，与年末人口直接相除略有出入，故人均单列，
   * 不由年末人口重算——与广州 CITY_REAL 的做法一致）。
   * 来源：深圳市统计局《2024年深圳经济运行情况》；人均另见 CEIC 引深圳市统计局
   * （1979–2024 年系列，2024 年 205,714 元）、大湾区数据集（引《广东统计年鉴 2025》）同数 */
  gdp: 3680187000000, gdpGrowth: 0.058, gdpPerCapita: 205714,
  /* 2024 年社会消费品零售总额 10,637.70 亿，同比 +1.1%，连续两年破万亿。
   * 来源：深圳市统计局《2024年深圳经济运行情况》 */
  retailSales: 1063770000000,
  /* 暂无：无可信来源 —— 2024 年全年餐饮收入绝对值未见官方公布，只知增速 +1.5%
   * （同上统计局文）。注意：CEIC 引深圳市统计局的「住宿和餐饮业增加值 501.56 亿」
   * 是 GDP 增加值口径（第三产业增加值分项），不是营业额/零售额，绝不可代用 */
  cateringTurnover: null,
  cateringRetail: null,
  /* 暂无：无可信来源 —— 餐饮门店数（深圳市监局 2024 年 9 月通报的「A 级餐饮服务
   * 单位 4,439 家」是食品安全量化分级 A 级单位数，不是门店总数，不可冒充） */
  cateringStores: null,
  /* 暂无：无可信来源 —— 餐饮商事登记主体数 */
  cateringEntities: null,
  /* 暂无：无可信来源 —— 人均年餐饮消费 */
  cateringPerCapita: null,
  /* 暂无：无可信来源 —— 全市餐饮客流（万/日） */
  cityFlowDay: null,
};
/* ---- 成都真实数据（2024 年，来源见 source；草稿 citystats-sz-cd-draft.js 并入） ---- */
var CITY_REAL_CHENGDU = {
  name: '成都市', year: 2024,
  source: '2024年成都市国民经济和社会发展统计公报；GDP 另见财联社 2025-01-22（四川市州统一核算）',
  /* 2024 年末常住人口 2,147.4 万，比上年末 +7.1 万（2023 年末 2,140.3 万）；
   * 增速 +0.33% 为推算值（7.1 / 2,140.3），官方引文未直接给出增速。
   * 来源：2024 年成都市国民经济和社会发展统计公报（Edgepedia 引公报；成都年鉴 2025 同数） */
  population: 21474000, populationDelta: 71000, populationGrowth: 0.0033,
  /* 2024 年 GDP 23,511.3 亿，按可比价格同比 +5.7%；人均 GDP ¥109,669（同比 +5.1%）。
   * 来源：财联社 2025-01-22（四川市州地区生产总值统一核算结果）；公报同数 */
  gdp: 2351130000000, gdpGrowth: 0.057, gdpPerCapita: 109669,
  /* 2024 年社会消费品零售总额 10,835.3 亿，同比 +3.3%（市统计公报口径）。
   * 注意口径分歧：四川省口径同一指标为 10,327.1 亿（统计范围不同），本稿用市公报口径。
   * 来源：2024 年成都市国民经济和社会发展统计公报（Edgepedia 引公报） */
  retailSales: 1083530000000,
  /* 暂无：无可信来源 —— 全年餐饮收入绝对值未见官方公布，不由 1–9 月数外推。
   * 已知：2024 年 1–9 月全市餐饮收入约 1,442 亿，同比 +6.3%（第一太平戴维斯
   * Savills《Chengdu Retail 2H 2024》引市统计）；全年餐饮增速 +6.2%（公报） */
  cateringTurnover: null,
  cateringRetail: null,
  /* 暂无：无可信来源 —— 餐饮门店数（国新办 2024-07-10 四川专场发布会称「成都各类
   * 餐馆约 30 万家（含茶馆 1 万+、火锅 2 万+）」为发言口径，非统计口径，不可当作门店数） */
  cateringStores: null,
  /* 暂无：无可信来源 —— 餐饮商事登记主体数（成都市税务局称 2024 年底「涉税经营主体
   * 218.76 万户」是全行业总数，不是餐饮主体数，不可代用） */
  cateringEntities: null,
  /* 暂无：无可信来源 —— 人均年餐饮消费 */
  cateringPerCapita: null,
  /* 暂无：无可信来源 —— 全市餐饮客流（万/日） */
  cityFlowDay: null,
};
/* ---- 上海真实数据（2024 年，来源见 source；v2.43 补齐） ---- */
var CITY_REAL_SHANGHAI = {
  name: '上海市', year: 2024,
  source: '上海市统计局《2024年上海市国民经济和社会发展统计公报》（2025-03-24）',
  /* 2024 年末常住人口 2,480.26 万（户籍常住 1,496.77 万、外来常住 983.49 万）；
   * 2023 年末 2,487.45 万（《上海统计年鉴 2025》表 C0105B 同列两年末数），
   * 故比上年末 -7.19 万，增速 -0.29% 为推算值（-7.19 / 2,487.45），公报未直接给出 */
  population: 24802600, populationDelta: -71900, populationGrowth: -0.0029,
  /* 2024 年 GDP 53,926.71 亿，比上年 +5.0%（不变价格）；人均 GDP ¥217,100
   * （21.71 万元，按年平均常住人口算，《上海统计年鉴 2025》表 C0105B；
   * 与年末人口直接相除得 21.74 万元，略有出入，故人均单列，不重算） */
  gdp: 5392671000000, gdpGrowth: 0.05, gdpPerCapita: 217100,
  /* 2024 年社会消费品零售总额 17,940.19 亿，比上年 -3.1%（统计公报） */
  retailSales: 1794019000000,
  /* 暂无：无可信来源 —— 全年餐饮营业额绝对值未见官方公布。已知住宿和餐饮业
   * 零售额 1,423.53 亿（-5.4%，上海市统计局 2025-01-23《2024年本市社会消费品
   * 零售总额下降3.1%》），那是住宿+餐饮零售口径，不是餐饮营业额，不可代用，
   * 单列 cateringRetail */
  cateringTurnover: null,
  cateringRetail: 142353000000,
  /* 暂无：无可信来源 —— 餐饮门店数 / 餐饮商事登记主体数 / 人均年餐饮消费 /
   * 全市餐饮客流，均未查到官方口径，不编 */
  cateringStores: null,
  cateringEntities: null,
  cateringPerCapita: null,
  cityFlowDay: null,
};
/* ---- 北京真实数据（2024 年，来源见 source；v2.43 补齐） ---- */
var CITY_REAL_BEIJING = {
  name: '北京市', year: 2024,
  source: '北京市统计局、国家统计局北京调查总队《北京市2024年国民经济和社会发展统计公报》（2025-03）',
  /* 2024 年末常住人口 2,183.2 万，比上年末 -2.6 万（公报原文）；
   * 增速 -0.12% 为推算值（-2.6 / 2,185.8），公报未直接给出 */
  population: 21832000, populationDelta: -26000, populationGrowth: -0.0012,
  /* 2024 年 GDP 49,843.1 亿，按不变价格比上年 +5.2%；人均 GDP 22.8 万元
   * （按常住人口计算，公报只公布到 0.1 万元，故记 ¥228,000，不再细化） */
  gdp: 4984310000000, gdpGrowth: 0.052, gdpPerCapita: 228000,
  /* 2024 年社会消费品零售总额 14,092.4 亿，-2.7%（统计公报口径；公报注：
   * 已按第五次全国经济普查结果修订，1 月初版发布为 14,073.6 亿，两数不要混用） */
  retailSales: 1409240000000,
  /* 暂无：无可信来源 —— 全年餐饮营业额绝对值未见官方公布。已知社零中餐饮收入
   * 1,273.9 亿（-4.9%，北京市统计局 2025-01《2024年北京经济运行情况》初版口径，
   * 与公报修订后社零差 18.8 亿），那是社零形态口径，不是餐饮营业额，不可代用，
   * 单列 cateringIncome */
  cateringTurnover: null,
  cateringRetail: null,
  cateringIncome: 127390000000,
  /* 暂无：无可信来源 —— 餐饮门店数 / 餐饮商事登记主体数 / 人均年餐饮消费 /
   * 全市餐饮客流，均未查到官方口径，不编 */
  cateringStores: null,
  cateringEntities: null,
  cateringPerCapita: null,
  cityFlowDay: null,
};
/* ---- 杭州真实数据（2024 年，来源见 source；v2.43 补齐） ---- */
var CITY_REAL_HANGZHOU = {
  name: '杭州市', year: 2024,
  source: '杭州市统计局、国家统计局杭州调查队《2024年杭州市国民经济和社会发展统计公报》（2025-03-21）',
  /* 2024 年末常住人口 1,262.4 万，比上年末 +10.2 万（浙江省统计局 2025-03-01
   * 发布，杭州市人民政府门户网站 2025-03-03 转载）；增速 +0.81% 为推算值
   * （10.2 / 1,252.2，2023 年末 1,252.2 万），官方未直接给出增速 */
  population: 12624000, populationDelta: 102000, populationGrowth: 0.0081,
  /* 2024 年 GDP 21,860 亿，比上年 +4.7%（统计公报；公报只公布到亿位）；
   * 人均 GDP ¥173,867（按年平均人口约 1,257.3 万算，公报口径；
   * 与年末人口直接相除略有出入，故人均单列，不重算） */
  gdp: 2186000000000, gdpGrowth: 0.047, gdpPerCapita: 173867,
  /* 暂无：口径分歧未定 —— 2024 年社会消费品零售总额两说并存：一说 7,884 亿
   * （+2.8%，与 2023 年 7,671 亿、2024 年上半年 3,724 亿衔接），一说 9,151.0 亿
   * （+2.8%，《泉州统计年鉴 2025》附录「全国部分重点城市主要统计指标」）；
   * 未取得杭州市统计公报原文定版前宁可留 null 显示「暂无」，不取一说冒充定数 */
  retailSales: null,
  /* 暂无：无可信来源 —— 全年餐饮营业额 / 餐饮收入绝对值未见官方公布
   * （只知 2024 年上半年餐饮收入 668 亿、+2.9%，杭州市商务局供稿，不外推全年） */
  cateringTurnover: null,
  cateringRetail: null,
  /* 暂无：无可信来源 —— 餐饮门店数 / 餐饮商事登记主体数 / 人均年餐饮消费 /
   * 全市餐饮客流，均未查到官方口径，不编 */
  cateringStores: null,
  cateringEntities: null,
  cateringPerCapita: null,
  cityFlowDay: null,
};
/* ---- 多城索引：键为游戏内短名；广州 CITY_REAL 一字不动、口径不变 ---- */
var CITY_REAL_BY_CITY = {
  '广州': CITY_REAL, '深圳': CITY_REAL_SHENZHEN, '成都': CITY_REAL_CHENGDU,
  '上海': CITY_REAL_SHANGHAI, '北京': CITY_REAL_BEIJING, '杭州': CITY_REAL_HANGZHOU,
};
/* 面板头文案（非统计数）：城市名片副标题与出处短句；成都「新一线」见第一财经·
 * 新一线城市研究所 2024 榜单（成都连续多年新一线第一），深圳与广州同为一线城市；
 * 上海/北京同为一线城市，杭州为新一线城市（同榜单口径） */
var CITY_META = {
  '广州': { tag: '一线城市 · 华南中心', sourceShort: '2024年数据 · 统计公报；登记主体：市商务局' },
  '深圳': { tag: '一线城市 · 华南中心', sourceShort: '2024年数据 · 深圳市统计局《2024年深圳经济运行情况》' },
  '成都': { tag: '新一线城市 · 西南中心', sourceShort: '2024年数据 · 成都市统计公报（市口径）' },
  '上海': { tag: '一线城市 · 华东中心', sourceShort: '2024年数据 · 上海市统计局《2024年上海市国民经济和社会发展统计公报》' },
  '北京': { tag: '一线城市 · 华北中心', sourceShort: '2024年数据 · 北京市统计局《北京市2024年国民经济和社会发展统计公报》' },
  '杭州': { tag: '新一线城市 · 华东中心', sourceShort: '2024年数据 · 杭州市统计局《2024年杭州市国民经济和社会发展统计公报》' },
};
/* 城市名归一：短名/全名都认；查不到的城市返回 null（不猜，调用方回退广州） */
/* 短日子写月/日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _cityDateShortTxt(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return (dt.getMonth() + 1) + '/' + dt.getDate();
}
function _cityKey(city) {
  if (city == null) return null;
  var n = String(city);
  if (CITY_REAL_BY_CITY[n]) return n;
  if (/市$/.test(n)) { var b = n.slice(0, -1); if (CITY_REAL_BY_CITY[b]) return b; }
  return null;
}
/* 当前城市：优先读 delivery-map 的城市状态（DeliveryMap.city()），读不到默认总部所在城市广州（开局 / 地图未加载时） */
function _cityCurrent() {
  try {
    if (typeof DeliveryMap !== 'undefined' && DeliveryMap && typeof DeliveryMap.city === 'function') {
      var c = _cityKey(DeliveryMap.city());
      if (c) return c;
    }
  } catch (e) {}
  return '广州';
}
/* 取某城真实数据：city 省略/未知时默认广州（老调用兼容；capital.js 等只读广州的
 * 调用方不受切城影响） */
function cityReal(city) {
  var k = _cityKey(city);
  return CITY_REAL_BY_CITY[k || '广州'];
}
/* 游戏开局锚点日（与 store.js 的 GAME_ANCHOR_DAY 一致）：竞品净变化从这天起算 */
var CITY_ANCHOR_DAY = 214;
/* 份额历史 sidecar（不在主存档 twin_save_v1 里，另存一个小键，避免改存档格式） */
var CITY_HIST_KEY = 'twin_city_hist_v1';
var _cityHistMem = null; // 无 localStorage 时的内存兜底（测试沙箱）

/* ---- 五区商圈基数（与游戏内商圈卡 TRADES / 选址评估 BIZ.sites 同数） ---- */
var CITY_DISTRICTS = [
  /* 天河商圈：客流 12.8 万/日 · ¥128/人 · 竞品 214 家（TRADES） */
  { id: 'tianhe', name: '天河区', trade: '天河商圈', center: [113.325, 23.135], flow: 128000, spend: 128, comp: 214 },
  /* 北京路商圈：客流 11.2 万/日 · ¥86/人 · 竞品 186 家（TRADES） */
  { id: 'yuexiu', name: '越秀区', trade: '北京路商圈', center: [113.267, 23.128], flow: 112000, spend: 86, comp: 186 },
  /* 江南西商圈：客流 6.4 万/日 · ¥72/人 · 竞品 92 家（TRADES） */
  { id: 'haizhu', name: '海珠区', trade: '江南西商圈', center: [113.317, 23.095], flow: 64000, spend: 72, comp: 92 },
  /* 白云商圈：客流 5.1 万/日 · ¥64/人 · 竞品 77 家（TRADES） */
  { id: 'baiyun', name: '白云区', trade: '白云商圈', center: [113.273, 23.285], flow: 51000, spend: 64, comp: 77 },
  /* 大学城商圈：客流 4.6 万/日 · 竞品 41 家（选址评估 BIZ.sites 番禺大学城店）；
   * 人均消费无本区数，用全市均值 ¥92/人（TRADES 广州全市） */
  { id: 'panyu', name: '番禺区', trade: '大学城商圈', center: [113.360, 22.950], flow: 46000, spend: 92, comp: 41 },
];
/* ---- 深圳五区（草稿并入）：客流/人均消费/竞品数全部无真实来源，留 null，
 * 面板上显示「暂无」；区中心坐标只有福田有核实值（geobase.js 裁定值），其余 null，
 * 不编坐标。商圈名出自游戏内 expand.js PLAN_CITIES（游戏内数据，非真实来源） ---- */
var CITY_DISTRICTS_SHENZHEN = [
  { id: 'futian', name: '福田区', trade: '福田中心商圈', center: [114.057, 22.543], flow: null, spend: null, comp: null },
  { id: 'nanshan', name: '南山区', trade: '海岸城商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'luohu', name: '罗湖区', trade: '东门商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'baoan', name: '宝安区', trade: '宝安中心商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'longgang', name: '龙岗区', trade: '大运商圈', center: null, flow: null, spend: null, comp: null },
];
/* ---- 成都五区（草稿并入）：客流/人均消费/竞品数/区中心坐标全部无真实来源，留 null；
 * 商圈名出自游戏内 expand.js PLAN_CITIES（武侯/青羊/成华在游戏内无对应商圈名，trade 为 null） ---- */
var CITY_DISTRICTS_CHENGDU = [
  { id: 'jinjiang', name: '锦江区', trade: '春熙路商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'wuhou', name: '武侯区', trade: null, center: null, flow: null, spend: null, comp: null },
  { id: 'qingyang', name: '青羊区', trade: null, center: null, flow: null, spend: null, comp: null },
  { id: 'chenghua', name: '成华区', trade: null, center: null, flow: null, spend: null, comp: null },
  { id: 'gaoxin', name: '成都高新区', trade: '高新商圈', center: null, flow: null, spend: null, comp: null },
];
/* ---- 上海/北京/杭州商圈（v2.43 补齐）：商圈名出自游戏内 expand.js PLAN_CITIES
 * （游戏内候选商圈口径，非真实来源）；客流/人均消费/竞品数/商圈中心坐标全部
 * 无可靠来源，留 null，面板上显示「暂无」，不编数、不编坐标 ---- */
var CITY_DISTRICTS_SHANGHAI = [
  { id: 'lujiazui', name: '陆家嘴', trade: '陆家嘴商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'jingansi', name: '静安寺', trade: '静安寺商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'wujiaochang', name: '五角场', trade: '五角场商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'xujiahui', name: '徐家汇', trade: '徐家汇商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'hongqiao', name: '虹桥', trade: '虹桥商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'minhang', name: '闵行', trade: '闵行商圈', center: null, flow: null, spend: null, comp: null },
];
var CITY_DISTRICTS_BEIJING = [
  { id: 'sanlitun', name: '三里屯', trade: '三里屯商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'zhongguancun', name: '中关村', trade: '中关村商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'wangjing', name: '望京', trade: '望京商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'xidan', name: '西单', trade: '西单商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'chaoyangdayuecheng', name: '朝阳大悦城', trade: '朝阳大悦城商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'tongzhou', name: '通州', trade: '通州商圈', center: null, flow: null, spend: null, comp: null },
];
var CITY_DISTRICTS_HANGZHOU = [
  { id: 'hubin', name: '湖滨', trade: '湖滨商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'binjiang', name: '滨江', trade: '滨江商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'xihu', name: '西湖', trade: '西湖商圈', center: null, flow: null, spend: null, comp: null },
  { id: 'xiasha', name: '下沙', trade: '下沙商圈', center: null, flow: null, spend: null, comp: null },
];
var CITY_DISTRICTS_BY_CITY = {
  '广州': CITY_DISTRICTS, '深圳': CITY_DISTRICTS_SHENZHEN, '成都': CITY_DISTRICTS_CHENGDU,
  '上海': CITY_DISTRICTS_SHANGHAI, '北京': CITY_DISTRICTS_BEIJING, '杭州': CITY_DISTRICTS_HANGZHOU,
};
/* 深圳/成都商圈关键词 → 区（游戏内 expand.js PLAN_CITIES 的商圈名；成都「金牛」
 * 不在五区表里，故不映射，落点为 null，不硬塞进别区） */
var CITY_TRADE_DISTRICT_SHENZHEN = {
  '福田中心': 'futian', '海岸城': 'nanshan', '南山科技园': 'nanshan',
  '宝安中心': 'baoan', '龙岗大运': 'longgang', '罗湖东门': 'luohu',
};
var CITY_TRADE_DISTRICT_CHENGDU = {
  '春熙路': 'jinjiang', '太古里': 'jinjiang', '高新': 'gaoxin',
};
/* 上海/北京/杭州商圈关键词 → 商圈（游戏内 expand.js PLAN_CITIES 的商圈名） */
var CITY_TRADE_DISTRICT_SHANGHAI = {
  '陆家嘴': 'lujiazui', '静安寺': 'jingansi', '五角场': 'wujiaochang',
  '徐家汇': 'xujiahui', '虹桥': 'hongqiao', '闵行': 'minhang',
};
var CITY_TRADE_DISTRICT_BEIJING = {
  '三里屯': 'sanlitun', '中关村': 'zhongguancun', '望京': 'wangjing',
  '西单': 'xidan', '朝阳大悦城': 'chaoyangdayuecheng', '通州': 'tongzhou',
};
var CITY_TRADE_DISTRICT_HANGZHOU = {
  '湖滨': 'hubin', '滨江': 'binjiang', '西湖': 'xihu', '下沙': 'xiasha',
};
var CITY_TRADE_DISTRICT_BY_CITY = {
  '深圳': CITY_TRADE_DISTRICT_SHENZHEN, '成都': CITY_TRADE_DISTRICT_CHENGDU,
  '上海': CITY_TRADE_DISTRICT_SHANGHAI, '北京': CITY_TRADE_DISTRICT_BEIJING,
  '杭州': CITY_TRADE_DISTRICT_HANGZHOU,
};
/* 商圈名 → 区（用于扩张新店 zone 落点；荔湾/黄埔/增城不在五区表里，记 other） */
var CITY_TRADE_DISTRICT = {
  '天河': 'tianhe', '员村': 'tianhe', '珠江新城': 'tianhe', '天河城': 'tianhe',
  '越秀': 'yuexiu', '东山口': 'yuexiu', '北京路': 'yuexiu',
  '海珠': 'haizhu', '客村': 'haizhu', '江南西': 'haizhu', '丽影': 'haizhu',
  '白云': 'baiyun', '嘉禾': 'baiyun', '同和': 'baiyun', '嘉禾望岗': 'baiyun',
  '番禺': 'panyu', '大学城': 'panyu', '市桥': 'panyu', '南站': 'panyu',
  '荔湾': 'other', '上下九': 'other', '黄埔': 'other', '科学城': 'other', '大沙地': 'other',
  '增城': 'other', '新塘': 'other',
};
/* 热力图色块：沿用原 8 个示意位置（画布是示意图，非地理投影），各块挂到商圈上 */
var CITY_HEAT_BLOBS = [
  { x: .62, y: .38, trade: '天河商圈', share: 1 }, { x: .66, y: .42, trade: '北京路商圈', share: 1 },
  { x: .30, y: .55, trade: '江南西商圈', share: 1 }, { x: .45, y: .68, trade: '白云商圈', share: 1 },
  { x: .82, y: .60, trade: '科学城商圈', share: 1 }, { x: .15, y: .30, trade: '大学城商圈', share: 1 },
  { x: .88, y: .25, trade: '天河商圈', share: .35 }, { x: .50, y: .20, trade: '北京路商圈', share: .4 },
];
/* 科学城商圈（黄埔）不在五区表里，热力用其 TRADES 基数：客流 3.1 万/日 · ¥95/人 · 竞品 28 家 */
var CITY_TRADE_EXTRA = { '科学城商圈': { flow: 31000, spend: 95, comp: 28 } };
/* 天气效果文案（DynCity 不在场时的回退；数值与 dyncity 的天气
 * 经营系数表同口径：小雨外卖 +24%/到店 -8%，暴雨 +45%/-22% 等） */
var CITY_WX_FX = {
  '晴': '到店客流平稳', '多云': '客流无明显变化', '小雨': '外卖 +24% · 到店 -8%',
  '暴雨': '外卖 +45% · 到店 -22%', '雪': '火锅汤品约 +25% · 路况缓慢', '大雾': '到店 -12% · 能见度低',
  '雾': '到店 -12% · 能见度低',
  '高温': '饮品冰品约 +35% · 水电费约 +22%', '寒潮': '火锅汤品约 +32% · 夜市人流约 -38%',
};
/* 食材价格：与供应链「价格行情」图同款生成式（基数/漂移/振幅/种子一致），
 * 30 天窗口随游戏天滚动，idx = (day-1) % 30；蔬菜/海鲜无价格序列，不编 */
var CITY_PRICE_SERIES = [
  { name: '五花肉', base: 17.5, drift: 1.1, amp: .3, seed: 1 },
  { name: '鸡蛋', base: 5.05, drift: -.16, amp: .12, seed: 4 },
  { name: '大豆油', base: 9.7, drift: .12, amp: .08, seed: 7 },
  { name: '高筋面粉', base: 3.4, drift: 0, amp: .05, seed: 9 },
];

/* ---- 小工具 ---- */
function _cityHash(n) { var a = (n * 2654435761 + 97) >>> 0; a ^= a >>> 15; a = Math.imul(a, 2246822519) >>> 0; a ^= a >>> 13; return (a >>> 0) / 4294967296; }
function _cityClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _cityRound(n) { return Math.round(n); }
/* 游戏年份（走 store.js 的 gameDate；独立加载时用锚点兜底） */
function cityGameYear(day) {
  if (typeof gameDate === 'function') return gameDate(day).getFullYear();
  var dt = new Date(2026, 11, 3 + (day - CITY_ANCHOR_DAY)); return dt.getFullYear();
}
/* 今日系数：复用 SIM 已有的工作日/天气/季节/节假日系数（SIM._dayFactor） */
function cityDayFactor(day) {
  try {
    if (typeof SIM !== 'undefined' && SIM) {
      if (typeof SIM._dayFactor === 'function') return SIM._dayFactor(day);
      var wd = (typeof SIM.weekdayOf === 'function') ? SIM.weekdayOf(day) : new Date(2026, 11, 3 + (day - CITY_ANCHOR_DAY)).getDay();
      var f = {
        wk: (wd === 0 || wd === 6) ? 1.12 : 1.0,
        weather: (typeof SIM.weatherFactor === 'function') ? SIM.weatherFactor(day) : 1,
        season: (typeof SIM.seasonFactor === 'function') ? SIM.seasonFactor(day) : 1,
        holiday: (typeof SIM.holidayFactor === 'function') ? SIM.holidayFactor(day) : 1,
      };
      f.all = f.wk * f.weather * f.season * f.holiday; return f;
    }
  } catch (e) {}
  return { wk: 1, weather: 1, season: 1, holiday: 1, all: 1 };
}
/* 当日客流曲线已走掉的比例（SIM 小时客流曲线；无 SIM 时按分钟占比） */
function cityCurveFraction(day, min) {
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM._curveNorm) {
      var h = Math.floor((min || 0) / 60) % 24, f = 0;
      for (var i = 0; i < h; i++) f += SIM._curveNorm[i];
      f += (((min || 0) % 60) / 60) * SIM._curveNorm[h];
      return _cityClamp(f, 0, 1);
    }
  } catch (e) {}
  return _cityClamp((min || 0) / 1440, 0, 1);
}
/* 读 GAME / SIM 的适配（无 GAME 时回退到全局量/默认值，测试沙箱可用） */
function _cityGzStores() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.gzStoreCount === 'function') return GAME.sel.gzStoreCount();
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) return GAME.state.stores.gz || 0;
  } catch (e) {}
  try { if (typeof GAME_GZ_STORES !== 'undefined') return GAME_GZ_STORES; } catch (e) {}
  return 8;
}
function _cityTotalStores() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeCount === 'function') return GAME.sel.storeCount();
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && typeof GAME.state.stores.total === 'number') return GAME.state.stores.total;
  } catch (e) {}
  try { if (typeof GAME_STORES !== 'undefined') return GAME_STORES; } catch (e) {}
  return null; /* 无来源时返回 null，不编数；60 家聚合店不在门店表里，不能用 list.length 现数 */
}
function _cityStores() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || [];
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) return GAME.state.stores.list || [];
  } catch (e) {}
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX; } catch (e) {}
  try { if (typeof window !== 'undefined' && window.MOCK && Array.isArray(window.MOCK.stores)) return window.MOCK.stores; } catch (e) {}
  return [];
}
/* 我们在某城的门店数（游戏内真实数据）：走 GAME.sel.ourStoreCountByCity
 *（v2.4 单一口径：广州读 state.stores.gz 旧口径，其余城市现数门店登记表）；
 * GAME 未就绪时按门店表 city 字段现数，不编数 */
function _cityOurStores(city) {
  var k = _cityKey(city) || '广州';
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.ourStoreCountByCity === 'function') return GAME.sel.ourStoreCountByCity(k);
  } catch (e) {}
  if (k === '广州') return _cityGzStores();
  var n = 0, list = _cityStores();
  for (var i = 0; i < list.length; i++) {
    if (list[i] && (list[i].city === k || list[i].city === k + '市')) n++;
  }
  return n;
}
function _cityToday() {
  try { if (typeof SIM !== 'undefined' && SIM && SIM.today) return SIM.today; } catch (e) {}
  return { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };
}
/* 某店今日实时客流/营收（SIM 流量在制品；未跑流量时用上次结算值兜底） */
function _cityStoreToday(s) {
  var cust = 0, rev = 0, ord = 0;
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var f = SIM.flowState(s);
      if (f) { cust = f.todayArrived || 0; ord = f.todayPaid || 0; rev = f.todayRev || 0; }
    }
  } catch (e) {}
  if (!cust && !ord && !rev) { cust = s.todayCust || 0; ord = 0; rev = s.todayRev || 0; }
  return { cust: cust, ord: ord, rev: rev };
}

/* ---- 核心派生：市场规模 / 门店数 / 份额 ---- */
/* 年推算（真实增速）：按当前城市各自的基数与增速走；city 省略默认广州 */
function cityProjectedPopulation(year, city) { var R = cityReal(city); return Math.round(R.population * Math.pow(1 + R.populationGrowth, year - R.year)); }
function cityProjectedGdp(year, city) { var R = cityReal(city); return R.gdp * Math.pow(1 + R.gdpGrowth, year - R.year); }
function cityProjectedGdpPerCapita(year, city) { var R = cityReal(city); return Math.round(R.gdpPerCapita * Math.pow((1 + R.gdpGrowth) / (1 + R.populationGrowth), year - R.year)); }
/* 年餐饮营业额基数（按 GDP 增速往后推算）与今日市场；
 * 餐饮营业额无官方公布数的城市（深圳/成都）返回 null，不拿别人口径代用 */
function cityMarketAnnual(year, city) { var R = cityReal(city); if (!(R.cateringTurnover > 0)) return null; return R.cateringTurnover * Math.pow(1 + R.gdpGrowth, year - R.year); }
function cityMarketDay(day, city) { var a = cityMarketAnnual(cityGameYear(day), city); if (!(a > 0)) return null; return a / 365 * cityDayFactor(day).all; }
function cityMarketDaySoFar(day, min, city) { var m = cityMarketDay(day, city); if (!(m > 0)) return null; return m * cityCurveFraction(day, min); }
/* 竞品开闭店净变化：自锚点日起每天 -2..+2 家（确定性种子），累计钳制 ±600 家（广州口径） */
function cityCompetitorNet(day) {
  /* v3.29 B 组：天文/无限日按存档天数上限封顶，不逐日磨到挂死 */
  if (!(day > CITY_ANCHOR_DAY)) return 0;
  if (day > 36500) day = 36500;
  var net = 0;
  for (var d = CITY_ANCHOR_DAY; d < day; d++) net += Math.floor(_cityHash(d) * 5) - 2;
  return _cityClamp(net, -600, 600);
}
/* 全市餐饮门店数 = 2024 基数（按人口增速推算）+ 我们新开的广州店 + 竞品净变化；
 * 门店数无官方公布数的城市（深圳/成都）返回 null */
function cityStoreBase(year, city) { var R = cityReal(city); if (!(R.cateringStores > 0)) return null; return Math.round(R.cateringStores * Math.pow(1 + R.populationGrowth, year - R.year)); }
function cityStoreCount(day, city) {
  if (_cityKey(city) && _cityKey(city) !== '广州') return null;
  return Math.max(0, cityStoreBase(cityGameYear(day)) + Math.max(0, _cityGzStores() - 8) + cityCompetitorNet(day));
}
/* 我们在本市今日营收与占全市份额（按同一时段累计口径）；
 * 分子只算本市的店（v4.15 修合理性遗留：旧口径读
 * SIM.today.rev 是有档案店全国合计，混入外地店、又漏
 * 本市聚合店）：本市有档案店今日营收逐店现读，本市聚
 * 合店（本市门店数减本市有档案店数，如广州 8-2=6 家）
 * 今日还没有逐店账，按有档案店今日店均营收折算；逐店
 * 账全为零而全国今日营收已有数时，店均改按全国今日营
 * 收除有档案店数、本市有档案部分按店数占比分摊，不整
 * 笔算进本市。无全市餐饮市场基数的城市份额返回 null
 * （不编份额）。city 省略取当前城市。 */
function cityOurRevenue(city) {
  var k = _cityKey(city) || _cityCurrent();
  var list = _cityStores();
  var cityDetailed = 0, cityRev = 0, allRev = 0;
  for (var i = 0; i < list.length; i++) {
    var st = list[i];
    if (!st) continue;
    var rev = _cityStoreToday(st).rev || 0;
    allRev += rev;
    if (st.city === k || st.city === k + '市') {
      cityDetailed += 1; cityRev += rev;
    }
  }
  if (!(allRev > 0)) {
    var todayRev = _cityToday().rev || 0;
    if (!(todayRev > 0) || !list.length) return 0;
    allRev = todayRev;
    cityRev = todayRev * cityDetailed / list.length;
  }
  var aggCity = Math.max(0, _cityOurStores(k) - cityDetailed);
  var avg = list.length ? allRev / list.length : 0;
  return cityRev + aggCity * avg;
}
function cityShareCaliberText() {
  return '本市门店今日营收 ÷ 全市今日餐饮消费，同为开门至今';
}
function cityOurShare(day, min, city) {
  /* v4.18：无参调用（战略中心页眉）此前 day/min 为空，
   * 分母算出 NaN 后回落写死约数；现读当下日子时刻，
   * 分子分母同为今日开门至今，份额钳在 0..1。 */
  if (!(typeof day === 'number' && isFinite(day))) {
    try {
      if (typeof SIM !== 'undefined' && SIM && SIM.day > 0) day = SIM.day;
      else if (typeof GAME !== 'undefined' && GAME.state &&
               GAME.state.time) day = GAME.state.time.day;
      else if (typeof gDay !== 'undefined') day = gDay;
    } catch (e) {}
  }
  if (!(typeof min === 'number' && isFinite(min))) {
    try {
      if (typeof SIM !== 'undefined' && SIM &&
          typeof SIM.min === 'number') min = SIM.min;
      else if (typeof GAME !== 'undefined' && GAME.state &&
               GAME.state.time) min = GAME.state.time.min;
      else if (typeof gMin !== 'undefined') min = gMin;
    } catch (e) {}
  }
  var soFar = cityMarketDaySoFar(day, min, city);
  if (!(soFar > 0)) return null;
  return _cityClamp(cityOurRevenue(city) / soFar, 0, 1);
}

/* ---- 9 项动态信息 ---- */

/* 1. 今日客流曲线：全市餐饮客流按小时（SIM 小时曲线 × 今日系数），标当前时刻；
 * 全市客流无可信来源的城市（深圳/成都）返回 total/soFar/hours 均为 null，不编曲线 */
function cityFlowCurve(day, min, city) {
  var R = cityReal(city);
  var f = cityDayFactor(day).all;
  var nowHour = Math.floor((min || 0) / 60) % 24, nowMin = Math.floor((min || 0) % 60);
  if (!(R.cityFlowDay > 0)) return { hours: null, total: null, soFar: null, nowHour: nowHour, nowMin: nowMin, factor: f };
  var total = R.cityFlowDay * f;
  var hours = [];
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM._curveNorm) {
      for (var h = 0; h < 24; h++) hours.push(Math.round(total * SIM._curveNorm[h]));
    }
  } catch (e) {}
  if (!hours.length) for (var i = 0; i < 24; i++) hours.push(Math.round(total / 24));
  var frac = cityCurveFraction(day, min);
  return {
    hours: hours, total: Math.round(total), soFar: Math.round(total * frac),
    nowHour: Math.floor((min || 0) / 60) % 24, nowMin: Math.floor((min || 0) % 60), factor: f,
  };
}

/* 2. 天气影响：本城今日天气（与地图画面、预警结账同一口径）+
 * 经营影响文案 + 未来三日预报 + 今日大盘天气系数（SIM）。
 * DynCity 不在场时回退地图实况名与文案表。 */
function cityWeather(day, city) {
  var wf = 1;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.weatherFactor === 'function') wf = SIM.weatherFactor(day); } catch (e) {}
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxOfDay === 'function') {
      var k = _cityKey(city) || _cityCurrent();
      var w = DynCity.wxOfDay(day, { city: k });
      return { name: w.name, weather: w.weather, city: w.city, temp: w.temp, extreme: w.extreme,
        fx: (typeof DynCity.wxImpactText === 'function') ? DynCity.wxImpactText(w.weather) : (CITY_WX_FX[w.name] || '客流无明显变化'),
        outlook: (typeof DynCity.wxOutlook === 'function') ? DynCity.wxOutlook(day + 1, { city: k }, 3) : [],
        factor: wf };
    }
  } catch (e) {}
  var name = '晴', temp = null;
  try {
    if (typeof CITYREAL !== 'undefined' && CITYREAL && typeof CITYREAL.state === 'function') {
      var st = CITYREAL.state();
      if (st && st.wx) name = st.wx;
      if (st && typeof st.temp === 'number') temp = st.temp;
    }
  } catch (e) {}
  return { name: name, fx: CITY_WX_FX[name] || '客流无明显变化', temp: temp, factor: wf, outlook: [] };
}

/* 3. 各区商圈排行：今日客流/营收（商圈基数 × 今日系数）、我们门店数、竞争店数 */
/* 门店落到哪个区：city 省略默认广州（老调用兼容）；深圳/成都走本城商圈关键词
 * 映射 + 唯一核实过的区中心（福田）就近匹配，其余区中心无核实坐标，不编 */
function cityStoreDistrict(s, city) {
  if (!s) return null;
  var k = _cityKey(city);
  if (k && k !== '广州') {
    if (s.city && s.city !== k && s.city !== k + '市') return null;
    var key2 = (s.zone || '') + ' ' + (s.name || '');
    var map2 = CITY_TRADE_DISTRICT_BY_CITY[k] || {};
    for (var k2 in map2) { if (key2.indexOf(k2) >= 0) return map2[k2]; }
    /* 就近：只比 center 非 null 的区（深圳只有福田），0.12 度外不认，不硬凑 */
    var lat2 = +s.lat, lng2 = +s.lng;
    if (isFinite(lat2) && isFinite(lng2)) {
      var list2 = CITY_DISTRICTS_BY_CITY[k], best2 = null, bd2 = 0.12;
      for (var i2 = 0; i2 < list2.length; i2++) {
        var c2 = list2[i2].center;
        if (!c2) continue;
        var d2 = Math.hypot(lng2 - c2[0], lat2 - c2[1]);
        if (d2 < bd2) { bd2 = d2; best2 = list2[i2].id; }
      }
      if (best2) return best2;
    }
    return null;
  }
  /* city 字段在先：外地城市的门店（如杭州1店 zone='大学城'）绝不能因商圈
   * 关键词重名落进广州某区；无 city 字段的老数据才走后面的经纬度/关键词 */
  if (s.city && s.city !== '广州' && s.city !== '广州市') return null;
  var lat = +s.lat, lng = +s.lng;
  if (isFinite(lat) && isFinite(lng) && lat >= 22.7 && lat <= 23.6 && lng >= 112.8 && lng <= 113.9) {
    var best = null, bd = 1e9;
    var centers = CITY_DISTRICTS.concat([
      { id: 'other', center: [113.240, 23.120] }, { id: 'other', center: [113.450, 23.170] }, { id: 'other', center: [113.820, 23.280] },
    ]);
    for (var i = 0; i < centers.length; i++) {
      var d = Math.hypot(lng - centers[i].center[0], lat - centers[i].center[1]);
      if (d < bd) { bd = d; best = centers[i].id; }
    }
    return best;
  }
  var key = (s.zone || '') + ' ' + (s.name || '');
  for (var k in CITY_TRADE_DISTRICT) { if (key.indexOf(k) >= 0) return CITY_TRADE_DISTRICT[k]; }
  return null;
}
function cityDistrictStats(day, city) {
  var k = _cityKey(city) || '广州';
  var f = cityDayFactor(day).all;
  var stores = _cityStores();
  var dists = CITY_DISTRICTS_BY_CITY[k];
  var rows = dists.map(function (d, idx) {
    var ourStores = 0, ourRev = 0, ourCust = 0;
    for (var i = 0; i < stores.length; i++) {
      if (cityStoreDistrict(stores[i], k) !== d.id) continue;
      ourStores++;
      var t = _cityStoreToday(stores[i]);
      ourRev += t.rev; ourCust += t.cust;
    }
    /* 客流/人均消费/竞品数无真实来源的区（深圳/成都全部）：只展示游戏内真实的
     * 我们门店数/我们营收，其余字段留 null，面板显示「暂无」 */
    if (!(d.flow > 0)) {
      return {
        id: d.id, name: d.name, trade: d.trade, flowToday: null,
        revToday: null, spend: null, ourStores: ourStores,
        ourRev: Math.round(ourRev), ourCust: ourCust, comp: null, share: null, _idx: idx,
      };
    }
    var flowToday = Math.round(d.flow * f);
    return {
      id: d.id, name: d.name, trade: d.trade, flowToday: flowToday,
      revToday: Math.round(flowToday * d.spend), spend: d.spend, ourStores: ourStores,
      ourRev: Math.round(ourRev), ourCust: ourCust, comp: d.comp,
      share: flowToday * d.spend > 0 ? ourRev / (flowToday * d.spend) : 0, _idx: idx,
    };
  });
  /* 广州按客流倒序（旧口径）；深圳/成都无客流基数，按我们门店数倒序、其余保持草稿顺序 */
  rows.sort(function (a, b) {
    if (a.flowToday != null && b.flowToday != null) return b.flowToday - a.flowToday;
    return (b.ourStores - a.ourStores) || (a._idx - b._idx);
  });
  rows.forEach(function (r) { delete r._idx; });
  return rows;
}

/* 4. 竞争动态：竞品榜（BIZ.rivals）+ 今日竞品事件（游戏事件流）+ 我们口碑 */
function cityRivals() {
  if (typeof rivalState === 'function') rivalState();
  var list = [];
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.rivals)) list = BIZ.rivals; } catch (e) {}
  var rivals = list.map(function (r) {
    var n = 0, m = String(r[1] || '').match(/(\d+)\s*家/);
    if (m) n = +m[1];
    return { name: r[0], stores: n, dynamic: r[2] || '', threat: r[3] || '' };
  });
  var events = [];
  try {
    if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) {
      events = EVENTS.filter(function (e) {
        if (e.ic === '🆚') return true;
        var tx = e.tx || '';
        return rivals.some(function (r) { return r.name && tx.indexOf(r.name) >= 0; });
      }).slice(0, 3).map(function (e) { return { ic: e.ic, tx: e.tx, sub: e.sub }; });
    }
  } catch (e) {}
  var stores = _cityStores(), ratings = [], revStars = [];
  for (var i = 0; i < stores.length; i++) if (typeof stores[i].rating === 'number') ratings.push(stores[i].rating);
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.reviews)) revStars = BIZ.reviews.map(function (r) { return r[1]; }); } catch (e) {}
  var mean = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
  return {
    rivals: rivals, events: events,
    ourRating: ratings.length ? +mean(ratings).toFixed(1) : 0,
    ourReviewAvg: revStars.length ? +mean(revStars).toFixed(1) : 0,
    ourPositiveRate: revStars.length ? revStars.filter(function (s) { return s >= 4; }).length / revStars.length : 0,
    reviewCount: revStars.length,
    /* 全市平均口碑分：游戏里没有该数据源，不编造，调用方不展示对比 */
    cityAvgRating: null,
  };
}

/* 5. 品类热度：各品类今日单量/营收/客单价（SIM 各店实时流量按 kind 汇总） */
function cityCategoryHeat() {
  var stores = _cityStores();
  var byKind = {};
  for (var i = 0; i < stores.length; i++) {
    var s = stores[i], k = s.kind || '其他';
    if (!byKind[k]) byKind[k] = { kind: k, orders: 0, rev: 0, stores: 0 };
    byKind[k].stores++;
    var t = _cityStoreToday(s);
    byKind[k].orders += t.ord; byKind[k].rev += t.rev;
  }
  var rows = Object.keys(byKind).map(function (k) {
    var r = byKind[k];
    return { kind: k, orders: r.orders, rev: Math.round(r.rev), stores: r.stores, ticket: r.orders > 0 ? +(r.rev / r.orders).toFixed(1) : 0 };
  });
  rows.sort(function (a, b) { return b.orders - a.orders || b.rev - a.rev; });
  return rows;
}

/* 6. 食材价格指数：与供应链「价格行情」图同款（今日价 + 较昨日） */
function _cityPriceAt(s, idx) { return +(s.base + s.drift * idx / 29 + Math.sin(idx * .7 + s.seed) * s.amp).toFixed(2); }
function cityPrices(day) {
  var idx = ((day - 1) % 30 + 30) % 30, prev = (idx + 29) % 30;
  return CITY_PRICE_SERIES.map(function (s) {
    var p = _cityPriceAt(s, idx), q = _cityPriceAt(s, prev);
    return { name: s.name, price: p, change: +(p - q).toFixed(2), changePct: q ? +((p - q) / q * 100).toFixed(1) : 0 };
  });
}

/* 7. 城市事件：今日节假日（SIM 节假日系数，含名称与加成）+ 今日游戏事件 */
function cityHolidayToday(day) {
  var dt = null;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.dateOf === 'function') dt = SIM.dateOf(day); } catch (e) {}
  if (!dt) { try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {} }
  if (!dt) return null;
  var m = dt.getMonth() + 1, d = dt.getDate();
  if (m === 10 && d <= 7) return { name: '国庆', boost: 1.3 };
  if ((m === 1 && d >= 28) || (m === 2 && d <= 4)) return { name: '春节', boost: 1.15 };
  if (m === 5 && d <= 5) return { name: '五一', boost: 1.2 };
  return null;
}
function cityEventsToday(day) {
  var holiday = cityHolidayToday(day);
  try {
    if (typeof CITYREAL !== 'undefined' && CITYREAL && typeof CITYREAL.state === 'function') {
      var st = CITYREAL.state();
      if (st && st.holiday && holiday) holiday = { name: st.holiday, boost: holiday.boost };
      else if (st && st.holiday) holiday = { name: st.holiday, boost: 1 };
    }
  } catch (e) {}
  var events = [];
  try {
    if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) {
      events = EVENTS.slice(0, 4).map(function (e) { return { ic: e.ic, tx: e.tx, sub: e.sub }; });
    }
  } catch (e) {}
  return { holiday: holiday, events: events };
}

/* 8. 份额走势：每日结算历史（sidecar 存档，30 天滚动；从安装日起积累） */
function _cityHistStore() {
  try { if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') return localStorage; } catch (e) {}
  return null;
}
/* v3.17 B 组：历史读回来先清洗——坏条目（空/字符串/日子与金额
 * 不是数）丢弃，同城同日只留最后一笔，超 30 天滚动窗截断；
 * 旧写法原样返回，坏条目会让记历史与看趋势当场崩。 */
function _cityHistClean(h) {
  if (!Array.isArray(h)) return [];
  var byKey = {}, order = [];
  h.forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var day = (typeof r.day === 'number' && isFinite(r.day)) ? Math.floor(r.day) : null;
    var ourRev = (typeof r.ourRev === 'number' && isFinite(r.ourRev) && r.ourRev >= 0) ? Math.round(r.ourRev) : null;
    var city = (typeof r.city === 'number' && isFinite(r.city) && r.city > 0) ? Math.round(r.city) : null;
    if (day === null || day < 0 || day > 36500 || ourRev === null || city === null) return;
    var name = (typeof r.cityName === 'string' && r.cityName) ? r.cityName.slice(0, 16) : '广州';
    var key = name + '|' + day;
    if (!byKey[key]) order.push(key);
    byKey[key] = { day: day, cityName: name, ourRev: ourRev, city: city };
  });
  return order.map(function (k) { return byKey[k]; }).slice(-30);
}
function cityHistLoad() {
  var st = _cityHistStore();
  if (st) {
    try { var raw = st.getItem(CITY_HIST_KEY); if (raw) return _cityHistClean(JSON.parse(raw)); } catch (e) {}
    return [];
  }
  return _cityHistClean(_cityHistMem || []);
}
function cityHistSave(hist) {
  var st = _cityHistStore();
  if (st) { try { st.setItem(CITY_HIST_KEY, JSON.stringify(hist)); } catch (e) {} return; }
  _cityHistMem = hist;
}
/* 份额历史按城市分开记：city 省略时记当前城市（delivery-map 城市状态），
 * 无全市餐饮市场基数的城市不记（算不出份额）；条目里的 city 字段仍是当日的
 * 全市市场值（旧口径不动），城市名另存 cityName（老条目无此字段，视作广州） */
function cityHistRecord(city) {
  var k = _cityKey(city) || _cityCurrent();
  var last = null;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle) last = SIM.lastSettle; } catch (e) {}
  if (!last || typeof last.day !== 'number') return cityHistLoad();
  var hist = cityHistLoad();
  var day = last.day;
  for (var i = 0; i < hist.length; i++) {
    if (hist[i].day === day && (hist[i].cityName || '广州') === k) return hist;
  }
  var mkt = cityMarketDay(day, k);
  if (!(mkt > 0)) return hist;
  /* 昨日营收只记本市那几家（v4.15：旧口径记全国 68 店
   * 合计，份额走势分子与本市对不上）：逐店结算按门店
   * 所在城市现认（有档案店读门店表、聚合店读 SIM 聚合
   * 名单），认不着城市的店不进本市分子；无逐店结算时
   * 按本市门店数占全国门店数分摊昨日合计，不整笔记。 */
  var histRev = null;
  if (Array.isArray(last.perStore) && last.perStore.length) {
    var cityOf = {};
    _cityStores().forEach(function (st) {
      if (st && st.id != null) cityOf[st.id] = st.city;
    });
    try {
      if (typeof SIM !== 'undefined' && SIM && SIM._aggById) {
        Object.keys(SIM._aggById).forEach(function (id) {
          cityOf[id] = SIM._aggById[id].city;
        });
      }
    } catch (e) {}
    histRev = 0;
    last.perStore.forEach(function (r) {
      if (r && (cityOf[r.storeId] === k ||
          cityOf[r.storeId] === k + '市')) {
        histRev += r.rev || 0;
      }
    });
  }
  if (histRev == null) {
    var tot = _cityTotalStores();
    histRev = (tot > 0)
      ? (last.rev || 0) * _cityOurStores(k) / tot
      : (last.rev || 0);
  }
  hist.push({ day: day, cityName: k, ourRev: Math.round(histRev), city: Math.round(mkt) });
  if (hist.length > 30) hist.splice(0, hist.length - 30); /* v2.81 超长一次截断 */
  cityHistSave(hist);
  return hist;
}
function cityShareTrend(days, city) {
  var k = _cityKey(city) || '广州';
  var hist = cityHistLoad().filter(function (r) { return (r.cityName || '广州') === k; });
  var n = days || 7;
  var rows = hist.slice(-n).map(function (r) {
    return { day: r.day, date: (typeof fmtDateShort === 'function') ? fmtDateShort(r.day) : _cityDateShortTxt(r.day), share: r.city > 0 ? r.ourRev / r.city : 0, ourRev: r.ourRev, city: r.city };
  });
  var avg = rows.length ? rows.reduce(function (a, r) { return a + r.share; }, 0) / rows.length : 0;
  return { rows: rows, avg: avg, recorded: hist.length };
}

/* 9. 外卖 vs 堂食：今日外卖单量（SIM 配送计数）与占比 */
function cityDelivery() {
  var t = _cityToday();
  var total = t.orders || 0, deliv = t.deliv || 0;
  if (deliv > total) deliv = total;
  return { deliv: deliv, dineIn: total - deliv, total: total, delivShare: total > 0 ? deliv / total : 0 };
}

/* ---- 面板聚合值（渲染函数只读这里） ----
 * city 省略时取当前城市（delivery-map 城市状态，读不到默认广州）；
 * 缺失的真实数保持 null，渲染层显示「暂无」，不编数、不代用 */
function cityPanelValues(day, min, city) {
  var k = _cityKey(city) || _cityCurrent();
  var R = CITY_REAL_BY_CITY[k];
  var meta = CITY_META[k] || CITY_META['广州'];
  var f = cityDayFactor(day);
  var curve = cityFlowCurve(day, min, k);
  var districts = cityDistrictStats(day, k);
  var rv = cityRivals();
  var wx = cityWeather(day, k);
  var mktDay = cityMarketDay(day, k), mktDaySoFar = cityMarketDaySoFar(day, min, k);
  var mktAnnual = cityMarketAnnual(cityGameYear(day), k);
  var share = cityOurShare(day, min, k);
  return {
    day: day, min: min, year: cityGameYear(day),
    city: k, cityName: R.name, tag: meta.tag, source: R.source, sourceShort: meta.sourceShort,
    pop: R.population, popDelta: R.populationDelta, baseYear: R.year,
    gdp: R.gdp, gdpPc: R.gdpPerCapita, gdpPerCapita: R.gdpPerCapita, retail: R.retailSales,
    mktDay: mktDay, mktDaySoFar: mktDaySoFar, mktDayDelta: f.all - 1,
    mktAnnual: mktAnnual,
    stores: cityStoreCount(day, k), compNet: k === '广州' ? cityCompetitorNet(day) : null,
    entities: R.cateringEntities == null ? null : R.cateringEntities,
    storeSource: R.storeSource || null, entitiesSource: R.entitiesSource || null,
    perCapita: R.cateringPerCapita == null ? null : R.cateringPerCapita,
    gzStores: _cityGzStores(), totalStores: _cityTotalStores(), cityStores: _cityOurStores(k), ourStores: _cityOurStores(k), ourRev: cityOurRevenue(k),
    share: share, ourShare: share, factors: f,
    curve: curve, districts: districts, rivals: rv, weather: wx,
    competition: cityCompetitionLandscape(day),
    delivery: cityDelivery(), prices: cityPrices(day), events: cityEventsToday(day),
    categories: cityCategoryHeat(), shareTrend: cityShareTrend(7, k),
  };
}

/* ---- 画布绘制（调用方传 ctx；纯函数，可用假 ctx 测试） ---- */
function cityDrawHeat(ctx, W, H, day, city) {
  if (!ctx) return;
  var k = _cityKey(city) || _cityCurrent();
  var f = cityDayFactor(day).all;
  ctx.fillStyle = '#0A1A2C'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(83,183,245,.25)'; ctx.lineWidth = 5; ctx.beginPath();
  ctx.moveTo(0, H * .62); ctx.bezierCurveTo(W * .3, H * .45, W * .55, H * .75, W, H * .5); ctx.stroke();
  /* 无区客流基数的城市（深圳/成都）：热力无据可画，只留底图，不编色块 */
  var dists = cityDistrictStats(day, k);
  if (!dists.some(function (d) { return d.flowToday != null; })) { ctx.globalAlpha = 1; return; }
  var byTrade = {};
  dists.forEach(function (d) { byTrade[d.trade] = d; });
  var tradeBase = function (trade) {
    if (byTrade[trade]) return byTrade[trade].flowToday;
    if (CITY_TRADE_EXTRA[trade]) return Math.round(CITY_TRADE_EXTRA[trade].flow * f);
    return 0;
  };
  var blobs = CITY_HEAT_BLOBS.map(function (b) {
    var base = tradeBase(b.trade) * b.share;
    var d = byTrade[b.trade];
    var boost = 1 + (d ? Math.min(.3, d.ourStores * .1 + d.ourCust / 2000) : 0);
    return { x: b.x, y: b.y, flow: base * boost };
  });
  var max = 0; blobs.forEach(function (b) { if (b.flow > max) max = b.flow; });
  if (!(max > 0)) max = 1;
  blobs.forEach(function (b) {
    var it = b.flow / max;
    var col = it >= .66 ? '#FF5A4D' : it >= .33 ? '#FFB03A' : '#53B7F5';
    var r = 26 + 64 * it;
    var g = ctx.createRadialGradient(b.x * W, b.y * H, 2, b.x * W, b.y * H, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = .75; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x * W, b.y * H, r, 0, 6.29); ctx.fill();
  });
  ctx.globalAlpha = 1;
}
function cityDrawCurve(ctx, W, H, day, min, city) {
  if (!ctx) return;
  var c = cityFlowCurve(day, min, city);
  ctx.fillStyle = '#0A1A2C'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(83,183,245,.18)'; ctx.lineWidth = 1;
  for (var gy = 1; gy <= 3; gy++) { ctx.beginPath(); ctx.moveTo(0, H * gy / 4); ctx.lineTo(W, H * gy / 4); ctx.stroke(); }
  /* 无全市客流基数的城市（深圳/成都）：只画网格，不编曲线 */
  if (!c.hours) return;
  var max = 0; c.hours.forEach(function (v) { if (v > max) max = v; });
  if (!(max > 0)) max = 1;
  var px = function (h) { return h / 23 * (W - 8) + 4; };
  var py = function (v) { return H - 8 - v / max * (H - 18); };
  ctx.strokeStyle = '#F5A83D'; ctx.lineWidth = 2; ctx.beginPath();
  for (var h = 0; h < 24; h++) { if (h === 0) ctx.moveTo(px(h), py(c.hours[h])); else ctx.lineTo(px(h), py(c.hours[h])); }
  ctx.stroke();
  /* 当前时刻：金色竖线 + 圆点 */
  var nx = px(c.nowHour + c.nowMin / 60);
  ctx.strokeStyle = 'rgba(245,200,107,.85)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(nx, 4); ctx.lineTo(nx, H - 4); ctx.stroke();
  ctx.fillStyle = '#F5C86B'; ctx.beginPath();
  ctx.arc(nx, py(c.hours[c.nowHour] || 0), 3.5, 0, 6.29); ctx.fill();
}

/* ---- 入城调研事实（v2.32 城市进入策略） ----
 * 与 cityReal 不同：这里绝不回退广州。六城（广州/深圳/成都/上海/北京/杭州）
 * 都有已核实的人口 / GDP；查不到或口径分歧的项（餐饮规模、门店数、杭州社零等）
 * 保持 null，调研报告显示「暂无」，不编造；六城之外的城市 hasReal=false。
 * compPer10k = 餐饮门店数 / 常住人口（每万人），两数都有才算。 */
function cityEntryFacts(city) {
  var k = _cityKey(city);
  var dists = k ? (CITY_DISTRICTS_BY_CITY[k] || []) : [];
  if (!k) {
    return {
      city: city || null, hasReal: false, name: null, tag: null, source: null,
      population: null, gdp: null, gdpPerCapita: null, retailSales: null,
      cateringTurnover: null, cateringRetail: null, cateringIncome: null,
      cateringStores: null, cateringPerCapita: null,
      compPer10k: null, districts: [],
    };
  }
  var R = CITY_REAL_BY_CITY[k];
  var meta = CITY_META[k] || {};
  return {
    city: k, hasReal: true, name: R.name, tag: meta.tag || null,
    source: R.source, sourceShort: meta.sourceShort || null, year: R.year,
    population: R.population, gdp: R.gdp, gdpPerCapita: R.gdpPerCapita,
    retailSales: (R.retailSales == null ? null : R.retailSales),
    cateringTurnover: (R.cateringTurnover == null ? null : R.cateringTurnover),
    cateringRetail: (R.cateringRetail == null ? null : R.cateringRetail),
    cateringIncome: (R.cateringIncome == null ? null : R.cateringIncome),
    cateringStores: (R.cateringStores == null ? null : R.cateringStores),
    cateringPerCapita: (R.cateringPerCapita == null ? null : R.cateringPerCapita),
    compPer10k: (R.cateringStores > 0 && R.population > 0)
      ? +(R.cateringStores / R.population * 10000).toFixed(1) : null,
    districts: dists.map(function (d) {
      return { id: d.id, name: d.name, trade: d.trade, flow: d.flow, spend: d.spend, comp: d.comp };
    }),
  };
}

/* ---- 城市级竞争格局（v2.43 城市深化） ----
 * 只读展示，供扩张选址参考：数字全部现读游戏内真实状态——我们在各城的门店数
 * （_cityOurStores）、对手品牌在广州的门店数与价位（GAME.state.rivals，
 * competition/rivals.js 的对手状态；尚未开局播种时退读 BIZ.rivals 榜单文案）。
 * 铁律：本节只读不写——不播种对手状态、不改任何经营数字；格局强弱只作展示，
 * 不进客流计算（客流压力仍只走 rivals.js 既有系数，不双计）。
 * 对手目前只在广州有门店记录，其余五城 rivalStores/份额/价位一律 null，
 * 界面显示「暂无对手记录」，不按人口或别的城市比例推算对手数。
 * 强度口径（明示）：rivalShare = 对手广州门店 /（对手广州门店 + 我们广州门店），
 * ≥0.8 激烈、≥0.6 较强、≥0.4 中等、其余平缓；价位带按对手门店数加权的
 * priceIdx（1.0 为与我们同价）：<0.92 平价带、<1.05 中价带、其余高价带。 */
var CITY_LANDSCAPE_CITIES = ['广州', '深圳', '上海', '北京', '杭州', '成都'];
function _cityRivalBrandsReadonly() {
  /* 优先读对手真实状态（只读，不调用 rivalState() 播种，避免展示层写状态） */
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null;
    if (st && Array.isArray(st.brands) && st.brands.length) {
      return {
        source: 'state',
        brands: st.brands.map(function (b) {
          return {
            name: b.name || '', trait: b.trait || '', kind: b.kind || '',
            stores: Math.max(0, b.storesGZ || 0),
            priceIdx: (typeof b.priceIdx === 'number') ? b.priceIdx : null,
            quality: (typeof b.quality === 'number') ? b.quality : null,
          };
        }),
        closeStores: Array.isArray(st.stores)
          ? st.stores.filter(function (rs) { return rs && rs.state === '营业中'; }).length : null,
        promoStores: Array.isArray(st.stores) ? st.stores : null,
      };
    }
  } catch (e) {}
  /* 对手状态未播种（开局首帧等）：退读竞品榜文案（与 cityRivals 同一来源），
   * 榜上没有价位，priceIdx 留 null，不编 */
  try {
    if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.rivals) && BIZ.rivals.length) {
      return {
        source: 'biz',
        brands: BIZ.rivals.map(function (r) {
          var m = String(r[1] || '').match(/(\d+)\s*家/);
          return {
            name: r[0] || '', trait: '', kind: '',
            stores: m ? +m[1] : 0, priceIdx: null, quality: null,
          };
        }),
        closeStores: null, promoStores: null,
      };
    }
  } catch (e) {}
  return { source: null, brands: [], closeStores: null, promoStores: null };
}
function cityCompetitionLandscape(day) {
  var rb = _cityRivalBrandsReadonly();
  var brands = rb.brands.slice().sort(function (a, b) { return b.stores - a.stores; });
  var rivalStores = brands.reduce(function (n, b) { return n + b.stores; }, 0);
  var priced = brands.filter(function (b) { return b.priceIdx != null && b.stores > 0; });
  var pricedStores = priced.reduce(function (n, b) { return n + b.stores; }, 0);
  var priceIdx = pricedStores > 0
    ? +(priced.reduce(function (n, b) { return n + b.priceIdx * b.stores; }, 0) / pricedStores).toFixed(3)
    : null;
  var priceBand = priceIdx == null ? null
    : (priceIdx < 0.92 ? '平价带' : priceIdx < 1.05 ? '中价带' : '高价带');
  var promoCount = null;
  if (rb.promoStores && typeof day === 'number') {
    promoCount = rb.promoStores.filter(function (rs) {
      return rs && rs.state === '营业中' && rs.promoUntil && day <= rs.promoUntil;
    }).length;
  }
  var ourGZ = _cityOurStores('广州');
  var rivalShare = (rivalStores + ourGZ) > 0 ? rivalStores / (rivalStores + ourGZ) : null;
  var intensity = rivalShare == null ? null
    : (rivalShare >= 0.8 ? '激烈' : rivalShare >= 0.6 ? '较强' : rivalShare >= 0.4 ? '中等' : '平缓');
  var cities = CITY_LANDSCAPE_CITIES.map(function (k) {
    var R = CITY_REAL_BY_CITY[k];
    var our = _cityOurStores(k);
    if (k === '广州') {
      return {
        city: k, population: R.population, ourStores: our,
        rivalBrands: brands.length, rivalStores: rivalStores,
        rivalShare: rivalShare, ourShare: rivalShare == null ? null : 1 - rivalShare,
        priceIdx: priceIdx, priceBand: priceBand,
        closeStores: rb.closeStores, promoCount: promoCount,
        intensity: intensity,
        note: brands.length
          ? ('对手在广州共 ' + rivalStores + ' 家店，我们 ' + our + ' 家' +
             (priceBand ? '，对手价位多在' + priceBand : '') + '。')
          : '广州暂无对手记录。',
      };
    }
    return {
      city: k, population: R.population, ourStores: our,
      rivalBrands: null, rivalStores: null,
      rivalShare: null, ourShare: null,
      priceIdx: null, priceBand: null,
      closeStores: null, promoCount: null,
      intensity: '暂无对手记录',
      note: k + '还没有对手门店的记录，我们在当地有 ' + our + ' 家店，选址先看城市规模与商圈。',
    };
  });
  return {
    day: (typeof day === 'number') ? day : null,
    source: rb.source,
    cities: cities,
    guangzhou: {
      brands: brands, rivalStores: rivalStores, ourStores: ourGZ,
      rivalShare: rivalShare, priceIdx: priceIdx, priceBand: priceBand,
      closeStores: rb.closeStores, promoCount: promoCount, intensity: intensity,
    },
    note: '选址时可参考各城对手多少、价位高低。',
  };
}
/* 单城格局行（城市总览/选址评估取一行用；未知城市返回 null，不回退广州） */
function cityCompetitionCity(city, day) {
  var k = _cityKey(city);
  if (!k) return null;
  var rows = cityCompetitionLandscape(day).cities;
  for (var i = 0; i < rows.length; i++) if (rows[i].city === k) return rows[i];
  return null;
}

var CITYSTATS = {
  REAL: CITY_REAL, REAL_SHENZHEN: CITY_REAL_SHENZHEN, REAL_CHENGDU: CITY_REAL_CHENGDU,
  REAL_SHANGHAI: CITY_REAL_SHANGHAI, REAL_BEIJING: CITY_REAL_BEIJING, REAL_HANGZHOU: CITY_REAL_HANGZHOU,
  REAL_BY_CITY: CITY_REAL_BY_CITY, META: CITY_META,
  DISTRICTS: CITY_DISTRICTS, DISTRICTS_SHENZHEN: CITY_DISTRICTS_SHENZHEN,
  DISTRICTS_CHENGDU: CITY_DISTRICTS_CHENGDU,
  DISTRICTS_SHANGHAI: CITY_DISTRICTS_SHANGHAI, DISTRICTS_BEIJING: CITY_DISTRICTS_BEIJING,
  DISTRICTS_HANGZHOU: CITY_DISTRICTS_HANGZHOU, DISTRICTS_BY_CITY: CITY_DISTRICTS_BY_CITY,
  LANDSCAPE_CITIES: CITY_LANDSCAPE_CITIES,
  competitionLandscape: cityCompetitionLandscape, competitionCity: cityCompetitionCity,
  HIST_KEY: CITY_HIST_KEY,
  real: cityReal, currentCity: _cityCurrent,
  gameYear: cityGameYear, dayFactor: cityDayFactor, curveFraction: cityCurveFraction,
  marketAnnual: cityMarketAnnual, marketDay: cityMarketDay, marketDaySoFar: cityMarketDaySoFar,
  competitorNet: cityCompetitorNet, storeBase: cityStoreBase, storeCount: cityStoreCount,
  ourRevenue: cityOurRevenue, ourShare: cityOurShare, ourStores: _cityOurStores,
  projectedPopulation: cityProjectedPopulation, projectedGdp: cityProjectedGdp, projectedGdpPerCapita: cityProjectedGdpPerCapita,
  flowCurve: cityFlowCurve, weather: cityWeather, districtStats: cityDistrictStats,
  storeDistrict: cityStoreDistrict, rivals: cityRivals, categoryHeat: cityCategoryHeat,
  prices: cityPrices, eventsToday: cityEventsToday, holidayToday: cityHolidayToday,
  histLoad: cityHistLoad, histRecord: cityHistRecord, shareTrend: cityShareTrend,
  delivery: cityDelivery, panelValues: cityPanelValues, entryFacts: cityEntryFacts,
  drawHeat: cityDrawHeat, drawCurve: cityDrawCurve,
};
