/* ================= 物件总册第二十九步（sandbox/asset420.js）v4.20 =================
 * 建模/系统组：九册到 v3.92 已逐册逐件登记齐、复用核
 * 对过五轮、食材抽样登记了前二十五批九百零二味（另包装九件不算味），这一步不再
 * 新开册，做两件事：一是把九册复用核对再深化一小步，
 * 二是食材赛道专属抽样登记第二十六批。规矩照旧：每样东西
 * 一个编号（xw-<册码>-<类>-<名>-<序号>），编号定了不
 * 改名、不重用；精度照旧分近看细致、中景清楚、远看简
 * 洁三档；同一件东西多处摆、换个颜色换身衣裳、多条赛
 * 道共用，还是同一件、同一编号，不重复做、不重复存。
 * 纯看样子的一册不带经营数值：各册原有的造价、舒适
 * 分、仓里量、配方用量一律不带进这张卡、不进任何账，
 * 核对时只认名字、编号、样子细致程度和眼下账上点不点得到。
 * 本文件只读现账、只派生描述，一分钱不动、不落任何键：
 *   ① 复用核对深化：九册逐册把已登记的件收齐到一处，
 *      照上一轮的规矩再核对——编号样子、册码、重号、
 *      同名、主要样子细致程度、多处取用同一编号，这回再多
 *      核三样：同名多件分清是同一册里重复登记、还是
 *      跨册同名两件；每件样子说明写明没有；食材二十六批
 *      抽样各登记几味、抽样件批次写明没有。这回再深
 *      一层：同一编号摆进两册以上的单列跨册冲突；编
 *      号末段同名却分属不同册的单列摆出来核对（多半
 *      是两件、也防同一件在两册各登记一遍）；样子细致程度
 *      缺口按册列清单，哪册缺几件、缺的是哪几件摆清，
 *      不只报一个总数。这回再深一层：账上点得到与只
 *      登记样子按册分开列、样子说明缺口也按册列清单，
 *      复用实证分清多条赛道共用与多处取用两类各几件，
 *      不只报一个总数。这回再深一层：册间引用核对——
 *      食材件写明的赛道须是十二赛道里的，写了册上没
 *      有的赛道、抽样件没写赛道，都是引用对不上，单
 *      列清单；编号末段跨册同名是册与册之间的引用组，
 *      一并报几组。这回再深一层：在二十六批抽样乘十二赛道三百一十二格逐格核对上，缺格与不足三味的格列补录清单、差几味写清，只摆出来待补、不擅自登记；每格再复核格内编号，格内重号、编号暂缺或对不上、同一编号前段序号在格内断号的单列清单；没对上的册补录与格内编号都数不到，明说暂缺。这回再深一层：二十六批逐批看十二赛道覆盖齐没有、每批缺哪几条赛道单列；三百一十二格再复核格内同名，同一格同名多件单列清单只摆出来核对、不擅自合并；没对上的册覆盖与格内同名都数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内编号末段同名，同一格编号末段同名多件单列清单只摆出来核对、不擅自合并；没对上的册格内末段同名数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内编号类段与册上类名，类名写明了却与编号类段对不上的单列清单只摆出来核对、不擅自改名改号；没对上的册格内类名数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内登记单位，抽样食材一味一件、单位不是「味」的单列清单只摆出来核对、不擅自改单位；没对上的册格内单位数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内样子细致程度，食材册照近看细致做、格内样子细致程度没写明或写成别的档的单列清单只摆出来核对、不擅自改样子细致程度；没对上的册格内样子细致程度数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内样子说明，抽样食材样子说明没写明的单列清单只摆出来核对、不擅自补写；没对上的册格内样子说明数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内赛道清单，同一味赛道清单里同一赛道重复写、或写了十二赛道之外的赛道的单列清单只摆出来核对、不擅自改赛道清单；没对上的册格内赛道清单数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内名称写法，册上名字带规格或包装后缀、照本名对不上的单列清单只摆出来核对、不擅自改名；没对上的册格内名称写法数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内编号序号连续性，同一编号前段下序号缺号、缺的是哪几个序号单列清单只摆出来核对、不擅自补号；没对上的册格内序号连续性数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内编号册码段，食材册的件编号册码段不是食材册码、或编号暂缺对不上的单列清单只摆出来核对、不擅自改号；没对上的册格内册码段数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内编号名段与册上名，编号名段与这味登记时的名段对不上的单列清单只摆出来核对、不擅自改名改号；没对上的册格内名段数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内复用说法，同一味多条赛道共用、多家店调用只登记一件同一编号，复用说法没写明只登记一件或同一编号的单列清单只摆出来核对、不擅自改说法；没对上的册格内复用说法数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内样子说明批次说法，样子说明里写的批次与登记批次对不上的单列清单只摆出来核对、不擅自改说明；没对上的册格内样子说明批次说法数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内样子说明典型食材说法，样子说明没写明典型食材的单列清单只摆出来核对、不擅自改说明；没对上的册格内样子说明典型食材说法数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内样子说明赛道说法，样子说明没写明哪几条赛道共用、或单条赛道用的那条没写明的单列清单只摆出来核对、不擅自改说明；没对上的册格内样子说明赛道说法数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内编号序号首件，抽样件是这一味首件登记、编号序号不是001的单列清单只摆出来核对、不擅自改号；没对上的册格内编号序号首件数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内样子说明抽样说法，样子说明没写明十二赛道抽样的单列清单只摆出来核对、不擅自改说明；没对上的册格内样子说明抽样说法数不到，明说暂缺。这回再深一层：二十六批乘十二赛道三百一十二格逐格复核格内样子说明共用说法，多条赛道共用的样子说明须写明赛道共用这一件、单条赛道用的须写明那条赛道用的这一件，写反或没写清的单列清单只摆出来核对、不擅自改说明；没对上的册格内样子说明共用说法数不到，明说暂缺。编号连续性缺口按册列清单：同一编
 *      号前段下序号从 001 起逐个对，缺的序号摆出来核
 *      对，缺号可能是退下的件、编号不重用，不擅自补
 *      号。没对上的册引用与缺号都数不到，明说暂缺，
 *      不拿已摆出的数冒充全册核对过。账上点得
 *      到例子的件与只登记了样子的件分开报，只登记样
 *      子不算毛病、也不冒充账上在用。哪一册的登记还
 *      没对上就明说暂缺，不拿零冒充核对过；同名多件
 *      只摆出来待核对，不擅自合并、不擅自改号。各件
 *      眼下多少不相加成经营结论，总览只报登记了多少
 *      件样子、几册核对齐了；
 *   ② 食材抽样第二十六批：照十二个赛道各自的食材方向，每
 *      条赛道再抽三味典型食材登记进食材册，与前二十五批
 *      九百零二味（另包装九件）不重名。同一味多条赛道共用（麻辣鸭血旺、卤汁牛肉面、
 *      孜然烤羊排串这些）只登记一件、一个统一编号，册上
 *      写清哪几条赛道共用，不按赛道重复建、不简单相
 *      加。现账里已经登记过这一味的（仓里建了档或菜
 *      单真用到），就是同一件、沿用原编号，不再新编
 *      一个号重复登记；前二十五批已登记的更不重复登记。
 *   ③ 抽样只是抽样：主库一千五百到三千种、单店八十到
 *      一百二十种都是规划参考，明说不是现账已经建好的
 *      数，二十六批抽样加起来也不冒充整库建好，门店照自家
 *      菜单按需调用。门店按菜单调用几味、仓里登记几
 *      味、菜单用到仓里还没登记几味，缺口只读摆出来
 *      看，不在这册里补账、不改仓里量。
 * 只看不落键，选哪一页细看只记在眼前这一屏，关掉就
 * 忘，所以没有存档键、也不用读档接线。文案只写游戏
 * 世界里的事，界面上叫「食材册添新味 · 第二十六批」，日子一律写年月日。
 * 集成（集成组）：
 *   - 拼入顺序：排在 chain420b.js 之后即可（前面几册的
 *     登记在场时收齐核对，不在也不报错，缺的那几册明
 *     说暂缺）；仓账与菜单配方守卫读取。拼版清单加本
 *     文件一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 挂载建议：总部总览仿 asset420 加独立容器
 *       var _asset420Box = document.createElement('div');
 *       _asset420Box.id = 'asset420Box'; B.appendChild(_asset420Box);
 *       try { if (typeof asset420Mount === 'function') asset420Mount(_asset420Box); } catch (e) {}
 *     点哪一页就在卡里展开细看，无其他按钮；
 *   - 无存档键、无读档接线：全部现账现派生，旧档照常开。
 * 函数名查重：asset420 / ASSET420 / _a420 前缀在 sandbox
 * 内无重名（2026-12-18 grep 核过）。 */
var ASSET420_PARAMS = {
  /* 卡上每件至多点名这么多家店/道菜，其余报总数 */
  cardNameCap: 4,
  /* 数现账、收各册登记至多翻这么多行，坏档天价不放大 */
  rowCap: 2000,
  /* 缺口、同名、复用点名至多摆这么多件，其余报总数 */
  listNameCap: 12,
  /* 一册展开至多摆这么多件，其余报总数照编号在册 */
  entryShowCap: 60,
};

/* ---------- 九册册面（顺序照总册） ---------- */
var ASSET420_BOOKS = [
  { key: 'character', code: 'chr', name: '人物册', tierName: '近看细致',
    desc: '店里干活的人、总部办公的人、店门口的街坊、跑单的骑手和进店的客人。',
    reuse: '同一副样子多处摆只登记一件：换围裙颜色、换外套还是同一编号。' },
  { key: 'food', code: 'fod', name: '食材册', tierName: '近看细致',
    desc: '仓里建了档的、菜单真用到的，还有十二个赛道逐批添进来的典型食材。',
    reuse: '同一味食材多条赛道共用、多家店调用只登记一件：换包装、换供货家还是同一编号。' },
  { key: 'equipment', code: 'eqp', name: '设备册', tierName: '近看细致',
    desc: '后厨的灶台冷柜烤箱、收银吧台展示柜，各家店照编号取同一件。',
    reuse: '同一台设备多家店摆只登记一件：换个颜色、换店牌字还是同一编号。' },
  { key: 'furniture', code: 'fur', name: '家具册', tierName: '近看细致',
    desc: '桌椅卡座、绿植隔断、吊灯橱窗外摆，店堂里坐的靠的看的。',
    reuse: '同一件家具多家店摆只登记一件：换布面颜色、换木色还是同一编号。' },
  { key: 'vehicle', code: 'veh', name: '车辆册', tierName: '中景清楚',
    desc: '送货的冷藏车、骑手两轮、老板座驾，还有街上跑的小汽车和公交。',
    reuse: '同一辆车多处跑只登记一件：换车身字、换颜色还是同一编号。' },
  { key: 'building', code: 'bld', name: '建筑册', tierName: '中景清楚',
    desc: '四种起步店面规格逐件登记，站在街对面认得出是哪一档、哪一家的。',
    reuse: '同一档店面多家店开只登记一件：换招牌字、换门头颜色还是同一编号。' },
  { key: 'environment', code: 'env', name: '环境册', tierName: '近看细致',
    desc: '店里的墙面地面，街面的行道树、河岸绿化、街灯和路面铺装。',
    reuse: '同一种墙面地面多家店用只登记一件：换个深浅、换店牌字还是同一编号。' },
  { key: 'prop', code: 'prp', name: '道具册', tierName: '近看细致',
    desc: '门头招牌，还有餐具、打包包装、菜单牌、货架、托盘这些手边小件。',
    reuse: '同一种招牌多家店挂只登记一件：换店名字、换个颜色还是同一编号。' },
  { key: 'vfx', code: 'vfx', name: '特效册', tierName: '近看细致',
    desc: '出锅的蒸汽、夜里的灯光、雨天的水花，看着热闹，不挡人看店。',
    reuse: '同一团蒸汽、同一档光多处摆只登记一件：浓一点淡一点还是同一编号。' },
];
var _a420TierNames = ['近看细致', '中景清楚', '远看简洁'];

/* ---------- 十二赛道与抽样第二十六批 ----------
 * 赛道方向照食材档案规格：第二十六批每条赛道再补三味典
 * 型食材，与前二十五批九百零二味（另包装九件）不重名、不重号。tracks 写这味哪几条赛道共
 * 用，共用的只登记一件。cat 是通用六类（肉类蛋白/蔬
 * 菜菌菇/面食主食/调味辅料/咖啡饮品/包装消耗）的编
 * 号类名，catName 是人话名。 */
var ASSET420_TRACKS = [
  { key: 'hotpot', name: '火锅' }, { key: 'bbq', name: '烧烤' },
  { key: 'chinese', name: '中餐' }, { key: 'western', name: '西餐' },
  { key: 'japanese', name: '日料' }, { key: 'korean', name: '韩餐' },
  { key: 'coffee', name: '咖啡' }, { key: 'dessert', name: '甜品' },
  { key: 'bakery', name: '烘焙' }, { key: 'burger', name: '汉堡炸鸡' },
  { key: 'tea', name: '茶饮' }, { key: 'fastfood', name: '中式快餐' },
];
var _a420CatNames = {
  protein: '肉类蛋白', veg: '蔬菜菌菇', staple: '面食主食',
  seasoning: '调味辅料', drink: '咖啡饮品', packing: '包装消耗',
  misc: '其他食材',
};
var ASSET420_SAMPLE = [
  /* 火锅：麻辣鸭血旺、泡椒脱骨凤爪、番茄浓汤锅底 */
  { slug: 'spicyduckbloodcurd', name: '麻辣鸭血旺', cat: 'protein',
    tracks: ['hotpot', 'chinese'] },
  { slug: 'pickledbonelessfeet', name: '泡椒脱骨凤爪', cat: 'protein',
    tracks: ['hotpot', 'fastfood'] },
  { slug: 'tomatothicksoupbase', name: '番茄浓汤锅底', cat: 'seasoning',
    tracks: ['hotpot'] },
  /* 烧烤：孜然烤羊排串、香辣烤韭菜串、柠檬烤秋刀鱼 */
  { slug: 'cumingrilledlambrib', name: '孜然烤羊排串', cat: 'protein',
    tracks: ['bbq'] },
  { slug: 'spicygrilledchiveskewer', name: '香辣烤韭菜串', cat: 'veg',
    tracks: ['bbq'] },
  { slug: 'lemongrilledsaury', name: '柠檬烤秋刀鱼', cat: 'protein',
    tracks: ['bbq', 'japanese'] },
  /* 中餐：酒香东坡肉、干锅有机花菜、蒜蓉清蒸鲈鱼 */
  { slug: 'winedongpopork', name: '酒香东坡肉', cat: 'protein',
    tracks: ['chinese', 'fastfood'] },
  { slug: 'drypotorganiccauliflower', name: '干锅有机花菜', cat: 'veg',
    tracks: ['chinese'] },
  { slug: 'garlicsteamedseabass', name: '蒜蓉清蒸鲈鱼', cat: 'protein',
    tracks: ['chinese'] },
  /* 西餐：奶油蘑菇鸡排、罗勒青酱意面、法式洋葱浓汤 */
  { slug: 'creammushroomchicken', name: '奶油蘑菇鸡排', cat: 'protein',
    tracks: ['western'] },
  { slug: 'basilpestopasta', name: '罗勒青酱意面', cat: 'staple',
    tracks: ['western', 'coffee'] },
  { slug: 'frenchonionthicksoup', name: '法式洋葱浓汤', cat: 'drink',
    tracks: ['western'] },
  /* 日料：盐烤青花鱼、寿喜烧牛肉锅、柚子胡椒鸡肉串 */
  { slug: 'saltgrilledmackerel', name: '盐烤青花鱼', cat: 'protein',
    tracks: ['japanese', 'bbq'] },
  { slug: 'sukiyakibeefpot', name: '寿喜烧牛肉锅', cat: 'protein',
    tracks: ['japanese', 'hotpot'] },
  { slug: 'yuzupepperchickenskewer', name: '柚子胡椒鸡肉串', cat: 'protein',
    tracks: ['japanese', 'bbq'] },
  /* 韩餐：韩式芝士辣年糕、石锅牛肉拌饭、韩式酱香猪蹄 */
  { slug: 'koreancheesericecake', name: '韩式芝士辣年糕', cat: 'staple',
    tracks: ['korean', 'fastfood'] },
  { slug: 'stonepotbeefbibimbap', name: '石锅牛肉拌饭', cat: 'staple',
    tracks: ['korean', 'fastfood'] },
  { slug: 'koreansaucedpigtrotter', name: '韩式酱香猪蹄', cat: 'protein',
    tracks: ['korean'] },
  /* 咖啡：香橙冰美式咖啡、榛果拿铁咖啡、抹茶椰奶咖啡 */
  { slug: 'orangeicedamericano', name: '香橙冰美式咖啡', cat: 'drink',
    tracks: ['coffee'] },
  { slug: 'hazelnutlattecoffee', name: '榛果拿铁咖啡', cat: 'drink',
    tracks: ['coffee', 'dessert'] },
  { slug: 'matchacoconutmilkcoffee', name: '抹茶椰奶咖啡', cat: 'drink',
    tracks: ['coffee', 'tea'] },
  /* 甜品：芒果糯米班戟、焦糖布丁杯、姜汁双皮奶 */
  { slug: 'mangostickyricepancake', name: '芒果糯米班戟', cat: 'staple',
    tracks: ['dessert', 'tea'] },
  { slug: 'caramelpuddingcup', name: '焦糖布丁杯', cat: 'drink',
    tracks: ['dessert', 'coffee'] },
  { slug: 'gingerdoublelayermilk', name: '姜汁双皮奶', cat: 'drink',
    tracks: ['dessert'] },
  /* 烘焙：蒜香法棍面包、蓝莓乳酪贝果、巧克力脏脏包 */
  { slug: 'garlicbaguettebread', name: '蒜香法棍面包', cat: 'staple',
    tracks: ['bakery', 'western'] },
  { slug: 'blueberrycheesebagel', name: '蓝莓乳酪贝果', cat: 'staple',
    tracks: ['bakery', 'coffee'] },
  { slug: 'chocolatedirtybun', name: '巧克力脏脏包', cat: 'staple',
    tracks: ['bakery', 'dessert'] },
  /* 汉堡炸鸡：双层脆鸡汉堡、芝士瀑布薯条、香辣鸡翅桶 */
  { slug: 'doublecrispychickenburg', name: '双层脆鸡汉堡', cat: 'staple',
    tracks: ['burger'] },
  { slug: 'cheesewaterfallfries', name: '芝士瀑布薯条', cat: 'staple',
    tracks: ['burger', 'western'] },
  { slug: 'spicychickenwingbucket', name: '香辣鸡翅桶', cat: 'protein',
    tracks: ['burger', 'korean'] },
  /* 茶饮：白桃乌龙奶盖茶、柠檬鸭屎香茶、葡萄冻冻乌龙茶 */
  { slug: 'whitepeachmilkcaptea', name: '白桃乌龙奶盖茶', cat: 'drink',
    tracks: ['tea', 'dessert'] },
  { slug: 'lemonduckfragrancetea', name: '柠檬鸭屎香茶', cat: 'drink',
    tracks: ['tea'] },
  { slug: 'grapejellyoolongtea', name: '葡萄冻冻乌龙茶', cat: 'drink',
    tracks: ['tea', 'dessert'] },
  /* 中式快餐：卤汁牛肉面、香菇滑鸡煲仔饭、麻婆豆腐盖饭 */
  { slug: 'braisedbeefnoodle', name: '卤汁牛肉面', cat: 'staple',
    tracks: ['fastfood', 'chinese'] },
  { slug: 'mushroomchickenclaypot', name: '香菇滑鸡煲仔饭', cat: 'staple',
    tracks: ['fastfood', 'chinese'] },
  { slug: 'mapotofuricebowl', name: '麻婆豆腐盖饭', cat: 'staple',
    tracks: ['fastfood'] },
];
/* 规划参考（不是行业标准、不是现账已有）：主库与单店
 * 规模照食材档案规格，卡上明说是规划。 */
var ASSET420_PLAN = {
  mainLow: 1500, mainHigh: 3000, storeLow: 80, storeHigh: 120,
};

/* ---------- 小工具 ---------- */
function _a420Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _a420Obj(v) {
  return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
}
function _a420Arr(v) { return Array.isArray(v) ? v : null; }
function _a420BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 只窥视原格：账不在、形状不对就回 null 明说暂缺，绝不调
 * 会清洗会补种子会落键的入口，不报错、不编数。 */
function _a420State() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state &&
        typeof GAME.state === 'object' && !Array.isArray(GAME.state)) {
      return GAME.state;
    }
  } catch (e) {}
  return null;
}
function _a420Day() {
  var st = _a420State();
  var d = st && st.time ? +st.time.day : NaN;
  return (isFinite(d) && d >= 1 && d <= 100000) ? Math.floor(d) : null;
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _a420Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _a420Seg(raw) {
  var s = String(raw == null ? '' : raw).toLowerCase()
    .replace(/[^a-z0-9]/g, '').slice(0, 24);
  if (!s || !/^[a-z]/.test(s)) return null;
  return s;
}
function _a420MakeId(code, cat, name, seen) {
  var c = _a420Seg(cat), n = _a420Seg(name);
  if (!c || !n) return null;
  var seq = 1, id = '';
  do {
    id = 'xw-' + code + '-' + c + '-' + n + '-' + ('00' + seq).slice(-3);
    seq++;
  } while (seen[id] && seq <= 999);
  if (seen[id]) return null;
  seen[id] = true;
  return id;
}
function _a420TrackName(key) {
  var hit = '';
  ASSET420_TRACKS.forEach(function (t) { if (t.key === key) hit = t.name; });
  return hit;
}
function _a420BookOf(key) {
  var hit = null;
  ASSET420_BOOKS.forEach(function (b) { if (b.key === key) hit = b; });
  return hit;
}
/* 品种别名归一：与上一册同一口径——面粉（高筋）就是
 * 高筋面粉，五花肉（冷鲜）就是五花肉。去重、缺口、
 * 同名核对都照归一后的名字对。 */
var _a420Alias = {
  '面粉（高筋）': '高筋面粉', '面粉（低筋）': '低筋面粉',
  '面粉（中筋）': '中筋面粉', '辣椒（干）': '干辣椒',
  '食用油（大豆）': '大豆油',
};
function _a420NormName(name) {
  var s = String(name == null ? '' : name).trim().replace(/\s+/g, '');
  if (!s) return '';
  if (_a420Alias[s]) return _a420Alias[s];
  var t = s.replace(/[（(][^）)]*[）)]$/, '')
    .replace(/\d+(\.\d+)?(kg|g|ml|l|斤|克|千克|升|毫升|个|枚|包|袋|箱|瓶|盒|件|套|只|条|块)装?$/i, '')
    .replace(/(整箱|整包|散装|袋装|盒装|瓶装)$/, '');
  return t || s;
}
function _a420CatOf(name) {
  var n = String(name || '');
  if (/纸杯|餐盒|包装|封口|竹签|吸管|杯盖|滤纸/.test(n)) return 'packing';
  return 'misc';
}

/* ---------- 编号校验（照总册规矩，九册册码都认） ---------- */
function asset420IdCheck(id, bookKey) {
  if (typeof id !== 'string' || id.length > 64) return null;
  var m = id.match(/^xw-(chr|fod|eqp|fur|veh|bld|env|prp|vfx)-([a-z][a-z0-9]*)-([a-z][a-z0-9]*)-([0-9]{3})$/);
  if (!m || m[4] === '000') return null;
  var keyOf = { chr: 'character', fod: 'food', eqp: 'equipment',
    fur: 'furniture', veh: 'vehicle', bld: 'building',
    env: 'environment', prp: 'prop', vfx: 'vfx' };
  var key = keyOf[m[1]];
  if (bookKey !== undefined && key !== bookKey) return null;
  /* 总册的编号认法在场时再对一遍，对不上就不认 */
  try {
    if (typeof asset383IdParse === 'function') {
      var p = asset383IdParse(id);
      if (!p || p.libKey !== key) return null;
    }
  } catch (e) { return null; }
  return { id: id, bookKey: key, code: m[1],
    cat: m[2], name: m[3], seq: parseInt(m[4], 10) };
}
function asset420Validate(rows) {
  var list = rows;
  if (!Array.isArray(list)) {
    list = [];
    asset420Books().forEach(function (b) {
      b.entries.forEach(function (e) {
        list.push({ id: e.id || null, bookKey: b.key, name: e.name });
      });
    });
  }
  var seen = Object.create(null), bad = [], dup = [];
  list.forEach(function (row) {
    var id = row && typeof row === 'object' ? row.id : row;
    var bookKey = row && typeof row === 'object' ? row.bookKey : undefined;
    if (!asset420IdCheck(id, bookKey)) { bad.push(String(id)); return; }
    if (seen[id]) dup.push(id);
    seen[id] = true;
  });
  return { ok: !bad.length && !dup.length, total: list.length,
    bad: bad, dup: dup };
}

/* ---------- 现账窥视：仓账、菜单配方（只认味名） ---------- */
function _a420StockNames(st) {
  var items = st && _a420Obj(st.inventory) ? _a420Arr(st.inventory.items) : null;
  if (!items) return null;
  var seen = Object.create(null), out = [];
  out.truncated = items.length > ASSET420_PARAMS.rowCap;
  items.slice(0, ASSET420_PARAMS.rowCap).forEach(function (row) {
    var name = null;
    if (Array.isArray(row)) name = row[0];
    else if (_a420Obj(row)) name = row.name;
    if (typeof name !== 'string' || !name.trim()) return;
    name = _a420NormName(name.trim().slice(0, 40));
    if (!name || _a420BadId(name) || seen[name]) return;
    seen[name] = true;
    out.push(name);
  });
  return out;
}
function _a420RecipeUse(st) {
  var dishes = st && _a420Obj(st.dishes) ? st.dishes : null;
  if (!dishes || !_a420Arr(dishes.menu) || !_a420Arr(dishes.library)) return null;
  var byId = Object.create(null);
  var truncated = dishes.library.length > ASSET420_PARAMS.rowCap ||
    dishes.menu.length > ASSET420_PARAMS.rowCap;
  dishes.library.slice(0, ASSET420_PARAMS.rowCap).forEach(function (d) {
    if (_a420Obj(d) && !_a420BadId(d.id)) byId[String(d.id)] = d;
  });
  var byInv = Object.create(null), dishCount = 0, unresolved = 0;
  dishes.menu.slice(0, ASSET420_PARAMS.rowCap).forEach(function (id) {
    var dish = byId[String(id)];
    if (!dish || !_a420Arr(dish.recipe)) { unresolved++; return; }
    dishCount++;
    if (dish.recipe.length > 200) truncated = true;
    dish.recipe.slice(0, 200).forEach(function (r) {
      if (!_a420Obj(r) || typeof r.inv !== 'string' || !r.inv.trim()) {
        unresolved++; return;
      }
      var qty = +r.qty;
      if (!isFinite(qty) || !(qty > 0)) { unresolved++; return; }
      var inv = _a420NormName(r.inv.trim().slice(0, 40));
      if (!inv || _a420BadId(inv)) { unresolved++; return; }
      var a = byInv[inv] || (byInv[inv] = { dishes: [] });
      var dName = String(dish.name || '在售菜').slice(0, 40);
      if (a.dishes.indexOf(dName) < 0) a.dishes.push(dName);
    });
  });
  return { byInv: byInv, dishCount: dishCount,
    unresolved: unresolved, truncated: truncated };
}
/* ---------- 收齐九册登记（只带样子的事，不带经营数值） ---------- */
function _a420CleanEntry(book, e) {
  if (!_a420Obj(e)) return null;
  var name = typeof e.name === 'string' && e.name.trim()
    ? e.name.trim().slice(0, 40) : '';
  if (!name || _a420BadId(name)) return null;
  var count = (typeof e.count === 'number' && isFinite(e.count) && e.count >= 0)
    ? Math.min(1000000, e.count) : null;
  return {
    id: typeof e.id === 'string' && e.id ? e.id.slice(0, 200) : null,
    bookKey: book.key, name: name,
    catName: typeof e.catName === 'string' && e.catName
      ? e.catName.slice(0, 20) : book.name.replace(/册$/, ''),
    tierName: typeof e.tierName === 'string' ? e.tierName.slice(0, 20) : '',
    unit: typeof e.unit === 'string' && e.unit ? e.unit.slice(0, 8) : '件',
    desc: typeof e.desc === 'string' ? e.desc.slice(0, 80) : '',
    reuse: typeof e.reuse === 'string' && e.reuse
      ? e.reuse.slice(0, 120) : book.reuse,
    count: count,
    countText: typeof e.countText === 'string' && e.countText &&
        !/(造价|舒适|仓里量|用量|价格|成本|利润|营收|\d)/.test(e.countText)
      ? e.countText.slice(0, 160) : '眼下多少暂缺，不编数。',
    examples: _a420Arr(e.examples)
      ? e.examples.filter(function (x) { return typeof x === 'string'; })
        .slice(0, ASSET420_PARAMS.cardNameCap)
        .map(function (x) { return x.slice(0, 40); })
      : [],
    tracks: _a420Arr(e.tracks)
      ? e.tracks.filter(function (x) { return typeof x === 'string'; })
        .slice(0, 24).map(function (x) { return x.slice(0, 20); })
      : [],
    sample: e.sample === true,
    batch: (e.batch === 1 || e.batch === 2 || e.batch === 3 || e.batch === 4 || e.batch === 5 || e.batch === 6 || e.batch === 7 || e.batch === 8 || e.batch === 9 || e.batch === 10 || e.batch === 11 || e.batch === 12 || e.batch === 13 || e.batch === 14 || e.batch === 15 || e.batch === 16 || e.batch === 17 || e.batch === 18 || e.batch === 19 || e.batch === 20 || e.batch === 21 || e.batch === 22 || e.batch === 23 || e.batch === 24 || e.batch === 25 || e.batch === 26) ? e.batch : 0,
    idOk: false, idText: '',
  };
}
function _a420Gather() {
  var got = Object.create(null); /* bookKey -> {entries, status} */
  var take = function (fn) {
    var rows = null;
    try { rows = fn(); } catch (e) { rows = null; }
    if (!Array.isArray(rows)) return;
    rows.slice(0, 32).forEach(function (row) {
      if (!_a420Obj(row) || !_a420BookOf(row.key)) return;
      /* v4.13深查：上一版某册没对上（missing/空册）时往前补，
       * 不被空册占位挡住。 */
      if (got[row.key] && got[row.key].status !== 'missing' &&
          got[row.key].entries.length) return;
      if (!Array.isArray(row.entries)) return;
      var book = _a420BookOf(row.key);
      var sliced = row.entries.slice(0, ASSET420_PARAMS.rowCap);
      var cleaned = sliced
        .map(function (e) { return _a420CleanEntry(book, e); })
        .filter(Boolean);
      got[row.key] = {
        status: (row.entries.length > ASSET420_PARAMS.rowCap ||
            cleaned.length < sliced.length)
          ? 'partial'
          : typeof row.status === 'string' ? row.status : 'registered',
        entries: cleaned,
      };
    });
  };
  /* 先收上一轮核对齐的九册（含前二十五批食材），哪册没对
   * 上再往前几册补，补不到的明说暂缺。 */
  try { if (typeof asset419Books === 'function') take(asset419Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset418Books === 'function') take(asset418Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset416Books === 'function') take(asset416Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset415Books === 'function') take(asset415Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset414Books === 'function') take(asset414Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset415Books === 'function') take(asset415Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset411Books === 'function') take(asset411Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset410Books === 'function') take(asset410Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset408Books === 'function') take(asset408Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset407Books === 'function') take(asset407Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset406Books === 'function') take(asset406Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset404Books === 'function') take(asset404Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset403Books === 'function') take(asset403Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset402Books === 'function') take(asset402Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset400Books === 'function') take(asset400Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset399Books === 'function') take(asset399Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset398Books === 'function') take(asset398Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset396Books === 'function') take(asset396Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset395Books === 'function') take(asset395Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset394Books === 'function') take(asset394Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset392Books === 'function') take(asset392Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset391Books === 'function') take(asset391Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset390Books === 'function') take(asset390Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset388Books === 'function') take(asset388Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset387Books === 'function') take(asset387Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset386Books === 'function') take(asset386Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  try { if (typeof asset384Books === 'function') take(asset384Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET420_BOOKS.length) return got;
  return got;
}
/* 前二十五批抽样合计几味：上一轮的抽样页在场时照它数，
 * 不在明说暂缺，不凭记忆报九百一十一件。 */
function _a420PrevBatchCount() {
  try {
    if (typeof asset419TrackSample25 === 'function') {
      var s = asset419TrackSample25();
      if (s && typeof s.cumulativeCount === 'number' &&
          isFinite(s.cumulativeCount) && s.cumulativeCount >= 0) {
        return Math.floor(s.cumulativeCount);
      }
    }
  } catch (e) {}
  return null;
}

/* ---------- 第二十六批登记：与已登记的同名就是同一件 ---------- */
/* 收齐九册只算一遍：总部一屏里几张卡、核对与抽样页
 * 反复要同一份册子，照现账样子记一份复用；现账变了
 * （日子、门店、仓账、菜单任一变）就重算，不拿旧册
 * 冒充眼下。 */
var _a420CollectCache = null;
function _a420Collect() {
  var st = _a420State();
  var key = null;
  try {
    key = JSON.stringify([st && st.time ? st.time.day : null,
      st && st.stores ? st.stores.list : null,
      st && st.inventory ? st.inventory.items : null,
      st && st.dishes ? [st.dishes.menu, st.dishes.library] : null,
      (function () {
        try {
          var _pb420 = typeof asset419Books === 'function'
            ? asset419Books() : null;
          return _pb420 ? _pb420.map(function (b) {
            return [b.key, b.status, (b.entries || []).map(
              function (e) { return e.id + '|' + e.name; })];
          }) : null;
        } catch (e) { return null; }
      })()]);
  } catch (e) { key = null; }
  if (key != null && _a420CollectCache && _a420CollectCache.key === key) {
    return _a420CollectCache.val;
  }
  var val = _a420CollectFresh();
  if (key != null) _a420CollectCache = { key: key, val: val };
  return val;
}
function _a420CollectFresh() {
  var st = _a420State();
  var stockNames = _a420StockNames(st);
  var recipeUse = _a420RecipeUse(st);
  var stockSet = Object.create(null), calledSet = Object.create(null);
  (stockNames || []).forEach(function (n) { stockSet[n] = true; });
  if (recipeUse) {
    Object.keys(recipeUse.byInv).forEach(function (n) { calledSet[n] = true; });
  }
  var got = _a420Gather();
  var seenIds = Object.create(null);
  Object.keys(got).forEach(function (k) {
    got[k].entries.forEach(function (e) { if (e.id) seenIds[e.id] = true; });
  });
  var foodBook = _a420BookOf('food');
  var foodEntries = got.food ? got.food.entries.slice() : [];
  var foodByName = Object.create(null);
  foodEntries.forEach(function (e) {
    var nk = _a420NormName(e.name);
    var cur = foodByName[nk];
    /* 同名多件统一优先序：抽样登记的先于现账的、
     * 批次早的先于晚的，三张卡认同一件。 */
    if (!cur || (e.sample && !cur.sample) ||
        (e.sample && cur.sample &&
          (e.batch || 1) < (cur.batch || 1))) foodByName[nk] = e;
    if (e.unit === '味') e.count = null;
  });
  /* 同一味食材跨卡同一编号：不管哪一批抽样登记的，
   * 现账那件都照抽样编号（抽样已登记的沿用原编号
   * 优先），三张卡统一这一优先序。 */
  var otherSamples = [
      (typeof ASSET387_SAMPLE !== 'undefined' ? ASSET387_SAMPLE : null),
      (typeof ASSET388_SAMPLE !== 'undefined' ? ASSET388_SAMPLE : null),
      (typeof ASSET390_SAMPLE !== 'undefined' ? ASSET390_SAMPLE : null),
      (typeof ASSET391_SAMPLE !== 'undefined' ? ASSET391_SAMPLE : null),
      (typeof ASSET392_SAMPLE !== 'undefined' ? ASSET392_SAMPLE : null),
      (typeof ASSET394_SAMPLE !== 'undefined' ? ASSET394_SAMPLE : null),
      (typeof ASSET395_SAMPLE !== 'undefined' ? ASSET395_SAMPLE : null),
      (typeof ASSET396_SAMPLE !== 'undefined' ? ASSET396_SAMPLE : null),
      (typeof ASSET398_SAMPLE !== 'undefined' ? ASSET398_SAMPLE : null),
      (typeof ASSET399_SAMPLE !== 'undefined' ? ASSET399_SAMPLE : null),
      (typeof ASSET400_SAMPLE !== 'undefined' ? ASSET400_SAMPLE : null),
      (typeof ASSET402_SAMPLE !== 'undefined' ? ASSET402_SAMPLE : null),
      (typeof ASSET403_SAMPLE !== 'undefined' ? ASSET403_SAMPLE : null),
      (typeof ASSET404_SAMPLE !== 'undefined' ? ASSET404_SAMPLE : null),
      (typeof ASSET406_SAMPLE !== 'undefined' ? ASSET406_SAMPLE : null),
      (typeof ASSET407_SAMPLE !== 'undefined' ? ASSET407_SAMPLE : null),
      (typeof ASSET408_SAMPLE !== 'undefined' ? ASSET408_SAMPLE : null),
      (typeof ASSET410_SAMPLE !== 'undefined' ? ASSET410_SAMPLE : null),
      (typeof ASSET411_SAMPLE !== 'undefined' ? ASSET411_SAMPLE : null),
      (typeof ASSET412_SAMPLE !== 'undefined' ? ASSET412_SAMPLE : null),
      (typeof ASSET414_SAMPLE !== 'undefined' ? ASSET414_SAMPLE : null),
      (typeof ASSET415_SAMPLE !== 'undefined' ? ASSET415_SAMPLE : null),
      (typeof ASSET416_SAMPLE !== 'undefined' ? ASSET416_SAMPLE : null),
      (typeof ASSET418_SAMPLE !== 'undefined' ? ASSET418_SAMPLE : null),
      (typeof ASSET419_SAMPLE !== 'undefined' ? ASSET419_SAMPLE : null),
      (typeof ASSET420_SAMPLE !== 'undefined' ? ASSET420_SAMPLE : null)
  ];
  otherSamples.forEach(function (list) {
    if (!Array.isArray(list)) return;
    list.forEach(function (sm) {
      var e = foodByName[_a420NormName(sm.name)];
      if (!e || e.sample) return;
      var canon = 'xw-' + foodBook.code + '-' + sm.cat + '-' +
        sm.slug + '-001';
      if (e.id === canon) return;
      if (!seenIds[canon]) {
        if (e.id && !foodEntries.some(function (x) {
          return x !== e && x.id === e.id;
        })) delete seenIds[e.id];
        e.id = canon; seenIds[canon] = true;
      } else {
        var nid = _a420MakeId(foodBook.code, sm.cat, sm.slug, seenIds);
        if (nid) e.id = nid;
      }
    });
  });
  var statusText = function (name) {
    var inStock = stockNames === null ? null : !!stockSet[name];
    var called = recipeUse === null ? null : !!calledSet[name];
    if (inStock === null && called === null) {
      return { inStock: null, called: null,
        text: '仓账和菜单还没对上，眼下登记与调用暂缺。' };
    }
    var parts = [];
    parts.push(inStock === null ? '仓里登记没有暂缺'
      : inStock ? '仓里已登记' : '仓里还没登记');
    parts.push(called === null ? '菜单调用没有暂缺'
      : called ? '菜单有菜在用' : '菜单还没用到');
    var gap = inStock === false && called === true
      ? '——这味是缺口，只摆出来看，不在这册里补账。' : '。';
    return { inStock: inStock, called: called, text: parts.join('，') + gap };
  };
  var batch26 = [], mergedCount = 0, overlapPrev = 0;
  ASSET420_SAMPLE.forEach(function (s) {
    var trackNames = s.tracks.map(_a420TrackName).filter(Boolean);
    var stt = statusText(s.name);
    var old = foodByName[_a420NormName(s.name)] || null;
    if (old) {
      /* 现账或前二十五批已经登记过这一味：同一件、沿用原编
       * 号，第二十六批只把赛道共用写清，不重复登记一件。 */
      mergedCount++;
      var wasPrev = !!(old.sample && (old.batch === 1 || old.batch === 2 || old.batch === 3 || old.batch === 4 || old.batch === 5 || old.batch === 6 || old.batch === 7 || old.batch === 8 || old.batch === 9 || old.batch === 10 || old.batch === 11 || old.batch === 12 || old.batch === 13 || old.batch === 14 || old.batch === 15 || old.batch === 16 || old.batch === 17 || old.batch === 18 || old.batch === 19 || old.batch === 20 || old.batch === 21 || old.batch === 22 || old.batch === 23 || old.batch === 24 || old.batch === 25));
      if (wasPrev) overlapPrev++;
      trackNames.forEach(function (t) {
        if (old.tracks.indexOf(t) < 0) old.tracks.push(t);
      });
      /* 抽样编号照 slug 恒定，优先于现账照名字算的短号：
       * 合并后册上那件同步成第二十六批抽样，类名与说法照
       * 抽样那味，不留现账旧样子。前二十五批已登记的沿用
       * 原编号与原批次。 */
      if (!wasPrev) {
        var canon = 'xw-' + foodBook.code + '-' + s.cat + '-' +
          s.slug + '-001';
        if (old.id !== canon && !seenIds[canon]) {
          if (old.id && !foodEntries.some(function (x) {
            return x !== old && x.id === old.id;
          })) delete seenIds[old.id];
          old.id = canon; seenIds[canon] = true;
        } else if (old.id !== canon) {
          var nid = _a420MakeId(foodBook.code, s.cat, s.slug, seenIds);
          if (nid) {
            if (old.id && !foodEntries.some(function (x) {
              return x !== old && x.id === old.id;
            })) delete seenIds[old.id];
            old.id = nid;
          }
        }
        old.sample = true; old.batch = 26;
        old.catName = _a420CatNames[s.cat] || '其他食材';
        old.tierName = foodBook.tierName; old.unit = '味';
        old.count = null;
        old.desc = '十二赛道抽样第二十六批登记的典型食材，' +
          (trackNames.length > 1
            ? trackNames.join('、') + '赛道共用这一件。'
            : trackNames.join('、') + '赛道用的这一件。');
      }
      batch26.push({
        id: old.id, name: s.name, catName: _a420CatNames[s.cat] || '其他食材',
        tierName: foodBook.tierName, unit: '味', tracks: trackNames,
        merged: true, inStock: stt.inStock, called: stt.called,
        countText: '现账里已经登记过这一味，第二十六批' +
          (wasPrev ? '沿用原编号' : '照抽样编号') +
          (old.id ? ' ' + old.id : '（编号暂缺）') +
          '，不重复登记。' + stt.text,
        examples: recipeUse && recipeUse.byInv[s.name]
          ? recipeUse.byInv[s.name].dishes.slice(0, ASSET420_PARAMS.cardNameCap)
          : [],
      });
      return;
    }
    var id = _a420MakeId(foodBook.code, s.cat, s.slug, seenIds);
    var e = {
      id: id, bookKey: 'food', name: s.name,
      catName: _a420CatNames[s.cat] || '其他食材',
      tierName: foodBook.tierName, unit: '味',
      desc: '十二赛道抽样第二十六批登记的典型食材，' +
        (trackNames.length > 1
          ? trackNames.join('、') + '赛道共用这一件。'
          : trackNames.join('、') + '赛道用的这一件。'),
      reuse: foodBook.reuse,
      count: null,
      countText: stt.text,
      examples: recipeUse && recipeUse.byInv[s.name]
        ? recipeUse.byInv[s.name].dishes.slice(0, ASSET420_PARAMS.cardNameCap)
        : [],
      tracks: trackNames, sample: true, batch: 26, idOk: false, idText: '',
    };
    foodByName[_a420NormName(s.name)] = e;
    foodEntries.push(e);
    batch26.push({
      id: id, name: s.name, catName: e.catName,
      tierName: e.tierName, unit: '味', tracks: trackNames,
      merged: false, inStock: stt.inStock, called: stt.called,
      countText: stt.text, examples: e.examples,
    });
  });
  /* 九册成形：没对上的册登记数明说暂缺，不拿零冒充 */
  var books = ASSET420_BOOKS.map(function (book) {
    var entries, status;
    if (book.key === 'food') {
      entries = foodEntries;
      status = (got.food && got.food.status === 'registered' &&
          stockNames !== null && !stockNames.truncated &&
          recipeUse !== null && !recipeUse.truncated)
        ? 'registered' : 'partial';
    } else if (got[book.key]) {
      entries = got[book.key].entries;
      status = got[book.key].status === 'missing' ? 'partial'
        : (got[book.key].status || 'registered');
    } else {
      entries = [];
      status = 'missing';
    }
    entries.forEach(function (e) {
      e.idOk = !!e.id && !!asset420IdCheck(e.id, book.key);
      e.idText = e.id ? '编号 ' + e.id
        : '编号暂缺，这件的名字拼不出编号，不硬编。';
    });
    var known = entries.filter(function (e) { return e.count !== null; });
    return {
      key: book.key, code: book.code, name: book.name,
      tierName: book.tierName, desc: book.desc, reuse: book.reuse,
      status: status, entries: entries,
      registered: (status === 'missing' || status === 'partial')
        ? null : entries.length,
      knownCount: known.length,
      countText: status === 'missing'
        ? '这一册的登记还没对上，逐件登记先不报数。'
        : status === 'partial'
          ? '这一册只对上一截，登记件数暂缺，已摆出的照编号在册。'
          : '逐件登记了' + entries.length + '件样子。',
    };
  });
  return {
    books: books, batch26: batch26, mergedCount: mergedCount,
    overlapPrev: overlapPrev,
    prevBatchCount: _a420PrevBatchCount(),
    stockNames: stockNames, recipeUse: recipeUse,
  };
}
function asset420Books() { return _a420Collect().books; }

/* ---------- 九册复用核对深化一小步 ---------- */
function _a420AuditOf(col) {
  var pool = [];
  col.books.forEach(function (b) {
    b.entries.forEach(function (e) { pool.push(e); });
  });
  var byId = Object.create(null), byName = Object.create(null);
  var bad = [], tierMissing = [], reuseProof = [], descMissing = [];
  var pointedCount = 0;
  var reuseTrackCount = 0, reusePlaceCount = 0;
  var foodBatchCounts = { batch1: 0, batch2: 0, batch3: 0, batch4: 0, batch5: 0, batch6: 0, batch7: 0, batch8: 0, batch9: 0, batch10: 0, batch11: 0, batch12: 0, batch13: 0, batch14: 0, batch15: 0, batch16: 0, batch17: 0, batch18: 0, batch19: 0, batch20: 0, batch21: 0, batch22: 0, batch23: 0, batch24: 0, batch25: 0, batch26: 0, sampleNoBatch: 0 };
  var tierCounts = { '近看细致': 0, '中景清楚': 0, '远看简洁': 0 };
  pool.forEach(function (e) {
    if (!e.id || !asset420IdCheck(e.id, e.bookKey)) {
      bad.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    }
    if (e.id && asset420IdCheck(e.id)) {
      /* 重号照编号本身数：同一编号摆进错册也算重号 */
      var row = byId[e.id] || (byId[e.id] = { id: e.id, count: 0, books: [] });
      row.count++;
      var bName = _a420BookOf(e.bookKey).name;
      if (row.books.indexOf(bName) < 0) row.books.push(bName);
    }
    var nk = e.bookKey === 'food' ? _a420NormName(e.name) : e.name;
    var nm = byName[nk] ||
      (byName[nk] = { name: nk, ids: [], books: [], perBook: Object.create(null) });
    if (e.id && nm.ids.indexOf(e.id) < 0) nm.ids.push(e.id);
    var bn = _a420BookOf(e.bookKey).name;
    if (nm.books.indexOf(bn) < 0) nm.books.push(bn);
    var pb = nm.perBook[e.bookKey] || (nm.perBook[e.bookKey] = []);
    if (e.id && pb.indexOf(e.id) < 0) pb.push(e.id);
    if (!e.desc) descMissing.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    if (e.examples.length) pointedCount++;
    if (e.bookKey === 'food' && e.sample) {
      if (e.batch === 1) foodBatchCounts.batch1++;
      else if (e.batch === 2) foodBatchCounts.batch2++;
      else if (e.batch === 3) foodBatchCounts.batch3++;
      else if (e.batch === 4) foodBatchCounts.batch4++;
      else if (e.batch === 5) foodBatchCounts.batch5++;
      else if (e.batch === 6) foodBatchCounts.batch6++;
      else if (e.batch === 7) foodBatchCounts.batch7++;
      else if (e.batch === 8) foodBatchCounts.batch8++;
      else if (e.batch === 9) foodBatchCounts.batch9++;
      else if (e.batch === 10) foodBatchCounts.batch10++;
      else if (e.batch === 11) foodBatchCounts.batch11++;
      else if (e.batch === 12) foodBatchCounts.batch12++;
      else if (e.batch === 13) foodBatchCounts.batch13++;
      else if (e.batch === 14) foodBatchCounts.batch14++;
      else if (e.batch === 15) foodBatchCounts.batch15++;
      else if (e.batch === 16) foodBatchCounts.batch16++;
      else if (e.batch === 17) foodBatchCounts.batch17++;
      else if (e.batch === 18) foodBatchCounts.batch18++;
      else if (e.batch === 19) foodBatchCounts.batch19++;
      else if (e.batch === 20) foodBatchCounts.batch20++;
      else if (e.batch === 21) foodBatchCounts.batch21++;
      else if (e.batch === 22) foodBatchCounts.batch22++;
      else if (e.batch === 23) foodBatchCounts.batch23++;
      else if (e.batch === 24) foodBatchCounts.batch24++;
      else if (e.batch === 25) foodBatchCounts.batch25++;
      else if (e.batch === 26) foodBatchCounts.batch26++;
      else foodBatchCounts.sampleNoBatch++;
    }
    if (_a420TierNames.indexOf(e.tierName) >= 0) tierCounts[e.tierName]++;
    else tierMissing.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    if (e.tracks.length > 1) reuseTrackCount++;
    if (e.unit !== '味' && e.count !== null && e.count >= 2) reusePlaceCount++;
    if (e.tracks.length > 1 ||
        (e.unit !== '味' && e.count !== null && e.count >= 2)) {
      reuseProof.push({
        id: e.id, bookKey: e.bookKey, name: e.name,
        text: e.tracks.length > 1
          ? e.tracks.join('、') + '赛道共用同一编号'
          : '眼下账上' + e.count + e.unit + '取用同一编号',
      });
    }
  });
  /* 编号末段同名却分属不同册：多半是两件，摆出来核对 */
  var bySeg = Object.create(null);
  pool.forEach(function (e) {
    var p = e.id && asset420IdCheck(e.id);
    if (!p) return;
    var seg = bySeg[p.name] ||
      (bySeg[p.name] = { segment: p.name, ids: [], books: [] });
    if (seg.ids.indexOf(e.id) < 0) seg.ids.push(e.id);
    var bn2 = _a420BookOf(e.bookKey).name;
    if (seg.books.indexOf(bn2) < 0) seg.books.push(bn2);
  });
  var segmentConflicts = Object.keys(bySeg)
    .map(function (k) { return bySeg[k]; })
    .filter(function (r) { return r.books.length > 1; });
  /* 册间引用完整性：食材件写明的赛道须是十二赛道里
   * 的，写了册上没有的赛道、抽样件没写赛道，都是引
   * 用对不上；编号末段跨册同名是册与册之间的引用组。
   * 没对上的册引用数不到，清单只算已摆出的件。 */
  var trackNameSet = Object.create(null);
  ASSET420_TRACKS.forEach(function (t) { trackNameSet[t.name] = true; });
  var refTrackCount = 0, refDangling = [], sampleNoTrack = [];
  pool.forEach(function (e) {
    e.tracks.forEach(function (t) {
      refTrackCount++;
      if (!trackNameSet[t]) {
        refDangling.push({ id: e.id, bookKey: e.bookKey,
          name: e.name, track: t });
      }
    });
    if (e.bookKey === 'food' && e.sample && !e.tracks.length) {
      sampleNoTrack.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    }
  });
  /* 编号连续性缺口：同一编号前段（册码-类-名）下序号
   * 从 001 起逐个对，缺的序号按册列清单。缺号可能是
   * 退下的件、编号不重用，只摆出来核对，不擅自补号。 */
  var byPrefix = Object.create(null);
  pool.forEach(function (e) {
    var p = e.id && asset420IdCheck(e.id, e.bookKey);
    if (!p) return;
    var prefix = 'xw-' + p.code + '-' + p.cat + '-' + p.name;
    var row = byPrefix[prefix] || (byPrefix[prefix] = {
      prefix: prefix, bookKey: e.bookKey, name: e.name, seqs: [] });
    if (row.seqs.indexOf(p.seq) < 0) row.seqs.push(p.seq);
  });
  var padSeq = function (n) { return ('00' + n).slice(-3); };
  var seqGaps = Object.keys(byPrefix)
    .map(function (k) {
      var r = byPrefix[k];
      var seqs = r.seqs.slice().sort(function (a, b) { return a - b; });
      var missing = [];
      for (var i = 1; i <= seqs[seqs.length - 1]; i++) {
        if (seqs.indexOf(i) < 0) missing.push(padSeq(i));
      }
      return { prefix: r.prefix, bookKey: r.bookKey,
        bookName: _a420BookOf(r.bookKey).name, name: r.name,
        present: seqs.map(padSeq), missing: missing };
    })
    .filter(function (r) { return r.missing.length; });
  var seqGapTotal = seqGaps.reduce(function (n, r) {
    return n + r.missing.length;
  }, 0);
  var seqGapsByBook = ASSET420_BOOKS.map(function (book) {
    var gaps = seqGaps.filter(function (r) {
      return r.bookKey === book.key;
    });
    return { key: book.key, name: book.name,
      groupCount: gaps.length,
      gapCount: gaps.reduce(function (n, r) {
        return n + r.missing.length;
      }, 0),
      names: gaps.slice(0, ASSET420_PARAMS.listNameCap)
        .map(function (r) { return r.name; }) };
  }).filter(function (r) { return r.groupCount > 0; });
  /* 第十三步再深一层：二十六批乘十二赛道三百一十二格逐格核
   * 对——每格登记几味逐格数，缺格与不足三味的格列
   * 补录清单、差几味写清，只摆出来待补、不擅自登记；
   * 每格再复核格内编号：格内重号、编号暂缺或对不
   * 上、同一编号前段序号在格内断号的单列清单。没对
   * 上的册补录与格内编号都数不到，明说暂缺，不拿已
   * 摆出的格冒充全部核对过。只数登记，不带经营数值。 */
  var batchTrackCells = [], batchTrackMissing = [];
  for (var _bt = 1; _bt <= 26; _bt++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var n = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _bt &&
          e.tracks.indexOf(tr.name) >= 0;
      }).length;
      batchTrackCells.push({ batch: _bt, track: tr.name, count: n });
      if (!n) batchTrackMissing.push({ batch: _bt, track: tr.name });
    });
  }

  var batchTrackRefill = [], batchTrackRefillNeed = 0;
  var cellIdIssues = [], cellIdChecked = 0;
  for (var _cb = 1; _cb <= 26; _cb++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cell = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _cb &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      if (cell.length < 3) {
        batchTrackRefill.push({ batch: _cb, track: tr.name,
          count: cell.length, need: 3 - cell.length });
        batchTrackRefillNeed += 3 - cell.length;
      }
      cellIdChecked += cell.length;
      var seenCell = Object.create(null), dupCell = 0;
      var missingCell = 0, badCell = 0, byCellPrefix = Object.create(null);
      cell.forEach(function (e) {
        if (!e.id) { missingCell++; return; }
        if (seenCell[e.id]) dupCell++;
        seenCell[e.id] = true;
        var pp = asset420IdCheck(e.id, 'food');
        if (!pp) { badCell++; return; }
        var pre = 'xw-' + pp.code + '-' + pp.cat + '-' + pp.name;
        var sq = byCellPrefix[pre] ||
          (byCellPrefix[pre] = { name: e.name, seqs: [] });
        if (sq.seqs.indexOf(pp.seq) < 0) sq.seqs.push(pp.seq);
      });
      var seqBreaks = Object.keys(byCellPrefix)
        .map(function (k) { return byCellPrefix[k]; })
        .filter(function (r) {
          var sq2 = r.seqs.slice().sort(function (x, y) { return x - y; });
          for (var i2 = 1; i2 <= sq2[sq2.length - 1]; i2++) {
            if (sq2.indexOf(i2) < 0) return true;
          }
          return false;
        })
        .map(function (r) { return r.name; });
      if (dupCell || missingCell || badCell || seqBreaks.length) {
        cellIdIssues.push({ batch: _cb, track: tr.name,
          count: cell.length,
          distinctIdCount: Object.keys(seenCell).length,
          dupIdCount: dupCell, missingIdCount: missingCell,
          badIdCount: badCell, seqBreakNames: seqBreaks });
      }
    });
  }
  /* 第十三步再深一层：二十六批逐批看十二赛道覆盖齐没有，
   * 每批哪几条赛道一味都没有单列；三百一十二格再复核
   * 格内同名——同一格里同名多件是重复登记的苗头，单
   * 列清单只摆出来核对、不擅自合并。没对上的册覆盖与
   * 格内同名都数不到，明说暂缺。只数登记，不带数值。 */
  var batchCoverage = [];
  for (var _bc = 1; _bc <= 26; _bc++) {
    var _cov = [], _missT = [];
    ASSET420_TRACKS.forEach(function (tr) {
      var has = pool.some(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _bc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      if (has) _cov.push(tr.name); else _missT.push(tr.name);
    });
    batchCoverage.push({ batch: _bc, trackCount: _cov.length,
      missingTracks: _missT });
  }
  var batchCoverageGap = batchCoverage.filter(function (r) {
    return r.missingTracks.length;
  });
  var cellNameIssues = [], cellNameChecked = 0;
  for (var _nc = 1; _nc <= 26; _nc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellN = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _nc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellNameChecked += cellN.length;
      var seenN = Object.create(null), dupN = [];
      cellN.forEach(function (e) {
        var nk2 = _a420NormName(e.name);
        if (seenN[nk2] && dupN.indexOf(nk2) < 0) dupN.push(nk2);
        seenN[nk2] = true;
      });
      if (dupN.length) {
        cellNameIssues.push({ batch: _nc, track: tr.name,
          count: cellN.length, dupNames: dupN });
      }
    });
  }
  /* 第十三步再深一层：二十六批乘十二赛道三百一十二格逐格
   * 复核格内编号末段同名——同一格里编号末段同名多件
   * 单列清单只摆出来核对、不擅自合并。没对上的册格
   * 内末段同名数不到，明说暂缺。只数登记，不带数值。 */
  var cellTailIssues = [], cellTailChecked = 0;
  for (var _tc = 1; _tc <= 26; _tc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellT = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _tc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellTailChecked += cellT.length;
      var seenT = Object.create(null), dupT = [];
      cellT.forEach(function (e) {
        var ppT = e.id ? asset420IdCheck(e.id, 'food') : null;
        if (!ppT) return;
        if (seenT[ppT.name] && dupT.indexOf(ppT.name) < 0) dupT.push(ppT.name);
        seenT[ppT.name] = true;
      });
      if (dupT.length) {
        cellTailIssues.push({ batch: _tc, track: tr.name,
          count: cellT.length, dupTails: dupT });
      }
    });
  }
  /* 第十四步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内编号类段与册上类名——册上类名写明了
   * 却与编号里的类段对不上（编号写蔬菜菌菇、册上写
   * 肉类蛋白这类），单列清单只摆出来核对、不擅自改名
   * 改号；类名没写明的不算对不上。没对上的册格内类
   * 名数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellCatIssues = [], cellCatChecked = 0;
  var _catNameSet = Object.create(null);
  Object.keys(_a420CatNames).forEach(function (k) {
    _catNameSet[_a420CatNames[k]] = k;
  });
  for (var _cc = 1; _cc <= 26; _cc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellC = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _cc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellCatChecked += cellC.length;
      var badCat = [];
      cellC.forEach(function (e) {
        var ppC = e.id ? asset420IdCheck(e.id, 'food') : null;
        if (!ppC || !_catNameSet[e.catName]) return;
        if (_catNameSet[e.catName] !== ppC.cat &&
            badCat.indexOf(e.name) < 0) badCat.push(e.name);
      });
      if (badCat.length) {
        cellCatIssues.push({ batch: _cc, track: tr.name,
          count: cellC.length, badCatNames: badCat });
      }
    });
  }
  /* 第十五步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内登记单位——抽样食材一味一件，册上单
   * 位写成份、件这类不是「味」的单列清单只摆出来核
   * 对、不擅自改单位。没对上的册格内单位数不到，明
   * 说暂缺。只数登记，不带经营数值。 */
  var cellUnitIssues = [], cellUnitChecked = 0;
  for (var _uc = 1; _uc <= 26; _uc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellU = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _uc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellUnitChecked += cellU.length;
      var badUnit = [];
      cellU.forEach(function (e) {
        if (e.unit !== '味' && badUnit.indexOf(e.name) < 0) {
          badUnit.push(e.name);
        }
      });
      if (badUnit.length) {
        cellUnitIssues.push({ batch: _uc, track: tr.name,
          count: cellU.length, badUnitNames: badUnit });
      }
    });
  }
  /* 第十六步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内样子细致程度——食材册照近看细致做，格内精
   * 度档没写明或写成中景清楚、远看简洁这类别的档的
   * 单列清单只摆出来核对、不擅自改样子细致程度。没对上的册格
   * 内样子细致程度数不到，明说暂缺。只数登记，不带数值。 */
  var cellTierIssues = [], cellTierChecked = 0;
  for (var _gc = 1; _gc <= 26; _gc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellG = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _gc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellTierChecked += cellG.length;
      var badTier = [];
      cellG.forEach(function (e) {
        if (e.tierName !== '近看细致' && badTier.indexOf(e.name) < 0) {
          badTier.push(e.name);
        }
      });
      if (badTier.length) {
        cellTierIssues.push({ batch: _gc, track: tr.name,
          count: cellG.length, badTierNames: badTier });
      }
    });
  }
  /* 第十七步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内样子说明——抽样食材样子说明没写明
   * 的单列清单只摆出来核对、不擅自补写。没对上的册
   * 格内样子说明数不到，明说暂缺。只数登记，不带数值。 */
  var cellDescIssues = [], cellDescChecked = 0;
  for (var _dc = 1; _dc <= 26; _dc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellD = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescChecked += cellD.length;
      var badDesc = [];
      cellD.forEach(function (e) {
        if (!e.desc && badDesc.indexOf(e.name) < 0) {
          badDesc.push(e.name);
        }
      });
      if (badDesc.length) {
        cellDescIssues.push({ batch: _dc, track: tr.name,
          count: cellD.length, badDescNames: badDesc });
      }
    });
  }
  /* 第十八步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内赛道清单——同一味赛道清单里同一赛道
   * 重复写、或写了十二赛道之外的赛道的单列清单只摆
   * 出来核对、不擅自改赛道清单。没对上的册格内赛道
   * 清单数不到，明说暂缺。只数登记，不带数值。 */
  var cellTrackIssues = [], cellTrackChecked = 0;
  var _trackNames419 = ASSET420_TRACKS.map(function (t) { return t.name; });
  for (var _kc = 1; _kc <= 26; _kc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellK = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _kc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellTrackChecked += cellK.length;
      var badTrack = [];
      cellK.forEach(function (e) {
        var seenTr = Object.create(null), bad = false;
        e.tracks.forEach(function (tn) {
          if (seenTr[tn] || _trackNames419.indexOf(tn) < 0) bad = true;
          seenTr[tn] = true;
        });
        if (bad && badTrack.indexOf(e.name) < 0) badTrack.push(e.name);
      });
      if (badTrack.length) {
        cellTrackIssues.push({ batch: _kc, track: tr.name,
          count: cellK.length, badTrackNames: badTrack });
      }
    });
  }
  /* 赛道写的是册上没有的、或压根没写赛道的抽样件，
   * 进不了任何一格：也计入这一层对不上的清单，不
   * 能因为没进格就报格内赛道清单都对得上。 */
  var _orphanTrack419 = Object.create(null);
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample) return;
    var hasKnown = e.tracks.some(function (tn) {
      return _trackNames419.indexOf(tn) >= 0;
    });
    if (hasKnown) return;
    cellTrackChecked++;
    var trackTxt = e.tracks.length
      ? e.tracks.join('、') : '（没写赛道）';
    var oKey = (e.batch || 0) + '|' + trackTxt;
    var oRow = _orphanTrack419[oKey] ||
      (_orphanTrack419[oKey] = { batch: e.batch || 0,
        track: trackTxt, count: 0, badTrackNames: [] });
    oRow.count++;
    if (oRow.badTrackNames.indexOf(e.name) < 0) {
      oRow.badTrackNames.push(e.name);
    }
  });
  Object.keys(_orphanTrack419)
    .map(function (k) { return _orphanTrack419[k]; })
    .sort(function (a, b) {
      return a.batch - b.batch ||
        (a.track < b.track ? -1 : a.track > b.track ? 1 : 0);
    })
    .forEach(function (r) { cellTrackIssues.push(r); });
  /* 第十九步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内名称写法——册上名字带规格或包装后缀
   * （括号规格、重量、整箱散装这类）、照本名对不上
   * 的单列清单只摆出来核对、不擅自改名；照本名登记
   * 的不算对不上。没对上的册格内名称写法数不到，明
   * 说暂缺。只数登记，不带经营数值。 */
  var cellNameFormIssues = [], cellNameFormChecked = 0;
  for (var _fc = 1; _fc <= 26; _fc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellF = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _fc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellNameFormChecked += cellF.length;
      var badNameForm = [];
      cellF.forEach(function (e) {
        if (_a420NormName(e.name) !== e.name &&
            badNameForm.indexOf(e.name) < 0) {
          badNameForm.push(e.name);
        }
      });
      if (badNameForm.length) {
        cellNameFormIssues.push({ batch: _fc, track: tr.name,
          count: cellF.length, badNameFormNames: badNameForm });
      }
    });
  }
  /* 第二十步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内编号序号连续性——同一编号前段下序号
   * 从001起逐个对，缺号的、缺的是哪几个序号单列清
   * 单只摆出来核对、不擅自补号；缺号可能是退下的件、
   * 编号不重用。没对上的册格内序号连续性数不到，明
   * 说暂缺。只数登记，不带经营数值。 */
  var cellSeqGapIssues = [], cellSeqGapChecked = 0, cellSeqGapTotal = 0;
  var cellSeqBadIdTotal = 0;
  for (var _qc = 1; _qc <= 26; _qc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellQ = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _qc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSeqGapChecked += cellQ.length;
      var byQPrefix = Object.create(null);
      var badSeqId = [];
      cellQ.forEach(function (e) {
        var ppQ = e.id ? asset420IdCheck(e.id, 'food') : null;
        if (!ppQ) {
          /* 没编号或编号对不上的，序号无从对起，也计入
           * 这一层对不上的清单，不报无缺号。 */
          cellSeqBadIdTotal++;
          if (badSeqId.indexOf(e.name) < 0) badSeqId.push(e.name);
          return;
        }
        var preQ = 'xw-' + ppQ.code + '-' + ppQ.cat + '-' + ppQ.name;
        var rowQ = byQPrefix[preQ] ||
          (byQPrefix[preQ] = { name: e.name, seqs: [] });
        if (rowQ.seqs.indexOf(ppQ.seq) < 0) rowQ.seqs.push(ppQ.seq);
      });
      var gapRowsQ = Object.keys(byQPrefix)
        .map(function (k) { return byQPrefix[k]; })
        .map(function (r) {
          var seqsQ = r.seqs.slice().sort(function (x, y) { return x - y; });
          var missingQ = [];
          for (var iQ = 1; iQ <= seqsQ[seqsQ.length - 1]; iQ++) {
            if (seqsQ.indexOf(iQ) < 0) missingQ.push(padSeq(iQ));
          }
          return { name: r.name, present: seqsQ.map(padSeq),
            missing: missingQ };
        })
        .filter(function (r) { return r.missing.length; });
      if (gapRowsQ.length || badSeqId.length) {
        cellSeqGapTotal += gapRowsQ.reduce(function (nQ, r) {
          return nQ + r.missing.length;
        }, 0);
        cellSeqGapIssues.push({ batch: _qc, track: tr.name,
          count: cellQ.length,
          gapNames: gapRowsQ.map(function (r) { return r.name; }),
          gaps: gapRowsQ, badIdNames: badSeqId });
      }
    });
  }
  /* 第二十一步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内编号册码段——食材册的件编号册码段须
   * 是食材册码，写成别册册码、或编号暂缺对不上的单
   * 列清单只摆出来核对、不擅自改号。没对上的册格内
   * 册码段数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellCodeIssues = [], cellCodeChecked = 0, cellCodeBadTotal = 0;
  for (var _kc = 1; _kc <= 26; _kc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellK = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _kc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellCodeChecked += cellK.length;
      var badCode = [];
      cellK.forEach(function (e) {
        var ppK = e.id ? asset420IdCheck(e.id) : null;
        if (!ppK || ppK.code !== 'fod') {
          cellCodeBadTotal++;
          if (badCode.indexOf(e.name) < 0) badCode.push(e.name);
        }
      });
      if (badCode.length) {
        cellCodeIssues.push({ batch: _kc, track: tr.name,
          count: cellK.length, badCodeNames: badCode });
      }
    });
  }
  /* 第二十二步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内编号名段与册上名——这味登记时定的名
   * 段写在抽样册上，编号名段与它对不上、或编号暂缺
   * 对不上的单列清单只摆出来核对、不擅自改名改号。
   * 没对上的册格内名段数不到，明说暂缺。只数登记，
   * 不带经营数值。 */
  var slugByName = Object.create(null);
  [ASSET420_SAMPLE,
      (typeof ASSET387_SAMPLE !== 'undefined' ? ASSET387_SAMPLE : null),
      (typeof ASSET388_SAMPLE !== 'undefined' ? ASSET388_SAMPLE : null),
      (typeof ASSET390_SAMPLE !== 'undefined' ? ASSET390_SAMPLE : null),
      (typeof ASSET391_SAMPLE !== 'undefined' ? ASSET391_SAMPLE : null),
      (typeof ASSET392_SAMPLE !== 'undefined' ? ASSET392_SAMPLE : null),
      (typeof ASSET394_SAMPLE !== 'undefined' ? ASSET394_SAMPLE : null),
      (typeof ASSET395_SAMPLE !== 'undefined' ? ASSET395_SAMPLE : null),
      (typeof ASSET396_SAMPLE !== 'undefined' ? ASSET396_SAMPLE : null),
      (typeof ASSET398_SAMPLE !== 'undefined' ? ASSET398_SAMPLE : null),
      (typeof ASSET399_SAMPLE !== 'undefined' ? ASSET399_SAMPLE : null),
      (typeof ASSET400_SAMPLE !== 'undefined' ? ASSET400_SAMPLE : null),
      (typeof ASSET402_SAMPLE !== 'undefined' ? ASSET402_SAMPLE : null),
      (typeof ASSET403_SAMPLE !== 'undefined' ? ASSET403_SAMPLE : null),
      (typeof ASSET404_SAMPLE !== 'undefined' ? ASSET404_SAMPLE : null),
      (typeof ASSET406_SAMPLE !== 'undefined' ? ASSET406_SAMPLE : null),
      (typeof ASSET407_SAMPLE !== 'undefined' ? ASSET407_SAMPLE : null),
      (typeof ASSET408_SAMPLE !== 'undefined' ? ASSET408_SAMPLE : null),
      (typeof ASSET410_SAMPLE !== 'undefined' ? ASSET410_SAMPLE : null),
      (typeof ASSET411_SAMPLE !== 'undefined' ? ASSET411_SAMPLE : null),
      (typeof ASSET412_SAMPLE !== 'undefined' ? ASSET412_SAMPLE : null),
      (typeof ASSET414_SAMPLE !== 'undefined' ? ASSET414_SAMPLE : null),
      (typeof ASSET415_SAMPLE !== 'undefined' ? ASSET415_SAMPLE : null),
      (typeof ASSET416_SAMPLE !== 'undefined' ? ASSET416_SAMPLE : null),
      (typeof ASSET418_SAMPLE !== 'undefined' ? ASSET418_SAMPLE : null),
      (typeof ASSET419_SAMPLE !== 'undefined' ? ASSET419_SAMPLE : null)
  ].forEach(function (list) {
    if (!Array.isArray(list)) return;
    list.forEach(function (sm) {
      if (sm && typeof sm.name === 'string' && typeof sm.slug === 'string' &&
          !slugByName[_a420NormName(sm.name)]) {
        slugByName[_a420NormName(sm.name)] = sm.slug;
      }
    });
  });
  var cellSlugIssues = [], cellSlugChecked = 0, cellSlugBadTotal = 0;
  for (var _sc = 1; _sc <= 26; _sc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellS = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _sc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSlugChecked += cellS.length;
      var badSlug = [];
      cellS.forEach(function (e) {
        var ppS = e.id ? asset420IdCheck(e.id) : null;
        var wantSlug = slugByName[_a420NormName(e.name)];
        if (!ppS || (wantSlug && ppS.name !== wantSlug)) {
          cellSlugBadTotal++;
          if (badSlug.indexOf(e.name) < 0) badSlug.push(e.name);
        }
      });
      if (badSlug.length) {
        cellSlugIssues.push({ batch: _sc, track: tr.name,
          count: cellS.length, badSlugNames: badSlug });
      }
    });
  }
  /* 第二十三步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内复用说法——同一味多条赛道共用、多
   * 家店调用只登记一件、同一编号，复用说法没写明只
   * 登记一件或同一编号的单列清单只摆出来核对、不擅
   * 自改说法。没对上的册格内复用说法数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellReuseIssues = [], cellReuseChecked = 0, cellReuseBadTotal = 0;
  for (var _rc = 1; _rc <= 26; _rc++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellR = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _rc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellReuseChecked += cellR.length;
      var badReuse = [];
      cellR.forEach(function (e) {
        var reuseText = typeof e.reuse === 'string' ? e.reuse : '';
        if (reuseText.indexOf('只登记一件') < 0 ||
            reuseText.indexOf('同一编号') < 0) {
          cellReuseBadTotal++;
          if (badReuse.indexOf(e.name) < 0) badReuse.push(e.name);
        }
      });
      if (badReuse.length) {
        cellReuseIssues.push({ batch: _rc, track: tr.name,
          count: cellR.length, badReuseNames: badReuse });
      }
    });
  }
  /* 第二十九步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内样子说明批次说法——样子说明里写的批
   * 次须与登记批次对得上（第一批说明里不写批次也算对
   * 得上），写错批次、或第二批起说明里没写批次的单列
   * 清单只摆出来核对、不擅自改说明。没对上的册格内样
   * 子说明批次说法数不到，明说暂缺。只数登记，不带数
   * 值。 */
  var _batchWord419 = ['', '第一批', '第二批', '第三批', '第四批',
    '第五批', '第六批', '第七批', '第八批', '第九批', '第十批',
    '第十一批', '第十二批', '第十三批', '第十四批', '第十五批',
    '第十六批', '第十七批', '第十八批', '第十九批', '第二十批',
    '第二十一批', '第二十二批', '第二十三批', '第二十四批', '第二十五批', '第二十六批'];
  var cellBatchDescIssues = [], cellBatchDescChecked = 0;
  var cellBatchDescBadTotal = 0;
  for (var _bd = 1; _bd <= 26; _bd++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellBD = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _bd &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellBatchDescChecked += cellBD.length;
      var badBatchDesc = [];
      cellBD.forEach(function (e) {
        var descText = typeof e.desc === 'string' ? e.desc : '';
        var wantWord = _batchWord419[e.batch] || '';
        var okWord = e.batch === 1
          ? _batchWord419.slice(2).every(function (w) {
              return descText.indexOf(w) < 0;
            })
          : !!wantWord && descText.indexOf(wantWord) >= 0;
        if (!okWord) {
          cellBatchDescBadTotal++;
          if (badBatchDesc.indexOf(e.name) < 0) badBatchDesc.push(e.name);
        }
      });
      if (badBatchDesc.length) {
        cellBatchDescIssues.push({ batch: _bd, track: tr.name,
          count: cellBD.length, badBatchDescNames: badBatchDesc });
      }
    });
  }
  /* 第二十九步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内样子说明典型食材说法——抽样登记的
   * 样子说明须写明典型食材，没写明的单列清单只摆
   * 出来核对、不擅自改说明。没对上的册格内样子说
   * 明典型食材说法数不到，明说暂缺。只数登记，不
   * 带经营数值。 */
  var cellDescKindIssues = [], cellDescKindChecked = 0;
  var cellDescKindBadTotal = 0;
  for (var _dk = 1; _dk <= 26; _dk++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellDK = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dk &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescKindChecked += cellDK.length;
      var badDescKind = [];
      cellDK.forEach(function (e) {
        var descKindText = typeof e.desc === 'string' ? e.desc : '';
        if (descKindText.indexOf('典型食材') < 0) {
          cellDescKindBadTotal++;
          if (badDescKind.indexOf(e.name) < 0) badDescKind.push(e.name);
        }
      });
      if (badDescKind.length) {
        cellDescKindIssues.push({ batch: _dk, track: tr.name,
          count: cellDK.length, badDescKindNames: badDescKind });
      }
    });
  }
  /* 第二十九步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内样子说明赛道说法——样子说明须写明
   * 哪几条赛道共用这一件、或单条赛道用的那条赛道，
   * 没写明、或写漏了共用赛道的单列清单只摆出来核
   * 对、不擅自改说明。没对上的册格内样子说明赛道说
   * 法数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellDescTrackIssues = [], cellDescTrackChecked = 0;
  var cellDescTrackBadTotal = 0;
  for (var _dt = 1; _dt <= 26; _dt++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellDT = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dt &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescTrackChecked += cellDT.length;
      var badDescTrack = [];
      cellDT.forEach(function (e) {
        var descTrackText = typeof e.desc === 'string' ? e.desc : '';
        var formOk = e.tracks.length > 1
          ? descTrackText.indexOf('赛道共用这一件') >= 0
          : descTrackText.indexOf('赛道用的这一件') >= 0;
        var namesOk = e.tracks.every(function (t) {
          return descTrackText.indexOf(t) >= 0;
        });
        if (!formOk || !namesOk) {
          cellDescTrackBadTotal++;
          if (badDescTrack.indexOf(e.name) < 0) badDescTrack.push(e.name);
        }
      });
      if (badDescTrack.length) {
        cellDescTrackIssues.push({ batch: _dt, track: tr.name,
          count: cellDT.length, badDescTrackNames: badDescTrack });
      }
    });
  }
  /* 第二十九步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内编号序号首件——抽样件是这一味首件登
   * 记，编号序号照001，序号不是001、或编号暂缺对不
   * 上的单列清单只摆出来核对、不擅自改号。没对上的
   * 册格内编号序号首件数不到，明说暂缺。只数登记，
   * 不带经营数值。 */
  var cellSeqOneIssues = [], cellSeqOneChecked = 0;
  var cellSeqOneBadTotal = 0;
  for (var _so = 1; _so <= 26; _so++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellSO = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _so &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSeqOneChecked += cellSO.length;
      var badSeqOne = [];
      cellSO.forEach(function (e) {
        var pSO = e.id && asset420IdCheck(e.id, 'food');
        if (!pSO || pSO.seq !== 1) {
          cellSeqOneBadTotal++;
          if (badSeqOne.indexOf(e.name) < 0) badSeqOne.push(e.name);
        }
      });
      if (badSeqOne.length) {
        cellSeqOneIssues.push({ batch: _so, track: tr.name,
          count: cellSO.length, badSeqOneNames: badSeqOne });
      }
    });
  }
  /* 第二十九步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内样子说明抽样说法——抽样登记的样
   * 子说明须写明是十二赛道抽样添进来的，没写明
   * 的单列清单只摆出来核对、不擅自改说明。没对
   * 上的册格内样子说明抽样说法数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellDescSampleIssues = [], cellDescSampleChecked = 0;
  var cellDescSampleBadTotal = 0;
  for (var _ds = 1; _ds <= 26; _ds++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellDS = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ds &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescSampleChecked += cellDS.length;
      var badDescSample = [];
      cellDS.forEach(function (e) {
        var descSampleText = typeof e.desc === 'string' ? e.desc : '';
        if (descSampleText.indexOf('十二赛道抽样') < 0) {
          cellDescSampleBadTotal++;
          if (badDescSample.indexOf(e.name) < 0) badDescSample.push(e.name);
        }
      });
      if (badDescSample.length) {
        cellDescSampleIssues.push({ batch: _ds, track: tr.name,
          count: cellDS.length, badDescSampleNames: badDescSample });
      }
    });
  }
  /* 第二十九步再深一层：二十六批乘十二赛道三百一十二格
   * 逐格复核格内样子说明共用说法——多条赛道共用的
   * 样子说明须写明赛道共用这一件，单条赛道用的须
   * 写明那条赛道用的这一件，写反或没写清的单列清
   * 单只摆出来核对、不擅自改说明。没对上的册格内
   * 样子说明共用说法数不到，明说暂缺。只数登记，
   * 不带经营数值。 */
  var cellDescShareIssues = [], cellDescShareChecked = 0;
  var cellDescShareBadTotal = 0;
  for (var _dh = 1; _dh <= 26; _dh++) {
    ASSET420_TRACKS.forEach(function (tr) {
      var cellDH = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dh &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescShareChecked += cellDH.length;
      var badDescShare = [];
      cellDH.forEach(function (e) {
        var descShareText = typeof e.desc === 'string' ? e.desc : '';
        var shareOk = e.tracks.length > 1
          ? descShareText.indexOf('赛道共用这一件') >= 0
          : e.tracks.length === 1 &&
            descShareText.indexOf('赛道用的这一件') >= 0 &&
            descShareText.indexOf('共用这一件') < 0;
        if (!shareOk) {
          cellDescShareBadTotal++;
          if (badDescShare.indexOf(e.name) < 0) badDescShare.push(e.name);
        }
      });
      if (badDescShare.length) {
        cellDescShareIssues.push({ batch: _dh, track: tr.name,
          count: cellDH.length, badDescShareNames: badDescShare });
      }
    });
  }
  /* 样子细致程度缺口按册列清单：哪册缺几件、缺的是哪几件 */
  var tierGapsByBook = ASSET420_BOOKS.map(function (book) {
    var gaps = tierMissing.filter(function (r) {
      return r.bookKey === book.key;
    });
    return { key: book.key, name: book.name, gapCount: gaps.length,
      names: gaps.slice(0, ASSET420_PARAMS.listNameCap)
        .map(function (r) { return r.name; }) };
  }).filter(function (r) { return r.gapCount > 0; });
  var tierGapTotal = tierMissing.length;
  /* 账上点得到与只登记样子按册分开列，样子说明缺口按册列 */
  var pointedByBook = col.books.map(function (b) {
    var pointed = b.entries.filter(function (e) {
      return e.examples.length;
    }).length;
    return { key: b.key, name: b.name, pointedCount: pointed,
      shapeOnlyCount: b.entries.length - pointed };
  });
  var descGapsByBook = ASSET420_BOOKS.map(function (book) {
    var gaps = descMissing.filter(function (r) {
      return r.bookKey === book.key;
    });
    return { key: book.key, name: book.name, gapCount: gaps.length,
      names: gaps.slice(0, ASSET420_PARAMS.listNameCap)
        .map(function (r) { return r.name; }) };
  }).filter(function (r) { return r.gapCount > 0; });
  var dup = Object.keys(byId)
    .map(function (k) { return byId[k]; })
    .filter(function (r) { return r.count > 1; });
  var idCrossBook = dup.filter(function (r) { return r.books.length > 1; });
  var sameName = Object.keys(byName)
    .map(function (k) { return byName[k]; })
    .filter(function (r) { return r.ids.length > 1; })
    .map(function (r) {
      /* 分清同一册里重复登记，还是跨册同名两件 */
      var sameBook = Object.keys(r.perBook).some(function (k) {
        return r.perBook[k].length > 1;
      });
      return { name: r.name, ids: r.ids, books: r.books,
        sameBook: sameBook, crossBook: r.books.length > 1,
        kindText: sameBook && r.books.length > 1 ? '同一册里有重复、又跨了册'
          : sameBook ? '同一册里重复登记'
          : '跨册同名、是两件' };
    });
  var sameNameSameBookCount = sameName.filter(function (r) {
    return r.sameBook;
  }).length;
  var sameNameCrossBookCount = sameName.filter(function (r) {
    return r.crossBook;
  }).length;
  var shapeOnlyCount = pool.length - pointedCount;
  var missingBooks = col.books
    .filter(function (b) { return b.status === 'missing'; })
    .map(function (b) { return b.name; });
  var partialBooks = col.books
    .filter(function (b) { return b.status === 'partial' || b.status === 'empty'; })
    .map(function (b) { return b.name; });
  var registered = 0, known = 0;
  col.books.forEach(function (b) {
    if (b.registered !== null) registered += b.registered;
    known += b.knownCount;
  });
  var clean = !missingBooks.length && !partialBooks.length &&
    !dup.length && !bad.length && !sameName.length && !tierMissing.length &&
    !foodBatchCounts.sampleNoBatch && !refDangling.length &&
    !sampleNoTrack.length && !batchTrackMissing.length &&
    !cellIdIssues.length && !cellNameIssues.length && !cellTailIssues.length && !cellCatIssues.length && !cellUnitIssues.length && !cellTierIssues.length && !cellDescIssues.length && !cellTrackIssues.length && !cellNameFormIssues.length && !cellSeqGapIssues.length && !cellCodeIssues.length && !cellSlugIssues.length && !cellReuseIssues.length && !cellBatchDescIssues.length && !cellDescKindIssues.length && !cellDescTrackIssues.length && !cellSeqOneIssues.length && !cellDescSampleIssues.length && !cellDescShareIssues.length && !(typeof batchTrackRefill !== 'undefined' && batchTrackRefill.length);
  /* 样子说明还没写明的只摆出来待补，不挡照编号取用，
   * 也不算核对没齐——那是册面说明的欠账，不是编号的。
   * 编号缺号同理：可能是退下的件，只摆出来核对。 */
  var cap = ASSET420_PARAMS.listNameCap;
  var text = '九册摆到一处核对：眼下收齐' +
    (9 - missingBooks.length - partialBooks.length) + '册' +
    (missingBooks.length || partialBooks.length
      ? '、对上的册登记' + registered + '件样子（没对上的不算进这个数）'
      : '、登记' + registered + '件样子') +
    '，能照账数清' + known + '件' +
    (missingBooks.length
      ? '；' + missingBooks.join('、') + '的登记还没对上，那几册先不报数、也不算核对过'
      : '') +
    (partialBooks.length
      ? '；' + partialBooks.join('、') + '只对上一截，那一截先不报数' : '') +
    '。同一件多处摆、多条赛道共用，还是同一编号。' +
    (pool.length
      ? '账上点得到例子的' + pointedCount + '件，只登记了样子的' +
        shapeOnlyCount + '件，只登记样子不算毛病、也不冒充账上在用。'
      : '') +
    (foodBatchCounts.batch1 || foodBatchCounts.batch2 ||
        foodBatchCounts.batch3 || foodBatchCounts.batch4 ||
        foodBatchCounts.batch5 || foodBatchCounts.batch6 || foodBatchCounts.batch7 || foodBatchCounts.batch8 || foodBatchCounts.batch9 || foodBatchCounts.batch10 || foodBatchCounts.batch11 || foodBatchCounts.batch12 || foodBatchCounts.batch13 || foodBatchCounts.batch14 || foodBatchCounts.batch15 || foodBatchCounts.batch16 || foodBatchCounts.batch17 || foodBatchCounts.batch18 || foodBatchCounts.batch19 || foodBatchCounts.batch20 || foodBatchCounts.batch21 || foodBatchCounts.batch22 || foodBatchCounts.batch23 || foodBatchCounts.batch24 || foodBatchCounts.batch25 || foodBatchCounts.batch26
      ? '食材抽样第一批' + foodBatchCounts.batch1 + '味、第二批' +
        foodBatchCounts.batch2 + '味、第三批' + foodBatchCounts.batch3 +
        '味、第四批' + foodBatchCounts.batch4 + '味、第五批' +
        foodBatchCounts.batch5 + '味、第六批' + foodBatchCounts.batch6 + '味、第七批' +
        foodBatchCounts.batch7 + '味、第八批' + foodBatchCounts.batch8 + '味、第九批' + foodBatchCounts.batch9 + '味、第十批' + foodBatchCounts.batch10 + '味、第十一批' + foodBatchCounts.batch11 + '味、第十二批' + foodBatchCounts.batch12 + '味、第十三批' + foodBatchCounts.batch13 + '味、第十四批' + foodBatchCounts.batch14 + '味、第十五批' + foodBatchCounts.batch15 + '味、第十六批' + foodBatchCounts.batch16 + '味、第十七批' + foodBatchCounts.batch17 + '味、第十八批' + foodBatchCounts.batch18 + '味、第十九批' + foodBatchCounts.batch19 + '味、第二十批' + foodBatchCounts.batch20 + '味、第二十一批' + foodBatchCounts.batch21 + '味、第二十二批' + foodBatchCounts.batch22 + '味、第二十三批' + foodBatchCounts.batch23 + '味、第二十四批' + foodBatchCounts.batch24 + '味、第二十五批' + foodBatchCounts.batch25 + '味、第二十六批' + foodBatchCounts.batch26 + '味。'
      : '') +
    (pool.length
      ? '复用实证分两类：多条赛道共用同一编号的' + reuseTrackCount +
        '件、多处取用同一编号的' + reusePlaceCount +
        '件；账上点得到与只登记样子、样子说明缺口都按册列在下面清单里。'
      : '') +
    (segmentConflicts.length
      ? '编号末段同名却分属不同册的' + segmentConflicts.length +
        '组摆出来核对，多半是两件，也防同一件在两册各登记一遍。'
      : '') +
    (tierGapTotal
      ? '样子细致程度缺口共' + tierGapTotal + '件，按册列在下面清单里。' : '') +
    (pool.length
      ? '册间引用核对：食材写明赛道引用' + refTrackCount + '处' +
        (refDangling.length
          ? '，其中' + refDangling.length + '处写的是册上没有的赛道'
          : '，都对得上十二赛道') +
        (sampleNoTrack.length
          ? '；' + sampleNoTrack.length + '味抽样食材没写赛道' : '') +
        '；编号末段跨册同名的引用组' + segmentConflicts.length + '组' +
        (missingBooks.length || partialBooks.length
          ? '（没对上的册引用数不到，先不算全册核对过）' : '') + '。'
      : '') +
    (pool.length
      ? (seqGapTotal || bad.length
          ? '编号连续性对不上的：' +
            (seqGapTotal
              ? '缺口共' + seqGapTotal + '个序号、' +
                seqGaps.length + '组，按册列在下面清单里'
              : '') +
            (bad.length
              ? (seqGapTotal ? '，' : '') + '编号暂缺或对不上的' +
                bad.length + '件，序号无从对起'
              : '') +
            '，缺号可能是退下的件，不擅自补号。'
          : '编号连续性：已摆出的件同一编号前段下序号从001起无缺号' +
            (missingBooks.length || partialBooks.length
              ? '，没对上的册缺号数不到、暂缺' : '') + '。')
      : '');
  if (pool.length) {
    text += '批次与赛道逐格核对：二十六批乘十二赛道共' +
      batchTrackCells.length + '格' +
      (batchTrackMissing.length
        ? '，其中' + batchTrackMissing.length +
          '格一味都没有，列在下面清单里'
        : '，每格都登记了食材') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册逐格数不到，先不算全部核对过）' : '') + '。';
    text += (batchTrackRefill.length
        ? '缺格补录清单：' + batchTrackRefill.length +
          '格不足三味、共差' + batchTrackRefillNeed +
          '味，列在下面清单里，只摆出来待补、不擅自登记'
        : '缺格补录清单：三百一十二格每格都登记了至少三味，没有要补录的格') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册补录数不到、暂缺）' : '') + '。' +
      '格内编号连续性复核：三百一十二格里共复核' + cellIdChecked + '味次' +
      (cellIdIssues.length
        ? '，' + cellIdIssues.length +
          '格编号有对不上的，列在下面清单里'
        : '，格内没有重号、没有编号暂缺或对不上的、同一编号前段序号在格内无断号') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号数不到、暂缺）' : '') + '。';
    text += '逐批赛道覆盖：二十六批里' +
      (batchCoverageGap.length
        ? batchCoverageGap.length + '批有赛道一味都没有，列在下面清单里'
        : '每批十二赛道都登记了食材') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册覆盖数不到、暂缺）' : '') + '。' +
      '格内同名复核：三百一十二格里共复核' + cellNameChecked + '味次' +
      (cellNameIssues.length
        ? '，' + cellNameIssues.length +
          '格有同名多件，列在下面清单里，只摆出来核对、不擅自合并'
        : '，格内没有同名多件') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内同名数不到、暂缺）' : '') + '。' +
      '格内编号末段同名复核：三百一十二格里共复核' + cellTailChecked + '味次' +
      (cellTailIssues.length
        ? '，' + cellTailIssues.length +
          '格有编号末段同名多件，列在下面清单里，只摆出来核对、不擅自合并'
        : '，格内没有编号末段同名多件') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内末段同名数不到、暂缺）' : '') + '。' +
      '格内编号类段与册上类名复核：三百一十二格里共复核' + cellCatChecked + '味次' +
      (cellCatIssues.length
        ? '，' + cellCatIssues.length +
          '格有类名与编号对不上的，列在下面清单里，只摆出来核对、不擅自改名改号'
        : '，格内没有类名与编号对不上的') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内类名数不到、暂缺）' : '') + '。' +
      '格内登记单位复核：三百一十二格里共复核' + cellUnitChecked + '味次' +
      (cellUnitIssues.length
        ? '，' + cellUnitIssues.length +
          '格有单位不是「味」的，列在下面清单里，只摆出来核对、不擅自改单位'
        : '，格内单位都照「味」登记') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内单位数不到、暂缺）' : '') + '。' +
      '格内样子细致程度复核：三百一十二格里共复核' + cellTierChecked + '味次' +
      (cellTierIssues.length
        ? '，' + cellTierIssues.length +
          '格有样子细致程度没写明或不是近看细致的，列在下面清单里，只摆出来核对、不擅自改样子细致程度'
        : '，格内样子细致程度都照近看细致登记') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子细致程度数不到、暂缺）' : '') + '。' +
      '格内样子说明复核：三百一十二格里共复核' + cellDescChecked + '味次' +
      (cellDescIssues.length
        ? '，' + cellDescIssues.length +
          '格有样子说明没写明的，列在下面清单里，只摆出来核对、不擅自补写'
        : '，格内样子说明都写明了') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明数不到、暂缺）' : '') + '。' +
      '格内赛道清单复核：三百一十二格里共复核' + cellTrackChecked + '味次' +
      (cellTrackIssues.length
        ? '，' + cellTrackIssues.length +
          '格有赛道清单对不上的，列在下面清单里，只摆出来核对、不擅自改赛道清单'
        : '，格内赛道清单都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内赛道清单数不到、暂缺）' : '') + '。' +
      '格内名称写法复核：三百一十二格里共复核' + cellNameFormChecked + '味次' +
      (cellNameFormIssues.length
        ? '，' + cellNameFormIssues.length +
          '格有名称带规格或包装后缀的，列在下面清单里，只摆出来核对、不擅自改名'
        : '，格内名称都照本名登记') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内名称写法数不到、暂缺）' : '') + '。' +
      '格内编号序号连续性复核：三百一十二格里共复核' + cellSeqGapChecked + '味次' +
      (cellSeqGapIssues.length
        ? '，' + cellSeqGapIssues.length +
          (cellSeqGapTotal
            ? '格有编号序号缺号的、共缺' + cellSeqGapTotal + '个序号' +
              (cellSeqBadIdTotal
                ? '，另有编号暂缺或对不上的' + cellSeqBadIdTotal + '味次'
                : '')
            : '格有编号暂缺或对不上的' + cellSeqBadIdTotal + '味次') +
          '，列在下面清单里，只摆出来核对、不擅自补号'
        : '，格内同一编号前段下序号从001起无缺号') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内序号连续性数不到、暂缺）' : '') + '。' +
      '格内编号册码段复核：三百一十二格里共复核' + cellCodeChecked + '味次' +
      (cellCodeIssues.length
        ? '，' + cellCodeIssues.length +
          '格有编号册码段不是食材册码或编号暂缺对不上的、共' +
          cellCodeBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号册码段都是食材册码') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内册码段数不到、暂缺）' : '') + '。' +
      '格内编号名段复核：三百一十二格里共复核' + cellSlugChecked + '味次' +
      (cellSlugIssues.length
        ? '，' + cellSlugIssues.length +
          '格有编号名段与册上名对不上或编号暂缺对不上的、共' +
          cellSlugBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改名改号'
        : '，格内编号名段都与册上名对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内名段数不到、暂缺）' : '') + '。' +
      '格内复用说法复核：三百一十二格里共复核' + cellReuseChecked + '味次' +
      (cellReuseIssues.length
        ? '，' + cellReuseIssues.length +
          '格有复用说法没写明只登记一件同一编号的、共' +
          cellReuseBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说法'
        : '，格内复用说法都写明只登记一件、同一编号') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内复用说法数不到、暂缺）' : '') + '。' +
      '格内样子说明批次说法复核：三百一十二格里共复核' +
      cellBatchDescChecked + '味次' +
      (cellBatchDescIssues.length
        ? '，' + cellBatchDescIssues.length +
          '格有样子说明批次与登记批次对不上的、共' +
          cellBatchDescBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明批次都与登记批次对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明批次说法数不到、暂缺）' : '') + '。' +
      '格内样子说明典型食材说法复核：三百一十二格里共复核' +
      cellDescKindChecked + '味次' +
      (cellDescKindIssues.length
        ? '，' + cellDescKindIssues.length +
          '格有样子说明没写明典型食材的、共' +
          cellDescKindBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明典型食材') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明典型食材说法数不到、暂缺）' : '') + '。' +
      '格内样子说明赛道说法复核：三百一十二格里共复核' +
      cellDescTrackChecked + '味次' +
      (cellDescTrackIssues.length
        ? '，' + cellDescTrackIssues.length +
          '格有样子说明赛道说法对不上的、共' +
          cellDescTrackBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明哪几条赛道共用或哪条赛道用') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明赛道说法数不到、暂缺）' : '') + '。' +
      '格内编号序号首件复核：三百一十二格里共复核' +
      cellSeqOneChecked + '味次' +
      (cellSeqOneIssues.length
        ? '，' + cellSeqOneIssues.length +
          '格有编号序号不是001的、共' +
          cellSeqOneBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内抽样件编号序号都是001') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号序号首件数不到、暂缺）' : '') + '。' +
      '格内样子说明抽样说法复核：三百一十二格里共复核' +
      cellDescSampleChecked + '味次' +
      (cellDescSampleIssues.length
        ? '，' + cellDescSampleIssues.length +
          '格有样子说明没写明十二赛道抽样的、共' +
          cellDescSampleBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明十二赛道抽样') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明抽样说法数不到、暂缺）' : '') + '。' +
      '格内样子说明共用说法复核：三百一十二格里共复核' +
      cellDescShareChecked + '味次' +
      (cellDescShareIssues.length
        ? '，' + cellDescShareIssues.length +
          '格有样子说明共用与单用写反或没写清的、共' +
          cellDescShareBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明共用与单用都写清') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明共用说法数不到、暂缺）' : '') + '。';
  }
  var checkText;
  if (dup.length || bad.length) {
    checkText = '编号有对不上的：' +
      (dup.length ? '重号' + dup.length + '个' +
        (idCrossBook.length ? '（其中' + idCrossBook.length +
          '个同一编号摆进了两册以上，是跨册冲突）' : '') : '') +
      (dup.length && bad.length ? '，' : '') +
      (bad.length ? '样子或册码对不上的' + bad.length + '件' : '') +
      '，先别照这册取用。';
  } else if (!pool.length) {
    checkText = '编号无从对起，先不说对得上。';
  } else {
    checkText = '已摆出的' + pool.length +
      '件编号逐个对过，没有重号、没有对错册的' +
      (sameName.length
        ? '；同名多件' + sameName.length +
          '组摆出来待核对，是不是同一件重复登记，不擅自合并'
        : '，也没有同名重复登记的') +
      (tierMissing.length
        ? '；' + tierMissing.length + '件主要样子细致程度还没写明' : '') +
      (descMissing.length
        ? '；另有' + descMissing.length +
          '件样子说明还没写明，摆出来待补，不挡照编号取用' : '') +
      (foodBatchCounts.sampleNoBatch
        ? '；' + foodBatchCounts.sampleNoBatch + '味抽样食材批次还没写明' : '') +
      (segmentConflicts.length
        ? '；编号末段同名却分属不同册的' + segmentConflicts.length +
          '组摆出来核对，不擅自合并、不擅自改号' : '') +
      (refDangling.length
        ? '；' + refDangling.length + '处赛道引用写的是册上没有的赛道' : '') +
      (sampleNoTrack.length
        ? '；' + sampleNoTrack.length + '味抽样食材没写赛道、引用对不上' : '') +
      (seqGapTotal
        ? '；编号缺号' + seqGapTotal + '个摆出来核对，可能是退下的件，不擅自补号' : '') +
      (cellIdIssues.length
        ? '；' + cellIdIssues.length + '格格内编号有对不上的，摆出来核对' : '') +
      (cellNameIssues.length
        ? '；' + cellNameIssues.length + '格格内同名多件摆出来核对，不擅自合并' : '') +
      (cellTailIssues.length
        ? '；' + cellTailIssues.length + '格格内编号末段同名多件摆出来核对，不擅自合并' : '') +
      (cellCatIssues.length
        ? '；' + cellCatIssues.length + '格格内类名与编号对不上摆出来核对，不擅自改名改号' : '') +
      (cellUnitIssues.length
        ? '；' + cellUnitIssues.length + '格格内单位不是「味」摆出来核对，不擅自改单位' : '') +
      (cellTierIssues.length
        ? '；' + cellTierIssues.length + '格格内样子细致程度没写明或不是近看细致摆出来核对，不擅自改样子细致程度' : '') +
      (cellDescIssues.length
        ? '；' + cellDescIssues.length + '格格内样子说明没写明摆出来核对，不擅自补写' : '') +
      (cellTrackIssues.length
        ? '；' + cellTrackIssues.length + '格格内赛道清单对不上摆出来核对，不擅自改赛道清单' : '') +
      (cellNameFormIssues.length
        ? '；' + cellNameFormIssues.length + '格格内名称带规格或包装后缀摆出来核对，不擅自改名' : '') +
      (cellSeqGapIssues.length
        ? '；' + cellSeqGapIssues.length + '格格内编号序号对不上摆出来核对，不擅自补号' : '') +
      (cellCodeIssues.length
        ? '；' + cellCodeIssues.length + '格格内编号册码段对不上摆出来核对，不擅自改号' : '') +
      (cellSlugIssues.length
        ? '；' + cellSlugIssues.length + '格格内编号名段与册上名对不上摆出来核对，不擅自改名改号' : '') +
      (cellReuseIssues.length
        ? '；' + cellReuseIssues.length + '格格内复用说法没写明只登记一件同一编号摆出来核对，不擅自改说法' : '') +
      (cellBatchDescIssues.length
        ? '；' + cellBatchDescIssues.length + '格格内样子说明批次与登记批次对不上摆出来核对，不擅自改说明' : '') +
      (cellDescKindIssues.length
        ? '；' + cellDescKindIssues.length + '格格内样子说明没写明典型食材摆出来核对，不擅自改说明' : '') +
      (cellDescTrackIssues.length
        ? '；' + cellDescTrackIssues.length + '格格内样子说明赛道说法对不上摆出来核对，不擅自改说明' : '') +
      (cellSeqOneIssues.length
        ? '；' + cellSeqOneIssues.length + '格格内编号序号不是001摆出来核对，不擅自改号' : '') +
      (cellDescSampleIssues.length
        ? '；' + cellDescSampleIssues.length + '格格内样子说明没写明十二赛道抽样摆出来核对，不擅自改说明' : '') +
      (cellDescShareIssues.length
        ? '；' + cellDescShareIssues.length + '格格内样子说明共用与单用写反或没写清摆出来核对，不擅自改说明' : '') +
      (clean ? '。册子都对齐了。'
        : (missingBooks.length || partialBooks.length)
          ? '。没对上的那几册还不能算核对齐。'
          : '。上面没写明的补齐前还不能算核对齐。');
  }
  return {
    key: 'audit', name: '册子对一对',
    books: col.books.map(function (b) {
      return { key: b.key, name: b.name, status: b.status,
        registered: b.registered, knownCount: b.knownCount,
        countText: b.countText };
    }),
    registered: registered, knownCount: known, poolCount: pool.length,
    missingBooks: missingBooks, partialBooks: partialBooks,
    dup: dup.slice(0, cap), dupCount: dup.length,
    idCrossBook: idCrossBook.slice(0, cap),
    idCrossBookCount: idCrossBook.length,
    segmentConflicts: segmentConflicts.slice(0, cap),
    segmentConflictCount: segmentConflicts.length,
    refTrackCount: refTrackCount,
    refDangling: refDangling.slice(0, cap),
    refDanglingCount: refDangling.length,
    sampleNoTrack: sampleNoTrack.slice(0, cap),
    sampleNoTrackCount: sampleNoTrack.length,
    refCrossBookCount: segmentConflicts.length,
    seqGaps: seqGaps.slice(0, cap),
    seqGapGroupCount: seqGaps.length,
    seqGapTotal: seqGapTotal,
    seqGapsByBook: seqGapsByBook,
    batchTrackCells: batchTrackCells,
    batchTrackMissing: batchTrackMissing.slice(0, cap),
    batchTrackMissingCount: batchTrackMissing.length,
    batchTrackRefill: batchTrackRefill.slice(0, cap),
    batchTrackRefillCount: batchTrackRefill.length,
    batchTrackRefillNeed: batchTrackRefillNeed,
    cellIdIssues: cellIdIssues.slice(0, cap),
    cellIdIssueCount: cellIdIssues.length,
    cellIdChecked: cellIdChecked,
    batchCoverage: batchCoverage,
    batchCoverageGapCount: batchCoverageGap.length,
    cellNameIssues: cellNameIssues.slice(0, cap),
    cellNameIssueCount: cellNameIssues.length,
    cellNameChecked: cellNameChecked,
    cellTailIssues: cellTailIssues.slice(0, cap),
    cellTailIssueCount: cellTailIssues.length,
    cellTailChecked: cellTailChecked,
    cellCatIssues: cellCatIssues.slice(0, cap),
    cellCatIssueCount: cellCatIssues.length,
    cellCatChecked: cellCatChecked,
    cellUnitIssues: cellUnitIssues.slice(0, cap),
    cellUnitIssueCount: cellUnitIssues.length,
    cellUnitChecked: cellUnitChecked,
    cellTierIssues: cellTierIssues.slice(0, cap),
    cellTierIssueCount: cellTierIssues.length,
    cellTierChecked: cellTierChecked,
    cellDescIssues: cellDescIssues.slice(0, cap),
    cellDescIssueCount: cellDescIssues.length,
    cellDescChecked: cellDescChecked,
    cellTrackIssues: cellTrackIssues.slice(0, cap),
    cellTrackIssueCount: cellTrackIssues.length,
    cellTrackChecked: cellTrackChecked,
    cellNameFormIssues: cellNameFormIssues.slice(0, cap),
    cellNameFormIssueCount: cellNameFormIssues.length,
    cellNameFormChecked: cellNameFormChecked,
    cellSeqGapIssues: cellSeqGapIssues.slice(0, cap),
    cellSeqGapIssueCount: cellSeqGapIssues.length,
    cellSeqGapChecked: cellSeqGapChecked,
    cellSeqGapTotal: cellSeqGapTotal,
    cellSeqBadIdTotal: cellSeqBadIdTotal,
    cellCodeIssues: cellCodeIssues.slice(0, cap),
    cellCodeIssueCount: cellCodeIssues.length,
    cellCodeChecked: cellCodeChecked,
    cellCodeBadTotal: cellCodeBadTotal,
    cellSlugIssues: cellSlugIssues.slice(0, cap),
    cellSlugIssueCount: cellSlugIssues.length,
    cellSlugChecked: cellSlugChecked,
    cellSlugBadTotal: cellSlugBadTotal,
    cellReuseIssues: cellReuseIssues.slice(0, cap),
    cellReuseIssueCount: cellReuseIssues.length,
    cellReuseChecked: cellReuseChecked,
    cellReuseBadTotal: cellReuseBadTotal,
    cellBatchDescIssues: cellBatchDescIssues.slice(0, cap),
    cellBatchDescIssueCount: cellBatchDescIssues.length,
    cellBatchDescChecked: cellBatchDescChecked,
    cellBatchDescBadTotal: cellBatchDescBadTotal,
    cellDescKindIssues: cellDescKindIssues.slice(0, cap),
    cellDescKindIssueCount: cellDescKindIssues.length,
    cellDescKindChecked: cellDescKindChecked,
    cellDescKindBadTotal: cellDescKindBadTotal,
    cellDescTrackIssues: cellDescTrackIssues.slice(0, cap),
    cellDescTrackIssueCount: cellDescTrackIssues.length,
    cellDescTrackChecked: cellDescTrackChecked,
    cellDescTrackBadTotal: cellDescTrackBadTotal,
    cellSeqOneIssues: cellSeqOneIssues.slice(0, cap),
    cellSeqOneIssueCount: cellSeqOneIssues.length,
    cellSeqOneChecked: cellSeqOneChecked,
    cellSeqOneBadTotal: cellSeqOneBadTotal,
    cellDescSampleIssues: cellDescSampleIssues.slice(0, cap),
    cellDescSampleIssueCount: cellDescSampleIssues.length,
    cellDescSampleChecked: cellDescSampleChecked,
    cellDescSampleBadTotal: cellDescSampleBadTotal,
    cellDescShareIssues: cellDescShareIssues.slice(0, cap),
    cellDescShareIssueCount: cellDescShareIssues.length,
    cellDescShareChecked: cellDescShareChecked,
    cellDescShareBadTotal: cellDescShareBadTotal,
    tierGapsByBook: tierGapsByBook, tierGapTotal: tierGapTotal,
    pointedByBook: pointedByBook, descGapsByBook: descGapsByBook,
    reuseTrackCount: reuseTrackCount, reusePlaceCount: reusePlaceCount,
    bad: bad.slice(0, cap), badCount: bad.length,
    sameName: sameName.slice(0, cap), sameNameCount: sameName.length,
    sameNameSameBookCount: sameNameSameBookCount,
    sameNameCrossBookCount: sameNameCrossBookCount,
    descMissing: descMissing.slice(0, cap),
    descMissingCount: descMissing.length,
    pointedCount: pointedCount, shapeOnlyCount: shapeOnlyCount,
    foodBatchCounts: foodBatchCounts,
    tierMissing: tierMissing.slice(0, cap),
    tierMissingCount: tierMissing.length,
    tierCounts: tierCounts,
    reuseProof: reuseProof.slice(0, cap),
    reuseProofCount: reuseProof.length,
    clean: clean, text: text, checkText: checkText,
  };
}
function asset420ReuseAudit() { return _a420AuditOf(_a420Collect()); }

/* ---------- 十二赛道抽样第二十六批与菜单调用缺口（只读） ---------- */
function _a420SampleOf(col) {
  var tracks = ASSET420_TRACKS.map(function (t) {
    var names = ASSET420_SAMPLE
      .filter(function (s) { return s.tracks.indexOf(t.key) >= 0; })
      .map(function (s) { return s.name; });
    return { key: t.key, name: t.name, sampleCount: names.length, names: names };
  });
  var shared = ASSET420_SAMPLE.filter(function (s) { return s.tracks.length > 1; });
  var gap = null;
  if (col.stockNames !== null && col.recipeUse !== null) {
    var stockSet = Object.create(null);
    col.stockNames.forEach(function (n) { stockSet[n] = true; });
    var calledNames = Object.keys(col.recipeUse.byInv).sort();
    var missingNames = calledNames.filter(function (n) { return !stockSet[n]; });
    var cap = ASSET420_PARAMS.listNameCap;
    var missingPacking = missingNames.filter(function (n) {
      return _a420CatOf(n) === 'packing';
    });
    gap = {
      calledCount: calledNames.length,
      stockCount: col.stockNames.length,
      missingCount: missingNames.length,
      missingNames: missingNames.slice(0, cap),
      missingPackingCount: missingPacking.length,
      dishCount: col.recipeUse.dishCount,
      unresolved: col.recipeUse.unresolved || 0,
      truncated: !!col.recipeUse.truncated ||
        !!col.stockNames.truncated,
      text: '门店照在售菜单调用' + calledNames.length + '味，仓里登记了' +
        col.stockNames.length + '味；菜单用到、仓里还没登记的有' +
        missingNames.length + '味' +
        (missingNames.length
          ? '：' + missingNames.slice(0, cap).join('、') +
            (missingNames.length > cap ? '等，其余照样是缺口' : '')
          : '') +
        (missingPacking.length
          ? '；其中包装消耗' + missingPacking.length +
            '件另算，不算食材味' : '') +
        (col.recipeUse.unresolved
          ? '；另有' + col.recipeUse.unresolved +
            '处配方没写清味名或用量，没算进调用' : '') +
        (col.recipeUse.truncated ||
            col.stockNames.truncated
          ? '；账上行数多，这回只翻了前' + ASSET420_PARAMS.rowCap +
            '行，其余没摆进来' : '') +
        '。缺口只摆出来看，不在这册里补账。',
    };
  }
  var batch26Gap = col.batch26.filter(function (e) {
    return e.inStock === false && e.called === true;
  });
  var _foodBook420 = (col.books || []).filter(function (b) {
    return b.key === 'food';
  })[0];
  var cumulative = col.prevBatchCount === null ||
      !_foodBook420 || _foodBook420.status !== 'registered' ? null
    : col.prevBatchCount + ASSET420_SAMPLE.length - col.overlapPrev;
  /* 累计对账照现账数包装件：抽样件里类名是包装消耗的
   * 不算味，味数 = 累计件数 - 包装件数，不写死九件。 */
  var packingCumulative = cumulative === null ? null
    : _foodBook420.entries.filter(function (e) {
        return e.sample && (e.catName === '包装消耗' ||
          (e.id && e.id.indexOf('-packing-') >= 0));
      }).length;
  var cumulativeFlavor = cumulative === null ? null
    : cumulative - packingCumulative;
  var planText = '主库初期' + ASSET420_PLAN.mainLow + '到' +
    ASSET420_PLAN.mainHigh + '种、单店' + ASSET420_PLAN.storeLow + '到' +
    ASSET420_PLAN.storeHigh + '种，都是规划参考，不是现账已经建好的数；' +
    (cumulative !== null
      ? '二十六批抽样加起来登记了' + cumulativeFlavor + '味典型食材（另包装' + packingCumulative + '件不算味），'
      : '前二十五批抽样几味还没对上，二十六批合计先不报数，') +
    '仍只是抽样，不冒充整库建好，门店照自家菜单按需调用。';
  return {
    key: 'sample26', name: '食材册添新味 · 第二十六批',
    tracks: tracks, entries: col.batch26,
    sampleCount: ASSET420_SAMPLE.length,
    newCount: ASSET420_SAMPLE.length - col.mergedCount,
    mergedCount: col.mergedCount,
    prevBatchCount: col.prevBatchCount,
    cumulativeCount: cumulative,
    cumulativeFlavorCount: cumulativeFlavor,
    packingCumulativeCount: packingCumulative,
    packingCount: ASSET420_SAMPLE.filter(function (x) {
      return x.cat === 'packing';
    }).length,
    sharedCount: shared.length,
    sharedNames: shared.map(function (s) { return s.name; }),
    batch26GapNames: batch26Gap.map(function (e) { return e.name; }),
    planText: planText, gap: gap,
    text: '十二个赛道第二十六批各添几味新食材进食材册，共' +
      ASSET420_SAMPLE.length + '件，其中包装消耗' +
      ASSET420_SAMPLE.filter(function (x) {
        return x.cat === 'packing';
      }).length + '件另算、不算食材味；' + shared.length +
      '味多条赛道共用，只登记一件、一个编号，不按赛道重复建' +
      (col.mergedCount
        ? '；' + col.mergedCount +
          '味现账里已经登记过，沿用原编号，不重复登记'
        : '') +
      '。' + planText +
      (gap ? gap.text
        : '仓账或菜单还没对上，门店菜单调用与缺口暂缺，不编数。'),
  };
}
function asset420TrackSample26() { return _a420SampleOf(_a420Collect()); }

/* ---------- 一屏总览（只看不落键） ---------- */
var _a420SelBook = null; /* 眼前选的哪一页，只记这一屏 */
function asset420View(selKey) {
  var col = _a420Collect();
  var audit = _a420AuditOf(col);
  var sample = _a420SampleOf(col);
  var tabs = [
    { key: 'audit', name: audit.name,
      registered: (audit.missingBooks.length ||
        audit.partialBooks.length) ? null : audit.registered },
    { key: 'sample26', name: sample.name, registered: sample.sampleCount },
  ].concat(col.books.map(function (b) {
    return { key: b.key, name: b.name, registered: b.registered };
  }));
  var want = selKey !== undefined ? selKey : _a420SelBook;
  var sel = null;
  col.books.forEach(function (b) { if (b.key === want) sel = b; });
  var selAudit = want === 'audit';
  var selSample = want === 'sample26';
  if (!sel && !selAudit && !selSample) selAudit = true;
  var day = _a420Day();
  return {
    books: col.books, audit: audit, sample: sample, tabs: tabs,
    selected: sel, selectedAudit: selAudit, selectedSample: selSample,
    registered: audit.registered, knownCount: audit.knownCount,
    missingBooks: audit.missingBooks, partialBooks: audit.partialBooks,
    dateText: day !== null ? '册子核对到' + _a420Date(day) + '。' : '',
    text: audit.text, checkText: audit.checkText,
  };
}
function asset420CardHTML(selKey) {
  var v = asset420View(selKey);
  var html = '<div class="asset420-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    ((v.missingBooks.length || v.partialBooks.length)
      ? '册子摆到一处对一对，' +
        v.missingBooks.concat(v.partialBooks).join('、') +
        '还没对上、件数暂缺；十二个赛道的典型食材再添第二十六批新味，菜单还缺哪味只摆出来看。'
      : '店里常用的家伙什与食材都记在册子上，这回摆到一处对一对；十二个赛道的典型食材再添第二十六批新味，菜单还缺哪味只摆出来看。') +
    (v.dateText ? _a420Esc(v.dateText) : '') + '</div>';
  html += '<div style="margin:6px 0">' + _a420Esc(v.text) + '</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">';
  v.tabs.forEach(function (b) {
    var on = v.selectedAudit ? b.key === 'audit'
      : v.selectedSample ? b.key === 'sample26'
      : (v.selected && b.key === v.selected.key);
    html += '<button type="button" data-a419-book="' + _a420Esc(b.key) + '"' +
      ' style="min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer;' +
      'border:1px solid rgba(128,128,128,.45);background:' +
      (on ? 'rgba(201,162,75,.28)' : 'transparent') + ';color:inherit">' +
      _a420Esc(b.name) + ' ' +
      (b.registered === null ? '暂缺' : b.registered +
        (b.key === 'sample26' ? '味抽样' : '件')) + '</button>';
  });
  html += '</div>';
  if (v.selectedAudit) {
    var a = v.audit;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">册子对一对</div>';
    a.books.forEach(function (b) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a420Esc(b.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        (b.registered === null ? '登记暂缺'
          : '登记' + b.registered + '件 · 能照账数清' + b.knownCount + '件') +
        '</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a420Esc(b.countText) + '</div>';
      html += '</div>';
    });
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '主要样子细致程度：近看细致' + a.tierCounts['近看细致'] + '件、中景清楚' +
      a.tierCounts['中景清楚'] + '件、远看简洁' + a.tierCounts['远看简洁'] +
      '件' +
      (a.tierMissingCount ? '，还有' + a.tierMissingCount + '件还没写明' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '账上点得到例子的' + a.pointedCount + '件，只登记了样子的' +
      a.shapeOnlyCount + '件；食材抽样第一批' + a.foodBatchCounts.batch1 +
      '味、第二批' + a.foodBatchCounts.batch2 + '味、第三批' +
      a.foodBatchCounts.batch3 + '味、第四批' + a.foodBatchCounts.batch4 +
      '味、第五批' + a.foodBatchCounts.batch5 +
      '味、第六批' + a.foodBatchCounts.batch6 + '味、第七批' + a.foodBatchCounts.batch7 +
      '味、第八批' + a.foodBatchCounts.batch8 + '味、第九批' + a.foodBatchCounts.batch9 + '味、第十批' + a.foodBatchCounts.batch10 + '味、第十一批' + a.foodBatchCounts.batch11 + '味、第十二批' + a.foodBatchCounts.batch12 + '味、第十三批' + a.foodBatchCounts.batch13 + '味、第十四批' + a.foodBatchCounts.batch14 + '味、第十五批' + a.foodBatchCounts.batch15 + '味、第十六批' + a.foodBatchCounts.batch16 + '味、第十七批' + a.foodBatchCounts.batch17 + '味、第十八批' + a.foodBatchCounts.batch18 + '味、第十九批' + a.foodBatchCounts.batch19 + '味、第二十批' + a.foodBatchCounts.batch20 + '味、第二十一批' + a.foodBatchCounts.batch21 + '味、第二十二批' + a.foodBatchCounts.batch22 + '味、第二十三批' + a.foodBatchCounts.batch23 + '味、第二十四批' + a.foodBatchCounts.batch24 + '味、第二十五批' + a.foodBatchCounts.batch25 + '味、第二十六批' + a.foodBatchCounts.batch26 + '味' +
      (a.foodBatchCounts.sampleNoBatch
        ? '，还有' + a.foodBatchCounts.sampleNoBatch + '味批次还没写明' : '') +
      '。</div>';
    if (a.descMissingCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '样子说明还没写明的' + a.descMissingCount + '件：' +
        a.descMissing.map(function (r) { return _a420Esc(r.name); }).join('、') +
        (a.descMissingCount > a.descMissing.length ? '等' : '') + '。</div>';
    }
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '账上点得到与只登记样子按册列：' +
      a.pointedByBook.map(function (r) {
        return _a420Esc(r.name) + '点得到' + r.pointedCount +
          '件、只登记样子' + r.shapeOnlyCount + '件';
      }).join('；') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '复用实证分两类：多条赛道共用同一编号的' + a.reuseTrackCount +
      '件、多处取用同一编号的' + a.reusePlaceCount + '件。</div>';
    if (a.descGapsByBook.length) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '样子说明缺口按册列：' +
        a.descGapsByBook.map(function (r) {
          return _a420Esc(r.name) + '缺' + r.gapCount + '件（' +
            r.names.map(_a420Esc).join('、') +
            (r.gapCount > r.names.length ? '等' : '') + '）';
        }).join('；') + '。</div>';
    }
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '册间引用核对：食材写明赛道引用' + a.refTrackCount + '处' +
      (a.refDanglingCount
        ? '，其中' + a.refDanglingCount + '处写的是册上没有的赛道：' +
          a.refDangling.map(function (r) {
            return _a420Esc(r.name) + '写了「' + _a420Esc(r.track) + '」';
          }).join('、') +
          (a.refDanglingCount > a.refDangling.length ? '等' : '')
        : '，都对得上十二赛道') +
      (a.sampleNoTrackCount
        ? '；' + a.sampleNoTrackCount + '味抽样食材没写赛道：' +
          a.sampleNoTrack.map(function (r) {
            return _a420Esc(r.name);
          }).join('、') +
          (a.sampleNoTrackCount > a.sampleNoTrack.length ? '等' : '')
        : '') +
      '；编号末段跨册同名的引用组' + a.refCrossBookCount + '组' +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册引用数不到，先不算全册核对过）' : '') + '。</div>';
    if (a.seqGapTotal || a.badCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        (a.seqGapTotal
          ? '编号连续性缺口清单共' + a.seqGapTotal + '个序号、' +
            a.seqGapGroupCount + '组，按册列：' +
            a.seqGapsByBook.map(function (r) {
              return _a420Esc(r.name) + '缺' + r.gapCount + '个（' +
                r.names.map(_a420Esc).join('、') +
                (r.groupCount > r.names.length ? '等' : '') + '）';
            }).join('；') + '；逐组摆：' +
            a.seqGaps.map(function (r) {
              return _a420Esc(r.name) + '（' + _a420Esc(r.prefix) +
                ' 在册' + r.present.join('、') + '，缺' +
                r.missing.join('、') + '）';
            }).join('；') +
            (a.seqGapGroupCount > a.seqGaps.length ? '等' : '') + '。'
          : '') +
        (a.badCount
          ? '编号暂缺或对不上的' + a.badCount +
            '件，序号无从对起，摆出来核对。'
          : '') +
        '缺号可能是退下的件、编号不重用，不擅自补号。</div>';
    } else {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '编号连续性：已摆出的件同一编号前段下序号从001起无缺号' +
        ((a.missingBooks.length || a.partialBooks.length)
          ? '，没对上的册缺号数不到、暂缺' : '') + '。</div>';
    }
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '批次与赛道逐格核对：二十六批乘十二赛道共' +
      (a.batchTrackCells ? a.batchTrackCells.length : 0) + '格' +
      (a.batchTrackMissingCount
        ? '，其中' + a.batchTrackMissingCount + '格一味都没有：' +
          a.batchTrackMissing.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道';
          }).join('、') +
          (a.batchTrackMissingCount > a.batchTrackMissing.length ? '等' : '')
        : '，每格都登记了食材') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册逐格数不到，先不算全部核对过）' : '') + '。</div>';

    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      (a.batchTrackRefillCount
        ? '缺格补录清单共' + a.batchTrackRefillCount + '格、差' +
          a.batchTrackRefillNeed + '味：' +
          a.batchTrackRefill.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) +
              '赛道现有' + r.count + '味、差' + r.need + '味';
          }).join('、') +
          (a.batchTrackRefillCount > a.batchTrackRefill.length ? '等' : '') +
          '。只摆出来待补、不擅自登记'
        : '缺格补录清单：三百一十二格每格都登记了至少三味，没有要补录的格') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册补录数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号连续性复核：三百一十二格里共复核' + a.cellIdChecked + '味次' +
      (a.cellIdIssueCount
        ? '，' + a.cellIdIssueCount + '格编号有对不上的：' +
          a.cellIdIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道' +
              (r.dupIdCount ? '重号' + r.dupIdCount + '个' : '') +
              (r.missingIdCount ? '编号暂缺' + r.missingIdCount + '味' : '') +
              (r.badIdCount ? '编号对不上' + r.badIdCount + '味' : '') +
              (r.seqBreakNames.length
                ? '序号断号（' + r.seqBreakNames.map(_a420Esc).join('、') + '）'
                : '');
          }).join('；') +
          (a.cellIdIssueCount > a.cellIdIssues.length ? '等' : '')
        : '，格内没有重号、没有编号暂缺或对不上的、同一编号前段序号在格内无断号') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '逐批赛道覆盖：' +
      a.batchCoverage.map(function (r) {
        return '第' + r.batch + '批覆盖' + r.trackCount + '条赛道' +
          (r.missingTracks.length
            ? '（缺' + r.missingTracks.map(_a420Esc).join('、') + '）' : '');
      }).join('；') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册覆盖数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内同名复核：三百一十二格里共复核' + a.cellNameChecked + '味次' +
      (a.cellNameIssueCount
        ? '，' + a.cellNameIssueCount + '格有同名多件：' +
          a.cellNameIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道同名（' +
              r.dupNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellNameIssueCount > a.cellNameIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自合并'
        : '，格内没有同名多件') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内同名数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号末段同名复核：三百一十二格里共复核' + a.cellTailChecked + '味次' +
      (a.cellTailIssueCount
        ? '，' + a.cellTailIssueCount + '格有编号末段同名多件：' +
          a.cellTailIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道末段同名（' +
              r.dupTails.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellTailIssueCount > a.cellTailIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自合并'
        : '，格内没有编号末段同名多件') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内末段同名数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号类段与册上类名复核：三百一十二格里共复核' + a.cellCatChecked + '味次' +
      (a.cellCatIssueCount
        ? '，' + a.cellCatIssueCount + '格有类名与编号对不上的：' +
          a.cellCatIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道类名对不上（' +
              r.badCatNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellCatIssueCount > a.cellCatIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改名改号'
        : '，格内没有类名与编号对不上的') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内类名数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内登记单位复核：三百一十二格里共复核' + a.cellUnitChecked + '味次' +
      (a.cellUnitIssueCount
        ? '，' + a.cellUnitIssueCount + '格有单位不是「味」的：' +
          a.cellUnitIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道单位对不上（' +
              r.badUnitNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellUnitIssueCount > a.cellUnitIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改单位'
        : '，格内单位都照「味」登记') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内单位数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子细致程度复核：三百一十二格里共复核' + a.cellTierChecked + '味次' +
      (a.cellTierIssueCount
        ? '，' + a.cellTierIssueCount + '格有样子细致程度没写明或不是近看细致的：' +
          a.cellTierIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道样子细致程度对不上（' +
              r.badTierNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellTierIssueCount > a.cellTierIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改样子细致程度'
        : '，格内样子细致程度都照近看细致登记') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子细致程度数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明复核：三百一十二格里共复核' + a.cellDescChecked + '味次' +
      (a.cellDescIssueCount
        ? '，' + a.cellDescIssueCount + '格有样子说明没写明的：' +
          a.cellDescIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道样子说明没写明（' +
              r.badDescNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescIssueCount > a.cellDescIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自补写'
        : '，格内样子说明都写明了') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内赛道清单复核：三百一十二格里共复核' + a.cellTrackChecked + '味次' +
      (a.cellTrackIssueCount
        ? '，' + a.cellTrackIssueCount + '格有赛道清单对不上的：' +
          a.cellTrackIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道赛道清单对不上（' +
              r.badTrackNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellTrackIssueCount > a.cellTrackIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改赛道清单'
        : '，格内赛道清单都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内赛道清单数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内名称写法复核：三百一十二格里共复核' + a.cellNameFormChecked + '味次' +
      (a.cellNameFormIssueCount
        ? '，' + a.cellNameFormIssueCount + '格有名称带规格或包装后缀的：' +
          a.cellNameFormIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道名称写法对不上（' +
              r.badNameFormNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellNameFormIssueCount > a.cellNameFormIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改名'
        : '，格内名称都照本名登记') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内名称写法数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号序号连续性复核：三百一十二格里共复核' + a.cellSeqGapChecked + '味次' +
      (a.cellSeqGapIssueCount
        ? '，' + a.cellSeqGapIssueCount + '格有编号序号对不上的：' +
          a.cellSeqGapIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道' +
              (r.gaps.length
                ? '序号缺号（' + r.gaps.map(function (g) {
                    return _a420Esc(g.name) + '缺' + g.missing.join('、');
                  }).join('；') + '）'
                : '') +
              (r.badIdNames && r.badIdNames.length
                ? (r.gaps.length ? '；' : '') +
                  '编号暂缺或对不上（' +
                  r.badIdNames.map(_a420Esc).join('、') + '）'
                : '');
          }).join('；') +
          (a.cellSeqGapIssueCount > a.cellSeqGapIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自补号'
        : '，格内同一编号前段下序号从001起无缺号') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内序号连续性数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号册码段复核：三百一十二格里共复核' + a.cellCodeChecked + '味次' +
      (a.cellCodeIssueCount
        ? '，' + a.cellCodeIssueCount + '格有编号册码段对不上的：' +
          a.cellCodeIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道册码段对不上（' +
              r.badCodeNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellCodeIssueCount > a.cellCodeIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号册码段都是食材册码') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内册码段数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号名段复核：三百一十二格里共复核' + a.cellSlugChecked + '味次' +
      (a.cellSlugIssueCount
        ? '，' + a.cellSlugIssueCount + '格有编号名段对不上的：' +
          a.cellSlugIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道名段对不上（' +
              r.badSlugNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellSlugIssueCount > a.cellSlugIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改名改号'
        : '，格内编号名段都与册上名对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内名段数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内复用说法复核：三百一十二格里共复核' + a.cellReuseChecked + '味次' +
      (a.cellReuseIssueCount
        ? '，' + a.cellReuseIssueCount + '格有复用说法没写明的：' +
          a.cellReuseIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) + '赛道复用说法没写明（' +
              r.badReuseNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellReuseIssueCount > a.cellReuseIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改说法'
        : '，格内复用说法都写明只登记一件、同一编号') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内复用说法数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明批次说法复核：三百一十二格里共复核' +
      a.cellBatchDescChecked + '味次' +
      (a.cellBatchDescIssueCount
        ? '，' + a.cellBatchDescIssueCount +
          '格有样子说明批次对不上的：' +
          a.cellBatchDescIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) +
              '赛道样子说明批次对不上（' +
              r.badBatchDescNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellBatchDescIssueCount > a.cellBatchDescIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明批次都与登记批次对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明批次说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明典型食材说法复核：三百一十二格里共复核' +
      a.cellDescKindChecked + '味次' +
      (a.cellDescKindIssueCount
        ? '，' + a.cellDescKindIssueCount +
          '格有样子说明没写明典型食材的：' +
          a.cellDescKindIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) +
              '赛道样子说明典型食材说法对不上（' +
              r.badDescKindNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescKindIssueCount > a.cellDescKindIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明典型食材') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明典型食材说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明赛道说法复核：三百一十二格里共复核' +
      a.cellDescTrackChecked + '味次' +
      (a.cellDescTrackIssueCount
        ? '，' + a.cellDescTrackIssueCount +
          '格有样子说明赛道说法对不上的：' +
          a.cellDescTrackIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) +
              '赛道样子说明赛道说法对不上（' +
              r.badDescTrackNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescTrackIssueCount > a.cellDescTrackIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明哪几条赛道共用或哪条赛道用') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明赛道说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号序号首件复核：三百一十二格里共复核' +
      a.cellSeqOneChecked + '味次' +
      (a.cellSeqOneIssueCount
        ? '，' + a.cellSeqOneIssueCount +
          '格有编号序号不是001的：' +
          a.cellSeqOneIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) +
              '赛道编号序号不是001（' +
              r.badSeqOneNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellSeqOneIssueCount > a.cellSeqOneIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内抽样件编号序号都是001') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号序号首件数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明抽样说法复核：三百一十二格里共复核' +
      a.cellDescSampleChecked + '味次' +
      (a.cellDescSampleIssueCount
        ? '，' + a.cellDescSampleIssueCount +
          '格有样子说明没写明十二赛道抽样的：' +
          a.cellDescSampleIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) +
              '赛道样子说明抽样说法对不上（' +
              r.badDescSampleNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescSampleIssueCount > a.cellDescSampleIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明十二赛道抽样') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明抽样说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明共用说法复核：三百一十二格里共复核' +
      a.cellDescShareChecked + '味次' +
      (a.cellDescShareIssueCount
        ? '，' + a.cellDescShareIssueCount +
          '格有样子说明共用与单用写反或没写清的：' +
          a.cellDescShareIssues.map(function (r) {
            return '第' + r.batch + '批' + _a420Esc(r.track) +
              '赛道样子说明共用说法对不上（' +
              r.badDescShareNames.map(_a420Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescShareIssueCount > a.cellDescShareIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明共用与单用都写清') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明共用说法数不到、暂缺）' : '') +
      '。</div>';
    if (a.segmentConflictCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '编号末段同名却分属不同册的' + a.segmentConflictCount + '组：' +
        a.segmentConflicts.map(function (r) {
          return _a420Esc(r.segment) + '（' +
            r.books.map(_a420Esc).join('、') + '）';
        }).join('；') +
        '。多半是两件，也防同一件在两册各登记一遍，不擅自合并。</div>';
    }
    if (a.tierGapTotal) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '样子细致程度缺口清单共' + a.tierGapTotal + '件：' +
        a.tierGapsByBook.map(function (r) {
          return _a420Esc(r.name) + '缺' + r.gapCount + '件（' +
            r.names.map(_a420Esc).join('、') +
            (r.gapCount > r.names.length ? '等' : '') + '）';
        }).join('；') + '。</div>';
    }
    if (a.idCrossBookCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '同一编号摆进两册以上的跨册冲突' + a.idCrossBookCount + '个：' +
        a.idCrossBook.map(function (r) {
          return _a420Esc(r.id) + '（' + r.books.map(_a420Esc).join('、') + '）';
        }).join('；') + '。</div>';
    }
    if (a.reuseProofCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '眼下账上点得到多处取用同一编号的' + a.reuseProofCount + '件' +
        (a.reuseProofCount > a.reuseProof.length ? '，先点名这几件' : '') +
        '：</div>';
      a.reuseProof.forEach(function (r) {
        html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
          _a420Esc(r.name) + '（' + _a420Esc(r.id || '编号暂缺') + '）' +
          _a420Esc(r.text) + '。</div>';
      });
    }
    if (a.sameNameCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '同名多件待核对' + a.sameNameCount + '组：' +
        a.sameName.map(function (r) {
          return _a420Esc(r.name) + '（' + r.books.map(_a420Esc).join('、') +
            '，' + _a420Esc(r.kindText) + '）';
        }).join('；') + '。是不是同一件重复登记，不擅自合并。</div>';
    }
    if (a.dupCount || a.badCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        a.dup.map(function (r) {
          return '重号 ' + _a420Esc(r.id) + '（' +
            r.books.map(_a420Esc).join('、') + '）';
        }).concat(a.bad.map(function (r) {
          return '对不上 ' + _a420Esc(r.name) + '（' +
            _a420Esc(r.id || '编号暂缺') + '）';
        })).join('；') + '。</div>';
    }
    html += '</div>';
  } else if (v.selectedSample) {
    var sample = v.sample;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">食材册添新味 · 第二十六批</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a420Esc(sample.text) + '</div>';
    sample.tracks.forEach(function (t) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a420Esc(t.name) +
        '赛道</span> <span style="opacity:.75;font-size:12px">第二十六批新味' +
        t.sampleCount + '味</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        t.names.map(_a420Esc).join(' · ') + '</div>';
      html += '</div>';
    });
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '多条赛道共用的' + sample.sharedCount + '味：' +
      sample.sharedNames.map(_a420Esc).join('、') +
      '，每味只登记一件、一个编号。</div>';
    sample.entries.forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a420Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a420Esc(e.catName) + ' · ' + _a420Esc(e.tierName) + ' · 编号 ' +
        _a420Esc(e.id || '暂缺') + ' · ' +
        e.tracks.map(_a420Esc).join('、') +
        (e.tracks.length > 1 ? '赛道共用' : '赛道用的') +
        '</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a420Esc(e.countText) + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a420Esc).join(' · ') + '</div>';
      }
      html += '</div>';
    });
    html += '</div>';
  } else if (v.selected) {
    var sel = v.selected;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">' + _a420Esc(sel.name) +
      ' · 主要照' + _a420Esc(sel.tierName) + '做</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a420Esc(sel.desc) + '</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a420Esc(sel.reuse) + ' ' + _a420Esc(sel.countText) + '</div>';
    sel.entries.slice(0, ASSET420_PARAMS.entryShowCap).forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a420Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a420Esc(e.catName) + ' · ' + _a420Esc(e.tierName || '样子细致程度暂缺') +
        ' · ' + _a420Esc(e.idText) +
        (e.batch === 26 ? ' · 第二十六批抽样' : e.batch === 25 ? ' · 第二十五批抽样' : e.batch === 24 ? ' · 第二十四批抽样' : e.batch === 23 ? ' · 第二十三批抽样' : e.batch === 22 ? ' · 第二十二批抽样' : e.batch === 21 ? ' · 第二十一批抽样' : e.batch === 20 ? ' · 第二十批抽样' : e.batch === 19 ? ' · 第十九批抽样' : e.batch === 18 ? ' · 第十八批抽样' : e.batch === 17 ? ' · 第十七批抽样' : e.batch === 16 ? ' · 第十六批抽样' : e.batch === 15 ? ' · 第十五批抽样' : e.batch === 14 ? ' · 第十四批抽样' : e.batch === 13 ? ' · 第十三批抽样' : e.batch === 12 ? ' · 第十二批抽样' : e.batch === 11 ? ' · 第十一批抽样' : e.batch === 10 ? ' · 第十批抽样' : e.batch === 9 ? ' · 第九批抽样' : e.batch === 8 ? ' · 第八批抽样' : e.batch === 7 ? ' · 第七批抽样' : e.batch === 6 ? ' · 第六批抽样' : e.batch === 5 ? ' · 第五批抽样' : e.batch === 4 ? ' · 第四批抽样' : e.batch === 3 ? ' · 第三批抽样' : e.batch === 2 ? ' · 第二批抽样' : e.batch === 1 ? ' · 第一批抽样' : '') +
        '</span></div>';
      if (e.desc) {
        html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
          _a420Esc(e.desc) + '</div>';
      }
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a420Esc(e.countText) + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a420Esc).join(' · ') + '</div>';
      }
      html += '</div>';
    });
    if (sel.entries.length > ASSET420_PARAMS.entryShowCap) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '这一册先摆' + ASSET420_PARAMS.entryShowCap + '件，其余' +
        (sel.entries.length - ASSET420_PARAMS.entryShowCap) +
        '件照编号在册，不在这张卡里逐件摆。</div>';
    }
    html += '</div>';
  }
  html += '<div style="opacity:.85;font-size:12px;margin-top:8px">' +
    _a420Esc(v.checkText) + '</div>';
  html += '</div>';
  return html;
}
function asset420Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-a419-book]').forEach(function (b) {
    if (b._a420Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._a420Bound = true;
    b.addEventListener('click', function () {
      _a420SelBook = String(b.getAttribute('data-a419-book') || '');
      if (typeof rerender === 'function') rerender();
      else if (root) {
        root.innerHTML = asset420CardHTML();
        asset420Bind(root);
      }
    });
  });
}
function asset420Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>食材册添新味 · 第二十六批</h4>' +
    '<div id="asset420CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#asset420CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = asset420CardHTML();
    asset420Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 物件总册第二十九步结束 v4.20 ================= */
