/* ================= 3D门店装修与动线布局（sandbox/storeops/decor3d.js 拼入，务必与源文件同步改） =================
 * 老板亲手摆店面：在 14×10 的店堂地面上放卡座、桌椅、后厨设备、收银吧台、
 * 绿植与灯光墙面，摆成什么样，店里就照什么样营业。
 * 状态挂门店对象本身（store.decor3d，随门店表进档）：没应用过的店没有这个
 * 字段，来客系数恒 1，开局数字与旧档一模一样；应用过的店按摆法算出的
 * 来客系数走 decor3dTrafficFactor 一个出口，供经营结算乘入。
 * 钱只走 GAME.mut.money.spend：应用时按「整店造价 − 上次已付造价」的差额
 * 真扣现金（摆得更便宜不退钱，差额为 0 不扣）；预检不过一分钱不动、
 * 店里什么都不改。摆法模板存在 GAME.state.decorTemplates，随档走。
 * 墙面与地面风格随每家店自己的摆法存（store.decor3d.style）：开局的
 * 暖白抹灰 + 原木地板是默认样子、不另收费也不另存字段，旧档进来
 * 一模一样；换了别的风格，造价并进整店造价一起按差额扣，档次只
 * 进环境舒适度一处，再顺着来客系数同一个出口走、封顶不变。
 * 摆法模板一并记下保存那一刻的墙面地面（默认样子同样不另存
 * 字段）：套用模板时摆法与墙面地面一起换到预览里，点「应用
 * 装修」时家具与风格造价合并按差额真扣；没记风格的旧模板按
 * 开局样子套用，不另收风格的钱。
 * 时段氛围（v2.99）：清晨/午市/黄昏/夜宵四档只换店堂光影与
 * 店里人气样子，方便老板看这家店一天里不同时候的样子；不进
 * 经营数值、不扣钱、不进存档（只记在装修界面当次打开期间，
 * 关掉再进来回到午市），旧档零变化，默认午市与从前一模一样。
 * 家具库扩充（v3.00）：新增包间隔断、儿童游乐角、自助调料台、
 * 等位长椅、明档玻璃柜、绿植墙六件，归进原有五类；造价、座位
 * 与舒适分照旧口径进整店造价与环境舒适度，再顺来客系数同一
 * 个出口走、封顶不变。默认摆法不含新件，开局与旧档零变化；
 * 摆了新件的店存档照常读，坏件照常逐件清洗。
 * 门头招牌定制（v3.02）：品牌发光字是开局样子、不另收费也不
 * 另存字段，旧档进来一模一样；原木雕刻字/霓虹灯管字/金属
 * 立体字带造价，招牌上写这家店自己的店名。造价与家具、墙面
 * 地面合并按差额真扣，档次只进环境舒适度一处、顺来客系数
 * 同一个出口走、封顶不变；摆法模板一并记下招牌样子，没记
 * 招牌的旧模板按开局样子套用、不另收招牌的钱。时段氛围下
 * 招牌亮度随档变化，夜宵最亮。
 * 橱窗陈列与外摆区（v3.03）：家具库新添「橱窗外摆」一类，
 * 菜品/烘焙/绿植花艺三种橱窗与外摆餐桌椅、遮阳伞、隔离
 * 花箱围栏六件。外摆座位真实计入总座位（日客流上限跟着
 * 走），橱窗与外摆的档次只进环境舒适度一处，再顺来客
 * 系数同一个出口走、封顶 0.92–1.10 不变，不另开一条来客
 * 通道防双计。默认摆法不含新件，开局 49 座/动线 87 与
 * 旧档零变化；摆了新件的店存档照常读，坏件照常逐件清洗。
 * 时段氛围下橱窗灯带与外摆串灯随档变化，夜宵最亮。
 * 门店面积分档布局（v3.04）：照真实连锁门店分小店/标准店/
 * 大店/旗舰店四档，店面大小、长宽、后厨出品与堂食等位分区、
 * 默认摆法座位数都随面积走（约 3.2–3.3㎡ 一座）；后厨出品
 * 占比小店高、大店低，大店与旗舰店另有包间区、临街橱窗与
 * 外摆。招牌、墨绿与原木暖白黄铜的品牌样子四档一模一样，
 * 只变布局不变招牌。标准店就是从前的 14×10 与默认摆法，
 * 49 座/动线 87 一字不改；没应用过摆法的店来客恒 1，开局
 * 经营数字零变化。已应用的旧摆法不冲掉：店面比旧摆法还小
 * 时先按旧格局留着，老板重新摆过再回到这家店的真实大小。
 * 墙面地面与门头招牌的整店造价随店面大小走，预算限额照旧
 * 随面积算；舒适档次只进环境舒适度一处、顺来客系数同一
 * 个出口封顶 0.92–1.10，不另开通道防双计。店里的人按
 * 进门等位、收银点单、取餐上菜、堂食就餐的真实动线活动，
 * 端托盘的店员与刚进门的客人沿着走得通的路走，摆法把路
 * 堵死了就走不过去，与动线通畅度同一回事。
 * 营业高峰（v3.10）：顶栏在昼夜四档外加一个「营业高峰」开关，
 * 默认关着、进来与从前一模一样；打开后按这家店真实的日客流、
 * 这套摆法的座位数与动线通畅度，看高峰时段店里的样子——
 * 叫号屏正叫几号、等位区多少人、座位翻台快不快、后厨明档
 * 出餐口堵不堵、服务员端菜跑多勤。动线摆得差，等位排得更长、
 * 出餐口更堵，界面当场把原因说给老板听。纯视觉与只读派生：
 * 不改经营数值、不扣钱、不进存档，关掉就回到平常样子。
 * 细节密度（v3.10）：桌面摆台补齐、菜单立牌、等位叫号屏、
 * 后厨蒸汽与灶火、玻璃幕墙外街道行人车流剪影，全是程序化
 * 摆出来的，不贴实景图；件数有硬上限、只降不升，画面慢了
 * 先减细节再停动作，关界面一并释放，减少动态时静止呈现。
 * 门店临街外观层：顶栏「店内/店外」切换，店外站到街边看
 * 临街立面、品牌字加业态的招牌带与侧招灯箱、橱窗陈列、
 * 外摆位与门口等位区，面宽开间随面积四档、立面雨棚随
 * 墙面风格与品牌色、招牌随门头招牌样子，Esc 或点「店内」
 * 回店里接着摆家具。纯呈现不另造账、不扣钱、不进存档，
 * 默认店内进来与从前一模一样，开局与旧档零变化。
 * 界面文案只写店里世界的事（摆什么、花多少钱、客人走得顺不顺），
 * 不写实现口径。就绪旗 DECOR3D_READY：函数声明会提升、var 初始化不会，
 * 守卫只认它。
 */
var DECOR3D_READY = false;

/* ================= 参数区（v2.90 定案，函数内不散写） ================= */
var DECOR3D_COLS = 14;                 // 店堂地面横向格数
var DECOR3D_ROWS = 10;                 // 店堂地面纵向格数（z=0 后厨一侧，z=9 店门一侧）
var DECOR3D_PARAMS = {
  /* 预算限额 = 150000 + 面积×600，取整到千。160㎡ → ¥246,000。 */
  budgetBase: 150000, budgetPerSqm: 600, budgetRound: 1000, areaDefault: 160, areaCap: 360,
  /* 动线通畅度：占地率、从店门出发走得到多少地面、窄口多少，三样合算。
   * 空店 100；默认摆法 87；摆满堵死显著低。 */
  flowOccStart: 0.45, flowOccPow: 1.2, flowOccK: 72,
  flowReachK: 55, flowNarrowK: 25,
  flowEntranceOne: 8, flowEntranceBoth: 18, flowKitchenCut: 12,
  /* 翻台率加成：动线越顺、座位疏密越接近每格 0.34 座，翻台越快。 */
  turnFlowBase: 62, turnFlowK: 0.0042, turnDensityIdeal: 0.34, turnDensityK: 0.18,
  turnMin: -0.05, turnMax: 0.20,
  /* 后厨出餐进翻台（v3.13 因果）：灶台/明档/烤箱/切配的出餐
   * 能力与座位相称程度只进翻台率这一个出口，再顺翻台进
   * 来客意愿与日客流上限，不另开通道、不双计。每档默认
   * 摆法正相称（kitchenRatio=1、增量 0，开局零变化）；
   * 增量封顶 ±3 个百分点，灶台摆满也加不到天上去。 */
  kitchenTurnK: 0.03, kitchenTurnCap: 0.03,
  /* 环境舒适度：空店 3 分，软装绿植灯光越到位越往 5 分靠，边际递减。 */
  comfortBase: 3, comfortSpan: 2, comfortScale: 1.15,
  /* 日客流上限：每座每天约 5.8 人次，翻台快慢再乘一截。 */
  dailyPerSeat: 5.8,
  /* 来客系数：以默认摆法为原点校准（默认摆法恒约 1.00，开局不突变），
   * 动线/舒适/翻台比默认好就来客多一截，反之少一截，钳 0.92–1.10。 */
  trafficFlow0: 87, trafficComfort0: 4.68, trafficTurn0: 0.1032,
  trafficFlowK: 0.0022, trafficComfortK: 0.03, trafficTurnK: 0.35,
  trafficMin: 0.92, trafficMax: 1.10,
  templateCap: 12,                     // 摆法模板最多存 12 套
};

/* 门店面积分档（v3.04）：档位贴着店里现有的面积数据定——
 * 茶饮 40–80㎡、粉面米线面馆 80–150㎡、烘焙 80–200㎡、
 * 快餐 150–250㎡、烧烤酒馆 200–350㎡，开局八家店 180–328㎡，
 * 装修扩面最多到 360㎡。小店 40–119㎡、标准店 120–199㎡
 * （开局 180㎡ 的店与从前一模一样）、大店 200–319㎡、旗舰店
 * 320㎡ 起。面积读不出或小得不合常理（不足 40㎡）按标准店
 * 摆，不拿坏数把店面缩没了。
 * 每档店面格数与默认座位按约 3.2–3.3㎡ 一座配（小店代表
 * 80㎡/25 座、标准店 160㎡/49 座、大店 260㎡/80 座、旗舰店
 * 360㎡/110 座），与真实连锁门店一座占的地面相称。后厨
 * 出品区都是靠后墙两排，占比随店面变大而变小（25%/20%/
 * 17%/14%）；大店与旗舰店右侧隔出包间区，临街一排留橱窗
 * 与外摆。baseFlow/baseComfort/baseTurn 是这一档默认摆法
 * 本身的动线/舒适/翻台，来客系数以本档默认摆法为原点，
 * 店面大本身不白送来客，大店的好处在座位与日客流上限。
 * styleMul/signMul：墙面地面整店造价随店面大小走、门头
 * 招牌随临街面宽窄走，标准店都是 1，与从前一分不差。 */
var DECOR3D_TIERS = [
  { id: 'small', name: '小店', areaMin: 40, areaMax: 119, areaRep: 80,
    cols: 10, rows: 8, seatsRep: 25, kitchenRows: 2, frontRows: 1,
    privateZone: null, styleMul: 0.55, signMul: 0.75,
    baseFlow: 87, baseComfort: 4.22, baseTurn: 0.1000, baseKitchen: 1.8,
    desc: '店面紧凑，后厨出品占的地方多，堂食摆得精巧，等位就在门边' },
  { id: 'standard', name: '标准店', areaMin: 120, areaMax: 199, areaRep: 160,
    cols: 14, rows: 10, seatsRep: 49, kitchenRows: 2, frontRows: 2,
    privateZone: null, styleMul: 1, signMul: 1,
    baseFlow: 87, baseComfort: 4.68, baseTurn: 0.1032, baseKitchen: 1.7,
    desc: '后厨出品靠后墙，堂食分区摆开，收银与等位挨着店门' },
  { id: 'large', name: '大店', areaMin: 200, areaMax: 319, areaRep: 260,
    cols: 18, rows: 12, seatsRep: 80, kitchenRows: 2, frontRows: 2,
    privateZone: { x: 13, z: 7, w: 5, d: 2 }, styleMul: 1.55, signMul: 1.3,
    baseFlow: 85, baseComfort: 4.90, baseTurn: 0.0911, baseKitchen: 2.5,
    desc: '堂食宽敞，右侧隔出包间，临街有橱窗，等位区坐得开' },
  { id: 'flagship', name: '旗舰店', areaMin: 320, areaMax: Infinity, areaRep: 360,
    cols: 22, rows: 14, seatsRep: 110, kitchenRows: 2, frontRows: 3,
    privateZone: { x: 18, z: 7, w: 4, d: 2 }, styleMul: 2.15, signMul: 1.55,
    baseFlow: 91, baseComfort: 4.97, baseTurn: 0.1187, baseKitchen: 3.5,
    desc: '后厨双灶台出品，堂食、包间、儿童角与临街外摆各成一区' },
];
var _d3TierById = Object.create(null);
DECOR3D_TIERS.forEach(function (t) { _d3TierById[t.id] = t; });
/* 后厨出餐口权重（v3.13）：灶台是主力出餐口，明档现切现做
 * 次之，烤箱与切配是帮手；与营业高峰后厨忙碌同一套相对
 * 口径（26/14/12/6 归一），两处说的是一回事。 */
var DECOR3D_KITCHEN_W = { stove: 1, mingdang: 0.55, oven: 0.45, prep: 0.25 };
/* 清洗一份后厨工位读数：只认四种出餐口，坏数回 0、封顶 64，
 * 原型键之类的杂字段不带进来。 */
function _d3KitchenStationsClean(raw) {
  var out = { stove: 0, oven: 0, mingdang: 0, prep: 0 };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.keys(out).forEach(function (k) {
    var v = raw[k];
    out[k] = (typeof v === 'number' && isFinite(v) && v > 0)
      ? Math.min(64, Math.floor(v)) : 0;
  });
  return out;
}

/* 家具与设备库：cat 六类 seats 桌椅卡座 / kitchen 后厨设备 /
 * counter 收银吧台 / green 软装绿植 / light 灯光墙面 /
 * storefront 橱窗外摆（zone 标橱窗 window 还是外摆 outdoor，
 * 只供底部报临街面样子，数值仍只走座位与舒适度两处）。
 * w/d 为占地格数（rot 90/270 时互换）；comfort 为舒适加分；
 * price 为单件造价（元），seats 为座位数。 */
var DECOR3D_CATALOG = [
  { id: 'booth4',     cat: 'seats',   name: '原木四人卡座',   price: 2400,  seats: 4, w: 2, d: 2, comfort: 0.12, desc: '靠墙一格一格坐，聊天不吵' },
  { id: 'table2',     cat: 'seats',   name: '原木双人桌椅',   price: 1200,  seats: 2, w: 2, d: 1, comfort: 0.05, desc: '占地小，翻台快' },
  { id: 'boothRound', cat: 'seats',   name: '半圆合围桌卡座', price: 3800,  seats: 6, w: 3, d: 2, comfort: 0.15, desc: '一家人围坐，私密性好' },
  { id: 'stool',      cat: 'seats',   name: '高脚吧台椅',     price: 450,   seats: 1, w: 1, d: 1, comfort: 0.02, desc: '一人食不占桌' },
  { id: 'booth6',     cat: 'seats',   name: '六人长卡座',     price: 4600,  seats: 6, w: 3, d: 2, comfort: 0.14, desc: '聚餐拼桌，坐得开' },
  { id: 'table4',     cat: 'seats',   name: '四人方桌',       price: 2600,  seats: 4, w: 2, d: 2, comfort: 0.08, desc: '正餐家常，摆盘宽敞' },
  { id: 'stove',      cat: 'kitchen', name: '商用猛火灶台',   price: 12800, seats: 0, w: 3, d: 1, comfort: 0.00, desc: '火力足，出餐快' },
  { id: 'fridge',     cat: 'kitchen', name: '双门冷藏柜',     price: 9600,  seats: 0, w: 2, d: 1, comfort: 0.00, desc: '食材保鲜，取用顺手' },
  { id: 'prep',       cat: 'kitchen', name: '切配工作台',     price: 5200,  seats: 0, w: 2, d: 1, comfort: 0.01, desc: '切配摆盘一条线' },
  { id: 'sink',       cat: 'kitchen', name: '双槽洗碗池',     price: 4800,  seats: 0, w: 2, d: 1, comfort: 0.00, desc: '洗消分区，干净利落' },
  { id: 'oven',       cat: 'kitchen', name: '商用烤箱',       price: 11800, seats: 0, w: 2, d: 1, comfort: 0.01, desc: '烘烤出品，香气招客' },
  { id: 'cashier',    cat: 'counter', name: '智能收银主吧台', price: 8800,  seats: 0, w: 3, d: 1, comfort: 0.03, desc: '点单结账快，队伍不堵门' },
  { id: 'bar',        cat: 'counter', name: '酒水吧台',       price: 7600,  seats: 0, w: 3, d: 1, comfort: 0.06, desc: '现调饮品，配高脚椅' },
  { id: 'display',    cat: 'counter', name: '冷藏展示柜',     price: 6800,  seats: 0, w: 2, d: 1, comfort: 0.04, desc: '甜品凉菜看得见，顺手加单' },
  { id: 'pickup',     cat: 'counter', name: '外卖取餐台',     price: 4200,  seats: 0, w: 2, d: 1, comfort: 0.02, desc: '骑手取餐不进堂食区' },
  { id: 'sauceBar',   cat: 'counter', name: '自助调料台',     price: 3800,  seats: 0, w: 2, d: 1, comfort: 0.04, desc: '蘸料小菜自己取，口味自己调' },
  { id: 'mingdang',   cat: 'counter', name: '明档玻璃柜',     price: 9800,  seats: 0, w: 3, d: 1, comfort: 0.07, desc: '现切现做看得见，客人吃得放心' },
  { id: 'shelf',      cat: 'green',   name: '隔断绿植书架',   price: 1600,  seats: 0, w: 2, d: 1, comfort: 0.06, desc: '隔出小天地，隐私更好' },
  { id: 'plant',      cat: 'green',   name: '落地绿植',       price: 650,   seats: 0, w: 1, d: 1, comfort: 0.08, desc: '角落添生气' },
  { id: 'planter',    cat: 'green',   name: '花槽隔断',       price: 1900,  seats: 0, w: 2, d: 1, comfort: 0.10, desc: '分区又养眼' },
  { id: 'sofa',       cat: 'green',   name: '等位沙发',       price: 3600,  seats: 2, w: 2, d: 1, comfort: 0.12, desc: '等位坐得住，不流失' },
  { id: 'boothScreen', cat: 'green',  name: '包间隔断',       price: 2200,  seats: 0, w: 2, d: 1, comfort: 0.09, desc: '隔出包间小天地，谈事不被打扰' },
  { id: 'kidsCorner', cat: 'green',   name: '儿童游乐角',     price: 4200,  seats: 0, w: 2, d: 2, comfort: 0.14, desc: '带娃的客人坐得住，孩子有地方玩' },
  { id: 'waitBench',  cat: 'green',   name: '等位长椅',       price: 2800,  seats: 3, w: 3, d: 1, comfort: 0.09, desc: '排队时有地方坐，等位不流失' },
  { id: 'pendant',    cat: 'light',   name: '吊灯',           price: 950,   seats: 0, w: 1, d: 1, comfort: 0.08, desc: '暖光打在桌面上，菜更香' },
  { id: 'brandwall',  cat: 'light',   name: '品牌形象墙',     price: 6800,  seats: 0, w: 3, d: 1, comfort: 0.10, desc: '进门第一眼就认出招牌' },
  { id: 'neon',       cat: 'light',   name: '霓虹灯牌',       price: 2900,  seats: 0, w: 2, d: 1, comfort: 0.06, desc: '夜里老远看得见' },
  { id: 'greenWall',  cat: 'light',   name: '绿植墙',         price: 5600,  seats: 0, w: 3, d: 1, comfort: 0.13, desc: '一整面绿意，进门心情就好' },
  { id: 'dishWindow', cat: 'storefront', zone: 'window', name: '菜品展示橱窗', price: 8600, seats: 0, w: 3, d: 1, comfort: 0.11, desc: '招牌菜摆在临街玻璃后，路过的人一眼就馋' },
  { id: 'bakeryWindow', cat: 'storefront', zone: 'window', name: '烘焙面包橱窗', price: 7200, seats: 0, w: 3, d: 1, comfort: 0.10, desc: '刚出炉的面包排在橱窗里，香气飘到街上' },
  { id: 'greenWindow', cat: 'storefront', zone: 'window', name: '绿植花艺橱窗', price: 5800, seats: 0, w: 2, d: 1, comfort: 0.12, desc: '鲜花绿植装点临街面，客人进门心情就好' },
  { id: 'outdoorSet', cat: 'storefront', zone: 'outdoor', name: '外摆餐桌椅', price: 3200, seats: 4, w: 2, d: 2, comfort: 0.09, desc: '临街摆开一桌，吹着风吃饭更惬意' },
  { id: 'shadeUmbrella', cat: 'storefront', zone: 'outdoor', name: '遮阳伞', price: 2600, seats: 0, w: 2, d: 2, comfort: 0.08, desc: '大伞撑开一片阴凉，午市坐在外面不怕晒' },
  { id: 'flowerFence', cat: 'storefront', zone: 'outdoor', name: '隔离花箱围栏', price: 2400, seats: 0, w: 3, d: 1, comfort: 0.10, desc: '花箱围出外摆的边界，街面整齐又好看' },
];
var DECOR3D_CATS = [
  { id: 'seats', name: '桌椅卡座' },
  { id: 'kitchen', name: '后厨设备' },
  { id: 'counter', name: '收银吧台' },
  { id: 'green', name: '软装绿植' },
  { id: 'light', name: '灯光墙面' },
  { id: 'storefront', name: '橱窗外摆' },
];

/* 墙面与地面风格（v2.96）：每种带整店造价与舒适加分（进环境舒适度
 * 的软装分里一起算，边际递减照旧）。默认两种是店里开局的样子，
 * 造价 0、舒适加分 0，选它们等于没换；swatch 是风格卡上的材质
 * 小样配色，界面照着画色块纹理。 */
var DECOR3D_WALL_STYLES = [
  { id: 'warmPlaster', name: '暖白抹灰', price: 0, comfort: 0,
    desc: '店里开局的暖白墙，干净明亮，不另收费',
    swatch: 'linear-gradient(145deg,#f7efdd,#e8dcc4)' },
  { id: 'greenPanel', name: '墨绿墙板', price: 12800, comfort: 0.16,
    desc: '墨绿墙板配黄铜线条，客人坐下更放松，环境舒适度更高',
    swatch: 'repeating-linear-gradient(90deg,#1e5c40 0 26px,#174a33 26px 28px,#c9a24b 28px 29px)' },
  { id: 'woodSlat', name: '原木格栅', price: 16800, comfort: 0.20,
    desc: '一排排原木格栅上墙，暖意足，环境舒适度更高',
    swatch: 'repeating-linear-gradient(90deg,#c79a63 0 10px,#8f5c33 10px 13px,#e2b47c 13px 15px)' },
  { id: 'brandBrick', name: '品牌砖墙', price: 14800, comfort: 0.18,
    desc: '红砖墙配行无疆招牌，进门就认得出，环境舒适度更高',
    swatch: 'repeating-linear-gradient(0deg,#a8503a 0 14px,#e8dcc8 14px 16px),repeating-linear-gradient(90deg,#b45a40 0 34px,#e8dcc8 34px 36px)' },
];
var DECOR3D_FLOOR_STYLES = [
  { id: 'oakFloor', name: '原木地板', price: 0, comfort: 0,
    desc: '店里开局的原木地板，脚感温润，不另收费',
    swatch: 'repeating-linear-gradient(0deg,#c9955c 0 16px,#8a5a30 16px 18px,#c08d54 18px 34px,#8a5a30 34px 36px)' },
  { id: 'greyStone', name: '浅灰石材', price: 18800, comfort: 0.20,
    desc: '浅灰石材地面，灯光映在地上，环境舒适度更高',
    swatch: 'linear-gradient(135deg,#d8d5cc 0%,#b9b6ac 45%,#e3e0d6 70%,#a9a69c 100%)' },
  { id: 'checkerTile', name: '黑白拼砖', price: 15800, comfort: 0.16,
    desc: '黑白拼砖一格一格，复古利落，环境舒适度更高',
    swatch: 'conic-gradient(#2b2f33 25%,#f5f1e6 0 50%,#2b2f33 0 75%,#f5f1e6 0) 0 0/36px 36px' },
  { id: 'darkWood', name: '深色木纹', price: 13800, comfort: 0.14,
    desc: '深色木纹地板，沉稳压得住场，环境舒适度更高',
    swatch: 'repeating-linear-gradient(0deg,#6b4226 0 16px,#3f2716 16px 18px,#7a4e2c 18px 34px,#3f2716 34px 36px)' },
];
var DECOR3D_DEFAULT_STYLE = { wall: 'warmPlaster', floor: 'oakFloor' };
var _d3WallById = Object.create(null);
DECOR3D_WALL_STYLES.forEach(function (s) { _d3WallById[s.id] = s; });
var _d3FloorById = Object.create(null);
DECOR3D_FLOOR_STYLES.forEach(function (s) { _d3FloorById[s.id] = s; });

/* 认一套墙面地面风格：认不出的部分回到开局样子（坏档清洗与读
 * 存档走这里）；没给（undefined）表示沿用这家店已应用的风格，
 * 给了 null 表示明确用开局样子；只给一面（只换墙面或只换地面）
 * 时另一面沿用这家店现用的，不悄悄丢掉已付过钱的那一面。 */
function decor3dStyleOf(style, store) {
  var curRaw = (store && store.decor3d && typeof store.decor3d === 'object' &&
    store.decor3d.style && typeof store.decor3d.style === 'object')
    ? store.decor3d.style : {};
  var cur = {
    wall: _d3WallById[curRaw.wall] ? curRaw.wall : DECOR3D_DEFAULT_STYLE.wall,
    floor: _d3FloorById[curRaw.floor] ? curRaw.floor : DECOR3D_DEFAULT_STYLE.floor,
  };
  if (style === undefined) return cur;
  if (style === null) {
    return { wall: DECOR3D_DEFAULT_STYLE.wall, floor: DECOR3D_DEFAULT_STYLE.floor };
  }
  var s = (typeof style === 'object' && !Array.isArray(style)) ? style : {};
  return {
    wall: s.wall === undefined ? cur.wall
      : (_d3WallById[s.wall] ? s.wall : DECOR3D_DEFAULT_STYLE.wall),
    floor: s.floor === undefined ? cur.floor
      : (_d3FloorById[s.floor] ? s.floor : DECOR3D_DEFAULT_STYLE.floor),
  };
}
function _d3StyleIsDefault(style) {
  var s = decor3dStyleOf(style);
  return s.wall === DECOR3D_DEFAULT_STYLE.wall && s.floor === DECOR3D_DEFAULT_STYLE.floor;
}
/* 应用时认风格：给了就得是认得出的墙面/地面，认不出整笔不办，
 * 不悄悄换成别的样子扣钱（读存档的清洗才走回退）。 */
function _d3StyleInputOk(style) {
  if (style === undefined || style === null) return true;
  if (typeof style !== 'object' || Array.isArray(style)) return false;
  if (style.wall !== undefined && !_d3WallById[style.wall]) return false;
  if (style.floor !== undefined && !_d3FloorById[style.floor]) return false;
  return true;
}
/* 整店造价随店面大小走（v3.04）：同样一套墙面地面，店面
 * 越大铺得越多、花的钱越多；不给店就按标准店算，与从前
 * 一分不差。取整到百元，账面干净。 */
function decor3dStyleCost(style, store) {
  var s = decor3dStyleOf(style);
  var base = _d3WallById[s.wall].price + _d3FloorById[s.floor].price;
  if (!base || !store) return base;
  return Math.round(base * decor3dPlanOf(store).styleMul / 100) * 100;
}
function _d3StyleComfort(style) {
  var s = decor3dStyleOf(style);
  return _d3WallById[s.wall].comfort + _d3FloorById[s.floor].comfort;
}

/* 门头招牌风格（v3.02）：每种带整店造价与舒适加分（进环境
 * 舒适度的软装分里与墙面地面一起算，边际递减照旧）。品牌
 * 发光字是店里开局的样子，造价 0、舒适加分 0，选它等于没
 * 换；swatch 是招牌卡上的材质小样配色，界面照着画色块，
 * 卡上还会把这家店的店名写在小样上先看看。招牌随每家店
 * 自己的摆法存（store.decor3d.sign），开局样子不另存字段。 */
var DECOR3D_SIGN_STYLES = [
  { id: 'brandGlow', name: '品牌发光字', price: 0, comfort: 0,
    desc: '店里开局的墨绿招牌，奶油色发光字写着店名，不另收费',
    swatch: 'linear-gradient(145deg,#1e6b47,#123d29)' },
  { id: 'woodCarved', name: '原木雕刻字', price: 9800, comfort: 0.10,
    desc: '原木板上雕出店名，暖黄小灯照着，街坊看着亲切，环境舒适度更高',
    swatch: 'repeating-linear-gradient(0deg,#c79a63 0 12px,#8f5c33 12px 14px,#e2b47c 14px 26px,#8f5c33 26px 28px)' },
  { id: 'neonTube', name: '霓虹灯管字', price: 12800, comfort: 0.13,
    desc: '粉青霓虹灯管拼出店名，夜里老远就看得见，环境舒适度更高',
    swatch: 'linear-gradient(145deg,#2b2340,#17122b)' },
  { id: 'metal3d', name: '金属立体字', price: 16800, comfort: 0.16,
    desc: '拉丝金属立体字立在门头上，灯一打金光闪闪，环境舒适度更高',
    swatch: 'linear-gradient(135deg,#e8e2d4 0%,#b9b2a0 42%,#f4efe2 68%,#9d9684 100%)' },
];
var DECOR3D_DEFAULT_SIGN = 'brandGlow';
var _d3SignById = Object.create(null);
DECOR3D_SIGN_STYLES.forEach(function (s) { _d3SignById[s.id] = s; });

/* 认一种门头招牌：认不出的回到开局样子（坏档清洗与读存档走
 * 这里）；没给（undefined）表示沿用这家店已应用的招牌，给了
 * null 表示明确用开局样子，给了认得出的名字就用那一种。 */
function decor3dSignOf(sign, store) {
  var curRaw = (store && store.decor3d && typeof store.decor3d === 'object')
    ? store.decor3d.sign : undefined;
  var cur = (typeof curRaw === 'string' && _d3SignById[curRaw])
    ? curRaw : DECOR3D_DEFAULT_SIGN;
  if (sign === undefined) return cur;
  if (sign === null) return DECOR3D_DEFAULT_SIGN;
  return (typeof sign === 'string' && _d3SignById[sign]) ? sign : DECOR3D_DEFAULT_SIGN;
}
/* 应用时认招牌：给了就得是认得出的一种，认不出整笔不办，
 * 不悄悄换成别的样子扣钱（读存档的清洗才走回退）。 */
function _d3SignInputOk(sign) {
  return sign === undefined || sign === null ||
    (typeof sign === 'string' && !!_d3SignById[sign]);
}
/* 门头招牌造价随临街面宽窄走（v3.04）：店面越宽招牌做得
 * 越长；不给店按标准店算，与从前一分不差。 */
function decor3dSignCost(sign, store) {
  var base = _d3SignById[decor3dSignOf(sign)].price;
  if (!base || !store) return base;
  return Math.round(base * decor3dPlanOf(store).signMul / 100) * 100;
}
function _d3SignComfort(sign) {
  return _d3SignById[decor3dSignOf(sign)].comfort;
}

var _d3ById = Object.create(null);
DECOR3D_CATALOG.forEach(function (c) { _d3ById[c.id] = c; });
var _d3UidSeq = 0;

/* 美术参数（v2.94）：缩略图尺寸、店里的人数上限、画面明暗与暖光、
 * 人物轻微动作的帧率。只管样子，不管经营数字。 */
var DECOR3D_ART = {
  thumbW: 264, thumbH: 198,          // 家具卡缩略图（离屏画一遍家具样子）
  peopleMax: 15, staffMax: 5, customerMax: 10,
  exposure: 1.02,                    // 画面整体明暗
  envIntensity: 0.38,                 // 环境反射强弱（玻璃/地面/金属）
  sunIntensity: 2.5, hemiIntensity: 0.38,
  warmIntensity: 10,                 // 堂食暖光
  pendantIntensity: 7,               // 每盏摆进店里的吊灯补的暖光（最多 3 盏）
  idleFps: 20,                       // 人物轻微动作帧率（慢了自动降/停）
};
/* 时段氛围四档（v2.99，纯光影）：午市逐项等于现状（DECOR3D_ART
 * 与场景原有灯光原值），默认进来零变化；其余三档只调已有灯光
 * 的颜色/强弱/位置、招牌与吊灯的亮度、玻璃外景色调和舞台暗角，
 * 不新增重型对象。sitRatio/queue/door 只改店里坐客与排队的人数
 * 样子，不进任何经营数值。 */
var DECOR3D_DEFAULT_MOOD = 'lunch';
var DECOR3D_MOODS = [
  { id: 'morning', name: '清晨',
    desc: '晨光斜斜照进店里，吊灯还没全开，店里清清爽爽，坐客还不多。',
    exposure: 0.98, envIntensity: 0.30,
    hemiSky: 0xeaf4ff, hemiGround: 0x35506b, hemiIntensity: 0.30,
    sunColor: 0xffd9a8, sunIntensity: 1.7, sunPos: [14, 7, 4],
    fillColor: 0xcfe8ff, fillIntensity: 0.35,
    warmColor: 0xffd2a0, warmIntensity: 8,
    pendantColor: 0xffcf96, pendantIntensity: 5.5,
    bg: 0x274a66, stageTop: 0x2c5a7d, stageBottom: 0x10283e,
    vignette: 0.30, neonBoost: 0.7, bulbBoost: 0.8, glowBoost: 0.75,
    glassTint: 0xcfeaf5, glassMix: 0.35,
    sitRatio: 0.5, queue: 0, door: 1 },
  { id: 'lunch', name: '午市',
    desc: '正午的亮堂劲儿，堂食坐得满满当当，收银台前排着队。',
    exposure: 1.02, envIntensity: 0.38,
    hemiSky: 0xfff2dd, hemiGround: 0x2a4a66, hemiIntensity: 0.38,
    sunColor: 0xffe3b8, sunIntensity: 2.5, sunPos: [10, 16, 7],
    fillColor: 0xbfe3ff, fillIntensity: 0.5,
    warmColor: 0xffc98a, warmIntensity: 10,
    pendantColor: 0xffbe78, pendantIntensity: 7,
    bg: 0x0d2240, stageTop: 0x123152, stageBottom: 0x081426,
    vignette: 0.42, neonBoost: 1, bulbBoost: 1, glowBoost: 1,
    glassTint: 0xa8d8ec, glassMix: 0,
    sitRatio: 1, queue: 1, door: 1 },
  { id: 'dusk', name: '黄昏',
    desc: '夕阳把玻璃幕墙染成金红色，吊灯暖起来，招牌开始亮了。',
    exposure: 1.0, envIntensity: 0.26,
    hemiSky: 0xffd9b0, hemiGround: 0x2c3a55, hemiIntensity: 0.26,
    sunColor: 0xff9a4d, sunIntensity: 1.5, sunPos: [-13, 5.5, 6],
    fillColor: 0x8fb6dd, fillIntensity: 0.25,
    warmColor: 0xffbe78, warmIntensity: 13,
    pendantColor: 0xffb066, pendantIntensity: 9.5,
    bg: 0x2a2f52, stageTop: 0x3a3358, stageBottom: 0x141126,
    vignette: 0.50, neonBoost: 1.6, bulbBoost: 1.35, glowBoost: 1.35,
    glassTint: 0xffb37a, glassMix: 0.45,
    sitRatio: 0.9, queue: 1, door: 1 },
  { id: 'night', name: '夜宵',
    desc: '夜里街面暗下来，店里灯火通明，霓虹招牌老远就看得见，夜宵客坐得满。',
    exposure: 0.96, envIntensity: 0.16,
    hemiSky: 0x9db8dd, hemiGround: 0x14263c, hemiIntensity: 0.16,
    sunColor: 0x9fc4e8, sunIntensity: 0.45, sunPos: [-7, 14, -4],
    fillColor: 0x6f93bb, fillIntensity: 0.18,
    warmColor: 0xffb066, warmIntensity: 15,
    pendantColor: 0xffa95e, pendantIntensity: 12,
    bg: 0x060f22, stageTop: 0x0d1d38, stageBottom: 0x040a18,
    vignette: 0.62, neonBoost: 2.4, bulbBoost: 1.7, glowBoost: 1.8,
    glassTint: 0x2c4a6e, glassMix: 0.55,
    sitRatio: 1.2, queue: 2, door: 1 },
];
var _d3MoodById = Object.create(null);
DECOR3D_MOODS.forEach(function (m) { _d3MoodById[m.id] = m; });
/* 认一档时段氛围：给档位名就用那一档，给对象就认它的 id 并
 * 清洗同名字段（坏数回该档原值、超界钳住、认不出的字段丢掉），
 * 其余一律回午市。永远返回新对象，改它不污染参数表。 */
function decor3dMoodOf(input) {
  var raw = (input && typeof input === 'object' && !Array.isArray(input)) ? input : null;
  var id = raw ? raw.id : input;
  var base = (typeof id === 'string' && _d3MoodById[id])
    ? _d3MoodById[id] : _d3MoodById[DECOR3D_DEFAULT_MOOD];
  var out = { id: base.id, name: base.name, desc: base.desc };
  var numRanges = {
    exposure: [0.5, 1.6], envIntensity: [0, 1.2], hemiIntensity: [0, 1.5],
    sunIntensity: [0, 5], fillIntensity: [0, 2],
    warmIntensity: [0, 30], pendantIntensity: [0, 30],
    vignette: [0, 0.85], neonBoost: [0, 4], bulbBoost: [0, 3],
    glowBoost: [0, 3], glassMix: [0, 1], sitRatio: [0, 1.6],
  };
  Object.keys(numRanges).forEach(function (k) {
    var v = raw ? raw[k] : undefined;
    out[k] = (typeof v === 'number' && isFinite(v))
      ? _d3Clamp(v, numRanges[k][0], numRanges[k][1]) : base[k];
  });
  ['hemiSky', 'hemiGround', 'sunColor', 'fillColor', 'warmColor',
   'pendantColor', 'bg', 'stageTop', 'stageBottom', 'glassTint'].forEach(function (k) {
    var v = raw ? raw[k] : undefined;
    out[k] = (typeof v === 'number' && isFinite(v) && v >= 0 && v <= 0xffffff &&
      Math.floor(v) === v) ? v : base[k];
  });
  var pos = (raw && Array.isArray(raw.sunPos) && raw.sunPos.length === 3 &&
    raw.sunPos.every(function (v) { return typeof v === 'number' && isFinite(v); }))
    ? raw.sunPos : base.sunPos;
  out.sunPos = [
    _d3Clamp(pos[0], -30, 30), _d3Clamp(pos[1], 1, 30), _d3Clamp(pos[2], -30, 30),
  ];
  out.queue = (raw && typeof raw.queue === 'number' && isFinite(raw.queue))
    ? Math.round(_d3Clamp(raw.queue, 0, 3)) : base.queue;
  out.door = (raw && typeof raw.door === 'number' && isFinite(raw.door))
    ? Math.round(_d3Clamp(raw.door, 0, 1)) : base.door;
  return out;
}

/* ================= 营业高峰（v3.10，纯视觉只读派生） =================
 * 高峰时段占全天客流的份额随昼夜档走：午市最集中，清晨
 * 分散些。份额与高峰时长是餐饮门店的常理口径（午市两小时
 * 吃掉全天近四成），只用来把真实日客流摊到高峰那一小时，
 * 不反过来改任何经营数值。 */
var DECOR3D_PEAK_SHARE = { morning: 0.20, lunch: 0.38, dusk: 0.34, night: 0.30 };
var DECOR3D_PEAK = {
  peakHours: 2,              // 高峰按两小时摊
  dwellHours: 0.85,          // 一桌客人从落座到离店约 51 分钟
  partySize: 2.6,            // 平均一桌几位客人
  queueCap: 24,              // 等位人数封顶（再多也只报到这里）
  orderingCap: 8,            // 收银台前排队封顶
  waitMinutesCap: 90,        // 预计等待封顶
  dailyCap: 20000,           // 日客流读数封顶，坏档天价不放大高峰
  /* 细节件数硬上限：摆台/立牌/蒸汽/灶火/街上行人/车流，
   * 预算只降不升（见 decor3dPeakDetailBudget）。 */
  detailCaps: {
    settings: 16, menuStands: 6, steam: 14, flames: 6,
    streetPeople: 8, streetCars: 5, queueScreen: 1,
  },
};

/* 这家店真实的日客流读数：先认调用方给的数（界面预览与
 * 测试走这里），再读经营结算那边今天预计来多少客人，
 * 都读不到才按店里现有座位估一个平常日子，并把来源一并
 * 交回，界面照来源说话、不把估的说成真的。坏数（负数、
 * 读不出、天价）一律清洗，不放大高峰样子。 */
function _d3DailyCustomers(store, metrics, opts) {
  var given = opts && opts.dailyCustomers;
  if (typeof given === 'number' && isFinite(given) && given >= 0) {
    return { daily: Math.min(Math.round(given), DECOR3D_PEAK.dailyCap), source: 'given' };
  }
  try {
    if (store && typeof SIM !== 'undefined' && SIM &&
        typeof SIM.expectedTraffic === 'function') {
      var v = SIM.expectedTraffic(store, _d3Day());
      if (typeof v === 'number' && isFinite(v) && v >= 0) {
        return { daily: Math.min(Math.round(v), DECOR3D_PEAK.dailyCap), source: 'today' };
      }
    }
  } catch (e) { /* 经营那边还没接上就按座位估，不耽误看店 */ }
  var seats = _d3Num(store && store.seats, 0);
  if (!(seats > 0)) seats = (metrics && metrics.seats) || 0;
  seats = Math.min(Math.max(0, seats), 400);
  /* 每座每天约 4.5 位客人，与经营结算的需求基数同一口径。 */
  return { daily: Math.round(seats * 4.5), source: 'seats' };
}

/* 营业高峰演算：日客流摊到高峰一小时，与这套摆法的座位
 * 周转、动线通畅度、后厨灶台数对照，得出等位多少人、
 * 叫号叫到几号、出餐口多忙、服务员端菜多勤。客流越大
 * 排队越长；动线越差，客人落座越慢、出餐口越堵、等位
 * 越长；座位越多，同样的客流排得越短。全部封顶，纯函数
 * 不动店里一分一毫。opts.metrics 可传界面预览的测算，
 * 不传就按 items 现算。 */
function decor3dPeakOf(items, store, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var mood = decor3dMoodOf(opts.mood);
  var m = (opts.metrics && typeof opts.metrics === 'object') ? opts.metrics
    : decor3dMetrics(items, store);
  var seats = Math.round(_d3Clamp(_d3Num(m.seats, 0), 0, 600));
  var flow = _d3Clamp(_d3Num(m.flow, 87), 0, 100);
  var turnover = _d3Clamp(_d3Num(m.turnover, 0), -0.2, 0.4);
  var read = _d3DailyCustomers(store, m, opts);
  var daily = read.daily;
  var share = DECOR3D_PEAK_SHARE[mood.id] || DECOR3D_PEAK_SHARE.lunch;
  var arrivals = daily * share / DECOR3D_PEAK.peakHours;   // 高峰一小时来多少人
  /* 动线越顺客人落座离店越利落；翻台加成同样缩短占座时间。 */
  var dwell = DECOR3D_PEAK.dwellHours *
    (1.28 - 0.38 * flow / 100) / (1 + Math.max(-0.05, turnover));
  var occupancy = seats > 0
    ? _d3Clamp(arrivals * dwell / seats, 0, 1.6)
    : (arrivals > 0 ? 1.6 : 0);
  /* 座位坐到七成往上就开始有人等位；动线差时队伍散得慢，
   * 同样的坐满程度排得更长。 */
  var queueK = 1.75 - 0.85 * flow / 100;
  var waiting = seats > 0
    ? Math.round(seats * Math.max(0, occupancy - 0.70) * queueK)
    : Math.round(arrivals * 0.5);
  waiting = Math.round(_d3Clamp(waiting, 0, DECOR3D_PEAK.queueCap));
  var waitingParties = Math.ceil(waiting / DECOR3D_PEAK.partySize);
  /* 收银台前排队：来人越密、动线越堵，队排得越长。 */
  var orderRate = 58 * (0.55 + 0.45 * flow / 100);
  var ordering = Math.round(_d3Clamp(
    arrivals / Math.max(8, orderRate) * 4 - 1.2, 0, DECOR3D_PEAK.orderingCap));
  /* 后厨忙碌度：灶台烤箱明档越多出餐越快，动线差时端菜
   * 的人在出品口前挤成一团，忙碌与拥堵一起往上走。 */
  /* 工位只认测算认下的家具（v3.13 深查 C）：重叠/越界/朝向
   * 不对的坏件与造价、座位同一口径剔除，不许坏档把出餐口
   * 算宽裕。界面预览传进来的测算自带工位就直接用（清洗
   * 封顶）；手传测算没带工位才按摆法现算一份。 */
  var stations = (m && m.kitchenStations)
    ? _d3KitchenStationsClean(m.kitchenStations)
    : decor3dMetrics(items, store).kitchenStations;
  var kitchenRate = (16 + stations.stove * 26 + stations.oven * 12 +
    stations.mingdang * 14 + stations.prep * 6) * (0.55 + 0.45 * flow / 100);
  var kitchenLoad = arrivals / Math.max(8, kitchenRate);
  var kitchenBusy = _d3Clamp(kitchenLoad, 0, 1);
  var passCongestion = _d3Clamp(
    kitchenLoad * (1.38 - 0.52 * flow / 100) - 0.28, 0, 1);
  /* 翻台节奏：一小时能翻多少桌、预计等位多久。 */
  var tablesPerHour = seats > 0
    ? (seats / DECOR3D_PEAK.partySize) / Math.max(0.4, dwell) : 0;
  var waitMinutes = waitingParties > 0 && tablesPerHour > 0
    ? Math.round(_d3Clamp(waitingParties / tablesPerHour * 60, 1,
        DECOR3D_PEAK.waitMinutesCap))
    : 0;
  /* 服务员端菜：一小时跑多少趟（按桌算），动线差时步子
   * 慢下来、趟数却不减，画面上跑得更急。 */
  var servedPerHour = Math.min(arrivals, seats > 0 ? seats / dwell : arrivals);
  var serverTrips = Math.round(servedPerHour / DECOR3D_PEAK.partySize);
  var serverPace = _d3Clamp(0.45 + kitchenBusy * 0.75, 0, 1.2);
  var traySpeedFactor = _d3Clamp(
    (0.78 + kitchenBusy * 0.55) * (0.72 + 0.28 * flow / 100), 0.6, 1.45);
  /* 叫号屏：号牌随日子与这家店定，同一天进来叫的是同一号；
   * 等位的桌数跟着排队走。 */
  var callBase = 1 + (_d3HashNum('call:' + ((store && store.id) || 'store') +
    ':' + _d3Day() + ':' + mood.id) % 40);
  var level = waiting >= 14 || occupancy >= 1.15 ? '排长队'
    : waiting >= 6 || occupancy >= 0.92 ? '火爆'
    : waiting >= 1 || occupancy >= 0.72 ? '忙碌' : '平稳';
  var reasons = [];
  if (seats <= 0 && arrivals > 0) {
    reasons.push('店里还没摆出座位，高峰来的客人只能站在门口等。');
  }
  if (flow < 65) {
    reasons.push('动线通畅度只有 ' + Math.round(flow) +
      '，客人进门到落座要绕路，端菜的人也挤在出品口，等位排得更长。');
  } else if (flow < 80 && waiting > 0) {
    reasons.push('动线通畅度 ' + Math.round(flow) +
      ' 还能再顺些，通道宽一点，等位的人散得更快。');
  }
  if (occupancy >= 0.92 && seats > 0) {
    reasons.push('高峰时段来的客人比座位周转得快，座位坐满了就得取号等位。');
  }
  var kitchenDelta = _d3Num(m.kitchenTurnDelta, 0);
  if (kitchenDelta <= -0.008 && seats > 0) {
    reasons.push('后厨出餐口跟不上座位，菜上得慢、翻台被拖住，添一处灶台或明档能缓过来。');
  } else if (kitchenDelta >= 0.008 && seats > 0) {
    reasons.push('后厨出餐口比座位还宽裕，菜上得快，翻台跟着快一截。');
  }
  if (kitchenBusy >= 0.85) {
    reasons.push('后厨出餐口忙得转不开，灶台与明档再添一处，菜上得更快。');
  }
  if (!reasons.length) {
    reasons.push(waiting > 0
      ? '座位周转跟得上，等位的人一会儿就能落座。'
      : '座位周转跟得上，高峰时段也不用排长队。');
  }
  return {
    mood: mood.id, moodName: mood.name, level: level,
    dailyCustomers: daily, source: read.source,
    seats: seats, flow: Math.round(flow),
    peakArrivalsPerHour: _d3R2(arrivals),
    occupancy: _d3R4(_d3Clamp(occupancy, 0, 1.6)),
    sitRatio: _d3R4(_d3Clamp(occupancy, 0, 1)),
    waitingPeople: waiting, waitingParties: waitingParties,
    orderingQueue: ordering, waitMinutes: waitMinutes,
    callNumber: 'A' + callBase,
    nextCallNumber: 'A' + (callBase + 1),
    kitchenBusy: _d3R4(kitchenBusy),
    passCongestion: _d3R4(passCongestion),
    kitchenStations: stations,
    tablesPerHour: _d3R2(tablesPerHour),
    turnMinutes: Math.round(dwell * 60),
    serverTripsPerHour: serverTrips,
    serverPace: _d3R4(serverPace),
    traySpeedFactor: _d3R4(traySpeedFactor),
    reasons: reasons,
  };
}

/* 细节预算：件数随高峰忙碌程度走，但永远不超过硬上限；
 * scale 是画面吃紧时的降档（1 往下，只降不升，超界钳住），
 * 降到 0 就只剩叫号屏一处。纯测算，建模那边还会再封一次顶。 */
function decor3dPeakDetailBudget(peak, scale) {
  var p = (peak && typeof peak === 'object') ? peak : {};
  var busy = _d3Clamp(_d3Num(p.kitchenBusy, 0.4), 0, 1);
  var occ = _d3Clamp(_d3Num(p.occupancy, 0.5), 0, 1.6);
  var s = (typeof scale === 'number' && isFinite(scale))
    ? _d3Clamp(scale, 0, 1) : 1;
  var caps = DECOR3D_PEAK.detailCaps;
  function n(cap, ratio) {
    return Math.max(0, Math.min(cap, Math.floor(cap * ratio * s)));
  }
  return {
    settings: n(caps.settings, 0.55 + 0.45 * Math.min(1, occ)),
    menuStands: n(caps.menuStands, 0.75),
    steam: n(caps.steam, 0.3 + 0.7 * busy),
    flames: n(caps.flames, 0.35 + 0.65 * busy),
    streetPeople: n(caps.streetPeople, 0.5 + 0.5 * Math.min(1, occ)),
    streetCars: n(caps.streetCars, 0.5 + 0.5 * busy),
    queueScreen: caps.queueScreen,
    scale: s,
  };
}

/* 清洗一份高峰读数给人物样子用：认不出的回 null（按平常
 * 样子上人），字段逐项钳进合理范围，坏数不把人算飞。 */
function _d3PeakClean(peak) {
  if (!peak || typeof peak !== 'object' || Array.isArray(peak)) return null;
  var anyFinite = ['waitingPeople', 'occupancy', 'kitchenBusy'].some(function (k) {
    return typeof peak[k] === 'number' && isFinite(peak[k]);
  });
  if (!anyFinite) return null;
  return {
    sitRatio: _d3Clamp(_d3Num(peak.sitRatio, _d3Num(peak.occupancy, 0.7)), 0, 1),
    waitingPeople: Math.round(_d3Clamp(_d3Num(peak.waitingPeople, 0), 0, DECOR3D_PEAK.queueCap)),
    orderingQueue: Math.round(_d3Clamp(_d3Num(peak.orderingQueue, 0), 0, DECOR3D_PEAK.orderingCap)),
    traySpeedFactor: _d3Clamp(_d3Num(peak.traySpeedFactor, 1), 0.6, 1.45),
  };
}

/* 家具缩略图缓存：同一件家具只画一次，进出装修直接用现成的。 */
var _d3ThumbCache = Object.create(null);

function _d3Clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function _d3Num(v, dft) { return (typeof v === 'number' && isFinite(v)) ? v : dft; }
function _d3R2(v) { return Math.round(v * 100) / 100; }
function _d3R4(v) { return Math.round(v * 10000) / 10000; }
function _d3Day() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _d3Money(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function _d3Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* 现金读数：known=false 表示账本还没接上，此时不预检、交给扣款那一步判。 */
function _d3CashInfo() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.cash === 'function') {
      return { known: true, cash: GAME.sel.cash() || 0 };
    }
  } catch (e) {}
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.money &&
        typeof GAME.state.money.cash === 'number') {
      return { known: true, cash: GAME.state.money.cash };
    }
  } catch (e) {}
  return { known: false, cash: 0 };
}
function _d3Feed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '门店', text, '经营'); } catch (e) {}
}
function _d3Emit(store) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('storeops', { type: 'decor3d', storeId: store && store.id }); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('stores', { type: 'decor3d', storeId: store && store.id }); } catch (e) {}
}
function _d3NewUid(items) {
  var taken = Object.create(null);
  (items || []).forEach(function (it) { if (it && it.uid != null) taken[String(it.uid)] = true; });
  var uid;
  do {
    _d3UidSeq += 1;
    uid = 'd3_' + Date.now().toString(36) + '_' + _d3UidSeq;
  } while (taken[uid]);
  return uid;
}
function _d3CloneItems(items) {
  return (items || []).map(function (it) {
    if (!it || typeof it !== 'object') return it;
    return { uid: it.uid, id: it.id, x: it.x, z: it.z, rot: it.rot || 0 };
  });
}
/* 认门店表里的真店（v2.93 A1）：传进来的对象只认 id，面积/状态/
 * 已付造价一律读真店那份；表里没有这家店就不办，不给不存在的店
 * 真扣钱挂摆法。门店表还没建起来时（独立测算）才认对象本身；
 * 表已建好哪怕暂时一家店都没有，也以表为准（v3.01 B1：空表时
 * 表外假店照样不扣钱、来客不加成）。 */
function _d3ResolveStore(store) {
  if (!store || typeof store !== 'object') return null;
  var list = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores &&
        Array.isArray(GAME.state.stores.list)) list = GAME.state.stores.list;
  } catch (e) {}
  if (!list) return store;
  if (store.id == null) return null;
  for (var i = 0; i < list.length; i++) {
    if (list[i] && String(list[i].id) === String(store.id)) return list[i];
  }
  return null;
}
function _d3Closed(store) {
  return !!(store && (store.status === '已关店' || store.status === '已关闭'));
}
/* 一件家具实际占的格子尺寸：rot 90/270 时宽深互换。 */
function _d3Foot(item) {
  var c = item && _d3ById[item.id];
  if (!c) return null;
  var rot = ((item.rot || 0) % 360 + 360) % 360;
  return (rot === 90 || rot === 270) ? { w: c.d, d: c.w } : { w: c.w, d: c.d };
}
function _d3BudgetLimit(store) {
  var P = DECOR3D_PARAMS;
  var area = _d3Num(store && store.area, 0);
  if (!(area > 0)) area = P.areaDefault;
  /* 扩面顶格 360㎡（v3.05 B）：坏档把面积写成天价也不放大预算。 */
  if (area > P.areaCap) area = P.areaCap;
  var raw = P.budgetBase + area * P.budgetPerSqm;
  return Math.round(raw / P.budgetRound) * P.budgetRound;
}

/* ================= 面积分档与店面平面（v3.04） =================
 * 一家店摆成多大由它的面积定：分档、店面格数、分区、默认
 * 摆法、造价倍率都从这一份平面读。已应用的旧摆法若比现在
 * 的店面还大（老店面格局），平面先扩到装得下旧摆法为止、
 * 封顶旗舰店大小，旧摆法一件不冲掉；老板重新应用一套摆得
 * 进真实店面的摆法后，下次进来就回到真实大小。 */
function _d3TierOfArea(area) {
  var a = _d3Num(area, 0);
  if (!(a >= DECOR3D_TIERS[0].areaMin)) return _d3TierById.standard;
  for (var i = 0; i < DECOR3D_TIERS.length; i++) {
    /* 面积带小数也按档界认（v3.05 B）：119.5㎡ 还是小店，不串档。 */
    if (a < DECOR3D_TIERS[i].areaMax + 1) return DECOR3D_TIERS[i];
  }
  return DECOR3D_TIERS[DECOR3D_TIERS.length - 1];
}
/* 一套摆法实际占到的宽深（认得出的家具、落在格子上的坐标
 * 才算），用来判断旧摆法与模板要多大的店面才摆得下。 */
function _d3ExtentOf(items) {
  var cols = 0, rows = 0;
  (Array.isArray(items) ? items : []).slice(0, 1000).forEach(function (it) {
    var f = it && _d3Foot(it);
    if (!f) return;
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) return;
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z ||
        it.x < 0 || it.z < 0) return;
    if (it.x + f.w > cols) cols = it.x + f.w;
    if (it.z + f.d > rows) rows = it.z + f.d;
  });
  return { cols: cols, rows: rows };
}
function decor3dPlanOf(store) {
  var area = _d3Num(store && store.area, 0);
  var tier = _d3TierOfArea(area);
  var cols = tier.cols, rows = tier.rows, legacyFit = false;
  var applied = (store && store.decor3d && typeof store.decor3d === 'object' &&
    Array.isArray(store.decor3d.items)) ? store.decor3d.items : null;
  if (applied) {
    var ext = _d3ExtentOf(applied);
    /* 只扩到从前的标准店大小为止：旧摆法本来就摆在 14×10
     * 里，比这还大的坐标是坏数据，照旧清洗剔除。 */
    var capCols = Math.max(tier.cols, DECOR3D_COLS);
    var capRows = Math.max(tier.rows, DECOR3D_ROWS);
    if (ext.cols > cols) {
      cols = Math.min(ext.cols + (ext.cols % 2), capCols);
      legacyFit = cols > tier.cols;
    }
    if (ext.rows > rows) {
      rows = Math.min(ext.rows, capRows);
      legacyFit = legacyFit || rows > tier.rows;
    }
  }
  /* 旧格局恰好是另一档的店面大小时，来客原点也按那一档算，
   * 旧摆法进来数字不跳。 */
  var base = tier;
  if (legacyFit) {
    for (var i = 0; i < DECOR3D_TIERS.length; i++) {
      if (DECOR3D_TIERS[i].cols === cols && DECOR3D_TIERS[i].rows === rows) {
        base = DECOR3D_TIERS[i];
        break;
      }
    }
  }
  var plan = {
    isPlan: true,
    tier: tier.id, tierName: tier.name, desc: tier.desc,
    area: area > 0 ? Math.min(Math.round(area), DECOR3D_PARAMS.areaCap) : DECOR3D_PARAMS.areaDefault,
    areaKnown: area >= DECOR3D_TIERS[0].areaMin,
    cols: cols, rows: rows, legacyFit: legacyFit,
    kitchenRows: tier.kitchenRows, frontRows: tier.frontRows,
    privateZone: tier.privateZone
      ? { x: tier.privateZone.x, z: tier.privateZone.z,
          w: tier.privateZone.w, d: tier.privateZone.d } : null,
    styleMul: tier.styleMul, signMul: tier.signMul,
    baseFlow: base.baseFlow, baseComfort: base.baseComfort,
    baseTurn: base.baseTurn,
    baseKitchen: base.baseKitchen, baseSeats: base.seatsRep,
    doorX: [cols / 2 - 1, cols / 2], doorZ: rows - 1,
  };
  plan.zones = _d3ZonesOf(plan);
  return plan;
}
/* 店面分区：后厨出品靠后墙、堂食居中、等位收银临街靠店门，
 * 大店与旗舰店另有包间区（在堂食里隔出来）。占比按占的
 * 地面算，界面照着报给老板看。 */
function _d3ZonesOf(plan) {
  var total = plan.cols * plan.rows;
  var kitchen = plan.kitchenRows * plan.cols;
  var front = plan.frontRows * plan.cols;
  var dining = Math.max(0, total - kitchen - front);
  var zones = [
    { id: 'kitchen', name: '后厨出品区', share: _d3R4(kitchen / total),
      desc: '灶台切配洗消靠后墙，出品口朝着堂食，菜从这里端出去' },
    { id: 'dining', name: '堂食区', share: _d3R4(dining / total),
      desc: '卡座桌椅分区摆开，中间留着客人走的路' },
    { id: 'front', name: '等位临街区', share: _d3R4(front / total),
      desc: '等位、收银与临街橱窗挨着店门，进门先在这里落脚' },
  ];
  if (plan.privateZone) {
    zones.push({
      id: 'private', name: '包间区',
      share: _d3R4(plan.privateZone.w * plan.privateZone.d / total),
      desc: '右侧隔断围出包间，谈事聚餐不被打扰',
      x: plan.privateZone.x, z: plan.privateZone.z,
      w: plan.privateZone.w, d: plan.privateZone.d,
    });
  }
  return zones;
}
/* 认一份店面平面：给了店就按店的面积分档，给了宽深就按
 * 给的宽深（模板清洗按旗舰店大小认，免得大店存的模板被
 * 当成坏模板丢掉），什么都不给就是标准店，与从前一致。 */
function _d3PlanFromArg(arg) {
  if (arg && typeof arg === 'object' && arg.isPlan) return arg;
  if (arg && typeof arg === 'object' &&
      typeof arg.cols === 'number' && typeof arg.rows === 'number' &&
      isFinite(arg.cols) && isFinite(arg.rows) && arg.cols > 0 && arg.rows > 0 &&
      arg.area === undefined && arg.decor3d === undefined) {
    var cap = DECOR3D_TIERS[DECOR3D_TIERS.length - 1];
    var cols = Math.max(4, Math.min(cap.cols, Math.floor(arg.cols)));
    var rows = Math.max(4, Math.min(cap.rows, Math.floor(arg.rows)));
    if (cols % 2) cols += 1;
    var tier = _d3TierById.standard;
    for (var i = 0; i < DECOR3D_TIERS.length; i++) {
      if (DECOR3D_TIERS[i].cols === cols && DECOR3D_TIERS[i].rows === rows) {
        tier = DECOR3D_TIERS[i];
        break;
      }
    }
    var plan = {
      isPlan: true,
      tier: tier.id, tierName: tier.name, desc: tier.desc,
      area: tier.areaRep, areaKnown: true,
      cols: cols, rows: rows, legacyFit: false,
      kitchenRows: tier.kitchenRows, frontRows: tier.frontRows,
      privateZone: tier.privateZone
        ? { x: tier.privateZone.x, z: tier.privateZone.z,
            w: tier.privateZone.w, d: tier.privateZone.d } : null,
      styleMul: tier.styleMul, signMul: tier.signMul,
      baseFlow: tier.baseFlow, baseComfort: tier.baseComfort,
      baseTurn: tier.baseTurn,
      baseKitchen: tier.baseKitchen, baseSeats: tier.seatsRep,
      doorX: [cols / 2 - 1, cols / 2], doorZ: rows - 1,
    };
    plan.zones = _d3ZonesOf(plan);
    return plan;
  }
  return decor3dPlanOf(arg);
}

/* ================= 默认摆法 =================
 * 按面积分档各摆一套（v3.04）：后厨出品靠后墙、堂食分区、
 * 等位收银靠店门，店门两格留空，进门一路能走到出品口。
 * 标准店就是从前那套，总座位 49、动线 87，一件不改；
 * 小店 25 座、大店 80 座、旗舰店 110 座，座位随面积走，
 * 动线都摆得通畅。四档用的都是同一套家具与品牌样子。 */
function decor3dDefaultLayout(store) {
  var tier = decor3dPlanOf(store).tier;
  var spec = tier === 'small' ? [
    /* 小店 10×8：后厨出品占两排（四分之一地面），堂食精巧，
     * 等位长椅与收银挨着店门，出品口留着上菜的路 */
    ['stove', 0, 0], ['prep', 3, 0], ['sink', 5, 0], ['fridge', 7, 0], ['plant', 9, 0],
    ['display', 0, 1], ['pickup', 2, 1], ['mingdang', 6, 1], ['plant', 9, 1],
    ['table4', 0, 2], ['table2', 3, 2], ['table4', 6, 2], ['table2', 8, 2],
    ['table2', 0, 4], ['table4', 3, 4], ['table2', 6, 4], ['sofa', 8, 4],
    ['planter', 0, 6],
    ['waitBench', 0, 7], ['cashier', 7, 7],
  ] : tier === 'large' ? [
    /* 大店 18×12：明档与酒水吧台出品分开，右侧包间隔断围出
     * 包间，临街菜品橱窗与绿植橱窗，等位长椅靠店门 */
    ['stove', 0, 0], ['prep', 3, 0], ['sink', 5, 0], ['oven', 7, 0],
    ['fridge', 9, 0], ['prep', 11, 0], ['brandwall', 13, 0],
    ['plant', 16, 0], ['pendant', 17, 0],
    ['display', 0, 1], ['pickup', 2, 1], ['mingdang', 4, 1], ['bar', 8, 1],
    ['sauceBar', 11, 1], ['shelf', 14, 1], ['plant', 16, 1], ['pendant', 17, 1],
    ['planter', 0, 2], ['stool', 8, 2], ['stool', 9, 2], ['stool', 10, 2],
    ['planter', 16, 2],
    ['booth4', 0, 3], ['table4', 3, 3], ['boothRound', 6, 3],
    ['table2', 10, 3], ['booth4', 13, 3], ['table2', 16, 3],
    ['booth4', 0, 5], ['table2', 3, 5], ['booth6', 6, 5],
    ['table4', 10, 5], ['booth4', 13, 5],
    ['booth6', 0, 7], ['table2', 4, 7], ['booth4', 7, 7], ['table2', 11, 7],
    ['boothScreen', 13, 7], ['booth4', 15, 7],
    ['table2', 0, 9], ['booth4', 3, 9], ['table2', 7, 9],
    ['table4', 10, 9], ['sofa', 14, 9], ['plant', 17, 9],
    ['dishWindow', 0, 11], ['waitBench', 4, 11], ['cashier', 13, 11],
    ['greenWindow', 16, 10],
  ] : tier === 'flagship' ? [
    /* 旗舰店 22×14：双灶台双切配，后厨出品与取餐分开走，
     * 包间、儿童游乐角、临街双橱窗与外摆各成一区 */
    ['stove', 0, 0], ['prep', 3, 0], ['sink', 5, 0], ['oven', 7, 0],
    ['fridge', 9, 0], ['stove', 11, 0], ['prep', 14, 0], ['sink', 16, 0],
    ['brandwall', 18, 0], ['plant', 21, 0],
    ['display', 0, 1], ['pickup', 2, 1], ['mingdang', 4, 1], ['bar', 8, 1],
    ['sauceBar', 11, 1], ['display', 13, 1], ['shelf', 15, 1],
    ['greenWall', 17, 1], ['pendant', 20, 1], ['plant', 21, 1],
    ['planter', 0, 2], ['stool', 8, 2], ['stool', 9, 2], ['stool', 10, 2],
    ['planter', 13, 2], ['kidsCorner', 20, 2],
    ['booth4', 0, 3], ['table4', 3, 3], ['boothRound', 6, 3],
    ['table2', 10, 3], ['booth4', 13, 3], ['table2', 16, 3],
    ['booth4', 0, 5], ['table2', 3, 5], ['booth6', 6, 5],
    ['table4', 10, 5], ['booth4', 13, 5], ['table2', 16, 5], ['booth4', 19, 4],
    ['booth6', 0, 7], ['table2', 4, 7], ['booth4', 7, 7], ['table2', 11, 7],
    ['booth4', 14, 7], ['boothScreen', 18, 7], ['booth4', 20, 7],
    ['table2', 0, 9], ['booth4', 3, 9], ['table2', 7, 9], ['table2', 10, 9],
    ['booth4', 13, 9], ['table2', 16, 9], ['table2', 19, 9],
    ['booth4', 0, 11], ['table2', 3, 11], ['booth4', 6, 11], ['sofa', 10, 11],
    ['waitBench', 13, 11], ['outdoorSet', 17, 11], ['flowerFence', 19, 11],
    ['dishWindow', 0, 13], ['bakeryWindow', 4, 13], ['cashier', 17, 13],
    ['greenWindow', 20, 12],
  ] : [
    /* 后厨一排（z=0）+ 品牌墙 */
    ['stove', 0, 0], ['prep', 3, 0], ['sink', 5, 0], ['oven', 7, 0],
    ['fridge', 9, 0], ['brandwall', 11, 0],
    /* 出品与吧台一排（z=1） */
    ['display', 0, 1], ['pickup', 2, 1], ['bar', 5, 1], ['shelf', 9, 1],
    ['plant', 12, 1], ['pendant', 13, 1],
    /* 通道两侧花槽 + 吧台高脚椅（z=2） */
    ['planter', 0, 2], ['stool', 5, 2], ['stool', 6, 2], ['stool', 7, 2],
    ['planter', 12, 2],
    /* 堂食上半区 */
    ['booth4', 0, 3], ['table4', 3, 3], ['boothRound', 6, 3], ['table2', 10, 3],
    ['booth4', 12, 4], ['table2', 10, 5],
    /* 堂食下半区 */
    ['booth6', 0, 6], ['table2', 4, 6], ['booth4', 8, 6], ['plant', 13, 6],
    ['table2', 11, 7],
    ['booth4', 0, 8], ['table2', 4, 8], ['table2', 8, 8], ['sofa', 11, 8],
    /* 收银台靠店门右侧，店门两格（x=6,7 / z=9）留空 */
    ['cashier', 11, 9],
  ];
  return spec.map(function (s, i) {
    return { uid: 'd3_def_' + (i + 1), id: s[0], x: s[1], z: s[2], rot: 0 };
  });
}

/* ================= 摆法校验 =================
 * 查：不是数组、件数异常、未知家具、坐标/朝向不对、越界、重叠、uid 重复。
 * 越界按这家店的店面大小查（v3.04）：大店摆得下的摆法搬到
 * 小店就是摆到店外；不给店按标准店查，与从前一致。
 * 纯函数，不动任何状态。 */
function decor3dValidate(items, storeOrPlan) {
  var plan = _d3PlanFromArg(storeOrPlan);
  if (!Array.isArray(items)) return { ok: false, reason: '这套摆法读不出来，请重新摆一次。' };
  if (items.length > plan.cols * plan.rows) {
    return { ok: false, reason: '店里摆得太满了，先撤掉几件再说。' };
  }
  var grid = Object.create(null), uids = Object.create(null);
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (!it || typeof it !== 'object') return { ok: false, reason: '有一件家具摆得不对劲，请重新摆一次。' };
    var c = _d3ById[it.id];
    if (!c) return { ok: false, reason: '有一件家具不在店里的家具库里，请把它撤掉。' };
    if (it.uid != null) {
      if (uids[String(it.uid)]) return { ok: false, reason: '有两件家具重了号，请重新摆一次。' };
      uids[String(it.uid)] = true;
    }
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) {
      return { ok: false, reason: '「' + c.name + '」的朝向不对，只能横着或竖着摆。' };
    }
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z) {
      return { ok: false, reason: '「' + c.name + '」没落在格子上，请挪正了再放。' };
    }
    var f = _d3Foot(it);
    if (it.x < 0 || it.z < 0 || it.x + f.w > plan.cols || it.z + f.d > plan.rows) {
      return { ok: false, reason: '「' + c.name + '」摆到这家' + plan.tierName +
        '的店面外头去了，请往里挪一挪。' };
    }
    for (var dz = 0; dz < f.d; dz++) {
      for (var dx = 0; dx < f.w; dx++) {
        var k = (it.x + dx) + ',' + (it.z + dz);
        if (grid[k]) return { ok: false, reason: '「' + c.name + '」和别的家具叠在一起了，请换个位置。' };
        grid[k] = true;
      }
    }
  }
  return { ok: true, reason: '' };
}

/* 两套摆法是不是同一套（只认家具与位置朝向，不认编号）：
 * 老格局保留只认原样那套，挪一件就是新摆法。 */
function _d3SameLayout(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  var key = function (it) {
    return it && typeof it === 'object'
      ? [it.id, it.x, it.z, it.rot || 0].join('|') : '?';
  };
  var ka = a.map(key).sort(), kb = b.map(key).sort();
  for (var i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return false;
  return true;
}
/* 这家店真实面积的平面（不带老格局扩面）。 */
function _d3RealPlan(store) {
  return decor3dPlanOf({ area: store && store.area });
}
/* 一套摆法该按哪个平面测算：老格局店里摆得进真实店面的新
 * 摆法按真实平面算（应用后就回到真实大小，测算快照与来客
 * 同一口径）；只有原样保留的老摆法才按扩面平面算。 */
function _d3EffectivePlan(store, items) {
  var plan = decor3dPlanOf(store);
  if (!plan.legacyFit) return plan;
  var real = _d3RealPlan(store);
  return decor3dValidate(items, real).ok ? real : plan;
}
/* 新摆法能不能应用到这家店（v3.05 B）：老格局扩面只留给
 * 已应用的原样摆法，借旧平面把大店摆法/模板套进小店整笔
 * 拒绝；原样再应用与摆得进真实店面的新摆法照常。 */
function _d3ValidateNewLayout(store, items) {
  var v = decor3dValidate(items, store);
  if (!v.ok) return v;
  var plan = decor3dPlanOf(store);
  if (!plan.legacyFit) return v;
  var cur = (store.decor3d && Array.isArray(store.decor3d.items))
    ? store.decor3d.items : null;
  if (cur && _d3SameLayout(items, cur)) return v;
  var real = _d3RealPlan(store);
  if (decor3dValidate(items, real).ok) return v;
  return { ok: false, reason: '这套摆法是给更大的店面摆的，这家' +
    real.tierName + '（' + real.area + '㎡）摆不下。店里留着的' +
    '老格局只能原样保留，重新摆一套合这家店真实大小的再应用。' };
}

/* ================= 摆法测算（纯函数） =================
 * 动线通畅度：占地率 + 从店门出发能走到的地面占比（走不到的角落扣分）
 * + 窄口占比（四邻三面被堵的格子，通道宽度的近似）+ 店门/后厨被堵扣分。
 * 其余口径见参数区注释。未知家具不计价、不占地。
 * style 是墙面地面风格：不给就按这家店已应用的风格算（没应用过
 * 就是开局样子，造价与舒适分都是 0，数字与从前一模一样）；给了
 * 就按给的那套算，界面预览与应用都走这里。风格造价并进整店
 * 造价，风格档次只加进环境舒适度的软装分一处。
 * sign 是门头招牌，认法与 style 同一口径（不给沿用这家店已
 * 应用的招牌，null 是开局样子）；招牌造价并进整店造价，档次
 * 同样只加进环境舒适度的软装分一处，与墙面地面同一个出口、
 * 封顶不变，不另开一条来客通道防双计。 */
function decor3dMetrics(items, store, style, sign, planOverride) {
  var P = DECOR3D_PARAMS;
  /* 店面大小按这家店的面积分档（v3.04）：占地、动线、座位
   * 疏密都在本店地面上算；不给店按标准店算，与从前一致。 */
  var plan = (planOverride && planOverride.isPlan)
    ? planOverride : decor3dPlanOf(store);
  var styleNorm = decor3dStyleOf(style, store);
  var styleCost = decor3dStyleCost(styleNorm, store);
  var signNorm = decor3dSignOf(sign, store);
  var signCost = decor3dSignCost(signNorm, store);
  var list = Array.isArray(items) ? items : [];
  var cost = 0, seats = 0, comfortSum = 0;
  /* 临街面样子（v3.03）：橱窗几处、外摆几件几座，只供底部
   * 报给老板看；数值仍只走座位与环境舒适度，不另开通道。 */
  var windowCount = 0, outdoorCount = 0, outdoorSeats = 0;
  var kitchenStations = { stove: 0, oven: 0, mingdang: 0, prep: 0 };
  var occ = [], x, z, i;
  for (z = 0; z < plan.rows; z++) { occ.push([]); for (x = 0; x < plan.cols; x++) occ[z].push(false); }
  var occCells = 0;
  /* 测算有界（v2.93 A10）：超量输入只算前 1000 件；没落在格子上、
   * 朝向不对、摆到店外的坏件不计价不计座，与校验同一口径。 */
  for (i = 0; i < list.length && i < 1000; i++) {
    var it = list[i], c = it && _d3ById[it.id];
    if (!c) continue;
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) continue;
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z) continue;
    var f = _d3Foot(it);
    if (it.x < 0 || it.z < 0 || it.x + f.w > plan.cols || it.z + f.d > plan.rows) continue;
    /* 与先摆的家具叠在一起的坏件整件不计（v2.97 B4）：造价、座位、
     * 舒适分都不双份，与校验/清洗逐件剔除同一口径。 */
    var overlaps = false;
    for (var oz = 0; oz < f.d && !overlaps; oz++) {
      for (var ox = 0; ox < f.w; ox++) {
        if (occ[it.z + oz][it.x + ox]) { overlaps = true; break; }
      }
    }
    if (overlaps) continue;
    cost += c.price;
    seats += c.seats;
    comfortSum += c.comfort;
    if (kitchenStations[it.id] != null) kitchenStations[it.id] += 1;
    if (c.zone === 'window') windowCount += 1;
    else if (c.zone === 'outdoor') { outdoorCount += 1; outdoorSeats += c.seats; }
    for (var dz = 0; dz < f.d; dz++) {
      for (var dx = 0; dx < f.w; dx++) {
        var cx = it.x + dx, cz = it.z + dz;
        if (cx >= 0 && cx < plan.cols && cz >= 0 && cz < plan.rows && !occ[cz][cx]) {
          occ[cz][cx] = true;
          occCells += 1;
        }
      }
    }
  }
  var totalCells = plan.cols * plan.rows;
  var freeCells = totalCells - occCells;
  var occRate = occCells / totalCells;

  /* 从店门两格出发走地面；店门被堵时改从底边任意空位出发并扣分。 */
  var doorX = [plan.cols / 2 - 1, plan.cols / 2], doorZ = plan.rows - 1;
  var doorBlocked = (occ[doorZ][doorX[0]] ? 1 : 0) + (occ[doorZ][doorX[1]] ? 1 : 0);
  var seen = [], queue = [];
  for (z = 0; z < plan.rows; z++) { seen.push([]); for (x = 0; x < plan.cols; x++) seen[z].push(false); }
  function seed(sx, sz) {
    if (sx >= 0 && sx < plan.cols && sz >= 0 && sz < plan.rows && !occ[sz][sx] && !seen[sz][sx]) {
      seen[sz][sx] = true;
      queue.push([sx, sz]);
    }
  }
  seed(doorX[0], doorZ); seed(doorX[1], doorZ);
  if (!queue.length) { for (x = 0; x < plan.cols; x++) seed(x, doorZ); }
  var reached = 0, kitchenReached = false;
  while (queue.length) {
    var cur = queue.shift();
    reached += 1;
    if (cur[1] <= 1) kitchenReached = true;
    seed(cur[0] + 1, cur[1]); seed(cur[0] - 1, cur[1]);
    seed(cur[0], cur[1] + 1); seed(cur[0], cur[1] - 1);
  }
  var reachFrac = freeCells > 0 ? reached / freeCells : 0;

  /* 窄口：空地四邻里三面以上被家具堵住，走过去要侧身。 */
  var narrow = 0;
  for (z = 0; z < plan.rows; z++) {
    for (x = 0; x < plan.cols; x++) {
      if (occ[z][x]) continue;
      var blocked = 0;
      if (x + 1 < plan.cols && occ[z][x + 1]) blocked += 1;
      if (x - 1 >= 0 && occ[z][x - 1]) blocked += 1;
      if (z + 1 < plan.rows && occ[z + 1][x]) blocked += 1;
      if (z - 1 >= 0 && occ[z - 1][x]) blocked += 1;
      if (blocked >= 3) narrow += 1;
    }
  }
  var narrowFrac = freeCells > 0 ? narrow / freeCells : 1;

  var flow;
  if (freeCells === 0) {
    flow = 4;
  } else {
    flow = 100
      - Math.pow(Math.max(0, occRate - P.flowOccStart), P.flowOccPow) * P.flowOccK
      - (1 - reachFrac) * P.flowReachK
      - narrowFrac * P.flowNarrowK
      - (doorBlocked === 2 ? P.flowEntranceBoth : doorBlocked === 1 ? P.flowEntranceOne : 0)
      - (kitchenReached ? 0 : P.flowKitchenCut);
    flow = Math.round(_d3Clamp(flow, 0, 100));
  }

  /* 后厨出餐与座位相称程度（v3.13 因果）：出餐能力按每座
   * 摊，与本档默认摆法比；正相称增量 0（开局零变化），
   * 出餐宽裕翻台快一截、座位多过出餐口翻台被拖住，增量
   * 封顶 ±3 个百分点。只进翻台率这一个出口，来客意愿与
   * 日客流上限顺翻台走，不另开通道。没座位不翻台。 */
  var kitchenPoints = 0;
  Object.keys(DECOR3D_KITCHEN_W).forEach(function (k) {
    kitchenPoints += kitchenStations[k] * DECOR3D_KITCHEN_W[k];
  });
  var basePerSeat = (plan.baseKitchen > 0 && plan.baseSeats > 0)
    ? plan.baseKitchen / plan.baseSeats : 0;
  var kitchenRatio = (seats > 0 && basePerSeat > 0)
    ? (kitchenPoints / seats) / basePerSeat : 0;
  var kitchenTurnDelta = seats > 0
    ? _d3Clamp((kitchenRatio - 1) * P.kitchenTurnK,
        -P.kitchenTurnCap, P.kitchenTurnCap)
    : 0;
  var kitchenReason = seats <= 0
    ? '还没摆出座位，后厨出餐再快也翻不了台。'
    : kitchenTurnDelta <= -0.008
      ? '座位比后厨出餐口多得多，菜上得慢，翻台被拖住，添灶台或明档能缓过来。'
      : kitchenTurnDelta >= 0.008
        ? '后厨出餐口比座位还宽裕，菜上得快，翻台跟着快一截。'
        : '后厨出餐与座位正相称，翻台照常。';
  var turnover = 0;
  if (seats > 0) {
    var density = seats / totalCells;
    turnover = _d3Clamp(
      (flow - P.turnFlowBase) * P.turnFlowK - Math.abs(density - P.turnDensityIdeal) * P.turnDensityK
        + kitchenTurnDelta,
      P.turnMin, P.turnMax);
  }
  var comfort = _d3Clamp(
    P.comfortBase + P.comfortSpan *
      (1 - Math.exp(-(comfortSum + _d3StyleComfort(styleNorm) +
        _d3SignComfort(signNorm)) / P.comfortScale)), 0, 5);
  var dailyCap = seats > 0 ? Math.round(seats * P.dailyPerSeat * (1 + turnover)) : 0;
  /* 来客原点是本档默认摆法（v3.04）：标准店原点与从前逐项
   * 相同；大店座位多、日客流上限高，但店面大本身不白送
   * 来客，摆得比本档默认好才多来客。封顶不变。 */
  var trafficFactor = _d3Clamp(
    1 + (flow - plan.baseFlow) * P.trafficFlowK
      + (comfort - plan.baseComfort) * P.trafficComfortK
      + (turnover - plan.baseTurn) * P.trafficTurnK,
    P.trafficMin, P.trafficMax);

  return {
    cost: cost + styleCost + signCost,
    furnitureCost: cost,
    styleCost: styleCost,
    style: styleNorm,
    signCost: signCost,
    sign: signNorm,
    seats: seats,
    windowCount: windowCount,
    outdoorCount: outdoorCount,
    outdoorSeats: outdoorSeats,
    flow: flow,
    turnover: _d3R4(turnover),
    comfort: _d3R2(comfort),
    dailyCap: dailyCap,
    /* 后厨出餐读数（v3.13）：只供界面与高峰现算，不进存档快照 */
    kitchenStations: kitchenStations,
    kitchenPoints: _d3R2(kitchenPoints),
    kitchenRatio: _d3R4(kitchenRatio),
    kitchenTurnDelta: _d3R4(kitchenTurnDelta),
    kitchenReason: kitchenReason,
    budgetLimit: _d3BudgetLimit(store),
    trafficFactor: _d3R4(trafficFactor),
    /* 本店大小与分区（v3.04），界面照着报；不进存档快照 */
    tier: plan.tier, tierName: plan.tierName, area: plan.area,
    cols: plan.cols, rows: plan.rows, zones: plan.zones,
  };
}

/* ================= 应用摆法 =================
 * 预检全过才动钱：摆法合法 → 整店造价（家具 + 墙面地面风格 +
 * 门头招牌）不超预算限额 → 差额不超过账上现金。
 * charged = max(0, 整店造价 − 上次已付造价)，真扣现金；摆得比上次便宜
 * 不退钱。失败零副作用：不扣钱、不改店、风格与招牌也不换。
 * style 不给表示沿用这家店已应用的风格，只换摆法不换墙面地面；
 * sign 不给同理沿用这家店已应用的招牌。 */
var _d3ApplyGuard = Object.create(null);
function decor3dApply(store, items, style, sign) {
  var real = _d3ResolveStore(store);
  if (!real) {
    return { ok: false, reason: '没找到这家店，请回门店列表重新进来。' };
  }
  if (_d3Closed(real)) {
    return { ok: false, reason: '这家店已经关了，店堂不用再摆，先回门店列表看看还在营业的店。' };
  }
  /* 防重入（v2.93 A4）：扣钱会同步发账目消息，消息里再点同一家店
   * 不能双扣；这一笔落定前同店再应用直接拦下。 */
  var key = 's:' + String(real.id);
  if (_d3ApplyGuard[key]) {
    return { ok: false, reason: '这家店的装修正在应用，等这一笔落定再点。' };
  }
  _d3ApplyGuard[key] = true;
  try {
    return _d3ApplyInner(real, items, style, sign);
  } finally {
    delete _d3ApplyGuard[key];
  }
}
function _d3ApplyInner(store, items, style, sign) {
  /* 先把摆法抄一份再测算扣款：扣款消息里改原数组，混不进店里。 */
  var savedItems = Array.isArray(items) ? _d3CloneItems(items) : items;
  if (!_d3StyleInputOk(style)) {
    return { ok: false, reason: '这套墙面地面风格认不出来，请在风格卡里重新选一种再应用。' };
  }
  if (!_d3SignInputOk(sign)) {
    return { ok: false, reason: '这块门头招牌认不出来，请在招牌卡里重新选一种再应用。' };
  }
  var styleNorm = decor3dStyleOf(style, store);
  var signNorm = decor3dSignOf(sign, store);
  var v = _d3ValidateNewLayout(store, savedItems);
  if (!v.ok) return { ok: false, reason: v.reason };
  var metrics = decor3dMetrics(savedItems, store, styleNorm, signNorm,
    _d3EffectivePlan(store, savedItems));
  if (metrics.cost > metrics.budgetLimit) {
    return { ok: false, reason: '这套装修造价 ' + _d3Money(metrics.cost) + '（家具 ' +
      _d3Money(metrics.furnitureCost) + ' + 墙面地面 ' + _d3Money(metrics.styleCost) +
      ' + 门头招牌 ' + _d3Money(metrics.signCost) +
      '），超过这家店 ' + _d3Money(metrics.budgetLimit) +
      ' 的装修预算，先撤掉几件贵的或换套便宜些的风格再应用。' };
  }
  /* 已付造价按整数认、封顶预算限额：小数/天价坏数不造差额。
   * 负数/NaN/读不出的已付造价按店里现摆法对齐（与清洗同一口径，
   * v2.97 B5），不把已付过的家具钱再收一遍；现摆法里混了重叠/
   * 不认识的坏件也照测算口径逐件剔除后对齐（v3.01 B2），
   * 不因为一两件坏件就把整店造价当没付过。 */
  var prevRaw = store.decor3d ? store.decor3d.appliedCost : undefined;
  var prevCost;
  if (typeof prevRaw === 'number' && isFinite(prevRaw) && prevRaw >= 0) {
    prevCost = Math.min(Math.round(prevRaw), metrics.budgetLimit);
  } else if (store.decor3d && Array.isArray(store.decor3d.items)) {
    prevCost = Math.min(
      decor3dMetrics(store.decor3d.items, store,
        decor3dStyleOf(store.decor3d.style),
        decor3dSignOf(store.decor3d.sign)).cost,
      metrics.budgetLimit);
  } else {
    prevCost = 0;
  }
  var charged = Math.max(0, metrics.cost - prevCost);
  if (charged > 0) {
    var cash = _d3CashInfo();
    if (cash.known && cash.cash < charged) {
      return { ok: false, reason: '账上现金只有 ' + _d3Money(cash.cash) + '，这次应用要补 ' +
        _d3Money(charged) + '，还差 ' + _d3Money(charged - cash.cash) + '，等现金宽裕些再摆。' };
    }
    var spent = false;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money &&
          typeof GAME.mut.money.spend === 'function') {
        spent = GAME.mut.money.spend(charged, (store.name || '门店') + '装修');
      }
    } catch (e) { spent = false; }
    if (!spent) {
      return { ok: false, reason: '账上现金不够补这次的 ' + _d3Money(charged) + '，摆法还没应用，店里照旧营业。' };
    }
  }
  savedItems.forEach(function (it) {
    if (it.uid == null || (typeof it.uid !== 'string' && typeof it.uid !== 'number') ||
        (typeof it.uid === 'string' && it.uid.length > 64)) it.uid = _d3NewUid(savedItems);
  });
  store.decor3d = {
    items: savedItems,
    appliedCost: metrics.cost,
    metrics: {
      cost: metrics.cost, furnitureCost: metrics.furnitureCost,
      styleCost: metrics.styleCost, signCost: metrics.signCost,
      seats: metrics.seats, flow: metrics.flow,
      turnover: metrics.turnover, comfort: metrics.comfort,
      dailyCap: metrics.dailyCap, budgetLimit: metrics.budgetLimit,
      trafficFactor: metrics.trafficFactor,
    },
    appliedDay: _d3Day(),
  };
  /* 开局风格不另存字段，旧档与没换过风格的店存档一模一样；
   * 换过才把这家店的墙面地面记下来，各店各记各的。门头招牌
   * 同理：开局的品牌发光字不另存，换过才记。 */
  if (!_d3StyleIsDefault(styleNorm)) store.decor3d.style = styleNorm;
  if (signNorm !== DECOR3D_DEFAULT_SIGN) store.decor3d.sign = signNorm;
  _d3Feed((store.name || '门店') + '照新摆法重新布置了店堂，这家' +
    metrics.tierName + '（' + metrics.area + '㎡）墙面' +
    _d3WallById[styleNorm.wall].name + '、地面' + _d3FloorById[styleNorm.floor].name +
    '、门头' + _d3SignById[signNorm].name +
    '，' + metrics.seats + ' 个座位，动线通畅度 ' +
    metrics.flow + (charged > 0 ? '，这次补了 ' + _d3Money(charged) + '。' : '，没再花钱。'));
  _d3Emit(store);
  return { ok: true, charged: charged, metrics: metrics, style: styleNorm, sign: signNorm };
}

/* 来客系数唯一出口：没应用过摆法的店恒 1；应用过的按店里真摆法
 * 与这家店的墙面地面风格、门头招牌现算并钳 0.92–1.10（v2.93 A8：
 * 不认存档里的旧快照，摆法本身不合法时回 1，等进店清洗后再
 * 算）。风格与招牌只顺着环境舒适度进这一个出口，不另开一条
 * 来客通道。 */
function decor3dTrafficFactor(store) {
  var real = _d3ResolveStore(store);
  if (!real || _d3Closed(real)) return 1;
  if (!real.decor3d || typeof real.decor3d !== 'object') return 1;
  if (!Array.isArray(real.decor3d.items)) return 1;
  if (!decor3dValidate(real.decor3d.items, real).ok) return 1;
  var tf = decor3dMetrics(real.decor3d.items, real,
    decor3dStyleOf(real.decor3d.style),
    decor3dSignOf(real.decor3d.sign)).trafficFactor;
  return _d3Clamp(tf, DECOR3D_PARAMS.trafficMin, DECOR3D_PARAMS.trafficMax);
}

/* 懒种子清洗：旧档没有 decor3d 就不写（保持未应用、来客恒 1）；
 * 有则把坏数据洗干净——不认识的家具、越界重叠的件逐件剔除，
 * 已付造价与测算快照按清洗后的摆法对齐，不凭空造钱。 */
function decor3dEnsure(store) {
  if (!store || typeof store !== 'object') return store;
  if (!store.decor3d) return store;
  if (typeof store.decor3d !== 'object' || Array.isArray(store.decor3d)) {
    delete store.decor3d;
    return store;
  }
  var d = store.decor3d;
  /* 摆法本身读不出来（不是一列家具）整段丢弃回未应用，不拿坏档
   * 罚来客、也不留一笔说不清的已付造价。 */
  if (!Array.isArray(d.items)) {
    delete store.decor3d;
    return store;
  }
  var raw = d.items;
  /* 清洗按这家店的店面大小认（v3.04）：旧摆法比店面大时
   * 平面已扩到装得下，旧件不被当坏件剔掉。 */
  var plan = decor3dPlanOf(store);
  var clean = [], uids = Object.create(null);
  /* 清洗有界（v2.93 A6）：最多扫 2000 件，店堂摆满就停。 */
  for (var i = 0; i < raw.length && i < 2000 && clean.length < plan.cols * plan.rows; i++) {
    var it = raw[i];
    if (!it || typeof it !== 'object' || !_d3ById[it.id]) continue;
    var rot = (it.rot === 90 || it.rot === 180 || it.rot === 270) ? it.rot : 0;
    var uidOk = (typeof it.uid === 'string' && it.uid.length <= 64) ||
      (typeof it.uid === 'number' && isFinite(it.uid));
    var cand = {
      uid: (uidOk && !uids[String(it.uid)]) ? it.uid : _d3NewUid(clean),
      id: it.id,
      x: Math.floor(_d3Num(it.x, -99)),
      z: Math.floor(_d3Num(it.z, -99)),
      rot: rot,
    };
    if (!decor3dValidate(clean.concat([cand]), plan).ok) continue;
    uids[String(cand.uid)] = true;
    clean.push(cand);
  }
  /* 墙面地面风格清洗：认不出的墙面/地面各自回到开局样子，
   * 杂字段不留；洗完是开局风格就不另存字段，旧档零变化。
   * 门头招牌同理清洗：认不出回开局的品牌发光字且不另存。 */
  var styleNorm = decor3dStyleOf(d.style);
  var signNorm = decor3dSignOf(d.sign);
  var metrics = decor3dMetrics(clean, store, styleNorm, signNorm,
    _d3EffectivePlan(store, clean));
  var appliedCost = _d3Num(d.appliedCost, NaN);
  /* 只留摆法/风格/招牌/已付造价/测算/应用日子，坏档塞的杂字段不进存档。 */
  Object.keys(d).forEach(function (k) {
    if (k !== 'items' && k !== 'style' && k !== 'sign' && k !== 'appliedCost' &&
        k !== 'metrics' && k !== 'appliedDay') delete d[k];
  });
  if (_d3StyleIsDefault(styleNorm)) delete d.style;
  else d.style = styleNorm;
  if (signNorm === DECOR3D_DEFAULT_SIGN) delete d.sign;
  else d.sign = signNorm;
  d.items = clean;
  /* 已付造价认原数（摆便宜了不退钱），按整数封顶到预算限额，
   * 坏档写出天价也不占便宜；负数/读不出按当前摆法造价对齐。 */
  d.appliedCost = (isFinite(appliedCost) && appliedCost >= 0)
    ? Math.min(Math.round(appliedCost), Math.max(metrics.cost, metrics.budgetLimit)) : metrics.cost;
  /* 测算快照形状与应用时存的一致，不另塞风格/招牌字段，旧档
   * 清洗后存档不长个（v2.97 B8）。 */
  d.metrics = {
    cost: metrics.cost, furnitureCost: metrics.furnitureCost,
    styleCost: metrics.styleCost, signCost: metrics.signCost,
    seats: metrics.seats, flow: metrics.flow,
    turnover: metrics.turnover, comfort: metrics.comfort,
    dailyCap: metrics.dailyCap, budgetLimit: metrics.budgetLimit,
    trafficFactor: metrics.trafficFactor,
  };
  d.appliedDay = (typeof d.appliedDay === 'number' && isFinite(d.appliedDay) && d.appliedDay > 0)
    ? Math.min(Math.floor(d.appliedDay), 36500) : _d3Day();
  return store;
}

/* ================= 界面：全屏摆店 =================
 * 顶部标题与工具条、右侧家具库、底部数据条，照参考图的样子。
 * 编辑中的摆法是副本，点「应用装修」之前不动店里一分一毫。
 * 左键拖动转视角、滚轮缩放、右键拖动挪视角；点家具卡再点地面放下，
 * 点已摆的家具浮出旋转/拆除。关掉界面就停下画面，不拖慢经营。 */
var _d3CatColor = { seats: '#2e8b6e', kitchen: '#7a8699', counter: '#b07a3f', green: '#4c9a4c', light: '#c9a227', storefront: '#2e8b8b' };

/* 一套模板记下的墙面地面：没记（旧模板）、记坏了（认不出的
 * 墙面/地面、超长的假名字、塞进来的杂字段）都按开局样子认，
 * 只认得出的那一面照记下的来。模板记的是整套样子，不沿用
 * 眼下这家店的墙面地面，套到哪家店都是同一副样子。 */
function decor3dTemplateStyle(template) {
  var raw = (template && typeof template === 'object' && !Array.isArray(template))
    ? template.style : undefined;
  return decor3dStyleOf(raw);
}

/* 一套模板记下的门头招牌：没记（旧模板）、记坏了（认不出的
 * 名字、超长的假名字）都按开局的品牌发光字认。模板记的是
 * 整副样子，不沿用眼下这家店的招牌，套到哪家店都是同一种
 * 招牌、写那家店自己的店名。 */
function decor3dTemplateSign(template) {
  var raw = (template && typeof template === 'object' && !Array.isArray(template))
    ? template.sign : undefined;
  return decor3dSignOf(raw === undefined ? null : raw);
}

function _d3Templates() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state) {
      if (!Array.isArray(GAME.state.decorTemplates)) GAME.state.decorTemplates = [];
      /* 模板清洗（v2.93 A7）：最多留 12 套，摆不进店堂的坏模板丢弃，
       * 名字截到 24 字，杂字段不进存档；最多扫 100 条防坏档拖慢。
       * 墙面地面与门头招牌一并清洗：认不出的回开局样子，洗完
       * 是开局样子就不另存字段，旧模板与默认样子模板存档不长个。 */
      var raw = GAME.state.decorTemplates, clean = [];
      for (var i = 0; i < raw.length && i < 100 && clean.length < DECOR3D_PARAMS.templateCap; i++) {
        var t = raw[i];
        if (!t || typeof t !== 'object' || !Array.isArray(t.items)) continue;
        if (!decor3dValidate(t.items, DECOR3D_TIERS[DECOR3D_TIERS.length - 1]).ok) continue;
        var items = _d3CloneItems(t.items);
        items.forEach(function (it) {
          if ((typeof it.uid !== 'string' && typeof it.uid !== 'number') ||
              (typeof it.uid === 'string' && it.uid.length > 64)) it.uid = _d3NewUid(items);
        });
        var tpl = {
          name: (typeof t.name === 'string' && t.name.trim())
            ? t.name.trim().slice(0, 24) : ('模板' + (clean.length + 1)),
          items: items,
          savedDay: (typeof t.savedDay === 'number' && isFinite(t.savedDay) && t.savedDay > 0)
            ? Math.min(Math.floor(t.savedDay), 36500) : _d3Day(),
        };
        var tplStyle = decor3dTemplateStyle(t);
        if (!_d3StyleIsDefault(tplStyle)) tpl.style = tplStyle;
        var tplSign = decor3dTemplateSign(t);
        if (tplSign !== DECOR3D_DEFAULT_SIGN) tpl.sign = tplSign;
        clean.push(tpl);
      }
      GAME.state.decorTemplates = clean;
      return clean;
    }
  } catch (e) {}
  return null;
}

/* 保存一套摆法模板：家具摆法与眼下的墙面地面、门头招牌一起
 * 记下，下次套用到别的店还是同一副样子。存满 12 套、摆法摆
 * 不进店堂、墙面地面或招牌认不出来都不存，店里与已存模板
 * 一分一毫不动。开局样子不另存风格/招牌字段，与旧模板同形。 */
function decor3dSaveTemplate(name, items, style, sign) {
  var arr = _d3Templates();
  if (!arr) return { ok: false, reason: '模板暂时存不了，请稍后再试。' };
  if (arr.length >= DECOR3D_PARAMS.templateCap) {
    return { ok: false, reason: '模板已经存满 ' + DECOR3D_PARAMS.templateCap + ' 套，先删掉一套旧的再存。' };
  }
  if (!Array.isArray(items) ||
      !decor3dValidate(items, DECOR3D_TIERS[DECOR3D_TIERS.length - 1]).ok) {
    return { ok: false, reason: '这套摆法摆不进店堂，先摆正了再存模板。' };
  }
  if (style !== undefined && !_d3StyleInputOk(style)) {
    return { ok: false, reason: '这套墙面地面风格认不出来，请在风格卡里重新选一种再存模板。' };
  }
  if (sign !== undefined && !_d3SignInputOk(sign)) {
    return { ok: false, reason: '这块门头招牌认不出来，请在招牌卡里重新选一种再存模板。' };
  }
  var styleNorm = decor3dStyleOf(style);
  var signNorm = decor3dSignOf(sign === undefined ? null : sign);
  var cloned = _d3CloneItems(items);
  cloned.forEach(function (it) {
    if ((typeof it.uid !== 'string' && typeof it.uid !== 'number') ||
        (typeof it.uid === 'string' && it.uid.length > 64)) it.uid = _d3NewUid(cloned);
  });
  var tpl = {
    name: (typeof name === 'string' && name.trim())
      ? name.trim().slice(0, 24) : ('摆法' + (arr.length + 1)),
    items: cloned,
    savedDay: _d3Day(),
  };
  if (!_d3StyleIsDefault(styleNorm)) tpl.style = styleNorm;
  if (signNorm !== DECOR3D_DEFAULT_SIGN) tpl.sign = signNorm;
  arr.push(tpl);
  return { ok: true, name: tpl.name, style: styleNorm, sign: signNorm };
}

/* 把一套模板真正应用到一家店：家具与模板记下的墙面地面、门头
 * 招牌一起算整店造价，与这家店上次已付的差额合并真扣现金；
 * 超预算、现金不够整笔拒绝，钱与店都不动。装修页里点「套用」
 * 只是先换到预览里看，点「应用装修」走的也是同一笔账。旧模板
 * 没记风格/招牌按开局样子应用，造价为 0，不另收钱。 */
function decor3dApplyTemplate(store, template) {
  if (!template || typeof template !== 'object' || Array.isArray(template) ||
      !Array.isArray(template.items)) {
    return { ok: false, reason: '这套模板读不出来，请重新存一套再套用。' };
  }
  return decor3dApply(store, template.items,
    decor3dTemplateStyle(template), decor3dTemplateSign(template));
}

/* ================= 店里的人（只管样子，不进存档、不算经营） =================
 * 按摆法现算谁站在哪：收银/吧台/后厨有人当班，座位上坐着客人，
 * 收银台前排一两位，门口进来一位。同一套摆法每次算出来一样，
 * 摆法变了人跟着变。站着的人不站到家具格子上，坐着的人坐在
 * 座位本来的位置上。人数封顶，画面再热闹也不拖慢。 */
function _d3HashNum(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}
/* 每件带座家具的座位位置（家具本地坐标，面朝方向 rotY，+z 为家具正面） */
var _d3SeatSpots = {
  booth4: [[-0.42, -0.68, 0], [0.42, -0.68, 0], [-0.42, 0.68, Math.PI], [0.42, 0.68, Math.PI]],
  booth6: [[-0.85, -0.68, 0], [0, -0.68, 0], [0.85, -0.68, 0],
           [-0.85, 0.68, Math.PI], [0, 0.68, Math.PI], [0.85, 0.68, Math.PI]],
  table2: [[-0.68, 0, Math.PI / 2], [0.68, 0, -Math.PI / 2]],
  table4: [[0, -0.72, 0], [0, 0.72, Math.PI], [-0.72, 0, Math.PI / 2], [0.72, 0, -Math.PI / 2]],
  boothRound: [[-0.72, -0.34], [0, -0.6], [0.72, -0.34], [-0.55, 0.62], [0.55, 0.62]],
  sofa: [[-0.44, 0.02, 0], [0.44, 0.02, 0]],
  stool: [[0, 0, Math.PI]],
  waitBench: [[-0.85, 0.02, 0], [0, 0.02, 0], [0.85, 0.02, 0]],
  /* 外摆桌四边各一位，临街吃饭的人也算店里的人气样子 */
  outdoorSet: [[0, -0.72, 0], [0, 0.72, Math.PI], [-0.72, 0, Math.PI / 2], [0.72, 0, -Math.PI / 2]],
};
/* 当班位置：[本地 x, 本地 z, 面朝 rotY, 差事]，按这个顺序优先上人 */
var _d3StaffSpots = {
  cashier: [-0.55, -0.88, 0, 'counter'],
  stove: [-0.6, 0.92, Math.PI, 'kitchen'],
  bar: [0.45, -0.88, 0, 'counter'],
  prep: [0.25, 0.92, Math.PI, 'kitchen'],
  pickup: [-0.35, -0.88, 0, 'counter'],
  display: [0.35, -0.88, 0, 'counter'],
  sink: [0, 0.92, Math.PI, 'kitchen'],
  oven: [0, 0.92, Math.PI, 'kitchen'],
  /* 明档师傅站在玻璃柜后现切现做，面朝客人；排在最后，
   * 默认摆法当班的人一个不变，撤了别的柜台才轮到明档。 */
  mingdang: [0, -0.88, 0, 'kitchen'],
};
var _d3StaffOrder = ['cashier', 'stove', 'bar', 'prep', 'pickup', 'display', 'sink', 'oven', 'mingdang'];

/* 当班店员在忙什么（v3.04）：差事随岗位与时段走——清晨
 * 当班样子不随时段变，时段只改坐客排队与光影。只管店里
 * 的人气样子，不进经营数值。 */
function _d3StaffActivity(id) {
  var table = {
    cashier: ['ordering', '收银点单', 'front'],
    stove: ['cooking', '灶台出品', 'kitchen'],
    bar: ['drinks', '吧台调饮', 'kitchen'],
    prep: ['prep', '切配摆盘', 'kitchen'],
    pickup: ['pickup', '取餐打包', 'front'],
    display: ['display', '展示柜补货', 'front'],
    sink: ['washing', '洗消收尾', 'kitchen'],
    oven: ['baking', '烤箱出品', 'kitchen'],
    mingdang: ['mingdang', '明档现切', 'kitchen'],
  };
  return table[id] || ['floor', '堂食照应', 'dining'];
}
/* 一件带座家具落在哪个分区：包间区里的座位是包间客人，
 * 外摆座位在临街面，其余都在堂食。 */
function _d3ItemZone(item, plan) {
  var c = item && _d3ById[item.id];
  if (c && c.zone === 'outdoor') return 'front';
  var pz = plan && plan.privateZone;
  if (pz && item.x >= pz.x && item.x < pz.x + pz.w &&
      item.z >= pz.z && item.z < pz.z + pz.d) return 'private';
  return 'dining';
}
/* 沿空地找一条走得通的路（v3.04）：从出发格走到最近的
 * 目标格，拐弯处留一个点，返回店面坐标的一串路点。路被
 * 家具堵死就返回 null——人走不过去，动线也正堵在那里。 */
function _d3RouteCells(plan, occ, from, targets, minCells) {
  if (!from || !targets || !targets.length) return null;
  var cols = plan.cols, rows = plan.rows;
  function free(x, z) {
    return x >= 0 && x < cols && z >= 0 && z < rows && !occ[x + ',' + z];
  }
  if (!free(from[0], from[1])) return null;
  var targetSet = Object.create(null);
  targets.forEach(function (t) {
    if (t && free(t[0], t[1])) targetSet[t[0] + ',' + t[1]] = true;
  });
  if (!Object.keys(targetSet).length) return null;
  var prev = Object.create(null), seen = Object.create(null);
  var dist = Object.create(null);
  var queue = [[from[0], from[1]]];
  seen[from[0] + ',' + from[1]] = true;
  dist[from[0] + ',' + from[1]] = 0;
  var found = null;
  while (queue.length && !found) {
    var cur = queue.shift();
    if (targetSet[cur[0] + ',' + cur[1]] &&
        dist[cur[0] + ',' + cur[1]] >= (minCells || 2)) { found = cur; break; }
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var di = 0; di < dirs.length; di++) {
      var nx = cur[0] + dirs[di][0], nz = cur[1] + dirs[di][1];
      var k = nx + ',' + nz;
      if (!free(nx, nz) || seen[k]) continue;
      seen[k] = true;
      dist[k] = dist[cur[0] + ',' + cur[1]] + 1;
      prev[k] = cur;
      queue.push([nx, nz]);
    }
  }
  if (!found) return null;
  var cells = [found], node = found;
  while (node[0] !== from[0] || node[1] !== from[1]) {
    node = prev[node[0] + ',' + node[1]];
    if (!node) return null;
    cells.push(node);
  }
  cells.reverse();
  if (cells.length < 3 || cells.length > 60) return null;
  /* 只留拐弯与首尾，路上走起来顺；路点落在格子中心 */
  var pts = [];
  for (var i = 0; i < cells.length; i++) {
    var keep = i === 0 || i === cells.length - 1;
    if (!keep) {
      var a = cells[i - 1], b = cells[i], c2 = cells[i + 1];
      keep = (b[0] - a[0] !== c2[0] - b[0]) || (b[1] - a[1] !== c2[1] - b[1]);
    }
    if (keep) {
      pts.push({
        x: _d3R4(cells[i][0] + 0.5 - cols / 2),
        z: _d3R4(cells[i][1] + 0.5 - rows / 2),
      });
    }
  }
  return pts.length >= 2 ? pts : null;
}
/* 出品口一侧的空地：明档、取餐台、展示柜、吧台朝堂食的
 * 那一面，端托盘的店员走到这里取菜。 */
function _d3PassTargets(plan, occ, valid) {
  var out = [];
  ['mingdang', 'pickup', 'display', 'bar', 'sauceBar'].forEach(function (id) {
    valid.forEach(function (it) {
      if (it.id !== id) return;
      var f = _d3Foot(it);
      for (var dx = 0; dx < f.w; dx++) out.push([it.x + dx, it.z + f.d]);
    });
  });
  if (!out.length) {
    for (var x = 0; x < plan.cols; x++) out.push([x, plan.kitchenRows]);
  }
  return out;
}
/* 等位与收银一侧的空地：等位沙发、等位长椅前与收银台
 * 旁边，刚进门的客人往这里走。 */
function _d3FrontTargets(plan, occ, valid) {
  var out = [];
  valid.forEach(function (it) {
    var f = _d3Foot(it);
    if (it.id === 'sofa' || it.id === 'waitBench') {
      for (var dx = 0; dx < f.w; dx++) out.push([it.x + dx, it.z - 1]);
    } else if (it.id === 'cashier') {
      out.push([it.x - 1, it.z], [it.x + f.w, it.z],
        [it.x, it.z - 1], [it.x + f.w - 1, it.z - 1]);
    }
  });
  if (!out.length) out.push([plan.doorX[0] - 2, plan.doorZ]);
  return out;
}

/* mood 只改坐客/排队的人数样子（v2.99 时段氛围），不给或给
 * 午市与从前一模一样；人数上限照旧封顶，不进经营数值。
 * 店面大小按这家店的面积分档（v3.04）：人站在本店地面上，
 * 按进门等位、收银点单、取餐上菜、堂食就餐的真实动线
 * 活动；端托盘的店员与刚进门的客人带一条沿空地走的路，
 * 摆法把路堵死就没有这条路。不给店按标准店算。 */
function decor3dPeoplePlan(items, mood, store, peak) {
  var moodP = decor3dMoodOf(mood);
  /* 营业高峰（v3.10）：给了高峰读数（或 true 现算）就按
   * 高峰样子上人——座位坐多满、等位站几位、收银排几位、
   * 端菜跑多快都随读数走；不给与从前一模一样。 */
  var peakP = peak === true
    ? _d3PeakClean(decor3dPeakOf(items, store, { mood: moodP.id }))
    : _d3PeakClean(peak);
  var plan = decor3dPlanOf(store);
  /* 摆法本身比店面还大时（大店模板先看看）按摆法占到的
   * 大小上人，封顶旗舰店，免得人被算到店外。 */
  var ext = _d3ExtentOf(items);
  var capTier = DECOR3D_TIERS[DECOR3D_TIERS.length - 1];
  if (ext.cols > plan.cols) {
    plan.cols = Math.min(ext.cols + (ext.cols % 2), capTier.cols);
  }
  if (ext.rows > plan.rows) plan.rows = Math.min(ext.rows, capTier.rows);
  plan.doorX = [plan.cols / 2 - 1, plan.cols / 2];
  plan.doorZ = plan.rows - 1;
  var list = Array.isArray(items) ? items.slice(0, 400) : [];
  var occ = Object.create(null);
  var valid = [];
  list.forEach(function (it) {
    var c = it && _d3ById[it.id];
    if (!c) return;
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) return;
    /* 没落在格子上的坏件不上人（v2.97 B3）：NaN/小数坐标与校验、
     * 测算同一口径，不把人算到没法站的位置。 */
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z) return;
    var f = _d3Foot(it);
    if (it.x < 0 || it.z < 0 || it.x + f.w > plan.cols || it.z + f.d > plan.rows) return;
    /* 与先摆的家具叠在一起的坏件不双份上人。 */
    for (var oz = 0; oz < f.d; oz++) {
      for (var ox = 0; ox < f.w; ox++) {
        if (occ[(it.x + ox) + ',' + (it.z + oz)]) return;
      }
    }
    valid.push(it);
    for (var dz = 0; dz < f.d; dz++) {
      for (var dx = 0; dx < f.w; dx++) occ[(it.x + dx) + ',' + (it.z + dz)] = true;
    }
  });
  function toWorld(it, lx, lz, lrot) {
    var f = _d3Foot(it);
    var cx = it.x + f.w / 2 - plan.cols / 2;
    var cz = it.z + f.d / 2 - plan.rows / 2;
    var ry = -((it.rot || 0) * Math.PI / 180);
    var cos = Math.cos(ry), sin = Math.sin(ry);
    return {
      x: _d3R4(cx + lx * cos + lz * sin),
      z: _d3R4(cz - lx * sin + lz * cos),
      rotY: _d3R4(ry + (lrot || 0)),
    };
  }
  function cellFree(wx, wz) {
    var cx = Math.floor(wx + plan.cols / 2);
    var cz = Math.floor(wz + plan.rows / 2);
    if (cx < 0 || cz < 0 || cx >= plan.cols || cz >= plan.rows) return false;
    return !occ[cx + ',' + cz];
  }
  var people = [];
  /* 人与人不重叠（v3.01 B3）：后上的人离先站好的人太近就换个
   * 位置或不上，免得端托盘的、门口进来的与当班/坐客站成一个人。
   * 默认摆法里人与人本来就离得远，这条不改开局样子。 */
  function tooClose(wx, wz) {
    for (var pi = 0; pi < people.length; pi++) {
      var dx = people[pi].x - wx, dz = people[pi].z - wz;
      if (dx * dx + dz * dz < 0.45 * 0.45) return true;
    }
    return false;
  }
  /* 当班店员 */
  var staffCount = 0;
  _d3StaffOrder.forEach(function (id) {
    if (staffCount >= DECOR3D_ART.staffMax) return;
    for (var i = 0; i < valid.length; i++) {
      if (valid[i].id !== id) continue;
      var spot = _d3StaffSpots[id];
      var w = toWorld(valid[i], spot[0], spot[1], spot[2]);
      /* 当班位置落到店外（柜台贴墙/转向）就不上这个人（v2.97 B3），
       * 换同类下一件再试；后厨当班那格被别的家具占了同样跳过。 */
      if (w.x < -plan.cols / 2 || w.x >= plan.cols / 2 ||
          w.z < -plan.rows / 2 || w.z >= plan.rows / 2) continue;
      if (spot[3] === 'kitchen' && !cellFree(w.x, w.z)) continue;
      if (tooClose(w.x, w.z)) continue;
      var act = _d3StaffActivity(id);
      people.push({
        role: 'staff', duty: spot[3], pose: 'stand',
        x: w.x, z: w.z, rotY: w.rotY,
        variant: _d3HashNum('staff:' + id + ':' + valid[i].uid) % 24,
        hold: null, activity: act[0], activityName: act[1], zone: act[2],
      });
      staffCount += 1;
      break;
    }
  });
  /* 坐着的客人：座位越多坐得越满，封顶；挑哪几个座位由摆法本身定 */
  var seatCands = [];
  var totalSeats = 0;
  valid.forEach(function (it) {
    var c = _d3ById[it.id];
    totalSeats += c.seats || 0;
    var spots = _d3SeatSpots[it.id];
    if (!spots) return;
    spots.forEach(function (s, si) {
      var lrot = s[2];
      if (lrot == null) lrot = Math.atan2(0 - s[0], -0.05 - s[1]);   // 圆卡座朝桌心
      var w = toWorld(it, s[0], s[1], lrot);
      seatCands.push({
        score: _d3HashNum('seat:' + it.uid + ':' + si),
        person: {
          role: 'customer', duty: 'floor', pose: 'sit',
          x: w.x, z: w.z, rotY: w.rotY,
          variant: _d3HashNum('cust:' + it.uid + ':' + si) % 30,
          hold: null,
          activity: 'dining',
          activityName: moodP.id === 'morning' ? '吃早餐'
            : moodP.id === 'night' ? '吃夜宵' : '堂食就餐',
          zone: _d3ItemZone(it, plan),
        },
      });
    });
  });
  seatCands.sort(function (a, b) { return a.score - b.score; });
  /* 高峰时坐客按座位坐满程度来，并给排队、等位与端菜的
   * 店员留位置，人数封顶照旧、端菜的人不被挤没。 */
  var sitWant = peakP
    ? Math.min(5, Math.round(6 * peakP.sitRatio))
    : Math.min(DECOR3D_ART.customerMax - 3,
        Math.max(0, Math.round(totalSeats * 0.24 * moodP.sitRatio)));
  var customers = 0;
  for (var si2 = 0; si2 < seatCands.length && customers < sitWant; si2++) {
    if (tooClose(seatCands[si2].person.x, seatCands[si2].person.z)) continue;
    people.push(seatCands[si2].person);
    customers += 1;
  }
  /* 站着的客人：收银台前排队（午市一位、夜宵两位、清晨还没人排）、
   * 门口进来一位 */
  var cashier = null;
  valid.forEach(function (it) { if (it.id === 'cashier' && !cashier) cashier = it; });
  /* 高峰时收银台前的队随排队读数走（画面上最多站三位，
   * 其余在叫号卡上数）；平常照时段样子。 */
  var queueWant = peakP
    ? Math.min(2, Math.ceil(peakP.orderingQueue / 3)) : moodP.queue;
  if (cashier) {
    for (var qi = 0; qi < queueWant && customers < DECOR3D_ART.customerMax; qi++) {
      var qw = toWorld(cashier, -0.55, 1.18 + qi * 0.78, Math.PI);
      /* 收银台贴着店门时队尾会排到店外，第二位起改在门边等位，
       * 人还是在店里；第一位照旧（午市样子不变）。 */
      if ((!cellFree(qw.x, qw.z) || tooClose(qw.x, qw.z)) && qi > 0) {
        var waitZ = plan.rows / 2 - 0.55;
        var waitSpots = [[-0.7, waitZ], [1.7, waitZ], [-1.9, waitZ]];
        for (var wi = 0; wi < waitSpots.length; wi++) {
          if (cellFree(waitSpots[wi][0], waitSpots[wi][1]) &&
              !tooClose(waitSpots[wi][0], waitSpots[wi][1])) {
            qw = { x: waitSpots[wi][0], z: waitSpots[wi][1], rotY: Math.PI };
            break;
          }
        }
      }
      if (!cellFree(qw.x, qw.z) || tooClose(qw.x, qw.z)) continue;
      people.push({
        role: 'customer', duty: 'floor', pose: 'stand',
        x: qw.x, z: qw.z, rotY: qw.rotY,
        variant: _d3HashNum('queue:' + cashier.uid + (qi ? ':' + qi : '')) % 30,
        hold: qi ? null : 'phone',
        activity: qi ? 'waiting' : 'ordering',
        activityName: qi ? '等位候餐' : '收银点单', zone: 'front',
      });
      customers += 1;
    }
  }
  /* 高峰等位的人站在等位区与店门边（画面上最多两位，
   * 人数读数在叫号卡上）；站不下就不硬塞，人数封顶照旧。 */
  if (peakP && peakP.waitingPeople > 0) {
    var waitWant = Math.min(2, Math.ceil(peakP.waitingPeople / 6));
    var waitRowZ = plan.rows / 2 - 0.55;
    var waitSpotsAll = [[-0.7, waitRowZ], [1.7, waitRowZ], [-1.9, waitRowZ],
      [-3.1, waitRowZ], [2.9, waitRowZ]];
    for (var wqi = 0; wqi < waitWant && customers < DECOR3D_ART.customerMax; wqi++) {
      var placedWait = false;
      for (var wsi = 0; wsi < waitSpotsAll.length && !placedWait; wsi++) {
        var wsp = waitSpotsAll[wsi];
        if (!cellFree(wsp[0], wsp[1]) || tooClose(wsp[0], wsp[1])) continue;
        people.push({
          role: 'customer', duty: 'floor', pose: 'stand',
          x: wsp[0], z: wsp[1], rotY: Math.PI,
          variant: _d3HashNum('peakwait:' + wqi + ':' + valid.length) % 30,
          hold: wqi ? null : 'phone',
          activity: 'waiting', activityName: '等位候餐', zone: 'front',
        });
        customers += 1;
        placedWait = true;
      }
      if (!placedWait) break;
    }
  }
  var doorSpot = { x: 0.5, z: plan.rows / 2 - 0.55 };
  if (moodP.door && valid.length && customers < DECOR3D_ART.customerMax &&
      /* 高峰时给端菜的店员留一个位置，进门的人不占满画面 */
      (!peakP || people.length < DECOR3D_ART.peopleMax - 1) &&
      cellFree(doorSpot.x, doorSpot.z) && !tooClose(doorSpot.x, doorSpot.z)) {
    var doorPerson = {
      role: 'customer', duty: 'floor', pose: 'stand',
      x: doorSpot.x, z: doorSpot.z, rotY: Math.PI,
      variant: _d3HashNum('door:' + valid.length) % 30, hold: null,
      activity: 'entering', activityName: '进门等位', zone: 'front',
    };
    /* 刚进门的客人往等位与收银那边走：路走得通才走，
     * 摆法把店门堵住就站在门边，与动线同一回事。 */
    var doorRoute = _d3RouteCells(plan, occ,
      [plan.doorX[1], plan.doorZ],
      _d3FrontTargets(plan, occ, valid), 3);
    if (doorRoute) {
      doorPerson.route = doorRoute;
      doorPerson.speed = (moodP.id === 'night' ? 0.55 : 0.8) *
        (peakP ? _d3Clamp(1.15 - peakP.waitingPeople * 0.02, 0.7, 1.15) : 1);
    }
    people.push(doorPerson);
    customers += 1;
  }
  /* 端托盘的店员：堂食中间找一块空地站着上菜 */
  if (staffCount > 0 && people.length < DECOR3D_ART.peopleMax) {
    var aisle = [[0.5, 0.5], [-1.5, 0.5], [2.5, 0.5], [0.5, 2.5], [-2.5, 2.5], [3.5, 2.5]];
    if (plan.cols > DECOR3D_COLS) {
      aisle = aisle.concat([[-4.5, 0.5], [5.5, 0.5], [-4.5, 2.5], [5.5, 2.5],
        [0.5, -1.5], [-3.5, -1.5], [4.5, -1.5]]);
    }
    for (var ai = 0; ai < aisle.length; ai++) {
      if (cellFree(aisle[ai][0], aisle[ai][1]) && !tooClose(aisle[ai][0], aisle[ai][1])) {
        var trayPerson = {
          role: 'staff', duty: 'floor', pose: 'stand',
          x: aisle[ai][0], z: aisle[ai][1], rotY: -0.7,
          variant: _d3HashNum('tray:' + valid.length) % 24, hold: 'tray',
          activity: 'serving', activityName: '端菜上桌', zone: 'dining',
        };
        /* 端托盘的店员在出品口与堂食之间来回走：沿空地找
         * 一条走得通的路，摆法把出品口堵死就只能站着等。 */
        var startCell = [Math.floor(aisle[ai][0] + plan.cols / 2),
          Math.floor(aisle[ai][1] + plan.rows / 2)];
        var trayRoute = _d3RouteCells(plan, occ, startCell,
          _d3PassTargets(plan, occ, valid));
        if (trayRoute) {
          trayPerson.route = trayRoute;
          trayPerson.speed = _d3R4(0.85 * (peakP ? peakP.traySpeedFactor : 1));
        }
        people.push(trayPerson);
        break;
      }
    }
  }
  return people.slice(0, DECOR3D_ART.peopleMax);
}

/* 缩略图取景：按家具实际大小算镜头距离，吊灯只取灯头一段，
 * 免得一根长吊线把灯缩成一个点。纯测算，不画图。 */
function decor3dThumbFrame(size, id) {
  var sx = Math.max(0.2, _d3Num(size && size.x, 1));
  var sy = Math.max(0.2, _d3Num(size && size.y, 1));
  var sz = Math.max(0.2, _d3Num(size && size.z, 1));
  var fitH = sy, targetY = sy / 2;
  if (id === 'pendant') { fitH = Math.min(sy, 1.55); targetY = Math.max(1.9, sy - 0.85); }
  var radius = 0.5 * Math.sqrt(Math.max(sx, sz) * Math.max(sx, sz) + fitH * fitH);
  var dist = radius / Math.sin(17 * Math.PI / 180) * 0.96;
  return {
    dist: _d3R4(_d3Clamp(dist, 1.9, 7.5)),
    targetY: _d3R4(targetY),
    fitH: _d3R4(fitH),
  };
}

/* ================= 门店临街外观层 =================
 * 站到街边看这家店：临街立面、品牌字加业态的招牌、橱窗
 * 陈列、外摆位、门口等位区，面宽与开间随面积四档走，立面
 * 与雨棚颜色随店里选的墙面风格和品牌色走，招牌样子随选的
 * 门头招牌走。纯呈现：不另造账、不扣钱、不进存档，摆法、
 * 造价与经营数值一概不动；没进装修界面时什么都不发生，
 * 开局数字与旧档一模一样。橱窗与外摆的处数还会照老板已
 * 摆进店里的橱窗外摆件数往上对，店外看着和店里是一回事。
 * 店内/店外两个视角只记当次打开期间，关掉再进来回到店内。 */
var DECOR3D_EXTERIOR_TIERS = {
  small:    { baysPerSide: 1, displays: 1, outdoorSets: 1, queueSlots: 3 },
  standard: { baysPerSide: 2, displays: 2, outdoorSets: 2, queueSlots: 4 },
  large:    { baysPerSide: 2, displays: 3, outdoorSets: 3, queueSlots: 5 },
  flagship: { baysPerSide: 3, displays: 4, outdoorSets: 4, queueSlots: 6 },
};
/* 立面配色随墙面风格走：暖白墙配墨绿雨棚、墨绿墙板配黄铜
 * 线条、原木格栅配原木立面、品牌砖墙配砖红立面，品牌墨绿
 * 与奶油色四档都在，街上老远认得出是行无疆。 */
var DECOR3D_FACADE_PALETTES = {
  warmPlaster: { panel: 0xf3e8d2, panelCss: '#f3e8d2', trim: 0xc9a24b,
    awningA: 0x1e6b47, awningB: 0xf6efe3, pier: 0xe9dcc0 },
  greenPanel: { panel: 0x1e5c40, panelCss: '#1e5c40', trim: 0xc9a24b,
    awningA: 0x174f36, awningB: 0xf6efe3, pier: 0x174a33 },
  woodSlat: { panel: 0xc79a63, panelCss: '#c79a63', trim: 0x8f5c33,
    awningA: 0x1e6b47, awningB: 0xf6efe3, pier: 0xb98a58 },
  brandBrick: { panel: 0xa8503a, panelCss: '#a8503a', trim: 0xf6efe3,
    awningA: 0x9e3b32, awningB: 0xf6efe3, pier: 0x96452f },
};
/* 招牌板面与字色照门头招牌四种样子来，与店里那块同一副。 */
var DECOR3D_SIGN_FACES = {
  brandGlow: { board: '#174f36', ink: '#f6efe3', glow: 0.55 },
  woodCarved: { board: '#b98a58', ink: '#5a3a1e', glow: 0.12 },
  neonTube: { board: '#221a38', ink: '#ff9ec7', glow: 1.1 },
  metal3d: { board: '#ddd6c4', ink: '#8a6d2f', glow: 0.25 },
};
/* 店名拆品牌字与分店名：「行无疆·广州1店」品牌是行无疆、
 * 分店是广州1店；没写分店名的就整名当品牌字。业态读这家
 * 店自己的业态字段，旧店没记业态就不硬编，招牌副字写分店
 * 名，再没有就写餐饮。坏输入一律清洗成一小段干净字。 */
function _d3CleanSignText(v, cap) {
  if (typeof v !== 'string') return '';
  return v.replace(/[<>&"'`\\]/g, '').trim().slice(0, cap || 12);
}
function decor3dSignTextOf(store) {
  var name = _d3CleanSignText(store && store.name, 24) || '行无疆';
  var parts = name.split('·');
  var brand = parts.length > 1 ? (parts[0].trim() || '行无疆')
    : (name.indexOf('行无疆') === 0 ? '行无疆' : name);
  var suffix = parts.length > 1 ? parts.slice(1).join('·').trim() : '';
  var kind = _d3CleanSignText(store && store.kind, 6);
  var sub = kind
    ? (suffix ? kind + ' · ' + suffix : kind)
    : (suffix || '餐饮');
  return {
    brand: brand, suffix: suffix, kind: kind, storeName: name,
    mainText: brand, subText: sub,
    bandText: kind ? brand + ' · ' + kind : brand + ' · ' + sub,
  };
}
/* 橱窗里摆什么随业态走：烘焙摆面包、茶饮摆杯饮、火锅烧烤
 * 与其它摆招牌菜，路过的人一眼知道这家卖什么。 */
function _d3DisplayKindOf(kind) {
  if (kind === '烘焙') return { id: 'bakery', label: '刚出炉的面包蛋糕' };
  if (kind === '茶饮' || kind === '咖啡') return { id: 'tea', label: '现做的杯饮' };
  if (kind === '火锅') return { id: 'hotpot', label: '热气腾腾的锅底与鲜切' };
  if (kind === '烧烤' || kind === '酒馆') return { id: 'bbq', label: '现烤的串与小菜' };
  return { id: 'dishes', label: '招牌菜' };
}
/* 一家店的临街外观样子：面宽、开间、招牌字、立面配色、
 * 橱窗陈列位、外摆位、等位区与雨棚位置都从面积分档、墙面
 * 风格、门头招牌和已摆的橱窗外摆件数派生，只读不写，
 * 传进来的店与摆法一个字都不改。opts.queuePeople 是门口
 * 此刻站着等位的人数（高峰时照真实等位人数、平常时照时段
 * 人气），封顶到等位区站得下的人数。 */
function decor3dExteriorOf(store, style, sign, items, opts) {
  var plan = decor3dPlanOf(store);
  var spec = DECOR3D_EXTERIOR_TIERS[plan.tier] ||
    DECOR3D_EXTERIOR_TIERS.standard;
  var st = decor3dStyleOf(style, store);
  var signId = decor3dSignOf(sign, store);
  var palette = DECOR3D_FACADE_PALETTES[st.wall] ||
    DECOR3D_FACADE_PALETTES.warmPlaster;
  var face = DECOR3D_SIGN_FACES[signId] || DECOR3D_SIGN_FACES.brandGlow;
  var text = decor3dSignTextOf(store);
  var displayKind = _d3DisplayKindOf(text.kind);
  var W = plan.cols, fz = plan.rows / 2, doorHalf = 1;
  var bayW = (W / 2 - doorHalf) / spec.baysPerSide;
  var bayCenters = [];
  [-1, 1].forEach(function (side) {
    for (var i = 0; i < spec.baysPerSide; i++) {
      bayCenters.push(_d3R4(side * (doorHalf + bayW * (i + 0.5))));
    }
  });
  bayCenters.sort(function (a, b) { return a - b; });
  /* 已摆进店里的橱窗与外摆件数：店外处数照着对，摆得多
   * 店外就热闹些，封顶到临街面摆得下为止。 */
  var placedWindow = 0, placedOutdoor = 0;
  (Array.isArray(items) ? items : []).slice(0, 1000).forEach(function (it) {
    var c = it && _d3ById[it.id];
    if (!c || c.cat !== 'storefront') return;
    if (c.zone === 'window') placedWindow += 1;
    if (c.zone === 'outdoor' && it.id === 'outdoorSet') placedOutdoor += 1;
  });
  var displayCount = Math.min(bayCenters.length,
    Math.max(spec.displays, placedWindow));
  var displays = [];
  for (var di = 0; di < displayCount; di++) {
    /* 从两边往中间挑橱窗位，门口正前方不挡客人进出 */
    var pick = di % 2 === 0
      ? bayCenters[Math.floor(di / 2)]
      : bayCenters[bayCenters.length - 1 - Math.floor(di / 2)];
    displays.push({
      x: pick, z: _d3R4(fz + 1.2), kind: displayKind.id,
      label: displayKind.label,
    });
  }
  displays.sort(function (a, b) { return a.x - b.x; });
  var outdoorCount = Math.min(6, Math.max(spec.outdoorSets, placedOutdoor));
  var outdoorX = [-0.24, 0.24, -0.40, 0.40, -0.47, 0.47];
  var outdoor = [];
  for (var oi = 0; oi < outdoorCount; oi++) {
    outdoor.push({
      x: _d3R4(outdoorX[oi] * W),
      z: _d3R4(fz + (oi % 2 ? 1.95 : 1.62)),
      umbrella: oi % 2 === 0,
    });
  }
  var queuePeopleRaw = opts && opts.queuePeople;
  var queuePeople = (typeof queuePeopleRaw === 'number' &&
    isFinite(queuePeopleRaw))
    ? Math.round(_d3Clamp(queuePeopleRaw, 0, spec.queueSlots)) : 2;
  var queue = { slots: spec.queueSlots, people: queuePeople, posts: [], spots: [] };
  for (var qi = 0; qi <= spec.queueSlots; qi++) {
    queue.posts.push({ x: _d3R4(1.55 + qi * 1.02), z: _d3R4(fz + 0.98) });
  }
  for (var qp = 0; qp < queuePeople; qp++) {
    queue.spots.push({ x: _d3R4(1.95 + qp * 0.92), z: _d3R4(fz + 0.68) });
  }
  var piers = [-W / 2, W / 2, -doorHalf - 0.05, doorHalf + 0.05];
  for (var pi = 1; pi < spec.baysPerSide; pi++) {
    piers.push(_d3R4(-(doorHalf + bayW * pi)));
    piers.push(_d3R4(doorHalf + bayW * pi));
  }
  piers = piers.filter(function (x, i) { return piers.indexOf(x) === i; })
    .sort(function (a, b) { return a - b; });
  var awnings = bayCenters.map(function (x) {
    return { x: x, w: _d3R4(Math.max(1.2, bayW - 0.24)) };
  });
  return {
    tier: plan.tier, tierName: plan.tierName, area: plan.area,
    cols: W, rows: plan.rows, frontZ: fz,
    facadeWidthM: W, bays: bayCenters.length, bayWidth: _d3R4(bayW),
    bayCenters: bayCenters, piers: piers, awnings: awnings,
    wallStyle: st.wall, signStyle: signId,
    sign: {
      brand: text.brand, suffix: text.suffix, kind: text.kind,
      storeName: text.storeName, mainText: text.mainText,
      subText: text.subText, bandText: text.bandText,
      board: face.board, ink: face.ink, glow: face.glow,
    },
    palette: {
      panel: palette.panel, panelCss: palette.panelCss, trim: palette.trim,
      awningA: palette.awningA, awningB: palette.awningB, pier: palette.pier,
    },
    displayKind: displayKind.id, displayLabel: displayKind.label,
    displays: displays, outdoor: outdoor, queue: queue,
    placedWindow: placedWindow, placedOutdoor: placedOutdoor,
    desc: '临街面宽约' + W + '米，' + bayCenters.length +
      '开间橱窗，招牌写着「' + text.bandText + '」，橱窗里摆着' +
      displayKind.label + '，门口有' + outdoor.length +
      '处外摆和能站' + spec.queueSlots + '人的等位区。',
  };
}
/* 店内/店外视角：默认店内（进来与从前一模一样），点店外
 * 站到街边看临街面，Esc 或点店内回到店里，店里再按 Esc
 * 才是关界面。只记当次打开期间，不进存档。 */
function decor3dViewOf(view) {
  return view === 'exterior' ? 'exterior' : 'interior';
}
function decor3dViewNext(current, action) {
  var cur = decor3dViewOf(current);
  if (action === 'exterior') return { view: 'exterior', close: false };
  if (action === 'interior') return { view: 'interior', close: false };
  if (action === 'toggle') {
    return { view: cur === 'exterior' ? 'interior' : 'exterior', close: false };
  }
  if (action === 'escape') {
    return cur === 'exterior'
      ? { view: 'interior', close: false }
      : { view: 'interior', close: true };
  }
  return { view: cur, close: false };
}
/* 镜头距离随店面大小走，四档与从前一致。 */
function _d3CamRadiusOf(cols) {
  return cols <= 10 ? 16 : cols <= 14 ? 19 : cols <= 18 ? 22.5 : 26;
}
/* 两个视角的镜头预设位：店内就是从前的等轴视角一字不改；
 * 店外站到街对面稍偏一侧，抬头看招牌与整面临街面，面宽
 * 越大退得越远。拖动旋转、滚轮缩放、右键平移与漫游在
 * 两个视角都照常能用。 */
function decor3dViewCamOf(view, storeOrPlan) {
  var plan = (storeOrPlan && storeOrPlan.isPlan)
    ? storeOrPlan : decor3dPlanOf(storeOrPlan);
  if (decor3dViewOf(view) === 'exterior') {
    return {
      theta: 0.24, phi: 1.22,
      radius: plan.cols <= 10 ? 14.5 : plan.cols <= 14 ? 17
        : plan.cols <= 18 ? 20 : 23,
      tx: 0, tz: _d3R4(plan.rows / 2 - 0.5), ty: 1.7,
    };
  }
  return {
    theta: 0.62, phi: 0.92, radius: _d3CamRadiusOf(plan.cols),
    tx: 0, tz: 0.4, ty: 0,
  };
}
/* 招牌字面：店名与业态现写上去，离线程序画字不贴外部素材；
 * 写字的地方没有就留一块带色的板，样子还认得出。 */
function _d3ExteriorTextPlane(THREE, lines, w, h, bg, ink, glow) {
  var mat = null;
  try {
    if (typeof document !== 'undefined' && document.createElement) {
      var c = document.createElement('canvas');
      c.width = 1024; c.height = Math.max(128, Math.round(1024 * h / w));
      var ctx = c.getContext && c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var n = lines.length;
        lines.forEach(function (line, i) {
          var px = n === 1 ? c.height * 0.52
            : (i === 0 ? c.height * 0.34 : c.height * 0.24);
          ctx.font = '700 ' + Math.round(px) +
            'px "PingFang SC","Microsoft YaHei",sans-serif';
          var tw = ctx.measureText(line).width;
          if (tw > c.width * 0.92) {
            px = px * c.width * 0.92 / tw;
            ctx.font = '700 ' + Math.round(px) +
              'px "PingFang SC","Microsoft YaHei",sans-serif';
          }
          ctx.fillText(line, c.width / 2,
            n === 1 ? c.height / 2 : c.height * (i === 0 ? 0.34 : 0.72));
        });
        var tex = new THREE.CanvasTexture(c);
        if (THREE.SRGBColorSpace && 'colorSpace' in tex) {
          tex.colorSpace = THREE.SRGBColorSpace;
        }
        mat = new THREE.MeshStandardMaterial({
          map: tex, emissiveMap: tex, emissive: 0xffffff,
          emissiveIntensity: glow, roughness: 0.55,
        });
      }
    }
  } catch (e) { mat = null; }
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(bg), roughness: 0.6,
      emissive: new THREE.Color(bg), emissiveIntensity: glow * 0.5,
    });
  }
  mat.userData.d3Glow = 'neon';
  mat.userData.d3GlowBase = glow;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}
/* 把临街外观样子摆成实景：地面层（橱窗陈列台、外摆桌椅、
 * 等位栏与等位的人、门口菜单牌、窗下花箱）店内店外都看得
 * 见；立面层（立柱、檐口招牌带、雨棚、侧招灯箱、两侧邻店）
 * 只在店外视角立起来，免得挡着老板在店里摆家具。全是
 * 程序化几何与现写的字，不贴实景图。招牌与灯泡挂发光记号，
 * 亮度随时段氛围走，夜宵最亮。 */
function _d3BuildExterior(THREE, ext, mood) {
  var ground = new THREE.Group();
  ground.name = 'decor3d_exterior_ground';
  var facade = new THREE.Group();
  facade.name = 'decor3d_exterior_facade';
  var W = ext.cols, fz = ext.frontZ, pal = ext.palette;
  function mat(color, rough, extra) {
    var m = new THREE.MeshStandardMaterial(Object.assign(
      { color: color, roughness: rough == null ? 0.85 : rough }, extra || {}));
    return m;
  }
  function box(g, m, w, h, d, x, y, z, ry, rx) {
    var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    if (ry) o.rotation.y = ry;
    if (rx) o.rotation.x = rx;
    o.castShadow = true; o.receiveShadow = true;
    g.add(o);
    return o;
  }
  function cyl(g, m, rT, rB, h, x, y, z, seg, rx, rz) {
    var o = new THREE.Mesh(
      new THREE.CylinderGeometry(rT, rB, h, seg || 14), m);
    o.position.set(x, y, z);
    if (rx) o.rotation.x = rx;
    if (rz) o.rotation.z = rz;
    o.castShadow = true; o.receiveShadow = true;
    g.add(o);
    return o;
  }
  function sph(g, m, r, x, y, z, sy) {
    var o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), m);
    o.position.set(x, y, z);
    if (sy) o.scale.y = sy;
    o.castShadow = true; o.receiveShadow = true;
    g.add(o);
    return o;
  }
  var mPanel = mat(pal.panel, 0.9), mPier = mat(pal.pier, 0.9);
  var mTrim = mat(pal.trim, 0.45, { metalness: 0.35 });
  var mDark = mat(0x2b2f33, 0.7), mWood = mat(0x9a6a3f, 0.85);
  var mWoodDark = mat(0x6b4226, 0.85), mCream = mat(0xf6efe3, 0.8);
  var mGreen = mat(0x1e6b47, 0.85), mLeaf = mat(0x3f9e4d, 0.95);
  var mLeaf2 = mat(0x63b85a, 0.95);
  var mGlass = mat(0xbfe3f2, 0.15, { transparent: true, opacity: 0.32 });
  mGlass.userData.d3GlassBase = 0xbfe3f2;
  var mBulb = mat(0xffd9a0, 0.4,
    { emissive: 0xffbe78, emissiveIntensity: 1.1 });
  mBulb.userData.d3Glow = 'bulb';
  mBulb.userData.d3GlowBase = 1.1;

  /* ---- 立面层：立柱、檐口、招牌带、侧招、雨棚、邻店 ---- */
  ext.piers.forEach(function (x) {
    var corner = Math.abs(Math.abs(x) - W / 2) < 0.01;
    box(facade, mPier, corner ? 0.44 : 0.3, 3.4, 0.36, x, 1.7, fz + 0.1);
    box(facade, mTrim, corner ? 0.5 : 0.36, 0.09, 0.42, x, 3.3, fz + 0.1);
    box(facade, mDark, corner ? 0.5 : 0.36, 0.5, 0.42, x, 0.25, fz + 0.1);
  });
  /* 两侧外墙往街边收一截，立面不是一张纸 */
  [-1, 1].forEach(function (side) {
    box(facade, mPanel, 0.24, 3.4, 2.2, side * (W / 2 + 0.1), 1.7, fz - 1);
  });
  /* 檐口与招牌带：品牌字加业态写在带子上，店名招牌在它下边 */
  box(facade, mPanel, W + 0.7, 0.62, 0.42, 0, 3.71, fz + 0.08);
  box(facade, mTrim, W + 0.95, 0.13, 0.58, 0, 4.08, fz + 0.1);
  var band = _d3ExteriorTextPlane(THREE, [ext.sign.bandText],
    Math.min(W * 0.74, 11), 0.5, ext.sign.board, ext.sign.ink,
    ext.sign.glow);
  band.position.set(0, 3.71, fz + 0.31);
  band.name = 'decor3d_exterior_band';
  facade.add(band);
  /* 侧招灯箱：立在右角朝街面伸出来，品牌字在上、业态在下，
   * 沿街走过来老远先看见它 */
  var bladeX = W / 2 - 0.62;
  cyl(facade, mDark, 0.03, 0.03, 0.85, bladeX, 3.32, fz + 0.42, 8, Math.PI / 2);
  box(facade, mat(new THREE.Color(ext.sign.board).getHex(), 0.6),
    0.14, 1.72, 0.98, bladeX, 2.42, fz + 0.82);
  [-1, 1].forEach(function (side) {
    var facePlane = _d3ExteriorTextPlane(THREE,
      [ext.sign.mainText, ext.sign.kind || ext.sign.suffix || '餐饮'],
      0.9, 1.6, ext.sign.board, ext.sign.ink, ext.sign.glow);
    facePlane.position.set(bladeX + side * 0.08, 2.42, fz + 0.82);
    facePlane.rotation.y = side * Math.PI / 2;
    facePlane.name = 'decor3d_exterior_blade';
    facade.add(facePlane);
  });
  /* 雨棚：每开间一顶，条纹照品牌色与立面色相间，棚下串灯 */
  var mAwnA = mat(pal.awningA, 0.9), mAwnB = mat(pal.awningB, 0.9);
  ext.awnings.forEach(function (awn) {
    var stripes = 8, sw = awn.w / stripes;
    for (var i = 0; i < stripes; i++) {
      var slat = box(facade, i % 2 ? mAwnB : mAwnA,
        sw + 0.01, 0.05, 1.18,
        awn.x - awn.w / 2 + sw * (i + 0.5), 2.62, fz + 0.56, 0, 0.42);
      slat.castShadow = false;
    }
    [-1, 1].forEach(function (side) {
      cyl(facade, mDark, 0.02, 0.02, 1.15,
        awn.x + side * (awn.w / 2 - 0.06), 2.78, fz + 0.55, 6, 1.05);
    });
    var bulbN = Math.max(3, Math.floor(awn.w / 0.55));
    for (var b = 0; b <= bulbN; b++) {
      var bx = awn.x - awn.w / 2 + awn.w * b / bulbN;
      var sag = Math.sin(b / bulbN * Math.PI) * 0.12;
      sph(facade, mBulb, 0.038, bx, 2.34 - sag, fz + 1.08).castShadow = false;
    }
  });
  /* 两侧邻店：明快的浅色楼体与一扇扇窗，衬得自家店在街上 */
  var neighborCols = [0xd8e2d0, 0xe6dcc8, 0xcddce8, 0xe8d5c8];
  [-1, 1].forEach(function (side, si) {
    var nw = 5.8, nh = si === 0 ? 6.4 : 7.8;
    var nx = side * (W / 2 + nw / 2 + 0.55);
    var body = box(facade, mat(neighborCols[(si * 2 + W) % 4], 0.95),
      nw, nh, 6, nx, nh / 2 - 0.05, fz - 2.6);
    body.castShadow = false;
    box(facade, mat(0xb9b2a0, 0.9), nw + 0.3, 0.22, 6.3,
      nx, nh + 0.05, fz - 2.6).castShadow = false;
    var rowsN = Math.floor(nh / 1.9);
    for (var r = 0; r < rowsN; r++) {
      for (var cix = 0; cix < 3; cix++) {
        var lit = (r * 3 + cix + si) % 3 === 0;
        var wm = lit
          ? mat(0xffd9a0, 0.4, { emissive: 0xffbe78, emissiveIntensity: 0.75 })
          : mat(0x9fc4d8, 0.25);
        if (lit) {
          wm.userData.d3Glow = 'glow';
          wm.userData.d3GlowBase = 0.75;
        }
        var win = box(facade, wm, 1.05, 1.25, 0.06,
          nx - 1.7 + cix * 1.7, 1.35 + r * 1.9, fz + 0.43);
        win.castShadow = false;
      }
    }
  });

  /* ---- 地面层：橱窗陈列、外摆、等位、菜单牌、花箱 ---- */
  ext.displays.forEach(function (d) {
    box(ground, mWoodDark, 1.3, 0.72, 0.56, d.x, 0.31, d.z);
    box(ground, mTrim, 1.36, 0.06, 0.62, d.x, 0.7, d.z);
    var dome = box(ground, mGlass, 1.22, 0.58, 0.5, d.x, 1.02, d.z);
    dome.castShadow = false;
    var i, ix;
    if (d.kind === 'bakery') {
      for (i = 0; i < 6; i++) {
        ix = d.x - 0.42 + (i % 3) * 0.42;
        sph(ground, mat(i % 2 ? 0xd9a86c : 0xb97a45, 0.8), 0.15,
          ix, 0.84 + Math.floor(i / 3) * 0.24, d.z, 0.72);
      }
      cyl(ground, mat(0xf2b8c6, 0.7), 0.17, 0.19, 0.2, d.x + 0.42, 1.12, d.z, 16);
    } else if (d.kind === 'tea') {
      for (i = 0; i < 5; i++) {
        ix = d.x - 0.44 + i * 0.22;
        cyl(ground, mCream, 0.075, 0.06, 0.3, ix, 0.9, d.z, 12);
        cyl(ground, mat(i % 2 ? 0x7fb069 : 0xe8a13a, 0.6),
          0.078, 0.078, 0.05, ix, 1.07, d.z, 12);
        cyl(ground, mat(0xd94f6a, 0.6), 0.014, 0.014, 0.34,
          ix + 0.03, 1.18, d.z, 6, 0, 0.28).castShadow = false;
      }
    } else {
      for (i = 0; i < 4; i++) {
        ix = d.x - 0.45 + i * 0.3;
        cyl(ground, mCream, 0.13, 0.08, 0.11, ix, 0.8, d.z, 14);
        sph(ground, mat([0xc94f38, 0xe8a13a, 0x7fb069, 0xa8503a][i], 0.75),
          0.105, ix, 0.87, d.z, 0.55);
      }
      cyl(ground, mDark, 0.2, 0.16, 0.16, d.x, 1.08, d.z, 16);
      sph(ground, mat(0xe86a3a, 0.7), 0.16, d.x, 1.17, d.z, 0.5);
    }
  });
  /* 窗下花箱：每开间一箱，绿意贴着玻璃 */
  ext.bayCenters.forEach(function (x) {
    box(ground, mWoodDark, Math.min(1.7, ext.bayWidth - 0.3), 0.34, 0.3,
      x, 0.12, fz + 0.3);
    var n = 4;
    for (var i = 0; i < n; i++) {
      sph(ground, i % 2 ? mLeaf2 : mLeaf, 0.17,
        x - 0.55 + i * 0.37, 0.4, fz + 0.3, 0.8).castShadow = false;
    }
  });
  /* 外摆位：圆桌两椅，隔一处撑一把品牌色遮阳伞 */
  ext.outdoor.forEach(function (o) {
    cyl(ground, mCream, 0.46, 0.46, 0.06, o.x, 0.72, o.z, 20);
    cyl(ground, mDark, 0.045, 0.045, 0.72, o.x, 0.36, o.z, 10);
    cyl(ground, mDark, 0.26, 0.3, 0.05, o.x, 0.02, o.z, 16);
    sph(ground, mat(0xe8a13a, 0.7), 0.09, o.x + 0.14, 0.8, o.z, 0.6)
      .castShadow = false;
    [-1, 1].forEach(function (side) {
      var cx = o.x + side * 0.68;
      box(ground, mWood, 0.44, 0.07, 0.44, cx, 0.46, o.z);
      box(ground, mWood, 0.07, 0.52, 0.44, cx + side * 0.2, 0.74, o.z);
      [[-0.17, -0.17], [-0.17, 0.17], [0.17, -0.17], [0.17, 0.17]]
        .forEach(function (leg) {
          cyl(ground, mDark, 0.024, 0.024, 0.46,
            cx + leg[0], 0.23, o.z + leg[1], 6).castShadow = false;
        });
    });
    if (o.umbrella) {
      cyl(ground, mWoodDark, 0.035, 0.035, 2.25, o.x, 1.12, o.z, 8);
      var canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.08, 0.46, 10), mAwnA);
      canopy.position.set(o.x, 2.28, o.z);
      canopy.castShadow = true;
      ground.add(canopy);
      sph(ground, mTrim, 0.06, o.x, 2.56, o.z).castShadow = false;
    }
  });
  /* 等位区：门口右侧一条等位道，黄铜立柱拉着深红绳，
   * 地上写着等位区，等位的人照此刻人数站着 */
  var q = ext.queue;
  var matW = q.slots * 0.95 + 0.9;
  var queueMat = box(ground, mat(0x174f36, 0.95), matW, 0.03, 0.95,
    1.55 + matW / 2 - 0.45, -0.035, fz + 0.72);
  queueMat.castShadow = false;
  var queueText = _d3ExteriorTextPlane(THREE, ['等 位 区'],
    Math.min(2.2, matW - 0.6), 0.42, '#174f36', '#f6efe3', 0.18);
  queueText.rotation.x = -Math.PI / 2;
  queueText.position.set(1.55 + matW / 2 - 0.45, -0.015, fz + 0.72);
  queueText.name = 'decor3d_exterior_queue';
  ground.add(queueText);
  q.posts.forEach(function (p) {
    cyl(ground, mTrim, 0.035, 0.035, 0.88, p.x, 0.42, p.z, 10);
    sph(ground, mTrim, 0.065, p.x, 0.9, p.z).castShadow = false;
    cyl(ground, mDark, 0.17, 0.2, 0.05, p.x, 0.0, p.z, 14);
  });
  for (var ri = 0; ri + 1 < q.posts.length; ri++) {
    var rope = cyl(ground, mat(0x9e3b32, 0.9), 0.028, 0.028, 1.04,
      (q.posts[ri].x + q.posts[ri + 1].x) / 2, 0.8, q.posts[ri].z,
      8, 0, Math.PI / 2);
    rope.castShadow = false;
  }
  var coatCols = [0xd94f6a, 0x3a7ca5, 0xe8a13a, 0x7fb069, 0x8a6bb8, 0xc94f38];
  var skinCols = [0xf2c9a0, 0xe8b088, 0xd99a6c, 0xf6d7b8];
  q.spots.forEach(function (s, i) {
    var person = new THREE.Group();
    person.position.set(s.x, -0.05, s.z);
    person.rotation.y = -Math.PI / 2 + (i % 3 - 1) * 0.22;
    ground.add(person);
    cyl(person, mat(coatCols[i % coatCols.length], 0.9),
      0.17, 0.22, 0.92, 0, 0.78, 0, 12);
    cyl(person, mat(0x3a4250, 0.9), 0.15, 0.17, 0.42, 0, 0.21, 0, 12);
    sph(person, mat(skinCols[i % skinCols.length], 0.75), 0.165, 0, 1.46, 0);
    var hair = sph(person, mat(0x33302c, 0.95), 0.17, 0, 1.52, -0.02, 0.82);
    hair.castShadow = false;
    box(person, mat(0xf6efe3, 0.85), 0.1, 0.3, 0.24, 0.24, 0.82, 0);
  });
  /* 门口菜单牌：今日推荐写着这家店的招牌 */
  var boardG = new THREE.Group();
  boardG.position.set(-1.95, -0.05, fz + 1.18);
  boardG.rotation.y = 0.32;
  ground.add(boardG);
  box(boardG, mWoodDark, 0.72, 1.02, 0.06, 0, 0.52, 0, 0, -0.16);
  var menu = _d3ExteriorTextPlane(THREE,
    ['今日推荐', ext.displayLabel], 0.62, 0.88,
    '#174f36', '#f6efe3', 0.22);
  menu.position.set(0, 0.55, 0.055);
  menu.rotation.x = -0.16;
  menu.name = 'decor3d_exterior_menu';
  boardG.add(menu);
  return { ground: ground, facade: facade };
}

function openDecor3D(store) {
  var real = _d3ResolveStore(store);
  if (!real || _d3Closed(real)) return false;
  store = real;
  if (typeof document === 'undefined' || !document.body) return false;
  decor3dEnsure(store);
  var old = document.getElementById('decor3dRoot');
  if (old) {
    try { if (old._d3Close) old._d3Close(true); else old.remove(); } catch (e) {}
  }

  var S = {
    store: store,
    items: (store.decor3d && Array.isArray(store.decor3d.items))
      ? _d3CloneItems(store.decor3d.items) : decor3dDefaultLayout(store),
    appliedCost: (store.decor3d && typeof store.decor3d.appliedCost === 'number')
      ? store.decor3d.appliedCost : 0,
    style: decor3dStyleOf(store.decor3d && store.decor3d.style),
    sign: decor3dSignOf(store.decor3d && store.decor3d.sign),
    cat: 'seats',
    placingId: null, placingRot: 0, ghostCell: null, ghostOk: false,
    selectedUid: null,
    snap: true, heat: false, roam: false,
    mood: DECOR3D_DEFAULT_MOOD,   // 时段氛围只记当次打开，不进存档
    peak: false,                  // 营业高峰开关同理，默认关着进来零变化
    view: 'interior',             // 店内/店外视角同理，默认店内进来零变化
    plan: decor3dPlanOf(store),   // 本店面积分档与店面大小
    undoStack: [], redoStack: [],
    closed: false,
  };

  var root = document.createElement('div');
  root.id = 'decor3dRoot';
  root.innerHTML =
    '<style>' +
    '#decor3dRoot{position:fixed;inset:0;z-index:1200;background:#081426;color:#dcebf7;' +
    'font-family:"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column}' +
    '#decor3dRoot *{box-sizing:border-box}' +
    '.d3-top{display:flex;align-items:center;gap:14px;padding:10px 16px;background:linear-gradient(180deg,#10263f,#0b1c30);border-bottom:1px solid #1e3a56;flex-wrap:wrap}' +
    '.d3-title{font-size:19px;font-weight:700;letter-spacing:.5px}' +
    '.d3-store{color:#8fd8f2;font-size:13px;border:1px solid #24506e;border-radius:14px;padding:3px 10px}' +
    '.d3-tools{display:flex;gap:8px;margin-left:auto;flex-wrap:wrap}' +
    '.d3-btn{background:#14304c;color:#cfe6f5;border:1px solid #26506f;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:13px}' +
    '.d3-btn:hover{background:#1a3f61}.d3-btn.on{background:#0e6d8c;border-color:#35c4e8;color:#fff}' +
    '.d3-moods{display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
    '.d3-moodlabel{color:#9fc6dd;font-size:13px}' +
    '.d3-moodbtn.on{background:linear-gradient(180deg,#f6c453,#e09a1f);border-color:#f6c453;color:#3a2703;font-weight:700}' +
    '.d3-peakbtn{border-color:#8a4a2b;color:#ffd9b0}' +
    '.d3-peakbtn.on{background:linear-gradient(180deg,#e86a3a,#c24a22);border-color:#ffb37a;color:#fff;font-weight:700}' +
    '.d3-peakcard{position:absolute;z-index:5;left:14px;top:14px;width:252px;background:rgba(10,26,24,.92);' +
    'border:1px solid #2e8b6e;border-radius:14px;padding:12px 14px;display:none;box-shadow:0 10px 28px rgba(0,0,0,.4)}' +
    '.d3-peakcard h4{margin:0 0 4px;font-size:15px;color:#ffd9b0}' +
    '.d3-peakcall{font-size:22px;font-weight:800;color:#7ff0c8;letter-spacing:1px;margin:2px 0 6px}' +
    '.d3-peakrow{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:#bfe3d4;padding:2px 0}' +
    '.d3-peakrow b{color:#fff}' +
    '.d3-peakbar{height:6px;background:#173d33;border-radius:3px;overflow:hidden;margin:3px 0 6px}' +
    '.d3-peakbar i{display:block;height:100%;background:linear-gradient(90deg,#35c48d,#f2c14e,#e86a3a)}' +
    '.d3-peakwhy{font-size:12.5px;line-height:1.55;color:#ffe3b8;margin-top:7px;border-top:1px solid #24584a;padding-top:7px}' +
    '.d3-btn:disabled{opacity:.4;cursor:default}' +
    '.d3-main{flex:1;display:flex;min-height:0}' +
    '.d3-stage{flex:1;position:relative;min-width:0;background:radial-gradient(120% 100% at 50% 0%,#123152 0%,#081426 70%)}' +
    '.d3-stage canvas{display:block}' +
    '.d3-hint{position:absolute;z-index:5;left:50%;top:12px;transform:translateX(-50%);background:rgba(8,24,42,.88);' +
    'border:1px solid #2b5a7d;border-radius:16px;padding:6px 14px;font-size:13px;display:none;align-items:center;gap:10px;white-space:nowrap}' +
    '.d3-selbar{position:absolute;background:rgba(8,24,42,.92);border:1px solid #35c4e8;border-radius:10px;' +
    'padding:6px 8px;display:none;align-items:center;gap:8px;font-size:13px;transform:translate(-50%,-130%);white-space:nowrap;z-index:5}' +
    '.d3-loading{position:absolute;z-index:4;inset:0;display:flex;align-items:center;justify-content:center;color:#9fc6dd;font-size:15px;text-align:center;padding:20px}' +
    '.d3-side{width:318px;flex:none;background:#0d2138;border-left:1px solid #1e3a56;display:flex;flex-direction:column;min-height:0}' +
    '.d3-side h3{margin:12px 14px 8px;font-size:16px}' +
    '.d3-plan{margin:0 14px 10px;color:#9fc6dd;font-size:12.5px;line-height:1.6;' +
    'background:linear-gradient(180deg,#12304c,#0f2740);border:1px solid #234a6b;' +
    'border-radius:10px;padding:9px 11px}' +
    '.d3-plan b{color:#f2c14e}' +
    '.d3-tabs{display:flex;gap:4px;padding:0 10px;flex-wrap:wrap}' +
    '.d3-tab{background:transparent;color:#9fc6dd;border:none;border-bottom:2px solid transparent;padding:6px 7px;cursor:pointer;font-size:13px}' +
    '.d3-tab.on{color:#35c4e8;border-bottom-color:#35c4e8;font-weight:700}' +
    '.d3-cards{flex:1;overflow-y:auto;padding:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:start}' +
    '.d3-card{background:linear-gradient(180deg,#14304e,#10263f);border:1px solid #234a6b;border-radius:12px;padding:8px;cursor:pointer;text-align:left;color:#dcebf7;width:100%}' +
    '.d3-card:hover{border-color:#35c4e8}.d3-card.on{border-color:#35c4e8;background:#0e3a54;box-shadow:0 0 0 1px #35c4e8 inset}' +
    '.d3-swatch{height:88px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;color:rgba(255,255,255,.92);margin-bottom:8px}' +
    '.d3-thumb{height:88px;border-radius:9px;margin-bottom:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;' +
    'background:radial-gradient(90% 110% at 50% 18%,#3d6486 0%,#1d3d5c 55%,#122c47 100%)}' +
    '.d3-thumb img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))}' +
    '.d3-stylepic{height:88px;border-radius:9px;margin-bottom:8px;border:1px solid rgba(255,255,255,.18);' +
    'box-shadow:inset 0 -18px 24px rgba(0,0,0,.18),inset 0 10px 18px rgba(255,255,255,.14)}' +
    '.d3-signpic{height:88px;border-radius:9px;margin-bottom:8px;border:1px solid rgba(255,255,255,.18);' +
    'display:flex;align-items:center;justify-content:center;padding:0 8px;text-align:center;' +
    'font-size:17px;font-weight:700;letter-spacing:1px;line-height:1.35;' +
    'box-shadow:inset 0 -18px 24px rgba(0,0,0,.22),inset 0 10px 18px rgba(255,255,255,.14)}' +
    '.d3-card .pick{color:#35e0a1;font-size:12px;font-weight:700;margin-top:3px}' +
    '.d3-vignette{position:absolute;inset:0;z-index:3;pointer-events:none;' +
    'background:radial-gradient(115% 90% at 50% 42%,rgba(0,0,0,0) 58%,rgba(4,14,28,.42) 100%)}' +
    '.d3-card .nm{font-size:14px;font-weight:700;line-height:1.3}' +
    '.d3-card .pr{color:#f2c14e;font-size:13px;margin-top:3px}' +
    '.d3-card .ds{color:#9fc6dd;font-size:12px;margin-top:2px;line-height:1.45}' +
    '.d3-tpl{border-top:1px solid #1e3a56;padding:10px 14px;max-height:196px;overflow-y:auto}' +
    '.d3-tpl h4{margin:0 0 8px;font-size:13px;color:#9fc6dd}' +
    '.d3-tplrow{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;' +
    'background:linear-gradient(180deg,#14304e,#10263f);border:1px solid #234a6b;border-radius:10px;padding:7px 8px}' +
    '.d3-tplrow .nm{flex:1;min-width:0}' +
    '.d3-tplrow .nm .t{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}' +
    '.d3-tplmeta{display:block;color:#9fc6dd;font-size:12px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.d3-tplsw{flex:none;display:flex;gap:3px}' +
    '.d3-tplsw i{display:block;width:26px;height:26px;border-radius:7px;border:1px solid rgba(255,255,255,.28);' +
    'box-shadow:inset 0 -8px 12px rgba(0,0,0,.18),inset 0 6px 10px rgba(255,255,255,.18)}' +
    '.d3-bottom{display:flex;align-items:center;gap:18px;padding:10px 16px;background:#0b1c30;border-top:1px solid #1e3a56;flex-wrap:wrap}' +
    '.d3-stats{display:flex;gap:20px;flex-wrap:wrap;font-size:13px;color:#9fc6dd}' +
    '.d3-stats b{color:#fff;font-size:15px}' +
    '.d3-stats .gold{color:#f2c14e}.d3-stats .bad{color:#ff7a6b}' +
    '.d3-bar{width:150px;height:6px;background:#1c3a57;border-radius:3px;overflow:hidden;display:inline-block;vertical-align:middle;margin-left:6px}' +
    '.d3-bar i{display:block;height:100%;background:#35c4e8}' +
    '.d3-actions{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}' +
    '.d3-apply{background:linear-gradient(180deg,#f6c453,#e09a1f);color:#3a2703;border:none;border-radius:8px;padding:8px 18px;font-weight:700;cursor:pointer;font-size:14px}' +
    '.d3-save{background:#0e6d8c;color:#fff;border:1px solid #35c4e8;border-radius:8px;padding:8px 14px;cursor:pointer;font-size:13px}' +
    '.d3-toast{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(8,24,42,.94);' +
    'border:1px solid #35c4e8;border-radius:10px;padding:9px 16px;font-size:14px;display:none;max-width:86%;text-align:center;z-index:6}' +
    '@media (max-width:900px){.d3-side{width:240px}.d3-title{font-size:16px}}' +
    '</style>' +
    '<div class="d3-top">' +
      '<div class="d3-title">' + _d3Esc(store.name || '门店') + ' · 进店装修</div>' +
      '<span class="d3-store">' + _d3Esc(store.name || '门店') + '（' +
        S.plan.area + '㎡ · ' + S.plan.tierName +
        (S.plan.legacyFit ? ' · 老格局' : '') + '）</span>' +
      '<div class="d3-moods" id="d3Moods"><span class="d3-moodlabel">看看店里这时候的样子</span></div>' +
      '<div class="d3-tools">' +
        '<button class="d3-btn on" data-act="viewIn" aria-pressed="true">店内</button>' +
        '<button class="d3-btn" data-act="viewOut" aria-pressed="false">店外</button>' +
        '<button class="d3-btn" data-act="iso">等轴视角</button>' +
        '<button class="d3-btn" data-act="top">俯视动线</button>' +
        '<button class="d3-btn" data-act="heat">客流热力</button>' +
        '<button class="d3-btn on" data-act="snap">网格吸附：开</button>' +
        '<button class="d3-btn" data-act="roam">四处走走看看</button>' +
        '<button class="d3-btn" data-act="close">关闭 ✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="d3-main">' +
      '<div class="d3-stage" id="d3Stage">' +
        '<div class="d3-vignette" id="d3Vignette"></div>' +
        '<div class="d3-loading" id="d3Loading">正在把店堂搬进来…</div>' +
        '<div class="d3-peakcard" id="d3PeakCard" aria-live="polite"></div>' +
        '<div class="d3-hint" id="d3Hint"></div>' +
        '<div class="d3-selbar" id="d3Selbar"></div>' +
        '<div class="d3-toast" id="d3Toast"></div>' +
      '</div>' +
      '<div class="d3-side">' +
        '<h3>店里店外，一起布置</h3>' +
        '<div class="d3-plan">这家店是 <b>' + S.plan.area + '㎡的' +
          S.plan.tierName + '</b>，' + _d3Esc(S.plan.desc) + '。' +
          (S.plan.legacyFit
            ? '店里还留着从前的老格局，重新摆一套应用后就回到这家店的真实大小。'
            : '客人进门先在等位区落脚、到收银台点单，取餐的去取餐台，' +
              '堂食的由店员从出品口端菜上桌。') +
          '门头墨绿招牌、原木桌椅、暖白墙面与黄铜灯具，各家店都是一副样子。' +
          '点顶上「店外」站到街边看临街面、招牌、橱窗与外摆，再点「店内」回店里。</div>' +
        '<div class="d3-tabs" id="d3Tabs"></div>' +
        '<div class="d3-cards" id="d3Cards"></div>' +
        '<div class="d3-tpl"><h4>已存摆法模板（套用时摆法、墙面地面与门头招牌一起换过来先看）</h4><div id="d3Tpls"></div></div>' +
      '</div>' +
    '</div>' +
    '<div class="d3-bottom">' +
      '<div class="d3-stats" id="d3Stats"></div>' +
      '<div class="d3-actions">' +
        '<button class="d3-btn" data-act="undo">撤销</button>' +
        '<button class="d3-btn" data-act="redo">重做</button>' +
        '<button class="d3-save" data-act="template">保存模板</button>' +
        '<button class="d3-apply" data-act="apply">应用装修</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);

  function $(id) { return root.querySelector('#' + id); }
  var toastTimer = null;
  function toast(text) {
    var el = $('d3Toast');
    el.textContent = text;
    el.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.display = 'none'; }, 4200);
  }
  function metrics() {
    return decor3dMetrics(S.items, S.store, S.style, S.sign,
      _d3EffectivePlan(S.store, S.items));
  }
  /* 撤销一并记下当时的墙面地面与门头招牌，退回去样子和预算一起退。 */
  function pushUndo() {
    S.undoStack.push(JSON.stringify({ items: S.items, style: S.style, sign: S.sign }));
    if (S.undoStack.length > 50) S.undoStack.shift();
    S.redoStack.length = 0;
  }
  function snapshot() { return JSON.stringify({ items: S.items, style: S.style, sign: S.sign }); }
  function restoreSnapshot(json) {
    var snap = JSON.parse(json);
    if (Array.isArray(snap)) { S.items = snap; return; }
    S.items = snap.items || [];
    S.style = decor3dStyleOf(snap.style);
    S.sign = decor3dSignOf(snap.sign === undefined ? null : snap.sign);
    if (sceneApi) sceneApi.setStyle(S.style, S.sign);
  }
  function selectedItem() {
    for (var i = 0; i < S.items.length; i++) if (String(S.items[i].uid) === String(S.selectedUid)) return S.items[i];
    return null;
  }

  /* ---- 右侧家具库、墙面地面风格与门头招牌 ---- */
  var D3_TABS = DECOR3D_CATS.concat([
    { id: 'wallStyle', name: '墙面风格' },
    { id: 'floorStyle', name: '地面风格' },
    { id: 'signStyle', name: '门头招牌' },
  ]);
  function renderTabs() {
    $('d3Tabs').innerHTML = D3_TABS.map(function (c) {
      return '<button class="d3-tab' + (S.cat === c.id ? ' on' : '') + '" data-cat="' + c.id + '">' + c.name + '</button>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('.d3-tab'), function (b) {
      b.onclick = function () { S.cat = b.getAttribute('data-cat'); renderTabs(); renderCards(); };
    });
  }
  /* 营业高峰小卡：叫号屏正叫几号、等位多少人、座位坐多满、
   * 后厨出餐口多忙、服务员端菜多勤，都按这家店今天的客流
   * 与眼前这套摆法现算；摆法一变卡跟着变，原因写在卡上。 */
  function currentPeak() {
    return decor3dPeakOf(S.items, S.store, { mood: S.mood, metrics: metrics() });
  }
  function refreshPeakCard() {
    var card = $('d3PeakCard');
    if (!card) return;
    if (!S.peak) { card.style.display = 'none'; card.innerHTML = ''; return; }
    var p = currentPeak();
    var busyWord = p.kitchenBusy >= 0.85 ? '忙得转不开'
      : p.kitchenBusy >= 0.6 ? '热火朝天'
      : p.kitchenBusy >= 0.35 ? '有条不紊' : '清闲';
    var passWord = p.passCongestion >= 0.6 ? '出品口前挤着人'
      : p.passCongestion >= 0.3 ? '出品口有些挤' : '出品口通畅';
    card.style.display = 'block';
    card.innerHTML =
      '<h4>营业高峰 · ' + _d3Esc(p.moodName) + ' · ' + _d3Esc(p.level) + '</h4>' +
      '<div class="d3-peakcall">叫号 ' + _d3Esc(p.callNumber) + ' 号</div>' +
      '<div class="d3-peakrow"><span>等位</span><b>' +
        (p.waitingPeople > 0
          ? p.waitingParties + ' 桌 · ' + p.waitingPeople + ' 人，预计等约 ' +
            p.waitMinutes + ' 分钟'
          : '不用等，进门就能落座') + '</b></div>' +
      '<div class="d3-peakrow"><span>收银台前</span><b>' +
        (p.orderingQueue > 0 ? '排着 ' + p.orderingQueue + ' 位客人' : '没人排队') +
        '</b></div>' +
      '<div class="d3-peakrow"><span>座位</span><b>坐了约 ' +
        Math.round(p.sitRatio * 100) + '%，一桌约 ' + p.turnMinutes +
        ' 分钟翻台</b></div>' +
      '<div class="d3-peakrow"><span>后厨出餐口</span><b>' + busyWord + '</b></div>' +
      '<div class="d3-peakbar"><i style="width:' +
        Math.round(p.kitchenBusy * 100) + '%"></i></div>' +
      '<div class="d3-peakrow"><span>明档与出品口</span><b>' + passWord + '</b></div>' +
      '<div class="d3-peakrow"><span>服务员端菜</span><b>一小时约跑 ' +
        p.serverTripsPerHour + ' 趟</b></div>' +
      '<div class="d3-peakrow"><span>今天的客人</span><b>' +
        (p.source === 'seats'
          ? '按 ' + p.seats + ' 个座位的平常日子看'
          : '约 ' + p.dailyCustomers + ' 位到店') + '</b></div>' +
      '<div class="d3-peakwhy">' + _d3Esc(p.reasons.join('')) + '</div>';
  }
  /* 时段氛围切换钮：点哪档店堂立刻换成那时候的光影与人气，
   * 选中那档亮起来；摆法、造价与店里经营都不动。旁边是
   * 「营业高峰」开关，打开看高峰时段店里排队叫号的样子。 */
  function renderMoods() {
    var wrap = $('d3Moods');
    if (!wrap) return;
    var label = '<span class="d3-moodlabel">看看店里这时候的样子</span>';
    wrap.innerHTML = label + DECOR3D_MOODS.map(function (m) {
      var on = S.mood === m.id;
      return '<button class="d3-btn d3-moodbtn' + (on ? ' on' : '') +
        '" data-mood="' + m.id + '" aria-pressed="' + (on ? 'true' : 'false') +
        '">' + _d3Esc(m.name) + '</button>';
    }).join('') +
      '<button class="d3-btn d3-peakbtn' + (S.peak ? ' on' : '') +
      '" data-peak="1" aria-pressed="' + (S.peak ? 'true' : 'false') +
      '">营业高峰</button>';
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-mood]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-mood');
        if (S.mood === id) return;
        S.mood = decor3dMoodOf(id).id;
        renderMoods();
        if (sceneApi && sceneApi.setMood) sceneApi.setMood(S.mood);
        refreshPeakCard();
        toast(decor3dMoodOf(S.mood).desc + '只是看看这时候的样子，摆法和价钱都不动。');
      };
    });
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-peak]'), function (b) {
      b.onclick = function () {
        S.peak = !S.peak;
        renderMoods();
        refreshPeakCard();
        if (sceneApi && sceneApi.setPeak) sceneApi.setPeak(S.peak);
        if (S.peak) {
          var p = currentPeak();
          toast('这是' + p.moodName + '高峰时段的样子：叫号屏正叫 ' + p.callNumber +
            ' 号，' + (p.waitingPeople > 0
              ? '等位区还有 ' + p.waitingParties + ' 桌在等。'
              : '等位区没人，进门就能落座。') +
            '摆法和价钱都不动，关掉就回到平常样子。');
        } else {
          toast('高峰时段的样子关掉了，店里回到平常时段。');
        }
      };
    });
  }
  function renderCards() {
    if (S.cat === 'wallStyle' || S.cat === 'floorStyle') { renderStyleCards(); return; }
    if (S.cat === 'signStyle') { renderSignCards(); return; }
    var list = DECOR3D_CATALOG.filter(function (c) { return c.cat === S.cat; });
    $('d3Cards').innerHTML = list.map(function (c) {
      var attr = c.seats > 0 ? ('座位 ' + c.seats + ' 座') : c.desc;
      /* 缩略图画好之前先用色块占位，画好一张换一张 */
      var thumb = _d3ThumbCache[c.id];
      var pic = thumb
        ? '<div class="d3-thumb"><img src="' + thumb + '" alt="' + _d3Esc(c.name) + '"></div>'
        : '<div class="d3-swatch" style="background:linear-gradient(145deg,' + _d3CatColor[c.cat] + ',#122c47)">' +
          _d3Esc(c.name.charAt(0)) + '</div>';
      return '<button class="d3-card' + (S.placingId === c.id ? ' on' : '') + '" data-id="' + c.id + '">' +
        pic +
        '<div class="nm">' + _d3Esc(c.name) + '</div>' +
        '<div class="pr">造价 ' + _d3Money(c.price) + '</div>' +
        '<div class="ds">' + _d3Esc(attr) + ' · 占地 ' + c.w + '×' + c.d + '</div>' +
        (c.seats > 0 ? '<div class="ds">' + _d3Esc(c.desc) + '</div>' : '') +
      '</button>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('.d3-card'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-id');
        if (S.placingId === id) { cancelPlacing(); return; }
        /* 在店外挑了家具就先回店里再摆，隔着立面摆不准 */
        if (S.view === 'exterior') setViewUI('interior');
        S.placingId = id;
        S.placingRot = 0;
        S.selectedUid = null;
        renderCards(); refreshHint(); refreshSelbar();
        if (sceneApi) sceneApi.updateGhost();
      };
    });
  }
  /* 风格卡：材质小样当预览，选中高亮；点一下店堂立刻换样子，
   * 底部预算与舒适度跟着跳，点「应用装修」才真花钱。 */
  function renderStyleCards() {
    var isWall = S.cat === 'wallStyle';
    var list = isWall ? DECOR3D_WALL_STYLES : DECOR3D_FLOOR_STYLES;
    var curId = isWall ? S.style.wall : S.style.floor;
    $('d3Cards').innerHTML = list.map(function (s) {
      var on = s.id === curId;
      return '<button class="d3-card' + (on ? ' on' : '') + '" data-style="' + s.id + '">' +
        '<div class="d3-stylepic" style="background:' + s.swatch + '"></div>' +
        '<div class="nm">' + _d3Esc(s.name) + '</div>' +
        '<div class="pr">' + (s.price > 0
          ? '整店造价 ' + _d3Money(Math.round(s.price * S.plan.styleMul / 100) * 100)
          : '不另收费') + '</div>' +
        '<div class="ds">' + _d3Esc(s.desc) + '</div>' +
        (on ? '<div class="pick">店里正用这一套</div>' : '') +
      '</button>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('[data-style]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-style');
        if ((isWall ? S.style.wall : S.style.floor) === id) return;
        pushUndo();
        if (isWall) S.style = { wall: id, floor: S.style.floor };
        else S.style = { wall: S.style.wall, floor: id };
        S.placingId = null;
        renderCards(); refreshStats(); refreshHint();
        if (sceneApi) sceneApi.setStyle(S.style);
        var s = isWall ? _d3WallById[id] : _d3FloorById[id];
        toast((isWall ? '墙面' : '地面') + '换成「' + s.name + '」先看看，' +
          '环境舒适度与来客意愿在底部，顺眼再点「应用装修」。');
      };
    });
  }
  /* 招牌卡：材质小样上直接写这家店的店名先看看，选中高亮；
   * 点一下门头立刻换样子，底部预算与舒适度跟着跳，点
   * 「应用装修」才真花钱。字色照每种招牌的样子来。 */
  var _d3SignInk = {
    brandGlow: 'color:#f6efe3;text-shadow:0 0 10px rgba(255,214,140,.9),0 0 22px rgba(255,190,90,.55)',
    woodCarved: 'color:#5a3a1e;text-shadow:0 1px 0 rgba(255,240,210,.65)',
    neonTube: 'color:#ff9ec7;text-shadow:0 0 8px rgba(255,79,154,.95),0 0 20px rgba(47,216,196,.6)',
    metal3d: 'color:#8a6d2f;text-shadow:0 1px 0 rgba(255,255,255,.8),0 2px 3px rgba(90,70,30,.45)',
  };
  function renderSignCards() {
    $('d3Cards').innerHTML = DECOR3D_SIGN_STYLES.map(function (s) {
      var on = s.id === S.sign;
      return '<button class="d3-card' + (on ? ' on' : '') + '" data-sign="' + s.id + '">' +
        '<div class="d3-signpic" style="background:' + s.swatch + ';' +
          (_d3SignInk[s.id] || '') + '">' + _d3Esc(S.store.name || '行无疆') + '</div>' +
        '<div class="nm">' + _d3Esc(s.name) + '</div>' +
        '<div class="pr">' + (s.price > 0
          ? '整店造价 ' + _d3Money(Math.round(s.price * S.plan.signMul / 100) * 100)
          : '不另收费') + '</div>' +
        '<div class="ds">' + _d3Esc(s.desc) + '</div>' +
        (on ? '<div class="pick">店里正用这一块</div>' : '') +
      '</button>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('[data-sign]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-sign');
        if (S.sign === id) return;
        pushUndo();
        S.sign = id;
        S.placingId = null;
        renderCards(); refreshStats(); refreshHint();
        if (sceneApi) sceneApi.setSign(S.sign);
        toast('门头招牌换成「' + _d3SignById[id].name + '」先看看，店名还是' +
          (S.store.name || '这家店') + '，环境舒适度与来客意愿在底部，顺眼再点「应用装修」。');
      };
    });
  }
  /* 模板卡带上记下的墙面地面与门头招牌：三块材质小样（墙面、
   * 地面、招牌）与名字一眼看得出这套是什么样子，造价也写在
   * 卡上；没记风格/招牌的旧模板按开局样子显示。 */
  function renderTemplates() {
    var tpls = _d3Templates() || [];
    $('d3Tpls').innerHTML = tpls.length ? tpls.map(function (t, i) {
      var st = decor3dTemplateStyle(t);
      var wall = _d3WallById[st.wall], floor = _d3FloorById[st.floor];
      var sign = _d3SignById[decor3dTemplateSign(t)];
      var stCost = decor3dStyleCost(st, S.store);
      var ext = _d3ExtentOf(t.items);
      return '<div class="d3-tplrow">' +
        '<span class="d3-tplsw"><i title="墙面：' + _d3Esc(wall.name) + '" style="background:' + wall.swatch + '"></i>' +
        '<i title="地面：' + _d3Esc(floor.name) + '" style="background:' + floor.swatch + '"></i>' +
        '<i title="门头招牌：' + _d3Esc(sign.name) + '" style="background:' + sign.swatch + '"></i></span>' +
        '<span class="nm"><span class="t">' + _d3Esc(t.name || ('模板' + (i + 1))) + '</span>' +
        '<span class="d3-tplmeta">墙面' + _d3Esc(wall.name) + ' · 地面' + _d3Esc(floor.name) +
        ' · 门头' + _d3Esc(sign.name) +
        (stCost > 0 ? ' · 墙面地面 ' + _d3Money(stCost) : ' · 墙面地面不另收费') +
        (sign.price > 0
          ? ' · 招牌 ' + _d3Money(Math.round(sign.price * S.plan.signMul / 100) * 100)
          : ' · 招牌不另收费') +
        ' · 摆法宽' + ext.cols + '格深' + ext.rows + '格</span></span>' +
        '<button class="d3-btn" data-tpl="' + i + '">套用</button>' +
        '<button class="d3-btn" data-tpldel="' + i + '">删</button></div>';
    }).join('') : '<div style="color:#9fc6dd;font-size:13px">还没存过模板，摆好一套点「保存模板」，摆法、墙面地面与门头招牌一起留着下次用。</div>';
    Array.prototype.forEach.call(root.querySelectorAll('[data-tpl]'), function (b) {
      b.onclick = function () {
        var t = (_d3Templates() || [])[+b.getAttribute('data-tpl')];
        if (!t || !Array.isArray(t.items)) return;
        var v = _d3ValidateNewLayout(S.store, t.items);
        if (!v.ok) {
          toast('这套模板是给更大的店面摆的，这家' + S.plan.tierName +
            '摆不下：' + v.reason);
          return;
        }
        pushUndo();
        S.items = _d3CloneItems(t.items);
        /* 墙面地面与门头招牌跟着模板一起换到预览里，底部预算、
         * 舒适度与来客意愿当场跟着跳；撤销能一并退回。招牌上
         * 写的还是这家店自己的店名。 */
        S.style = decor3dTemplateStyle(t);
        S.sign = decor3dTemplateSign(t);
        S.selectedUid = null; S.placingId = null;
        afterItemsChange();
        if (sceneApi) sceneApi.setStyle(S.style, S.sign);
        toast('已套用模板「' + (t.name || '') + '」，墙面' + _d3WallById[S.style.wall].name +
          '、地面' + _d3FloorById[S.style.floor].name +
          '、门头' + _d3SignById[S.sign].name +
          '也一并换过来了，看着顺眼再点「应用装修」，家具、墙面地面与招牌的差额那时一并算。');
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-tpldel]'), function (b) {
      b.onclick = function () {
        var arr = _d3Templates();
        if (arr) arr.splice(+b.getAttribute('data-tpldel'), 1);
        renderTemplates();
      };
    });
  }

  /* ---- 底部数据条 ---- */
  function refreshStats() {
    var m = metrics();
    var charged = Math.max(0, m.cost -
      Math.min(Math.max(0, S.appliedCost || 0), m.budgetLimit));
    var pct = m.budgetLimit > 0 ? Math.min(100, Math.round(m.cost / m.budgetLimit * 100)) : 0;
    var flowWord = m.flow >= 90 ? '极佳' : m.flow >= 80 ? '顺畅' : m.flow >= 65 ? '略挤' : '拥堵';
    var turnTxt = (m.turnover >= 0 ? '+' : '') + Math.round(m.turnover * 100) + '%';
    var trafficPct = (m.trafficFactor - 1) * 100;
    var trafficTxt = (trafficPct >= 0 ? '+' : '') + trafficPct.toFixed(1) + '%';
    $('d3Stats').innerHTML =
      '<span>装修预算消耗 <b class="' + (m.cost > m.budgetLimit ? 'bad' : 'gold') + '">' + _d3Money(m.cost) +
        '</b> / 限额 ' + _d3Money(m.budgetLimit) +
        '<span class="d3-bar"><i style="width:' + pct + '%"></i></span> ' + pct + '%</span>' +
      '<span>墙面地面 <b>' + _d3Esc(_d3WallById[S.style.wall].name) + ' · ' +
        _d3Esc(_d3FloorById[S.style.floor].name) + '</b> ' +
        (m.styleCost > 0 ? _d3Money(m.styleCost) : '不另收费') + '</span>' +
      '<span>门头招牌 <b>' + _d3Esc(_d3SignById[S.sign].name) + '</b> ' +
        (m.signCost > 0 ? _d3Money(m.signCost) : '不另收费') + '</span>' +
      '<span>本店 <b>' + m.area + '㎡ · ' + m.tierName + '</b></span>' +
      '<span>分区 <b>' + m.zones.map(function (zn) {
        return zn.id === 'private' ? '堂食里有包间'
          : zn.name.replace('区', '') + Math.round(zn.share * 100) + '%';
      }).join(' · ') + '</b></span>' +
      '<span>总座位数 <b>' + m.seats + '座</b></span>' +
      '<span>临街面 <b>橱窗' + m.windowCount + '处 · 外摆' + m.outdoorSeats + '座</b></span>' +
      '<span>动线通畅度 <b>' + m.flow + '（' + flowWord + '）</b></span>' +
      '<span>预计翻台率加成 <b>' + turnTxt + '</b></span>' +
      '<span title="' + _d3Esc(m.kitchenReason) + '">后厨出餐 <b>' +
        (m.kitchenTurnDelta <= -0.008 ? '跟不上座位'
          : m.kitchenTurnDelta >= 0.008 ? '比座位宽裕' : '与座位正相称') +
        '</b> 翻台' + (m.kitchenTurnDelta >= 0 ? '+' : '') +
        Math.round(m.kitchenTurnDelta * 1000) / 10 + '%</span>' +
      '<span>环境舒适度 <b>' + m.comfort.toFixed(1) + ' ★</b></span>' +
      '<span>来客意愿 <b>' + trafficTxt + '</b></span>' +
      '<span>日均客流上限 <b>' + m.dailyCap + '人/日</b></span>' +
      '<span>本次应用需补 <b class="gold">' + _d3Money(charged) + '</b></span>';
    root.querySelector('[data-act="undo"]').disabled = !S.undoStack.length;
    root.querySelector('[data-act="redo"]').disabled = !S.redoStack.length;
    /* 摆法一变，高峰时排队叫号的样子当场跟着变。 */
    refreshPeakCard();
  }
  function refreshHint() {
    var el = $('d3Hint');
    if (!S.placingId) { el.style.display = 'none'; el.innerHTML = ''; return; }
    var c = _d3ById[S.placingId];
    el.style.display = 'flex';
    el.innerHTML = '<span>正在摆放「' + _d3Esc(c.name) + '」：点地面放下，拖动转视角</span>' +
      '<button class="d3-btn" id="d3HintRot">旋转90°</button>' +
      '<button class="d3-btn" id="d3HintCancel">取消</button>';
    $('d3HintRot').onclick = function () {
      S.placingRot = (S.placingRot + 90) % 360;
      if (sceneApi) sceneApi.updateGhost();
    };
    $('d3HintCancel').onclick = cancelPlacing;
  }
  function refreshSelbar() {
    var el = $('d3Selbar');
    var it = selectedItem();
    if (!it) { el.style.display = 'none'; el.innerHTML = ''; return; }
    var c = _d3ById[it.id];
    el.style.display = 'flex';
    el.innerHTML = '<span>' + _d3Esc(c.name) + '</span>' +
      '<button class="d3-btn" id="d3SelRot">旋转90°</button>' +
      '<button class="d3-btn" id="d3SelDel">拆除</button>' +
      '<button class="d3-btn" id="d3SelOff">取消选中</button>';
    $('d3SelRot').onclick = rotateSelected;
    $('d3SelDel').onclick = removeSelected;
    $('d3SelOff').onclick = function () { S.selectedUid = null; refreshSelbar(); if (sceneApi) sceneApi.refreshSelection(); };
    if (sceneApi) sceneApi.positionSelbar();
  }
  function cancelPlacing() {
    S.placingId = null; S.ghostCell = null;
    renderCards(); refreshHint();
    if (sceneApi) sceneApi.updateGhost();
  }
  /* 店内/店外切换：店外站到街边看临街面、招牌、橱窗、外摆
   * 与等位区，店内回到摆家具的等轴视角。去店外先放下手里
   * 正摆的家具、取消选中，免得隔着立面误摆；摆法、造价与
   * 经营数值都不动。镜头还没搬进来时先记下视角，画面到了
   * 照着落位。 */
  function refreshViewBtns() {
    Array.prototype.forEach.call(
      root.querySelectorAll('[data-act="viewIn"],[data-act="viewOut"]'),
      function (b) {
        var on = (b.getAttribute('data-act') === 'viewOut') ===
          (S.view === 'exterior');
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
  }
  function setViewUI(next) {
    var view = decor3dViewOf(next);
    if (S.view === view && sceneApi) { refreshViewBtns(); return; }
    S.view = view;
    if (view === 'exterior') {
      if (S.placingId) cancelPlacing();
      if (S.selectedUid) {
        S.selectedUid = null;
        refreshSelbar();
        if (sceneApi) sceneApi.refreshSelection();
      }
    }
    refreshViewBtns();
    if (sceneApi && sceneApi.setView) sceneApi.setView(view);
    if (view === 'exterior') {
      toast('站在街边看这家店：' +
        decor3dExteriorOf(S.store, S.style, S.sign, S.items).desc +
        '拖动转视角、滚轮拉近拉远都照常，只是看看，摆法和价钱都不动。');
    } else {
      toast('回到店里了，接着摆家具、换墙面地面与门头招牌。');
    }
  }
  function rotateSelected() {
    var it = selectedItem();
    if (!it) return;
    var trial = _d3CloneItems(S.items);
    for (var i = 0; i < trial.length; i++) {
      if (String(trial[i].uid) === String(it.uid)) trial[i].rot = ((trial[i].rot || 0) + 90) % 360;
    }
    var v = decor3dValidate(trial, S.store);
    if (!v.ok) { toast('转不过来：' + v.reason); return; }
    pushUndo();
    S.items = trial;
    afterItemsChange();
  }
  function removeSelected() {
    var it = selectedItem();
    if (!it) return;
    pushUndo();
    S.items = S.items.filter(function (x) { return String(x.uid) !== String(it.uid); });
    S.selectedUid = null;
    afterItemsChange();
    toast('已拆除「' + _d3ById[it.id].name + '」。');
  }
  function afterItemsChange() {
    refreshStats(); refreshSelbar(); renderCards(); refreshHint();
    if (sceneApi) sceneApi.rebuild();
  }

  /* ---- 顶部工具条与底部按钮 ---- */
  var sceneApi = null;
  Array.prototype.forEach.call(root.querySelectorAll('[data-act]'), function (b) {
    b.onclick = function () {
      var act = b.getAttribute('data-act');
      if (act === 'close') closeDecor();
      else if (act === 'viewIn') setViewUI('interior');
      else if (act === 'viewOut') setViewUI('exterior');
      else if (act === 'iso') { if (sceneApi) sceneApi.viewIso(); }
      else if (act === 'top') { if (sceneApi) sceneApi.viewTop(); }
      else if (act === 'heat') {
        S.heat = !S.heat;
        b.classList.toggle('on', S.heat);
        if (sceneApi) sceneApi.setHeat(S.heat);
        toast(S.heat ? '热力图开着：越红的地方客人越爱往那儿走。' : '热力图关了。');
      } else if (act === 'snap') {
        S.snap = !S.snap;
        b.textContent = '网格吸附：' + (S.snap ? '开' : '关');
        b.classList.toggle('on', S.snap);
        if (sceneApi) sceneApi.updateGhost();
      } else if (act === 'roam') {
        S.roam = !S.roam;
        b.classList.toggle('on', S.roam);
        if (sceneApi) sceneApi.setRoam(S.roam);
      } else if (act === 'undo') {
        if (!S.undoStack.length) return;
        S.redoStack.push(snapshot());
        restoreSnapshot(S.undoStack.pop());
        S.selectedUid = null;
        afterItemsChange();
      } else if (act === 'redo') {
        if (!S.redoStack.length) return;
        S.undoStack.push(snapshot());
        restoreSnapshot(S.redoStack.pop());
        S.selectedUid = null;
        afterItemsChange();
      } else if (act === 'template') {
        var arr = _d3Templates();
        if (!arr) { toast('模板暂时存不了，请稍后再试。'); return; }
        if (arr.length >= DECOR3D_PARAMS.templateCap) {
          toast('模板已经存满 ' + DECOR3D_PARAMS.templateCap + ' 套，先删掉一套旧的再存。');
          return;
        }
        var dft = (S.store.name || '门店') + '摆法' + (arr.length + 1);
        var name = dft;
        try {
          var asked = window.prompt('给这套摆法起个名字', dft);
          if (asked === null) return;
          if (String(asked).trim()) name = String(asked).trim().slice(0, 24);
        } catch (e) {}
        var saved = decor3dSaveTemplate(name, S.items, S.style, S.sign);
        if (!saved.ok) { toast(saved.reason); return; }
        renderTemplates();
        toast('模板「' + saved.name + '」存好了，墙面' + _d3WallById[saved.style.wall].name +
          '、地面' + _d3FloorById[saved.style.floor].name +
          '、门头' + _d3SignById[saved.sign].name +
          '也一并记下了，下次开新店套用还是同一副样子。');
      } else if (act === 'apply') {
        var r = decor3dApply(S.store, S.items, S.style, S.sign);
        if (r.ok) {
          S.appliedCost = r.metrics.cost;
          S.style = r.style;
          S.sign = r.sign;
          refreshStats(); renderCards();
          toast('装修已应用，店里照新样子营业。墙面' + _d3WallById[S.style.wall].name +
            '、地面' + _d3FloorById[S.style.floor].name +
            '、门头' + _d3SignById[S.sign].name + '。' +
            (r.charged > 0 ? '这次补了 ' + _d3Money(r.charged) + '。' : '这次没再花钱。') +
            '总座位 ' + r.metrics.seats + '，动线通畅度 ' + r.metrics.flow +
            '，环境舒适度 ' + r.metrics.comfort.toFixed(1) + '。');
        } else {
          toast('还没应用上：' + r.reason);
        }
      }
    };
  });
  function onKey(e) {
    if (S.closed) return;
    if (e.key === 'Escape') {
      e.stopPropagation(); e.preventDefault();
      if (S.placingId) cancelPlacing();
      else if (S.selectedUid) { S.selectedUid = null; refreshSelbar(); if (sceneApi) sceneApi.refreshSelection(); }
      else if (decor3dViewNext(S.view, 'escape').close) closeDecor();
      else setViewUI('interior');
    } else if ((e.key === 'r' || e.key === 'R') && S.placingId) {
      S.placingRot = (S.placingRot + 90) % 360;
      if (sceneApi) sceneApi.updateGhost();
    } else if ((e.key === 'r' || e.key === 'R') && S.selectedUid) {
      rotateSelected();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && S.selectedUid) {
      removeSelected();
    }
  }
  document.addEventListener('keydown', onKey, true);

  function closeDecor(replacing) {
    if (S.closed) return;
    S.closed = true;
    document.removeEventListener('keydown', onKey, true);
    if (toastTimer) clearTimeout(toastTimer);
    try {
      if (sceneApi) sceneApi.dispose();
    } finally {
      sceneApi = null;
      if (root.parentNode) root.parentNode.removeChild(root);
    }
    if (!replacing && typeof scene3d346ExitIfInside === 'function') {
      try { scene3d346ExitIfInside('store', S.store && S.store.id); } catch (e) {}
    }
  }
  root._d3Close = closeDecor;

  renderMoods(); renderTabs(); renderCards(); renderTemplates(); refreshStats();

  /* ---- 店堂画面：按需画，拖动/漫游时才动 ---- */
  var stage = $('d3Stage');
  import('three').then(function (THREE) {
    if (S.closed) return;
    sceneApi = _d3BuildScene(THREE, stage, S, {
      toast: toast,
      onPlace: function (cell) {
        var c = _d3ById[S.placingId];
        var cand = { uid: _d3NewUid(S.items), id: S.placingId, x: cell.x, z: cell.z, rot: S.placingRot };
        var v = decor3dValidate(S.items.concat([cand]), S.store);
        if (!v.ok) { toast('放不下：' + v.reason); return; }
        pushUndo();
        S.items.push(cand);
        S.placingId = null;
        S.selectedUid = cand.uid;
        afterItemsChange();
        toast('「' + c.name + '」摆好了，造价 ' + _d3Money(c.price) + '。');
      },
      onPick: function (uid) {
        S.selectedUid = uid;
        refreshSelbar();
        if (sceneApi) sceneApi.refreshSelection();
      },
      selbarEl: $('d3Selbar'),
      vignetteEl: $('d3Vignette'),
      onViewChange: function (view) {
        S.view = decor3dViewOf(view);
        refreshViewBtns();
      },
    });
    var loading = $('d3Loading');
    if (loading) loading.style.display = 'none';
    /* 家具卡缩略图在后台一张张画，画好就换上真样子 */
    if (sceneApi && sceneApi.makeThumbs) {
      sceneApi.makeThumbs(function () { if (!S.closed) renderCards(); });
    }
  }).catch(function () {
    var loading = $('d3Loading');
    if (loading) loading.textContent = '店堂画面没能打开，家具库和数据还在。可以先关掉，稍后再进来摆。';
  });

  return true;
}

/* 店堂画面本体：轨道视角自己实现（左键转、滚轮缩放、右键挪），
 * 家具样子优先用建模组备好的，缺了就用带颜色的盒体兜底，
 * 保证摆店这件事永远能办。 */
function _d3BuildScene(THREE, stage, S, hooks) {
  hooks = hooks || {};
  /* 本店平面（v3.04）：房间、家具落点、人物与镜头都按这家
   * 店的真实大小来，标准店与从前一模一样。 */
  var plan = (S && S.plan) ? S.plan : decor3dPlanOf(S && S.store);
  var camRadius = _d3CamRadiusOf(plan.cols);
  /* 当前时段氛围（坏值回午市）；切换只调已有灯光与材质亮度。 */
  var mood = decor3dMoodOf(S && S.mood);
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  /* 柔和阴影：新版画面库里 PCF 配半径就是软边，老版本同样认 */
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  if (THREE.ACESFilmicToneMapping != null) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mood.exposure;
  }
  stage.appendChild(renderer.domElement);
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(mood.bg);
  scene.fog = new THREE.Fog(mood.bg, 40 + plan.cols, 85 + plan.cols * 2);
  var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);

  /* 环境反射：一间小小的暖光屋子拍成反射图，玻璃、地面、金属
   * 表面都有东西可映。离线程序生成，关界面时放掉。 */
  var envTex = null;
  try {
    if (THREE.PMREMGenerator) {
      var envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x8fb6cc);
      function envPane(color, intensity, w, h, x, y, z, ry, rx) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) }));
        m.position.set(x, y, z);
        m.rotation.set(rx || 0, ry || 0, 0);
        envScene.add(m);
      }
      envPane(0xfff1d6, 5, 14, 6, 0, 7, 0, 0, Math.PI / 2);        // 顶部暖光
      envPane(0xbfe3ff, 3.2, 12, 7, -9, 3, 0, Math.PI / 2);       // 左侧窗光
      envPane(0xffd9a0, 2.6, 10, 5, 9, 3, 0, -Math.PI / 2);       // 右侧暖墙
      envPane(0x2a7d57, 0.7, 16, 4, 0, 2, -9);                    // 后墙墨绿
      envPane(0xc99a63, 0.9, 16, 16, 0, -3, 0, 0, -Math.PI / 2);  // 木地板反光
      var pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(envScene, 0.05).texture;
      pmrem.dispose();
      envScene.traverse(function (n) {
        if (n.geometry) n.geometry.dispose();
        if (n.material) n.material.dispose();
      });
      scene.environment = envTex;
      if ('environmentIntensity' in scene) scene.environmentIntensity = mood.envIntensity;
    }
  } catch (e) { envTex = null; }

  var cam = { theta: 0.62, phi: 0.92, radius: camRadius, tx: 0, tz: 0.4, ty: 0 };
  function applyCam() {
    var sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    camera.position.set(
      cam.tx + cam.radius * sp * Math.sin(cam.theta),
      Math.max(1.2, (cam.ty || 0) + cam.radius * cp),
      cam.tz + cam.radius * sp * Math.cos(cam.theta));
    camera.lookAt(cam.tx, cam.ty || 0, cam.tz);
  }

  var hemi = new THREE.HemisphereLight(mood.hemiSky, mood.hemiGround, mood.hemiIntensity);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(mood.sunColor, mood.sunIntensity);
  sun.position.set(mood.sunPos[0], mood.sunPos[1], mood.sunPos[2]);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  var shadowHalf = Math.max(13, plan.cols / 2 + 4);
  sun.shadow.camera.left = -shadowHalf; sun.shadow.camera.right = shadowHalf;
  sun.shadow.camera.top = shadowHalf; sun.shadow.camera.bottom = -shadowHalf;
  sun.shadow.camera.near = 4; sun.shadow.camera.far = 42;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  if ('radius' in sun.shadow) sun.shadow.radius = 5;
  scene.add(sun);
  var fill = new THREE.DirectionalLight(mood.fillColor, mood.fillIntensity);
  fill.position.set(-8, 10, -6);
  scene.add(fill);
  /* 堂食两团暖光（吊灯排的位置），桌面和人脸都暖起来 */
  var warmLights = [];
  [[-plan.cols * (3.6 / 14), plan.rows * 0.14],
   [plan.cols * (3.6 / 14), -plan.rows * 0.12]].forEach(function (p) {
    var warm = new THREE.PointLight(mood.warmColor, mood.warmIntensity, 10, 2);
    warm.position.set(p[0], 2.55, p[1]);
    scene.add(warm);
    warmLights.push(warm);
  });
  /* 摆进店里的吊灯各自补一团暖光，最多三盏，跟着摆法走 */
  var pendantLights = new THREE.Group();
  scene.add(pendantLights);
  function refreshPendantLights() {
    while (pendantLights.children.length) pendantLights.remove(pendantLights.children[0]);
    var n = 0;
    S.items.forEach(function (item) {
      if (item.id !== 'pendant' || n >= 3) return;
      var ctr = cellCenter(item);
      var pl = new THREE.PointLight(mood.pendantColor, mood.pendantIntensity, 6, 2);
      pl.position.set(ctr.x, 2.3, ctr.z);
      pendantLights.add(pl);
      n += 1;
    });
  }

  function tryBuildRoom() {
    var M = (typeof Decor3DModels !== 'undefined') ? Decor3DModels : null;
    if (!M || typeof M.buildRoom !== 'function') return null;
    var opt = {
      cols: plan.cols, rows: plan.rows, THREE: THREE,
      wallStyle: S.style.wall, floorStyle: S.style.floor,
      signStyle: S.sign, storeName: (S.store && S.store.name) || '行无疆',
      tier: plan.tier, kitchenRows: plan.kitchenRows,
      frontRows: plan.frontRows, privateZone: plan.privateZone,
    };
    var tries = [
      function () { return M.buildRoom(THREE, opt); },
      function () { return M.buildRoom(opt); },
      function () { return M.buildRoom(THREE); },
      function () { return M.buildRoom(); },
    ];
    for (var i = 0; i < tries.length; i++) {
      try {
        var g = tries[i]();
        if (g && g.isObject3D) return g;
      } catch (e) {}
    }
    return null;
  }
  /* 兜底房间也照选中的墙面地面换色，样子简些但风格不丢。 */
  var _d3FallbackColors = {
    warmPlaster: 0xf2e7d5, greenPanel: 0x1e5c40, woodSlat: 0xc79a63, brandBrick: 0xa8503a,
    oakFloor: 0xc79a63, greyStone: 0xb9b6ac, checkerTile: 0x8a8a86, darkWood: 0x6b4226,
  };
  /* 兜底门头招牌：板面照招牌样子换色，店名现写上去，亮度随
   * 时段走同一记号；写字的地方没有就只留一块带色的板。 */
  var _d3FallbackSign = {
    brandGlow: { board: '#174f36', ink: '#f6efe3', glow: 0.55 },
    woodCarved: { board: '#b98a58', ink: '#5a3a1e', glow: 0.12 },
    neonTube: { board: '#221a38', ink: '#ff9ec7', glow: 1.1 },
    metal3d: { board: '#ddd6c4', ink: '#8a6d2f', glow: 0.25 },
  };
  function fallbackSign(g) {
    var spec = _d3FallbackSign[S.sign] || _d3FallbackSign.brandGlow;
    var name = String((S.store && S.store.name) || '行无疆').slice(0, 20);
    var w = Math.min(6.4, Math.max(3.2, name.length * 0.52 + 0.8));
    var boardMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.board), roughness: 0.6,
    });
    var board = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, 0.1), boardMat);
    board.position.set(0, 2.85, plan.rows / 2 + 0.16);
    g.add(board);
    try {
      if (typeof document !== 'undefined' && document.createElement) {
        var c = document.createElement('canvas');
        c.width = 1024; c.height = 160;
        var ctx = c.getContext && c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = spec.board;
          ctx.fillRect(0, 0, 1024, 160);
          ctx.fillStyle = spec.ink;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '700 84px "PingFang SC","Microsoft YaHei",sans-serif';
          var tw = ctx.measureText(name).width;
          if (tw > 940) {
            ctx.font = '700 ' + Math.max(30, Math.floor(84 * 940 / tw)) +
              'px "PingFang SC","Microsoft YaHei",sans-serif';
          }
          ctx.fillText(name, 512, 84);
          var tex = new THREE.CanvasTexture(c);
          if (THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
          var faceMat = new THREE.MeshStandardMaterial({
            map: tex, emissiveMap: tex, emissive: 0xffffff,
            emissiveIntensity: spec.glow, roughness: 0.55,
          });
          faceMat.userData.d3Glow = 'neon';
          faceMat.userData.d3GlowBase = spec.glow;
          var face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, 0.48), faceMat);
          face.position.set(0, 2.85, plan.rows / 2 + 0.215);
          g.add(face);
        }
      }
    } catch (e) { /* 店名写不上去也不耽误摆店 */ }
  }
  function fallbackRoom() {
    var g = new THREE.Group();
    var floor = new THREE.Mesh(
      new THREE.BoxGeometry(plan.cols, 0.3, plan.rows),
      new THREE.MeshStandardMaterial({
        color: _d3FallbackColors[S.style.floor] || 0xc79a63, roughness: 0.85,
      }));
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    g.add(floor);
    var wallMat = new THREE.MeshStandardMaterial({
      color: _d3FallbackColors[S.style.wall] || 0xf2e7d5, roughness: 0.95,
    });
    var back = new THREE.Mesh(new THREE.BoxGeometry(plan.cols, 3.1, 0.25), wallMat);
    back.position.set(0, 1.55, -plan.rows / 2 - 0.12);
    back.receiveShadow = true;
    g.add(back);
    var left = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.1, plan.rows), wallMat);
    left.position.set(-plan.cols / 2 - 0.12, 1.55, 0);
    left.receiveShadow = true;
    g.add(left);
    var right = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.1, plan.rows), wallMat);
    right.position.set(plan.cols / 2 + 0.12, 0.55, 0);
    g.add(right);
    /* 店门一侧：玻璃矮墙，中间留门洞 */
    var glass = new THREE.MeshStandardMaterial({ color: 0x9fd4e8, transparent: true, opacity: 0.35, roughness: 0.2 });
    glass.userData.d3GlassBase = 0x9fd4e8;
    [-plan.cols / 4 - 1, plan.cols / 4 + 1].forEach(function (cx) {
      var pane = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(2, plan.cols / 2 - 2), 1.5, 0.12), glass);
      pane.position.set(cx, 0.75, plan.rows / 2 + 0.06);
      g.add(pane);
    });
    var mat = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 1),
      new THREE.MeshStandardMaterial({ color: 0x2e8b6e, roughness: 0.9 }));
    mat.rotation.x = -Math.PI / 2;
    mat.position.set(0, 0.012, plan.rows / 2 - 0.5);
    mat.receiveShadow = true;
    g.add(mat);
    fallbackSign(g);
    return g;
  }
  var room = tryBuildRoom() || fallbackRoom();
  scene.add(room);

  /* 地面格线 */
  var gridPts = [];
  for (var gx = 0; gx <= plan.cols; gx++) {
    gridPts.push(gx - plan.cols / 2, 0.02, -plan.rows / 2, gx - plan.cols / 2, 0.02, plan.rows / 2);
  }
  for (var gz = 0; gz <= plan.rows; gz++) {
    gridPts.push(-plan.cols / 2, 0.02, gz - plan.rows / 2, plan.cols / 2, 0.02, gz - plan.rows / 2);
  }
  var gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
  var grid = new THREE.LineSegments(gridGeo,
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 }));
  scene.add(grid);

  var furniture = new THREE.Group();
  scene.add(furniture);
  var peopleGroup = new THREE.Group();
  scene.add(peopleGroup);
  var peopleAnim = [];
  var heatGroup = new THREE.Group();
  heatGroup.visible = false;
  scene.add(heatGroup);
  /* 细节层（v3.10）：桌面摆台、菜单立牌、叫号屏、后厨蒸汽
   * 灶火、玻璃外街道行人车流。件数走预算封顶，画面慢了
   * detailScale 只降不升，关界面整层释放。 */
  var detailGroup = new THREE.Group();
  scene.add(detailGroup);
  var detailAnim = null;
  var detailScale = 1;
  /* 临街外观层：地面层（橱窗陈列、外摆、等位）店内店外都
   * 在，立面层（立柱、檐口招牌带、雨棚、侧招、邻店）只在
   * 店外视角立起来，不挡店里摆家具。默认店内，进来与从前
   * 一模一样；纯呈现，不进经营数值。 */
  var exteriorGroup = new THREE.Group();
  scene.add(exteriorGroup);
  var facadeGroup = new THREE.Group();
  facadeGroup.visible = false;
  scene.add(facadeGroup);
  var view = decor3dViewOf(S && S.view);
  function buildExterior() {
    clearGroup(exteriorGroup);
    clearGroup(facadeGroup);
    var ext = decor3dExteriorOf(S.store, S.style, S.sign, S.items, {
      queuePeople: S.peak ? scenePeak().waitingPeople
        : (mood.id === 'morning' ? 1 : mood.id === 'night' ? 3 : 2),
    });
    var built = _d3BuildExterior(THREE, ext, mood);
    exteriorGroup.add(built.ground);
    facadeGroup.add(built.facade);
    facadeGroup.visible = view === 'exterior';
  }
  function scenePeak() {
    return decor3dPeakOf(S.items, S.store, { mood: mood.id });
  }

  /* 释放兜底（v3.01 B4）：一处释放抛错不拦其余，关界面时
   * 画布上下文与贴图照样放得掉，反复进出不攒着占地方。 */
  function safeDispose(fn) { try { fn(); } catch (e) {} }
  /* 放掉一整组东西：几何、材质和材质上挂的每张贴图（木纹/大理石/
   * 皮革等表面贴图与它的凹凸层）都放，同一张不重复放。缩略图画完
   * 一件放一件，摆法重建、关界面都走这里，不攒着占地方。 */
  function disposeObj(o) {
    var seenTex = [], seenMat = [];
    o.traverse(function (n) {
      if (n.geometry) safeDispose(function () { n.geometry.dispose(); });
      if (n.material) {
        (Array.isArray(n.material) ? n.material : [n.material]).forEach(function (m) {
          ['map', 'bumpMap', 'roughnessMap', 'normalMap', 'emissiveMap', 'aoMap'].forEach(function (k) {
            var t = m[k];
            if (t && seenTex.indexOf(t) < 0) {
              seenTex.push(t);
              safeDispose(function () { t.dispose(); });
            }
          });
          if (seenMat.indexOf(m) < 0) {
            seenMat.push(m);
            safeDispose(function () { m.dispose(); });
          }
        });
      }
    });
  }
  function clearGroup(g) {
    while (g.children.length) {
      var c = g.children.pop();
      g.remove(c);
      disposeObj(c);
    }
  }

  /* 店里的人：按当前摆法上人，摆法一变人跟着变；点选家具时
   * 不挡手（点选只认家具那一层）。 */
  function buildPeople() {
    clearGroup(peopleGroup);
    peopleAnim = [];
    var M = (typeof Decor3DModels !== 'undefined') ? Decor3DModels : null;
    if (!M || typeof M.buildPerson !== 'function') return;
    decor3dPeoplePlan(S.items, mood.id, S.store,
      S.peak ? scenePeak() : null).forEach(function (p) {
      var person = null;
      try { person = M.buildPerson(THREE, p); } catch (e) { person = null; }
      if (!person || !person.isObject3D) return;
      person.position.set(p.x, 0, p.z);
      person.rotation.y = p.rotY;
      person.traverse(function (n) {
        if (n.isMesh && n.castShadow !== false) { n.castShadow = true; n.receiveShadow = true; }
      });
      peopleGroup.add(person);
      if (person.userData && person.userData.parts) {
        peopleAnim.push({
          g: person, parts: person.userData.parts,
          phase: person.userData.phase || 0,
          pose: p.pose, baseY: 0,
          route: (p.route && p.route.length >= 2) ? p.route : null,
          speed: p.speed || 0.8, baseRotY: p.rotY,
        });
      }
    });
  }
  /* 轻微动作：呼吸起伏、偶尔转头、手臂小幅摆动，坐着的人
   * 前臂在桌面上轻轻动。幅度都压得很小，像店里真有人。 */
  /* 沿路走的人（v3.04）：端托盘的店员在出品口与堂食之间
   * 来回，刚进门的客人往等位收银走；走到头停一停再往回，
   * 身子朝向走的方向，步子带着轻微起伏与摆臂。路是摆法
   * 里走得通的空地，摆法堵死了就没有这条路。 */
  function walkAlong(a, t) {
    var pts = a.route;
    if (!a.routeLens) {
      a.routeLens = [0];
      var total = 0;
      for (var i = 1; i < pts.length; i++) {
        total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
        a.routeLens.push(total);
      }
      a.routeTotal = total;
    }
    if (!(a.routeTotal > 0.4)) return false;
    var cycle = a.routeTotal * 2 + 2.4;         // 来回一趟加两头停留
    var d = (t * a.speed + a.phase) % cycle;
    var along = d < a.routeTotal ? d
      : d < a.routeTotal + 1.2 ? a.routeTotal
      : d < a.routeTotal * 2 + 1.2 ? a.routeTotal * 2 + 1.2 - d : 0;
    var seg = 1;
    while (seg < a.routeLens.length - 1 && a.routeLens[seg] < along) seg += 1;
    var segLen = Math.max(0.001, a.routeLens[seg] - a.routeLens[seg - 1]);
    var f = _d3Clamp((along - a.routeLens[seg - 1]) / segLen, 0, 1);
    var p0 = pts[seg - 1], p1 = pts[seg];
    var back = d >= a.routeTotal + 1.2 && d < a.routeTotal * 2 + 1.2;
    a.g.position.x = p0.x + (p1.x - p0.x) * f;
    a.g.position.z = p0.z + (p1.z - p0.z) * f;
    var dx = (p1.x - p0.x) * (back ? -1 : 1);
    var dz = (p1.z - p0.z) * (back ? -1 : 1);
    if (dx || dz) a.g.rotation.y = Math.atan2(dx, dz);
    var moving = (d < a.routeTotal) ||
      (d >= a.routeTotal + 1.2 && d < a.routeTotal * 2 + 1.2);
    a.walkPhase = moving ? t * 7 * a.speed + a.phase : 0;
    return moving;
  }
  function updatePeople(t) {
    for (var i = 0; i < peopleAnim.length; i++) {
      var a = peopleAnim[i], pt = a.parts;
      var breathe = Math.sin(t * 1.7 + a.phase);
      var walking = a.route ? walkAlong(a, t) : false;
      a.g.position.y = a.baseY + (walking
        ? Math.abs(Math.sin(a.walkPhase)) * 0.035
        : a.pose === 'stand' ? breathe * 0.007 : breathe * 0.003);
      if (pt.head) {
        pt.head.rotation.y = Math.sin(t * 0.45 + a.phase * 1.7) * 0.22;
        pt.head.rotation.x = Math.sin(t * 0.8 + a.phase) * 0.045 + (a.pose === 'sit' ? 0.06 : 0);
      }
      if (pt.armL) pt.armL.rotation.x = pt.armLx + (walking
        ? Math.sin(a.walkPhase) * 0.32
        : Math.sin(t * 1.1 + a.phase) * 0.035);
      if (pt.armR) pt.armR.rotation.x = pt.armRx + (walking
        ? Math.sin(a.walkPhase + Math.PI) * 0.32
        : Math.sin(t * 1.1 + a.phase + 1.3) * 0.035);
      if (pt.foreL) pt.foreL.rotation.x = pt.foreLx + Math.sin(t * 1.4 + a.phase + 0.6) * 0.05;
      if (pt.foreR) pt.foreR.rotation.x = pt.foreRx + Math.sin(t * 1.4 + a.phase + 2.1) * 0.05;
    }
  }

  /* 细节层落点（v3.10）：摆台补到桌上、立牌立在柜台与
   * 桌边、叫号屏立在店门边等位区、蒸汽灶火在后厨灶台
   * 明档上、行人车流在玻璃幕墙外的街道上。件数按高峰
   * 忙碌程度与画面降档走预算，建模那边再封一次顶；
   * 高峰关着时细节少些、街上清净些，平常样子不吵。 */
  function buildDetails() {
    clearGroup(detailGroup);
    detailAnim = null;
    var M = (typeof Decor3DModels !== 'undefined') ? Decor3DModels : null;
    if (!M || typeof M.buildStoreDetails !== 'function') return;
    var peak = scenePeak();
    var budget = decor3dPeakDetailBudget(peak,
      detailScale * (S.peak ? 1 : 0.55));
    var settings = [], stands = [], steamPts = [], flamePts = [];
    var tableIds = { booth4: 1, table2: 1, table4: 1, booth6: 1, boothRound: 1, outdoorSet: 1 };
    var counterIds = { cashier: 1, display: 1, mingdang: 1, bar: 1, pickup: 1 };
    S.items.forEach(function (item, idx) {
      var ctr = cellCenter(item);
      var ry = -((item.rot || 0) * Math.PI / 180);
      if (tableIds[item.id] && settings.length < budget.settings) {
        var off = (idx % 2 ? 0.3 : -0.3);
        settings.push({ x: ctr.x + off, z: ctr.z + (idx % 3 - 1) * 0.16, y: 0.79, ry: ry + (idx % 2 ? Math.PI : 0) });
        if (settings.length < budget.settings && (item.id === 'booth6' || item.id === 'booth4')) {
          settings.push({ x: ctr.x - off, z: ctr.z - (idx % 3 - 1) * 0.16, y: 0.79, ry: ry + (idx % 2 ? 0 : Math.PI) });
        }
      }
      if (stands.length < budget.menuStands &&
          (counterIds[item.id] || (tableIds[item.id] && idx % 3 === 0))) {
        stands.push({
          x: ctr.x + ctr.w / 2 - 0.28, z: ctr.z + ctr.d / 2 - 0.24,
          y: counterIds[item.id] ? 1.06 : 0.79, ry: ry + 0.35,
        });
      }
      if (item.id === 'stove') {
        flamePts.push({ x: ctr.x - 0.7, y: 0.98, z: ctr.z });
        flamePts.push({ x: ctr.x + 0.55, y: 0.98, z: ctr.z });
        steamPts.push({ x: ctr.x - 0.7, y: 1.25, z: ctr.z });
        steamPts.push({ x: ctr.x + 0.55, y: 1.25, z: ctr.z });
      } else if (item.id === 'oven' || item.id === 'mingdang' || item.id === 'prep') {
        steamPts.push({ x: ctr.x, y: item.id === 'prep' ? 1.1 : 1.3, z: ctr.z });
      }
    });
    /* 蒸汽按忙碌程度在几个出餐点上轮着冒，件数不超预算。 */
    var steam = [];
    for (var si = 0; si < budget.steam && steamPts.length; si++) {
      var sp = steamPts[si % steamPts.length];
      steam.push({ x: sp.x + ((si * 37) % 5 - 2) * 0.07, y: sp.y, z: sp.z + ((si * 53) % 5 - 2) * 0.06 });
    }
    var flames = flamePts.slice(0, budget.flames);
    /* 叫号屏立在店门边：先试门边两位，摆着家具就往边上挪，
     * 实在没地方就不立，卡上照样报叫号。 */
    var screen = null;
    if (S.peak && budget.queueScreen > 0) {
      var occCells = Object.create(null);
      S.items.forEach(function (item) {
        var f = _d3Foot(item);
        for (var dz = 0; dz < f.d; dz++) {
          for (var dx = 0; dx < f.w; dx++) occCells[(item.x + dx) + ',' + (item.z + dz)] = true;
        }
      });
      var candCells = [[plan.doorX[0] - 2, plan.doorZ], [plan.doorX[1] + 3, plan.doorZ],
        [plan.doorX[0] - 3, plan.doorZ], [plan.doorX[1] + 2, plan.doorZ]];
      for (var ci = 0; ci < candCells.length && !screen; ci++) {
        var cx = candCells[ci][0], cz = candCells[ci][1];
        if (cx < 0 || cx >= plan.cols || occCells[cx + ',' + cz]) continue;
        screen = {
          x: cx + 0.5 - plan.cols / 2, z: cz + 0.5 - plan.rows / 2, ry: 0.12,
          callNumber: peak.callNumber, waitingParties: peak.waitingParties,
          level: peak.level,
        };
      }
    }
    var streetMood = mood.id === 'morning' ? 0.5 : mood.id === 'night' ? 0.7
      : mood.id === 'dusk' ? 0.9 : 1;
    var g = null;
    try {
      g = M.buildStoreDetails(THREE, {
        cols: plan.cols, rows: plan.rows,
        settings: settings, menuStands: stands,
        steam: steam, flames: flames, queueScreen: screen,
        streetPeople: Math.round(budget.streetPeople * streetMood),
        streetCars: Math.round(budget.streetCars * streetMood),
        budgetScale: detailScale,
        night: mood.id === 'night' || mood.id === 'dusk',
      });
    } catch (e) { g = null; }
    if (!g || !g.isObject3D) return;
    g.traverse(function (n) {
      if (n.isMesh) { n.castShadow = false; n.receiveShadow = true; }
    });
    detailGroup.add(g);
    detailAnim = (g.userData && g.userData.d3Detail) || null;
  }
  /* 细节动画：蒸汽往上冒、灶火轻轻跳、街上的人和车慢慢
   * 过。减少动态时不调用，细节静止呈现；画面慢了先降
   * 细节件数（见 renderOnce），再慢停动作。 */
  function updateDetails(t) {
    if (!detailAnim) return;
    (detailAnim.steam || []).forEach(function (s) {
      var f = (t * 0.22 + s.phase) % 1;
      s.o.position.y = s.baseY + f * 0.75;
      var sc = s.baseScale * (0.7 + f * 0.9);
      s.o.scale.set(sc, sc, 1);
      if (s.o.material) s.o.material.opacity = 0.20 * (1 - f) * (0.4 + f);
    });
    (detailAnim.flames || []).forEach(function (fl) {
      var k = 1 + Math.sin(t * 11 + fl.phase) * 0.16 +
        Math.sin(t * 23 + fl.phase * 2) * 0.08;
      fl.o.scale.set(1, k, 1);
      if (fl.o.material && typeof fl.o.material.emissiveIntensity === 'number') {
        fl.o.material.emissiveIntensity = 1.6 + Math.sin(t * 13 + fl.phase) * 0.45;
      }
    });
    (detailAnim.movers || []).forEach(function (mv) {
      var span = mv.maxX - mv.minX;
      if (!(span > 0)) return;
      var x = mv.minX + ((t * mv.speed + mv.phase) % span);
      mv.o.position.x = mv.dir > 0 ? x : mv.maxX - (x - mv.minX);
      if (mv.bob) mv.o.position.y = Math.abs(Math.sin(t * 6 + mv.phase)) * 0.03;
    });
  }

  /* 时段氛围落到材质上：建模组给招牌/灯泡/光晕/光池/玻璃高光
   * 挂了记号（d3Glow + 原亮度、d3GlassBase 原色），这里按当前
   * 时段倍率调已有材质，不新建对象；同一材质只调一次。午市
   * 倍率全 1、玻璃不混色，样子与从前一模一样。 */
  function applyMoodMaterials() {
    var seen = [];
    [room, furniture, detailGroup, exteriorGroup, facadeGroup]
      .forEach(function (rootObj) {
      if (!rootObj || !rootObj.traverse) return;
      rootObj.traverse(function (n) {
        if (!n.material) return;
        (Array.isArray(n.material) ? n.material : [n.material]).forEach(function (m) {
          if (!m || seen.indexOf(m) >= 0) return;
          seen.push(m);
          var ud = m.userData || {};
          if (ud.d3Glow && typeof ud.d3GlowBase === 'number') {
            var boost = ud.d3Glow === 'neon' ? mood.neonBoost
              : ud.d3Glow === 'bulb' ? mood.bulbBoost : mood.glowBoost;
            if (typeof m.emissiveIntensity === 'number') {
              m.emissiveIntensity = ud.d3GlowBase * boost;
            } else if (typeof m.opacity === 'number') {
              m.opacity = Math.min(0.95, ud.d3GlowBase * boost);
            }
          }
          if (typeof ud.d3GlassBase === 'number' && m.color && m.color.setHex) {
            m.color.setHex(ud.d3GlassBase);
            if (mood.glassMix > 0 && m.color.lerp) {
              m.color.lerp(new THREE.Color(mood.glassTint), mood.glassMix);
            }
          }
        });
      });
    });
  }
  function _d3CssColor(hex) {
    var s = Math.round(_d3Clamp(hex, 0, 0xffffff)).toString(16);
    while (s.length < 6) s = '0' + s;
    return '#' + s;
  }
  /* 换一档时段氛围：只调已有灯光/材质/舞台暗角，人物按这档
   * 的坐客排队样子重新上人；摆法、造价、经营数值一概不动。
   * 无画布时界面层只记档位，这里不会被调用，也不抛错。 */
  function applyMood(next, skipPeople) {
    mood = decor3dMoodOf(next);
    if (S) S.mood = mood.id;
    if (renderer.toneMappingExposure != null) renderer.toneMappingExposure = mood.exposure;
    if (scene.background && scene.background.setHex) scene.background.setHex(mood.bg);
    if (scene.fog && scene.fog.color && scene.fog.color.setHex) scene.fog.color.setHex(mood.bg);
    if ('environmentIntensity' in scene) scene.environmentIntensity = mood.envIntensity;
    hemi.color.setHex(mood.hemiSky);
    hemi.groundColor.setHex(mood.hemiGround);
    hemi.intensity = mood.hemiIntensity;
    sun.color.setHex(mood.sunColor);
    sun.intensity = mood.sunIntensity;
    sun.position.set(mood.sunPos[0], mood.sunPos[1], mood.sunPos[2]);
    fill.color.setHex(mood.fillColor);
    fill.intensity = mood.fillIntensity;
    warmLights.forEach(function (w) {
      w.color.setHex(mood.warmColor);
      w.intensity = mood.warmIntensity;
    });
    refreshPendantLights();
    applyMoodMaterials();
    if (stage && stage.style) {
      stage.style.background = 'radial-gradient(120% 100% at 50% 0%,' +
        _d3CssColor(mood.stageTop) + ' 0%,' + _d3CssColor(mood.stageBottom) + ' 70%)';
    }
    if (hooks.vignetteEl && hooks.vignetteEl.style) {
      hooks.vignetteEl.style.background =
        'radial-gradient(115% 90% at 50% 42%,rgba(0,0,0,0) 58%,rgba(4,14,28,' +
        mood.vignette + ') 100%)';
    }
    if (!skipPeople) {
      buildPeople(); buildDetails(); buildExterior(); applyMoodMaterials();
    }
    requestRender();
    return mood;
  }

  var _d3Heights = { seats: 0.85, kitchen: 1.05, counter: 1.05, green: 0.9, light: 1.6, storefront: 1.5 };
  function fallbackPiece(c) {
    var g = new THREE.Group();
    var h = _d3Heights[c.cat] || 0.9;
    if (c.id === 'pendant') {
      var cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x333333 }));
      cord.position.y = 2.65;
      var shadeMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, emissive: 0x664d00 });
      shadeMat.userData.d3Glow = 'bulb';
      shadeMat.userData.d3GlowBase = 1;
      var shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.32, 20), shadeMat);
      shade.position.y = 2.2;
      g.add(cord); g.add(shade);
      return g;
    }
    var body = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.3, c.w - 0.12), h, Math.max(0.3, c.d - 0.12)),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(_d3CatColor[c.cat]), roughness: 0.7 }));
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    var top = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.34, c.w - 0.04), 0.07, Math.max(0.34, c.d - 0.04)),
      new THREE.MeshStandardMaterial({ color: 0xf5ead6, roughness: 0.6 }));
    top.position.y = h + 0.035;
    top.castShadow = true;
    g.add(top);
    if (c.cat === 'green' && c.id !== 'sofa') {
      var ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0x3f9e4d, roughness: 0.9 }));
      ball.position.y = h + 0.35;
      ball.castShadow = true;
      g.add(ball);
    }
    return g;
  }
  function buildPiece(item) {
    var c = _d3ById[item.id];
    var M = (typeof Decor3DModels !== 'undefined') ? Decor3DModels : null;
    if (M && typeof M.build === 'function') {
      /* 建模组约定 build(THREE, 家具库条目)，原点在占地中心、地面 y=0 */
      var tries = [
        function () { return M.build(THREE, c); },
        function () { return M.build(THREE, item); },
        function () { return M.build(item.id, THREE); },
        function () { return M.build(item.id); },
      ];
      for (var i = 0; i < tries.length; i++) {
        try {
          var g = tries[i]();
          if (g && g.isObject3D && !(g.name && g.name.indexOf('unknown') >= 0)) {
            /* 尺寸差太远时按占地缩放，免得一件家具盖住半个店 */
            var box = new THREE.Box3().setFromObject(g);
            var size = new THREE.Vector3();
            box.getSize(size);
            var fit = Math.max(size.x / c.w, size.z / c.d);
            if (isFinite(fit) && fit > 0 && (fit > 1.8 || fit < 0.35)) {
              var s = 1 / fit;
              g.scale.set(s, s, s);
            }
            return g;
          }
          /* 没用上的样子当场放掉，免得每次重摆都漏一份。 */
          if (g && g.isObject3D) disposeObj(g);
        } catch (e) {}
      }
    }
    return fallbackPiece(c);
  }
  function cellCenter(item) {
    var f = _d3Foot(item);
    return {
      x: item.x + f.w / 2 - plan.cols / 2,
      z: item.z + f.d / 2 - plan.rows / 2,
      w: f.w, d: f.d,
    };
  }
  function rebuild() {
    clearGroup(furniture);
    S.items.forEach(function (item) {
      var piece = buildPiece(item);
      var ctr = cellCenter(item);
      piece.position.set(ctr.x, 0, ctr.z);
      piece.rotation.y = -((item.rot || 0) * Math.PI / 180);
      piece.traverse(function (n) {
        n.userData._d3Uid = item.uid;
        if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
      });
      furniture.add(piece);
    });
    buildPeople();
    buildDetails();
    buildExterior();
    refreshPendantLights();
    applyMoodMaterials();
    refreshSelection();
    if (heatGroup.visible) buildHeat();
    requestRender();
  }

  /* 选中框 + 摆放预览 */
  var selBox = null, ghost = null;
  function refreshSelection() {
    if (selBox) { scene.remove(selBox); disposeObj(selBox); selBox = null; }
    var it = null;
    for (var i = 0; i < S.items.length; i++) if (String(S.items[i].uid) === String(S.selectedUid)) it = S.items[i];
    if (it) {
      var ctr = cellCenter(it);
      selBox = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(ctr.w + 0.06, 1.35, ctr.d + 0.06)),
        new THREE.LineBasicMaterial({ color: 0x35c4e8 }));
      selBox.position.set(ctr.x, 0.68, ctr.z);
      scene.add(selBox);
    }
    positionSelbar();
    requestRender();
  }
  function updateGhost() {
    if (ghost) { scene.remove(ghost); disposeObj(ghost); ghost = null; }
    if (S.placingId && S.ghostCell) {
      var probe = { id: S.placingId, x: S.ghostCell.x, z: S.ghostCell.z, rot: S.placingRot };
      var ctr = cellCenter(probe);
      ghost = new THREE.Mesh(
        new THREE.BoxGeometry(ctr.w - 0.04, 0.9, ctr.d - 0.04),
        new THREE.MeshStandardMaterial({
          color: S.ghostOk ? 0x35e0a1 : 0xff5a4e, transparent: true, opacity: 0.45, depthWrite: false,
        }));
      ghost.position.set(ctr.x, 0.45, ctr.z);
      scene.add(ghost);
    }
    requestRender();
  }
  function positionSelbar() {
    var el = hooks.selbarEl;
    if (!el || el.style.display === 'none') return;
    var it = null;
    for (var i = 0; i < S.items.length; i++) if (String(S.items[i].uid) === String(S.selectedUid)) it = S.items[i];
    if (!it) return;
    var ctr = cellCenter(it);
    var v = new THREE.Vector3(ctr.x, 1.5, ctr.z).project(camera);
    var w = stage.clientWidth, h = stage.clientHeight;
    el.style.left = ((v.x * 0.5 + 0.5) * w) + 'px';
    el.style.top = ((-v.y * 0.5 + 0.5) * h) + 'px';
  }

  /* 客流热力：离店门越近、挨着座位越多的地面越热 */
  function buildHeat() {
    clearGroup(heatGroup);
    var occ = [], dist = [], x, z;
    for (z = 0; z < plan.rows; z++) {
      occ.push([]); dist.push([]);
      for (x = 0; x < plan.cols; x++) { occ[z].push(false); dist[z].push(-1); }
    }
    S.items.forEach(function (item) {
      var f = _d3Foot(item);
      for (var dz = 0; dz < f.d; dz++) for (var dx = 0; dx < f.w; dx++) {
        var cx = item.x + dx, cz = item.z + dz;
        if (cx >= 0 && cx < plan.cols && cz >= 0 && cz < plan.rows) occ[cz][cx] = true;
      }
    });
    var q = [];
    [[plan.cols / 2 - 1, plan.rows - 1], [plan.cols / 2, plan.rows - 1]].forEach(function (p) {
      if (!occ[p[1]][p[0]]) { dist[p[1]][p[0]] = 0; q.push(p); }
    });
    while (q.length) {
      var cur = q.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cur[0] + d[0], nz = cur[1] + d[1];
        if (nx >= 0 && nx < plan.cols && nz >= 0 && nz < plan.rows &&
            !occ[nz][nx] && dist[nz][nx] < 0) {
          dist[nz][nx] = dist[cur[1]][cur[0]] + 1;
          q.push([nx, nz]);
        }
      });
    }
    var cold = new THREE.Color(0x1c5f9e), warm = new THREE.Color(0xf2c14e), hot = new THREE.Color(0xe84e2e);
    for (z = 0; z < plan.rows; z++) {
      for (x = 0; x < plan.cols; x++) {
        if (occ[z][x] || dist[z][x] < 0) continue;
        var seatNear = 0;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nx = x + d[0], nz = z + d[1];
          if (nx >= 0 && nx < plan.cols && nz >= 0 && nz < plan.rows && occ[nz][nx]) seatNear += 1;
        });
        var t = _d3Clamp(1 - dist[z][x] / (plan.cols + plan.rows - 7) + seatNear * 0.09, 0, 1);
        var col = t < 0.5 ? cold.clone().lerp(warm, t * 2) : warm.clone().lerp(hot, (t - 0.5) * 2);
        var tile = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false }));
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(x + 0.5 - plan.cols / 2, 0.035, z + 0.5 - plan.rows / 2);
        heatGroup.add(tile);
      }
    }
  }

  /* ---- 家具卡缩略图：离屏把每件家具单独画一遍 ----
   * 一次画几件、不堵打开界面；画好的存进缓存，卡片随画随换。
   * 画完就把离屏画布放掉，关界面时没画完的直接停。 */
  var thumbTimer = null, thumbsPending = false, thumbCleanup = null;
  function makeThumbs(onProgress) {
    if (disposed || thumbsPending) return;
    var missing = DECOR3D_CATALOG.filter(function (c) { return !_d3ThumbCache[c.id]; });
    /* 眼前这一类先画，剩下的在后台慢慢补齐 */
    missing.sort(function (a, b) {
      return (a.cat === S.cat ? 0 : 1) - (b.cat === S.cat ? 0 : 1);
    });
    if (!missing.length) { if (onProgress) onProgress(); return; }
    var tr = null, tScene = null, tCam = null, shadowPlane = null;
    try {
      tr = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      tr.setPixelRatio(1);
      tr.setSize(DECOR3D_ART.thumbW, DECOR3D_ART.thumbH);
      tr.shadowMap.enabled = true;
      tr.shadowMap.type = THREE.PCFShadowMap;
      if (THREE.SRGBColorSpace && 'outputColorSpace' in tr) tr.outputColorSpace = THREE.SRGBColorSpace;
      if (THREE.ACESFilmicToneMapping != null) {
        tr.toneMapping = THREE.ACESFilmicToneMapping;
        tr.toneMappingExposure = DECOR3D_ART.exposure;
      }
      tScene = new THREE.Scene();
      if (envTex) {
        tScene.environment = envTex;
        if ('environmentIntensity' in tScene) tScene.environmentIntensity = DECOR3D_ART.envIntensity;
      }
      tCam = new THREE.PerspectiveCamera(34, DECOR3D_ART.thumbW / DECOR3D_ART.thumbH, 0.1, 40);
      tScene.add(new THREE.HemisphereLight(0xfff2dd, 0x2a4a66, 0.7));
      var tSun = new THREE.DirectionalLight(0xffe3b8, 2.6);
      tSun.position.set(4, 6, 3);
      tSun.castShadow = true;
      tSun.shadow.mapSize.set(512, 512);
      tSun.shadow.camera.left = -3; tSun.shadow.camera.right = 3;
      tSun.shadow.camera.top = 3; tSun.shadow.camera.bottom = -3;
      tSun.shadow.bias = -0.0004;
      tSun.shadow.normalBias = 0.02;
      if ('radius' in tSun.shadow) tSun.shadow.radius = 4;
      tScene.add(tSun);
      var tWarm = new THREE.PointLight(0xffc98a, 6, 9, 2);
      tWarm.position.set(-2.5, 3, 2.5);
      tScene.add(tWarm);
      shadowPlane = new THREE.Mesh(new THREE.CircleGeometry(1, 36),
        new THREE.ShadowMaterial({ opacity: 0.32 }));
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.001;
      shadowPlane.receiveShadow = true;
      tScene.add(shadowPlane);
    } catch (e) {
      if (tr) {
        try { tr.dispose(); } catch (e2) {}
        try { if (tr.forceContextLoss) tr.forceContextLoss(); } catch (e2) {}
      }
      return;
    }
    var idx = 0;
    thumbsPending = true;
    function cleanup() {
      thumbsPending = false;
      if (thumbCleanup === cleanup) thumbCleanup = null;
      if (thumbTimer != null) { clearTimeout(thumbTimer); thumbTimer = null; }
      if (shadowPlane) safeDispose(function () { disposeObj(shadowPlane); });
      if (tSun.shadow && tSun.shadow.map) {
        safeDispose(function () { tSun.shadow.map.dispose(); });
        tSun.shadow.map = null;
      }
      safeDispose(function () { tr.dispose(); });
      safeDispose(function () { if (tr.forceContextLoss) tr.forceContextLoss(); });
    }
    /* 关界面时靠它放离屏画布（v2.97 B9）：画到一半关掉也不能把
     * 离屏上下文攒着，反复进出会把画面挤没。 */
    thumbCleanup = cleanup;
    function step() {
      thumbTimer = null;
      if (disposed) { cleanup(); return; }
      var n = 0;
      while (idx < missing.length && n < 2) {
        var c = missing[idx];
        idx += 1; n += 1;
        var piece = null;
        try {
          piece = buildPiece({ id: c.id, uid: '__thumb', x: 0, z: 0, rot: 0 });
          piece.traverse(function (node) {
            if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
          });
          var box = new THREE.Box3().setFromObject(piece);
          var size = new THREE.Vector3();
          var center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          var frame = decor3dThumbFrame(size, c.id);
          piece.position.set(-center.x, 0, -center.z);
          shadowPlane.scale.set(Math.max(0.55, size.x * 0.72), Math.max(0.55, size.z * 0.72), 1);
          var dir = new THREE.Vector3(0.92, 0.68, 1.22).normalize();
          tCam.position.copy(dir.multiplyScalar(frame.dist));
          tCam.position.y += frame.targetY;
          tCam.lookAt(0, frame.targetY, 0);
          tScene.add(piece);
          tr.render(tScene, tCam);
          _d3ThumbCache[c.id] = tr.domElement.toDataURL('image/png');
        } catch (e) { /* 这一件画不出来就留色块，不耽误别的 */ }
        finally { if (piece) tScene.remove(piece); }
        /* 画失败也把这件移走再放掉（v3.01 B4），不叠进下一张图。 */
        if (piece) safeDispose(function () { disposeObj(piece); });
      }
      if (onProgress) onProgress();
      if (idx < missing.length) thumbTimer = setTimeout(step, 0);
      else cleanup();
    }
    thumbTimer = setTimeout(step, 30);
  }

  /* ---- 指针：左键转视角 / 右键挪视角 / 滚轮缩放 / 点选与摆放 ---- */
  var ray = new THREE.Raycaster();
  var floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pointerCell(e) {
    var rect = renderer.domElement.getBoundingClientRect();
    var ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    var pt = new THREE.Vector3();
    if (!ray.ray.intersectPlane(floorPlane, pt)) return null;
    var fx = pt.x + plan.cols / 2, fz = pt.z + plan.rows / 2;
    var c = _d3ById[S.placingId];
    var f = c ? _d3Foot({ id: S.placingId, rot: S.placingRot }) : { w: 1, d: 1 };
    var cx = S.snap ? Math.floor(fx) : Math.round(fx - f.w / 2);
    var cz = S.snap ? Math.floor(fz) : Math.round(fz - f.d / 2);
    return { x: cx, z: cz };
  }
  function pickUid(e) {
    var rect = renderer.domElement.getBoundingClientRect();
    var ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    var hits = ray.intersectObjects(furniture.children, true);
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object;
      while (o) {
        if (o.userData && o.userData._d3Uid != null) return o.userData._d3Uid;
        o = o.parent;
      }
    }
    return null;
  }
  var drag = null, pointers = {}, pinchDist = 0;
  var el = renderer.domElement;
  el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  el.addEventListener('pointerdown', function (e) {
    el.setPointerCapture(e.pointerId);
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      drag = null;
      return;
    }
    drag = {
      button: e.button, x: e.clientX, y: e.clientY,
      moved: 0, t: Date.now(),
      theta: cam.theta, phi: cam.phi, tx: cam.tx, tz: cam.tz,
    };
  });
  el.addEventListener('pointermove', function (e) {
    if (pointers[e.pointerId]) pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0 && d > 0) {
        cam.radius = _d3Clamp(cam.radius * pinchDist / d, 8, camRadius + 16);
        pinchDist = d;
        applyCam(); requestRender();
      }
      return;
    }
    if (S.placingId && !drag && view === 'interior') {
      var cell = pointerCell(e);
      S.ghostCell = cell;
      S.ghostOk = !!cell && decor3dValidate(S.items.concat([
        { uid: '__ghost', id: S.placingId, x: cell.x, z: cell.z, rot: S.placingRot }]),
        S.store).ok;
      updateGhost();
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved < 4) return;
    if (drag.button === 2 || drag.button === 1) {
      var scale = cam.radius / Math.max(320, stage.clientHeight) * 1.15;
      var sinT = Math.sin(cam.theta), cosT = Math.cos(cam.theta);
      cam.tx = _d3Clamp(drag.tx - (dx * cosT - dy * sinT) * scale,
        -plan.cols / 2 - 1, plan.cols / 2 + 1);
      cam.tz = _d3Clamp(drag.tz - (-dx * sinT - dy * cosT) * scale,
        -plan.rows / 2 - 1, plan.rows / 2 + 1);
    } else {
      cam.theta = drag.theta - dx * 0.005;
      cam.phi = _d3Clamp(drag.phi - dy * 0.004, 0.14, 1.32);
    }
    applyCam();
    positionSelbar();
    requestRender();
  });
  function endPointer(e) {
    delete pointers[e.pointerId];
    if (!drag) return;
    var wasClick = drag.moved < 5 && Date.now() - drag.t < 1000 && drag.button === 0;
    drag = null;
    if (!wasClick) return;
    /* 店外视角只看不摆：点临街面不隔着立面选家具、放家具 */
    if (view !== 'interior') return;
    if (S.placingId) {
      var cell = pointerCell(e);
      if (cell) hooks.onPlace(cell);
      return;
    }
    hooks.onPick(pickUid(e));
  }
  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', function (e) { delete pointers[e.pointerId]; drag = null; });
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    cam.radius = _d3Clamp(cam.radius * (e.deltaY > 0 ? 1.09 : 0.92), 8, camRadius + 16);
    applyCam();
    positionSelbar();
    requestRender();
  }, { passive: false });

  /* ---- 尺寸与按需绘制 ---- */
  var rafId = null, disposed = false;
  function resize() {
    var w = stage.clientWidth || 800, h = stage.clientHeight || 600;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestRender();
  }
  var ro = (typeof ResizeObserver !== 'undefined') ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(stage);
  window.addEventListener('resize', resize);
  var idleTimer = null, idleFps = DECOR3D_ART.idleFps, idleStopped = false;
  var frameCostSum = 0, frameCostN = 0;
  var reduceMotion = false;
  try {
    reduceMotion = !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {}
  function renderOnce() {
    rafId = null;
    if (disposed) return;
    updatePeople(performance.now() / 1000);
    if (!reduceMotion) updateDetails(performance.now() / 1000);
    var t0 = performance.now();
    renderer.render(scene, camera);
    /* 画面画得慢就先减细节件数、再降人物动作帧率，再慢就
     * 停动作回到按需画，摆店本身永远优先。细节只降不升。 */
    if (!idleStopped) {
      frameCostSum += performance.now() - t0;
      frameCostN += 1;
      if (frameCostN >= 5) {
        var avg = frameCostSum / frameCostN;
        frameCostSum = 0; frameCostN = 0;
        if (avg > 60) {
          idleStopped = true;
          if (detailScale > 0.25) { detailScale = 0.25; buildDetails(); }
        } else if (avg > 34) {
          if (idleFps > 8) idleFps = 8;
          if (detailScale > 0.5) { detailScale = 0.5; buildDetails(); }
        }
      }
    }
    positionSelbar();
    if (S.roam) {
      cam.theta += 0.0035;
      applyCam();
      rafId = requestAnimationFrame(renderOnce);
    }
  }
  function requestRender() {
    if (disposed || rafId != null) return;
    rafId = requestAnimationFrame(renderOnce);
  }
  /* 人物轻微动作的节拍：低帧率、切后台停、没人或慢机器就停。 */
  function idleTick() {
    idleTimer = null;
    if (disposed || idleStopped || reduceMotion) return;
    if (!document.hidden && (peopleAnim.length || detailAnim) &&
        !S.roam && !thumbsPending) requestRender();
    idleTimer = setTimeout(idleTick, 1000 / idleFps);
  }

  applyCam();
  resize();
  rebuild();
  /* 打开前就选好的时段（画面还没搬进来时点的）在这里落上；
   * 午市与现状逐项一致，等于没动。 */
  applyMood(mood.id, true);
  /* 打开前就点了店外（画面还没搬进来时点的）在这里落位 */
  if (view === 'exterior') setView('exterior');
  if (!reduceMotion) idleTimer = setTimeout(idleTick, 1000 / idleFps);

  /* 店内/店外切换：立面层只在店外立起来，镜头落到预设位；
   * keepCam 时只换立面显隐、镜头不动（等轴/俯视自己落位）。
   * 拖动旋转、滚轮缩放、右键平移、漫游两个视角都照常。 */
  function setView(next, keepCam) {
    view = decor3dViewOf(next);
    if (S) S.view = view;
    facadeGroup.visible = view === 'exterior';
    if (!keepCam) {
      var preset = decor3dViewCamOf(view, plan);
      cam.theta = preset.theta; cam.phi = preset.phi;
      cam.radius = preset.radius;
      cam.tx = preset.tx; cam.tz = preset.tz; cam.ty = preset.ty;
    }
    applyCam();
    positionSelbar();
    requestRender();
    if (hooks.onViewChange) hooks.onViewChange(view);
    return view;
  }

  return {
    rebuild: rebuild,
    /* 换墙面地面（可一并换门头招牌）：只重建房间这一层，家具
     * 与人不动；旧房间的几何、材质与贴图当场放掉，反复切换
     * 不攒着占地方。招牌亮度按当前时段重新落上。 */
    setStyle: function (style, sign) {
      S.style = decor3dStyleOf(style);
      if (sign !== undefined) S.sign = decor3dSignOf(sign);
      var oldRoom = room;
      room = tryBuildRoom() || fallbackRoom();
      scene.add(room);
      if (oldRoom) { scene.remove(oldRoom); disposeObj(oldRoom); }
      /* 立面配色与招牌带跟着墙面风格、门头招牌一起换 */
      buildExterior();
      applyMoodMaterials();
      requestRender();
    },
    /* 只换门头招牌：同样只重建房间这一层即时预览。 */
    setSign: function (sign) {
      S.sign = decor3dSignOf(sign);
      var oldRoom = room;
      room = tryBuildRoom() || fallbackRoom();
      scene.add(room);
      if (oldRoom) { scene.remove(oldRoom); disposeObj(oldRoom); }
      buildExterior();
      applyMoodMaterials();
      requestRender();
    },
    /* 换时段氛围：只换光影与店里人气样子，见 applyMood。 */
    setMood: function (id) { return applyMood(id); },
    moodOf: function () { return decor3dMoodOf(mood.id); },
    /* 营业高峰开关：打开按高峰样子上人并立起叫号屏，关掉
     * 回到平常时段；摆法、造价、经营数值一概不动。 */
    setPeak: function (on) {
      S.peak = !!on;
      buildPeople();
      buildDetails();
      /* 高峰时门口等位的人照真实等位人数站，关掉回平常人气 */
      buildExterior();
      applyMoodMaterials();
      requestRender();
      return scenePeak();
    },
    peakOf: function () { return scenePeak(); },
    /* 店内/店外切换：见 setView，摆法与经营数值都不动 */
    setView: function (next) { return setView(next); },
    viewOf: function () { return view; },
    makeThumbs: makeThumbs,
    refreshSelection: refreshSelection,
    updateGhost: updateGhost,
    positionSelbar: positionSelbar,
    viewIso: function () {
      setView('interior', true);
      cam.theta = 0.62; cam.phi = 0.92; cam.radius = camRadius;
      cam.tx = 0; cam.tz = 0.4; cam.ty = 0;
      applyCam(); requestRender();
    },
    viewTop: function () {
      setView('interior', true);
      cam.theta = 0; cam.phi = 0.14; cam.radius = camRadius + 1;
      cam.tx = 0; cam.tz = 0; cam.ty = 0;
      applyCam(); requestRender();
    },
    setHeat: function (on) {
      heatGroup.visible = !!on;
      if (on) buildHeat();
      requestRender();
    },
    setRoam: function (on) { if (on) requestRender(); },
    dispose: function () {
      disposed = true;
      S.roam = false;
      if (rafId != null) cancelAnimationFrame(rafId);
      rafId = null;
      if (idleTimer != null) { clearTimeout(idleTimer); idleTimer = null; }
      safeDispose(function () { if (thumbCleanup) thumbCleanup(); });
      if (thumbTimer != null) { clearTimeout(thumbTimer); thumbTimer = null; }
      if (ro) safeDispose(function () { ro.disconnect(); });
      window.removeEventListener('resize', resize);
      safeDispose(function () { clearGroup(furniture); });
      safeDispose(function () { clearGroup(peopleGroup); });
      peopleAnim = [];
      while (pendantLights.children.length) pendantLights.remove(pendantLights.children[0]);
      safeDispose(function () { clearGroup(heatGroup); });
      safeDispose(function () { clearGroup(detailGroup); });
      safeDispose(function () { clearGroup(exteriorGroup); });
      safeDispose(function () { clearGroup(facadeGroup); });
      detailAnim = null;
      if (selBox) { scene.remove(selBox); safeDispose(function () { disposeObj(selBox); }); selBox = null; }
      if (ghost) { scene.remove(ghost); safeDispose(function () { disposeObj(ghost); }); ghost = null; }
      safeDispose(function () { disposeObj(room); });
      safeDispose(function () { disposeObj(grid); });
      /* 表面纹理的画布缓存也一并放掉，下次打开再现画。 */
      if (typeof Decor3DModels !== 'undefined' && Decor3DModels.clearTextureCache) {
        safeDispose(function () { Decor3DModels.clearTextureCache(); });
      }
      /* 灯光的阴影贴图与画布上下文一并放掉（v2.93 A11）：
       * 反复进出装修不攒着占地方，关了就真停。 */
      if (sun.shadow && sun.shadow.map) {
        safeDispose(function () { sun.shadow.map.dispose(); });
        sun.shadow.map = null;
      }
      if (envTex) {
        scene.environment = null;
        safeDispose(function () { envTex.dispose(); });
        envTex = null;
      }
      safeDispose(function () { renderer.dispose(); });
      safeDispose(function () { if (renderer.forceContextLoss) renderer.forceContextLoss(); });
      if (el.parentNode) el.parentNode.removeChild(el);
    },
  };
}

DECOR3D_READY = true;

/* ================= 公司总部 3D 自由装修（v3.06） =================
 * 老板亲手摆总部：接待前台、开放办公区、会议室、老板办公室、
 * 培训室、茶水休息区、档案机房照真实总部逻辑分区，总部有多大
 * 由在册总部员工人数定（工位需求随部门人数走）。状态挂
 * GAME.state.hqDecor，随档走、各存档独立；没应用过的总部没有
 * 这个字段，总部舒适系数恒 1，开局数字与旧档一模一样。
 * 现有办公室本就是装好的：第一次应用只收比开局摆法多花的差额，
 * 照开局摆法应用一分钱不收；之后与门店装修同一口径——只收
 * 「整套造价 − 上次已付造价」的差额，摆便宜了不退钱，超预算
 * 限额或现金不足整笔拒绝、零副作用。钱只走
 * GAME.mut.money.spend 一个出口。摆法模板存
 * GAME.state.hqDecorTemplates，随档走。
 * 因果接口（供员工满意度/招聘/客户印象接）：hqDecorFactor()
 * 只读派生、未应用恒 1、封顶 0.96–1.06；hqDecorReport() 给
 * 明细。界面文案只写总部里发生的事，不写实现口径。 */
var HQDECOR_READY = false;
var HQDECOR_PARAMS = {
  /* 面积：1 格约 3㎡（含走道与分区），预算限额随面积走。 */
  sqmPerCell: 3, budgetBase: 420000, budgetPerSqm: 620, budgetRound: 10000,
  flowOccStart: 0.42, flowOccPow: 1.2, flowOccK: 70,
  flowReachK: 55, flowNarrowK: 25, flowDoorOne: 8, flowDoorBoth: 18,
  comfortBase: 3, comfortSpan: 2, comfortScale: 6,
  factorMin: 0.96, factorMax: 1.06,
  factorComfortK: 0.05, factorFlowK: 0.0012,
  factorCoverK: 0.05, factorMeetK: 0.02,
  templateCap: 12, peopleMax: 44,
};
/* 家具库：cat 五类 work 工位办公 / meet 会议培训 / receive 接待
 * 休闲 / storage 收纳设备 / green 绿植灯光墙面。seats 为工位数，
 * meet 为会议培训可坐人数，comfort 为舒适加分。 */
var HQDECOR_CATALOG = [
  { id: 'hqDesk4', cat: 'work', name: '四人工位组', price: 12800, seats: 4, meet: 0, w: 2, d: 1, comfort: 0.10, desc: '四个人面对面坐，部门里挨着商量事' },
  { id: 'hqDesk2', cat: 'work', name: '双人工位', price: 6800, seats: 2, meet: 0, w: 1, d: 1, comfort: 0.05, desc: '靠窗或靠墙补两个位置' },
  { id: 'hqDeskExec', cat: 'work', name: '主管办公桌', price: 9800, seats: 1, meet: 0, w: 2, d: 1, comfort: 0.12, desc: '部门负责人坐，桌边能站两个人汇报' },
  { id: 'hqBossDesk', cat: 'work', name: '老板大班台', price: 38600, seats: 1, meet: 0, w: 3, d: 2, comfort: 0.30, desc: '原木大台面，签文件、见客人都在这里' },
  { id: 'hqMeetTable', cat: 'meet', name: '十人会议桌', price: 26800, seats: 0, meet: 10, w: 4, d: 2, comfort: 0.22, desc: '部门例会、跨部门对齐都在这张桌上' },
  { id: 'hqMeetSmall', cat: 'meet', name: '六人洽谈桌', price: 14600, seats: 0, meet: 6, w: 3, d: 1, comfort: 0.14, desc: '小范围碰头、面试候选人正好' },
  { id: 'hqTrainTable', cat: 'meet', name: '培训课桌组', price: 11800, seats: 0, meet: 8, w: 3, d: 2, comfort: 0.12, desc: '新人培训、店长轮训一排排坐' },
  { id: 'hqScreen', cat: 'meet', name: '会议投影屏', price: 18900, seats: 0, meet: 0, w: 3, d: 1, comfort: 0.16, desc: '经营数据投上墙，开会看着同一张表' },
  { id: 'hqCommandScreen', cat: 'meet', name: '指挥大屏', price: 42000, seats: 0, meet: 0, w: 4, d: 1, comfort: 0.28, desc: '各家门店的经营情况投上大屏，值班同事盯着调度' },
  { id: 'hqWhiteboard', cat: 'meet', name: '书写白板', price: 3600, seats: 0, meet: 0, w: 2, d: 1, comfort: 0.06, desc: '排期和分工写在上面，谁路过都看得见' },
  { id: 'hqFrontDesk', cat: 'receive', name: '接待前台', price: 22800, seats: 0, meet: 0, w: 4, d: 1, comfort: 0.20, desc: '访客进门先在这里登记、等候引领' },
  { id: 'hqBrandWall', cat: 'receive', name: '品牌形象墙', price: 19800, seats: 0, meet: 0, w: 4, d: 1, comfort: 0.24, desc: '墨绿底黄铜字，客人进门第一眼看见行无疆' },
  { id: 'hqSofa', cat: 'receive', name: '会客沙发组', price: 16800, seats: 0, meet: 3, w: 3, d: 1, comfort: 0.20, desc: '等候的客人、谈合作的伙伴坐这里' },
  { id: 'hqRoundTable', cat: 'receive', name: '茶水圆桌', price: 5200, seats: 0, meet: 4, w: 2, d: 2, comfort: 0.10, desc: '午休拼饭、下午茶围一桌' },
  { id: 'hqTeaBar', cat: 'receive', name: '茶水吧台', price: 15600, seats: 0, meet: 0, w: 3, d: 1, comfort: 0.18, desc: '咖啡机、茶包、冰箱一字排开' },
  { id: 'hqLoungeChair', cat: 'receive', name: '休息躺椅', price: 4200, seats: 0, meet: 1, w: 1, d: 1, comfort: 0.09, desc: '午休眯一会儿，下午接着干' },
  { id: 'hqPhoneBooth', cat: 'receive', name: '电话亭', price: 8900, seats: 0, meet: 1, w: 1, d: 1, comfort: 0.08, desc: '打重要电话不吵着工区' },
  { id: 'hqFileCabinet', cat: 'storage', name: '档案文件柜', price: 4600, seats: 0, meet: 0, w: 2, d: 1, comfort: 0.03, desc: '合同、证照、审计底稿分柜存' },
  { id: 'hqBookshelf', cat: 'storage', name: '资料书架', price: 5800, seats: 0, meet: 0, w: 2, d: 1, comfort: 0.08, desc: '行业报告、培训教材随手取' },
  { id: 'hqServerRack', cat: 'storage', name: '机房服务器柜', price: 32400, seats: 0, meet: 0, w: 1, d: 1, comfort: 0.02, desc: '收银、会员、供应链的账都在这里跑' },
  { id: 'hqPrinter', cat: 'storage', name: '打印复印区', price: 9200, seats: 0, meet: 0, w: 2, d: 1, comfort: 0.04, desc: '报表、合同打印装订一处办完' },
  { id: 'hqPlant', cat: 'green', name: '绿植盆栽', price: 1200, seats: 0, meet: 0, w: 1, d: 1, comfort: 0.07, desc: '工区边上一抹绿，眼睛歇一歇' },
  { id: 'hqPlantWall', cat: 'green', name: '绿植墙', price: 13600, seats: 0, meet: 0, w: 3, d: 1, comfort: 0.22, desc: '整面绿墙隔开工区与走道' },
  { id: 'hqPendant', cat: 'green', name: '黄铜吊灯组', price: 6400, seats: 0, meet: 0, w: 2, d: 1, comfort: 0.11, desc: '暖光落在桌面上，晚上加班不刺眼' },
  { id: 'hqArtWall', cat: 'green', name: '门店照片墙', price: 7600, seats: 0, meet: 0, w: 3, d: 1, comfort: 0.13, desc: '各家门店开业的照片一排排挂着' },
];
var HQDECOR_CATS = [
  { id: 'work', name: '工位办公' },
  { id: 'meet', name: '会议培训' },
  { id: 'receive', name: '接待休闲' },
  { id: 'storage', name: '收纳设备' },
  { id: 'green', name: '绿植灯光' },
];
var _hqById = Object.create(null);
HQDECOR_CATALOG.forEach(function (c) { _hqById[c.id] = c; });
var _hqUidSeq = 0;
function _hqNewUid(items) {
  var taken = Object.create(null);
  (items || []).forEach(function (it) { if (it && it.uid != null) taken[String(it.uid)] = true; });
  var uid;
  do { _hqUidSeq += 1; uid = 'hq_' + Date.now().toString(36) + '_' + _hqUidSeq; } while (taken[uid]);
  return uid;
}
function _hqCloneItems(items) {
  return (items || []).map(function (it) {
    if (!it || typeof it !== 'object') return it;
    return { uid: it.uid, id: it.id, x: it.x, z: it.z, rot: it.rot || 0 };
  });
}
/* uid 归一：缺失/超长/重复的都换新，旋转拆除只动一件（v3.09 深查）。 */
function _hqFixUids(items) {
  var seen = Object.create(null);
  (items || []).forEach(function (it) {
    if (!it || typeof it !== 'object') return;
    var ok = (typeof it.uid === 'string' && it.uid.length > 0 &&
      it.uid.length <= 64) ||
      (typeof it.uid === 'number' && isFinite(it.uid));
    if (!ok || seen[String(it.uid)]) it.uid = _hqNewUid(items);
    seen[String(it.uid)] = true;
  });
  return items;
}
function _hqFoot(item) {
  var c = item && _hqById[item.id];
  if (!c) return null;
  var rot = ((item.rot || 0) % 360 + 360) % 360;
  return (rot === 90 || rot === 270) ? { w: c.d, d: c.w } : { w: c.w, d: c.d };
}
/* 在册总部员工：花名册建好了按花名册数（离职的不占工位），
 * 还没建就按各中心编制数。部门人数同样读真数。 */
function hqDecorStaff() {
  var byDept = Object.create(null), total = 0, source = '编制';
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.state &&
      GAME.state.employees) ? GAME.state.employees.list : null;
    if (Array.isArray(list) && list.length) {
      list.forEach(function (e) {
        if (!e || e.status === '离职' || e.status === '已离职') return;
        total += 1;
        if (e.dept) byDept[e.dept] = (byDept[e.dept] || 0) + 1;
      });
      if (total > 0) source = '花名册';
    }
  } catch (e) {}
  if (!total) {
    try {
      var depts = (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) ? DEPTS : [];
      depts.forEach(function (d) {
        var hc = Math.max(0, Math.floor(_d3Num(d && d.hc, 0)));
        total += hc;
        if (d && d.id) byDept[d.id] = hc;
      });
    } catch (e2) {}
  }
  if (!(total > 0)) total = 60;
  return { total: total, byDept: byDept, source: source };
}
/* 总部平面：人数越多楼面越大。分区照真实总部排：后排左老板
 * 办公室、右会议与培训，中间开放办公区，前排接待与品牌墙，
 * 两侧茶水休息与档案机房。门在前排正中。 */
function hqDecorPlanOf() {
  var staff = hqDecorStaff();
  var need = staff.total;
  var cols, rows, tierName;
  if (need <= 100) { cols = 20; rows = 13; tierName = '紧凑总部'; }
  else if (need <= 170) { cols = 24; rows = 15; tierName = '标准总部'; }
  else if (need <= 270) { cols = 28; rows = 17; tierName = '宽敞总部'; }
  else { cols = 32; rows = 19; tierName = '集团总部'; }
  var area = Math.round(cols * rows * HQDECOR_PARAMS.sqmPerCell);
  var plan = {
    isHqPlan: true, cols: cols, rows: rows, area: area,
    tierName: tierName, staffNeed: need, staffSource: staff.source,
    byDept: staff.byDept,
    doorX: [cols / 2 - 1, cols / 2], doorZ: rows - 1,
    budgetLimit: Math.round((HQDECOR_PARAMS.budgetBase +
      area * HQDECOR_PARAMS.budgetPerSqm) / HQDECOR_PARAMS.budgetRound) *
      HQDECOR_PARAMS.budgetRound,
  };
  plan.zones = [
    { id: 'boss', name: '老板办公室', x: 0, z: 0, w: 7, d: 4,
      desc: '靠里最安静，签文件、见重要客人' },
    { id: 'command', name: '指挥大屏区', x: cols - 9, z: 0, w: 9, d: 2,
      desc: '数据墙盯着各家门店，调度同事坐在屏前' },
    { id: 'meeting', name: '会议室', x: cols - 9, z: 2, w: 9, d: 2,
      desc: '大会议桌配白板，例会与汇报都在这里' },
    { id: 'training', name: '培训室', x: cols - 9, z: 4, w: 9, d: 4,
      desc: '新人培训、店长轮训一排排坐' },
    { id: 'open', name: '开放办公区', x: 0, z: 4, w: cols - 9, d: rows - 7,
      desc: '各中心工区挨着排，跨部门喊一声就到' },
    { id: 'tea', name: '茶水休息区', x: 0, z: rows - 3, w: 8, d: 3,
      desc: '咖啡茶水、午休拼饭都在这一角' },
    { id: 'archive', name: '档案与机房', x: cols - 8, z: rows - 3, w: 8, d: 3,
      desc: '合同证照入柜，服务器单独一排' },
    { id: 'reception', name: '接待前台', x: cols / 2 - 5, z: rows - 3, w: 10, d: 3,
      desc: '访客进门先登记，品牌墙正对大门' },
  ];
  return plan;
}
function hqDecorValidate(items, plan) {
  plan = (plan && plan.isHqPlan) ? plan : hqDecorPlanOf();
  if (!Array.isArray(items)) return { ok: false, reason: '这套摆法读不出来，请重新摆一遍再应用。' };
  if (items.length > plan.cols * plan.rows) {
    return { ok: false, reason: '总部里摆不下这么多件，先撤掉一些再应用。' };
  }
  var occ = Object.create(null);
  for (var i = 0; i < items.length; i++) {
    var it = items[i], c = it && _hqById[it.id];
    if (!c) return { ok: false, reason: '有一件家具认不出来，请撤掉它再应用。' };
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) {
      return { ok: false, reason: '「' + c.name + '」的朝向不对，旋转摆正了再应用。' };
    }
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z) {
      return { ok: false, reason: '「' + c.name + '」没落在地面格子上，挪正了再应用。' };
    }
    var f = _hqFoot(it);
    if (it.x < 0 || it.z < 0 || it.x + f.w > plan.cols || it.z + f.d > plan.rows) {
      return { ok: false, reason: '「' + c.name + '」摆到总部外面去了，挪回来再应用。' };
    }
    for (var dz = 0; dz < f.d; dz++) {
      for (var dx = 0; dx < f.w; dx++) {
        var k = (it.x + dx) + ',' + (it.z + dz);
        if (occ[k]) return { ok: false, reason: '「' + c.name + '」和别的家具叠在一起了，挪开再应用。' };
        occ[k] = true;
      }
    }
  }
  return { ok: true };
}
/* 开局摆法：照分区摆满，工位数够在册员工坐，会议培训容量
 * 够开大会。照这套应用不花钱（现有办公室本就是装好的）。 */
function hqDecorDefaultLayout(plan) {
  plan = (plan && plan.isHqPlan) ? plan : hqDecorPlanOf();
  var cols = plan.cols, rows = plan.rows;
  var items = [], occ = Object.create(null);
  function put(id, x, z, rot) {
    var c = _hqById[id];
    if (!c) return false;
    var it = { uid: 'hqdef_' + items.length, id: id, x: x, z: z, rot: rot || 0 };
    var f = _hqFoot(it);
    if (x < 0 || z < 0 || x + f.w > cols || z + f.d > rows) return false;
    for (var dz = 0; dz < f.d; dz++) for (var dx = 0; dx < f.w; dx++) {
      if (occ[(x + dx) + ',' + (z + dz)]) return false;
    }
    for (var dz2 = 0; dz2 < f.d; dz2++) for (var dx2 = 0; dx2 < f.w; dx2++) {
      occ[(x + dx2) + ',' + (z + dz2)] = true;
    }
    items.push(it);
    return true;
  }
  /* 老板办公室（左后） */
  put('hqBossDesk', 1, 0); put('hqSofa', 1, 2); put('hqFileCabinet', 5, 0);
  put('hqPlant', 6, 2); put('hqBookshelf', 4, 3);
  /* 指挥大屏区（右后单独成区）：数据墙贴后墙，屏前一排
   * 调度席位；会议桌退到区后，例会先看各店情况再开。 */
  put('hqCommandScreen', cols - 8, 0); put('hqMeetTable', cols - 8, 2);
  put('hqWhiteboard', cols - 3, 1, 90); put('hqPlant', cols - 1, 0);
  put('hqPendant', cols - 7, 1); /* 吊灯正悬在调度席位上方 */
  /* 培训室（右中） */
  put('hqTrainTable', cols - 8, 4); put('hqTrainTable', cols - 4, 4);
  put('hqScreen', cols - 8, 6); put('hqWhiteboard', cols - 2, 6, 90);
  /* 接待前台与品牌墙（前排正中，门两格留空） */
  put('hqBrandWall', cols / 2 - 6, rows - 3);
  put('hqFrontDesk', cols / 2 + 2, rows - 3);
  put('hqSofa', cols / 2 - 6, rows - 2);
  /* 前台边上不摆盆栽挡路：档案区的打印复印区要落得下，
   * 访客从大门到前台这一段也走得开。 */
  /* 茶水休息区（左前） */
  put('hqTeaBar', 0, rows - 3); put('hqRoundTable', 4, rows - 3);
  put('hqLoungeChair', 0, rows - 2); put('hqLoungeChair', 1, rows - 2);
  put('hqPlant', 7, rows - 2);
  /* 档案与机房（右前） */
  put('hqFileCabinet', cols - 8, rows - 3);
  put('hqFileCabinet', cols - 6, rows - 3);
  put('hqServerRack', cols - 3, rows - 3);
  put('hqServerRack', cols - 2, rows - 3);
  put('hqPrinter', cols - 8, rows - 2);
  put('hqBookshelf', cols - 5, rows - 2);
  /* 开放办公区（v3.07 密度修正）：四人工位组三组一簇、簇间
   * 留一条横走道，排间留走道，员工去会议室/茶水区/前台有
   * 路可走，不再一整排堵满；靠窗与右区空地补工位，把工位
   * 摊开摆。主管桌靠后排，后排双人工位分两簇、簇间留道。
   * 后墙挂门店照片墙，不再整面绿植墙压着工区。工位
   * 先摆够在册员工再收尾，实在摆不下才往走道里密补。 */
  var seats = 1; /* 老板大班台 */
  var openRight = cols - 10;
  var z0 = 4, z1 = rows - 5;
  put('hqDeskExec', 8, 0); put('hqDeskExec', 10, 0); seats += 2;
  put('hqArtWall', 12, 0);
  if (cols >= 28) put('hqPlant', 15, 0); /* 后墙空档靠墙一盆，不压工区 */
  put('hqPhoneBooth', cols - 10, 4); put('hqPhoneBooth', cols - 10, 5);
  for (var z = z0; z <= z1 && seats < plan.staffNeed; z += 2) {
    var cluster = 0;
    for (var x = 1; x + 1 <= openRight && seats < plan.staffNeed; x += 2) {
      if (put('hqDesk4', x, z)) { seats += 4; cluster += 1; }
      /* 簇间横走道；紧凑总部楼面小，工位先够坐不留簇间道 */
      if (cluster >= 3 && cols >= 24) { cluster = 0; x += 1; }
    }
  }
  /* 右区培训室下方的空地补两组工位，挨着洽谈角办公 */
  if (cols >= 24) {
    for (var zr = 8; zr <= Math.min(z1, 10) && seats < plan.staffNeed; zr += 2) {
      for (var xr = cols - 8; xr + 1 <= cols - 3 && seats < plan.staffNeed; xr += 3) {
        if (put('hqDesk4', xr, zr)) seats += 4;
      }
    }
  }
  /* 后排双人工位分成两簇、簇间留一条竖走道通到工区，
   * 不连成一堵桌墙，也不摆成错格把空地围成死角；
   * 靠窗补一个专注工位。 */
  var desk2Spots = [];
  for (var bx = 8; bx <= openRight; bx++) {
    if (bx !== 13) desk2Spots.push([bx, 1]);
  }
  for (var bx2 = 8; bx2 <= openRight - 1; bx2++) {
    if (bx2 !== 13) desk2Spots.push([bx2, 2]);
  }
  desk2Spots.push([0, 8], [0, 10], [0, 6], [0, 12]);
  for (var di = 0; di < desk2Spots.length && seats < plan.staffNeed; di++) {
    if (put('hqDesk2', desk2Spots[di][0], desk2Spots[di][1])) seats += 2;
  }
  /* 右中洽谈角：小会议桌、会客沙发与绿植墙挨着培训室 */
  put('hqMeetSmall', cols - 8, 9);
  put('hqMeetSmall', cols - 4, 9);
  put('hqSofa', cols - 8, 11);
  put('hqPlantWall', cols - 4, 11);
  put('hqBookshelf', cols - 8, 12);
  put('hqPlant', cols - 5, 12);
  put('hqPhoneBooth', cols - 1, 12);
  put('hqRoundTable', cols - 3, 12);
  /* 绿植点缀边角就够：靠窗一盆，左前走道留空给人走 */
  put('hqPlant', 0, 4);
  put('hqPendant', Math.floor(cols / 2) - 4, 5);
  put('hqArtWall', 8, 3);
  /* 人多楼面紧时才密补：先填工区空位，再填后排空位，
   * 工位够坐优先于疏朗。 */
  for (var zf = z0; zf <= z1 && seats < plan.staffNeed; zf += 2) {
    for (var xf = 1; xf + 1 <= openRight && seats < plan.staffNeed; xf += 2) {
      if (put('hqDesk4', xf, zf)) seats += 4;
    }
  }
  for (var z2 = 1; z2 <= 3 && seats < plan.staffNeed; z2++) {
    for (var x2 = 8; x2 <= openRight && seats < plan.staffNeed; x2++) {
      if (put('hqDesk2', x2, z2)) seats += 2;
    }
  }
  /* 还不够坐就往右区与走道边补，人数实在太多时先保工位 */
  if (cols >= 24) {
    for (var zr2 = 12; zr2 <= z1 && seats < plan.staffNeed; zr2 += 2) {
      for (var xr2 = cols - 8; xr2 + 1 <= cols - 3 && seats < plan.staffNeed; xr2 += 3) {
        if (put('hqDesk4', xr2, zr2)) seats += 4;
      }
    }
  }
  return items;
}
var _hqDefaultCache = { key: '', metrics: null, items: null };
function _hqDefaultOf(plan) {
  var key = plan.cols + 'x' + plan.rows + ':' + plan.staffNeed;
  if (_hqDefaultCache.key !== key) {
    var items = hqDecorDefaultLayout(plan);
    _hqDefaultCache = { key: key, items: items, metrics: null };
    _hqDefaultCache.metrics = hqDecorMetrics(items, plan);
  }
  return _hqDefaultCache;
}
function hqDecorMetrics(items, plan) {
  plan = (plan && plan.isHqPlan) ? plan : hqDecorPlanOf();
  var P = HQDECOR_PARAMS;
  var list = Array.isArray(items) ? items : [];
  var cost = 0, seats = 0, meet = 0, comfortSum = 0;
  var occ = [], x, z, i;
  for (z = 0; z < plan.rows; z++) { occ.push([]); for (x = 0; x < plan.cols; x++) occ[z].push(false); }
  var occCells = 0;
  for (i = 0; i < list.length && i < 1000; i++) {
    var it = list[i], c = it && _hqById[it.id];
    if (!c) continue;
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) continue;
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z) continue;
    var f = _hqFoot(it);
    if (it.x < 0 || it.z < 0 || it.x + f.w > plan.cols || it.z + f.d > plan.rows) continue;
    var overlaps = false;
    for (var oz = 0; oz < f.d && !overlaps; oz++) {
      for (var ox = 0; ox < f.w; ox++) if (occ[it.z + oz][it.x + ox]) { overlaps = true; break; }
    }
    if (overlaps) continue;
    cost += c.price; seats += c.seats; meet += c.meet; comfortSum += c.comfort;
    for (var dz = 0; dz < f.d; dz++) for (var dx = 0; dx < f.w; dx++) {
      if (!occ[it.z + dz][it.x + dx]) { occ[it.z + dz][it.x + dx] = true; occCells += 1; }
    }
  }
  var totalCells = plan.cols * plan.rows;
  var freeCells = totalCells - occCells;
  var occRate = occCells / totalCells;
  var doorBlocked = (occ[plan.doorZ][plan.doorX[0]] ? 1 : 0) +
    (occ[plan.doorZ][plan.doorX[1]] ? 1 : 0);
  var seen = [], queue = [];
  for (z = 0; z < plan.rows; z++) { seen.push([]); for (x = 0; x < plan.cols; x++) seen[z].push(false); }
  function seed(sx, sz) {
    if (sx >= 0 && sx < plan.cols && sz >= 0 && sz < plan.rows &&
        !occ[sz][sx] && !seen[sz][sx]) { seen[sz][sx] = true; queue.push([sx, sz]); }
  }
  seed(plan.doorX[0], plan.doorZ); seed(plan.doorX[1], plan.doorZ);
  if (!queue.length) { for (x = 0; x < plan.cols; x++) seed(x, plan.doorZ); }
  var reached = 0;
  while (queue.length) {
    var cur = queue.shift();
    reached += 1;
    seed(cur[0] + 1, cur[1]); seed(cur[0] - 1, cur[1]);
    seed(cur[0], cur[1] + 1); seed(cur[0], cur[1] - 1);
  }
  var reachFrac = freeCells > 0 ? reached / freeCells : 0;
  var narrow = 0;
  for (z = 0; z < plan.rows; z++) for (x = 0; x < plan.cols; x++) {
    if (occ[z][x]) continue;
    var blocked = 0;
    if (x + 1 < plan.cols && occ[z][x + 1]) blocked += 1;
    if (x - 1 >= 0 && occ[z][x - 1]) blocked += 1;
    if (z + 1 < plan.rows && occ[z + 1][x]) blocked += 1;
    if (z - 1 >= 0 && occ[z - 1][x]) blocked += 1;
    if (blocked >= 3) narrow += 1;
  }
  var narrowFrac = freeCells > 0 ? narrow / freeCells : 1;
  var flow = freeCells === 0 ? 4 : Math.round(_d3Clamp(
    100 - Math.pow(Math.max(0, occRate - P.flowOccStart), P.flowOccPow) * P.flowOccK
      - (1 - reachFrac) * P.flowReachK - narrowFrac * P.flowNarrowK
      - (doorBlocked === 2 ? P.flowDoorBoth : doorBlocked === 1 ? P.flowDoorOne : 0),
    0, 100));
  var comfort = _d3Clamp(P.comfortBase + P.comfortSpan *
    (1 - Math.exp(-comfortSum / P.comfortScale)), 0, 5);
  var coverage = plan.staffNeed > 0 ? seats / plan.staffNeed : 1;
  return {
    cost: cost, seats: seats, staffNeed: plan.staffNeed,
    coverage: _d3R4(coverage), meetCap: meet,
    flow: flow, comfort: _d3R2(comfort),
    budgetLimit: plan.budgetLimit, area: plan.area,
    cols: plan.cols, rows: plan.rows, tierName: plan.tierName,
    zones: plan.zones,
  };
}
function _hqState(create) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
    if (!GAME.state.hqDecor && create) GAME.state.hqDecor = null;
    return GAME.state.hqDecor || null;
  } catch (e) { return null; }
}
/* 懒种子清洗：没应用过就不写字段；有则逐件洗坏数据，
 * 已付造价与测算按清洗后的摆法对齐，不凭空造钱。 */
function hqDecorEnsure() {
  var d = _hqState(false);
  if (!d) return null;
  var plan = hqDecorPlanOf();
  if (typeof d !== 'object' || Array.isArray(d) || !Array.isArray(d.items)) {
    try { delete GAME.state.hqDecor; } catch (e) {}
    return null;
  }
  var clean = [], uids = Object.create(null);
  for (var i = 0; i < d.items.length && i < 2000 &&
       clean.length < plan.cols * plan.rows; i++) {
    var it = d.items[i];
    if (!it || typeof it !== 'object' || !_hqById[it.id]) continue;
    var rot = (it.rot === 90 || it.rot === 180 || it.rot === 270) ? it.rot : 0;
    var uidOk = (typeof it.uid === 'string' && it.uid.length <= 64) ||
      (typeof it.uid === 'number' && isFinite(it.uid));
    var cand = {
      uid: (uidOk && !uids[String(it.uid)]) ? it.uid : _hqNewUid(clean),
      id: it.id, x: Math.floor(_d3Num(it.x, -99)),
      z: Math.floor(_d3Num(it.z, -99)), rot: rot,
    };
    if (!hqDecorValidate(clean.concat([cand]), plan).ok) continue;
    uids[String(cand.uid)] = true;
    clean.push(cand);
  }
  var metrics = hqDecorMetrics(clean, plan);
  var appliedCost = _d3Num(d.appliedCost, NaN);
  Object.keys(d).forEach(function (k) {
    if (k !== 'items' && k !== 'appliedCost' && k !== 'metrics' &&
        k !== 'appliedDay') delete d[k];
  });
  d.items = clean;
  d.appliedCost = (isFinite(appliedCost) && appliedCost >= 0)
    ? Math.min(Math.round(appliedCost), Math.max(metrics.cost, metrics.budgetLimit))
    : metrics.cost;
  d.metrics = {
    cost: metrics.cost, seats: metrics.seats, staffNeed: metrics.staffNeed,
    coverage: metrics.coverage, meetCap: metrics.meetCap, flow: metrics.flow,
    comfort: metrics.comfort, budgetLimit: metrics.budgetLimit,
  };
  d.appliedDay = (typeof d.appliedDay === 'number' && isFinite(d.appliedDay) &&
    d.appliedDay > 0) ? Math.min(Math.floor(d.appliedDay), 36500) : _d3Day();
  return d;
}
var _hqApplyGuard = false;
function hqDecorApply(items) {
  if (_hqApplyGuard) return { ok: false, reason: '总部装修正在应用，等这一笔落定再点。' };
  _hqApplyGuard = true;
  try { return _hqApplyInner(items); } finally { _hqApplyGuard = false; }
}
function _hqApplyInner(items) {
  var plan = hqDecorPlanOf();
  var savedItems = Array.isArray(items) ? _hqCloneItems(items) : items;
  var v = hqDecorValidate(savedItems, plan);
  if (!v.ok) return { ok: false, reason: v.reason };
  var metrics = hqDecorMetrics(savedItems, plan);
  if (metrics.cost > metrics.budgetLimit) {
    return { ok: false, reason: '这套总部装修造价 ' + _d3Money(metrics.cost) +
      '，超过总部 ' + _d3Money(metrics.budgetLimit) +
      ' 的装修预算，先撤掉几件贵的再应用。' };
  }
  /* 已付造价：应用过按上次已付认（整数、封顶预算，坏数按现
   * 摆法对齐）；没应用过按开局摆法造价认，现有办公室不重复
   * 收钱，照开局摆法应用差额为零。 */
  var prev = _hqState(false);
  var prevCost;
  if (prev && typeof prev === 'object' && !Array.isArray(prev)) {
    /* 只有已付造价、没有摆法的条目形状不对，不认这笔已付（v3.09 深查） */
    if (Array.isArray(prev.items) &&
        typeof prev.appliedCost === 'number' && isFinite(prev.appliedCost) &&
        prev.appliedCost >= 0) {
      prevCost = Math.min(Math.round(prev.appliedCost), metrics.budgetLimit);
    } else if (Array.isArray(prev.items)) {
      prevCost = Math.min(hqDecorMetrics(prev.items, plan).cost, metrics.budgetLimit);
    } else prevCost = _hqDefaultOf(plan).metrics.cost;
  } else {
    prevCost = _hqDefaultOf(plan).metrics.cost;
  }
  var charged = Math.max(0, metrics.cost - prevCost);
  if (charged > 0) {
    var cash = _d3CashInfo();
    if (cash.known && cash.cash < charged) {
      return { ok: false, reason: '账上现金只有 ' + _d3Money(cash.cash) +
        '，这次应用要补 ' + _d3Money(charged) + '，还差 ' +
        _d3Money(charged - cash.cash) + '，等现金宽裕些再摆。' };
    }
    var spent = false;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money &&
          typeof GAME.mut.money.spend === 'function') {
        spent = GAME.mut.money.spend(charged, '公司总部装修');
      }
    } catch (e) { spent = false; }
    if (!spent) {
      return { ok: false, reason: '账上现金不够补这次的 ' + _d3Money(charged) +
        '，摆法还没应用，总部照旧办公。' };
    }
  }
  _hqFixUids(savedItems);
  /* 已付造价不回落：改便宜不退款、再摆回来不重复收费（v3.09 深查，
   * 与房产 paidCost 同口径）。 */
  var appliedCost = Math.max(prevCost, metrics.cost);
  var nextState = {
    items: savedItems, appliedCost: appliedCost,
    metrics: {
      cost: metrics.cost, seats: metrics.seats, staffNeed: metrics.staffNeed,
      coverage: metrics.coverage, meetCap: metrics.meetCap,
      flow: metrics.flow, comfort: metrics.comfort,
      budgetLimit: metrics.budgetLimit,
    },
    appliedDay: _d3Day(),
  };
  try {
    GAME.state.hqDecor = nextState;
    if (GAME.state.hqDecor !== nextState) throw new Error('not saved');
  } catch (e2) {
    /* 钱已扣、摆法没落下来：整笔退回，不留半笔账（v3.09 深查） */
    if (charged > 0) {
      try {
        if (GAME.mut && GAME.mut.money &&
            typeof GAME.mut.money.earn === 'function') {
          GAME.mut.money.earn(charged, '总部装修没落定退回');
        }
      } catch (e6) {}
    }
    return { ok: false, reason: '总部摆法没存下来，钱已经退回，请稍后再试。' };
  }
  try { if (typeof feedAdd === 'function') feedAdd('CEO 办公室', '总部',
    '公司总部照新摆法重新布置了，' + metrics.seats + ' 个工位、会议培训能坐 ' +
    metrics.meetCap + ' 人，环境舒适度 ' + metrics.comfort.toFixed(2) +
    (charged > 0 ? '，这次补了 ' + _d3Money(charged) + '。' : '，没再花钱。'), '经营'); } catch (e3) {}
  try { if (GAME && GAME._bump) GAME._bump(); } catch (e4) {}
  try { if (GAME && GAME.emit) GAME.emit('hq', { type: 'hqDecor' }); } catch (e5) {}
  return { ok: true, charged: charged, appliedCost: appliedCost,
    metrics: metrics };
}
/* 因果接口（只读派生）：没应用过恒 1；应用过以开局摆法为
 * 原点，舒适度、动线、工位够不够、会议容量四样合算，
 * 封顶 0.96–1.06。摆法不合法回 1，不改任何状态。 */
function hqDecorReport() {
  var plan = hqDecorPlanOf();
  var base = _hqDefaultOf(plan).metrics;
  var d = _hqState(false);
  var neutral = {
    applied: false, factor: 1, comfort: base.comfort, flow: base.flow,
    seats: base.seats, staffNeed: plan.staffNeed, coverage: base.coverage,
    meetCap: base.meetCap, grade: '开局样子',
  };
  if (!d || typeof d !== 'object' || Array.isArray(d) || !Array.isArray(d.items)) {
    return neutral;
  }
  if (!hqDecorValidate(d.items, plan).ok) return neutral;
  var m = hqDecorMetrics(d.items, plan);
  var P = HQDECOR_PARAMS;
  var meetPer = plan.staffNeed > 0 ? m.meetCap / plan.staffNeed : 0;
  var baseMeetPer = plan.staffNeed > 0 ? base.meetCap / plan.staffNeed : 0;
  var factor = _d3Clamp(
    1 + (m.comfort - base.comfort) * P.factorComfortK
      + (m.flow - base.flow) * P.factorFlowK
      + (_d3Clamp(m.coverage, 0, 1.15) - _d3Clamp(base.coverage, 0, 1.15)) * P.factorCoverK
      + (_d3Clamp(meetPer, 0, 0.5) - _d3Clamp(baseMeetPer, 0, 0.5)) * P.factorMeetK,
    P.factorMin, P.factorMax);
  return {
    applied: true, factor: _d3R4(factor), comfort: m.comfort, flow: m.flow,
    seats: m.seats, staffNeed: plan.staffNeed, coverage: m.coverage,
    meetCap: m.meetCap,
    grade: factor >= 1.03 ? '气派舒适' : factor >= 1.005 ? '宽敞顺手'
      : factor <= 0.985 ? '拥挤局促' : '中规中矩',
  };
}
function hqDecorFactor() { return hqDecorReport().factor; }
/* 部门等级按这个中心当下的办事效率分档：效率是真账，
 * 等级只是把效率读成一眼能看懂的档位，不另造一套数。 */
function hqDecorDeptLevel(eff) {
  var e = _d3Num(eff, 0);
  return e >= 94 ? 4 : e >= 90 ? 3 : e >= 86 ? 2 : 1;
}
/* 总部运营读数（只读，界面底部数据条与右侧部门面板用）：
 * 在岗人数读花名册、编制与月预算读各中心、效率读各中心
 * 当下的办事效率、覆盖门店读门店账、办公加成读总部环境
 * 舒适系数。哪一本账还没接上就回 0，不编数。 */
function hqDecorOpsSummary() {
  var plan = hqDecorPlanOf();
  var depts = [];
  try {
    depts = (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) ? DEPTS : [];
  } catch (e) {}
  var cap = 0, budgetWan = 0, effWeighted = 0, effWeight = 0;
  var rows = depts.map(function (d) {
    var hc = Math.max(0, Math.floor(_d3Num(d && d.hc, 0)));
    var onDuty = (plan.byDept && typeof plan.byDept[d.id] === 'number')
      ? plan.byDept[d.id] : hc;
    var eff = _d3Num(d && d.eff, 0);
    try {
      if (typeof deptEffLive === 'function') eff = _d3Num(deptEffLive(d), eff);
    } catch (e2) {}
    eff = Math.round(_d3Clamp(eff, 0, 100));
    cap += hc;
    budgetWan += Math.max(0, _d3Num(d && d.budget, 0));
    if (hc > 0) { effWeighted += eff * hc; effWeight += hc; }
    return {
      id: d.id, name: d.name, lead: d.lead || '',
      onDuty: onDuty, cap: hc, eff: eff,
      level: hqDecorDeptLevel(eff),
      budgetWan: Math.max(0, _d3Num(d.budget, 0)),
      usedPct: Math.round(_d3Clamp(_d3Num(d.used, 0), 0, 100)),
    };
  });
  var stores = 0, storesGz = 0;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) {
      stores = Math.max(0, Math.floor(_d3Num(GAME.state.stores.total, 0)));
      storesGz = Math.max(0, Math.floor(_d3Num(GAME.state.stores.gz, 0)));
    }
  } catch (e3) {}
  var factor = hqDecorFactor();
  return {
    staff: plan.staffNeed, staffCap: cap,
    fillRate: cap > 0 ? _d3R4(plan.staffNeed / cap) : 0,
    effAvg: effWeight > 0 ? Math.round(effWeighted / effWeight) : 0,
    budgetMonthlyWan: Math.round(budgetWan),
    stores: stores, storesGz: storesGz,
    factor: factor, bonusPct: _d3R2((factor - 1) * 100),
    area: plan.area, tierName: plan.tierName,
    depts: rows,
  };
}
/* 摆法模板：与门店模板分开存，最多 12 套。 */
function _hqTemplates() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state) {
      if (!Array.isArray(GAME.state.hqDecorTemplates)) GAME.state.hqDecorTemplates = [];
      /* 按集团总部最大楼面留模板：人数暂时变少、楼面变小，
       * 旧模板不因读一次就被删（v3.09 深查）；套用时再按
       * 当前楼面验，装不下明说。 */
      var plan = { isHqPlan: true, cols: 32, rows: 19 };
      var raw = GAME.state.hqDecorTemplates, clean = [];
      for (var i = 0; i < raw.length && i < 100 &&
           clean.length < HQDECOR_PARAMS.templateCap; i++) {
        var t = raw[i];
        if (!t || typeof t !== 'object' || !Array.isArray(t.items)) continue;
        if (!hqDecorValidate(t.items, plan).ok) continue;
        var items = _hqFixUids(_hqCloneItems(t.items));
        clean.push({
          name: (typeof t.name === 'string' && t.name.trim())
            ? t.name.trim().slice(0, 24) : ('总部摆法' + (clean.length + 1)),
          items: items,
          savedDay: (typeof t.savedDay === 'number' && isFinite(t.savedDay) &&
            t.savedDay > 0) ? Math.min(Math.floor(t.savedDay), 36500) : _d3Day(),
        });
      }
      GAME.state.hqDecorTemplates = clean;
      return clean;
    }
  } catch (e) {}
  return null;
}
function hqDecorSaveTemplate(name, items) {
  var arr = _hqTemplates();
  if (!arr) return { ok: false, reason: '模板暂时存不了，请稍后再试。' };
  if (arr.length >= HQDECOR_PARAMS.templateCap) {
    return { ok: false, reason: '模板已经存满 ' + HQDECOR_PARAMS.templateCap +
      ' 套，先删掉一套旧的再存。' };
  }
  if (!Array.isArray(items) || !hqDecorValidate(items).ok) {
    return { ok: false, reason: '这套摆法摆不进总部，先摆正了再存模板。' };
  }
  var cloned = _hqFixUids(_hqCloneItems(items));
  var tpl = {
    name: (typeof name === 'string' && name.trim())
      ? name.trim().slice(0, 24) : ('总部摆法' + (arr.length + 1)),
    items: cloned, savedDay: _d3Day(),
  };
  arr.push(tpl);
  return { ok: true, name: tpl.name };
}
function hqDecorApplyTemplate(template) {
  if (!template || typeof template !== 'object' || Array.isArray(template) ||
      !Array.isArray(template.items)) {
    return { ok: false, reason: '这套模板读不出来，请重新存一套再套用。' };
  }
  return hqDecorApply(template.items);
}
/* 总部一天的时段（v3.07，只管样子）：几点钟总部里在忙什么，
 * 决定人聚在哪儿、往哪儿走。开会培训时段人往会议室与培训
 * 室聚，午间茶水区人多，下午各回工位。时段读游戏里的时间，
 * 界面里也能切着看；不进存档、不算经营。 */
var HQDECOR_SHIFTS = [
  { id: 'arrive', name: '上班到岗', min: 510, from: 420, to: 570,
    desc: '大家陆续到岗，前台忙着接待访客，工位上慢慢坐满。',
    caps: { hqMeetTable: 3, hqTrainTable: 3, hqMeetSmall: 2, hqSofa: 3,
      hqRoundTable: 2, hqLoungeChair: 0, hqDesk4: 14, hqDesk2: 4 },
    trips: [['reception', 'open', '到工位开工', 3],
      ['open', 'meeting', '去会议室开晨会', 2],
      ['open', 'tea', '去茶水区倒水', 1],
      ['open', 'reception', '到前台接访客', 1]] },
  { id: 'meeting', name: '上午例会', min: 630, from: 570, to: 690,
    desc: '各中心在会议室对齐今天的事，培训室也坐满了人。',
    caps: { hqMeetTable: 6, hqTrainTable: 8, hqMeetSmall: 3, hqSofa: 2,
      hqRoundTable: 2, hqLoungeChair: 0, hqDesk4: 16, hqDesk2: 4 },
    trips: [['open', 'meeting', '去会议室开会', 3],
      ['open', 'training', '去培训室上课', 2],
      ['open', 'command', '去大屏前盯调度', 1],
      ['meeting', 'open', '开完会回工位', 1],
      ['open', 'tea', '去茶水区倒水', 1]] },
  { id: 'lunch', name: '午间茶水', min: 750, from: 690, to: 810,
    desc: '午间大家去茶水区倒水、拼饭，工位上的人少了。',
    caps: { hqMeetTable: 2, hqTrainTable: 2, hqMeetSmall: 2, hqSofa: 4,
      hqRoundTable: 6, hqLoungeChair: 2, hqDesk4: 10, hqDesk2: 2 },
    trips: [['open', 'tea', '去茶水区吃饭', 3],
      ['tea', 'open', '吃完回工位', 1],
      ['meeting', 'tea', '散会去茶水区', 1],
      ['open', 'reception', '到前台取外卖', 1]] },
  { id: 'focus', name: '下午办公', min: 900, from: 810, to: 990,
    desc: '下午各回工位赶进度，会议室只剩小范围碰头。',
    caps: { hqMeetTable: 3, hqTrainTable: 3, hqMeetSmall: 3, hqSofa: 2,
      hqRoundTable: 2, hqLoungeChair: 1, hqDesk4: 20, hqDesk2: 6 },
    trips: [['open', 'tea', '去茶水区倒水', 2],
      ['open', 'meeting', '去会议室碰头', 1],
      ['tea', 'open', '倒完水回工位', 1],
      ['open', 'reception', '到前台接访客', 1]] },
  { id: 'training', name: '培训分享', min: 1020, from: 990, to: 1080,
    desc: '培训分享开场，新人和店长们往培训室聚。',
    caps: { hqMeetTable: 4, hqTrainTable: 10, hqMeetSmall: 2, hqSofa: 2,
      hqRoundTable: 2, hqLoungeChair: 0, hqDesk4: 12, hqDesk2: 4 },
    trips: [['open', 'training', '去培训室听分享', 3],
      ['open', 'meeting', '去会议室开会', 1],
      ['training', 'open', '听完回工位', 1],
      ['open', 'tea', '去茶水区倒水', 1]] },
  { id: 'evening', name: '傍晚收尾', min: 1140, from: 1080, to: 420,
    desc: '天色晚了，留下的人收尾手头的事，前台送走最后一批访客。',
    caps: { hqMeetTable: 2, hqTrainTable: 2, hqMeetSmall: 1, hqSofa: 2,
      hqRoundTable: 2, hqLoungeChair: 1, hqDesk4: 8, hqDesk2: 2 },
    trips: [['open', 'reception', '到前台送访客', 1],
      ['meeting', 'open', '散会回工位收尾', 1],
      ['open', 'tea', '去茶水区倒水', 1]] },
];
function _hqGameMin() {
  var min = NaN;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) {
      min = GAME.state.time.min;
    }
  } catch (e) {}
  if (typeof min !== 'number' || !isFinite(min)) {
    try { if (typeof gMin === 'number') min = gMin; } catch (e2) {}
  }
  if (typeof min !== 'number' || !isFinite(min)) min = 630;
  return ((Math.floor(min) % 1440) + 1440) % 1440;
}
/* 认一档时段：给分钟数、时段名或带 id/min 的对象都行，
 * 不给就看游戏里现在几点，认不出回上午例会。返回副本，
 * 改它不污染时段表。 */
function hqDecorShiftOf(input) {
  var found = null, i;
  if (typeof input === 'string') {
    for (i = 0; i < HQDECOR_SHIFTS.length; i++) {
      if (HQDECOR_SHIFTS[i].id === input) found = HQDECOR_SHIFTS[i];
    }
  } else if (input && typeof input === 'object' && !Array.isArray(input)) {
    if (typeof input.id === 'string') return hqDecorShiftOf(input.id);
    if (typeof input.min === 'number' && isFinite(input.min)) {
      return hqDecorShiftOf(input.min);
    }
  }
  if (!found) {
    var min = (typeof input === 'number' && isFinite(input))
      ? ((Math.floor(input) % 1440) + 1440) % 1440 : _hqGameMin();
    for (i = 0; i < HQDECOR_SHIFTS.length; i++) {
      var s = HQDECOR_SHIFTS[i];
      var inside = s.from < s.to
        ? (min >= s.from && min < s.to)
        : (min >= s.from || min < s.to);
      if (inside) { found = s; break; }
    }
  }
  if (!found) found = HQDECOR_SHIFTS[1];
  var caps = {};
  Object.keys(found.caps).forEach(function (k) { caps[k] = found.caps[k]; });
  return {
    id: found.id, name: found.name, min: found.min,
    from: found.from, to: found.to, desc: found.desc, caps: caps,
    trips: found.trips.map(function (t) { return t.slice(); }),
  };
}
/* 总部里的人（只管样子，不进存档、不算经营）：工位上办公、
 * 会议室开会、培训室上课、前台接待、茶水区休息，还有沿着
 * 空地在工位、会议室、茶水区、前台之间走动的人——路被
 * 家具堵死就不走，绝不穿过桌子。同一套摆法同一时段每次
 * 算出来一样，人数封顶。 */
function hqDecorPeoplePlan(items, plan, shiftInput) {
  var shift = hqDecorShiftOf(shiftInput);
  plan = (plan && plan.isHqPlan) ? plan : hqDecorPlanOf();
  var list = Array.isArray(items) ? items.slice(0, 600) : [];
  var occ = Object.create(null), valid = [];
  list.forEach(function (it) {
    var c = it && _hqById[it.id];
    if (!c) return;
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) return;
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z) return;
    var f = _hqFoot(it);
    if (it.x < 0 || it.z < 0 || it.x + f.w > plan.cols || it.z + f.d > plan.rows) return;
    for (var oz = 0; oz < f.d; oz++) for (var ox = 0; ox < f.w; ox++) {
      if (occ[(it.x + ox) + ',' + (it.z + oz)]) return;
    }
    valid.push(it);
    for (var dz = 0; dz < f.d; dz++) for (var dx = 0; dx < f.w; dx++) {
      occ[(it.x + dx) + ',' + (it.z + dz)] = true;
    }
  });
  function toWorld(it, lx, lz, lrot) {
    var f = _hqFoot(it);
    var cx = it.x + f.w / 2 - plan.cols / 2;
    var cz = it.z + f.d / 2 - plan.rows / 2;
    var ry = -((it.rot || 0) * Math.PI / 180);
    var cos = Math.cos(ry), sin = Math.sin(ry);
    return {
      x: _d3R4(cx + lx * cos + lz * sin),
      z: _d3R4(cz - lx * sin + lz * cos),
      rotY: _d3R4(ry + (lrot || 0)),
    };
  }
  var people = [];
  function add(it, lx, lz, lrot, pose, activity, activityName, zone) {
    if (people.length >= HQDECOR_PARAMS.peopleMax) return;
    var w = toWorld(it, lx, lz, lrot);
    for (var i = 0; i < people.length; i++) {
      var dx = people[i].x - w.x, dz = people[i].z - w.z;
      if (dx * dx + dz * dz < 0.16) return;
    }
    people.push({
      role: 'staff', duty: zone, pose: pose, x: w.x, z: w.z, rotY: w.rotY,
      variant: _d3HashNum('hq:' + it.id + ':' + it.uid + ':' + people.length) % 24,
      hold: null, activity: activity, activityName: activityName, zone: zone,
    });
  }
  /* 各区门口的空地：走动的人从这里出发、到这里停。家具
   * 旁边没有空地，这个区就不进不出，不硬挤。 */
  var zoneItemIds = {
    open: ['hqDesk4', 'hqDesk2', 'hqDeskExec'],
    command: ['hqCommandScreen'],
    meeting: ['hqMeetTable', 'hqMeetSmall', 'hqScreen'],
    training: ['hqTrainTable'],
    tea: ['hqTeaBar', 'hqRoundTable'],
    reception: ['hqFrontDesk'],
    boss: ['hqBossDesk'],
    archive: ['hqPrinter', 'hqFileCabinet'],
  };
  var anchorCache = Object.create(null);
  function anchorCells(zone) {
    if (anchorCache[zone]) return anchorCache[zone];
    var ids = zoneItemIds[zone] || [], seen = Object.create(null), out = [];
    function offer(x, z) {
      var k = x + ',' + z;
      if (x < 0 || z < 0 || x >= plan.cols || z >= plan.rows) return;
      if (occ[k] || seen[k]) return;
      seen[k] = true;
      out.push([x, z]);
    }
    valid.forEach(function (it) {
      if (ids.indexOf(it.id) < 0) return;
      var f = _hqFoot(it), dx, dz;
      for (dx = 0; dx < f.w; dx++) { offer(it.x + dx, it.z - 1); offer(it.x + dx, it.z + f.d); }
      for (dz = 0; dz < f.d; dz++) { offer(it.x - 1, it.z + dz); offer(it.x + f.w, it.z + dz); }
    });
    if (zone === 'reception') {
      offer(plan.doorX[0], plan.doorZ);
      offer(plan.doorX[1], plan.doorZ);
      offer(plan.doorX[0], plan.doorZ - 1);
      offer(plan.doorX[1], plan.doorZ - 1);
    }
    out.sort(function (a, b) { return (a[1] - b[1]) || (a[0] - b[0]); });
    anchorCache[zone] = out;
    return out;
  }
  /* 沿空地走的人：出发与落点都在家具旁的空地上，中间沿
   * 走得通的空地绕过去；摆法把路堵死了，这趟就不走。 */
  var routeKeys = Object.create(null);
  function addWalkers() {
    shift.trips.forEach(function (trip, ti) {
      var fromZone = trip[0], toZone = trip[1], label = trip[2];
      var count = Math.max(0, Math.min(6, Math.floor(trip[3] || 0)));
      var starts = anchorCells(fromZone), targets = anchorCells(toZone);
      if (!starts.length || !targets.length) return;
      for (var k = 0; k < count; k++) {
        if (people.length >= HQDECOR_PARAMS.peopleMax) return;
        var seed = _d3HashNum('hqwalk:' + shift.id + ':' + ti + ':' + k);
        var route = null;
        for (var attempt = 0; attempt < 10 && attempt < starts.length; attempt++) {
          var start = starts[(seed + attempt * 7) % starts.length];
          var cand = _d3RouteCells(plan, occ, start, targets, 4);
          if (!cand || cand.length < 2) continue;
          var key = cand[0].x + ',' + cand[0].z + '>' +
            cand[cand.length - 1].x + ',' + cand[cand.length - 1].z;
          if (routeKeys[key]) continue;
          routeKeys[key] = true;
          route = cand;
          break;
        }
        if (!route) continue;
        var dx = route[1].x - route[0].x, dz = route[1].z - route[0].z;
        people.push({
          role: 'staff', duty: toZone, pose: 'stand',
          x: route[0].x, z: route[0].z,
          rotY: _d3R4(Math.atan2(dx, dz)),
          variant: seed % 24,
          hold: (k % 3 === 1) ? 'phone' : null,
          activity: 'walking', activityName: label,
          zone: toZone, fromZone: fromZone, route: route,
          speed: _d3R4(0.78 + (seed % 5) * 0.04),
        });
      }
    });
  }
  var deskSeatSpots = {
    hqDesk4: [[-0.5, -0.62, 0], [0.5, -0.62, 0], [-0.5, 0.62, Math.PI], [0.5, 0.62, Math.PI]],
    hqDesk2: [[0, -0.62, 0], [0, 0.62, Math.PI]],
    hqDeskExec: [[0, -0.62, 0]],
    hqBossDesk: [[0, -1.15, 0]],
    hqMeetTable: [[-1.4, -1.15, 0], [0, -1.15, 0], [1.4, -1.15, 0],
      [-1.4, 1.15, Math.PI], [0, 1.15, Math.PI], [1.4, 1.15, Math.PI]],
    hqMeetSmall: [[-0.9, -0.62, 0], [0.9, -0.62, 0], [0, 0.62, Math.PI]],
    hqTrainTable: [[-0.9, 0.62, Math.PI], [0, 0.62, Math.PI], [0.9, 0.62, Math.PI],
      [-0.9, 1.35, Math.PI], [0.9, 1.35, Math.PI]],
    hqSofa: [[-0.8, 0.05, 0], [0.8, 0.05, 0]],
    hqRoundTable: [[-0.75, 0, Math.PI / 2], [0.75, 0, -Math.PI / 2], [0, 0.85, Math.PI]],
    hqLoungeChair: [[0, 0.05, 0]],
  };
  var actOf = {
    hqDesk4: ['working', '工位办公', 'open'], hqDesk2: ['working', '工位办公', 'open'],
    hqDeskExec: ['working', '部门办公', 'open'], hqBossDesk: ['boss', '老板办公', 'boss'],
    hqMeetTable: ['meeting', '会议室开会', 'meeting'],
    hqMeetSmall: ['meeting', '小会议室碰头', 'meeting'],
    hqTrainTable: ['training', '培训上课', 'training'],
    hqSofa: ['waiting', '会客等候', 'reception'],
    hqRoundTable: ['tea', '茶水区休息', 'tea'],
    hqLoungeChair: ['rest', '午休小憩', 'tea'],
  };
  /* 前台接待与茶水吧边站着的人、门口进来的访客 */
  valid.forEach(function (it) {
    if (it.id === 'hqFrontDesk') {
      add(it, -1, -0.85, 0, 'stand', 'reception', '前台接待', 'reception');
      add(it, 0.6, 0.95, Math.PI, 'stand', 'visitor', '访客登记', 'reception');
    } else if (it.id === 'hqTeaBar') {
      add(it, 0.4, 0.9, Math.PI, 'stand', 'tea', '茶水区休息', 'tea');
    } else if (it.id === 'hqPrinter') {
      add(it, 0, 0.9, Math.PI, 'stand', 'printing', '打印报表', 'archive');
    } else if (it.id === 'hqCommandScreen') {
      /* 指挥大屏区屏前三席：调度同事坐着盯数据墙，各看一摊 */
      [-1.2, 0, 1.2].forEach(function (lx) {
        add(it, lx, 1.5, Math.PI, 'sit', 'command', '盯着大屏调度', 'command');
      });
    }
  });
  /* 先上关键岗位（老板、会议、培训、会客），人数随这个
   * 时段在忙什么走；再上沿空地走动的人；最后填工位，
   * 总人数封顶不变。 */
  function fillGroup(id) {
    var spots = deskSeatSpots[id], act = actOf[id];
    var budget = (id in shift.caps) ? shift.caps[id] : 99;
    var used = 0;
    valid.forEach(function (it) {
      if (it.id !== id || used >= budget) return;
      /* 工位不是每个座位都坐满，隔一个坐一个像真上班 */
      spots.forEach(function (s, si) {
        if ((id === 'hqDesk4' || id === 'hqDesk2') &&
            _d3HashNum('hqseat:' + it.uid + ':' + si) % 3 === 0) return;
        if (used >= budget) return;
        var before = people.length;
        add(it, s[0], s[1], s[2], 'sit', act[0], act[1], act[2]);
        if (people.length > before) used += 1;
      });
    });
  }
  ['hqBossDesk', 'hqMeetTable', 'hqTrainTable', 'hqMeetSmall',
    'hqSofa', 'hqRoundTable', 'hqLoungeChair'].forEach(fillGroup);
  addWalkers();
  ['hqDeskExec', 'hqDesk4', 'hqDesk2'].forEach(fillGroup);
  return people.slice(0, HQDECOR_PARAMS.peopleMax);
}

/* ================= 总部家具建模与场景 =================
 * 程序化真模型：原木桌面、暖白柜体、黄铜灯具。墨绿只压在
 * 品牌形象墙与后墙品牌带上，地面墙面家具走暖白、原木与
 * 浅灰（v3.16 质感一档：工位桌面收窄留出走道呼吸感、隔板
 * 改矮的磨砂玻璃、幕墙更透、后墙玻璃带抬高、光影更柔；
 * 只改样子，摆法造价工位动线一分不动）。原点在占地中心，
 * 地面 y=0，+z 为正面。 */
var _hqVisual = {
  deskW: 1.66, desk2W: 0.84, deskDepth: 0.76, dividerH: 0.16,
  meetW: 3.45, meetSmallW: 2.5, meetDepth: 1.5,
  glassOpacity: 0.1, partitionOpacity: 0.18, sheenOpacity: 0.08,
  partitionH: 2.05, backWallH: 1.5,
  sun: 2.0, hemi: 1.32, fill: 0.55, exposure: 1.1,
  shadowRadius: 6, pixelCap: 1.5,
};
function _hqPalette(THREE) {
  var cache = Object.create(null);
  function mat(color, rough, metal, extra) {
    var key = color + '|' + rough + '|' + metal + '|' + (extra ? JSON.stringify(extra) : '');
    if (cache[key]) return cache[key];
    var opts = { color: color, roughness: rough == null ? 0.75 : rough,
      metalness: metal == null ? 0 : metal };
    if (extra) for (var k in extra) opts[k] = extra[k];
    cache[key] = new THREE.MeshStandardMaterial(opts);
    return cache[key];
  }
  return {
    mat: mat,
    wood: mat(0xd9b47e, 0.52, 0, { envMapIntensity: 0.55 }),
    woodLight: mat(0xf2d3a2, 0.46, 0, { envMapIntensity: 0.62 }),
    woodDark: mat(0xa67c50, 0.58), woodDeep: mat(0x7d5a38, 0.62),
    greenDeep: mat(0x155c3d, 0.8), cream: mat(0xfaf3e6, 0.88),
    wallWarm: mat(0xf9f2e4, 0.94), white: mat(0xfdfbf7, 0.42, 0, { envMapIntensity: 0.7 }),
    stone: mat(0xf2ebdd, 0.16, 0, { envMapIntensity: 1.0 }),
    black: mat(0x2b2f33, 0.45, 0.4), steel: mat(0xc9d2d8, 0.2, 0.9, { envMapIntensity: 1.1 }),
    steelDark: mat(0x939ea6, 0.3, 0.85, { envMapIntensity: 0.9 }),
    brass: mat(0xd4ab52, 0.2, 0.95, { envMapIntensity: 1.2 }),
    leaf1: mat(0x6da86b, 0.9), leaf2: mat(0x93c47d, 0.9),
    terra: mat(0xc06a4a, 0.85), fabricGrey: mat(0xcabfae, 0.95),
    fabricSofa: mat(0xded2bd, 0.96), leather: mat(0xb98a68, 0.62, 0,
      { envMapIntensity: 0.5 }),
    frost: mat(0xdceef4, 0.12, 0.1, { transparent: true, opacity: 0.45,
      depthWrite: false, envMapIntensity: 1.3 }),
    screen: mat(0x14202c, 0.25, 0.2, { emissive: 0x2a6d8c, emissiveIntensity: 0.55 }),
    paper: mat(0xffffff, 0.9),
    glass: null,
  };
}
function _hqBox(g, THREE, m, w, h, d, x, y, z, ry) {
  var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  if (ry) mesh.rotation.y = ry;
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
function _hqCyl(g, THREE, m, rTop, rBot, h, x, y, z, seg) {
  var mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg || 14), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
function _hqChair(g, THREE, P, x, z, ry, mSeat) {
  var c = new THREE.Group();
  c.position.set(x, 0, z); c.rotation.y = ry || 0;
  /* 工位椅暖灰布面：满屋椅子不再是一片绿，墨绿留给品牌面 */
  _hqBox(c, THREE, mSeat || P.fabricGrey, 0.44, 0.07, 0.42, 0, 0.47, 0);
  _hqBox(c, THREE, mSeat || P.fabricGrey, 0.42, 0.48, 0.07, 0, 0.8, -0.21);
  _hqCyl(c, THREE, P.steelDark, 0.03, 0.03, 0.44, 0, 0.22, 0, 8);
  for (var i = 0; i < 5; i++) {
    var a = i / 5 * Math.PI * 2;
    _hqBox(c, THREE, P.black, 0.3, 0.03, 0.05,
      Math.sin(a) * 0.16, 0.03, Math.cos(a) * 0.16, a);
  }
  g.add(c);
  return c;
}
function _hqMonitor(g, THREE, P, x, y, z, ry) {
  var m = new THREE.Group();
  m.position.set(x, y, z); m.rotation.y = ry || 0;
  _hqBox(m, THREE, P.black, 0.5, 0.31, 0.025, 0, 0.23, 0);
  _hqBox(m, THREE, P.screen, 0.46, 0.27, 0.012, 0, 0.23, 0.018);
  _hqBox(m, THREE, P.steelDark, 0.05, 0.16, 0.04, 0, 0.02, -0.02);
  _hqBox(m, THREE, P.black, 0.4, 0.02, 0.15, 0, -0.06, 0.18);
  g.add(m);
  return m;
}
function _hqPlantAt(g, THREE, P, x, z, s) {
  s = s || 1;
  _hqCyl(g, THREE, P.terra, 0.2 * s, 0.15 * s, 0.34 * s, x, 0.17 * s, z, 12);
  _hqCyl(g, THREE, P.woodDeep, 0.025 * s, 0.035 * s, 0.5 * s, x, 0.55 * s, z, 8);
  for (var i = 0; i < 4; i++) {
    var a = i * 1.9;
    var leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.21 * s, 0),
      i % 2 ? P.leaf2 : P.leaf1);
    leaf.position.set(x + Math.sin(a) * 0.16 * s, (0.85 + (i % 3) * 0.16) * s,
      z + Math.cos(a) * 0.16 * s);
    leaf.scale.y = 1.25;
    leaf.castShadow = true;
    g.add(leaf);
  }
}
function _hqTextPlane(THREE, text, w, h, bg, ink, fontPx) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = 1024; c.height = Math.max(64, Math.round(1024 * h / w));
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + (fontPx || 120) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    var tw = ctx.measureText(text).width;
    if (tw > 940) {
      ctx.font = '700 ' + Math.max(28, Math.floor((fontPx || 120) * 940 / tw)) +
        'px "PingFang SC","Microsoft YaHei",sans-serif';
    }
    ctx.fillText(text, 512, c.height / 2);
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6,
        emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.28 }));
    return mesh;
  } catch (e) { return null; }
}
/* 指挥大屏画面：深蓝底、门店点位、各中心效率柱与走势线。
 * 点位多少、柱子高低、屏上那行字都读当下真账——覆盖多
 * 少家门店、各中心办事多利索、多少单等着批，屏上就是
 * 多少；账接不上才退回示意图形。 */
function _hqCommandTexture(THREE) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = 1024; c.height = 384;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#0a1e38'; ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = 'rgba(80,160,220,.25)'; ctx.lineWidth = 1;
    for (var gx = 0; gx <= 1024; gx += 64) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 384); ctx.stroke();
    }
    for (var gy = 0; gy <= 384; gy += 48) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(1024, gy); ctx.stroke();
    }
    ctx.fillStyle = '#f2d492';
    ctx.font = '700 44px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('门店经营大屏', 36, 48);
    var zone = null;
    try {
      if (typeof hqCommandZoneSummary === 'function') zone = hqCommandZoneSummary();
    } catch (e2) { zone = null; }
    if (zone) {
      ctx.fillStyle = '#cfe6f5';
      ctx.font = '700 34px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('覆盖 ' + zone.stores + ' 家门店 · 总部效率 ' +
        zone.effAvg + '% · 待审批 ' + zone.pending + ' 件', 330, 48);
    }
    /* 左：各店点位，一家店一个点（太多就封顶，屏就这么大） */
    var dots = zone ? Math.max(0, Math.min(72, zone.stores)) : 42;
    for (var i = 0; i < dots; i++) {
      var px = 50 + ((i * 137) % 380), py = 110 + ((i * 89) % 230);
      ctx.fillStyle = i % 7 === 0 ? '#f2c14e' : '#53b7f5';
      ctx.beginPath(); ctx.arc(px, py, i % 7 === 0 ? 7 : 5, 0, 6.3); ctx.fill();
    }
    /* 中：各中心办事效率柱，矮的那根调度同事多看两眼 */
    var effs = (zone && zone.bars && zone.bars.length)
      ? zone.bars.map(function (d) { return d.eff; })
      : [88, 92, 85, 90, 94, 87, 91, 89];
    for (var b = 0; b < Math.min(14, effs.length); b++) {
      var bh = 30 + Math.round(Math.max(0, Math.min(100, effs[b])) * 1.7);
      ctx.fillStyle = effs[b] >= 92 ? '#35e0a1'
        : effs[b] >= 88 ? '#35c4e8' : '#f5c86b';
      ctx.fillRect(492 + b * 20, 340 - bh, 13, bh);
    }
    /* 右：走势线 */
    ctx.strokeStyle = '#53e0a1'; ctx.lineWidth = 5; ctx.beginPath();
    for (var s = 0; s <= 8; s++) {
      var sx = 800 + s * 24, sy = 300 - s * 16 - ((s * 37) % 40);
      if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  } catch (e) { return null; }
}
function _hqBuildPiece(THREE, catItem) {
  var P = _hqPalette(THREE);
  var g = new THREE.Group();
  var id = catItem && catItem.id;
  var i, x;
  switch (id) {
    case 'hqDesk4': case 'hqDesk2': case 'hqDeskExec': {
      /* 桌面收窄、隔板改矮磨砂玻璃：同占地里留出走道与
       * 视线，工位簇之间不再连成一堵桌墙 */
      var w = id === 'hqDesk2' ? _hqVisual.desk2W : _hqVisual.deskW;
      _hqBox(g, THREE, P.woodLight, w, 0.055, _hqVisual.deskDepth, 0, 0.74, 0);
      _hqBox(g, THREE, P.brass, w, 0.018, 0.02, 0, 0.715, _hqVisual.deskDepth / 2);
      var divider = _hqBox(g, THREE, P.frost, w * 0.92, _hqVisual.dividerH,
        0.03, 0, 0.74 + _hqVisual.dividerH / 2, 0);
      divider.castShadow = false;
      [-w / 2 + 0.07, w / 2 - 0.07].forEach(function (lx) {
        _hqBox(g, THREE, P.steel, 0.05, 0.72, 0.62, lx, 0.37, 0);
      });
      if (id === 'hqDesk4') {
        [-0.5, 0.5].forEach(function (mx) {
          _hqMonitor(g, THREE, P, mx, 0.83, -0.18, 0);
          _hqMonitor(g, THREE, P, mx, 0.83, 0.18, Math.PI);
          _hqChair(g, THREE, P, mx, -0.72, 0);
          _hqChair(g, THREE, P, mx, 0.72, Math.PI);
        });
      } else if (id === 'hqDesk2') {
        _hqMonitor(g, THREE, P, 0, 0.83, -0.18, 0);
        _hqMonitor(g, THREE, P, 0, 0.83, 0.18, Math.PI);
        _hqChair(g, THREE, P, 0, -0.72, 0);
        _hqChair(g, THREE, P, 0, 0.72, Math.PI);
      } else {
        _hqMonitor(g, THREE, P, -0.35, 0.83, -0.15, 0.15);
        _hqBox(g, THREE, P.woodDark, 0.6, 0.68, 0.8, 0.6, 0.36, 0);
        _hqChair(g, THREE, P, -0.2, -0.78, 0, P.leather);
        _hqChair(g, THREE, P, 0.45, 0.78, Math.PI, P.fabricGrey);
      }
      break;
    }
    case 'hqBossDesk': {
      _hqBox(g, THREE, P.woodDark, 2.7, 0.09, 1.5, 0, 0.76, 0);
      _hqBox(g, THREE, P.woodDeep, 0.7, 0.72, 1.3, -0.95, 0.37, 0);
      _hqBox(g, THREE, P.woodDeep, 0.7, 0.72, 1.3, 0.95, 0.37, 0);
      _hqBox(g, THREE, P.brass, 2.7, 0.04, 0.04, 0, 0.7, 0.76);
      _hqMonitor(g, THREE, P, -0.55, 0.87, -0.3, 0.2);
      _hqBox(g, THREE, P.paper, 0.42, 0.02, 0.3, 0.35, 0.82, 0.1, 0.2);
      _hqCyl(g, THREE, P.terra, 0.07, 0.09, 0.12, 0.85, 0.87, -0.35, 10);
      _hqChair(g, THREE, P, 0, -1.2, 0, P.leather);
      _hqChair(g, THREE, P, -0.6, 1.25, Math.PI, P.fabricGrey);
      _hqChair(g, THREE, P, 0.6, 1.25, Math.PI, P.fabricGrey);
      break;
    }
    case 'hqMeetTable': case 'hqMeetSmall': case 'hqTrainTable': {
      var mw = id === 'hqMeetTable' ? _hqVisual.meetW : _hqVisual.meetSmallW;
      var md = id === 'hqMeetSmall' ? 0.88 : _hqVisual.meetDepth;
      _hqBox(g, THREE, P.wood, mw, 0.08, md, 0, 0.75, 0);
      _hqBox(g, THREE, P.woodDeep, mw - 0.5, 0.68, 0.5, 0, 0.36, 0);
      _hqBox(g, THREE, P.black, 0.5, 0.04, 0.3, 0, 0.81, 0);
      var n = id === 'hqMeetTable' ? 4 : 3;
      for (i = 0; i < n; i++) {
        x = -mw / 2 + (i + 0.5) * mw / n;
        if (id !== 'hqTrainTable') _hqChair(g, THREE, P, x, -md / 2 - 0.42, 0);
        _hqChair(g, THREE, P, x, md / 2 + 0.42, Math.PI);
        _hqBox(g, THREE, P.paper, 0.3, 0.015, 0.22, x, 0.8, md / 2 - 0.25, i * 0.13);
      }
      break;
    }
    case 'hqScreen': {
      _hqBox(g, THREE, P.black, 2.8, 1.55, 0.08, 0, 1.55, 0);
      _hqBox(g, THREE, P.screen, 2.66, 1.42, 0.03, 0, 1.55, 0.05);
      _hqBox(g, THREE, P.steelDark, 0.08, 0.8, 0.08, -1.1, 0.4, 0);
      _hqBox(g, THREE, P.steelDark, 0.08, 0.8, 0.08, 1.1, 0.4, 0);
      _hqBox(g, THREE, P.woodDark, 2.4, 0.4, 0.45, 0, 0.2, 0.12);
      break;
    }
    case 'hqCommandScreen': {
      /* 三联大屏挂在深色背板上，黄铜边框，屏面是经营图表 */
      _hqBox(g, THREE, P.black, 3.9, 1.9, 0.1, 0, 1.62, -0.08);
      _hqBox(g, THREE, P.brass, 3.94, 0.06, 0.12, 0, 2.6, -0.08);
      var cmdTex = _hqCommandTexture(THREE);
      var cmdMat = cmdTex
        ? new THREE.MeshStandardMaterial({ map: cmdTex, roughness: 0.25,
            emissive: 0xffffff, emissiveMap: cmdTex, emissiveIntensity: 0.75 })
        : P.screen;
      var cmdFace = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.72), cmdMat);
      cmdFace.position.set(0, 1.62, -0.02);
      g.add(cmdFace);
      [-1.24, 0, 1.24].forEach(function (mx) {
        _hqBox(g, THREE, P.black, 0.04, 1.72, 0.02, mx, 1.62, -0.01);
      });
      _hqBox(g, THREE, P.woodDark, 3.6, 0.42, 0.5, 0, 0.21, 0.05);
      _hqBox(g, THREE, P.brass, 3.6, 0.04, 0.04, 0, 0.44, 0.31);
      /* 两侧斜翼小屏把数据墙围成一面，屏前一排调度台：
       * 三个席位各一台亮着的屏幕，坐着的人正对大屏。 */
      [-1, 1].forEach(function (side) {
        var wing = new THREE.Group();
        wing.position.set(side * 2.12, 0, 0.18);
        wing.rotation.y = -side * 0.42;
        _hqBox(wing, THREE, P.black, 0.92, 1.5, 0.08, 0, 1.56, -0.04);
        var wingFace = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.34),
          cmdTex ? new THREE.MeshStandardMaterial({ map: cmdTex,
            roughness: 0.25, emissive: 0xffffff, emissiveMap: cmdTex,
            emissiveIntensity: 0.6 }) : P.screen);
        wingFace.position.set(0, 1.56, 0.01);
        wing.add(wingFace);
        _hqBox(wing, THREE, P.brass, 0.96, 0.05, 0.1, 0, 2.34, -0.04);
        g.add(wing);
      });
      _hqBox(g, THREE, P.woodDark, 3.5, 0.07, 0.52, 0, 0.74, 0.98);
      _hqBox(g, THREE, P.black, 3.5, 0.62, 0.08, 0, 0.38, 0.78);
      _hqBox(g, THREE, P.mat(0x35c4e8, 0.4, 0,
        { emissive: 0x1d8cb5, emissiveIntensity: 1.1 }),
        3.5, 0.035, 0.03, 0, 0.68, 0.83);
      [-1.2, 0, 1.2].forEach(function (mx) {
        _hqMonitor(g, THREE, P, mx, 0.84, 0.92, 0);
        _hqBox(g, THREE, P.black, 0.42, 0.02, 0.16, mx, 0.79, 1.14);
        _hqChair(g, THREE, P, mx, 1.52, Math.PI, P.leather);
      });
      break;
    }
    case 'hqWhiteboard': {
      _hqBox(g, THREE, P.white, 1.85, 1.25, 0.05, 0, 1.35, 0);
      _hqBox(g, THREE, P.steel, 1.9, 0.05, 0.08, 0, 2.0, 0);
      _hqBox(g, THREE, P.brass, 0.7, 0.05, 0.02, -0.4, 1.6, 0.04);
      _hqBox(g, THREE, P.mat(0xe09a1f, 0.7), 0.5, 0.05, 0.02, -0.5, 1.35, 0.04);
      _hqBox(g, THREE, P.steelDark, 0.06, 0.75, 0.06, -0.8, 0.38, 0);
      _hqBox(g, THREE, P.steelDark, 0.06, 0.75, 0.06, 0.8, 0.38, 0);
      break;
    }
    case 'hqFrontDesk': {
      _hqBox(g, THREE, P.woodDark, 3.8, 1.05, 0.85, 0, 0.53, 0);
      _hqBox(g, THREE, P.stone, 3.95, 0.07, 0.98, 0, 1.09, 0);
      _hqBox(g, THREE, P.brass, 3.8, 0.05, 0.03, 0, 0.88, 0.44);
      var sign = _hqTextPlane(THREE, '行无疆', 1.7, 0.42, '#155c3d', '#f6efe3', 150);
      if (sign) { sign.position.set(0, 0.52, 0.44); g.add(sign); }
      _hqMonitor(g, THREE, P, -1.1, 1.19, -0.1, 0);
      _hqPlantAt(g, THREE, P, 1.55, 0.05, 0.55);
      _hqChair(g, THREE, P, -1.0, -0.85, 0);
      break;
    }
    case 'hqBrandWall': {
      _hqBox(g, THREE, P.greenDeep, 3.9, 2.5, 0.16, 0, 1.25, 0);
      _hqBox(g, THREE, P.brass, 3.9, 0.06, 0.18, 0, 2.42, 0);
      var wall = _hqTextPlane(THREE, '行无疆餐饮管理有限公司', 3.5, 0.7,
        '#155c3d', '#f2d492', 105);
      if (wall) { wall.position.set(0, 1.55, 0.1); g.add(wall); }
      var sub = _hqTextPlane(THREE, '让每一餐都值得期待', 2.6, 0.4,
        '#155c3d', '#dcefe2', 92);
      if (sub) { sub.position.set(0, 0.85, 0.1); g.add(sub); }
      break;
    }
    case 'hqSofa': {
      _hqBox(g, THREE, P.fabricSofa, 2.7, 0.42, 0.92, 0, 0.32, 0);
      _hqBox(g, THREE, P.fabricSofa, 2.7, 0.62, 0.24, 0, 0.78, -0.36);
      _hqBox(g, THREE, P.fabricGrey, 0.26, 0.62, 0.92, -1.34, 0.52, 0);
      _hqBox(g, THREE, P.fabricGrey, 0.26, 0.62, 0.92, 1.34, 0.52, 0);
      [-0.66, 0.66].forEach(function (cx) {
        _hqBox(g, THREE, P.cream, 1.22, 0.14, 0.78, cx, 0.58, 0.05);
        _hqBox(g, THREE, cx < 0 ? P.terra : P.brass, 0.42, 0.42, 0.13,
          cx * 1.45, 0.82, -0.2, cx * 0.2);
      });
      _hqBox(g, THREE, P.wood, 1.5, 0.05, 0.6, 0, 0.42, 0.85);
      _hqBox(g, THREE, P.woodDeep, 0.06, 0.4, 0.5, -0.66, 0.2, 0.85);
      _hqBox(g, THREE, P.woodDeep, 0.06, 0.4, 0.5, 0.66, 0.2, 0.85);
      break;
    }
    case 'hqRoundTable': {
      _hqCyl(g, THREE, P.woodLight, 0.82, 0.82, 0.06, 0, 0.74, 0, 24);
      _hqCyl(g, THREE, P.steelDark, 0.05, 0.05, 0.7, 0, 0.37, 0, 10);
      _hqCyl(g, THREE, P.steelDark, 0.34, 0.38, 0.04, 0, 0.02, 0, 18);
      for (i = 0; i < 4; i++) {
        var a = i * Math.PI / 2 + 0.4;
        _hqChair(g, THREE, P, Math.sin(a) * 1.05, Math.cos(a) * 1.05,
          a + Math.PI, P.fabricGrey);
      }
      _hqCyl(g, THREE, P.white, 0.06, 0.045, 0.1, 0.25, 0.82, 0.15, 10);
      break;
    }
    case 'hqTeaBar': {
      _hqBox(g, THREE, P.cream, 2.85, 0.92, 0.82, 0, 0.46, 0);
      _hqBox(g, THREE, P.stone, 2.95, 0.06, 0.9, 0, 0.95, 0);
      _hqBox(g, THREE, P.wood, 2.85, 0.5, 0.08, 0, 1.62, -0.38);
      _hqBox(g, THREE, P.black, 0.55, 0.5, 0.5, -0.95, 1.23, 0);
      _hqBox(g, THREE, P.steel, 0.4, 0.1, 0.36, -0.95, 1.52, 0);
      _hqCyl(g, THREE, P.steel, 0.11, 0.11, 0.34, -0.25, 1.15, 0.1, 12);
      [0.35, 0.62, 0.89].forEach(function (cx, ci) {
        _hqCyl(g, THREE, ci === 1 ? P.terra : P.white, 0.055, 0.04, 0.1,
          cx, 1.03, 0.18, 10);
      });
      _hqBox(g, THREE, P.steel, 0.62, 1.5, 0.7, 1.15, 0.75, -0.05);
      break;
    }
    case 'hqLoungeChair': {
      _hqBox(g, THREE, P.fabricGrey, 0.78, 0.24, 0.95, 0, 0.36, 0.08);
      var back = _hqBox(g, THREE, P.fabricGrey, 0.78, 0.85, 0.2, 0, 0.72, -0.42);
      back.rotation.x = -0.32;
      _hqBox(g, THREE, P.cream, 0.5, 0.12, 0.3, 0, 0.78, -0.3);
      _hqBox(g, THREE, P.woodDeep, 0.06, 0.26, 0.8, -0.36, 0.13, 0.05);
      _hqBox(g, THREE, P.woodDeep, 0.06, 0.26, 0.8, 0.36, 0.13, 0.05);
      break;
    }
    case 'hqPhoneBooth': {
      _hqBox(g, THREE, P.cream, 0.92, 2.25, 0.92, 0, 1.13, 0);
      _hqBox(g, THREE, P.wood, 0.96, 0.08, 0.96, 0, 2.28, 0);
      var glassM = new THREE.MeshStandardMaterial({ color: 0xbfe3ff,
        roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42 });
      _hqBox(g, THREE, glassM, 0.7, 1.5, 0.04, 0, 1.3, 0.47);
      _hqBox(g, THREE, P.woodLight, 0.6, 0.05, 0.4, 0, 0.95, -0.15);
      _hqBox(g, THREE, P.cream, 0.5, 0.06, 0.5, 0, 0.5, 0.05);
      _hqBox(g, THREE, P.brass, 0.04, 0.5, 0.04, 0.34, 1.25, 0.5);
      break;
    }
    case 'hqFileCabinet': case 'hqBookshelf': {
      var isBook = id === 'hqBookshelf';
      _hqBox(g, THREE, isBook ? P.wood : P.cream, 1.9, 1.95, 0.48, 0, 0.98, 0);
      for (i = 0; i < 4; i++) {
        var sy = 0.32 + i * 0.46;
        _hqBox(g, THREE, isBook ? P.woodDark : P.steel, 1.78, 0.04, 0.04, 0, sy, 0.25);
        if (isBook) {
          for (var b = 0; b < 7; b++) {
            var cols2 = [0x3a5a7d, 0xe09a1f, 0x8a4b3a, 0x7d8a96, 0xf2e7d5];
            _hqBox(g, THREE, P.mat(cols2[(b + i) % cols2.length], 0.85),
              0.09, 0.3 + (b % 3) * 0.04, 0.26, -0.75 + b * 0.24, sy + 0.19, 0.08);
          }
        } else {
          _hqBox(g, THREE, P.steelDark, 0.3, 0.04, 0.03, -0.45, sy + 0.2, 0.26);
          _hqBox(g, THREE, P.steelDark, 0.3, 0.04, 0.03, 0.45, sy + 0.2, 0.26);
        }
      }
      break;
    }
    case 'hqServerRack': {
      _hqBox(g, THREE, P.black, 0.82, 2.05, 0.85, 0, 1.03, 0);
      for (i = 0; i < 7; i++) {
        var uy = 0.28 + i * 0.26;
        _hqBox(g, THREE, P.steelDark, 0.68, 0.18, 0.03, 0, uy, 0.44);
        _hqBox(g, THREE, P.mat(i % 3 ? 0x53e0a1 : 0xf2c14e, 0.4, 0,
          { emissive: i % 3 ? 0x1d9e68 : 0xc98a1b, emissiveIntensity: 0.9 }),
          0.05, 0.05, 0.02, -0.24, uy, 0.46);
        _hqBox(g, THREE, P.mat(0x53b7f5, 0.4, 0,
          { emissive: 0x2a7dc9, emissiveIntensity: 0.8 }),
          0.05, 0.05, 0.02, -0.12, uy, 0.46);
      }
      break;
    }
    case 'hqPrinter': {
      _hqBox(g, THREE, P.cream, 1.85, 0.72, 0.8, 0, 0.36, 0);
      _hqBox(g, THREE, P.white, 0.85, 0.5, 0.68, -0.4, 0.98, 0);
      _hqBox(g, THREE, P.steelDark, 0.7, 0.08, 0.55, -0.4, 1.27, 0);
      _hqBox(g, THREE, P.paper, 0.42, 0.02, 0.3, -0.4, 1.34, 0.08, 0.12);
      _hqBox(g, THREE, P.screen, 0.24, 0.16, 0.03, 0.12, 1.08, 0.3);
      [0.55, 0.8].forEach(function (px) {
        _hqBox(g, THREE, P.paper, 0.4, 0.22, 0.3, px, 0.84, 0.05);
      });
      break;
    }
    case 'hqPlant': {
      _hqPlantAt(g, THREE, P, 0, 0, 0.98);
      break;
    }
    case 'hqPlantWall': {
      _hqBox(g, THREE, P.wood, 2.9, 2.1, 0.3, 0, 1.05, 0);
      /* 叶团疏一点，原木底板露出来，绿墙不糊成一整片 */
      for (i = 0; i < 12; i++) {
        var lx2 = -1.2 + (i % 4) * 0.8 + ((i * 37) % 10) / 60;
        var ly2 = 0.45 + Math.floor(i / 4) * 0.65;
        var blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0),
          i % 2 ? P.leaf2 : P.leaf1);
        blob.position.set(lx2, ly2, 0.2);
        blob.castShadow = true;
        g.add(blob);
      }
      break;
    }
    case 'hqPendant': {
      [-0.55, 0, 0.55].forEach(function (px) {
        _hqCyl(g, THREE, P.black, 0.015, 0.015, 0.85, px, 2.75, 0, 6);
        _hqCyl(g, THREE, P.brass, 0.07, 0.24, 0.26, px, 2.22, 0, 16);
        var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10),
          P.mat(0xffe2a8, 0.4, 0, { emissive: 0xffc46b, emissiveIntensity: 1.6 }));
        bulb.position.set(px, 2.08, 0);
        g.add(bulb);
      });
      _hqBox(g, THREE, P.woodDeep, 1.7, 0.05, 0.12, 0, 3.18, 0);
      break;
    }
    case 'hqArtWall': {
      _hqBox(g, THREE, P.cream, 2.9, 1.9, 0.12, 0, 1.25, 0);
      var tones = [0xe09a1f, 0x3a7dc9, 0xb56545, 0xd4ab52, 0x7d8a96, 0xc9a86a];
      for (i = 0; i < 6; i++) {
        var fx = -0.95 + (i % 3) * 0.95, fy = 1.68 - Math.floor(i / 3) * 0.85;
        _hqBox(g, THREE, P.woodDeep, 0.78, 0.68, 0.04, fx, fy, 0.07);
        _hqBox(g, THREE, P.mat(tones[i], 0.85), 0.66, 0.56, 0.02, fx, fy, 0.1);
        _hqBox(g, THREE, P.white, 0.66, 0.14, 0.021, fx, fy - 0.2, 0.1);
      }
      break;
    }
    default: {
      _hqBox(g, THREE, P.wood, 0.9, 0.8, 0.9, 0, 0.4, 0);
    }
  }
  return g;
}
/* 窗外楼群的窗格贴图：程序画的明暗窗格，不贴实景图。 */
function _hqCityTexture(THREE, seed) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return null;
    var facade = ctx.createLinearGradient(0, 0, 128, 256);
    facade.addColorStop(0, ['#9db4c4', '#b3bfc6', '#a8b2b0'][seed % 3]);
    facade.addColorStop(1, ['#7d94a8', '#8b9aa4', '#87979c'][seed % 3]);
    ctx.fillStyle = facade; ctx.fillRect(0, 0, 128, 256);
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 6; x++) {
        var kind = (x * 31 + y * 17 + seed * 13) % 7;
        ctx.fillStyle = kind === 0 ? 'rgba(246,227,178,.95)'
          : kind === 3 ? 'rgba(70,96,118,.88)' : 'rgba(220,240,250,.94)';
        ctx.fillRect(6 + x * 21, 6 + y * 16, 15, 10);
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.fillRect(6 + x * 21, 6 + y * 16, 15, 3);
      }
    }
    ctx.fillStyle = 'rgba(90,110,124,.5)';
    for (var mx = 0; mx <= 6; mx++) ctx.fillRect(mx * 21, 0, 2, 256);
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  } catch (e) { return null; }
}
/* 窗外天空：上蓝下暖的渐变加一团太阳光晕，程序画的。 */
function _hqSkyTexture(THREE) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return null;
    var grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#7fb8e6');
    grad.addColorStop(0.55, '#bcdcf2');
    grad.addColorStop(1, '#f6e3c2');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 256);
    var sun = ctx.createRadialGradient(128, 62, 4, 128, 62, 120);
    sun.addColorStop(0, 'rgba(255,246,214,.95)');
    sun.addColorStop(0.25, 'rgba(255,232,178,.55)');
    sun.addColorStop(1, 'rgba(255,232,178,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    [[330, 48, 70, 13], [400, 74, 92, 16], [90, 118, 80, 12],
      [250, 132, 60, 10]].forEach(function (cl) {
        ctx.beginPath();
        ctx.ellipse(cl[0], cl[1], cl[2], cl[3], 0, 0, 6.3);
        ctx.fill();
      });
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  } catch (e) { return null; }
}
/* 原木地板贴图：木板拼缝与淡淡木纹，不再是一块纯色板。 */
function _hqFloorTexture(THREE) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ecd9b8'; ctx.fillRect(0, 0, 256, 256);
    for (var row = 0; row < 4; row++) {
      var y = row * 64;
      ctx.fillStyle = row % 2 ? 'rgba(222,192,148,.5)' : 'rgba(246,228,196,.55)';
      ctx.fillRect(0, y, 256, 64);
      ctx.strokeStyle = 'rgba(178,144,100,.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
      var joint = (row * 97) % 256;
      ctx.beginPath(); ctx.moveTo(joint, y); ctx.lineTo(joint, y + 64); ctx.stroke();
      ctx.strokeStyle = 'rgba(196,160,110,.34)'; ctx.lineWidth = 1;
      for (var i = 0; i < 9; i++) {
        var gy = y + 6 + i * 7;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(70, gy + 3, 180, gy - 3, 256, gy + 2);
        ctx.stroke();
      }
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    return tex;
  } catch (e) { return null; }
}
/* 楼下街道：俯瞰下去的路网与街区，整层楼悬在城市上空
 * 才有高层的感觉。 */
function _hqStreetTexture(THREE) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#8fa3ae'; ctx.fillRect(0, 0, 512, 512);
    for (var by = 0; by < 4; by++) {
      for (var bx = 0; bx < 4; bx++) {
        ctx.fillStyle = ['#b8b4a8', '#c0b6a4', '#aeb8bc', '#bab2a4'][(bx + by) % 4];
        ctx.fillRect(bx * 128 + 14, by * 128 + 14, 100, 100);
        ctx.fillStyle = 'rgba(90,110,124,.55)';
        ctx.fillRect(bx * 128 + 30, by * 128 + 30, 68, 68);
      }
    }
    ctx.strokeStyle = '#5d6d78'; ctx.lineWidth = 22;
    for (var i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * 128); ctx.lineTo(512, i * 128); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(246,227,170,.9)'; ctx.lineWidth = 2;
    ctx.setLineDash([14, 12]);
    for (var j = 0; j <= 4; j++) {
      ctx.beginPath(); ctx.moveTo(j * 128, 0); ctx.lineTo(j * 128, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, j * 128); ctx.lineTo(512, j * 128); ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    return tex;
  } catch (e) { return null; }
}
/* 总部房间（v3.07 向参考图靠）：高层写字楼整层——左墙与
 * 后墙上段整面玻璃幕墙，窗外是程序化楼群；前排与右排是
 * 楼板立面，像整层楼被切开看。原木地板、暖白墙、后墙墨
 * 绿品牌带、分区地面色带、玻璃隔断与木格栅。分区只在地
 * 面与墙面上，不挡老板自由摆家具。 */
function _hqBuildRoom(THREE, plan) {
  var P = _hqPalette(THREE);
  var g = new THREE.Group();
  var cols = plan.cols, rows = plan.rows;
  var floorTex = _hqFloorTexture(THREE);
  var floorMat = floorTex
    ? new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42,
        envMapIntensity: 0.65 })
    : P.mat(0xecd9b8, 0.6);
  if (floorTex) floorTex.repeat.set(cols / 4, rows / 4);
  var floor = _hqBox(g, THREE, floorMat, cols, 0.3, rows, 0, -0.15, 0);
  floor.castShadow = false;
  /* 分区地面只淡淡透一点色：工区走暖黄铜色，不再整片绿 */
  var zoneColors = {
    boss: 0x9a7a56, command: 0x1d5a8c, meeting: 0x4a86a8,
    training: 0x9484c2, open: 0xd4ab52,
    tea: 0xe8a83e, archive: 0x9aa5ad, reception: 0xd4ab52,
  };
  plan.zones.forEach(function (zn) {
    var inlay = new THREE.Mesh(new THREE.PlaneGeometry(zn.w - 0.12, zn.d - 0.12),
      new THREE.MeshStandardMaterial({ color: zoneColors[zn.id] || 0x999999,
        roughness: 0.9, transparent: true,
        opacity: zn.id === 'open' ? 0.03 : zn.id === 'command' ? 0.14 : 0.06 }));
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.set(zn.x + zn.w / 2 - cols / 2, 0.012, zn.z + zn.d / 2 - rows / 2);
    inlay.receiveShadow = true;
    g.add(inlay);
  });
  /* 工区走道毯：排与排之间的空行铺浅灰毯面，眼睛先认出
   * 走道，工位簇自然分开；只贴地面，不占摆法格子。 */
  var runnerM = new THREE.MeshStandardMaterial({ color: 0xe9e0cf,
    roughness: 0.96, transparent: true, opacity: 0.55 });
  for (var rz = 5; rz < rows - 4; rz += 2) {
    var runner = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(4, cols - 11), 0.82), runnerM);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(-4.5, 0.018, rz + 0.5 - rows / 2);
    runner.receiveShadow = true;
    g.add(runner);
  }
  /* 玻璃幕墙：左墙整面落地玻璃、后墙上段玻璃带，窗外
   * 看得见城市楼群；后墙下段暖白墙压墨绿品牌带。 */
  var curtainM = new THREE.MeshStandardMaterial({ color: 0xd8eef8,
    roughness: 0.04, metalness: 0.3, transparent: true,
    opacity: _hqVisual.glassOpacity,
    depthWrite: false, emissive: 0x9fd3ee, emissiveIntensity: 0.06,
    envMapIntensity: 1.7 });
  var sheenM = new THREE.MeshBasicMaterial({ color: 0xffffff,
    transparent: true, opacity: _hqVisual.sheenOpacity, depthWrite: false,
    side: THREE.DoubleSide });
  var mullionM = P.mat(0x7d8a94, 0.28, 0.85, { envMapIntensity: 1.05 });
  function curtain(x, z, w, h, y, ry) {
    var pane = _hqBox(g, THREE, curtainM, w, h, 0.05, x, y, z, ry);
    pane.castShadow = false; pane.receiveShadow = false;
    /* 斜射在玻璃上的天光反光带，幕墙才有玻璃的样子 */
    [-0.28, 0.05, 0.34].forEach(function (f, si) {
      var streak = new THREE.Mesh(
        new THREE.PlaneGeometry(w * (si === 1 ? 0.2 : 0.1), h * 1.25), sheenM);
      var off = w * f;
      streak.position.set(x + (ry ? 0.04 : off), y, z + (ry ? off : 0.04));
      streak.rotation.y = ry || 0;
      streak.rotateZ(0.48);
      g.add(streak);
    });
    var n = Math.max(2, Math.round(w / 2));
    for (var i = 0; i <= n; i++) {
      var off = -w / 2 + (w / n) * i;
      var mx = x + (ry ? 0 : off), mz = z + (ry ? off : 0);
      _hqBox(g, THREE, mullionM, ry ? 0.07 : 0.05, h, ry ? 0.05 : 0.07,
        mx, y, mz);
    }
    [y - h / 2, y, y + h / 2].forEach(function (ry2) {
      _hqBox(g, THREE, mullionM, ry ? 0.07 : w, 0.05, ry ? w : 0.07,
        x, ry2, z);
    });
  }
  curtain(-cols / 2 - 0.1, 0, rows, 3.4, 1.7, Math.PI / 2);
  /* 后墙实墙只到腰高往上一点，上面整段玻璃带看楼群；
   * 墨绿品牌带压在实墙上，是整层唯一的整面绿。 */
  _hqBox(g, THREE, P.wallWarm, cols, _hqVisual.backWallH, 0.25,
    0, _hqVisual.backWallH / 2, -rows / 2 - 0.12);
  curtain(0, -rows / 2 - 0.1, cols, 1.9, 2.45, 0);
  _hqBox(g, THREE, P.greenDeep, cols, 0.5, 0.06, 0, 1.18, -rows / 2 + 0.02);
  var brand = _hqTextPlane(THREE, '行无疆餐饮管理有限公司', 7.5, 0.44,
    '#155c3d', '#f2d492', 110);
  if (brand) { brand.position.set(0, 1.18, -rows / 2 + 0.07); g.add(brand); }
  /* 窗外城市：左、后两面楼群，高低错落，窗格透亮。
   * 位置写死成确定样子，同一间总部每次看出去一样。 */
  var cityMats = [0, 1, 2].map(function (seed) {
    var tex = _hqCityTexture(THREE, seed);
    return tex
      ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
      : P.mat(0x7d94a8, 0.85);
  });
  var cityTones = [0x8fa8bc, 0xa8b8c4, 0x7d94a8, 0xb8ac9c, 0x94a8b4];
  var farMat = P.mat(0xb9cdd9, 0.95);
  function tower(x, z, w, d, h, seed, far) {
    var t = _hqBox(g, THREE, far ? farMat : cityMats[seed % 3],
      w, h, d, x, h / 2 - 6, z);
    t.castShadow = false; t.receiveShadow = false;
    if (far) return;
    var cap = _hqBox(g, THREE, P.mat(cityTones[seed % cityTones.length], 0.9),
      w + 0.15, 0.25, d + 0.15, x, h - 5.9, z);
    cap.castShadow = false; cap.receiveShadow = false;
    /* 屋顶水箱与天线，近处楼群有真楼的样子 */
    var tank = _hqBox(g, THREE, P.mat(0x9aa5ad, 0.85),
      w * 0.34, 0.55, d * 0.34, x + w * 0.18, h - 5.5, z - d * 0.15);
    tank.castShadow = false;
    if (seed % 3 === 0) {
      var mast = _hqCyl(g, THREE, P.steelDark, 0.03, 0.05, 1.7,
        x - w * 0.28, h - 4.95, z + d * 0.2, 6);
      mast.castShadow = false;
    }
  }
  var ti;
  /* 三层楼群：远层淡而高、中层错落、近层带屋顶细节，
   * 窗外才有城市纵深，不是一排纸片楼。 */
  for (ti = 0; ti < 9; ti++) {
    tower(-cols / 2 - 30 - (ti % 3) * 7, -rows / 2 - 6 + ti * (rows / 7.5),
      5 + (ti % 3) * 1.6, 5, 17 + ((ti * 41) % 13), ti, true);
    tower(-cols / 2 - 8 + ti * (cols / 7.5), -rows / 2 - 30 - (ti % 2) * 8,
      5.4, 5 + (ti % 3) * 1.4, 18 + ((ti * 59) % 12), ti + 5, true);
  }
  for (ti = 0; ti < 8; ti++) {
    tower(-cols / 2 - 16 - (ti % 3) * 5, -rows / 2 + ti * (rows / 8),
      3.6 + (ti % 3), 3.6, 11 + ((ti * 43) % 10), ti + 2, false);
    tower(-cols / 2 + ti * (cols / 8), -rows / 2 - 17 - (ti % 2) * 5,
      3.8, 3.4 + (ti % 3), 12 + ((ti * 61) % 10), ti + 6, false);
  }
  for (ti = 0; ti < 6; ti++) {
    tower(-cols / 2 - 8.5 - (ti % 2) * 3.5, -rows / 2 + 1 + ti * (rows / 6),
      2.8 + (ti % 3) * 0.7, 3, 7 + ((ti * 37) % 8), ti, false);
    tower(-cols / 2 + 1 + ti * (cols / 6), -rows / 2 - 8.5 - (ti % 2) * 3.5,
      3.2, 2.8 + (ti % 3) * 0.6, 8 + ((ti * 53) % 8), ti + 3, false);
  }
  /* 天空背景与楼下街道：左、后两面天幕，脚下是路网 */
  var skyTex = _hqSkyTexture(THREE);
  if (skyTex) {
    var skyM = new THREE.MeshBasicMaterial({ map: skyTex, fog: false });
    var skyL = new THREE.Mesh(new THREE.PlaneGeometry(190, 62), skyM);
    skyL.position.set(-cols / 2 - 58, 16, 0);
    skyL.rotation.y = Math.PI / 2;
    g.add(skyL);
    var skyB = new THREE.Mesh(new THREE.PlaneGeometry(190, 62), skyM);
    skyB.position.set(0, 16, -rows / 2 - 58);
    g.add(skyB);
  }
  var streetTex = _hqStreetTexture(THREE);
  if (streetTex) {
    streetTex.repeat.set(5, 5);
    var streets = new THREE.Mesh(new THREE.PlaneGeometry(210, 210),
      new THREE.MeshStandardMaterial({ map: streetTex, roughness: 0.95 }));
    streets.rotation.x = -Math.PI / 2;
    streets.position.y = -6.4;
    g.add(streets);
  }
  /* 楼板立面：前排与右排往下是幕墙立面，整层楼悬在高处 */
  var slabM = P.mat(0xd8d2c6, 0.8);
  _hqBox(g, THREE, slabM, cols + 0.5, 0.45, 0.5, 0, -0.42, rows / 2 + 0.1);
  _hqBox(g, THREE, slabM, 0.5, 0.45, rows + 0.5, cols / 2 + 0.1, -0.42, 0);
  var facadeF = _hqBox(g, THREE, cityMats[1], cols, 3.2, 0.18, 0, -2.25, rows / 2 + 0.12);
  facadeF.castShadow = false; facadeF.receiveShadow = false;
  var facadeR = _hqBox(g, THREE, cityMats[2], 0.18, 3.2, rows, cols / 2 + 0.12, -2.25, 0);
  facadeR.castShadow = false; facadeR.receiveShadow = false;
  /* 玻璃隔断：老板办公室、会议室、培训室临工区一面 */
  var glassM = new THREE.MeshStandardMaterial({ color: 0xcfeaf6, roughness: 0.06,
    metalness: 0.12, transparent: true, opacity: _hqVisual.partitionOpacity,
    depthWrite: false, envMapIntensity: 1.4 });
  function glassWall(x, z, w, ry) {
    var wall = _hqBox(g, THREE, glassM, w, _hqVisual.partitionH, 0.05,
      x, _hqVisual.partitionH / 2, z, ry);
    wall.castShadow = false;
    _hqBox(g, THREE, P.brass, w, 0.05, 0.07, x, _hqVisual.partitionH + 0.02, z, ry);
  }
  glassWall(3.5 - cols / 2, 4 - rows / 2, 7, 0);
  glassWall(cols / 2 - 4.5, 4 - rows / 2, 9, 0);
  glassWall(cols / 2 - 9, 6 - rows / 2, 8, Math.PI / 2);
  /* 指挥大屏区单独成区：西侧玻璃隔断、黄铜地界线、悬挂
   * 牌子，调度席位与会议桌之间一眼分得开。 */
  glassWall(cols / 2 - 9, 1 - rows / 2, 2, Math.PI / 2);
  var cmdBorder = _hqBox(g, THREE, P.brass, 9, 0.035, 0.09,
    cols / 2 - 4.5, 0.02, 2 - rows / 2);
  cmdBorder.castShadow = false;
  var cmdSign = _hqTextPlane(THREE, '指挥大屏区', 2.3, 0.46,
    '#0a1e38', '#f2d492', 118);
  if (cmdSign) {
    cmdSign.position.set(cols / 2 - 4.5, 2.62, 2 - rows / 2);
    g.add(cmdSign);
    [-1, 1].forEach(function (side) {
      _hqCyl(g, THREE, P.steelDark, 0.015, 0.015, 0.55,
        cols / 2 - 4.5 + side * 0.95, 3.1, 2 - rows / 2, 6);
    });
  }
  /* 木格栅隔断：茶水区与接待之间、培训室临工区一角，
   * 透光不透人影，把休息区从工区里轻轻分出来。 */
  function woodSlats(x, z, w, ry) {
    var n = Math.floor(w / 0.34);
    for (var i = 0; i < n; i++) {
      var off = -w / 2 + 0.17 + i * 0.34;
      _hqBox(g, THREE, P.wood, ry ? 0.05 : 0.09, _hqVisual.partitionH,
        ry ? 0.09 : 0.05, x + (ry ? 0 : off), _hqVisual.partitionH / 2,
        z + (ry ? off : 0));
    }
    _hqBox(g, THREE, P.woodDark, ry ? 0.08 : w, 0.08, ry ? w : 0.08,
      x, _hqVisual.partitionH + 0.04, z);
  }
  /* 格栅贴着已有家具的边立，不横在员工走动的路上 */
  woodSlats(8 - cols / 2, rows / 2 - 2.1, 1.8, Math.PI / 2);
  woodSlats(cols / 2 - 8, rows / 2 - 2.1, 1.8, Math.PI / 2);
  /* 大门地垫 */
  var mat1 = _hqBox(g, THREE, P.fabricGrey, 2.2, 0.03, 1.1, 0, 0.015, rows / 2 - 0.55);
  mat1.castShadow = false;
  return g;
}
/* ================= 总部楼层空间层 =================
 * 进总部先到办公层，和从前一模一样；顶栏可以去大堂、
 * 董事长办公室与会议室看看。大堂挑高迎客，前台正对大门，
 * 电梯厅在侧边，等候沙发与绿植摆在窗边；董事长办公室安静
 * 宽敞，大办公桌对着会客区，落地窗看城市；会议室长桌围椅，
 * 大屏挂在里侧墙上。样子照总部人数、楼面与办公层已摆的
 * 会议桌派生，只读现账：账上读不到的就明说暂缺，不硬编
 * 人数与档次。纯呈现，不另造账、不扣钱、不进存档，摆家具
 * 只在办公层；楼层只记当次打开，关掉再进来回到办公层。
 * 按 Esc 逐级往回走：董事长办公室与会议室先回大堂，大堂
 * 回办公层，办公层再按 Esc 才关界面。 */
var HQ_FLOOR_SPACES = [
  { id: 'lobby', name: '大堂',
    desc: '挑高大堂迎客，前台正对大门，侧边是电梯厅，等候沙发靠着窗边。' },
  { id: 'office', name: '办公层',
    desc: '各中心都在这一层办公，家具照常在这里摆。' },
  { id: 'chairman', name: '董事长办公室',
    desc: '大办公桌对着会客区，落地窗看城市，书架与品牌墙在两侧。' },
  { id: 'meeting', name: '会议室',
    desc: '长桌围椅，大屏挂在里侧墙上，例会与汇报都在这里。' },
];
function hqFloorOf(space) {
  for (var i = 0; i < HQ_FLOOR_SPACES.length; i++) {
    if (HQ_FLOOR_SPACES[i].id === space) return space;
  }
  return 'office';
}
function hqFloorNext(current, action) {
  var cur = hqFloorOf(current);
  if (action === 'escape') {
    if (cur === 'chairman' || cur === 'meeting') {
      return { floor: 'lobby', close: false };
    }
    if (cur === 'lobby') return { floor: 'office', close: false };
    return { floor: 'office', close: true };
  }
  for (var i = 0; i < HQ_FLOOR_SPACES.length; i++) {
    if (HQ_FLOOR_SPACES[i].id === action) {
      return { floor: action, close: false };
    }
  }
  return { floor: cur, close: false };
}
/* 每个空间的镜头预设位：办公层就是从前的样子一字不改；
 * 大堂站得稍远看挑高与前台，董事长办公室与会议室近一些，
 * 看清桌椅与大屏。拖动旋转、滚轮缩放照常能用。 */
function hqFloorCamOf(space, plan) {
  var cols = (plan && typeof plan.cols === 'number' && isFinite(plan.cols))
    ? plan.cols : 24;
  var rows = (plan && typeof plan.rows === 'number' && isFinite(plan.rows))
    ? plan.rows : 15;
  var base = Math.max(cols, rows) * 0.92;
  var id = hqFloorOf(space);
  if (id === 'lobby') {
    return { theta: 0.42, phi: 1.02, radius: _d3R4(base * 0.88), tx: 0, tz: 0.8 };
  }
  if (id === 'chairman') {
    return { theta: 0.5, phi: 0.96, radius: _d3R4(base * 0.72), tx: 0, tz: 0.2 };
  }
  if (id === 'meeting') {
    return { theta: 0.48, phi: 0.94, radius: _d3R4(base * 0.78), tx: 0, tz: 0.2 };
  }
  return { theta: 0.55, phi: 0.9, radius: _d3R4(base), tx: 0, tz: 0.5 };
}
/* 大堂、董事长办公室与会议室的样子：人数、楼面、装修档次
 * 与会议座椅都读现账。不传参就读总部当下的账；传了对象就
 * 只认对象里给的，缺哪样就在 missing 里明说暂缺，样子先
 * 按标准楼面摆着看，绝不把缺的账编成真数。传进来的对象
 * 一个字都不改。 */
function hqLobbyOf(opts) {
  var readNow = (opts === undefined);
  var o = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var plan = (o.plan && typeof o.plan === 'object') ? o.plan
    : (readNow ? hqDecorPlanOf() : null);
  var items = Array.isArray(o.items) ? o.items : null;
  var appliedCost = (typeof o.appliedCost === 'number' &&
    isFinite(o.appliedCost) && o.appliedCost >= 0) ? o.appliedCost : null;
  if (readNow && (items === null || appliedCost === null)) {
    var saved = null;
    try { saved = _hqState(false); } catch (e) { saved = null; }
    if (saved) {
      if (items === null && Array.isArray(saved.items)) items = saved.items;
      if (appliedCost === null && typeof saved.appliedCost === 'number' &&
          isFinite(saved.appliedCost) && saved.appliedCost >= 0) {
        appliedCost = saved.appliedCost;
      }
    }
  }
  var missing = [];
  var staff = null;
  if (typeof o.staff === 'number' && isFinite(o.staff) && o.staff > 0) {
    staff = Math.floor(o.staff);
  } else if (plan && typeof plan.staffNeed === 'number' &&
      isFinite(plan.staffNeed) && plan.staffNeed > 0) {
    staff = Math.floor(plan.staffNeed);
  }
  if (staff === null) missing.push('总部人数暂缺');
  var cols = (plan && typeof plan.cols === 'number' && isFinite(plan.cols) &&
    plan.cols >= 12) ? Math.floor(plan.cols) : null;
  var rows = (plan && typeof plan.rows === 'number' && isFinite(plan.rows) &&
    plan.rows >= 9) ? Math.floor(plan.rows) : null;
  if (cols === null || rows === null) missing.push('总部楼面暂缺');
  var viewCols = cols === null ? 24 : cols;
  var viewRows = rows === null ? 15 : rows;
  var area = (plan && typeof plan.area === 'number' && isFinite(plan.area) &&
    plan.area > 0) ? Math.round(plan.area) : null;
  var tierName = (plan && typeof plan.tierName === 'string' && plan.tierName)
    ? plan.tierName : null;
  var budgetLimit = (typeof o.budgetLimit === 'number' &&
    isFinite(o.budgetLimit) && o.budgetLimit > 0) ? o.budgetLimit
    : (plan && typeof plan.budgetLimit === 'number' &&
      isFinite(plan.budgetLimit) && plan.budgetLimit > 0)
      ? plan.budgetLimit : null;
  /* 装修档次照办公层已应用的造价占预算多少看：花得越足，
   * 大堂与董事长办公室的用料看着越讲究；造价读不到就暂缺。 */
  var decorGrade = null, decorRatio = null;
  if (appliedCost !== null && budgetLimit !== null) {
    decorRatio = _d3R4(appliedCost / budgetLimit);
    decorGrade = decorRatio >= 0.72 ? '气派'
      : decorRatio >= 0.42 ? '讲究' : '简洁大方';
  } else {
    missing.push('装修档次暂缺');
  }
  /* 会议座椅照办公层已摆的会议桌可坐人数对：摆了十人桌，
   * 会议室就围十把椅；还没摆会议桌，就照来开会的人数围一把
   * 够开例会的长桌，人数也缺时先围十二把。 */
  var meetFromItems = null, hasScreen = false;
  if (items !== null) {
    var meetSum = 0, meetTables = 0;
    items.slice(0, 1000).forEach(function (it) {
      var c = it && _hqById[it.id];
      if (!c) return;
      if (it.id === 'hqMeetTable' || it.id === 'hqMeetSmall') {
        meetSum += c.meet; meetTables += 1;
      }
      if (it.id === 'hqScreen' || it.id === 'hqCommandScreen') {
        hasScreen = true;
      }
    });
    if (meetTables > 0) meetFromItems = meetSum;
  }
  var meetCap = (typeof o.meetCap === 'number' && isFinite(o.meetCap) &&
    o.meetCap > 0) ? Math.floor(o.meetCap) : meetFromItems;
  var chairs, chairsSource;
  if (meetCap !== null) {
    chairs = Math.round(_d3Clamp(meetCap, 6, 18));
    if (chairs % 2) chairs += 1;
    chairsSource = '照办公层会议桌可坐人数';
  } else if (staff !== null) {
    chairs = staff <= 100 ? 10 : staff <= 170 ? 12
      : staff <= 270 ? 14 : 16;
    chairsSource = '照来开会的人数围的';
  } else {
    chairs = 12;
    chairsSource = '人数暂缺，先按十二人长桌摆着看';
  }
  var shift = hqDecorShiftOf(o.shift);
  var sofaCount = staff === null ? 2
    : staff <= 100 ? 2 : staff <= 270 ? 3 : 4;
  var plantCount = decorGrade === '气派' ? 8
    : decorGrade === '讲究' ? 6 : 5;
  var pendantCount = viewCols >= 28 ? 5 : 3;
  var halfW = viewCols / 2, halfD = viewRows / 2;
  var sofas = [];
  for (var si = 0; si < sofaCount; si++) {
    sofas.push({
      x: _d3R4(-halfW + 3.1), z: _d3R4(-halfD + 3.4 + si * 3.1),
      rotY: Math.PI / 2,
    });
  }
  var plants = [];
  var plantSpots = [
    [-halfW + 1.2, -halfD + 1.2], [halfW - 3.4, -halfD + 1.2],
    [-halfW + 1.2, halfD - 1.2], [halfW - 1.2, halfD - 1.2],
    [-4.6, halfD - 1.4], [4.6, halfD - 1.4],
    [-halfW + 1.2, 0.6], [halfW - 3.4, halfD - 3.6],
  ];
  for (var pi = 0; pi < plantCount; pi++) {
    plants.push({ x: _d3R4(plantSpots[pi][0]), z: _d3R4(plantSpots[pi][1]),
      scale: pi % 2 ? 1.15 : 1.35 });
  }
  var elevators = [-3.6, 0, 3.6].map(function (z, i) {
    return { x: _d3R4(halfW - 0.55), z: _d3R4(z), rotY: -Math.PI / 2,
      label: (i + 1) + '号梯' };
  });
  /* 大堂里走动的人：上班到岗时最多，傍晚最少；路线从大门
   * 到前台、再到电梯厅，都是大堂里走得通的空地。 */
  var walkerCount = shift.id === 'arrive' ? 5
    : shift.id === 'evening' ? 2 : shift.id === 'lunch' ? 4 : 3;
  if (staff !== null && staff <= 60) walkerCount = Math.min(walkerCount, 3);
  var walkers = [];
  for (var wi = 0; wi < walkerCount; wi++) {
    var lane = -1.8 + wi * 0.9;
    walkers.push({
      route: [
        { x: _d3R4(lane), z: _d3R4(halfD - 0.8) },
        { x: _d3R4(lane * 0.6), z: _d3R4(halfD - 4.2) },
        { x: _d3R4(halfW - 2.6), z: _d3R4(-3.6 + (wi % 3) * 3.6) },
      ],
      speed: _d3R4(0.8 + (wi % 3) * 0.07), variant: (wi * 5 + 3) % 24,
      hold: wi % 3 === 1 ? 'phone' : null,
    });
  }
  var tableLen = _d3R4(2.2 + chairs * 0.34);
  var seatSpots = [];
  var perSide = chairs / 2;
  for (var ci = 0; ci < perSide; ci++) {
    var cx = _d3R4(-tableLen / 2 + (ci + 0.5) * tableLen / perSide);
    seatSpots.push({ x: cx, z: -1.35, rotY: 0 });
    seatSpots.push({ x: cx, z: 1.35, rotY: Math.PI });
  }
  var meetingPeople = shift.id === 'meeting' ? Math.min(chairs, 8)
    : shift.id === 'training' ? Math.min(chairs, 6)
    : shift.id === 'evening' ? 2 : Math.min(chairs, 4);
  var desc = '大堂前台正对大门，招牌写着「行无疆餐饮管理有限公司」，' +
    '侧边电梯厅三部电梯，等候沙发 ' + sofaCount + ' 组、绿植 ' +
    plantCount + ' 盆；董事长办公室大办公桌对着会客区；会议室长桌围 ' +
    chairs + ' 把椅，大屏挂在里侧墙上。' +
    (staff !== null ? '总部在册 ' + staff + ' 人' +
      (tierName ? '，' + tierName : '') +
      (area !== null ? '，楼面 ' + area + '㎡' : '') + '。' : '') +
    (decorGrade ? '装修看着' + decorGrade + '。' : '') +
    (missing.length ? missing.join('、') + '，先照眼前的样子看。' : '');
  return {
    signText: '行无疆餐饮管理有限公司',
    staff: staff, staffKnown: staff !== null,
    tierName: tierName, area: area,
    cols: viewCols, rows: viewRows, floorKnown: cols !== null && rows !== null,
    decorGrade: decorGrade, decorRatio: decorRatio,
    decorKnown: decorGrade !== null,
    missing: missing, shift: shift.id, shiftName: shift.name,
    spaces: HQ_FLOOR_SPACES.map(function (s) {
      return { id: s.id, name: s.name, desc: s.desc };
    }),
    lobby: {
      ceilingH: 5.2, signText: '行无疆餐饮管理有限公司',
      frontDesk: { x: 0, z: _d3R4(-halfD + 2.1), rotY: 0, w: 5.6 },
      elevators: elevators, elevatorCount: elevators.length,
      sofas: sofas, sofaCount: sofaCount,
      plants: plants, plantCount: plantCount,
      pendants: pendantCount, walkers: walkers,
      receptionists: 2, waitingGuests: shift.id === 'arrive' ? 2 : 1,
    },
    chairman: {
      desk: { x: 0, z: _d3R4(-halfD + 3.2), rotY: 0, w: 3.4 },
      guestSofas: [
        { x: _d3R4(-halfW + 3.4), z: _d3R4(halfD - 3.2), rotY: Math.PI / 2 },
        { x: _d3R4(-halfW + 6.4), z: _d3R4(halfD - 3.2), rotY: -Math.PI / 2 },
      ],
      bookshelves: [
        { x: _d3R4(halfW - 1.6), z: _d3R4(-halfD + 2.6), rotY: -Math.PI / 2 },
        { x: _d3R4(halfW - 1.6), z: _d3R4(-halfD + 5.2), rotY: -Math.PI / 2 },
      ],
      brandWall: { x: 0, z: _d3R4(-halfD + 0.35), rotY: 0 },
      windowWall: 'left', plants: 3,
      people: shift.id === 'evening' ? 1 : 2,
    },
    meeting: {
      table: { x: 0, z: 0.4, len: tableLen, w: 1.9 },
      chairs: chairs, chairsSource: chairsSource,
      seatSpots: seatSpots,
      screen: { x: 0, z: _d3R4(-halfD + 0.7), rotY: 0, w: 5.2,
        fromOffice: hasScreen },
      people: meetingPeople, pendants: pendantCount,
    },
    desc: desc,
  };
}
/* 楼层空间的房间壳：暖白墙、原木地板、左墙整面落地玻璃看
 * 城市，墨绿只压品牌面，黄铜收边——和办公层一副样子，
 * 画风向明快柔和靠。大堂挑高，梁与吊灯抬得高。 */
function _hqFloorShell(THREE, P, spec, ceilingH) {
  var g = new THREE.Group();
  var cols = spec.cols, rows = spec.rows;
  var floorTex = _hqFloorTexture(THREE);
  var floorMat = floorTex
    ? new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42,
        envMapIntensity: 0.65 })
    : P.mat(0xecd9b8, 0.6);
  if (floorTex) floorTex.repeat.set(cols / 4, rows / 4);
  var floor = _hqBox(g, THREE, floorMat, cols, 0.3, rows, 0, -0.15, 0);
  floor.castShadow = false;
  floor.name = 'hq_floor_ground';
  /* 后墙暖白，左墙落地玻璃，玻璃外是城市楼群的影子 */
  _hqBox(g, THREE, P.wallWarm, cols, ceilingH, 0.25,
    0, ceilingH / 2, -rows / 2 - 0.12);
  _hqBox(g, THREE, P.wood, cols, 0.14, 0.3, 0, ceilingH - 0.07,
    -rows / 2 - 0.1);
  var glassM = new THREE.MeshStandardMaterial({ color: 0xd8eef8,
    roughness: 0.04, metalness: 0.3, transparent: true,
    opacity: _hqVisual.glassOpacity, depthWrite: false,
    emissive: 0x9fd3ee, emissiveIntensity: 0.06, envMapIntensity: 1.7 });
  var pane = _hqBox(g, THREE, glassM, 0.05, ceilingH, rows,
    -cols / 2 - 0.1, ceilingH / 2, 0);
  pane.castShadow = false; pane.receiveShadow = false;
  pane.name = 'hq_floor_curtain';
  var mullionM = P.mat(0x7d8a94, 0.28, 0.85, { envMapIntensity: 1.05 });
  var n = Math.max(3, Math.round(rows / 2));
  for (var i = 0; i <= n; i++) {
    _hqBox(g, THREE, mullionM, 0.07, ceilingH, 0.05,
      -cols / 2 - 0.1, ceilingH / 2, -rows / 2 + rows / n * i);
  }
  [0.06, ceilingH / 2, ceilingH - 0.06].forEach(function (y) {
    _hqBox(g, THREE, mullionM, 0.07, 0.06, rows, -cols / 2 - 0.1, y, 0);
  });
  var cityTex = _hqCityTexture(THREE, 1);
  var cityM = cityTex
    ? new THREE.MeshStandardMaterial({ map: cityTex, roughness: 0.85 })
    : P.mat(0x8fa8bc, 0.85);
  for (var t = 0; t < 5; t++) {
    var th = 8 + ((t * 37) % 7);
    var tower = _hqBox(g, THREE, cityM, 3.2, th, 3.4,
      -cols / 2 - 8.5 - (t % 2) * 3.5, th / 2 - 5,
      -rows / 2 + 1.5 + t * (rows / 5));
    tower.castShadow = false; tower.receiveShadow = false;
  }
  /* 楼板立面与前排玻璃门：整层悬在高处，进门先见大堂 */
  var slabM = P.mat(0xd8d2c6, 0.8);
  _hqBox(g, THREE, slabM, cols + 0.5, 0.45, 0.5, 0, -0.42, rows / 2 + 0.1);
  _hqBox(g, THREE, slabM, 0.5, 0.45, rows + 0.5, cols / 2 + 0.1, -0.42, 0);
  var facadeF = _hqBox(g, THREE, cityM, cols, 3.2, 0.18, 0, -2.25,
    rows / 2 + 0.12);
  facadeF.castShadow = false; facadeF.receiveShadow = false;
  return g;
}
function _hqFloorPiece(THREE, id, x, z, rotY, sx, sz) {
  var piece = _hqBuildPiece(THREE, _hqById[id]);
  piece.position.set(x, 0, z);
  piece.rotation.y = rotY || 0;
  if (sx || sz) piece.scale.set(sx || 1, 1, sz || 1);
  return piece;
}
function _hqFloorPendants(THREE, P, g, count, y, spread, z) {
  for (var i = 0; i < count; i++) {
    var x = count === 1 ? 0 : -spread / 2 + spread * i / (count - 1);
    _hqCyl(g, THREE, P.black, 0.015, 0.015, 1.1, x, y + 0.62, z, 6);
    _hqCyl(g, THREE, P.brass, 0.09, 0.3, 0.32, x, y, z, 16);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
      P.mat(0xffe2a8, 0.4, 0,
        { emissive: 0xffc46b, emissiveIntensity: 1.6 }));
    bulb.position.set(x, y - 0.18, z);
    bulb.name = 'hq_floor_pendant';
    g.add(bulb);
  }
}
/* 大堂：挑高、幕墙、前台长台加招牌字、电梯厅三部电梯门、
 * 等候沙发绿植与吊灯，访客进门一眼认出这是行无疆总部。 */
function _hqBuildLobby(THREE, spec) {
  var P = _hqPalette(THREE);
  var L = spec.lobby;
  var g = _hqFloorShell(THREE, P, spec, L.ceilingH);
  g.name = 'hq_floor_lobby';
  var halfW = spec.cols / 2, halfD = spec.rows / 2;
  /* 后墙墨绿品牌面加黄铜招牌字，压在前台正后方 */
  _hqBox(g, THREE, P.mat(0x155c3d, 0.8), 9.6, 3.4, 0.14, 0, 2.55, -halfD + 0.08);
  _hqBox(g, THREE, P.brass, 9.6, 0.07, 0.16, 0, 4.28, -halfD + 0.08);
  var sign = _hqTextPlane(THREE, L.signText, 8.6, 0.95,
    '#155c3d', '#f2d492', 150);
  if (sign) {
    sign.position.set(0, 3.35, -halfD + 0.17);
    sign.name = 'hq_lobby_sign';
    g.add(sign);
  }
  var sub = _hqTextPlane(THREE, '让每一餐都值得期待', 4.6, 0.5,
    '#155c3d', '#dcefe2', 110);
  if (sub) { sub.position.set(0, 2.35, -halfD + 0.17); g.add(sub); }
  /* 前台长台：照办公层接待前台的样子拉长，台面石材黄铜边 */
  var desk = _hqFloorPiece(THREE, 'hqFrontDesk', L.frontDesk.x,
    L.frontDesk.z, 0, 1.45, 1.15);
  desk.name = 'hq_lobby_frontdesk';
  g.add(desk);
  /* 电梯厅在右侧：三部电梯门，门框黄铜，门上楼层灯亮着 */
  _hqBox(g, THREE, P.wood, 0.18, 4.1, 11.4, halfW - 0.12, 2.05, 0);
  L.elevators.forEach(function (el, i) {
    var door = new THREE.Group();
    door.position.set(el.x, 0, el.z);
    door.rotation.y = el.rotY;
    door.name = 'hq_lobby_elevator';
    _hqBox(door, THREE, P.steelDark, 1.7, 2.7, 0.1, 0, 1.35, 0);
    _hqBox(door, THREE, P.steel, 0.78, 2.55, 0.06, -0.4, 1.28, 0.05);
    _hqBox(door, THREE, P.steel, 0.78, 2.55, 0.06, 0.4, 1.28, 0.05);
    _hqBox(door, THREE, P.brass, 1.78, 0.08, 0.12, 0, 2.76, 0.02);
    _hqBox(door, THREE, P.mat(0xffc46b, 0.4, 0,
      { emissive: 0xff9d2e, emissiveIntensity: 1.4 }),
      0.34, 0.09, 0.04, 0, 2.95, 0.06);
    var tag = _hqTextPlane(THREE, el.label, 0.8, 0.3,
      '#f9f2e4', '#155c3d', 120);
    if (tag) { tag.position.set(0, 3.35, 0.06); door.add(tag); }
    if (i === 1) {
      /* 中间这部门开着一条缝，轿厢里的暖光透出来 */
      _hqBox(door, THREE, P.mat(0xffe2a8, 0.5, 0,
        { emissive: 0xffc46b, emissiveIntensity: 1.1 }),
        0.16, 2.5, 0.03, 0, 1.28, 0.09);
    }
    g.add(door);
  });
  var hallSign = _hqTextPlane(THREE, '电梯厅', 1.7, 0.45,
    '#155c3d', '#f6efe3', 130);
  if (hallSign) {
    hallSign.position.set(halfW - 0.24, 4.45, 0);
    hallSign.rotation.y = -Math.PI / 2;
    g.add(hallSign);
  }
  /* 等候沙发靠窗排开，绿植点在四角与门口 */
  L.sofas.forEach(function (s) {
    var sofa = _hqFloorPiece(THREE, 'hqSofa', s.x, s.z, s.rotY);
    sofa.name = 'hq_lobby_sofa';
    g.add(sofa);
  });
  L.plants.forEach(function (p) {
    _hqPlantAt(g, THREE, P, p.x, p.z, p.scale);
  });
  /* 大门玻璃门与地垫，正对前台 */
  var doorGlass = new THREE.MeshStandardMaterial({ color: 0xcfeaf6,
    roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.32,
    depthWrite: false, envMapIntensity: 1.4 });
  [-1.05, 1.05].forEach(function (x) {
    var leaf = _hqBox(g, THREE, doorGlass, 2, 3.1, 0.06, x, 1.55,
      halfD - 0.05);
    leaf.castShadow = false;
    _hqBox(g, THREE, P.brass, 0.05, 1.1, 0.05, x > 0 ? 0.18 : -0.18,
      1.35, halfD - 0.14);
  });
  _hqBox(g, THREE, P.brass, 4.4, 0.12, 0.1, 0, 3.18, halfD - 0.05);
  var mat1 = _hqBox(g, THREE, P.fabricGrey, 3.4, 0.03, 1.6, 0, 0.015,
    halfD - 0.95);
  mat1.castShadow = false;
  /* 中央地毯与吊灯，把挑高大堂的暖光压下来 */
  var rug = _hqBox(g, THREE, P.mat(0xe6d7ba, 0.96),
    Math.min(11, spec.cols - 9), 0.025, spec.rows - 6.4, -0.8, 0.013, 0.4);
  rug.castShadow = false;
  _hqFloorPendants(THREE, P, g, L.pendants, 4.15,
    Math.min(12, spec.cols - 10), 0.2);
  /* 两根暖白柱子撑起挑高，黄铜柱脚 */
  [-halfW + 5.6, halfW - 4.4].forEach(function (x) {
    _hqCyl(g, THREE, P.cream, 0.34, 0.38, L.ceilingH, x,
      L.ceilingH / 2, halfD - 3.4, 18);
    _hqCyl(g, THREE, P.brass, 0.42, 0.46, 0.22, x, 0.11, halfD - 3.4, 18);
  });
  return g;
}
/* 董事长办公室：大办公桌、会客沙发、落地窗、书架与品牌墙，
 * 安静宽敞，签文件见客人都在这里。 */
function _hqBuildChairman(THREE, spec) {
  var P = _hqPalette(THREE);
  var C = spec.chairman;
  var g = _hqFloorShell(THREE, P, spec, 3.6);
  g.name = 'hq_floor_chairman';
  var halfW = spec.cols / 2, halfD = spec.rows / 2;
  var brand = _hqFloorPiece(THREE, 'hqBrandWall', C.brandWall.x,
    C.brandWall.z, 0, 1.7, 1);
  brand.name = 'hq_chairman_brandwall';
  g.add(brand);
  var desk = _hqFloorPiece(THREE, 'hqBossDesk', C.desk.x, C.desk.z, 0,
    1.25, 1.2);
  desk.name = 'hq_chairman_desk';
  g.add(desk);
  C.guestSofas.forEach(function (s) {
    var sofa = _hqFloorPiece(THREE, 'hqSofa', s.x, s.z, s.rotY);
    sofa.name = 'hq_chairman_sofa';
    g.add(sofa);
  });
  var tea = _hqFloorPiece(THREE, 'hqRoundTable',
    (C.guestSofas[0].x + C.guestSofas[1].x) / 2, C.guestSofas[0].z, 0);
  g.add(tea);
  C.bookshelves.forEach(function (s) {
    var shelf = _hqFloorPiece(THREE, 'hqBookshelf', s.x, s.z, s.rotY);
    shelf.name = 'hq_chairman_bookshelf';
    g.add(shelf);
  });
  var art = _hqFloorPiece(THREE, 'hqArtWall', halfW - 3.2, halfD - 1.1,
    Math.PI);
  g.add(art);
  _hqPlantAt(g, THREE, P, -halfW + 1.3, -halfD + 1.3, 1.4);
  _hqPlantAt(g, THREE, P, halfW - 1.4, halfD - 1.3, 1.2);
  _hqPlantAt(g, THREE, P, -halfW + 1.3, halfD - 1.3, 1.1);
  var rug = _hqBox(g, THREE, P.mat(0xdcc7a4, 0.96), 8.5, 0.025, 5.4,
    -halfW + 5.2, 0.013, halfD - 3.2);
  rug.castShadow = false;
  _hqFloorPendants(THREE, P, g, 3, 3.05, 6, -halfD + 3.4);
  return g;
}
/* 会议室：长桌围椅，椅子数照派生来，大屏挂里侧墙上，
 * 白板与绿植在两侧，开会看着同一张表。 */
function _hqBuildMeeting(THREE, spec) {
  var P = _hqPalette(THREE);
  var M = spec.meeting;
  var g = _hqFloorShell(THREE, P, spec, 3.6);
  g.name = 'hq_floor_meeting';
  var halfW = spec.cols / 2, halfD = spec.rows / 2;
  var screen = _hqFloorPiece(THREE, 'hqCommandScreen', M.screen.x,
    M.screen.z, 0, M.screen.w / 4.6, 1);
  screen.name = 'hq_meeting_screen';
  g.add(screen);
  var board = _hqFloorPiece(THREE, 'hqWhiteboard', halfW - 1.5,
    halfD - 3.4, -Math.PI / 2);
  g.add(board);
  /* 长桌：原木桌面黄铜边，桌心摆着话筒与水杯 */
  var table = new THREE.Group();
  table.position.set(M.table.x, 0, M.table.z);
  table.name = 'hq_meeting_table';
  _hqBox(table, THREE, P.wood, M.table.len, 0.09, M.table.w, 0, 0.76, 0);
  _hqBox(table, THREE, P.brass, M.table.len, 0.03, 0.04, 0, 0.72,
    M.table.w / 2);
  _hqBox(table, THREE, P.woodDeep, M.table.len - 1.1, 0.68, 0.72,
    0, 0.37, 0);
  var perSide = M.chairs / 2;
  for (var i = 0; i < perSide; i++) {
    var x = -M.table.len / 2 + (i + 0.5) * M.table.len / perSide;
    _hqBox(table, THREE, P.black, 0.3, 0.04, 0.2, x, 0.83, 0);
    _hqCyl(table, THREE, P.white, 0.055, 0.04, 0.1, x + 0.28, 0.86,
      i % 2 ? 0.55 : -0.55, 10);
    _hqBox(table, THREE, P.paper, 0.32, 0.015, 0.24, x - 0.24, 0.82,
      i % 2 ? -0.58 : 0.58, i * 0.11);
  }
  g.add(table);
  M.seatSpots.forEach(function (s) {
    var chair = _hqChair(g, THREE, P, s.x, M.table.z + s.z, s.rotY,
      P.leather);
    chair.name = 'hq_meeting_chair';
  });
  /* 两头主位椅 */
  [-1, 1].forEach(function (side) {
    var head = _hqChair(g, THREE, P, side * (M.table.len / 2 + 0.75),
      M.table.z, side > 0 ? -Math.PI / 2 : Math.PI / 2, P.leather);
    head.name = 'hq_meeting_chair';
  });
  _hqPlantAt(g, THREE, P, -halfW + 1.3, -halfD + 1.3, 1.3);
  _hqPlantAt(g, THREE, P, halfW - 1.4, -halfD + 1.3, 1.3);
  _hqPlantAt(g, THREE, P, -halfW + 1.3, halfD - 1.3, 1.1);
  var rug = _hqBox(g, THREE, P.mat(0xe2d2b2, 0.96), M.table.len + 3.4,
    0.025, 4.6, 0, 0.013, M.table.z);
  rug.castShadow = false;
  _hqFloorPendants(THREE, P, g, M.pendants, 3.05,
    Math.min(10, M.table.len), M.table.z);
  return g;
}
function _hqBuildFloorSpace(THREE, space, spec) {
  var id = hqFloorOf(space);
  if (id === 'lobby') return _hqBuildLobby(THREE, spec);
  if (id === 'chairman') return _hqBuildChairman(THREE, spec);
  if (id === 'meeting') return _hqBuildMeeting(THREE, spec);
  return null;
}
/* 楼层空间里的人样：大堂前台接待、等候客人跟走动的人；
 * 董事长办公室里办公与会客；会议室里围桌开会。人数照时段
 * 与座椅派生，只看样子，不进账。 */
function hqFloorPeopleOf(space, spec) {
  var id = hqFloorOf(space);
  var people = [];
  if (!spec || id === 'office') return people;
  if (id === 'lobby') {
    var L = spec.lobby;
    for (var r = 0; r < L.receptionists; r++) {
      people.push({ x: -1.3 + r * 2.6, z: _d3R4(L.frontDesk.z - 1),
        rotY: 0, pose: 'stand', variant: 2 + r * 7, hold: null,
        activityName: '前台接待' });
    }
    for (var w = 0; w < L.waitingGuests && w < L.sofas.length; w++) {
      people.push({ x: _d3R4(L.sofas[w].x + 0.1), z: L.sofas[w].z,
        rotY: Math.PI / 2, pose: 'sit', variant: 9 + w * 6, hold: 'phone',
        activityName: '等候引领' });
    }
    L.walkers.forEach(function (wk) {
      people.push({ x: wk.route[0].x, z: wk.route[0].z, rotY: Math.PI,
        pose: 'stand', variant: wk.variant, hold: wk.hold,
        route: wk.route, speed: wk.speed, activityName: '进门办事' });
    });
  } else if (id === 'chairman') {
    var C = spec.chairman;
    people.push({ x: 0, z: _d3R4(C.desk.z - 1.45), rotY: 0, pose: 'sit',
      variant: 1, hold: null, activityName: '董事长办公' });
    if (C.people > 1) {
      people.push({ x: _d3R4(C.guestSofas[0].x + 0.1),
        z: C.guestSofas[0].z, rotY: Math.PI / 2, pose: 'sit',
        variant: 12, hold: null, activityName: '会客商谈' });
    }
  } else if (id === 'meeting') {
    var M = spec.meeting;
    for (var i = 0; i < M.people && i < M.seatSpots.length; i++) {
      var s = M.seatSpots[i * 2 % M.seatSpots.length];
      people.push({ x: s.x, z: _d3R4(M.table.z + s.z), rotY: s.rotY,
        pose: 'sit', variant: (i * 4 + 5) % 24,
        hold: i % 4 === 2 ? 'phone' : null, activityName: '会议室开会' });
    }
  }
  return people;
}
var _hqThumbCache = Object.create(null);
function _hqBuildScene(THREE, stage, S, hooks) {
  hooks = hooks || {};
  var plan = S.plan;
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  /* 清晰度封顶，画不动时只往下调、不再往回升，不抢机器 */
  var pixelCap = Math.min(window.devicePixelRatio || 1, _hqVisual.pixelCap);
  var pixelNow = pixelCap;
  renderer.setPixelRatio(pixelNow);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  if (THREE.ACESFilmicToneMapping != null) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = _hqVisual.exposure;
  }
  stage.appendChild(renderer.domElement);
  var el = renderer.domElement;
  el.style.position = 'absolute'; el.style.inset = '0';
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbcdcf2);
  scene.fog = new THREE.Fog(0xd4e8f4, 85, 190);
  var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 160);
  var camRadius = Math.max(plan.cols, plan.rows) * 0.92;
  var cam = { theta: 0.55, phi: 0.9, radius: camRadius, tx: 0, tz: 0.5 };
  function applyCam() {
    var sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    camera.position.set(
      cam.tx + cam.radius * sp * Math.sin(cam.theta),
      Math.max(1.4, cam.radius * cp),
      cam.tz + cam.radius * sp * Math.cos(cam.theta));
    camera.lookAt(cam.tx, 0, cam.tz);
  }
  scene.add(new THREE.HemisphereLight(0xf2f8ff, 0xc4a87e, _hqVisual.hemi));
  var sun = new THREE.DirectionalLight(0xfff3da, _hqVisual.sun);
  sun.position.set(-14, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  var half = Math.max(plan.cols, plan.rows) / 2 + 4;
  sun.shadow.camera.left = -half; sun.shadow.camera.right = half;
  sun.shadow.camera.top = half; sun.shadow.camera.bottom = -half;
  sun.shadow.camera.near = 4; sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.04;
  if ('radius' in sun.shadow) sun.shadow.radius = _hqVisual.shadowRadius;
  scene.add(sun);
  var fill = new THREE.DirectionalLight(0xd8ecfa, _hqVisual.fill);
  fill.position.set(12, 12, -8);
  scene.add(fill);
  [[-plan.cols / 4, 0], [plan.cols / 4, -plan.rows / 5]].forEach(function (p) {
    var warm = new THREE.PointLight(0xffd9a0, 12, 16, 2);
    warm.position.set(p[0], 2.9, p[1]);
    scene.add(warm);
  });
  /* 数据墙的冷光洒在调度席位上，指挥区夜里也认得出来 */
  var cmdGlow = new THREE.PointLight(0x53b7f5, 8, 11, 2);
  cmdGlow.position.set(plan.cols / 2 - 4.5, 2.2, 1.2 - plan.rows / 2);
  scene.add(cmdGlow);
  var room = _hqBuildRoom(THREE, plan);
  scene.add(room);
  var furniture = new THREE.Group(); scene.add(furniture);
  var peopleGroup = new THREE.Group(); scene.add(peopleGroup);
  /* 大堂、董事长办公室、会议室的空间，进哪间现搭哪间，
   * 回办公层就收起来，办公层的摆法一分不动。 */
  var floorGroup = null;
  S.floor = hqFloorOf(S.floor);
  var peopleAnim = [];
  var ghost = null, selBox = null;
  var disposed = false, rafId = null, idleTimer = null;
  function safeDispose(fn) { try { fn(); } catch (e) {} }
  function disposeObj(o) {
    if (!o) return;
    o.traverse(function (n) {
      if (n.geometry) safeDispose(function () { n.geometry.dispose(); });
      if (n.material) {
        (Array.isArray(n.material) ? n.material : [n.material]).forEach(function (m) {
          ['map', 'bumpMap', 'emissiveMap'].forEach(function (k) {
            if (m[k]) safeDispose(function () { m[k].dispose(); });
          });
          safeDispose(function () { m.dispose(); });
        });
      }
    });
  }
  function clearGroup(gr) {
    while (gr.children.length) {
      var c = gr.children[0];
      gr.remove(c);
      disposeObj(c);
    }
  }
  function cellCenter(item) {
    var f = _hqFoot(item);
    return {
      x: item.x + f.w / 2 - plan.cols / 2,
      z: item.z + f.d / 2 - plan.rows / 2,
    };
  }
  /* 总部里的人：按当前摆法与时段上人，摆法或时段一变人跟
   * 着变；点选家具时不挡手（点选只认家具那一层）。 */
  function buildPeopleFrom(list) {
    clearGroup(peopleGroup);
    peopleAnim = [];
    var M = (typeof Decor3DModels !== 'undefined') ? Decor3DModels : null;
    list.forEach(function (p) {
      var person = null;
      if (M && typeof M.buildPerson === 'function') {
        /* 总部员工穿日常办公装，不穿门店的围裙与帽子 */
        var look = {};
        Object.keys(p).forEach(function (k) { look[k] = p[k]; });
        look.role = 'customer';
        try { person = M.buildPerson(THREE, look); } catch (e) { person = null; }
      }
      if (!person || !person.isObject3D) {
        var P = _hqPalette(THREE);
        person = new THREE.Group();
        _hqCyl(person, THREE, P.fabricGrey, 0.17, 0.21, 0.85, 0, p.pose === 'sit' ? 0.85 : 1.05, 0, 10);
        var head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10),
          P.mat(0xf2c9a4, 0.65));
        head.position.y = p.pose === 'sit' ? 1.45 : 1.68;
        person.add(head);
      }
      person.position.set(p.x, 0, p.z);
      person.rotation.y = p.rotY;
      person.traverse(function (n) {
        if (n.isMesh && n.castShadow !== false) { n.castShadow = true; n.receiveShadow = true; }
      });
      peopleGroup.add(person);
      peopleAnim.push({
        g: person,
        parts: (person.userData && person.userData.parts) || null,
        phase: (person.userData && typeof person.userData.phase === 'number')
          ? person.userData.phase : (p.variant || 0) * 0.7,
        pose: p.pose, hold: p.hold || null,
        route: (p.route && p.route.length >= 2) ? p.route : null,
        speed: p.speed || 0.8, baseRotY: p.rotY,
      });
    });
  }
  function buildPeople() {
    if (hqFloorOf(S.floor) !== 'office') { buildFloorPeople(); return; }
    buildPeopleFrom(hqDecorPeoplePlan(S.items, plan, S.peopleShift));
  }
  function floorSpec() {
    return hqLobbyOf({ plan: plan, items: S.items,
      appliedCost: S.appliedCost, shift: S.peopleShift });
  }
  function buildFloorPeople() {
    buildPeopleFrom(hqFloorPeopleOf(S.floor, floorSpec()));
  }
  /* 换楼层空间：办公层照旧整层办公区；去大堂、董事长
   * 办公室或会议室就收起办公家具，现搭那间屋子与里面的人，
   * 镜头挪到那间屋子的预设位。只换样子，不动摆法与价钱。 */
  function setFloor(next) {
    S.floor = hqFloorOf(next);
    var office = S.floor === 'office';
    room.visible = office;
    furniture.visible = office;
    if (floorGroup) {
      scene.remove(floorGroup);
      disposeObj(floorGroup);
      floorGroup = null;
    }
    if (!office) {
      floorGroup = _hqBuildFloorSpace(THREE, S.floor, floorSpec());
      if (floorGroup) scene.add(floorGroup);
      if (ghost) { scene.remove(ghost); disposeObj(ghost); ghost = null; }
      if (selBox) { scene.remove(selBox); disposeObj(selBox); selBox = null; }
    }
    buildPeople();
    var preset = hqFloorCamOf(S.floor, plan);
    cam.theta = preset.theta; cam.phi = preset.phi;
    cam.radius = preset.radius; cam.tx = preset.tx; cam.tz = preset.tz;
    applyCam();
    requestRender();
    return S.floor;
  }
  /* 沿空地走的人：工位、会议室、茶水区、前台之间来回，
   * 走到头停一停（开会、倒水、接访客）再往回，身子朝向
   * 走的方向，步子带着轻微起伏与摆臂。路线是摆法里走得
   * 通的空地，摆法堵死了就没有这条路，人不会穿桌子。 */
  function hqWalkAlong(a, t) {
    var pts = a.route;
    if (!a.routeLens) {
      a.routeLens = [0];
      var total = 0;
      for (var i = 1; i < pts.length; i++) {
        total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
        a.routeLens.push(total);
      }
      a.routeTotal = total;
    }
    if (!(a.routeTotal > 0.4)) return false;
    var pause = 2.2; /* 两头各停一会儿 */
    var cycle = a.routeTotal * 2 + pause * 2;
    var d = (t * a.speed + a.phase) % cycle;
    var along = d < a.routeTotal ? d
      : d < a.routeTotal + pause ? a.routeTotal
      : d < a.routeTotal * 2 + pause ? a.routeTotal * 2 + pause - d : 0;
    var seg = 1;
    while (seg < a.routeLens.length - 1 && a.routeLens[seg] < along) seg += 1;
    var segLen = Math.max(0.001, a.routeLens[seg] - a.routeLens[seg - 1]);
    var f = _d3Clamp((along - a.routeLens[seg - 1]) / segLen, 0, 1);
    var p0 = pts[seg - 1], p1 = pts[seg];
    var back = d >= a.routeTotal + pause && d < a.routeTotal * 2 + pause;
    a.g.position.x = p0.x + (p1.x - p0.x) * f;
    a.g.position.z = p0.z + (p1.z - p0.z) * f;
    var dx = (p1.x - p0.x) * (back ? -1 : 1);
    var dz = (p1.z - p0.z) * (back ? -1 : 1);
    if (dx || dz) {
      /* 转弯慢慢带过去，不在拐角猛地扭身子 */
      var want = Math.atan2(dx, dz);
      var diff = Math.atan2(Math.sin(want - a.g.rotation.y),
        Math.cos(want - a.g.rotation.y));
      a.g.rotation.y += diff * 0.16;
    }
    var moving = (d < a.routeTotal) ||
      (d >= a.routeTotal + pause && d < a.routeTotal * 2 + pause);
    a.walkPhase = moving ? t * 7 * a.speed + a.phase : 0;
    return moving;
  }
  function updateHqPeople(t) {
    for (var i = 0; i < peopleAnim.length; i++) {
      var a = peopleAnim[i], pt = a.parts;
      var breathe = Math.sin(t * 1.6 + a.phase);
      var walking = a.route ? hqWalkAlong(a, t) : false;
      a.g.position.y = walking
        ? Math.abs(Math.sin(a.walkPhase)) * 0.025
        : breathe * (a.pose === 'sit' ? 0.004 : 0.009);
      if (!pt) continue;
      if (pt.head) {
        pt.head.rotation.y = walking ? 0
          : Math.sin(t * 0.45 + a.phase * 1.7) * 0.14;
        pt.head.rotation.x = Math.sin(t * 0.8 + a.phase) * 0.04 +
          (a.pose === 'sit' ? 0.06 : 0);
      }
      if (pt.armL) pt.armL.rotation.x = pt.armLx + (walking
        ? Math.sin(a.walkPhase) * 0.26
        : Math.sin(t * 1.1 + a.phase) * 0.035);
      if (pt.armR) pt.armR.rotation.x = pt.armRx + (walking &&
          a.hold !== 'phone'
        ? Math.sin(a.walkPhase + Math.PI) * 0.26
        : Math.sin(t * 1.1 + a.phase + 1.3) * 0.035);
      if (pt.foreL) pt.foreL.rotation.x = pt.foreLx +
        Math.sin(t * 1.4 + a.phase + 0.6) * (a.pose === 'sit' ? 0.07 : 0.04);
      if (pt.foreR) pt.foreR.rotation.x = pt.foreRx +
        Math.sin(t * 1.4 + a.phase + 2.1) * (a.pose === 'sit' ? 0.07 : 0.04);
    }
  }
  function rebuild() {
    clearGroup(furniture);
    S.items.forEach(function (item) {
      var c = _hqById[item.id];
      if (!c) return;
      var piece = _hqBuildPiece(THREE, c);
      var ctr = cellCenter(item);
      piece.position.set(ctr.x, 0, ctr.z);
      piece.rotation.y = -((item.rot || 0) * Math.PI / 180);
      piece.traverse(function (n) { n.userData.hqUid = item.uid; });
      furniture.add(piece);
    });
    buildPeople();
    refreshSelection();
    updateGhost();
    requestRender();
  }
  function refreshSelection() {
    if (selBox) { scene.remove(selBox); disposeObj(selBox); selBox = null; }
    if (hqFloorOf(S.floor) !== 'office') { requestRender(); return; }
    var it = null;
    S.items.forEach(function (x) { if (String(x.uid) === String(S.selectedUid)) it = x; });
    if (!it) { requestRender(); return; }
    var f = _hqFoot(it), ctr = cellCenter(it);
    selBox = new THREE.Mesh(new THREE.BoxGeometry(f.w + 0.12, 0.06, f.d + 0.12),
      new THREE.MeshBasicMaterial({ color: 0x35c4e8, transparent: true, opacity: 0.5 }));
    selBox.position.set(ctr.x, 0.04, ctr.z);
    scene.add(selBox);
    if (hooks.onSelMoved) hooks.onSelMoved();
    requestRender();
  }
  function ghostOkAt(cell) {
    if (!cell || !S.placingId) return false;
    var cand = { uid: '__ghost', id: S.placingId, x: cell.x, z: cell.z, rot: S.placingRot };
    return hqDecorValidate(S.items.concat([cand]), plan).ok;
  }
  function updateGhost() {
    if (ghost) { scene.remove(ghost); disposeObj(ghost); ghost = null; }
    if (hqFloorOf(S.floor) !== 'office' || !S.placingId || !S.ghostCell) {
      requestRender(); return;
    }
    var c = _hqById[S.placingId];
    ghost = _hqBuildPiece(THREE, c);
    var cand = { id: S.placingId, x: S.ghostCell.x, z: S.ghostCell.z, rot: S.placingRot };
    var ctr = cellCenter(cand);
    ghost.position.set(ctr.x, 0.02, ctr.z);
    ghost.rotation.y = -((S.placingRot || 0) * Math.PI / 180);
    var ok = ghostOkAt(S.ghostCell);
    S.ghostOk = ok;
    ghost.traverse(function (n) {
      if (n.isMesh) {
        n.material = new THREE.MeshBasicMaterial({
          color: ok ? 0x35e0a1 : 0xff7a6b, transparent: true, opacity: 0.45 });
        n.castShadow = false;
      }
    });
    scene.add(ghost);
    requestRender();
  }
  function projectToScreen(wx, wz) {
    var v = new THREE.Vector3(wx, 1.2, wz);
    v.project(camera);
    var r = el.getBoundingClientRect();
    return { x: (v.x * 0.5 + 0.5) * r.width, y: (-v.y * 0.5 + 0.5) * r.height };
  }
  /* 缩略图：借同一块画布离屏渲一张家具小图，逐件排队画，
   * 画好一张通知界面换上，画完恢复总部画面。 */
  var thumbQueue = [], thumbBusy = false;
  function makeThumbs(onProgress) {
    if (thumbBusy) return;
    thumbQueue = HQDECOR_CATALOG.filter(function (c) { return !_hqThumbCache[c.id]; });
    if (!thumbQueue.length) return;
    thumbBusy = true;
    var tScene = new THREE.Scene();
    tScene.background = new THREE.Color(0xe9e0cf);
    tScene.add(new THREE.HemisphereLight(0xf2f8ff, 0xc4a87e, 1.25));
    var tSun = new THREE.DirectionalLight(0xfff1d6, 2);
    tSun.position.set(4, 7, 5);
    tScene.add(tSun);
    var tCam = new THREE.PerspectiveCamera(36, 1.35, 0.1, 60);
    var savedSize = { w: el.width, h: el.height };
    function step() {
      if (disposed || !thumbQueue.length) {
        thumbBusy = false;
        safeDispose(function () { disposeObj(tScene); });
        if (!disposed) {
          renderer.setSize(stage.clientWidth || 800, stage.clientHeight || 600);
          resize();
        }
        return;
      }
      var c = thumbQueue.shift();
      var piece = _hqBuildPiece(THREE, c);
      tScene.add(piece);
      var dist = Math.max(c.w, c.d) * 1.9 + 2.2;
      tCam.position.set(dist * 0.72, dist * 0.62, dist * 0.85);
      tCam.lookAt(0, 0.55, 0);
      try {
        renderer.setSize(270, 200);
        renderer.render(tScene, tCam);
        _hqThumbCache[c.id] = el.toDataURL('image/png');
      } catch (e) {}
      tScene.remove(piece);
      disposeObj(piece);
      if (onProgress) onProgress();
      /* 每画完一张先把总部画面恢复出来再画下一张：缩略图排队
       * 期间主场景不能一直黑着（软件渲染下 24 张要画很久）。 */
      try {
        renderer.setSize(stage.clientWidth || 800, stage.clientHeight || 600);
        camera.aspect = (stage.clientWidth || 800) / (stage.clientHeight || 600);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      } catch (e) {}
      setTimeout(step, 30);
    }
    try { renderer.render(scene, camera); } catch (e) {}
    setTimeout(step, 30);
  }
  /* 指针：左键拖转视角、右键/中键拖挪视角、滚轮缩放、
   * 点地面放家具、点家具选中。 */
  var ray = new THREE.Raycaster();
  var groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pointerCell(e) {
    var r = el.getBoundingClientRect();
    var nd = new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(nd, camera);
    var pt = new THREE.Vector3();
    if (!ray.ray.intersectPlane(groundPlane, pt)) return null;
    var cx = Math.floor(pt.x + plan.cols / 2);
    var cz = Math.floor(pt.z + plan.rows / 2);
    if (S.placingId) {
      var f = _hqFoot({ id: S.placingId, rot: S.placingRot });
      cx = Math.min(cx, plan.cols - f.w);
      cz = Math.min(cz, plan.rows - f.d);
      cx = Math.max(0, cx); cz = Math.max(0, cz);
    }
    return { x: cx, z: cz };
  }
  function pickUid(e) {
    var r = el.getBoundingClientRect();
    var nd = new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(nd, camera);
    var hits = ray.intersectObjects(furniture.children, true);
    for (var i = 0; i < hits.length; i++) {
      var uid = hits[i].object.userData && hits[i].object.userData.hqUid;
      if (uid != null) return uid;
    }
    return null;
  }
  var drag = null;
  el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  el.addEventListener('pointerdown', function (e) {
    drag = { x: e.clientX, y: e.clientY, button: e.button, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
  });
  el.addEventListener('pointermove', function (e) {
    if (S.placingId && !drag) {
      var cell = pointerCell(e);
      if (cell && (!S.ghostCell || cell.x !== S.ghostCell.x || cell.z !== S.ghostCell.z)) {
        S.ghostCell = cell;
        updateGhost();
      }
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (!drag.moved) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.button === 2 || drag.button === 1 || e.shiftKey) {
      var scale = cam.radius / 420;
      var sin = Math.sin(cam.theta), cos = Math.cos(cam.theta);
      cam.tx -= (dx * cos - dy * sin) * scale;
      cam.tz += (dx * sin + dy * cos) * scale;
      cam.tx = _d3Clamp(cam.tx, -plan.cols / 2, plan.cols / 2);
      cam.tz = _d3Clamp(cam.tz, -plan.rows / 2, plan.rows / 2);
    } else {
      cam.theta -= dx * 0.005;
      cam.phi = _d3Clamp(cam.phi - dy * 0.004, 0.14, 1.35);
    }
    applyCam();
    if (hooks.onSelMoved) hooks.onSelMoved();
    requestRender();
  });
  function endPointer(e) {
    if (!drag) return;
    var wasClick = !drag.moved && drag.button === 0;
    drag = null;
    if (!wasClick) return;
    /* 大堂、董事长办公室与会议室只看看样子，点地面不摆家具 */
    if (hqFloorOf(S.floor) !== 'office') return;
    if (S.placingId) {
      var cell = pointerCell(e);
      if (cell && hooks.onPlace) hooks.onPlace(cell);
      return;
    }
    var uid = pickUid(e);
    if (hooks.onPick) hooks.onPick(uid);
  }
  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', function () { drag = null; });
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    cam.radius = _d3Clamp(cam.radius * (e.deltaY > 0 ? 1.1 : 0.9), 7, camRadius * 1.7);
    applyCam();
    if (hooks.onSelMoved) hooks.onSelMoved();
    requestRender();
  }, { passive: false });
  function resize() {
    if (disposed || thumbBusy) return;
    var w = stage.clientWidth || 800, h = stage.clientHeight || 600;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestRender();
  }
  var ro = (typeof ResizeObserver !== 'undefined') ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(stage);
  window.addEventListener('resize', resize);
  var reduceMotion = false;
  try {
    reduceMotion = !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {}
  /* 人物动作帧率自适应：画得快就顺一点（约 16 帧/秒，走路
   * 不卡顿），画得慢就自动降帧，不跟老板抢机器；减少动态
   * 偏好下完全静止，只在摆家具/转视角时画。 */
  var idleMs = 62;
  function renderOnce() {
    rafId = null;
    if (disposed || thumbBusy) return;
    var t0 = performance.now();
    if (!reduceMotion) updateHqPeople(t0 / 1000);
    renderer.render(scene, camera);
    var costMs = performance.now() - t0;
    if (costMs > 34) {
      idleMs = Math.min(250, idleMs + 31);
      /* 实在画不动就降一档清晰度，只降不升，保住流畅 */
      if (pixelNow > 1) {
        pixelNow = Math.max(1, pixelNow - 0.25);
        renderer.setPixelRatio(pixelNow);
        renderer.setSize(stage.clientWidth || 800, stage.clientHeight || 600);
      }
    } else if (costMs < 16 && idleMs > 62) idleMs = Math.max(62, idleMs - 16);
    if (hooks.onSelMoved) hooks.onSelMoved();
    if (S.roam) {
      cam.theta += 0.0032;
      applyCam();
      rafId = requestAnimationFrame(renderOnce);
    }
  }
  function requestRender() {
    if (disposed || rafId != null || thumbBusy) return;
    rafId = requestAnimationFrame(renderOnce);
  }
  function idleTick() {
    idleTimer = null;
    if (disposed || reduceMotion) return;
    if (!document.hidden && peopleAnim.length && !S.roam) requestRender();
    idleTimer = setTimeout(idleTick, idleMs);
  }
  applyCam();
  resize();
  rebuild();
  if (!reduceMotion) idleTimer = setTimeout(idleTick, idleMs);
  return {
    rebuild: rebuild,
    refreshSelection: refreshSelection,
    updateGhost: updateGhost,
    makeThumbs: makeThumbs,
    projectToScreen: projectToScreen,
    cellCenterOf: function (item) { return cellCenter(item); },
    viewIso: function () {
      var preset = hqFloorCamOf(S.floor, plan);
      cam.theta = preset.theta; cam.phi = preset.phi;
      cam.radius = preset.radius; cam.tx = preset.tx; cam.tz = preset.tz;
      applyCam(); requestRender();
    },
    setFloor: function (next) { return setFloor(next); },
    floorOf: function () { return hqFloorOf(S.floor); },
    viewTop: function () {
      cam.theta = 0; cam.phi = 0.14; cam.radius = camRadius + 2;
      cam.tx = 0; cam.tz = 0; applyCam(); requestRender();
    },
    setRoam: function (on) { if (on) requestRender(); },
    /* 切时段只换人聚在哪儿、往哪儿走，家具与摆法不动 */
    setPeopleShift: function (shiftId) {
      S.peopleShift = hqDecorShiftOf(shiftId).id;
      buildPeople();
      requestRender();
    },
    dispose: function () {
      disposed = true;
      S.roam = false;
      peopleAnim = [];
      if (rafId != null) cancelAnimationFrame(rafId);
      if (idleTimer != null) clearTimeout(idleTimer);
      if (ro) safeDispose(function () { ro.disconnect(); });
      window.removeEventListener('resize', resize);
      safeDispose(function () { clearGroup(furniture); });
      safeDispose(function () { clearGroup(peopleGroup); });
      if (floorGroup) safeDispose(function () { disposeObj(floorGroup); });
      if (selBox) safeDispose(function () { disposeObj(selBox); });
      if (ghost) safeDispose(function () { disposeObj(ghost); });
      safeDispose(function () { disposeObj(room); });
      if (sun.shadow && sun.shadow.map) {
        safeDispose(function () { sun.shadow.map.dispose(); });
        sun.shadow.map = null;
      }
      safeDispose(function () { renderer.dispose(); });
      safeDispose(function () { if (renderer.forceContextLoss) renderer.forceContextLoss(); });
      if (el.parentNode) el.parentNode.removeChild(el);
    },
  };
}
/* ================= 界面：全屏摆总部 =================
 * 顶部标题与工具条、右侧家具库、底部数据条，与门店装修同一
 * 副样子。编辑中的摆法是副本，点「应用装修」之前总部里
 * 一分一毫不动。左键拖动转视角、滚轮缩放、右键拖动挪视角；
 * 点家具卡再点地面放下，点已摆的家具浮出旋转/拆除。 */
var _hqCatColor = { work: '#b07a3f', meet: '#2e6d8c', receive: '#c06a4a',
  storage: '#7a8699', green: '#4c9a4c' };
function openHqDecor3D() {
  if (typeof document === 'undefined' || !document.body) return false;
  hqDecorEnsure();
  var plan = hqDecorPlanOf();
  var applied = _hqState(false);
  var old = document.getElementById('hqDecorRoot');
  if (old) {
    try { if (old._hqClose) old._hqClose(true); else old.remove(); } catch (e) {}
  }
  var deptLine = '';
  try {
    var depts = (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) ? DEPTS : [];
    deptLine = depts.map(function (d) {
      var n = plan.byDept[d.id];
      return d.name.replace('管理中心', '').replace('中心', '') + ' ' +
        (typeof n === 'number' ? n : d.hc) + ' 人';
    }).join('、');
  } catch (e2) {}
  var S = {
    items: (applied && Array.isArray(applied.items))
      ? _hqCloneItems(applied.items) : hqDecorDefaultLayout(plan),
    appliedCost: (applied && typeof applied.appliedCost === 'number')
      ? applied.appliedCost : _hqDefaultOf(plan).metrics.cost,
    cat: 'work', placingId: null, placingRot: 0, ghostCell: null, ghostOk: false,
    selectedUid: null, roam: false, plan: plan,
    peopleShift: hqDecorShiftOf().id, /* 默认看游戏里现在这时候的样子 */
    floor: 'office', /* 进来先到办公层，楼层只记当次打开 */
    undoStack: [], redoStack: [], closed: false,
  };
  var root = document.createElement('div');
  root.id = 'hqDecorRoot';
  root.innerHTML =
    '<style>' +
    '#hqDecorRoot{position:fixed;inset:0;z-index:1200;background:#081426;color:#dcebf7;' +
    'font-family:"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column}' +
    '#hqDecorRoot *{box-sizing:border-box}' +
    '.hq3-top{display:flex;align-items:center;gap:14px;padding:10px 16px;background:linear-gradient(180deg,#10263f,#0b1c30);border-bottom:1px solid #8a6d2f;flex-wrap:wrap}' +
    '.hq3-title{font-size:19px;font-weight:700;letter-spacing:.5px;color:#f2d492}' +
    '.hq3-store{color:#8fd8f2;font-size:13px;border:1px solid #24506e;border-radius:14px;padding:3px 10px}' +
    '.hq3-tools{display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;align-items:center}' +
    '.hq3-shiftlabel{color:#8fd8f2;font-size:12.5px;font-weight:700}' +
    '.hq3-btn{background:#14304c;color:#cfe6f5;border:1px solid #26506f;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:13px}' +
    '.hq3-btn:hover{background:#1a3f61}.hq3-btn.on{background:#0e6d8c;border-color:#35c4e8;color:#fff}' +
    '.hq3-btn:disabled{opacity:.4;cursor:default}' +
    '.hq3-floor{min-height:44px;min-width:44px;padding:10px 14px;font-size:13.5px}' +
    '.hq3-floorinfo{margin:0 14px 10px;color:#cfe6f5;font-size:13px;line-height:1.65;' +
    'background:linear-gradient(180deg,#12304c,#0f2740);border:1px solid #8a6d2f;' +
    'border-radius:10px;padding:11px 13px;display:none}' +
    '.hq3-floorinfo h4{margin:0 0 6px;font-size:15px;color:#f2d492}' +
    '.hq3-main{flex:1;display:flex;min-height:0}' +
    '.hq3-stage{flex:1;position:relative;min-width:0;background:radial-gradient(120% 100% at 50% 0%,#1a4066 0%,#0c1e33 70%)}' +
    '.hq3-stage canvas{display:block}' +
    '.hq3-hint{position:absolute;z-index:5;left:50%;top:12px;transform:translateX(-50%);background:rgba(8,24,42,.88);' +
    'border:1px solid #2b5a7d;border-radius:16px;padding:6px 14px;font-size:13px;display:none;align-items:center;gap:10px;white-space:nowrap}' +
    '.hq3-selbar{position:absolute;background:rgba(8,24,42,.92);border:1px solid #35c4e8;border-radius:10px;' +
    'padding:6px 8px;display:none;align-items:center;gap:8px;font-size:13px;transform:translate(-50%,-130%);white-space:nowrap;z-index:5}' +
    '.hq3-loading{position:absolute;z-index:4;inset:0;display:flex;align-items:center;justify-content:center;color:#9fc6dd;font-size:15px;text-align:center;padding:20px}' +
    '.hq3-side{width:318px;flex:none;background:#0d2138;border-left:1px solid #1e3a56;display:flex;flex-direction:column;min-height:0}' +
    '.hq3-side h3{margin:12px 14px 8px;font-size:16px}' +
    '.hq3-plan{margin:0 14px 10px;color:#9fc6dd;font-size:12.5px;line-height:1.6;' +
    'background:linear-gradient(180deg,#12304c,#0f2740);border:1px solid #234a6b;' +
    'border-radius:10px;padding:9px 11px;max-height:118px;overflow-y:auto}' +
    '.hq3-plan b{color:#f2c14e}' +
    '.hq3-depts{margin:0 14px 10px;border:1px solid #8a6d2f;border-radius:10px;background:linear-gradient(180deg,#10263f,#0c1e33);padding:9px 11px}' +
    '.hq3-depts h4{margin:0 0 8px;font-size:13.5px;color:#f2d492}' +
    '.hq3-deptlist{max-height:186px;overflow-y:auto;display:flex;flex-direction:column;gap:7px}' +
    '.hq3-dept{background:rgba(20,48,76,.72);border:1px solid #234a6b;border-left:3px solid #d4ab52;border-radius:8px;padding:7px 9px;font-size:12.5px;color:#cfe6f5}' +
    '.hq3-dept .nm{font-weight:700;color:#fff;font-size:13px}' +
    '.hq3-dept .lv{color:#f2c14e;font-weight:700;margin-left:6px}' +
    '.hq3-dept .sub{color:#9fc6dd;margin-top:2px;line-height:1.5}' +
    '.hq3-deptrow{display:flex;gap:9px;align-items:flex-start}' +
    '.hq3-deptmain{flex:1;min-width:0}' +
    '.hq3-dept .eff{color:#7BC98F;font-weight:700}' +
    '.hq3-ops{display:flex;align-items:center;gap:26px;padding:8px 16px;background:linear-gradient(180deg,#0e2a47,#0a1c30);border-top:1px solid #8a6d2f;flex-wrap:wrap;font-size:12.5px;color:#9fc6dd}' +
    '.hq3-ops b{color:#f2d492;font-size:16px}' +
    '.hq3-ops .good{color:#7BC98F}.hq3-ops .bad{color:#ff7a6b}' +
    '.hq3-tabs{display:flex;gap:4px;padding:0 10px;flex-wrap:wrap}' +
    '.hq3-tab{background:transparent;color:#9fc6dd;border:none;border-bottom:2px solid transparent;padding:6px 7px;cursor:pointer;font-size:13px}' +
    '.hq3-tab.on{color:#35c4e8;border-bottom-color:#35c4e8;font-weight:700}' +
    '.hq3-cards{flex:1;overflow-y:auto;padding:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:start}' +
    '.hq3-card{background:linear-gradient(180deg,#14304e,#10263f);border:1px solid #234a6b;border-radius:12px;padding:8px;cursor:pointer;text-align:left;color:#dcebf7;width:100%}' +
    '.hq3-card:hover{border-color:#35c4e8}.hq3-card.on{border-color:#35c4e8;background:#0e3a54;box-shadow:0 0 0 1px #35c4e8 inset}' +
    '.hq3-swatch{height:88px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;color:rgba(255,255,255,.92);margin-bottom:8px}' +
    '.hq3-thumb{height:88px;border-radius:9px;margin-bottom:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;' +
    'background:radial-gradient(90% 110% at 50% 18%,#3d6486 0%,#1d3d5c 55%,#122c47 100%)}' +
    '.hq3-thumb img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))}' +
    '.hq3-card .nm{font-size:14px;font-weight:700;line-height:1.3}' +
    '.hq3-card .pr{color:#f2c14e;font-size:13px;margin-top:3px}' +
    '.hq3-card .ds{color:#9fc6dd;font-size:12px;margin-top:2px;line-height:1.45}' +
    '.hq3-tpl{border-top:1px solid #1e3a56;padding:10px 14px;max-height:196px;overflow-y:auto}' +
    '.hq3-tpl h4{margin:0 0 8px;font-size:13px;color:#9fc6dd}' +
    '.hq3-tplrow{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;' +
    'background:linear-gradient(180deg,#14304e,#10263f);border:1px solid #234a6b;border-radius:10px;padding:7px 8px}' +
    '.hq3-tplrow .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}' +
    '.hq3-bottom{display:flex;align-items:center;gap:18px;padding:10px 16px;background:#0b1c30;border-top:1px solid #1e3a56;flex-wrap:wrap}' +
    '.hq3-stats{display:flex;gap:20px;flex-wrap:wrap;font-size:13px;color:#9fc6dd}' +
    '.hq3-stats b{color:#fff;font-size:15px}' +
    '.hq3-stats .gold{color:#f2c14e}.hq3-stats .bad{color:#ff7a6b}' +
    '.hq3-bar{width:150px;height:6px;background:#1c3a57;border-radius:3px;overflow:hidden;display:inline-block;vertical-align:middle;margin-left:6px}' +
    '.hq3-bar i{display:block;height:100%;background:#35c4e8}' +
    '.hq3-actions{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}' +
    '.hq3-apply{background:linear-gradient(180deg,#f6c453,#e09a1f);color:#3a2703;border:none;border-radius:8px;padding:8px 18px;font-weight:700;cursor:pointer;font-size:14px}' +
    '.hq3-save{background:#0e6d8c;color:#fff;border:1px solid #35c4e8;border-radius:8px;padding:8px 14px;cursor:pointer;font-size:13px}' +
    '.hq3-toast{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(8,24,42,.94);' +
    'border:1px solid #35c4e8;border-radius:10px;padding:9px 16px;font-size:14px;display:none;max-width:86%;text-align:center;z-index:6}' +
    '@media (max-width:900px){.hq3-side{width:240px}.hq3-title{font-size:16px}}' +
    '</style>' +
    '<div class="hq3-top">' +
      '<div class="hq3-title">行无疆总部 · 进总部装修</div>' +
      '<span class="hq3-store">' + plan.area + '㎡ · ' + plan.tierName +
        ' · 在册总部员工 ' + plan.staffNeed + ' 人</span>' +
      '<div class="hq3-tools">' +
        '<span class="hq3-shiftlabel">去看看</span>' +
        HQ_FLOOR_SPACES.map(function (f) {
          return '<button class="hq3-btn hq3-floor' +
            (S.floor === f.id ? ' on' : '') + '" data-floor="' + f.id +
            '" aria-pressed="' + (S.floor === f.id ? 'true' : 'false') +
            '">' + f.name + '</button>';
        }).join('') +
        '<span class="hq3-shiftlabel">总部这时候</span>' +
        HQDECOR_SHIFTS.map(function (s) {
          return '<button class="hq3-btn' + (S.peopleShift === s.id ? ' on' : '') +
            '" data-shift="' + s.id + '" aria-pressed="' +
            (S.peopleShift === s.id ? 'true' : 'false') + '">' + s.name + '</button>';
        }).join('') +
        '<button class="hq3-btn" data-act="iso">等轴视角</button>' +
        '<button class="hq3-btn" data-act="top">俯视全楼</button>' +
        '<button class="hq3-btn" data-act="roam">四处走走看看</button>' +
        '<button class="hq3-btn" data-act="close">关闭 ✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="hq3-main">' +
      '<div class="hq3-stage" id="hq3Stage">' +
        '<div class="hq3-loading" id="hq3Loading">正在把总部搬进来…</div>' +
        '<div class="hq3-hint" id="hq3Hint"></div>' +
        '<div class="hq3-selbar" id="hq3Selbar"></div>' +
        '<div class="hq3-toast" id="hq3Toast"></div>' +
      '</div>' +
      '<div class="hq3-side">' +
        '<h3>总部各区，一起布置</h3>' +
        '<div class="hq3-plan">总部在册 <b>' + plan.staffNeed + ' 人</b>，楼面 <b>' + plan.area + '㎡</b>，工位要够' +
          '大家坐。' + (deptLine ? '各中心人数：' + _d3Esc(deptLine) + '。' : '') +
          '访客进门先在接待前台登记、品牌墙正对大门；各中心在开放办公区' +
          '挨着排，指挥大屏区单独一角、数据墙盯着各家门店，会议与培训在里侧，' +
          '老板办公室最安静，茶水休息与档案机房' +
          '分在两角。墨绿、原木、暖白与黄铜，和门店一副样子。' +
          '现有办公室本就是装好的，照现在的样子应用不花钱，摆得更气派' +
          '只补多花的差额。大家会在工位、会议室、茶水区与前台之间' +
          '走动，点上面「总部这时候」看看各个时段的样子。' +
          '点顶栏还能去大堂、董事长办公室与会议室看看，摆家具回办公层。</div>' +
        '<div class="hq3-depts"><h4>总部部门与人员</h4>' +
        '<div class="hq3-deptlist" id="hq3Depts"></div></div>' +
        '<div class="hq3-floorinfo" id="hq3FloorInfo"></div>' +
        '<div class="hq3-tabs" id="hq3Tabs"></div>' +
        '<div class="hq3-cards" id="hq3Cards"></div>' +
        '<div class="hq3-tpl" id="hq3TplBox"><h4>已存摆法模板（套用先换过来看看，应用才花钱）</h4>' +
        '<div id="hq3Tpls"></div></div>' +
      '</div>' +
    '</div>' +
    '<div class="hq3-ops" id="hq3Ops"></div>' +
    '<div class="hq3-bottom">' +
      '<div class="hq3-stats" id="hq3Stats"></div>' +
      '<div class="hq3-actions">' +
        '<button class="hq3-btn" data-act="undo">撤销</button>' +
        '<button class="hq3-btn" data-act="redo">重做</button>' +
        '<button class="hq3-save" data-act="template">保存模板</button>' +
        '<button class="hq3-apply" data-act="apply">应用装修</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);
  function $(id) { return root.querySelector('#' + id); }
  var toastTimer = null;
  function toast(text) {
    var el = $('hq3Toast');
    el.textContent = text;
    el.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.display = 'none'; }, 4200);
  }
  function metrics() { return hqDecorMetrics(S.items, S.plan); }
  function pushUndo() {
    S.undoStack.push(JSON.stringify(S.items));
    if (S.undoStack.length > 50) S.undoStack.shift();
    S.redoStack.length = 0;
  }
  function selectedItem() {
    for (var i = 0; i < S.items.length; i++) {
      if (String(S.items[i].uid) === String(S.selectedUid)) return S.items[i];
    }
    return null;
  }
  var sceneApi = null;
  function renderTabs() {
    $('hq3Tabs').innerHTML = HQDECOR_CATS.map(function (c) {
      return '<button class="hq3-tab' + (S.cat === c.id ? ' on' : '') +
        '" data-cat="' + c.id + '">' + c.name + '</button>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('.hq3-tab'), function (b) {
      b.onclick = function () { S.cat = b.getAttribute('data-cat'); renderTabs(); renderCards(); };
    });
  }
  function renderCards() {
    var list = HQDECOR_CATALOG.filter(function (c) { return c.cat === S.cat; });
    $('hq3Cards').innerHTML = list.map(function (c) {
      var attr = c.seats > 0 ? ('工位 ' + c.seats + ' 个')
        : c.meet > 0 ? ('能坐 ' + c.meet + ' 人') : c.desc;
      var thumb = _hqThumbCache[c.id];
      var pic = thumb
        ? '<div class="hq3-thumb"><img src="' + thumb + '" alt="' + _d3Esc(c.name) + '"></div>'
        : '<div class="hq3-swatch" style="background:linear-gradient(145deg,' +
          _hqCatColor[c.cat] + ',#122c47)">' + _d3Esc(c.name.charAt(0)) + '</div>';
      return '<button class="hq3-card' + (S.placingId === c.id ? ' on' : '') +
        '" data-id="' + c.id + '">' + pic +
        '<div class="nm">' + _d3Esc(c.name) + '</div>' +
        '<div class="pr">造价 ' + _d3Money(c.price) + '</div>' +
        '<div class="ds">' + _d3Esc(attr) + ' · 占地 ' + c.w + '×' + c.d + '</div>' +
        ((c.seats > 0 || c.meet > 0)
          ? '<div class="ds">' + _d3Esc(c.desc) + '</div>' : '') +
      '</button>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('.hq3-card'), function (b) {
      b.onclick = function () {
        if (hqFloorOf(S.floor) !== 'office') return;
        var id = b.getAttribute('data-id');
        if (S.placingId === id) { cancelPlacing(); return; }
        S.placingId = id;
        S.placingRot = 0;
        S.selectedUid = null;
        renderCards(); refreshHint(); refreshSelbar();
        if (sceneApi) sceneApi.updateGhost();
      };
    });
  }
  function renderTemplates() {
    var tpls = _hqTemplates() || [];
    $('hq3Tpls').innerHTML = tpls.length ? tpls.map(function (t, i) {
      var m = hqDecorMetrics(t.items, S.plan);
      return '<div class="hq3-tplrow"><span class="nm">' + _d3Esc(t.name) +
        ' · ' + m.seats + ' 工位 · ' + _d3Money(m.cost) + '</span>' +
        '<button class="hq3-btn" data-tpl="' + i + '">套用</button>' +
        '<button class="hq3-btn" data-tpldel="' + i + '">删</button></div>';
    }).join('') : '<div style="color:#9fc6dd;font-size:12.5px">还没有存过摆法，' +
      '摆出一套顺手的就存下来，下次一键套用。</div>';
    Array.prototype.forEach.call(root.querySelectorAll('[data-tpl]'), function (b) {
      b.onclick = function () {
        var t = (_hqTemplates() || [])[+b.getAttribute('data-tpl')];
        if (!t) return;
        if (!hqDecorValidate(t.items, S.plan).ok) {
          toast('「' + t.name + '」是给更大的总部摆的，现在的楼面摆不下，换一套试试。');
          return;
        }
        pushUndo();
        S.items = _hqCloneItems(t.items);
        S.selectedUid = null;
        cancelPlacing();
        afterItemsChange();
        toast('已套用「' + t.name + '」先看看，满意了点「应用装修」才花钱。');
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-tpldel]'), function (b) {
      b.onclick = function () {
        var arr = _hqTemplates();
        if (arr) arr.splice(+b.getAttribute('data-tpldel'), 1);
        renderTemplates();
      };
    });
  }
  /* 右侧部门面板与底部数据条：数字都读总部真账——在岗与
   * 编制、办事效率、部门月预算、覆盖门店、办公环境加成。 */
  function renderOps() {
    var ops = hqDecorOpsSummary();
    var deptEl = $('hq3Depts');
    if (deptEl) {
      deptEl.innerHTML = ops.depts.length ? ops.depts.map(function (d) {
        var thumb = (typeof hqDeptThumbHTML === 'function')
          ? hqDeptThumbHTML(d, 74, 52) : '';
        return '<div class="hq3-dept"><div class="hq3-deptrow">' + thumb +
          '<div class="hq3-deptmain"><span class="nm">' + _d3Esc(d.name) +
          '</span><span class="lv">Lv.' + d.level + '</span>' +
          '<div class="sub">' + _d3Esc(d.lead) + '<br>在岗 ' + d.onDuty +
          ' / ' + d.cap + ' 人 · 效率 <span class="eff">' + d.eff +
          '%</span> · 月预算 ¥' + d.budgetWan + ' 万（已用 ' + d.usedPct +
          '%）</div></div></div></div>';
      }).join('') : '<div class="hq3-dept">各中心的人还没到齐。</div>';
    }
    var opsEl = $('hq3Ops');
    if (opsEl) {
      var bonusCls = ops.bonusPct > 0 ? 'good' : ops.bonusPct < 0 ? 'bad' : '';
      opsEl.innerHTML =
        '<span>总部员工总数 <b>' + ops.staff + ' / ' + ops.staffCap +
          ' 人</b>（满编率 ' + Math.round(ops.fillRate * 100) + '%）</span>' +
        '<span>总部运营效率 <b>' + ops.effAvg + '%</b></span>' +
        '<span>日常运转成本 <b>¥' + ops.budgetMonthlyWan +
          ' 万/月</b>（各中心月预算合计）</span>' +
        '<span>覆盖门店 <b>' + ops.stores + ' 家</b>（本市 ' +
          ops.storesGz + ' 家）</span>' +
        '<span>总部办公加成 <b class="' + bonusCls + '">' +
          (ops.bonusPct > 0 ? '+' : '') + ops.bonusPct.toFixed(1) +
          '%</b>（摆得越舒服，大家办事越顺）</span>';
    }
  }
  function refreshStats() {
    var m = metrics();
    var diff = Math.max(0, m.cost - S.appliedCost);
    var over = m.cost > m.budgetLimit;
    var seatBad = m.seats < m.staffNeed;
    $('hq3Stats').innerHTML =
      '<span>整套造价 <b class="' + (over ? 'bad' : 'gold') + '">' +
        _d3Money(m.cost) + '</b> / 预算 ' + _d3Money(m.budgetLimit) +
        '<span class="hq3-bar"><i style="width:' +
        Math.min(100, Math.round(m.cost / m.budgetLimit * 100)) + '%"></i></span></span>' +
      '<span>这次要补 <b>' + _d3Money(diff) + '</b></span>' +
      '<span>工位 <b class="' + (seatBad ? 'bad' : '') + '">' + m.seats +
        '</b> / 在册 ' + m.staffNeed + ' 人</span>' +
      '<span>会议培训能坐 <b>' + m.meetCap + '</b> 人</span>' +
      '<span>环境舒适度 <b>' + m.comfort.toFixed(2) + '</b></span>' +
      '<span>动线通畅度 <b>' + m.flow + '</b></span>' +
      '<span>分区 ' + m.zones.map(function (zn) { return zn.name; }).join(' · ') + '</span>';
    renderOps();
  }
  function refreshHint() {
    var el = $('hq3Hint');
    if (!S.placingId) { el.style.display = 'none'; el.innerHTML = ''; return; }
    var c = _hqById[S.placingId];
    el.style.display = 'flex';
    el.innerHTML = '<span>正在摆放「' + _d3Esc(c.name) + '」：点地面放下，拖动转视角</span>' +
      '<button class="hq3-btn" id="hq3HintRot">旋转90°</button>' +
      '<button class="hq3-btn" id="hq3HintOff">不摆了</button>';
    $('hq3HintRot').onclick = function () {
      S.placingRot = (S.placingRot + 90) % 360;
      if (sceneApi) sceneApi.updateGhost();
    };
    $('hq3HintOff').onclick = cancelPlacing;
  }
  function refreshSelbar() {
    var el = $('hq3Selbar');
    var it = selectedItem();
    if (!it) { el.style.display = 'none'; el.innerHTML = ''; return; }
    var c = _hqById[it.id];
    el.style.display = 'flex';
    el.innerHTML = '<span>' + _d3Esc(c.name) + '</span>' +
      '<button class="hq3-btn" id="hq3SelRot">旋转90°</button>' +
      '<button class="hq3-btn" id="hq3SelDel">拆除</button>' +
      '<button class="hq3-btn" id="hq3SelOff">✕</button>';
    $('hq3SelRot').onclick = rotateSelected;
    $('hq3SelDel').onclick = removeSelected;
    $('hq3SelOff').onclick = function () {
      S.selectedUid = null; refreshSelbar();
      if (sceneApi) sceneApi.refreshSelection();
    };
    positionSelbar();
  }
  function positionSelbar() {
    var it = selectedItem();
    if (!it || !sceneApi) return;
    var ctr = sceneApi.cellCenterOf(it);
    var p = sceneApi.projectToScreen(ctr.x, ctr.z);
    var el = $('hq3Selbar');
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
  }
  function cancelPlacing() {
    S.placingId = null;
    S.ghostCell = null;
    renderCards(); refreshHint();
    if (sceneApi) sceneApi.updateGhost();
  }
  function rotateSelected() {
    var it = selectedItem();
    if (!it) return;
    var next = _hqCloneItems(S.items);
    next.forEach(function (x) {
      if (String(x.uid) === String(it.uid)) x.rot = ((x.rot || 0) + 90) % 360;
    });
    if (!hqDecorValidate(next, S.plan).ok) {
      toast('转过来会撞上旁边的家具，先挪开一点再转。');
      return;
    }
    pushUndo();
    S.items = next;
    afterItemsChange();
  }
  function removeSelected() {
    var it = selectedItem();
    if (!it) return;
    pushUndo();
    S.items = S.items.filter(function (x) { return String(x.uid) !== String(it.uid); });
    S.selectedUid = null;
    afterItemsChange();
  }
  function afterItemsChange() {
    refreshStats();
    refreshSelbar();
    if (sceneApi) sceneApi.rebuild();
  }
  Array.prototype.forEach.call(root.querySelectorAll('[data-act]'), function (b) {
    b.onclick = function () {
      var act = b.getAttribute('data-act');
      if (act === 'close') closeDecor();
      else if (act === 'iso' && sceneApi) sceneApi.viewIso();
      else if (act === 'top' && sceneApi) sceneApi.viewTop();
      else if (act === 'roam') {
        S.roam = !S.roam;
        b.classList.toggle('on', S.roam);
        if (sceneApi) sceneApi.setRoam(S.roam);
      } else if (act === 'undo') {
        if (!S.undoStack.length) { toast('没有可撤销的摆法了。'); return; }
        S.redoStack.push(JSON.stringify(S.items));
        S.items = JSON.parse(S.undoStack.pop());
        S.selectedUid = null;
        afterItemsChange();
      } else if (act === 'redo') {
        if (!S.redoStack.length) { toast('没有可重做的摆法了。'); return; }
        S.undoStack.push(JSON.stringify(S.items));
        S.items = JSON.parse(S.redoStack.pop());
        S.selectedUid = null;
        afterItemsChange();
      } else if (act === 'template') {
        var n = (_hqTemplates() || []).length + 1;
        var r = hqDecorSaveTemplate('总部摆法' + n, S.items);
        toast(r.ok ? '已存为模板「' + r.name + '」，下次一键套用。' : r.reason);
        renderTemplates();
      } else if (act === 'apply') {
        var res = hqDecorApply(S.items);
        if (!res.ok) { toast(res.reason); return; }
        S.appliedCost = (typeof res.appliedCost === 'number')
          ? res.appliedCost : res.metrics.cost;
        refreshStats();
        toast(res.charged > 0
          ? '总部已照新摆法布置好，这次补了 ' + _d3Money(res.charged) + '。'
          : '总部已照新摆法布置好，没再花钱。');
      }
    };
  });
  /* 楼层切换：大堂、办公层、董事长办公室、会议室。家具库
   * 只在办公层露面，其它空间只看看样子，底部数据条照常；
   * 离开办公层先收起正在摆的家具，账目一分不动。 */
  function setFloorUI(next) {
    var target = hqFloorNext(S.floor, next).floor;
    if (target !== 'office') {
      if (S.placingId) cancelPlacing();
      S.selectedUid = null;
      refreshSelbar();
    }
    S.floor = target;
    Array.prototype.forEach.call(root.querySelectorAll('[data-floor]'),
      function (x) {
        var on = x.getAttribute('data-floor') === target;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    var office = target === 'office';
    $('hq3Tabs').style.display = office ? '' : 'none';
    $('hq3Cards').style.display = office ? '' : 'none';
    $('hq3TplBox').style.display = office ? '' : 'none';
    var info = $('hq3FloorInfo');
    if (office) {
      info.style.display = 'none';
      info.innerHTML = '';
    } else {
      var spec = hqLobbyOf({ plan: S.plan, items: S.items,
        appliedCost: S.appliedCost, shift: S.peopleShift });
      var space = null;
      spec.spaces.forEach(function (sp) { if (sp.id === target) space = sp; });
      info.style.display = 'block';
      info.innerHTML = '<h4>' + _d3Esc(space ? space.name : '') + '</h4>' +
        _d3Esc(space ? space.desc : '') + '<br>' + _d3Esc(spec.desc) +
        '<br>这里先看看样子，摆家具请回办公层。';
    }
    if (sceneApi && sceneApi.setFloor) sceneApi.setFloor(target);
    var label = '';
    HQ_FLOOR_SPACES.forEach(function (f) {
      if (f.id === target) label = f.name;
    });
    toast('现在在' + label + '。' + (office
      ? '家具照常在这里摆。' : '只是看看样子，摆法和价钱都不动。'));
  }
  Array.prototype.forEach.call(root.querySelectorAll('[data-floor]'),
    function (b) {
      b.onclick = function () { setFloorUI(b.getAttribute('data-floor')); };
    });
  /* 时段切换（v3.07 界面改进）：点哪档就看总部那时候的样子
   * ——人聚在哪儿、往哪儿走立刻换，摆法和价钱都不动。 */
  Array.prototype.forEach.call(root.querySelectorAll('[data-shift]'), function (b) {
    b.onclick = function () {
      var shift = hqDecorShiftOf(b.getAttribute('data-shift'));
      if (S.peopleShift === shift.id) return;
      S.peopleShift = shift.id;
      Array.prototype.forEach.call(root.querySelectorAll('[data-shift]'), function (x) {
        var on = x.getAttribute('data-shift') === shift.id;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (sceneApi && sceneApi.setPeopleShift) sceneApi.setPeopleShift(shift.id);
      toast(shift.name + '：' + shift.desc + '只是看看这时候的样子，摆法和价钱都不动。');
    };
  });
  function onKey(e) {
    if (S.closed) return;
    if (e.key === 'Escape') {
      e.stopPropagation(); e.preventDefault();
      if (S.placingId) cancelPlacing();
      else if (S.selectedUid) {
        S.selectedUid = null; refreshSelbar();
        if (sceneApi) sceneApi.refreshSelection();
      } else {
        /* 逐级往回走：子空间回大堂，大堂回办公层，办公层才关 */
        var step = hqFloorNext(S.floor, 'escape');
        if (step.close) closeDecor();
        else setFloorUI(step.floor);
      }
    } else if ((e.key === 'r' || e.key === 'R') && S.placingId) {
      S.placingRot = (S.placingRot + 90) % 360;
      if (sceneApi) sceneApi.updateGhost();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && S.selectedUid) {
      removeSelected();
    }
  }
  document.addEventListener('keydown', onKey, true);
  function closeDecor(replacing) {
    if (S.closed) return;
    S.closed = true;
    document.removeEventListener('keydown', onKey, true);
    if (toastTimer) clearTimeout(toastTimer);
    if (sceneApi) sceneApi.dispose();
    if (!replacing && typeof scene3d346ExitIfInside === 'function') {
      try { scene3d346ExitIfInside('hq', 'hq'); } catch (e) {}
    }
    /* 整层关掉，小图一张不留，下次进来重新画当下的样子 */
    _hqThumbCache = Object.create(null);
    try {
      if (typeof hqDeptThumbClear === 'function') hqDeptThumbClear();
    } catch (e) {}
    if (root.parentNode) root.parentNode.removeChild(root);
  }
  root._hqClose = closeDecor;
  renderTabs();
  renderCards();
  renderTemplates();
  refreshStats();
  var stage = $('hq3Stage');
  import('three').then(function (THREE) {
    if (S.closed) return;
    var loading = $('hq3Loading');
    if (loading) loading.style.display = 'none';
    sceneApi = _hqBuildScene(THREE, stage, S, {
      onPlace: function (cell) {
        var cand = { uid: _hqNewUid(S.items), id: S.placingId,
          x: cell.x, z: cell.z, rot: S.placingRot };
        if (!hqDecorValidate(S.items.concat([cand]), S.plan).ok) {
          toast('这里摆不下，换个空地再放。');
          return;
        }
        pushUndo();
        S.items.push(cand);
        afterItemsChange();
      },
      onPick: function (uid) {
        S.selectedUid = uid;
        refreshSelbar();
        if (sceneApi) sceneApi.refreshSelection();
      },
      onSelMoved: positionSelbar,
    });
    if (hqFloorOf(S.floor) !== 'office') sceneApi.setFloor(S.floor);
    sceneApi.makeThumbs(function () { if (!S.closed) renderCards(); });
  }).catch(function () {
    var loading = $('hq3Loading');
    if (loading) loading.textContent = '总部画面没搬进来，请关掉再进来看看。';
  });
  return true;
}

HQDECOR_READY = true;
