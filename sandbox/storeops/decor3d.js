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
    baseFlow: 87, baseComfort: 4.22, baseTurn: 0.1000,
    desc: '店面紧凑，后厨出品占的地方多，堂食摆得精巧，等位就在门边' },
  { id: 'standard', name: '标准店', areaMin: 120, areaMax: 199, areaRep: 160,
    cols: 14, rows: 10, seatsRep: 49, kitchenRows: 2, frontRows: 2,
    privateZone: null, styleMul: 1, signMul: 1,
    baseFlow: 87, baseComfort: 4.68, baseTurn: 0.1032,
    desc: '后厨出品靠后墙，堂食分区摆开，收银与等位挨着店门' },
  { id: 'large', name: '大店', areaMin: 200, areaMax: 319, areaRep: 260,
    cols: 18, rows: 12, seatsRep: 80, kitchenRows: 2, frontRows: 2,
    privateZone: { x: 13, z: 7, w: 5, d: 2 }, styleMul: 1.55, signMul: 1.3,
    baseFlow: 85, baseComfort: 4.90, baseTurn: 0.0911,
    desc: '堂食宽敞，右侧隔出包间，临街有橱窗，等位区坐得开' },
  { id: 'flagship', name: '旗舰店', areaMin: 320, areaMax: Infinity, areaRep: 360,
    cols: 22, rows: 14, seatsRep: 110, kitchenRows: 2, frontRows: 3,
    privateZone: { x: 18, z: 7, w: 4, d: 2 }, styleMul: 2.15, signMul: 1.55,
    baseFlow: 91, baseComfort: 4.97, baseTurn: 0.1187,
    desc: '后厨双灶台出品，堂食、包间、儿童角与临街外摆各成一区' },
];
var _d3TierById = Object.create(null);
DECOR3D_TIERS.forEach(function (t) { _d3TierById[t.id] = t; });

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

  var turnover = 0;
  if (seats > 0) {
    var density = seats / totalCells;
    turnover = _d3Clamp(
      (flow - P.turnFlowBase) * P.turnFlowK - Math.abs(density - P.turnDensityIdeal) * P.turnDensityK,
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
        spent = GAME.mut.money.spend(charged, (store.name || '门店') + '3D装修');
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
function decor3dPeoplePlan(items, mood, store) {
  var moodP = decor3dMoodOf(mood);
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
  var sitWant = Math.min(DECOR3D_ART.customerMax - 3,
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
  if (cashier) {
    for (var qi = 0; qi < moodP.queue && customers < DECOR3D_ART.customerMax; qi++) {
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
  var doorSpot = { x: 0.5, z: plan.rows / 2 - 0.55 };
  if (moodP.door && valid.length && customers < DECOR3D_ART.customerMax &&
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
      doorPerson.speed = moodP.id === 'night' ? 0.55 : 0.8;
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
          trayPerson.speed = 0.85;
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

function openDecor3D(store) {
  var real = _d3ResolveStore(store);
  if (!real || _d3Closed(real)) return false;
  store = real;
  if (typeof document === 'undefined' || !document.body) return false;
  decor3dEnsure(store);
  var old = document.getElementById('decor3dRoot');
  if (old) {
    try { if (old._d3Close) old._d3Close(); else old.remove(); } catch (e) {}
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
      '<div class="d3-title">门店管理 · 3D门店装修与动线布局 · ' + _d3Esc(store.name || '门店') + '</div>' +
      '<span class="d3-store">' + _d3Esc(store.name || '门店') + '（' +
        S.plan.area + '㎡ · ' + S.plan.tierName +
        (S.plan.legacyFit ? ' · 老格局' : '') + '）</span>' +
      '<div class="d3-moods" id="d3Moods"><span class="d3-moodlabel">看看店里这时候的样子</span></div>' +
      '<div class="d3-tools">' +
        '<button class="d3-btn" data-act="iso">等轴视角</button>' +
        '<button class="d3-btn" data-act="top">俯视动线</button>' +
        '<button class="d3-btn" data-act="heat">客流热力</button>' +
        '<button class="d3-btn on" data-act="snap">网格吸附：开</button>' +
        '<button class="d3-btn" data-act="roam">3D漫游</button>' +
        '<button class="d3-btn" data-act="close">关闭 ✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="d3-main">' +
      '<div class="d3-stage" id="d3Stage">' +
        '<div class="d3-vignette" id="d3Vignette"></div>' +
        '<div class="d3-loading" id="d3Loading">正在把店堂搬进来…</div>' +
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
          '门头墨绿招牌、原木桌椅、暖白墙面与黄铜灯具，各家店都是一副样子。</div>' +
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
  /* 时段氛围切换钮：点哪档店堂立刻换成那时候的光影与人气，
   * 选中那档亮起来；摆法、造价与店里经营都不动。 */
  function renderMoods() {
    var wrap = $('d3Moods');
    if (!wrap) return;
    var label = '<span class="d3-moodlabel">看看店里这时候的样子</span>';
    wrap.innerHTML = label + DECOR3D_MOODS.map(function (m) {
      var on = S.mood === m.id;
      return '<button class="d3-btn d3-moodbtn' + (on ? ' on' : '') +
        '" data-mood="' + m.id + '" aria-pressed="' + (on ? 'true' : 'false') +
        '">' + _d3Esc(m.name) + '</button>';
    }).join('');
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-mood]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-mood');
        if (S.mood === id) return;
        S.mood = decor3dMoodOf(id).id;
        renderMoods();
        if (sceneApi && sceneApi.setMood) sceneApi.setMood(S.mood);
        toast(decor3dMoodOf(S.mood).desc + '只是看看这时候的样子，摆法和价钱都不动。');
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
      '<span>环境舒适度 <b>' + m.comfort.toFixed(1) + ' ★</b></span>' +
      '<span>来客意愿 <b>' + trafficTxt + '</b></span>' +
      '<span>日均客流上限 <b>' + m.dailyCap + '人/日</b></span>' +
      '<span>本次应用需补 <b class="gold">' + _d3Money(charged) + '</b></span>';
    root.querySelector('[data-act="undo"]').disabled = !S.undoStack.length;
    root.querySelector('[data-act="redo"]').disabled = !S.redoStack.length;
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
      if (S.placingId) cancelPlacing();
      else if (S.selectedUid) { S.selectedUid = null; refreshSelbar(); if (sceneApi) sceneApi.refreshSelection(); }
      else closeDecor();
    } else if ((e.key === 'r' || e.key === 'R') && S.placingId) {
      S.placingRot = (S.placingRot + 90) % 360;
      if (sceneApi) sceneApi.updateGhost();
    } else if ((e.key === 'r' || e.key === 'R') && S.selectedUid) {
      rotateSelected();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && S.selectedUid) {
      removeSelected();
    }
  }
  document.addEventListener('keydown', onKey);

  function closeDecor() {
    if (S.closed) return;
    S.closed = true;
    document.removeEventListener('keydown', onKey);
    if (toastTimer) clearTimeout(toastTimer);
    try {
      if (sceneApi) sceneApi.dispose();
    } finally {
      sceneApi = null;
      if (root.parentNode) root.parentNode.removeChild(root);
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
  var camRadius = plan.cols <= 10 ? 16 : plan.cols <= 14 ? 19
    : plan.cols <= 18 ? 22.5 : 26;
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

  var cam = { theta: 0.62, phi: 0.92, radius: camRadius, tx: 0, tz: 0.4 };
  function applyCam() {
    var sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    camera.position.set(
      cam.tx + cam.radius * sp * Math.sin(cam.theta),
      Math.max(1.2, cam.radius * cp),
      cam.tz + cam.radius * sp * Math.cos(cam.theta));
    camera.lookAt(cam.tx, 0, cam.tz);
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
    decor3dPeoplePlan(S.items, mood.id, S.store).forEach(function (p) {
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

  /* 时段氛围落到材质上：建模组给招牌/灯泡/光晕/光池/玻璃高光
   * 挂了记号（d3Glow + 原亮度、d3GlassBase 原色），这里按当前
   * 时段倍率调已有材质，不新建对象；同一材质只调一次。午市
   * 倍率全 1、玻璃不混色，样子与从前一模一样。 */
  function applyMoodMaterials() {
    var seen = [];
    [room, furniture].forEach(function (rootObj) {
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
    if (!skipPeople) buildPeople();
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
    if (S.placingId && !drag) {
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
    var t0 = performance.now();
    renderer.render(scene, camera);
    /* 画面画得慢就先降人物动作帧率，再慢就停动作回到按需画，
     * 摆店本身永远优先。 */
    if (!idleStopped) {
      frameCostSum += performance.now() - t0;
      frameCostN += 1;
      if (frameCostN >= 5) {
        var avg = frameCostSum / frameCostN;
        frameCostSum = 0; frameCostN = 0;
        if (avg > 60) idleStopped = true;
        else if (avg > 34 && idleFps > 8) idleFps = 8;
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
    if (!document.hidden && peopleAnim.length && !S.roam && !thumbsPending) requestRender();
    idleTimer = setTimeout(idleTick, 1000 / idleFps);
  }

  applyCam();
  resize();
  rebuild();
  /* 打开前就选好的时段（画面还没搬进来时点的）在这里落上；
   * 午市与现状逐项一致，等于没动。 */
  applyMood(mood.id, true);
  if (!reduceMotion) idleTimer = setTimeout(idleTick, 1000 / idleFps);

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
      applyMoodMaterials();
      requestRender();
    },
    /* 换时段氛围：只换光影与店里人气样子，见 applyMood。 */
    setMood: function (id) { return applyMood(id); },
    moodOf: function () { return decor3dMoodOf(mood.id); },
    makeThumbs: makeThumbs,
    refreshSelection: refreshSelection,
    updateGhost: updateGhost,
    positionSelbar: positionSelbar,
    viewIso: function () {
      cam.theta = 0.62; cam.phi = 0.92; cam.radius = camRadius; cam.tx = 0; cam.tz = 0.4;
      applyCam(); requestRender();
    },
    viewTop: function () {
      cam.theta = 0; cam.phi = 0.14; cam.radius = camRadius + 1; cam.tx = 0; cam.tz = 0;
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
