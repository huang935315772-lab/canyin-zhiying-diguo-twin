/* ================= 创始人财富与私人生活 · 下半场（sandbox/founder/founder2.js，v2.37） =================
 * 私人生活 + 私人团队 + 财富传承。在 founder.js 之后加载，复用它的内部函数
 * （_fdrPayPersonal / _fdrBankC / _fdrLedger / _fdrTax / fdrState 等，同全局作用域）。
 * 状态挂 GAME.state.founderLife 的子键 life / team / legacy，懒种子：
 * 查看（fdrLifeOverview）只读构造、不落键；首次动手（mut）或日界 tick 才落键；
 * 旧档没有这些子键、或子键字段残缺时，按种子口径自愈补齐。
 *
 * 钱的规矩与上半场一致：这里花的每一分都是创始人个人账户的钱，绝不扣公司现金。
 * 自愿的一次性花费（换住宅档位、旅行、社交、爱好、招聘中介费、立遗嘱律师费、
 * 赠与、设立信托）个人账户不够就明确拒绝、零副作用；每月要付的义务性支出
 * （家庭开销、住宅档位差额、私人团队月薪、信托管理费）随每月 1 日的月度支出
 * 一起从个人账户扣，不够的部分记个人消费贷（年化 18%），解雇补偿金同理。
 * 唯一的例外是社交人脉带来的团餐 / 加盟线索——那是公司的生意收入，进公司现金，
 * 账目写清。信托里的钱受保护，不能随意取回；家族持股只在创始人与家族之间
 * 划转，合计持股守住 51% 控股线。
 *
 * 月度接线：founder.js 的 _fdrTickMonthly 守卫式调用 fdr2MonthlyC(st) 把下半场
 * 月度支出并入总账；fdrTick 日界守卫式调用 fdr2Tick(day) 推进身心状态回落、
 * 人脉线索月结、信托年度分配。本文件缺席时上半场行为与 v2.36 完全一致。
 *
 * 金额口径：内部整数分（带 C），视图元（带 Yuan）。确定性哈希，禁 Math.random。
 * 界面文案只写游戏世界的事。
 */
var FDR2_READY = false;
function _fdr2DateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}

/* ================= 参数区（数值集中放置） ================= */
var FDR2_PARAMS = {
  /* 住宅三档：extraMonthlyYuan 在自住房物业之外每月多花的钱，changeCostYuan 换档一次性花费 */
  housing: [
    { id: 'current', name: '自住现状', extraMonthlyYuan: 0, changeCostYuan: 0, quality: 55, desc: '现在住的房子，够一家人住，物业和水电都省心。' },
    { id: 'improved', name: '改善居住', extraMonthlyYuan: 6000, changeCostYuan: 180000, quality: 75, desc: '换到大一号的房子，书房和客房都有，家里人住得舒展些。' },
    { id: 'mansion', name: '豪宅', extraMonthlyYuan: 22000, changeCostYuan: 800000, quality: 92, desc: '独栋豪宅带院子，客人来了有面子，每月的打理费也跟着上去了。' },
  ],
  housingDownCostYuan: 30000,   // 降档搬家费
  /* 家庭：月开销 = 基础（配偶 + 每孩）+ 教育档 + 医疗档 */
  familyBaseYuan: 4000, familyPerChildYuan: 2000,
  education: [
    { id: 'public', name: '公立学校', monthlyYuan: 2000, desc: '就近上公立，学费不高，课外班挑着报。' },
    { id: 'quality', name: '优质私立', monthlyYuan: 6000, desc: '私立学校小班教学，兴趣班和补习都安排上。' },
    { id: 'intl', name: '国际学校', monthlyYuan: 15000, desc: '国际课程双语教学，学费是普通学校的好几倍。' },
    { id: 'abroad', name: '出国留学', monthlyYuan: 24000, desc: '送孩子去国外读书，学费住宿一年下来是一大笔，见识也跟着打开。' },
  ],
  /* v2.41 每个孩子的教育路径：monthlyYuan 是单个孩子的月费。种子两个孩子都走
   * 公立（2×1000=2000），与旧家庭开销里的教育档总额一致，开局月扣不变；
   * 旧档位 monthlyYuan 正好是单孩月费的 2 倍，整家切换与逐个切换对得上。 */
  eduPaths: [
    { id: 'public', name: '公立学校', monthlyYuan: 1000, abilityYear: 0.8, horizonYear: 0.5, minAge: 0, desc: '就近上公立，学费不高，课外班挑着报。' },
    { id: 'quality', name: '优质私立', monthlyYuan: 3000, abilityYear: 1.6, horizonYear: 1.0, minAge: 0, desc: '私立学校小班教学，兴趣班和补习都安排上。' },
    { id: 'intl', name: '国际学校', monthlyYuan: 7500, abilityYear: 1.4, horizonYear: 2.2, minAge: 0, desc: '国际课程双语教学，同学来自天南海北，眼界先打开。' },
    { id: 'abroad', name: '出国留学', monthlyYuan: 12000, abilityYear: 1.8, horizonYear: 3.0, minAge: 12, desc: '去国外读书生活，学费住宿都贵，回来见识和独立劲儿都不一样。' },
  ],
  adultAge: 18, eduCostUntilAge: 22, companyTrainAbilityYear: 2.4,
  /* v2.41 社交圈层：关系 0~100，种子均值 20（声誉中性点），开局不影响任何账 */
  circles: [
    { id: 'business', name: '商界朋友', seed: 20, desc: '同行和上下游的老板们，消息和机会多从这里来。' },
    { id: 'official', name: '政界人脉', seed: 15, desc: '各部门里说得上话的人，办事时少走弯路。' },
    { id: 'culture', name: '文化圈子', seed: 15, desc: '学校、媒体、文艺界的朋友，名声在这一圈传得快。' },
    { id: 'neighbor', name: '邻里乡亲', seed: 30, desc: '住处周边的邻居和老乡，日子过得有人情味。' },
  ],
  socialEventExpireDays: 45,
  /* v2.41 健康：体检套餐一次性、私人医生月费（自愿选择才花钱，默认没有） */
  healthSeed: 78,
  checkups: [
    { id: 'basic', name: '常规体检', costYuan: 3000, health: 2, desc: '一年查一次血常规、心电图、彩超，小毛病早发现。' },
    { id: 'premium', name: '深度体检', costYuan: 12000, health: 4, desc: '项目查得细，还有专家当面讲报告，哪里要留意说得明明白白。' },
    { id: 'vip', name: '高端健康管理', costYuan: 30000, health: 6, desc: '一整套筛查加全年健康顾问，饮食运动都有人盯着。' },
  ],
  privateDoctors: [
    { id: 'none', name: '没有私人医生', monthlyYuan: 0, healthBase: 0, illDiscount: 0, desc: '不舒服了再去医院排队。' },
    { id: 'family', name: '家庭医生', monthlyYuan: 5000, healthBase: 4, illDiscount: 0.3, desc: '有个医生随叫随到，小毛病上门就看，药费也省一截。' },
    { id: 'top', name: '专属医疗团队', monthlyYuan: 15000, healthBase: 8, illDiscount: 0.5, desc: '医生护士一个团队围着你转，住院也安排得妥妥当当。' },
  ],
  routines: [
    { id: 'early', name: '早睡早起', healthBase: 5, capacity: 0.98, desc: '晚上早点歇，早上精神好；应酬少了，拍板慢半拍。' },
    { id: 'normal', name: '作息如常', healthBase: 0, capacity: 1, desc: '该忙忙、该歇歇，日子照常过。' },
    { id: 'overtime', name: '拼命三郎', healthBase: -8, capacity: 1.05, desc: '天天熬到半夜盯生意，效率是高了，身子在透支。' },
  ],
  medical: [
    { id: 'basic', name: '基本医保补充', monthlyYuan: 800, desc: '医保之外再补一份商业医疗险，看病不慌。' },
    { id: 'premium', name: '高端医疗', monthlyYuan: 3500, desc: '私立医院和专家门诊都覆盖，家里老人也算在内。' },
  ],
  energySeed: 70, energyFloor: 55, energyDecayPerDay: 1,
  networkSeed: 20, networkMax: 100,
  travel: [
    { id: 'short', name: '周边短途', costYuan: 8000, energy: 12, desc: '带家人去周边住两晚，泡泡温泉，回来精神好一截。' },
    { id: 'domestic', name: '国内长线', costYuan: 30000, energy: 25, desc: '一家人飞去远方玩一周，机票酒店门票全包。' },
    { id: 'abroad', name: '出国度假', costYuan: 90000, energy: 40, desc: '出国度个长假，住好酒店、吃好餐厅，彻底歇透。' },
  ],
  social: [
    { id: 'gathering', name: '圈层聚会', costYuan: 5000, network: 3, desc: '请商圈里的朋友吃顿饭，聊聊最近的行情和机会。' },
    { id: 'club', name: '俱乐部活动', costYuan: 20000, network: 8, desc: '高端俱乐部里打球品酒，认识的都是各行各业的老板。' },
    { id: 'gala', name: '慈善晚宴招待', costYuan: 60000, network: 15, desc: '在慈善晚宴上捐款露脸，全城有头有脸的人都记住了行无疆。' },
  ],
  hobby: [
    { id: 'fitness', name: '健身私教', costYuan: 3000, energy: 5, network: 0, desc: '请私教盯着练，身子骨硬朗了，谈生意都有劲。' },
    { id: 'golf', name: '高尔夫', costYuan: 12000, energy: 8, network: 2, desc: '周末下场打球，球友里不少是潜在的合作伙伴。' },
    { id: 'art', name: '艺术鉴赏', costYuan: 25000, energy: 10, network: 4, desc: '看展、听讲座、收藏圈子里走动，眼界和人脉一起涨。' },
  ],
  /* 人脉线索：人脉 ≥40 才可能带来生意，≥80 每月必有；收入进公司现金 */
  leadNetworkMin: 40, leadNetworkSure: 80,
  leadBaseYuan: 20000, leadPerNetworkYuan: 500, leadSpreadYuan: 20000,
  /* 私人团队五岗三档月薪（元/月） */
  teamRoles: [
    { id: 'driver', name: '司机', salary: { normal: 8000, senior: 12000, top: 18000 }, desc: '接送你和家人，跑门店不用自己开车。' },
    { id: 'assistant', name: '助理', salary: { normal: 9000, senior: 15000, top: 24000 }, desc: '行程、订票、杂事都有人打理，你只管拍板。' },
    { id: 'butler', name: '管家', salary: { normal: 10000, senior: 16000, top: 26000 }, desc: '家里大小事、客人接待、年节送礼都安排得妥妥当当。' },
    { id: 'chef', name: '私人厨师', salary: { normal: 12000, senior: 20000, top: 32000 }, desc: '在家就能吃上讲究的菜，请客也不用去外面。' },
    { id: 'security', name: '安保', salary: { normal: 9000, senior: 14000, top: 22000 }, desc: '出行和住所都有人守着，家里人安心。' },
  ],
  teamTiers: { normal: '普通', senior: '资深', top: '顶级' },
  hireFeeMonths: 1,             // 招聘中介费 = 1 个月薪
  fireCompMonths: 1,            // 解雇补偿 = 1 个月薪，干满一年 2 个月
  fireCompLongMonths: 2,
  /* 财富传承 */
  willFeeYuan: 8000, willReviseFeeYuan: 5000,
  giftExemptYearYuan: 200000,   // 赠与年度免税额度
  giftTaxRate: 0.03,            // 超额部分 3%
  trustSetupFeeYuan: 30000, trustMinYuan: 500000,
  trustFeeAnnualRate: 0.008, trustFeeMinMonthlyYuan: 1000,
  trustDistAnnualRate: 0.04,    // 每年按信托余额 4% 分给受益人
  familyKeepPct: 51,            // 创始人 + 家族合计持股不得低于 51%
  /* v2.44 个人品牌与公众形象：形象分种子 50（中性），只经声誉这一条通道
   * 影响加盟引荐与银行报价（见 _fdr2Reputation 的 imagePts），不另叠一层。
   * 活动花个人账户的钱；演讲有出场费（代扣 20% 个税后进个人账户）。 */
  brandActivities: [
    { id: 'interview', name: '接受专访', costYuan: 8000, image: 3, followers: 8000, cooldownDays: 30, crisisPct: 5, desc: '坐下来聊聊这些年怎么把店开起来的，聊得好，外面更认你这个人。' },
    { id: 'speech', name: '行业演讲', costYuan: 15000, image: 4, followers: 12000, cooldownDays: 45, crisisPct: 5, desc: '去同行的大会上讲一讲，主办方给出场费，台下坐的都是想加盟、想合作的人。' },
    { id: 'live', name: '开一场直播', costYuan: 5000, image: 2, followers: 20000, cooldownDays: 14, crisisPct: 12, desc: '对着镜头聊聊店里的日常，涨粉最快，一句话说错也传得最快。' },
  ],
  brandAccounts: [
    { id: 'none', name: '不经营账号', monthlyYuan: 0, openFeeYuan: 0, followerMonthly: 0, imageDrift: 0, desc: '不露脸，日子清净，外面也不太认识你。' },
    { id: 'basic', name: '自己打理账号', monthlyYuan: 6000, openFeeYuan: 10000, followerMonthly: 3000, imageDrift: 0.3, desc: '请个兼职帮你拍拍店里的日常、回回留言，每月花一点自己的钱。' },
    { id: 'team', name: '小团队运营', monthlyYuan: 18000, openFeeYuan: 30000, followerMonthly: 10000, imageDrift: 0.6, desc: '专人拍摄剪辑、盯着评论区，你的脸就是行无疆的招牌之一。' },
  ],
  brandImageSeed: 50, brandSpeechFeeBaseYuan: 10000, brandSpeechFeePerImageYuan: 200,
  brandSpeechTaxRate: 0.20, brandCrisisImageHit: 12, brandCrisisExpireDays: 45,
  brandRepair: [
    { id: 'apologize', name: '公开致歉', costYuan: 20000, imageBack: 7, desc: '站出来把话说清、该认的认，态度摆在明处，多数人愿意翻篇。' },
    { id: 'clarify', name: '发说明澄清', costYuan: 8000, imageBack: 4, desc: '把来龙去脉写清楚发出去，信的人信，不信的还要再看看。' },
  ],
  /* v2.44 慈善公益：捐赠走个人账户；个人口径抵扣——每年可抵扣额不超过
   * 年工资收入的 30%，省下的税在次年 3 月汇算时退回个人账户。公益项目
   * 设立花一笔、每月还要贴钱运营，帮到的人实实在在记着。 */
  charityDeductCapPctOfSalary: 0.30,
  charityProjects: [
    { id: 'aid-school', name: '助学基金', setupYuan: 50000, monthlyYuan: 8000, unitName: '个孩子', unitMonthly: 1, desc: '资助山里孩子读书，学费、书本、午饭都从你个人账户出。' },
    { id: 'aid-restaurant', name: '扶贫餐厅', setupYuan: 300000, monthlyYuan: 25000, unitName: '份热饭', unitMonthly: 900, desc: '开一间不赚钱的餐厅，环卫工、老人、难处中的人都能吃口热的，亏空你个人贴。' },
    { id: 'aid-elder', name: '长者食堂', setupYuan: 120000, monthlyYuan: 12000, unitName: '位老人', unitMonthly: 30, desc: '社区里给独居老人供午饭，菜是自家供应链的，钱是你的。' },
  ],
  /* v2.44 家族办公室雏形：默认没设立、每月零支出；设立后每月管理费从
   * 个人账户出，配偶管家族财务能省一成。家族宪章定下每年留存与公益的
   * 规矩，每年 1 月照规矩从个人账户划钱，不动公司现金。 */
  familyOfficeTiers: [
    { id: 'basic', name: '小办公室', setupYuan: 50000, monthlyYuan: 12000, desc: '一个会计加一个顾问，把家里几本账理顺，税务和分红有人盯着。' },
    { id: 'standard', name: '正经家族办公室', setupYuan: 120000, monthlyYuan: 30000, desc: '财务、法务、投资都有专人，家族资产、信托、持股一处看全。' },
    { id: 'full', name: '全套班子', setupYuan: 300000, monthlyYuan: 70000, desc: '一整个小团队围着家族转，传承、公益、下一代培养都有人安排。' },
  ],
  familyRoles: [
    { id: 'finance', name: '家族财务', desc: '盯着家里几本账和每年的税务，配偶来管最放心。' },
    { id: 'charity', name: '公益负责人', desc: '盯着助学和扶贫餐厅的钱花到哪儿，帮到的人记着这一家人。' },
    { id: 'successor', name: '接班培养', desc: '往后接家业的人选，先在家族的事上历练。' },
    { id: 'observer', name: '观察学习', desc: '年纪还小，先在旁边看着学，不担事。' },
  ],
  familyCharterFeeYuan: 10000, familyCharterReviseFeeYuan: 5000,
  familyOfficeFinanceDiscount: 0.10,
  /* v2.60 创始人传承深化：接班人培养 / 宪章复盘 / 资产再平衡。
   * 全部亲手开启、费用只走个人账户；默认没计划、没目标配置，每月零支出。 */
  succession: {
    planSetupFeeYuan: 30000,      // 请顾问把接班人培养计划定下来
    enrollFeeYuan: 10000,         // 每位候选人入选测评
    maxCandidates: 4,
    childMinAge: 12,              // 孩子满 12 岁才进培养名单（先见习历练）
    rotationDays: 90,             // 每站轮岗 90 天
    rotationFeeYuan: 20000,       // 每站导师与培训费，个人账户出
    assessFeeYuan: 15000,         // 考核定级一次
    assessCooldownDays: 180,
    planBFeeYuan: 10000,          // 接班预案落纸律师费
    charterReviewFeeYuan: 8000,   // 家族宪章年度复盘
    /* v2.61 接班人实战：代管试点 / 董事会评估 / 家族会议，费用全走个人账 */
    pilotDays: 90,                // 代管试点一期 90 天
    pilotFeeYuan: 45000,          // 一期导师陪跑与审计费，派出去时一次付清
    boardEvalFeeYuan: 20000,      // 请董事会评估一次
    familyEvalFeeYuan: 12000,     // 没立董事会时改走家族评估
    evalCooldownDays: 180,        // 同一人两次评估至少隔半年
    familyMeetingFeeYuan: 15000,  // 场地与顾问，一次家族会议
    familyMeetingCooldownDays: 180, // 一年至多两次
    /* v2.63 正式任命：定级「可接班」才够格，副董事长 / 联席 CEO 二选一、
     * 同一时间只任命一人。交接仪式真花个人钱、真耗时，期满才正式在任；
     * 撤销要走文书并隔一段日子才能再任命，免得朝令夕改。退居二线
     * 默认关、零变化，开启后只经精力回落底线这一处起作用（封顶）。 */
    appointmentRoles: [
      { id: 'vice-chair', name: '副董事长', ceremonyFeeYuan: 80000, ceremonyDays: 14, desc: '坐进董事会，重大事项先过他的手，你还握着最后拍板权。' },
      { id: 'co-ceo', name: '联席 CEO', ceremonyFeeYuan: 120000, ceremonyDays: 21, desc: '和你一起管日常经营，各中心开始向他汇报，交接更彻底。' },
    ],
    revokeAppointmentFeeYuan: 20000, // 撤销任命的文书与公告费，个人账户出
    reappointCooldownDays: 90,       // 撤销后隔 90 天才能再任命
    backstageEnergyFloor: 70,        // 退居二线时精力回落底线（平常 55），封顶于此
    /* v2.64 退居二线深化 / 任命后评估联动：退居二线期间接班人每周代行
     * 一件日常事并留档，代行长进封顶；创始人以顾问身份被请教要花
     * 个人钱、耗精力、隔一段日子才能再请；定级掉到「可接班」以下
     * 先预警给处置选项（观察期 / 撤销），不静默撤销；人离开名单
     * 则自动撤销任命、退居二线随之关闭，不留悬空。默认没任命、
     * 没退居二线时全部零变化。 */
    delegatedEveryDays: 7,           // 退居二线期间每周代行一件日常事
    delegatedCatchupMax: 4,          // 一次至多补记四周，免得久未打开刷屏
    delegatedGainCap: 0.3,           // 代行一周本事至多长这么多，封顶
    advisorFeeYuan: 8000,            // 请创始人顾问把关一次，个人账户出
    advisorCooldownDays: 30,         // 顾问会议隔 30 天才能再开
    advisorEnergyCost: 3,            // 开一次顾问会议耗的精力
    /* v2.65 顾问会议精力口径：开会当天真跌下去（可跌破退居二线
     * 底线），往后每 3 天养回 1 点、约 9 天养满；没养满之前精力
     * 养不到底线，底线不会把这笔消耗一夜吞掉。 */
    advisorEnergyRecoverDaysPerPoint: 3,
    alertObserveDays: 90,            // 定级预警后可选的观察期天数
    /* v2.65 代行真影响经营：退居二线期间接班人代行日常事，各店
     * 来客随他的路子与本事小幅浮动，单一出口
     * fdr2DelegatedOpsFactor、封顶 ±2%，sim 来客合并处只乘这一
     * 截。亲政/没人代行/暂停代行恒 1；只代行小事时浮动减半。
     * 路子定方向与幅度：稳健守得住但涨得慢，进取本事够时涨得
     * 多、本事不够时跌得也多，务实居中，看不出路子先拖一点。 */
    delegatedOps: {
      cap: 0.02,                     // 来客浮动封顶 ±2%
      neutralAbility: 60,            // 本事到这条线算不拖后腿
      perAbilityPoint: 0.0006,       // 本事每差 1 分，来客浮动约 0.06%
      smallOnlyScale: 0.5,           // 只代行小事时浮动减半
      styleBias: { steady: 0.002, enterprising: 0.002, pragmatic: 0.003, unknown: -0.003 },
      styleScale: { steady: 0.6, enterprising: 1.4, pragmatic: 1.0, unknown: 0.5 },
    },
    /* v2.65 预警/观察期间的代行限制档：默认照常（旧行为零变化），
     * 玩家可改只代行小事或暂停代行；预警解除、观察期满后自动
     * 回到照常。限制记在预警账上，不新增存档键。 */
    delegateLimits: [
      { id: 'normal', name: '照常代行', desc: '日常事照旧由他代行，你只看大事。' },
      { id: 'small', name: '只代行小事', desc: '他只处理小事，稍大一点的日常事等你过目。' },
      { id: 'paused', name: '暂停代行', desc: '日常事都不由他代行，等你过目，他先歇着。' },
    ],
    /* v2.66 代行日志按种类翻看：代行日常、暂停跳过的那
     * 几周、代行范围定过又解除的留档。只管界面上看哪一
     * 类，不进存档、不动账。 */
    delegateLogFilters: [
      { id: 'all', name: '全部' },
      { id: 'routine', name: '代行日常' },
      { id: 'skipped', name: '暂停跳过' },
      { id: 'limit', name: '限制相关' },
    ],
    majorInvestYuan: 500000,         // 旧口径留痕，不再读它定线：判定线 v2.69 起只读董事会那处
    /* v2.67 你亲手拍板放行的大事留档：只留最近这么多笔，
     * 更早的自然顶掉；没确认过就是空表，不编记录。 */
    majorConfirmLogMax: 50,
    /* v2.74 反拆分：大额投资与或有承诺拆成几笔小额、每笔
     * 都没到大事线，30 天内同类加起来满线也算大事。只记
     * 最近这么多笔，窗口外的自然不算。 */
    majorSpendWindowDays: 30,
    majorSpendLogMax: 200,
    stages: [
      { id: 'store', name: '门店一线', desc: '去门店跟店长一起排班、出餐、处理客人投诉，先知道钱是怎么一单单挣来的。' },
      { id: 'supply', name: '供应链与采购', desc: '跟采购跑市场、盯冷链和库存，知道成本藏在哪儿、损耗出在哪儿。' },
      { id: 'finance', name: '财务与预算', desc: '跟财务看月账和预算，学会分清账上有钱和真赚钱不是一回事。' },
      { id: 'hq', name: '总部经营', desc: '在总部跟各中心开会、跟进项目，学着站在全公司的盘子上拿主意。' },
    ],
    grades: [ // 考核分 -> 定级（从高到低）
      { min: 85, name: '可接班' }, { min: 72, name: '接班梯队' },
      { min: 58, name: '可担一面' }, { min: 0, name: '待培养' },
    ],
  },
  alloc: {
    redeemFeeRate: 0.001,         // 理财赎回手续费 0.1%
    buyFeeRate: 0.0015,           // 理财申购手续费 0.15%
    minTradeYuan: 5000,           // 偏离太小不值得调
    minDeviationPp: 2,            // 任一类偏离不足 2 个百分点不调
  },
  /* v2.42 个人声誉真影响（有界、防双计）：以 50 分为中性点。
   * 牌子在客人心里最多抬高/压低 2 分（只进口碑那一处，customers.js
   * custRepFactor 消费 brandDelta）；银行新贷款报价最多便宜/贵 30 个
   * 基点、可借额度最多多/少 6%（只进 bank.js 报价与额度各一处，
   * 抵押贷款看抵押物不吃这一条）。加盟引荐那一单沿用 franchiseFactor，
   * 三处各算各的、互不叠乘。 */
  reputationImpact: {
    neutral: 50, brandDeltaMax: 2, brandDeltaPerPoint: 0.04,
    financingBpMax: 30, financingBpPerPoint: 0.6,
    lineFactorMax: 0.06, lineFactorPerPoint: 0.0012,
    franchiseMax: 0.05, franchisePerPoint: 0.001,
  },
};
var FDR2_TEAM_NAMES = ['陈师傅', '刘姐', '周师傅', '吴姐', '郑师傅', '王姐', '冯师傅', '许姐', '何师傅', '罗姐'];

/* ================= 状态：种子与自愈 ================= */
/* 家庭成员种子：配偶 + 孩子（年龄按锚点日算，往后随日子长大）。
 * 孩子名字只用小名，不冒用任何人的姓氏。 */
var FDR2_CHILD_SEED = [
  { name: '小满', age: 12, ability: 52, horizon: 40 },
  { name: '小禾', age: 8, ability: 44, horizon: 32 },
  { name: '小芽', age: 5, ability: 36, horizon: 26 },
  { name: '小豆', age: 3, ability: 30, horizon: 20 },
  { name: '小团', age: 1, ability: 24, horizon: 14 },
  { name: '小圆', age: 0, ability: 20, horizon: 10 },
];
function _fdr2SeedMembers(family, anchorDay) {
  var members = [];
  if (!family || family.spouse !== false) {
    members.push({ id: 'spouse', name: '配偶', role: 'spouse', ageAtAnchor: 37, anchorDay: anchorDay, ability: 58, horizon: 55, eduPath: null, career: null });
  }
  var n = Math.max(0, Math.min(6, Math.round(+((family && family.children) != null ? family.children : 2))));
  for (var i = 0; i < n; i++) {
    var s = FDR2_CHILD_SEED[i];
    members.push({ id: 'child-' + (i + 1), name: s.name, role: 'child', ageAtAnchor: s.age, anchorDay: anchorDay, ability: s.ability, horizon: s.horizon, eduPath: (family && family.education) || 'public', career: null });
  }
  return members;
}
function _fdr2SeedLife() {
  var family = { spouse: true, children: 2, education: 'public', medical: 'basic' };
  var circles = {};
  FDR2_PARAMS.circles.forEach(function (c) { circles[c.id] = c.seed; });
  return {
    housingTier: 'current',
    family: family,
    members: _fdr2SeedMembers(family, _fdrDay()),
    circles: circles,
    socialEvents: [],       // 待你拿主意的圈层事 {id, day, circleId, kind, amountYuan, status}
    socialSeq: 0,
    lastSocialKey: '',      // 圈层事已生成月份键，防重
    health: { score: FDR2_PARAMS.healthSeed, stress: 45, lastCheckupDay: null, illness: null, lastIllnessDay: null },
    routine: 'normal',
    privateDoctor: 'none',
    charityTotalC: 0,       // 累计慈善捐出（分），声誉由此派生
    /* v2.44 个人品牌：形象分 50 中性、没账号、没粉丝，开局不影响任何账 */
    brand: { image: FDR2_PARAMS.brandImageSeed, followers: 0, accountTier: 'none', lastActivity: {}, crisis: null, crisisCount: 0, repairCount: 0, lastMonthlyKey: '' },
    /* v2.44 慈善账：每笔捐赠记抵扣额与待退税；公益项目记设立与帮到的人 */
    charity: { donations: [], projects: {}, refunds: [], lastMonthlyKey: '' },
    scandalPoints: 0,       // 闹出难看事的累计点数（关联交易审查的在 reputationHit，不重复算）
    familyEvents: [],       // 家里的大事 {day, note}，生日、成年、进公司历练都记
    energy: FDR2_PARAMS.energySeed,
    network: FDR2_PARAMS.networkSeed,
    hobbyPoints: 0,
    lastLeadKey: '',        // 人脉线索已结算月份键，防重
    lastTickDay: null,      // fdr2Tick 已推进到的天，防重
  };
}
function _fdr2MemberAge(m, day) {
  day = (typeof day === 'number') ? day : _fdrDay();
  var anchor = (typeof m.anchorDay === 'number') ? m.anchorDay : day;
  return Math.max(0, (typeof m.ageAtAnchor === 'number' ? m.ageAtAnchor : 0) + (day - anchor) / 365);
}
function _fdr2NormMembers(raw, family) {
  if (!Array.isArray(raw) || !raw.length) return _fdr2SeedMembers(family, _fdrDay());
  var out = [];
  raw.forEach(function (m, i) {
    if (!m || typeof m !== 'object') return;
    var role = (m.role === 'spouse') ? 'spouse' : 'child';
    out.push({
      id: String(m.id || (role === 'spouse' ? 'spouse' : 'child-' + (i + 1))),
      name: String(m.name || (role === 'spouse' ? '配偶' : '孩子')),
      role: role,
      ageAtAnchor: (typeof m.ageAtAnchor === 'number' && isFinite(m.ageAtAnchor)) ? Math.max(0, Math.min(100, m.ageAtAnchor)) : (role === 'spouse' ? 37 : 8),
      anchorDay: (typeof m.anchorDay === 'number') ? m.anchorDay : _fdrDay(),
      ability: Math.max(0, Math.min(100, Math.round((+m.ability || 40) * 100) / 100)),
      horizon: Math.max(0, Math.min(100, Math.round((+m.horizon || 30) * 100) / 100)),
      eduPath: role === 'child' ? (_fdr2InList(FDR2_PARAMS.eduPaths, m.eduPath) ? m.eduPath : (family.education || 'public')) : null,
      career: ['company', 'independent', 'study'].indexOf(m.career) >= 0 ? m.career : null,
    });
  });
  if (!out.length) return _fdr2SeedMembers(family, _fdrDay());
  return out;
}
function _fdr2SeedTeam() { return { members: {} }; } // {roleId: {name, tier, salaryC, hireDay}}
function _fdr2SeedLegacy() {
  return {
    will: null,             // {spousePct, childrenPct, charityPct, day, revisions}
    gifts: [],              // {day, year, to, amountC, taxC}
    trust: null,            // {balanceC, setupDay, lastDistDay, distributedC}
    familyEquityPct: 0,     // 已转到家族成员名下的持股（与 equityStruct.familyPct 对账）
    /* v2.44 家族办公室：默认没设立（tier null），每月零管理费 */
    familyOffice: { tier: null, setupDay: null, roles: {}, charter: null, reserveC: 0, feesPaidC: 0, lastCharterYear: 0 },
    succession: _fdr2SeedSuccession(), // v2.60 接班培养/宪章复盘/资产配置，默认全空
  };
}
function _fdr2InList(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
/* v2.44 子账自愈：旧档没有 brand/charity/familyOffice 时按种子补齐，
 * 写坏的逐项回退；默认种子不产生任何月支出、不动声誉。 */
function _fdr2NormBrand(raw) {
  var out = { image: FDR2_PARAMS.brandImageSeed, followers: 0, accountTier: 'none', lastActivity: {}, crisis: null, crisisCount: 0, repairCount: 0, lastMonthlyKey: '' };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (typeof raw.image === 'number' && isFinite(raw.image)) out.image = Math.max(0, Math.min(100, Math.round(raw.image * 10) / 10));
  out.followers = Math.max(0, Math.round(+raw.followers || 0));
  if (_fdr2InList(FDR2_PARAMS.brandAccounts, raw.accountTier)) out.accountTier = raw.accountTier;
  if (raw.lastActivity && typeof raw.lastActivity === 'object') {
    FDR2_PARAMS.brandActivities.forEach(function (a) {
      if (typeof raw.lastActivity[a.id] === 'number') out.lastActivity[a.id] = raw.lastActivity[a.id];
    });
  }
  if (raw.crisis && typeof raw.crisis === 'object' && typeof raw.crisis.day === 'number') {
    out.crisis = { day: raw.crisis.day, kind: String(raw.crisis.kind || 'live'), note: String(raw.crisis.note || '外面有些话传得不太好听') };
  }
  out.crisisCount = Math.max(0, Math.round(+raw.crisisCount || 0));
  out.repairCount = Math.max(0, Math.round(+raw.repairCount || 0));
  out.lastMonthlyKey = typeof raw.lastMonthlyKey === 'string' ? raw.lastMonthlyKey : '';
  return out;
}
function _fdr2NormCharity(raw) {
  var out = { donations: [], projects: {}, refunds: [], lastMonthlyKey: '' };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (Array.isArray(raw.donations)) {
    out.donations = raw.donations.filter(function (d) { return d && typeof d === 'object' && (+d.amountC || 0) > 0; }).map(function (d) {
      return {
        day: (typeof d.day === 'number') ? d.day : _fdrDay(),
        year: (typeof d.year === 'number') ? d.year : _fdrDate(_fdrDay()).getFullYear(),
        amountC: Math.round(+d.amountC || 0),
        deductibleC: Math.max(0, Math.round(+d.deductibleC || 0)),
        refundC: Math.max(0, Math.round(+d.refundC || 0)),
        refunded: !!d.refunded,
        projectId: _fdr2InList(FDR2_PARAMS.charityProjects, d.projectId) ? d.projectId : null,
      };
    }).slice(-200);
  }
  if (raw.projects && typeof raw.projects === 'object') {
    FDR2_PARAMS.charityProjects.forEach(function (p) {
      var s = raw.projects[p.id];
      if (!s || typeof s !== 'object') return;
      out.projects[p.id] = {
        active: s.active !== false,
        setupDay: (typeof s.setupDay === 'number') ? s.setupDay : _fdrDay(),
        months: Math.max(0, Math.round(+s.months || 0)),
        helped: Math.max(0, Math.round(+s.helped || 0)),
        totalInC: Math.max(0, Math.round(+s.totalInC || 0)),
      };
    });
  }
  if (Array.isArray(raw.refunds)) {
    out.refunds = raw.refunds.filter(function (r) { return r && typeof r === 'object'; }).map(function (r) {
      return { day: (typeof r.day === 'number') ? r.day : _fdrDay(), forYear: Math.round(+r.forYear || 0), amountC: Math.max(0, Math.round(+r.amountC || 0)) };
    }).slice(-30);
  }
  out.lastMonthlyKey = typeof raw.lastMonthlyKey === 'string' ? raw.lastMonthlyKey : '';
  return out;
}
function _fdr2NormFamilyOffice(raw) {
  var out = { tier: null, setupDay: null, roles: {}, charter: null, reserveC: 0, feesPaidC: 0, lastCharterYear: 0 };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (_fdr2InList(FDR2_PARAMS.familyOfficeTiers, raw.tier)) out.tier = raw.tier;
  out.setupDay = (typeof raw.setupDay === 'number') ? raw.setupDay : null;
  if (raw.roles && typeof raw.roles === 'object') {
    Object.keys(raw.roles).forEach(function (mid) {
      if (_fdr2InList(FDR2_PARAMS.familyRoles, raw.roles[mid])) out.roles[String(mid)] = raw.roles[mid];
    });
  }
  if (raw.charter && typeof raw.charter === 'object') {
    out.charter = {
      reservePct: Math.max(0, Math.min(50, Math.round((+raw.charter.reservePct || 0) * 10) / 10)),
      successorId: raw.charter.successorId ? String(raw.charter.successorId) : null,
      charityAnnualYuan: Math.max(0, Math.round(+raw.charter.charityAnnualYuan || 0)),
      day: (typeof raw.charter.day === 'number') ? raw.charter.day : _fdrDay(),
      revisions: Math.max(0, Math.round(+raw.charter.revisions || 0)),
    };
  }
  out.reserveC = Math.max(0, Math.round(+raw.reserveC || 0));
  out.feesPaidC = Math.max(0, Math.round(+raw.feesPaidC || 0));
  out.lastCharterYear = Math.max(0, Math.round(+raw.lastCharterYear || 0));
  return out;
}
function _fdr2NormLife(raw) {
  var seed = _fdr2SeedLife();
  var out = seed;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (_fdr2InList(FDR2_PARAMS.housing, raw.housingTier)) out.housingTier = raw.housingTier;
  var f = (raw.family && typeof raw.family === 'object') ? raw.family : {};
  out.family.spouse = f.spouse !== false;
  out.family.children = Math.max(0, Math.min(6, Math.round(+f.children != null && isFinite(+f.children) ? +f.children : seed.family.children)));
  if (_fdr2InList(FDR2_PARAMS.education, f.education)) out.family.education = f.education;
  if (_fdr2InList(FDR2_PARAMS.medical, f.medical)) out.family.medical = f.medical;
  out.energy = (typeof raw.energy === 'number' && isFinite(raw.energy)) ? Math.max(0, Math.min(100, Math.round(raw.energy))) : seed.energy;
  out.network = (typeof raw.network === 'number' && isFinite(raw.network)) ? Math.max(0, Math.min(FDR2_PARAMS.networkMax, Math.round(raw.network))) : seed.network;
  out.hobbyPoints = Math.max(0, Math.min(30, Math.round(+raw.hobbyPoints || 0)));
  out.lastLeadKey = typeof raw.lastLeadKey === 'string' ? raw.lastLeadKey : '';
  out.lastTickDay = (typeof raw.lastTickDay === 'number') ? raw.lastTickDay : null;
  /* v2.41 字段：旧档没有就按种子自愈，写坏的逐项回退，不惊动旧账 */
  out.members = _fdr2NormMembers(raw.members, out.family);
  out.circles = {};
  FDR2_PARAMS.circles.forEach(function (c) {
    var v = raw.circles && typeof raw.circles === 'object' ? raw.circles[c.id] : null;
    out.circles[c.id] = (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.min(100, Math.round(v))) : c.seed;
  });
  out.socialEvents = Array.isArray(raw.socialEvents) ? raw.socialEvents.filter(function (e) {
    return e && typeof e === 'object' && e.id && _fdr2InList(FDR2_PARAMS.circles, e.circleId) &&
      ['gathering', 'referral', 'help', 'conflict'].indexOf(e.kind) >= 0;
  }).map(function (e) {
    return { id: String(e.id), day: (typeof e.day === 'number') ? e.day : _fdrDay(), circleId: e.circleId, kind: e.kind, amountYuan: Math.max(0, Math.round(+e.amountYuan || 0)), status: ['pending', 'done', 'expired'].indexOf(e.status) >= 0 ? e.status : 'pending', choice: e.choice ? String(e.choice) : null };
  }).slice(-30) : [];
  out.socialSeq = Math.max(0, Math.round(+raw.socialSeq || 0));
  out.lastSocialKey = typeof raw.lastSocialKey === 'string' ? raw.lastSocialKey : '';
  var rh = (raw.health && typeof raw.health === 'object') ? raw.health : {};
  out.health = {
    score: (typeof rh.score === 'number' && isFinite(rh.score)) ? Math.max(0, Math.min(100, Math.round(rh.score * 10) / 10)) : FDR2_PARAMS.healthSeed,
    stress: (typeof rh.stress === 'number' && isFinite(rh.stress)) ? Math.max(0, Math.min(100, Math.round(rh.stress))) : 45,
    lastCheckupDay: (typeof rh.lastCheckupDay === 'number') ? rh.lastCheckupDay : null,
    illness: (rh.illness && typeof rh.illness === 'object' && (rh.illness.kind === 'minor' || rh.illness.kind === 'hospital') && typeof rh.illness.untilDay === 'number')
      ? { kind: rh.illness.kind, sinceDay: (typeof rh.illness.sinceDay === 'number') ? rh.illness.sinceDay : _fdrDay(), untilDay: rh.illness.untilDay, costYuan: Math.max(0, Math.round(+rh.illness.costYuan || 0)) } : null,
    lastIllnessDay: (typeof rh.lastIllnessDay === 'number') ? rh.lastIllnessDay : null,
  };
  out.routine = _fdr2InList(FDR2_PARAMS.routines, raw.routine) ? raw.routine : 'normal';
  out.privateDoctor = _fdr2InList(FDR2_PARAMS.privateDoctors, raw.privateDoctor) ? raw.privateDoctor : 'none';
  out.charityTotalC = Math.max(0, Math.round(+raw.charityTotalC || 0));
  out.brand = _fdr2NormBrand(raw.brand);
  out.charity = _fdr2NormCharity(raw.charity);
  out.scandalPoints = Math.max(0, Math.round(+raw.scandalPoints || 0));
  out.familyEvents = Array.isArray(raw.familyEvents) ? raw.familyEvents.filter(function (e) { return e && typeof e === 'object' && e.note; })
    .map(function (e) { return { day: (typeof e.day === 'number') ? e.day : _fdrDay(), note: String(e.note) }; }).slice(-30) : [];
  return out;
}
function _fdr2NormTeam(raw) {
  var out = _fdr2SeedTeam();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  var members = (raw.members && typeof raw.members === 'object') ? raw.members : {};
  FDR2_PARAMS.teamRoles.forEach(function (role) {
    var m = members[role.id];
    if (!m || typeof m !== 'object') return;
    var tier = FDR2_PARAMS.teamTiers[m.tier] ? m.tier : 'normal';
    out.members[role.id] = {
      name: String(m.name || '未留名'),
      tier: tier,
      salaryC: (typeof m.salaryC === 'number' && m.salaryC > 0) ? Math.round(m.salaryC) : _fdrC(role.salary[tier]),
      hireDay: (typeof m.hireDay === 'number') ? m.hireDay : _fdrDay(),
    };
  });
  return out;
}
function _fdr2NormLegacy(raw) {
  var out = _fdr2SeedLegacy();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (raw.will && typeof raw.will === 'object') {
    var w = raw.will;
    var sp = +w.spousePct, ch = +w.childrenPct, ca = +w.charityPct;
    if (isFinite(sp) && isFinite(ch) && isFinite(ca) && Math.abs(sp + ch + ca - 100) < 0.01) {
      out.will = { spousePct: sp, childrenPct: ch, charityPct: ca, day: (typeof w.day === 'number') ? w.day : _fdrDay(), revisions: Math.max(0, Math.round(+w.revisions || 0)) };
    }
  }
  if (Array.isArray(raw.gifts)) {
    out.gifts = raw.gifts.filter(function (g) { return g && typeof g === 'object' && (+g.amountC || 0) > 0; }).map(function (g) {
      return { day: (typeof g.day === 'number') ? g.day : _fdrDay(), year: (typeof g.year === 'number') ? g.year : _fdrDate(_fdrDay()).getFullYear(), to: String(g.to || '家人'), amountC: Math.round(+g.amountC || 0), taxC: Math.max(0, Math.round(+g.taxC || 0)) };
    });
  }
  if (raw.trust && typeof raw.trust === 'object' && (+raw.trust.balanceC || 0) > 0) {
    out.trust = {
      balanceC: Math.round(+raw.trust.balanceC || 0),
      setupDay: (typeof raw.trust.setupDay === 'number') ? raw.trust.setupDay : _fdrDay(),
      lastDistDay: (typeof raw.trust.lastDistDay === 'number') ? raw.trust.lastDistDay : null,
      distributedC: Math.max(0, Math.round(+raw.trust.distributedC || 0)),
      divInC: Math.max(0, Math.round(+raw.trust.divInC || 0)), // v2.38 家族持股分红进信托累计
    };
  }
  out.familyEquityPct = Math.max(0, Math.round((+raw.familyEquityPct || 0) * 100) / 100);
  out.familyOffice = _fdr2NormFamilyOffice(raw.familyOffice);
  out.succession = _fdr2NormSuccession(raw.succession);
  return out;
}
/* 只读窥探：构造自愈后的视图，不落键、不惊动原状态 */
function _fdr2Peek() {
  var st = fdrState(false);
  return { st: st, life: _fdr2NormLife(st.life), team: _fdr2NormTeam(st.team), legacy: _fdr2NormLegacy(st.legacy) };
}
/* 动手时落键：子键缺失补种子、残缺自愈，返回活引用 */
function _fdr2Ensure() {
  var st = fdrState(true);
  st.life = _fdr2NormLife(st.life);
  st.team = _fdr2NormTeam(st.team);
  st.legacy = _fdr2NormLegacy(st.legacy);
  return { st: st, life: st.life, team: st.team, legacy: st.legacy };
}

/* ================= 派生数 ================= */
/* 孩子这个月还花不花家里的钱：未成年都算；成年后继续读书或进公司历练的，
 * 家里还贴补生活费；自立的就不用家里贴了。教育费只在读书阶段收。 */
function _fdr2ChildSupportYuan(m, day) {
  var age = _fdr2MemberAge(m, day);
  if (age < FDR2_PARAMS.adultAge) return FDR2_PARAMS.familyPerChildYuan;
  if (m.career === 'independent') return 0;
  if (m.career === 'study' || m.career === 'company') return FDR2_PARAMS.familyPerChildYuan;
  return age < FDR2_PARAMS.eduCostUntilAge ? FDR2_PARAMS.familyPerChildYuan : 0;
}
function _fdr2ChildEduYuan(m, day) {
  var age = _fdr2MemberAge(m, day);
  if (m.career === 'independent' || m.career === 'company') return 0;
  if (age >= FDR2_PARAMS.eduCostUntilAge && m.career !== 'study') return 0;
  if (age < 3) return 0; // 还没上学
  var path = _fdr2InList(FDR2_PARAMS.eduPaths, m.eduPath) || FDR2_PARAMS.eduPaths[0];
  return path.monthlyYuan;
}
function _fdr2FamilyMonthlyC(life) {
  var med = _fdr2InList(FDR2_PARAMS.medical, life.family.medical);
  var day = _fdrDay();
  var children = (life.members || []).filter(function (m) { return m.role === 'child'; });
  var yuan = FDR2_PARAMS.familyBaseYuan + (med ? med.monthlyYuan : 0);
  if (children.length || life.family.children === 0) {
    children.forEach(function (m) { yuan += _fdr2ChildSupportYuan(m, day) + _fdr2ChildEduYuan(m, day); });
  } else {
    /* 成员表缺席时的旧口径兜底（整家教育档），与种子月扣一致 */
    var edu = _fdr2InList(FDR2_PARAMS.education, life.family.education);
    yuan += life.family.children * FDR2_PARAMS.familyPerChildYuan + (edu ? edu.monthlyYuan : 0);
  }
  return _fdrC(yuan);
}
function _fdr2MemberStage(m, day) {
  var age = _fdr2MemberAge(m, day);
  if (m.role === 'spouse') return '家里的大人';
  if (m.career === 'company') return '在公司历练';
  if (m.career === 'independent') return '已经自立';
  if (m.career === 'study') return '继续深造';
  if (age < 3) return '还小，在家带';
  if (age < 6) return '上幼儿园';
  if (age < 12) return '上小学';
  if (age < 18) return '上中学';
  if (age < FDR2_PARAMS.eduCostUntilAge) return '成年了，往后怎么走还没定';
  return '已经成年';
}
/* 接班底子：成年孩子里能力与见识最高的一个，传承时心里有数（不替遗嘱做主） */
function _fdr2SuccessorReadiness(life) {
  var day = _fdrDay();
  var best = null;
  (life.members || []).forEach(function (m) {
    if (m.role !== 'child' || _fdr2MemberAge(m, day) < FDR2_PARAMS.adultAge) return;
    var score = Math.round(m.ability * 0.6 + m.horizon * 0.4 + (m.career === 'company' ? 10 : 0));
    if (!best || score > best.score) best = { memberId: m.id, name: m.name, score: Math.min(100, score), career: m.career || null };
  });
  return best;
}
/* 个人声誉：慈善、圈层关系、公司经营表现往上抬；审查落定（reputationHit，
 * 只在这里扣一次）和闹出难看事往下压。种子状态正好 50 分上下，影响中性。 */
function _fdr2Reputation(life, st) {
  var charityPts = Math.min(20, _fdrY(life.charityTotalC || 0) / 50000);
  var circleAvg = FDR2_PARAMS.circles.reduce(function (n, c) { return n + (life.circles[c.id] || 0); }, 0) / FDR2_PARAMS.circles.length;
  var circlePts = Math.max(-6, Math.min(12, (circleAvg - 20) * 0.3));
  var perfPts = 0, perfTxt = '公司经营还看不出好坏';
  try {
    if (typeof _fdrAnnualProfit === 'function') {
      var profit = _fdrAnnualProfit().profitYuan;
      if (profit >= 2000000) { perfPts = 6; perfTxt = '公司这两年赚得不错'; }
      else if (profit > 0) { perfPts = 3; perfTxt = '公司在赚钱'; }
      else if (profit < 0) { perfPts = -5; perfTxt = '公司在亏钱，外面都看着'; }
    }
  } catch (e) {}
  var hit = (st && typeof st.reputationHit === 'number') ? st.reputationHit : 0;
  /* v2.44 形象与公益项目只在这里进声誉一次：形象 50 中性（偏离 1 分
   * 折 0.2 分声誉、封顶 ±10），在办的公益项目每个 +2、封顶 +6（设立
   * 时捐的那笔已进 charityPts，这里只算长期在办这件事，不重复算钱）。
   * 加盟与银行只消费下面派生的 franchiseFactor / financingBp，
   * fdr2PublicImageImpact 只是把这一截拆开看，消费方不得再叠加。 */
  var brand = _fdr2NormBrand(life.brand);
  var imagePts = Math.max(-10, Math.min(10, (brand.image - FDR2_PARAMS.brandImageSeed) * 0.2));
  var charityState = _fdr2NormCharity(life.charity);
  var activeProjects = FDR2_PARAMS.charityProjects.filter(function (p) {
    return charityState.projects[p.id] && charityState.projects[p.id].active;
  }).length;
  var projectPts = Math.min(6, activeProjects * 2);
  var score = Math.max(0, Math.min(100, Math.round((50 + charityPts + circlePts + perfPts + imagePts + projectPts - hit - (life.scandalPoints || 0)) * 10) / 10));
  /* v2.42 影响幅度全部有界：声誉再好/再差也只到封顶那一截。
   * 每个数只给一个消费方（口碑 / 银行报价 / 银行额度 / 引荐单），
   * 同一份名声不在同一笔账上算两遍。 */
  var P = FDR2_PARAMS.reputationImpact;
  var dev = score - P.neutral;
  function clamp(v, m) { return Math.max(-m, Math.min(m, v)); }
  var brandDelta = Math.round(clamp(dev * P.brandDeltaPerPoint, P.brandDeltaMax) * 10) / 10;
  var financingBp = -Math.round(clamp(dev * P.financingBpPerPoint, P.financingBpMax));
  var lineFactor = Math.round((1 + clamp(dev * P.lineFactorPerPoint, P.lineFactorMax)) * 10000) / 10000;
  var franchiseFactor = Math.round((1 + clamp(dev * P.franchisePerPoint, P.franchiseMax)) * 10000) / 10000;
  var linePct = Math.round((lineFactor - 1) * 1000) / 10;
  var brandText = brandDelta > 0
    ? '外面提起你都竖大拇指，客人心里把行无疆的牌子约莫抬高了 ' + brandDelta + ' 分，进店更愿意来。'
    : (brandDelta < 0
      ? '外面提起你总要多议论两句，客人心里把行无疆的牌子约莫压低了 ' + Math.abs(brandDelta) + ' 分，进店要多犹豫一下。'
      : '你的名声不显山不露水，客人对牌子的印象不受你个人影响。');
  var bankText = financingBp < 0
    ? '银行谈条件时也看你的名声：新贷款报价约低 ' + (Math.abs(financingBp) / 100) + ' 个百分点，可借额度约多 ' + linePct + '%（抵押贷款看抵押物，不吃这一条）。'
    : (financingBp > 0
      ? '银行谈条件时也看你的名声：新贷款报价约高 ' + (financingBp / 100) + ' 个百分点，可借额度约少 ' + Math.abs(linePct) + '%（抵押贷款看抵押物，不吃这一条）。'
      : '银行谈条件时，你的名声既不加分也不扣分，报价和额度都按平常走。');
  return {
    score: score,
    imageScore: brand.image,
    followers: brand.followers,
    activeCharityProjects: activeProjects,
    charityYuan: _fdrY(life.charityTotalC || 0),
    perfTxt: perfTxt,
    brandDelta: brandDelta,
    franchiseFactor: franchiseFactor,
    financingBp: financingBp,
    lineFactor: lineFactor,
    brandText: brandText,
    bankText: bankText,
    impactText: brandText + bankText,
  };
}
/* 声誉影响的只读口（口碑与银行域消费）。按日 + 声誉原料签名缓存：
 * 捐款、圈层、审查落定当天就生效，又不用每家店、每家银行都重算一遍；
 * 公司经营那一截随日子走。查看不落键、不动个人与公司两本账。 */
var _fdr2RepImpactCache = { key: '', value: null };
function fdr2ReputationImpact() {
  var key = '';
  try {
    var raw = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.founderLife : null;
    var life = raw && typeof raw === 'object' ? raw.life : null;
    var circles = life && life.circles && typeof life.circles === 'object' ? life.circles : {};
    key = [_fdrDay(),
      life ? (life.charityTotalC || 0) : 0,
      life ? (life.scandalPoints || 0) : 0,
      raw ? (raw.reputationHit || 0) : 0,
      FDR2_PARAMS.circles.map(function (c) { return circles[c.id] || 0; }).join(','),
      life && life.brand ? (life.brand.image || 0) + ':' + (life.brand.followers || 0) : '',
      life && life.charity && life.charity.projects ? Object.keys(life.charity.projects).sort().map(function (k) {
        return k + (life.charity.projects[k] && life.charity.projects[k].active ? '1' : '0');
      }).join(',') : '',
    ].join('|');
  } catch (e) { key = ''; }
  if (key && _fdr2RepImpactCache.key === key && _fdr2RepImpactCache.value) {
    return _fdr2RepImpactCache.value;
  }
  var v = _fdr2Peek();
  var r = _fdr2Reputation(v.life, v.st);
  var out = {
    score: r.score, imageScore: r.imageScore, followers: r.followers,
    activeCharityProjects: r.activeCharityProjects,
    charityYuan: r.charityYuan, perfTxt: r.perfTxt,
    brandDelta: r.brandDelta, franchiseFactor: r.franchiseFactor,
    financingBp: r.financingBp, lineFactor: r.lineFactor,
    brandText: r.brandText, bankText: r.bankText, impactText: r.impactText,
  };
  if (key) _fdr2RepImpactCache = { key: key, value: out };
  return out;
}
/* 你今天能使上几分劲：作息、健康、生病共同决定，1 是如常。
 * 圈层引荐的生意按这个折算（你躺医院里，客人也谈不成），别处要用的读这个口。 */
function _fdr2WorkCapacity(life) {
  var routine = _fdr2InList(FDR2_PARAMS.routines, life.routine) || FDR2_PARAMS.routines[1];
  var f = routine.capacity;
  var score = life.health ? life.health.score : FDR2_PARAMS.healthSeed;
  if (score < 55) f *= 0.9; else if (score < 70) f *= 0.95;
  var ill = life.health && life.health.illness;
  if (ill && _fdrDay() <= ill.untilDay) f *= (ill.kind === 'hospital' ? 0.5 : 0.85);
  return Math.round(Math.max(0.4, Math.min(1.05, f)) * 100) / 100;
}
function fdr2WorkCapacity() { return _fdr2WorkCapacity(_fdr2Peek().life); }
function _fdr2TeamMonthlyC(team) {
  var sum = 0;
  Object.keys(team.members).forEach(function (k) { sum += team.members[k].salaryC || 0; });
  return sum;
}
function _fdr2TrustFeeMonthlyC(legacy) {
  if (!legacy.trust) return 0;
  var fee = Math.round(legacy.trust.balanceC * FDR2_PARAMS.trustFeeAnnualRate / 12);
  return Math.max(_fdrC(FDR2_PARAMS.trustFeeMinMonthlyYuan), fee);
}
/* 月度支出汇总：founder.js 的 _fdrTickMonthly 守卫调用。
 * 注意：传入的 st 可能还没有 life/team/legacy 子键（旧档/没碰过下半场），
 * 这里只读自愈构造、不落键——家庭开销照样算（家人吃饭上学不等人点开页面）。 */
/* v2.44 每月持续支出三笔（默认全为 0）：账号运营、公益项目贴补、
 * 家族办公室管理费（配偶管家族财务省一成）。 */
function _fdr2BrandMonthlyC(life) {
  var acc = _fdr2InList(FDR2_PARAMS.brandAccounts, _fdr2NormBrand(life.brand).accountTier);
  return _fdrC(acc ? acc.monthlyYuan : 0);
}
function _fdr2CharityMonthlyC(life) {
  var charity = _fdr2NormCharity(life.charity);
  var sum = 0;
  FDR2_PARAMS.charityProjects.forEach(function (p) {
    if (charity.projects[p.id] && charity.projects[p.id].active) sum += _fdrC(p.monthlyYuan);
  });
  return sum;
}
function _fdr2FamilyOfficeMonthlyC(legacy) {
  var fo = _fdr2NormFamilyOffice(legacy.familyOffice);
  var tier = _fdr2InList(FDR2_PARAMS.familyOfficeTiers, fo.tier);
  if (!tier) return 0;
  var yuan = tier.monthlyYuan;
  if (fo.roles.spouse === 'finance') yuan = Math.round(yuan * (1 - FDR2_PARAMS.familyOfficeFinanceDiscount));
  return _fdrC(yuan);
}
function fdr2MonthlyC(st) {
  st = st || fdrState(false);
  var life = _fdr2NormLife(st.life);
  var team = _fdr2NormTeam(st.team);
  var legacy = _fdr2NormLegacy(st.legacy);
  var housing = _fdr2InList(FDR2_PARAMS.housing, life.housingTier);
  var parts = [];
  var familyC = _fdr2FamilyMonthlyC(life);
  if (familyC > 0) parts.push({ label: '家庭开销', amountC: familyC });
  var housingC = _fdrC(housing ? housing.extraMonthlyYuan : 0);
  if (housingC > 0) parts.push({ label: housing.name + '多花的打理费', amountC: housingC });
  var teamC = _fdr2TeamMonthlyC(team);
  if (teamC > 0) parts.push({ label: '私人团队月薪', amountC: teamC });
  var doctor = _fdr2InList(FDR2_PARAMS.privateDoctors, life.privateDoctor);
  var doctorC = _fdrC(doctor ? doctor.monthlyYuan : 0);
  if (doctorC > 0) parts.push({ label: doctor.name + '月费', amountC: doctorC });
  var trustC = _fdr2TrustFeeMonthlyC(legacy);
  if (trustC > 0) parts.push({ label: '家族信托管理费', amountC: trustC });
  var brandC = _fdr2BrandMonthlyC(life);
  if (brandC > 0) parts.push({ label: '个人账号运营', amountC: brandC });
  var charityC = _fdr2CharityMonthlyC(life);
  if (charityC > 0) parts.push({ label: '公益项目贴补', amountC: charityC });
  var officeC = _fdr2FamilyOfficeMonthlyC(legacy);
  if (officeC > 0) parts.push({ label: '家族办公室管理费', amountC: officeC });
  var totalC = parts.reduce(function (n, p) { return n + p.amountC; }, 0);
  return { totalC: totalC, parts: parts };
}
function _fdr2TeamScore(team) {
  var filled = Object.keys(team.members).length;
  var tierBonus = 0;
  Object.keys(team.members).forEach(function (k) {
    var t = team.members[k].tier;
    tierBonus += t === 'top' ? 6 : (t === 'senior' ? 3 : 0);
  });
  return Math.min(100, Math.round(filled / FDR2_PARAMS.teamRoles.length * 70 + tierBonus));
}
function _fdr2Quality(life, team) {
  var housing = _fdr2InList(FDR2_PARAMS.housing, life.housingTier);
  var q = (housing ? housing.quality : 55) * 0.4 + _fdr2TeamScore(team) * 0.3 + life.energy * 0.2 + Math.min(30, life.hobbyPoints) / 3;
  /* 家里装修布置只进这一处：没应用过恒 0，奢华舒适合算封顶
   * -3..+8 分（homeDecorQualityBonus 只读派生，不另开通道） */
  try {
    if (typeof homeDecorQualityBonus === 'function') q += homeDecorQualityBonus();
  } catch (e) {}
  return Math.max(0, Math.min(100, Math.round(q)));
}
function _fdr2SocialScore(life, team) {
  return Math.max(0, Math.min(100, Math.round(life.network * 0.8 + _fdr2TeamScore(team) * 0.2)));
}
function _fdr2FamilyPct() {
  var cap = _fdrCapRead();
  var p = cap && cap.equityStruct ? cap.equityStruct.familyPct : null;
  if (typeof p === 'number' && isFinite(p)) return p;
  return _fdr2Peek().legacy.familyEquityPct || 0;
}

/* ================= v2.44 只读视图（不落键） ================= */
function _fdr2BrandView(life, st) {
  var brand = _fdr2NormBrand(life.brand);
  var rep = _fdr2Reputation(life, st);
  var acc = _fdr2InList(FDR2_PARAMS.brandAccounts, brand.accountTier);
  return {
    imageScore: brand.image,
    followers: brand.followers,
    accountTier: brand.accountTier,
    accountName: acc ? acc.name : '不经营账号',
    accountMonthlyYuan: acc ? acc.monthlyYuan : 0,
    accountOptions: FDR2_PARAMS.brandAccounts.map(function (a) {
      return { id: a.id, name: a.name, monthlyYuan: a.monthlyYuan, openFeeYuan: a.openFeeYuan, desc: a.desc, current: a.id === brand.accountTier };
    }),
    activities: FDR2_PARAMS.brandActivities.map(function (a) {
      var last = brand.lastActivity[a.id];
      var waitDays = (typeof last === 'number') ? Math.max(0, a.cooldownDays - (_fdrDay() - last)) : 0;
      return { id: a.id, name: a.name, costYuan: a.costYuan, desc: a.desc, waitDays: waitDays };
    }),
    crisis: brand.crisis ? { day: brand.crisis.day, kind: brand.crisis.kind, note: brand.crisis.note } : null,
    repairOptions: FDR2_PARAMS.brandRepair.map(function (r) {
      return { id: r.id, name: r.name, costYuan: r.costYuan, desc: r.desc };
    }),
    /* 形象对加盟与银行的影响已经算进名声里，这里只是拆开看同一笔账 */
    franchiseFactor: rep.franchiseFactor,
    financingBp: rep.financingBp,
    impactText: brand.image > 55
      ? '外面认你这张脸：想加盟的人更信得过，银行谈条件时也客气些。'
      : (brand.image < 45
        ? '最近外面的话不太好听：想加盟的人要多打听，银行谈条件也更谨慎。'
        : '外面对你印象平平，不拖后腿，也没帮上忙。'),
  };
}
/* 只读联动口：返回的是已经包含在声誉影响里的那一截，消费方不得再叠加 */
function fdr2PublicImageImpact() {
  var v = _fdr2Peek();
  var view = _fdr2BrandView(v.life, v.st);
  return {
    imageScore: view.imageScore, followers: view.followers,
    franchiseFactor: view.franchiseFactor, financingBp: view.financingBp,
    includedInReputation: true, impactText: view.impactText,
  };
}
function _fdr2CharityView(life) {
  var charity = _fdr2NormCharity(life.charity);
  var year = _fdrDate(_fdrDay()).getFullYear();
  var yearDonatedC = 0, yearDeductibleC = 0, pendingRefundC = 0;
  charity.donations.forEach(function (d) {
    if (d.year === year) { yearDonatedC += d.amountC; yearDeductibleC += d.deductibleC; }
    if (!d.refunded) pendingRefundC += d.refundC;
  });
  var capYuan = Math.round(_fdrY(_fdrSalaryMonthlyC()) * 12 * FDR2_PARAMS.charityDeductCapPctOfSalary);
  return {
    totalYuan: _fdrY(life.charityTotalC || 0),
    yearDonatedYuan: _fdrY(yearDonatedC),
    yearDeductibleYuan: _fdrY(yearDeductibleC),
    deductCapYuan: capYuan,
    deductLeftYuan: Math.max(0, capYuan - _fdrY(yearDeductibleC)),
    pendingRefundYuan: _fdrY(pendingRefundC),
    monthlyYuan: _fdrY(_fdr2CharityMonthlyC(life)),
    projects: FDR2_PARAMS.charityProjects.map(function (p) {
      var s = charity.projects[p.id];
      return {
        id: p.id, name: p.name, desc: p.desc, setupYuan: p.setupYuan, monthlyYuan: p.monthlyYuan,
        active: !!(s && s.active), started: !!s,
        months: s ? s.months : 0, helped: s ? s.helped : 0, unitName: p.unitName,
        totalInYuan: s ? _fdrY(s.totalInC) : 0,
      };
    }),
    donations: charity.donations.slice(-10).map(function (d) {
      var proj = _fdr2InList(FDR2_PARAMS.charityProjects, d.projectId);
      return { day: d.day, amountYuan: _fdrY(d.amountC), deductibleYuan: _fdrY(d.deductibleC), refundYuan: _fdrY(d.refundC), refunded: d.refunded, projectName: proj ? proj.name : null };
    }),
  };
}
function _fdr2FamilyOfficeView(v) {
  var fo = _fdr2NormFamilyOffice(v.legacy.familyOffice);
  var tier = _fdr2InList(FDR2_PARAMS.familyOfficeTiers, fo.tier);
  var cap = _fdrCapRead();
  var fam = cap && cap.accounts ? cap.accounts.family : null;
  var assetsC = 0, debtC = 0;
  (v.st.assets || []).forEach(function (a) { if (a.status === '持有' || a.status === '出售中') assetsC += a.valueC || 0; });
  (v.st.debts || []).forEach(function (d) { debtC += d.balanceC || 0; });
  var bankC = _fdrBankC();
  var trustC = v.legacy.trust ? v.legacy.trust.balanceC : 0;
  var familyAcctC = fam && typeof fam.bankC === 'number' ? fam.bankC : 0;
  var combinedPct = Math.round((_fdrFounderPct() + _fdr2FamilyPct()) * 100) / 100;
  var equityValueYuan = null;
  try {
    if (typeof _fdrCompanyValuation === 'function') {
      equityValueYuan = Math.round(_fdrCompanyValuation().valuationYuan * combinedPct / 100);
    }
  } catch (e) {}
  return {
    established: !!tier,
    tier: fo.tier, tierName: tier ? tier.name : null,
    monthlyYuan: _fdrY(_fdr2FamilyOfficeMonthlyC(v.legacy)),
    feesPaidYuan: _fdrY(fo.feesPaidC),
    reserveYuan: _fdrY(fo.reserveC),
    tierOptions: FDR2_PARAMS.familyOfficeTiers.map(function (t) {
      return { id: t.id, name: t.name, setupYuan: t.setupYuan, monthlyYuan: t.monthlyYuan, desc: t.desc, current: t.id === fo.tier };
    }),
    roles: (v.life.members || []).map(function (m) {
      var role = _fdr2InList(FDR2_PARAMS.familyRoles, fo.roles[m.id]);
      return { memberId: m.id, name: m.name, role: fo.roles[m.id] || null, roleName: role ? role.name : null };
    }),
    roleOptions: FDR2_PARAMS.familyRoles.map(function (r) { return { id: r.id, name: r.name, desc: r.desc }; }),
    charter: fo.charter ? {
      reservePct: fo.charter.reservePct, successorId: fo.charter.successorId,
      charityAnnualYuan: fo.charter.charityAnnualYuan, day: fo.charter.day, revisions: fo.charter.revisions,
    } : null,
    charterFeeYuan: fo.charter ? FDR2_PARAMS.familyCharterReviseFeeYuan : FDR2_PARAMS.familyCharterFeeYuan,
    /* 家族资产一处看全：现金类资产相加；股份值多少钱单列，不重复加 */
    consolidated: {
      bankYuan: _fdrY(bankC), assetsYuan: _fdrY(assetsC), trustYuan: _fdrY(trustC),
      familyAccountYuan: _fdrY(familyAcctC), reserveYuan: _fdrY(fo.reserveC),
      debtYuan: _fdrY(debtC),
      netYuan: _fdrY(bankC + assetsC + trustC + familyAcctC + fo.reserveC - debtC),
      combinedPct: combinedPct, equityValueYuan: equityValueYuan,
    },
  };
}
function fdr2FamilyOfficeOverview() { return _fdr2FamilyOfficeView(_fdr2Peek()); }

/* ================= 只读总览（不落键） ================= */
function fdrLifeOverview() {
  var v = _fdr2Peek();
  var life = v.life, team = v.team, legacy = v.legacy;
  var housing = _fdr2InList(FDR2_PARAMS.housing, life.housingTier);
  var monthly = fdr2MonthlyC(v.st);
  var year = _fdrDate(_fdrDay()).getFullYear();
  var giftUsedC = 0;
  legacy.gifts.forEach(function (g) { if (g.year === year) giftUsedC += g.amountC; });
  var founderPct = _fdrFounderPct();
  var familyPct = _fdr2FamilyPct();
  return {
    bankYuan: _fdrY(_fdrBankC()),
    housingTier: life.housingTier,
    housingName: housing ? housing.name : '自住现状',
    housingOptions: FDR2_PARAMS.housing.map(function (h) {
      return { id: h.id, name: h.name, extraMonthlyYuan: h.extraMonthlyYuan, changeCostYuan: h.changeCostYuan, quality: h.quality, desc: h.desc, current: h.id === life.housingTier };
    }),
    family: {
      spouse: life.family.spouse, children: life.family.children,
      education: life.family.education, medical: life.family.medical,
      monthlyYuan: _fdrY(_fdr2FamilyMonthlyC(life)),
      educationOptions: FDR2_PARAMS.education.map(function (e) { return { id: e.id, name: e.name, monthlyYuan: e.monthlyYuan, desc: e.desc, current: e.id === life.family.education }; }),
      medicalOptions: FDR2_PARAMS.medical.map(function (e) { return { id: e.id, name: e.name, monthlyYuan: e.monthlyYuan, desc: e.desc, current: e.id === life.family.medical }; }),
    },
    energy: life.energy,
    network: life.network,
    /* v2.41：家里人、圈层、健康、声誉（只读构造，不落键） */
    members: (life.members || []).map(function (m) {
      var age = _fdr2MemberAge(m, _fdrDay());
      var path = m.role === 'child' ? _fdr2InList(FDR2_PARAMS.eduPaths, m.eduPath) : null;
      return {
        id: m.id, name: m.name, role: m.role, age: Math.floor(age), ageExact: Math.round(age * 10) / 10,
        stage: _fdr2MemberStage(m, _fdrDay()),
        ability: Math.round(m.ability), horizon: Math.round(m.horizon),
        eduPath: m.eduPath || null, eduPathName: path ? path.name : null,
        eduMonthlyYuan: m.role === 'child' ? _fdr2ChildEduYuan(m, _fdrDay()) : 0,
        career: m.career || null,
        canChooseCareer: m.role === 'child' && age >= FDR2_PARAMS.adultAge && !m.career,
        eduPathOptions: m.role === 'child' ? FDR2_PARAMS.eduPaths.map(function (p) {
          return { id: p.id, name: p.name, monthlyYuan: p.monthlyYuan, desc: p.desc, current: p.id === m.eduPath, tooYoung: age < p.minAge };
        }) : [],
      };
    }),
    familyEvents: (life.familyEvents || []).slice(-10),
    successor: _fdr2SuccessorReadiness(life),
    circles: FDR2_PARAMS.circles.map(function (c) {
      return { id: c.id, name: c.name, relation: life.circles[c.id], desc: c.desc };
    }),
    socialEvents: (life.socialEvents || []).filter(function (e) { return e.status === 'pending'; }).map(function (e) {
      return _fdr2SocialEventView(life, e);
    }),
    health: {
      score: Math.round(life.health.score), stress: life.health.stress,
      routine: life.routine, privateDoctor: life.privateDoctor,
      lastCheckupDay: life.health.lastCheckupDay,
      illness: (life.health.illness && _fdrDay() <= life.health.illness.untilDay)
        ? { kind: life.health.illness.kind, name: life.health.illness.kind === 'hospital' ? '住院休养' : '身体小恙', untilDay: life.health.illness.untilDay, costYuan: life.health.illness.costYuan } : null,
      workCapacity: _fdr2WorkCapacity(life),
      checkupOptions: FDR2_PARAMS.checkups.map(function (c) { return { id: c.id, name: c.name, costYuan: c.costYuan, desc: c.desc }; }),
      doctorOptions: FDR2_PARAMS.privateDoctors.map(function (d) { return { id: d.id, name: d.name, monthlyYuan: d.monthlyYuan, desc: d.desc, current: d.id === life.privateDoctor }; }),
      routineOptions: FDR2_PARAMS.routines.map(function (r) { return { id: r.id, name: r.name, desc: r.desc, current: r.id === life.routine }; }),
    },
    reputation: _fdr2Reputation(life, v.st),
    /* v2.44：个人品牌 / 慈善公益 / 家族办公室（只读构造，不落键） */
    brand: _fdr2BrandView(life, v.st),
    charity: _fdr2CharityView(life),
    familyOffice: _fdr2FamilyOfficeView(v),
    qualityScore: _fdr2Quality(life, team),
    socialScore: _fdr2SocialScore(life, team),
    travelOptions: FDR2_PARAMS.travel.map(function (t) { return { id: t.id, name: t.name, costYuan: t.costYuan, energy: t.energy, desc: t.desc }; }),
    socialOptions: FDR2_PARAMS.social.map(function (t) { return { id: t.id, name: t.name, costYuan: t.costYuan, network: t.network, desc: t.desc }; }),
    hobbyOptions: FDR2_PARAMS.hobby.map(function (t) { return { id: t.id, name: t.name, costYuan: t.costYuan, energy: t.energy, network: t.network, desc: t.desc }; }),
    team: FDR2_PARAMS.teamRoles.map(function (role) {
      var m = team.members[role.id];
      return {
        roleId: role.id, roleName: role.name, desc: role.desc,
        salaryOptions: Object.keys(FDR2_PARAMS.teamTiers).map(function (t) { return { tier: t, tierName: FDR2_PARAMS.teamTiers[t], salaryYuan: role.salary[t] }; }),
        member: m ? { name: m.name, tier: m.tier, tierName: FDR2_PARAMS.teamTiers[m.tier], salaryYuan: _fdrY(m.salaryC), hireDay: m.hireDay } : null,
      };
    }),
    teamMonthlyYuan: _fdrY(_fdr2TeamMonthlyC(team)),
    teamScore: _fdr2TeamScore(team),
    monthlyParts: monthly.parts.map(function (p) { return { label: p.label, amountYuan: _fdrY(p.amountC) }; }),
    monthlyTotalYuan: _fdrY(monthly.totalC),
    will: legacy.will ? { spousePct: legacy.will.spousePct, childrenPct: legacy.will.childrenPct, charityPct: legacy.will.charityPct, day: legacy.will.day, revisions: legacy.will.revisions } : null,
    willFeeYuan: legacy.will ? FDR2_PARAMS.willReviseFeeYuan : FDR2_PARAMS.willFeeYuan,
    gifts: legacy.gifts.slice(-20).map(function (g) { return { day: g.day, year: g.year, to: g.to, amountYuan: _fdrY(g.amountC), taxYuan: _fdrY(g.taxC) }; }),
    giftExemptYearYuan: FDR2_PARAMS.giftExemptYearYuan,
    giftExemptLeftYuan: Math.max(0, FDR2_PARAMS.giftExemptYearYuan - _fdrY(giftUsedC)),
    giftTaxRate: FDR2_PARAMS.giftTaxRate,
    trust: legacy.trust ? {
      balanceYuan: _fdrY(legacy.trust.balanceC), setupDay: legacy.trust.setupDay,
      feeMonthlyYuan: _fdrY(_fdr2TrustFeeMonthlyC(legacy)),
      distributedYuan: _fdrY(legacy.trust.distributedC),
      divInYuan: _fdrY(legacy.trust.divInC || 0),
    } : null,
    /* 家族持股分红单独账（v2.38）：只读 capital 家族账户，不落键；
     * 设了信托时分红进信托，这里 accountYuan 为信托外家族账户余额。 */
    familyDiv: (function () {
      var cap = _fdrCapRead();
      var fam = cap && cap.accounts ? cap.accounts.family : null;
      return {
        accountYuan: _fdrY(fam && typeof fam.bankC === 'number' ? fam.bankC : 0),
        totalYuan: _fdrY(fam && typeof fam.divTotalC === 'number' ? fam.divTotalC : 0),
        trustInYuan: _fdrY(legacy.trust ? (legacy.trust.divInC || 0) : 0),
      };
    })(),
    trustSetupFeeYuan: FDR2_PARAMS.trustSetupFeeYuan,
    trustMinYuan: FDR2_PARAMS.trustMinYuan,
    founderPct: founderPct,
    familyPct: familyPct,
    combinedPct: Math.round((founderPct + familyPct) * 100) / 100,
    succession: _fdr2SuccessionView(v), // v2.60 只读构造，不落键
  };
}

/* ================= 一次性花费的统一口径 =================
 * 自愿花费：个人账户不够明确拒绝、零副作用（连键都不落）。
 * 先用只读数验够不够，够了才落键扣款。 */
function _fdr2RefuseIfShort(costC, whatTxt) {
  if (_fdrBankC() >= costC) return null;
  return { ok: false, reason: '个人账户余额不够' + whatTxt + '，还差 ' + _fdrMoneyTxt(_fdrY(costC - _fdrBankC())) + '；私人花费不能动公司的钱' };
}

/* ================= 私人生活动作 ================= */
function fdr2SetHousing(tierId) {
  var target = _fdr2InList(FDR2_PARAMS.housing, tierId);
  if (!target) return { ok: false, reason: '没有这个住宅档位' };
  var peek = _fdr2Peek();
  if (peek.life.housingTier === tierId) return { ok: false, reason: '家里现在就是' + target.name + '，不用换' };
  var cur = _fdr2InList(FDR2_PARAMS.housing, peek.life.housingTier);
  var upgrading = FDR2_PARAMS.housing.indexOf(target) > FDR2_PARAMS.housing.indexOf(cur);
  var costYuan = upgrading ? target.changeCostYuan : FDR2_PARAMS.housingDownCostYuan;
  var short = _fdr2RefuseIfShort(_fdrC(costYuan), '换到' + target.name);
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(costYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.life.housingTier = tierId;
  _fdrLedger(v.st, today, 'life', -_fdrC(costYuan), upgrading
    ? '家里换到' + target.name + '，差价和装修花了 ' + _fdrMoneyTxt(costYuan) + '，往后每月多花 ' + _fdrMoneyTxt(target.extraMonthlyYuan) + ' 打理。'
    : '家里搬回' + target.name + '，搬家花了 ' + _fdrMoneyTxt(costYuan) + '，往后每月的打理费也省下来了。');
  _fdrEmit();
  return { ok: true, housingTier: tierId, housingName: target.name, costYuan: costYuan, extraMonthlyYuan: target.extraMonthlyYuan, qualityScore: _fdr2Quality(v.life, v.team), note: '家里换成' + target.name + '了，花了 ' + _fdrMoneyTxt(costYuan) + ' 个人账户的钱' };
}
function fdr2SetFamily(opts) {
  opts = opts || {};
  var peek = _fdr2Peek();
  var next = { spouse: peek.life.family.spouse, children: peek.life.family.children, education: peek.life.family.education, medical: peek.life.family.medical };
  if (opts.education != null) {
    if (!_fdr2InList(FDR2_PARAMS.education, opts.education)) return { ok: false, reason: '没有这个教育档位' };
    next.education = opts.education;
  }
  if (opts.medical != null) {
    if (!_fdr2InList(FDR2_PARAMS.medical, opts.medical)) return { ok: false, reason: '没有这个医疗档位' };
    next.medical = opts.medical;
  }
  if (opts.children != null) {
    var n = Math.round(+opts.children);
    if (!isFinite(n) || n < 0 || n > 6) return { ok: false, reason: '孩子人数写得不对' };
    next.children = n;
  }
  if (opts.education === 'abroad') {
    var tooYoung = (peek.life.members || []).filter(function (m) { return m.role === 'child' && _fdr2MemberAge(m, _fdrDay()) < 12; });
    if (tooYoung.length) return { ok: false, reason: tooYoung[0].name + '才 ' + Math.floor(_fdr2MemberAge(tooYoung[0], _fdrDay())) + ' 岁，太小了不能送出国；想送大的去，单独给' + tooYoung[0].name + '之外的孩子安排' };
  }
  var v = _fdr2Ensure();
  v.life.family = next;
  /* 成员表跟着整家安排走：教育档落到每个孩子身上，孩子人数增减同步成员 */
  if (opts.education != null) {
    v.life.members.forEach(function (m) { if (m.role === 'child') m.eduPath = next.education; });
  }
  if (opts.children != null) {
    var kids = v.life.members.filter(function (m) { return m.role === 'child'; });
    if (kids.length > next.children) {
      var keep = {};
      kids.slice(0, next.children).forEach(function (m) { keep[m.id] = true; });
      v.life.members = v.life.members.filter(function (m) { return m.role !== 'child' || keep[m.id]; });
    } else {
      for (var i = kids.length; i < next.children; i++) {
        var s = FDR2_CHILD_SEED[i] || { name: '小宝', ability: 20, horizon: 10 };
        v.life.members.push({ id: 'child-' + (i + 1), name: s.name, role: 'child', ageAtAnchor: 0, anchorDay: _fdrDay(), ability: s.ability, horizon: s.horizon, eduPath: next.education, career: null });
      }
    }
  }
  var monthlyYuan = _fdrY(_fdr2FamilyMonthlyC(v.life));
  var edu = _fdr2InList(FDR2_PARAMS.education, next.education);
  var med = _fdr2InList(FDR2_PARAMS.medical, next.medical);
  _fdrLedger(v.st, _fdrDay(), 'family', 0, '家里安排调整了：孩子上' + edu.name + '、医疗走' + med.name + '，家庭每月开销变成 ' + _fdrMoneyTxt(monthlyYuan) + '，每月 1 日从个人账户扣。');
  _fdrEmit();
  return { ok: true, family: { spouse: next.spouse, children: next.children, education: next.education, medical: next.medical }, monthlyYuan: monthlyYuan, note: '家里安排好了，每月家庭开销 ' + _fdrMoneyTxt(monthlyYuan) };
}
function _fdr2SpendLife(list, id, kind, applyFn, notFoundTxt) {
  var item = _fdr2InList(list, id);
  if (!item) return { ok: false, reason: notFoundTxt };
  var short = _fdr2RefuseIfShort(_fdrC(item.costYuan), '去' + item.name);
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(item.costYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var extra = applyFn(v, item) || {};
  _fdrLedger(v.st, today, kind, -_fdrC(item.costYuan), extra.ledgerNote);
  _fdrEmit();
  var res = { ok: true, id: item.id, name: item.name, costYuan: item.costYuan, energy: v.life.energy, network: v.life.network, qualityScore: _fdr2Quality(v.life, v.team), socialScore: _fdr2SocialScore(v.life, v.team), note: extra.note };
  return res;
}
function fdr2Travel(id) {
  return _fdr2SpendLife(FDR2_PARAMS.travel, id, 'travel', function (v, item) {
    v.life.energy = Math.min(100, v.life.energy + item.energy);
    v.life.health.score = Math.min(100, v.life.health.score + 2);
    v.life.health.stress = Math.max(0, v.life.health.stress - 10);
    return {
      ledgerNote: '带家人去' + item.name + '，花了 ' + _fdrMoneyTxt(item.costYuan) + ' 个人账户的钱，回来整个人都松快了。',
      note: item.name + '回来，身心状态恢复到 ' + v.life.energy,
    };
  }, '没有这个旅行安排');
}
function _fdr2CircleAdd(life, circleId, delta) {
  if (!life.circles) life.circles = {};
  var cur = typeof life.circles[circleId] === 'number' ? life.circles[circleId] : 20;
  life.circles[circleId] = Math.max(0, Math.min(100, Math.round(cur + delta)));
  return life.circles[circleId];
}
function fdr2Social(id) {
  return _fdr2SpendLife(FDR2_PARAMS.social, id, 'social', function (v, item) {
    v.life.network = Math.min(FDR2_PARAMS.networkMax, v.life.network + item.network);
    if (item.id === 'gathering') _fdr2CircleAdd(v.life, 'business', 3);
    else if (item.id === 'club') { _fdr2CircleAdd(v.life, 'business', 5); _fdr2CircleAdd(v.life, 'culture', 2); }
    else if (item.id === 'gala') {
      _fdr2CircleAdd(v.life, 'culture', 4); _fdr2CircleAdd(v.life, 'official', 3);
      v.life.charityTotalC += _fdrC(30000); // 晚宴花销里有一半是实打实的捐款
    }
    return {
      ledgerNote: '去参加' + item.name + '，花了 ' + _fdrMoneyTxt(item.costYuan) + ' 个人账户的钱，圈子里又多了几个说得上话的人。',
      note: item.name + '去了，人脉涨到 ' + v.life.network,
    };
  }, '没有这个社交安排');
}
function fdr2Hobby(id) {
  return _fdr2SpendLife(FDR2_PARAMS.hobby, id, 'hobby', function (v, item) {
    v.life.energy = Math.min(100, v.life.energy + item.energy);
    v.life.network = Math.min(FDR2_PARAMS.networkMax, v.life.network + (item.network || 0));
    if (item.id === 'fitness') v.life.health.score = Math.min(100, v.life.health.score + 3);
    else if (item.id === 'golf') { v.life.health.score = Math.min(100, v.life.health.score + 1); _fdr2CircleAdd(v.life, 'business', 2); }
    else if (item.id === 'art') _fdr2CircleAdd(v.life, 'culture', 3);
    v.life.hobbyPoints = Math.min(30, v.life.hobbyPoints + 3);
    return {
      ledgerNote: '给自己安排了' + item.name + '，花了 ' + _fdrMoneyTxt(item.costYuan) + ' 个人账户的钱，日子过得有滋味些。',
      note: item.name + '安排上了，生活品质又好了一点',
    };
  }, '没有这个爱好安排');
}

/* ================= v2.41 家里人动作 ================= */
function _fdr2FindMember(life, memberId) {
  var found = null;
  (life.members || []).forEach(function (m) { if (m.id === memberId) found = m; });
  return found;
}
function fdr2SetEduPath(memberId, pathId) {
  var path = _fdr2InList(FDR2_PARAMS.eduPaths, pathId);
  if (!path) return { ok: false, reason: '没有这条读书的路' };
  var peek = _fdr2Peek();
  var probe = _fdr2FindMember(peek.life, memberId);
  if (!probe) return { ok: false, reason: '家里没有这个人' };
  if (probe.role !== 'child') return { ok: false, reason: '配偶的读书安排不用你操心了' };
  var age = _fdr2MemberAge(probe, _fdrDay());
  if (age < path.minAge) return { ok: false, reason: probe.name + '才 ' + Math.floor(age) + ' 岁，' + path.name + '要满 ' + path.minAge + ' 岁才行' };
  if (probe.career === 'company' || probe.career === 'independent') return { ok: false, reason: probe.name + '已经' + (probe.career === 'company' ? '在公司历练' : '自立') + '了，不再走读书这条路' };
  if (probe.eduPath === pathId) return { ok: false, reason: probe.name + '现在就是' + path.name };
  var v = _fdr2Ensure();
  var m = _fdr2FindMember(v.life, memberId);
  m.eduPath = pathId;
  var monthlyYuan = _fdrY(_fdr2FamilyMonthlyC(v.life));
  _fdrLedger(v.st, _fdrDay(), 'family', 0, '给' + m.name + '定下' + path.name + '，每月学费 ' + _fdrMoneyTxt(path.monthlyYuan) + ' 从个人账户出，家庭每月开销变成 ' + _fdrMoneyTxt(monthlyYuan) + '。');
  _fdrEmit();
  return { ok: true, memberId: memberId, name: m.name, eduPath: pathId, eduPathName: path.name, eduMonthlyYuan: _fdr2ChildEduYuan(m, _fdrDay()), familyMonthlyYuan: monthlyYuan, note: m.name + '去' + path.name + '了，每月学费 ' + _fdrMoneyTxt(path.monthlyYuan) };
}
function fdr2SetMemberCareer(memberId, career) {
  var names = { company: '进公司历练', independent: '自立门户', study: '继续深造' };
  if (!names[career]) return { ok: false, reason: '往后怎么走，先想清楚再定' };
  var peek = _fdr2Peek();
  var probe = _fdr2FindMember(peek.life, memberId);
  if (!probe || probe.role !== 'child') return { ok: false, reason: '家里没有这个孩子' };
  var age = _fdr2MemberAge(probe, _fdrDay());
  if (age < FDR2_PARAMS.adultAge) return { ok: false, reason: probe.name + '才 ' + Math.floor(age) + ' 岁，还没成年，先把书读好' };
  if (probe.career === career) return { ok: false, reason: probe.name + '已经是' + names[career] + '了' };
  var v = _fdr2Ensure();
  var m = _fdr2FindMember(v.life, memberId);
  m.career = career;
  var monthlyYuan = _fdrY(_fdr2FamilyMonthlyC(v.life));
  var note = career === 'company'
    ? m.name + '成年了，进公司从基层历练起，学费停了，家里每月还贴补生活费；本事长得快，往后接不接班看' + m.name + '自己。'
    : career === 'independent'
      ? m.name + '成年了，选择自立门户，往后不用家里贴补了，日子自己过。'
      : m.name + '成年了，继续深造读书，学费和生活费家里还出着。';
  v.life.familyEvents.push({ day: _fdrDay(), note: note });
  if (v.life.familyEvents.length > 30) v.life.familyEvents.splice(0, v.life.familyEvents.length - 30);
  _fdrLedger(v.st, _fdrDay(), 'family', 0, note + '家庭每月开销变成 ' + _fdrMoneyTxt(monthlyYuan) + '。');
  _fdrEmit();
  return { ok: true, memberId: memberId, name: m.name, career: career, familyMonthlyYuan: monthlyYuan, successor: _fdr2SuccessorReadiness(v.life), note: note };
}

/* ================= v2.41 圈层事件 =================
 * 每月至多一件待你拿主意的事：聚会、引荐、求助、冲突。花钱的选择只花个人
 * 账户的钱；引荐带来的是公司生意，收入进公司账。没人替你做主，不处置
 * 过了期限关系自然淡一点，不扣钱。 */
function _fdr2SocialEventView(life, e) {
  var circle = _fdr2InList(FDR2_PARAMS.circles, e.circleId);
  var circleName = circle ? circle.name : '圈子里';
  var titles = {
    gathering: circleName + '攒了个局',
    referral: circleName + '有人想引荐生意',
    help: circleName + '有人开口求助',
    conflict: '和' + circleName + '闹了点不愉快',
  };
  var descs = {
    gathering: '请你去坐坐，露个面、聊聊近况。去一趟花自己的钱，关系能热乎些；不去也没人怪你，就是慢慢生分。',
    referral: '有人想把一单团餐/加盟的生意介绍给行无疆，成不成看你接不接、也看你这些年的名声。接下是公司的生意，收入进公司账。',
    help: '对方家里/生意上遇上难处，开口向你借一笔周转。帮一把花自己的钱，情分和名声都记在心里；不帮也说得过去。',
    conflict: '一句话没说对付，场面有点僵。摆一桌赔个不是花点自己的钱，事情就过去了；硬顶回去，圈子里可都看着。',
  };
  var choices = {
    gathering: [
      { id: 'attend', label: '去坐坐', costYuan: e.amountYuan },
      { id: 'skip', label: '这回不去了', costYuan: 0 },
    ],
    referral: [
      { id: 'accept', label: '接下引荐，谈生意', costYuan: 0 },
      { id: 'decline', label: '婉拒了', costYuan: 0 },
    ],
    help: [
      { id: 'help', label: '帮一把', costYuan: e.amountYuan },
      { id: 'decline', label: '爱莫能助', costYuan: 0 },
    ],
    conflict: [
      { id: 'settle', label: '摆一桌，赔个不是', costYuan: e.amountYuan },
      { id: 'fight', label: '硬顶回去', costYuan: 0 },
      { id: 'ignore', label: '先晾着', costYuan: 0 },
    ],
  };
  return {
    id: e.id, day: e.day, circleId: e.circleId, circleName: circleName, kind: e.kind,
    title: titles[e.kind], desc: descs[e.kind], amountYuan: e.amountYuan,
    relation: life.circles[e.circleId], choices: choices[e.kind],
  };
}
function _fdr2GenSocialEvent(life, day) {
  var key = _fdrMonthKey(day);
  if (life.lastSocialKey === key) return null;
  life.lastSocialKey = key;
  if (life.socialEvents.some(function (e) { return e.status === 'pending'; })) return null;
  var kinds = ['gathering', 'referral', 'help', 'conflict'];
  var kind = kinds[_fdrHash('socialKind:' + key) % kinds.length];
  var circle = FDR2_PARAMS.circles[_fdrHash('socialCircle:' + key) % FDR2_PARAMS.circles.length];
  if (kind === 'referral' && (life.circles.business || 0) < 25) kind = 'gathering'; // 商界关系太淡，没人引荐
  if (kind === 'referral') circle = FDR2_PARAMS.circles[0];
  var amounts = { gathering: 6000, help: 30000, conflict: 10000, referral: 0 };
  var amountYuan = amounts[kind] + (_fdrHash('socialAmt:' + key) % 5) * (kind === 'help' ? 10000 : 2000);
  var ev = { id: 'soc-' + (++life.socialSeq), day: day, circleId: circle.id, kind: kind, amountYuan: kind === 'referral' ? 0 : amountYuan, status: 'pending', choice: null };
  life.socialEvents.push(ev);
  if (life.socialEvents.length > 30) life.socialEvents.splice(0, life.socialEvents.length - 30);
  return ev;
}
function fdr2ResolveSocialEvent(eventId, choiceId) {
  var peek = _fdr2Peek();
  var probe = null;
  peek.life.socialEvents.forEach(function (e) { if (e.id === eventId) probe = e; });
  if (!probe) return { ok: false, reason: '没有这件事' };
  if (probe.status !== 'pending') return { ok: false, reason: '这件事已经过去了' };
  var view = _fdr2SocialEventView(peek.life, probe);
  var choice = null;
  view.choices.forEach(function (c) { if (c.id === choiceId) choice = c; });
  if (!choice) return { ok: false, reason: '这个主意拿不了，换一个' };
  if (choice.costYuan > 0) {
    var short = _fdr2RefuseIfShort(_fdrC(choice.costYuan), '办这件事');
    if (short) return short;
  }
  var today = _fdrDay();
  var v = _fdr2Ensure();
  var ev = null;
  v.life.socialEvents.forEach(function (e) { if (e.id === eventId) ev = e; });
  var circle = _fdr2InList(FDR2_PARAMS.circles, ev.circleId);
  var result = { ok: true, eventId: eventId, kind: ev.kind, choice: choiceId, costYuan: choice.costYuan || 0, companyIncomeYuan: 0 };
  var ledgerNote = '', ledgerKind = 'social', ledgerC = 0;

  if (ev.kind === 'gathering' && choiceId === 'attend') {
    if (!_fdrBankAddC(-_fdrC(choice.costYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
    _fdr2CircleAdd(v.life, ev.circleId, 4);
    ledgerC = -_fdrC(choice.costYuan);
    ledgerNote = '去' + circle.name + '的局上坐了坐，花了 ' + _fdrMoneyTxt(choice.costYuan) + ' 个人账户的钱，关系热乎了不少。';
    result.note = '局上聊得投机，' + circle.name + '的关系热乎了';
  } else if (ev.kind === 'gathering') {
    _fdr2CircleAdd(v.life, ev.circleId, -2);
    ledgerNote = circle.name + '的局没去，关系淡了一点。';
    result.note = '没去，' + circle.name + '那边淡了一点';
  } else if (ev.kind === 'referral' && choiceId === 'accept') {
    /* 引荐的生意：按商界关系与你的名声折算，再看你今天使不使得上劲；
     * 收入是公司的，进公司账，不进个人账户。 */
    var rep = _fdr2Reputation(v.life, v.st);
    var base = 30000 + (v.life.circles.business || 0) * 800;
    var amountYuan = Math.round(base * rep.franchiseFactor * _fdr2WorkCapacity(v.life) / 100) * 100;
    var earned = false;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
        GAME.mut.money.earn(amountYuan, '圈层引荐的团餐/加盟生意');
        earned = true;
      }
    } catch (e) {}
    if (!earned) return { ok: false, reason: '这单生意现在接不下来，稍后再试' };
    _fdr2CircleAdd(v.life, 'business', 3);
    result.companyIncomeYuan = amountYuan;
    ledgerNote = '接下' + circle.name + '引荐的生意，公司入账 ' + _fdrMoneyTxt(amountYuan) + '（生意收入进公司账，没进个人账户）。';
    result.note = '引荐的生意谈成了，公司入账 ' + _fdrMoneyTxt(amountYuan);
  } else if (ev.kind === 'referral') {
    _fdr2CircleAdd(v.life, ev.circleId, -2);
    ledgerNote = '婉拒了' + circle.name + '引荐的生意，人家有点失望。';
    result.note = '婉拒了，关系淡了一点';
  } else if (ev.kind === 'help' && choiceId === 'help') {
    if (!_fdrBankAddC(-_fdrC(choice.costYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
    _fdr2CircleAdd(v.life, ev.circleId, 6);
    v.life.charityTotalC += _fdrC(Math.round(choice.costYuan / 2)); // 雪中送炭，名声记一半
    ledgerC = -_fdrC(choice.costYuan);
    ledgerNote = circle.name + '有人求助，帮了 ' + _fdrMoneyTxt(choice.costYuan) + ' 个人账户的钱，这份情分人家记下了。';
    result.note = '帮了一把，' + circle.name + '都念你的好';
  } else if (ev.kind === 'help') {
    _fdr2CircleAdd(v.life, ev.circleId, -3);
    ledgerNote = circle.name + '的求助没帮上，关系凉了一截。';
    result.note = '没帮上，关系凉了一截';
  } else if (ev.kind === 'conflict' && choiceId === 'settle') {
    if (!_fdrBankAddC(-_fdrC(choice.costYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
    _fdr2CircleAdd(v.life, ev.circleId, 2);
    ledgerC = -_fdrC(choice.costYuan);
    ledgerNote = '和' + circle.name + '闹了不愉快，摆一桌赔了不是，花了 ' + _fdrMoneyTxt(choice.costYuan) + ' 个人账户的钱，事情过去了。';
    result.note = '一桌酒把事情说开了';
  } else if (ev.kind === 'conflict' && choiceId === 'fight') {
    _fdr2CircleAdd(v.life, ev.circleId, -6);
    v.life.scandalPoints += 3;
    ledgerNote = '和' + circle.name + '当场顶了起来，圈子里都传开了，名声受了点影响。';
    result.note = '顶回去了，圈子里传得不太好听';
  } else { // conflict ignore
    _fdr2CircleAdd(v.life, ev.circleId, -3);
    v.life.scandalPoints += 1;
    ledgerNote = '和' + circle.name + '的不愉快先晾着，话越传越走样。';
    result.note = '晾着不管，话传得有点走样';
  }
  ev.status = 'done'; ev.choice = choiceId;
  result.relation = v.life.circles[ev.circleId];
  result.reputation = _fdr2Reputation(v.life, v.st).score;
  _fdrLedger(v.st, today, ledgerKind, ledgerC, ledgerNote);
  _fdrEmit();
  return result;
}

/* ================= v2.41 健康与慈善动作 ================= */
function fdr2HealthCheckup(packageId) {
  var pkg = _fdr2InList(FDR2_PARAMS.checkups, packageId);
  if (!pkg) return { ok: false, reason: '没有这个体检套餐' };
  var short = _fdr2RefuseIfShort(_fdrC(pkg.costYuan), '做' + pkg.name);
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(pkg.costYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.life.health.score = Math.min(100, v.life.health.score + pkg.health);
  v.life.health.lastCheckupDay = today;
  _fdrLedger(v.st, today, 'health', -_fdrC(pkg.costYuan), '做了' + pkg.name + '，花了 ' + _fdrMoneyTxt(pkg.costYuan) + ' 个人账户的钱，报告出来心里有数了。');
  _fdrEmit();
  return { ok: true, packageId: packageId, name: pkg.name, costYuan: pkg.costYuan, healthScore: Math.round(v.life.health.score), note: pkg.name + '做完了，身子骨 ' + Math.round(v.life.health.score) + ' 分' };
}
function fdr2SetPrivateDoctor(doctorId) {
  var doc = _fdr2InList(FDR2_PARAMS.privateDoctors, doctorId);
  if (!doc) return { ok: false, reason: '没有这个安排' };
  var peek = _fdr2Peek();
  if (peek.life.privateDoctor === doctorId) return { ok: false, reason: '现在就是' + doc.name };
  var v = _fdr2Ensure();
  v.life.privateDoctor = doctorId;
  _fdrLedger(v.st, _fdrDay(), 'health', 0, doc.monthlyYuan
    ? '请了' + doc.name + '，每月 ' + _fdrMoneyTxt(doc.monthlyYuan) + ' 从个人账户出，身子有人盯着了。'
    : '把私人医生停了，往后不舒服再去医院。');
  _fdrEmit();
  return { ok: true, privateDoctor: doctorId, name: doc.name, monthlyYuan: doc.monthlyYuan, note: doc.monthlyYuan ? doc.name + '请来了，每月 ' + _fdrMoneyTxt(doc.monthlyYuan) : '私人医生停了' };
}
function fdr2SetRoutine(routineId) {
  var r = _fdr2InList(FDR2_PARAMS.routines, routineId);
  if (!r) return { ok: false, reason: '没有这个作息' };
  var peek = _fdr2Peek();
  if (peek.life.routine === routineId) return { ok: false, reason: '现在就是' + r.name };
  var v = _fdr2Ensure();
  v.life.routine = routineId;
  _fdrLedger(v.st, _fdrDay(), 'health', 0, '作息改成' + r.name + '：' + r.desc);
  _fdrEmit();
  return { ok: true, routine: routineId, name: r.name, workCapacity: _fdr2WorkCapacity(v.life), note: '作息改成' + r.name + '了' };
}
/* 个人捐赠的税务抵扣（个人口径）：每年可抵扣额不超过年工资收入的
 * 30%；省下的税按工资的边际税率估，次年 3 月汇算时退回个人账户。
 * 这里只记账不退钱，退钱在 fdr2Tick 的 3 月汇算里真到账。 */
function _fdr2MarginalTaxRate() {
  try {
    if (typeof capSalaryTaxC === 'function') {
      var salaryC = _fdrSalaryMonthlyC();
      var stepC = _fdrC(1000);
      if (salaryC > stepC) {
        var rate = (capSalaryTaxC(salaryC) - capSalaryTaxC(salaryC - stepC)) / stepC;
        if (isFinite(rate) && rate >= 0 && rate <= 0.45) return rate;
      }
    }
  } catch (e) {}
  return 0.20;
}
function _fdr2RecordDonation(v, day, amountC, projectId) {
  var year = _fdrDate(day).getFullYear();
  var capC = Math.round(_fdrSalaryMonthlyC() * 12 * FDR2_PARAMS.charityDeductCapPctOfSalary);
  var usedC = 0;
  v.life.charity.donations.forEach(function (d) { if (d.year === year) usedC += d.deductibleC; });
  var deductibleC = Math.max(0, Math.min(amountC, capC - usedC));
  var refundC = Math.round(deductibleC * _fdr2MarginalTaxRate());
  var rec = { day: day, year: year, amountC: amountC, deductibleC: deductibleC, refundC: refundC, refunded: false, projectId: projectId || null };
  v.life.charity.donations.push(rec);
  if (v.life.charity.donations.length > 200) v.life.charity.donations.splice(0, v.life.charity.donations.length - 200);
  return rec;
}
function fdr2Donate(amountYuan, opts) {
  opts = opts || {};
  amountYuan = Math.round(+amountYuan || 0);
  if (!(amountYuan > 0)) return { ok: false, reason: '要捐多少，先写清楚' };
  var project = opts.projectId ? _fdr2InList(FDR2_PARAMS.charityProjects, opts.projectId) : null;
  if (opts.projectId && !project) return { ok: false, reason: '没有这个公益项目' };
  var short = _fdr2RefuseIfShort(_fdrC(amountYuan), '捐这笔钱');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(amountYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.life.charityTotalC += _fdrC(amountYuan);
  var rec = _fdr2RecordDonation(v, today, _fdrC(amountYuan), project ? project.id : null);
  if (project && v.life.charity.projects[project.id]) {
    v.life.charity.projects[project.id].totalInC += _fdrC(amountYuan);
  }
  _fdr2CircleAdd(v.life, 'culture', Math.min(4, Math.round(amountYuan / 50000)));
  v.life.brand.image = Math.min(100, Math.round((v.life.brand.image + Math.min(2, amountYuan / 100000)) * 10) / 10);
  var rep = _fdr2Reputation(v.life, v.st);
  _fdrLedger(v.st, today, 'charity', -_fdrC(amountYuan), '以个人名义捐了 ' + _fdrMoneyTxt(amountYuan) + (project ? '给' + project.name : '做慈善') +
    '，从个人账户出。' + (rec.deductibleC > 0
      ? '其中 ' + _fdrMoneyTxt(_fdrY(rec.deductibleC)) + ' 能在个人所得税里抵扣，省下的约 ' + _fdrMoneyTxt(_fdrY(rec.refundC)) + ' 明年 3 月汇算时退回个人账户。'
      : '今年能抵扣的额度已经用满，这笔就纯粹是心意了。'));
  _fdrEmit();
  return {
    ok: true, amountYuan: amountYuan, charityTotalYuan: _fdrY(v.life.charityTotalC), reputation: rep.score,
    imageScore: v.life.brand.image, deductibleYuan: _fdrY(rec.deductibleC), refundYuan: _fdrY(rec.refundC),
    projectId: project ? project.id : null,
    note: '捐了 ' + _fdrMoneyTxt(amountYuan) + '，外面提起你都竖大拇指' +
      (rec.refundC > 0 ? '；明年 3 月汇算约退税 ' + _fdrMoneyTxt(_fdrY(rec.refundC)) : ''),
  };
}

/* ================= v2.44 个人品牌动作 ================= */
function fdr2BrandActivity(activityId) {
  var act = _fdr2InList(FDR2_PARAMS.brandActivities, activityId);
  if (!act) return { ok: false, reason: '没有这个安排' };
  var peek = _fdr2Peek();
  if (peek.life.brand.crisis) return { ok: false, reason: '外面正议论着那件事，先把话说清再露面' };
  var today = _fdrDay();
  var last = peek.life.brand.lastActivity[activityId];
  if (typeof last === 'number' && today - last < act.cooldownDays) {
    return { ok: false, reason: act.name + '刚做过不久，再等 ' + (act.cooldownDays - (today - last)) + ' 天，露面太勤反而招人烦' };
  }
  var short = _fdr2RefuseIfShort(_fdrC(act.costYuan), '去' + act.name);
  if (short) return short;
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(act.costYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var brand = v.life.brand;
  brand.lastActivity[activityId] = today;
  /* 形象越高，同样露面涨得越慢；粉丝越多，翻车传得越广 */
  var gain = act.image * (brand.image >= 80 ? 0.4 : (brand.image >= 65 ? 0.7 : 1));
  brand.image = Math.min(100, Math.round((brand.image + gain) * 10) / 10);
  brand.followers += act.followers;
  if (activityId === 'interview') _fdr2CircleAdd(v.life, 'culture', 2);
  if (activityId === 'speech') _fdr2CircleAdd(v.life, 'business', 2);
  var feeNetYuan = 0, feeTaxYuan = 0;
  if (activityId === 'speech') {
    var feeGrossYuan = FDR2_PARAMS.brandSpeechFeeBaseYuan + Math.round(brand.image) * FDR2_PARAMS.brandSpeechFeePerImageYuan;
    feeTaxYuan = Math.round(feeGrossYuan * FDR2_PARAMS.brandSpeechTaxRate);
    feeNetYuan = feeGrossYuan - feeTaxYuan;
    _fdrBankAddC(_fdrC(feeNetYuan));
    _fdrTax(v.st, today, _fdrC(feeTaxYuan), 'speech');
  }
  /* 翻车：确定性判定，粉丝越多、形象越高，盯着的人越多 */
  var crisisPct = act.crisisPct + (brand.followers >= 100000 ? 4 : 0) + (brand.image >= 80 ? 4 : 0);
  var roll = _fdrHash('brandCrisis:' + activityId + ':' + today + ':' + brand.followers) % 100;
  var crisis = null;
  if (roll < crisisPct) {
    brand.image = Math.max(0, Math.round((brand.image - FDR2_PARAMS.brandCrisisImageHit) * 10) / 10);
    brand.crisis = {
      day: today, kind: activityId,
      note: activityId === 'live' ? '直播里一句话被截出来传开了，外面议论纷纷'
        : (activityId === 'speech' ? '演讲里一句话被断章取义，外面议论纷纷' : '专访里一句话被放大了，外面议论纷纷'),
    };
    brand.crisisCount += 1;
    crisis = { day: today, kind: activityId, note: brand.crisis.note };
  }
  var rep = _fdr2Reputation(v.life, v.st);
  _fdrLedger(v.st, today, 'brand', _fdrC(feeNetYuan - act.costYuan),
    act.name + '花了 ' + _fdrMoneyTxt(act.costYuan) + ' 个人账户的钱' +
    (feeNetYuan ? '，出场费到账 ' + _fdrMoneyTxt(feeNetYuan) + '（已代扣个税 ' + _fdrMoneyTxt(feeTaxYuan) + '）' : '') +
    '，关注你的人多了约 ' + act.followers.toLocaleString('zh-CN') + '。' +
    (crisis ? '可惜一句话被传开了，外面的话不太好听，得赶紧把话说清。' : '外面提起你，印象又好了一截。'));
  _fdrEmit();
  return {
    ok: true, activityId: activityId, name: act.name, costYuan: act.costYuan,
    feeNetYuan: feeNetYuan, feeTaxYuan: feeTaxYuan,
    imageScore: brand.image, followers: brand.followers, crisis: crisis,
    reputation: rep.score, franchiseFactor: rep.franchiseFactor, financingBp: rep.financingBp,
    note: crisis ? brand.crisis.note + '，形象分掉到 ' + brand.image
      : act.name + '做完了，形象分 ' + brand.image + '，关注你的人约 ' + brand.followers.toLocaleString('zh-CN'),
  };
}
function fdr2SetBrandAccount(tierId) {
  var acc = _fdr2InList(FDR2_PARAMS.brandAccounts, tierId);
  if (!acc) return { ok: false, reason: '没有这个安排' };
  var peek = _fdr2Peek();
  if (peek.life.brand.accountTier === tierId) return { ok: false, reason: '现在就是' + acc.name };
  var upgrading = FDR2_PARAMS.brandAccounts.indexOf(acc) > FDR2_PARAMS.brandAccounts.indexOf(_fdr2InList(FDR2_PARAMS.brandAccounts, peek.life.brand.accountTier));
  var feeYuan = upgrading ? acc.openFeeYuan : 0;
  if (feeYuan > 0) {
    var short = _fdr2RefuseIfShort(_fdrC(feeYuan), '把账号做起来');
    if (short) return short;
  }
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (feeYuan > 0 && !_fdrBankAddC(-_fdrC(feeYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.life.brand.accountTier = tierId;
  _fdrLedger(v.st, today, 'brand', -_fdrC(feeYuan), acc.monthlyYuan
    ? '个人账号改成' + acc.name + (feeYuan ? '，先花了 ' + _fdrMoneyTxt(feeYuan) + ' 把摊子支起来' : '') + '，往后每月 ' + _fdrMoneyTxt(acc.monthlyYuan) + ' 从个人账户出。'
    : '个人账号停了，不再露脸，往后每月也不用再花这份钱。');
  _fdrEmit();
  return { ok: true, accountTier: tierId, name: acc.name, feeYuan: feeYuan, monthlyYuan: acc.monthlyYuan, note: acc.monthlyYuan ? acc.name + '安排上了，每月 ' + _fdrMoneyTxt(acc.monthlyYuan) : '账号停了，日子清净些' };
}
function fdr2RepairBrand(repairId) {
  var repair = _fdr2InList(FDR2_PARAMS.brandRepair, repairId);
  if (!repair) return { ok: false, reason: '没有这个法子' };
  var peek = _fdr2Peek();
  if (!peek.life.brand.crisis) return { ok: false, reason: '眼下没什么要收拾的，外面风平浪静' };
  var short = _fdr2RefuseIfShort(_fdrC(repair.costYuan), '把这件事收拾好');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(repair.costYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var brand = v.life.brand;
  brand.image = Math.min(100, Math.round((brand.image + repair.imageBack) * 10) / 10);
  brand.crisis = null;
  brand.repairCount += 1;
  _fdr2CircleAdd(v.life, 'culture', 1);
  var rep = _fdr2Reputation(v.life, v.st);
  _fdrLedger(v.st, today, 'brand', -_fdrC(repair.costYuan), repair.name + '花了 ' + _fdrMoneyTxt(repair.costYuan) + ' 个人账户的钱，话说清了，外面的议论慢慢平了。');
  _fdrEmit();
  return { ok: true, repairId: repairId, name: repair.name, costYuan: repair.costYuan, imageScore: brand.image, reputation: rep.score, note: repair.name + '做完了，形象分回到 ' + brand.image };
}

/* ================= v2.44 公益项目动作 ================= */
function fdr2StartCharityProject(projectId) {
  var proj = _fdr2InList(FDR2_PARAMS.charityProjects, projectId);
  if (!proj) return { ok: false, reason: '没有这个公益项目' };
  var peek = _fdr2Peek();
  var existing = peek.life.charity.projects[projectId];
  if (existing && existing.active) return { ok: false, reason: proj.name + '已经在办了，每月贴补 ' + _fdrMoneyTxt(proj.monthlyYuan) };
  var short = _fdr2RefuseIfShort(_fdrC(proj.setupYuan), '把' + proj.name + '办起来');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(proj.setupYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var prev = v.life.charity.projects[projectId];
  v.life.charity.projects[projectId] = {
    active: true, setupDay: today,
    months: prev ? prev.months : 0, helped: prev ? prev.helped : 0,
    totalInC: (prev ? prev.totalInC : 0) + _fdrC(proj.setupYuan),
  };
  v.life.charityTotalC += _fdrC(proj.setupYuan);
  var rec = _fdr2RecordDonation(v, today, _fdrC(proj.setupYuan), projectId);
  v.life.brand.image = Math.min(100, Math.round((v.life.brand.image + 2) * 10) / 10);
  _fdr2CircleAdd(v.life, 'culture', 2);
  var rep = _fdr2Reputation(v.life, v.st);
  _fdrLedger(v.st, today, 'charity', -_fdrC(proj.setupYuan), '把' + proj.name + '办起来了，先花了 ' + _fdrMoneyTxt(proj.setupYuan) + ' 个人账户的钱，往后每月还要贴 ' + _fdrMoneyTxt(proj.monthlyYuan) + '。' +
    (rec.refundC > 0 ? '这笔能在个人所得税里抵扣，省下的约 ' + _fdrMoneyTxt(_fdrY(rec.refundC)) + ' 明年 3 月汇算退回。' : ''));
  _fdrEmit();
  return {
    ok: true, projectId: projectId, name: proj.name, setupYuan: proj.setupYuan, monthlyYuan: proj.monthlyYuan,
    deductibleYuan: _fdrY(rec.deductibleC), refundYuan: _fdrY(rec.refundC),
    imageScore: v.life.brand.image, reputation: rep.score,
    note: proj.name + '办起来了，每月贴补 ' + _fdrMoneyTxt(proj.monthlyYuan) + '，都是你个人账户的钱',
  };
}
function fdr2StopCharityProject(projectId) {
  var proj = _fdr2InList(FDR2_PARAMS.charityProjects, projectId);
  if (!proj) return { ok: false, reason: '没有这个公益项目' };
  var peek = _fdr2Peek();
  var existing = peek.life.charity.projects[projectId];
  if (!existing || !existing.active) return { ok: false, reason: proj.name + '本来就没在办' };
  var today = _fdrDay();
  var v = _fdr2Ensure();
  v.life.charity.projects[projectId].active = false;
  v.life.brand.image = Math.max(0, Math.round((v.life.brand.image - 1) * 10) / 10);
  _fdrLedger(v.st, today, 'charity', 0, '把' + proj.name + '停了，往后每月不用再贴 ' + _fdrMoneyTxt(proj.monthlyYuan) + '。帮过的人还记着这份好，就是难免有人念叨。');
  _fdrEmit();
  return { ok: true, projectId: projectId, name: proj.name, monthlySavedYuan: proj.monthlyYuan, imageScore: v.life.brand.image, note: proj.name + '停了，每月少贴 ' + _fdrMoneyTxt(proj.monthlyYuan) };
}

/* ================= v2.44 家族办公室动作 ================= */
function fdr2SetupFamilyOffice(tierId) {
  var tier = _fdr2InList(FDR2_PARAMS.familyOfficeTiers, tierId);
  if (!tier) return { ok: false, reason: '没有这个安排' };
  var peek = _fdr2Peek();
  var cur = _fdr2InList(FDR2_PARAMS.familyOfficeTiers, peek.legacy.familyOffice.tier);
  if (cur && cur.id === tierId) return { ok: false, reason: '家族办公室现在就是' + tier.name };
  if (cur && FDR2_PARAMS.familyOfficeTiers.indexOf(tier) < FDR2_PARAMS.familyOfficeTiers.indexOf(cur)) {
    return { ok: false, reason: '班子已经搭起来了，往小了缩不划算；真要省钱，先把家族宪章里的规矩改一改' };
  }
  var feeYuan = cur ? Math.max(0, tier.setupYuan - cur.setupYuan) : tier.setupYuan;
  var short = _fdr2RefuseIfShort(_fdrC(feeYuan), '把家族办公室办起来');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (feeYuan > 0 && !_fdrBankAddC(-_fdrC(feeYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.legacy.familyOffice.tier = tierId;
  if (!v.legacy.familyOffice.setupDay) v.legacy.familyOffice.setupDay = today;
  _fdrLedger(v.st, today, 'family-office', -_fdrC(feeYuan), (cur ? '家族办公室扩成' : '家族办公室办起来了：') + tier.name + '，先花了 ' + _fdrMoneyTxt(feeYuan) + ' 个人账户的钱，往后每月管理费 ' + _fdrMoneyTxt(_fdrY(_fdr2FamilyOfficeMonthlyC(v.legacy))) + '。家里几本账从此一处看全。');
  _fdrEmit();
  return { ok: true, tier: tierId, name: tier.name, feeYuan: feeYuan, monthlyYuan: _fdrY(_fdr2FamilyOfficeMonthlyC(v.legacy)), note: tier.name + '办起来了，每月管理费 ' + _fdrMoneyTxt(_fdrY(_fdr2FamilyOfficeMonthlyC(v.legacy))) };
}
function fdr2AssignFamilyRole(memberId, roleId) {
  var role = roleId ? _fdr2InList(FDR2_PARAMS.familyRoles, roleId) : null;
  if (roleId && !role) return { ok: false, reason: '没有这个分工' };
  var peek = _fdr2Peek();
  if (!peek.legacy.familyOffice.tier) return { ok: false, reason: '家族办公室还没办起来，先把班子搭起来再分工' };
  var member = _fdr2FindMember(peek.life, memberId);
  if (!member) return { ok: false, reason: '家里没有这个人' };
  var age = _fdr2MemberAge(member, _fdrDay());
  if (role && age < FDR2_PARAMS.adultAge && roleId !== 'observer' && roleId !== 'successor') {
    return { ok: false, reason: member.name + '才 ' + Math.floor(age) + ' 岁，还担不了' + role.name + '，先观察学习' };
  }
  var v = _fdr2Ensure();
  if (role) v.legacy.familyOffice.roles[memberId] = roleId;
  else delete v.legacy.familyOffice.roles[memberId];
  _fdrLedger(v.st, _fdrDay(), 'family-office', 0, role
    ? '家里分工定下了：' + member.name + '管' + role.name + '。' + (memberId === 'spouse' && roleId === 'finance' ? '自家人盯账，家族办公室每月管理费省了一成。' : '')
    : member.name + '在家族办公室的分工撤了。');
  _fdrEmit();
  return {
    ok: true, memberId: memberId, name: member.name, role: roleId || null, roleName: role ? role.name : null,
    monthlyYuan: _fdrY(_fdr2FamilyOfficeMonthlyC(v.legacy)),
    note: role ? member.name + '管' + role.name + '了' : member.name + '的分工撤了',
  };
}
function fdr2SetFamilyCharter(opts) {
  opts = opts || {};
  var peek = _fdr2Peek();
  if (!peek.legacy.familyOffice.tier) return { ok: false, reason: '家族办公室还没办起来，宪章没地方落' };
  var cur = peek.legacy.familyOffice.charter || { reservePct: 0, successorId: null, charityAnnualYuan: 0 };
  var reservePct = opts.reservePct != null ? Math.round((+opts.reservePct || 0) * 10) / 10 : cur.reservePct;
  if (!(reservePct >= 0 && reservePct <= 50)) return { ok: false, reason: '每年留存的比例要在 0 到 50 之间' };
  var charityAnnualYuan = opts.charityAnnualYuan != null ? Math.round(+opts.charityAnnualYuan || 0) : cur.charityAnnualYuan;
  if (!(charityAnnualYuan >= 0)) return { ok: false, reason: '每年公益的钱不能是负数' };
  var successorId = opts.successorId !== undefined ? opts.successorId : cur.successorId;
  var successor = null;
  if (successorId) {
    successor = _fdr2FindMember(peek.life, successorId);
    if (!successor) return { ok: false, reason: '家里没有这个人，接班人选写错了' };
    if (successor.role !== 'child') return { ok: false, reason: '接班人选要从孩子里挑' };
  }
  var revising = !!peek.legacy.familyOffice.charter;
  var feeYuan = revising ? FDR2_PARAMS.familyCharterReviseFeeYuan : FDR2_PARAMS.familyCharterFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(feeYuan), '请律师把家族宪章写下来');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(feeYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.legacy.familyOffice.charter = {
    reservePct: reservePct, successorId: successorId || null,
    charityAnnualYuan: charityAnnualYuan, day: today,
    revisions: revising ? (peek.legacy.familyOffice.charter.revisions || 0) + 1 : 0,
  };
  if (successorId) v.legacy.familyOffice.roles[successorId] = 'successor';
  _fdrLedger(v.st, today, 'family-office', -_fdrC(feeYuan), '家族宪章' + (revising ? '改好了' : '立下了') + '：每年从个人收入里留存 ' + reservePct + '% 进家族储备' +
    (charityAnnualYuan ? '、每年拿 ' + _fdrMoneyTxt(charityAnnualYuan) + ' 做公益' : '') +
    (successor ? '、接班人选先定' + successor.name : '') +
    '，律师费 ' + _fdrMoneyTxt(feeYuan) + ' 从个人账户出。每年 1 月照规矩划钱，不动公司现金。');
  _fdrEmit();
  return {
    ok: true, reservePct: reservePct, successorId: successorId || null,
    successorName: successor ? successor.name : null, charityAnnualYuan: charityAnnualYuan,
    feeYuan: feeYuan, revising: revising,
    note: '家族宪章' + (revising ? '改好了' : '立下了') + '，每年 1 月照规矩办',
  };
}

/* ================= 私人团队动作 ================= */
function fdr2HireTeam(roleId, tier) {
  var role = _fdr2InList(FDR2_PARAMS.teamRoles, roleId);
  if (!role) return { ok: false, reason: '没有这个岗位' };
  tier = FDR2_PARAMS.teamTiers[tier] ? tier : 'normal';
  var peek = _fdr2Peek();
  if (peek.team.members[roleId]) return { ok: false, reason: role.name + '已经有人了（' + peek.team.members[roleId].name + '），想换人先把现在的辞了' };
  var salaryYuan = role.salary[tier];
  var feeYuan = salaryYuan * FDR2_PARAMS.hireFeeMonths;
  var short = _fdr2RefuseIfShort(_fdrC(feeYuan), '请' + role.name);
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(feeYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var name = FDR2_TEAM_NAMES[_fdrHash(roleId + ':' + today + ':' + tier) % FDR2_TEAM_NAMES.length];
  v.team.members[roleId] = { name: name, tier: tier, salaryC: _fdrC(salaryYuan), hireDay: today };
  _fdrLedger(v.st, today, 'team', -_fdrC(feeYuan), '请了' + FDR2_PARAMS.teamTiers[tier] + role.name + name + '，中介费 ' + _fdrMoneyTxt(feeYuan) + '，往后每月工资 ' + _fdrMoneyTxt(salaryYuan) + ' 从个人账户出。');
  _fdrEmit();
  return { ok: true, roleId: roleId, roleName: role.name, memberName: name, tier: tier, tierName: FDR2_PARAMS.teamTiers[tier], salaryYuan: salaryYuan, feeYuan: feeYuan, teamMonthlyYuan: _fdrY(_fdr2TeamMonthlyC(v.team)), note: FDR2_PARAMS.teamTiers[tier] + role.name + name + '请来了，每月工资 ' + _fdrMoneyTxt(salaryYuan) };
}
function fdr2FireTeam(roleId) {
  var role = _fdr2InList(FDR2_PARAMS.teamRoles, roleId);
  if (!role) return { ok: false, reason: '没有这个岗位' };
  var peek = _fdr2Peek();
  var member = peek.team.members[roleId];
  if (!member) return { ok: false, reason: role.name + '这个位置本来就没人' };
  var today = _fdrDay();
  var months = (today - member.hireDay >= 365) ? FDR2_PARAMS.fireCompLongMonths : FDR2_PARAMS.fireCompMonths;
  var compC = member.salaryC * months;
  var v = _fdr2Ensure();
  var gone = v.team.members[roleId];
  delete v.team.members[roleId];
  /* 补偿金是欠人的钱：个人账户不够记消费贷，绝不拖欠、绝不动公司现金 */
  var pay = _fdrPayPersonal(v.st, today, compC, '辞退' + role.name + '的补偿金');
  _fdrLedger(v.st, today, 'team', -compC, '把' + role.name + gone.name + '辞了，补偿金 ' + _fdrMoneyTxt(_fdrY(compC)) + ' 从个人账户出' + (pay.borrowedC ? '（不够的部分记了消费贷）' : '') + '，往后每月少付 ' + _fdrMoneyTxt(_fdrY(gone.salaryC)) + ' 工资。');
  try { if (typeof histRecord === 'function') histRecord('裁员', '辞退私人团队' + role.name + gone.name, '补偿金 ' + _fdrMoneyTxt(_fdrY(compC)) + ' 从个人账户出，往后每月少付 ' + _fdrMoneyTxt(_fdrY(gone.salaryC)) + ' 工资', -_fdrY(compC)); } catch (e) {}
  _fdrEmit();
  return { ok: true, roleId: roleId, roleName: role.name, memberName: gone.name, compYuan: _fdrY(compC), borrowedYuan: _fdrY(pay.borrowedC), teamMonthlyYuan: _fdrY(_fdr2TeamMonthlyC(v.team)), note: role.name + gone.name + '辞了，补偿金 ' + _fdrMoneyTxt(_fdrY(compC)) + ' 已付清' };
}

/* ================= 财富传承动作 ================= */
function fdr2SetWill(spousePct, childrenPct, charityPct) {
  var sp = Math.round((+spousePct || 0) * 10) / 10;
  var ch = Math.round((+childrenPct || 0) * 10) / 10;
  var ca = Math.round((+charityPct || 0) * 10) / 10;
  if (sp < 0 || ch < 0 || ca < 0) return { ok: false, reason: '比例不能是负数' };
  if (Math.abs(sp + ch + ca - 100) > 0.01) {
    return { ok: false, reason: '配偶、子女、慈善三份加起来是 ' + (Math.round((sp + ch + ca) * 10) / 10) + '%，要正好 100% 律师才肯落笔' };
  }
  var peek = _fdr2Peek();
  var revising = !!peek.legacy.will;
  var feeYuan = revising ? FDR2_PARAMS.willReviseFeeYuan : FDR2_PARAMS.willFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(feeYuan), '请律师立遗嘱');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(feeYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.legacy.will = { spousePct: sp, childrenPct: ch, charityPct: ca, day: today, revisions: revising ? (peek.legacy.will.revisions || 0) + 1 : 0 };
  _fdrLedger(v.st, today, 'will', -_fdrC(feeYuan), (revising ? '把遗嘱改了' : '立了遗嘱') + '：配偶 ' + sp + '%、子女 ' + ch + '%、慈善 ' + ca + '%，律师费 ' + _fdrMoneyTxt(feeYuan) + ' 从个人账户出，身后事安排明白了。');
  _fdrEmit();
  return { ok: true, will: { spousePct: sp, childrenPct: ch, charityPct: ca }, feeYuan: feeYuan, revising: revising, note: '遗嘱' + (revising ? '改好了' : '立好了') + '：配偶 ' + sp + '%、子女 ' + ch + '%、慈善 ' + ca + '%' };
}
function fdr2Gift(to, amountYuan) {
  to = (to === 'parents') ? '父母' : (to === 'children' ? '子女' : String(to || '子女'));
  if (['子女', '父母'].indexOf(to) < 0) return { ok: false, reason: '赠与只能给子女或父母' };
  amountYuan = Math.round(+amountYuan || 0);
  if (!(amountYuan > 0)) return { ok: false, reason: '要赠与多少钱，先写清楚' };
  var today = _fdrDay();
  var year = _fdrDate(today).getFullYear();
  var peek = _fdr2Peek();
  var usedC = 0;
  peek.legacy.gifts.forEach(function (g) { if (g.year === year) usedC += g.amountC; });
  var exemptLeftC = Math.max(0, _fdrC(FDR2_PARAMS.giftExemptYearYuan) - usedC);
  var amountC = _fdrC(amountYuan);
  var taxableC = Math.max(0, amountC - exemptLeftC);
  var taxC = Math.round(taxableC * FDR2_PARAMS.giftTaxRate);
  var totalC = amountC + taxC;
  var short = _fdr2RefuseIfShort(totalC, '赠与' + to);
  if (short) return short;
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-totalC)) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.legacy.gifts.push({ day: today, year: year, to: to, amountC: amountC, taxC: taxC });
  _fdrTax(v.st, today, taxC, 'gift');
  _fdrLedger(v.st, today, 'gift', -totalC, '赠与' + to + ' ' + _fdrMoneyTxt(amountYuan) +
    (taxC > 0
      ? '，今年免税额度只剩 ' + _fdrMoneyTxt(_fdrY(exemptLeftC)) + '，超出的 ' + _fdrMoneyTxt(_fdrY(taxableC)) + ' 按 3% 缴税 ' + _fdrMoneyTxt(_fdrY(taxC)) + '，都从个人账户出。'
      : '，在今年 ' + _fdrMoneyTxt(FDR2_PARAMS.giftExemptYearYuan) + ' 免税额度内，不用缴税。'));
  _fdrEmit();
  return { ok: true, to: to, amountYuan: amountYuan, taxYuan: _fdrY(taxC), exemptLeftYuan: Math.max(0, _fdrY(exemptLeftC - amountC)), note: '赠与' + to + ' ' + _fdrMoneyTxt(amountYuan) + (taxC > 0 ? '，缴税 ' + _fdrMoneyTxt(_fdrY(taxC)) : '，免税额度内不用缴税') };
}
function fdr2SetupTrust(amountYuan) {
  amountYuan = Math.round(+amountYuan || 0);
  var peek = _fdr2Peek();
  if (peek.legacy.trust) return { ok: false, reason: '家族信托已经设立了，里面有 ' + _fdrMoneyTxt(_fdrY(peek.legacy.trust.balanceC)) + ' 受保护着' };
  if (amountYuan < FDR2_PARAMS.trustMinYuan) return { ok: false, reason: '设立家族信托至少划入 ' + _fdrMoneyTxt(FDR2_PARAMS.trustMinYuan) };
  var totalYuan = amountYuan + FDR2_PARAMS.trustSetupFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(totalYuan), '设立家族信托');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(totalYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.legacy.trust = { balanceC: _fdrC(amountYuan), setupDay: today, lastDistDay: null, distributedC: 0 };
  _fdrLedger(v.st, today, 'trust', -_fdrC(totalYuan), '设立家族信托：从个人账户划入 ' + _fdrMoneyTxt(amountYuan) + '、设立费 ' + _fdrMoneyTxt(FDR2_PARAMS.trustSetupFeeYuan) + '。这笔钱从此受保护，不能随意取回，每年按余额 4% 分给家人。');
  _fdrEmit();
  return { ok: true, balanceYuan: amountYuan, setupFeeYuan: FDR2_PARAMS.trustSetupFeeYuan, feeMonthlyYuan: _fdrY(_fdr2TrustFeeMonthlyC(v.legacy)), note: '家族信托设立好了，' + _fdrMoneyTxt(amountYuan) + ' 受保护着，每年分给家人' };
}
function fdr2TrustWithdraw(amountYuan) {
  var peek = _fdr2Peek();
  if (!peek.legacy.trust) return { ok: false, reason: '还没设立家族信托' };
  return { ok: false, reason: '信托里的钱受保护，不能随意取回——每年会按余额 4% 分给家人，这正是它护得住家人的原因' };
}
/* v2.51 重大事项先过董事会：股权转到家族名下也是股权变动，执行前
 * 只读核对、成功后销账。没立董事会一律放行零变化；治理域未拼入
 * 同样放行。议案金额按公司估值的相应份额计，估不出价时按 0 计
 * （有已通过的股权变动议案即可）。 */
function _fdr2MajorGate(amountYuan) {
  try {
    if (typeof governanceMajorGate === 'function') {
      var g = governanceMajorGate('equity', Math.round(amountYuan || 0));
      if (g && !g.allowed) return { ok: false, reason: g.reason || '股权变动是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。' };
      return null;
    }
  } catch (e) {
    return { ok: false, reason: '董事会那边还没核对清楚，这件事先放一放，核对完再办。' };
  }
  return null;
}
function _fdr2ConsumeMajor(amountYuan) {
  try {
    if (typeof gvConsumeMajor === 'function') return gvConsumeMajor('equity', Math.round(amountYuan || 0));
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.governance &&
        typeof GAME.mut.governance.consumeMajor === 'function') {
      return GAME.mut.governance.consumeMajor('equity', Math.round(amountYuan || 0));
    }
  } catch (e) {}
  return null;
}
function fdr2TransferFamilyEquity(pct, opts) {
  pct = Math.round((+pct || 0) * 100) / 100;
  if (!(pct > 0)) return { ok: false, reason: '要转多少个百分点到家族名下，先写清楚' };
  /* 上市后发起人股在限售与披露规矩之下，家族间划转也得等解禁并公告，
   * 不能在限售期内把股份划走（押出去的股份更动不了）。 */
  var _capListed = null;
  try { _capListed = (typeof _fdrCapRead === 'function') ? _fdrCapRead() : null; } catch (e) {}
  if (_capListed && _capListed.listed && _capListed.listed.listed && _capListed.listed.code)
    return { ok: false, reason: '公司已经挂牌上市，发起人股还在限售与披露规矩之下，家族间划转也要等解禁并公告，眼下划不了' };
  var founderPct = _fdrFounderPct();
  var familyPct = _fdr2FamilyPct();
  if (pct > founderPct) return { ok: false, reason: '你名下只有 ' + founderPct + '%，转不出 ' + pct + ' 个百分点' };
  if (founderPct + familyPct < FDR2_PARAMS.familyKeepPct) {
    return { ok: false, reason: '你和家族合计只剩 ' + (Math.round((founderPct + familyPct) * 100) / 100) + '%，已经守不住 51% 控股线，不能再往外划转' };
  }
  var cap = null;
  try { if (typeof capState === 'function') cap = capState(); } catch (e) {}
  if (!cap || !cap.equityStruct) return { ok: false, reason: '股权登记还没准备好，稍后再试' };
  var _famAmtYuan = 0;
  try {
    if (typeof _fdrCompanyValuation === 'function') {
      var _fv = _fdrCompanyValuation();
      if (_fv && _fv.valuationYuan > 0) _famAmtYuan = Math.round(_fv.valuationYuan * pct / 100);
    }
  } catch (e) {}
  var _famGate = _fdr2MajorGate(_famAmtYuan);
  /* v2.65 大事拦截接线：转家族股权是股权变动，退居二线时
   * 不由接班人代行，须创始人亲手拍板；首次整笔拦下零副作用，
   * 带 { founderConfirmed: true } 再办才放行。与董事会门并排：
   * 两道都拦时原因并列明示，议案不销账。没退居二线照旧。 */
  var _famFounderGate = null;
  if (!(opts && opts.founderConfirmed)) {
    var _fg = null;
    try { _fg = fdr2BackstageMajorGate('equity', _famAmtYuan); } catch (e) {}
    if (_fg && _fg.founderMustDecide) {
      _famFounderGate = { ok: false, needFounderConfirm: true, founderMustDecide: true,
        blockedBy: ['founder'], majorKind: 'equity', amountYuan: _famAmtYuan,
        reason: (_fg.reason || '这件大事须你亲手拍板') +
          '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
    }
  }
  if (_famFounderGate && _famGate) {
    _famFounderGate.blockedBy = ['founder', 'board'];
    _famFounderGate.reason += '另外，' + (_famGate.reason || '这件事还须董事会先议过。');
    return _famFounderGate;
  }
  if (_famFounderGate) return _famFounderGate;
  if (_famGate) return _famGate;
  /* v2.67 你亲手确认放行的，办成后留一笔记录可查；
   * 董事会那道还没过时上面已经拦下，这里走不到，不
   * 会误记。v2.68 还在亲政时，开了亲政留档才记，标
   * 明是亲政时办的；关着时照旧不记。 */
  var _famConfirmMode = null;
  try {
    var _cg = _fdr2MajorGateProbe('equity', _famAmtYuan);
    if (_cg && _cg.founderMustDecide && opts && opts.founderConfirmed) {
      _famConfirmMode = 'backstage';
    } else if (_cg && !_cg.backstageOn && _cg.major &&
        _fdr2Peek().legacy.succession.majorConfirmReignRecord === true) {
      _famConfirmMode = 'reign';
    }
  } catch (e) {}
  var today = _fdrDay();
  var v = _fdr2Ensure();
  cap.equityStruct.founderPct = Math.round((cap.equityStruct.founderPct - pct) * 100) / 100;
  cap.equityStruct.familyPct = Math.round(((cap.equityStruct.familyPct || 0) + pct) * 100) / 100;
  if (!Array.isArray(cap.equityStruct.history)) cap.equityStruct.history = [];
  cap.equityStruct.history.push({ day: today, kind: '家族持股', note: '创始人把 ' + pct + '% 股权转到家族成员名下，创始人 ' + cap.equityStruct.founderPct + '% + 家族 ' + cap.equityStruct.familyPct + '%，合计守住控股' });
  v.legacy.familyEquityPct = cap.equityStruct.familyPct;
  _fdrLedger(v.st, today, 'legacy', 0, '把 ' + pct + ' 个百分点股权转到家族成员名下：你还剩 ' + cap.equityStruct.founderPct + '%、家族持有 ' + cap.equityStruct.familyPct + '%，合计 ' + (Math.round((cap.equityStruct.founderPct + cap.equityStruct.familyPct) * 100) / 100) + '%，控股还稳稳在自家人手里。');
  try { if (typeof histRecord === 'function') histRecord('股权', '创始人转 ' + pct + ' 个百分点股权到家族名下', '创始人 ' + cap.equityStruct.founderPct + '% + 家族 ' + cap.equityStruct.familyPct + '%，合计守住控股', 0); } catch (e) {}
  _fdr2ConsumeMajor(_famAmtYuan);
  var _famConfirmRec = _famConfirmMode
    ? _fdr2PushMajorConfirm(v.legacy.succession, 'equity',
        _famAmtYuan > 0 ? _famAmtYuan : null,
        _famConfirmMode === 'reign'
          ? '把 ' + pct + ' 个百分点股权转到家族成员名下，亲政时办的，留档记下。'
          : '把 ' + pct + ' 个百分点股权转到家族成员名下，你亲手拍板放行。',
        today, _famConfirmMode)
    : null;
  _fdrEmit();
  return { ok: true, pct: pct, founderPct: cap.equityStruct.founderPct, familyPct: cap.equityStruct.familyPct, combinedPct: Math.round((cap.equityStruct.founderPct + cap.equityStruct.familyPct) * 100) / 100, majorConfirmRecorded: !!_famConfirmRec, note: pct + ' 个百分点股权转到家族名下了，你和家族合计还握着 ' + (Math.round((cap.equityStruct.founderPct + cap.equityStruct.familyPct) * 100) / 100) + '%' };
}

/* ================= 日界推进 fdr2Tick(day) =================
 * founder.js 的 fdrTick 逐日守卫调用；同日重复调用不重复结算。
 * 每天：身心状态向基线回落。每月 1 日：人脉够高时确定性带来团餐/加盟线索，
 * 收入进公司现金（生意收入），账目写清。信托满周年：按余额 4% 分给受益人。 */
/* 健康日演算：向「作息 + 私人医生 + 精力 - 压力」决定的底子靠拢；
 * 身子太差时可能小恙或住院，医药费从个人账户出（不够记消费贷），
 * 躺下那几天使不上劲，引荐生意也谈不成。确定性哈希，可复现。 */
function _fdr2HealthTick(v, day, gap, summary) {
  var life = v.life;
  var routine = _fdr2InList(FDR2_PARAMS.routines, life.routine) || FDR2_PARAMS.routines[1];
  var doctor = _fdr2InList(FDR2_PARAMS.privateDoctors, life.privateDoctor) || FDR2_PARAMS.privateDoctors[0];
  var perfBad = 0;
  try { if (typeof _fdrAnnualProfit === 'function' && _fdrAnnualProfit().profitYuan < 0) perfBad = 15; } catch (e) {}
  life.health.stress = Math.max(0, Math.min(100, Math.round(50 + (60 - life.energy) * 0.5 + perfBad + (life.routine === 'overtime' ? 12 : 0) - _fdr2TeamScore(v.team) * 0.1)));
  var baseline = 68 + (life.energy - FDR2_PARAMS.energyFloor) * 0.15 + routine.healthBase + doctor.healthBase - Math.max(0, life.health.stress - 60) * 0.2;
  var drift = (baseline - life.health.score) * 0.01 * gap;
  life.health.score = Math.max(0, Math.min(100, Math.round((life.health.score + drift) * 10) / 10));
  if (life.health.illness && day > life.health.illness.untilDay) life.health.illness = null;
  var score = life.health.score;
  var riskPermille = score < 35 ? 25 : (score < 50 ? 12 : (score < 60 ? 5 : 0));
  if (life.health.lastCheckupDay != null && day - life.health.lastCheckupDay <= 180) riskPermille = Math.floor(riskPermille / 2);
  if (doctor.monthlyYuan > 0) riskPermille = Math.floor(riskPermille / 2);
  var cooled = life.health.lastIllnessDay == null || day - life.health.lastIllnessDay >= 30;
  if (riskPermille > 0 && cooled && !life.health.illness && (_fdrHash('health:' + day) % 1000) < riskPermille) {
    var hospital = score < 40;
    var rawCost = hospital ? 30000 + (_fdrHash('healthCost:' + day) % 5) * 10000 : 2000 + (_fdrHash('healthCost:' + day) % 5) * 1000;
    var costYuan = Math.round(rawCost * (1 - doctor.illDiscount));
    var days = hospital ? 10 : 3;
    if (doctor.monthlyYuan > 0) days = Math.max(1, days - 2);
    var pay = _fdrPayPersonal(v.st, day, _fdrC(costYuan), hospital ? '住院的医药费' : '看病的医药费');
    life.health.illness = { kind: hospital ? 'hospital' : 'minor', sinceDay: day, untilDay: day + days, costYuan: costYuan };
    life.health.lastIllnessDay = day;
    life.energy = Math.max(0, life.energy - (hospital ? 25 : 10));
    _fdrLedger(v.st, day, 'health', -_fdrC(costYuan), hospital
      ? '身子垮了，住院休养 ' + days + ' 天，医药费 ' + _fdrMoneyTxt(costYuan) + ' 从个人账户出' + (pay.borrowedC ? '（不够的部分记了消费贷）' : '') + '。这几天公司的事只能遥控，谈生意也使不上劲。'
      : '身体有点小恙，看病花了 ' + _fdrMoneyTxt(costYuan) + ' 个人账户的钱，歇 ' + days + ' 天，工作效率打了折扣。');
    summary.healthEvent = { kind: life.health.illness.kind, costYuan: costYuan, untilDay: life.health.illness.untilDay, borrowedYuan: _fdrY(pay.borrowedC) };
  }
}
/* v2.44 日界：每月 1 日账号涨粉与形象漂移、公益项目记帮到的人、
 * 家族办公室管理费累计；每年 1 月照家族宪章留存与公益；每年 3 月
 * 捐赠抵扣汇算退税真进个人账户。月份键防重，跳天只在落到 1 日时结。 */
function _fdr2Tick244(v, day, summary) {
  var date = _fdrDate(day);
  var brand = v.life.brand;
  if (brand.crisis && day - brand.crisis.day > FDR2_PARAMS.brandCrisisExpireDays) {
    brand.image = Math.max(0, Math.round((brand.image - 3) * 10) / 10);
    _fdrLedger(v.st, day, 'brand', 0, '那件事一直没人出来把话说清，外面的议论慢慢淡了，印象却留下了。');
    brand.crisis = null;
    summary.brandCrisisExpired = true;
  }
  if (date.getDate() !== 1) return;
  var key = _fdrMonthKey(day);
  if (brand.lastMonthlyKey !== key) {
    brand.lastMonthlyKey = key;
    var acc = _fdr2InList(FDR2_PARAMS.brandAccounts, brand.accountTier);
    if (acc && acc.monthlyYuan > 0) {
      brand.followers += acc.followerMonthly;
      brand.image = Math.min(100, Math.round((brand.image + acc.imageDrift) * 10) / 10);
    } else if (brand.image > FDR2_PARAMS.brandImageSeed) {
      brand.image = Math.max(FDR2_PARAMS.brandImageSeed, Math.round((brand.image - 0.5) * 10) / 10);
    } else if (brand.image < FDR2_PARAMS.brandImageSeed && !brand.crisis) {
      brand.image = Math.min(FDR2_PARAMS.brandImageSeed, Math.round((brand.image + 0.5) * 10) / 10);
    }
  }
  var charity = v.life.charity;
  if (charity.lastMonthlyKey !== key) {
    charity.lastMonthlyKey = key;
    var charityRole = Object.keys(v.legacy.familyOffice.roles).some(function (mid) {
      return v.legacy.familyOffice.roles[mid] === 'charity';
    });
    FDR2_PARAMS.charityProjects.forEach(function (p) {
      var s = charity.projects[p.id];
      if (!s || !s.active) return;
      s.months += 1;
      s.helped += p.unitMonthly;
      s.totalInC += _fdrC(p.monthlyYuan);
      brand.image = Math.min(100, Math.round((brand.image + (charityRole ? 0.4 : 0.2)) * 10) / 10);
    });
    var officeC = _fdr2FamilyOfficeMonthlyC(v.legacy);
    if (officeC > 0) v.legacy.familyOffice.feesPaidC += officeC;
  }
  /* 家族宪章：每年 1 月照规矩从个人账户留存 + 公益，钱不够有多少划多少，
   * 绝不借钱、绝不动公司现金。 */
  var fo = v.legacy.familyOffice;
  if (date.getMonth() === 0 && fo.tier && fo.charter && fo.lastCharterYear < date.getFullYear()) {
    fo.lastCharterYear = date.getFullYear();
    var reserveWantC = Math.round(_fdrSalaryMonthlyC() * 12 * fo.charter.reservePct / 100);
    var reserveC = Math.min(Math.max(0, _fdrBankC()), reserveWantC);
    if (reserveC > 0) {
      _fdrBankAddC(-reserveC);
      fo.reserveC += reserveC;
    }
    var charityWantC = _fdrC(fo.charter.charityAnnualYuan);
    var charityC = Math.min(Math.max(0, _fdrBankC()), charityWantC);
    if (charityC > 0) {
      _fdrBankAddC(-charityC);
      v.life.charityTotalC += charityC;
      _fdr2RecordDonation(v, day, charityC, null);
    }
    /* v2.60：宪章每年实际划了多少逐年留账，年度复盘照此核对（不靠流水猜） */
    v.legacy.succession.charterExec = (v.legacy.succession.charterExec || []).filter(function (e) { return e.year !== date.getFullYear(); });
    v.legacy.succession.charterExec.push({ year: date.getFullYear(), day: day, reserveC: reserveC, charityC: charityC });
    if (reserveC > 0 || charityC > 0) {
      _fdrLedger(v.st, day, 'family-office', -(reserveC + charityC), '照家族宪章办了今年的事：' +
        (reserveC > 0 ? '留存 ' + _fdrMoneyTxt(_fdrY(reserveC)) + ' 进家族储备' : '') +
        (reserveC > 0 && charityC > 0 ? '，' : '') +
        (charityC > 0 ? '拿 ' + _fdrMoneyTxt(_fdrY(charityC)) + ' 做公益' : '') +
        '，都从个人账户出。');
      summary.familyCharter = { reserveYuan: _fdrY(reserveC), charityYuan: _fdrY(charityC), reserveTotalYuan: _fdrY(fo.reserveC) };
    }
  }
  /* 捐赠抵扣汇算：每年 3 月把往年捐赠省下的税退回个人账户 */
  if (date.getMonth() === 2) {
    var refundC = 0, forYears = {};
    charity.donations.forEach(function (d) {
      if (!d.refunded && d.year < date.getFullYear() && d.refundC > 0) {
        refundC += d.refundC;
        forYears[d.year] = true;
        d.refunded = true;
      }
    });
    if (refundC > 0) {
      _fdrBankAddC(refundC);
      var yearsTxt = Object.keys(forYears).sort().join('、');
      charity.refunds.push({ day: day, forYear: Math.min.apply(null, Object.keys(forYears).map(Number)), amountC: refundC });
      v.st.taxHist.push({ day: day, year: date.getFullYear(), amountC: -refundC, kind: 'charity-refund' });
      _fdrLedger(v.st, day, 'charity', refundC, yearsTxt + ' 年捐赠的个人所得税汇算退回 ' + _fdrMoneyTxt(_fdrY(refundC)) + '，进了个人账户。做好事，税上也认。');
      summary.charityRefund = { amountYuan: _fdrY(refundC), forYears: Object.keys(forYears).map(Number) };
    }
  }
}
function fdr2Tick(day) {
  day = (typeof day === 'number' && isFinite(day)) ? Math.round(day) : _fdrDay();
  var summary = { ok: true, day: day, lead: null, trustDistribution: null, socialEvent: null, healthEvent: null, familyEvents: [] };
  var v = _fdr2Ensure();
  if (v.life.lastTickDay != null && day <= v.life.lastTickDay) return summary;
  var prevDay = (v.life.lastTickDay == null) ? day - 1 : v.life.lastTickDay;
  var gap = (v.life.lastTickDay == null) ? 1 : Math.max(1, day - v.life.lastTickDay);
  /* v2.64：任命者离开名单先自动处置，退居二线当天就关，精力底线
   * 不再按二线算；其余联动（预警/代行）在 _fdr2TickSuccession。 */
  if (v.legacy.succession && v.legacy.succession.appointment) {
    var presence0 = _fdr2AppointmentPresence(v.life, v.legacy.succession);
    if (!presence0.present) {
      summary.successionAutoRevoke = _fdr2AutoDisposeAppointment(v, day, presence0.reason);
    }
  }
  /* 退居二线只经这一处起作用：精力回落底线抬高并封顶；默认关时与旧口径一致。
   * v2.65 顾问会议耗的精力单独算养回：每 3 天养回 1 点，没养满之前
   * 精力只能养到「底线减还没养回的那截」，不会一夜被底线吞掉；
   * 精力在底线之上时照旧往底线回落，不受这笔账牵连。 */
  var energyFloor = _fdr2BackstageEnergyFloor(v.legacy);
  var energyCeiling = energyFloor - _fdr2AdvisorEnergyRemaining(v.legacy, day);
  if (v.life.energy > energyFloor) {
    v.life.energy = Math.max(energyFloor, v.life.energy - FDR2_PARAMS.energyDecayPerDay * gap);
  } else if (v.life.energy < energyCeiling) {
    v.life.energy = Math.min(energyCeiling, v.life.energy + gap);
  }
  v.life.lastTickDay = day;

  /* 家里人长大：读书的涨本事和见识，进公司历练的本事涨得更快；
   * 跨过生日/成年记一笔家里的大事。年龄本身按锚点日算，不用逐日累加。 */
  (v.life.members || []).forEach(function (m) {
    if (m.role !== 'child') return;
    var age = _fdr2MemberAge(m, day);
    var path = _fdr2InList(FDR2_PARAMS.eduPaths, m.eduPath) || FDR2_PARAMS.eduPaths[0];
    var inEdu = _fdr2ChildEduYuan(m, day) > 0 || (age >= 3 && age < FDR2_PARAMS.adultAge);
    if (m.career === 'company') {
      m.ability = Math.min(100, Math.round((m.ability + FDR2_PARAMS.companyTrainAbilityYear * gap / 365) * 100) / 100);
      m.horizon = Math.min(100, Math.round((m.horizon + 1.2 * gap / 365) * 100) / 100);
    } else if (inEdu) {
      m.ability = Math.min(100, Math.round((m.ability + path.abilityYear * gap / 365) * 100) / 100);
      m.horizon = Math.min(100, Math.round((m.horizon + path.horizonYear * gap / 365) * 100) / 100);
    }
    var ageBefore = _fdr2MemberAge(m, prevDay);
    if (Math.floor(age) > Math.floor(ageBefore)) {
      var note = Math.floor(age) === FDR2_PARAMS.adultAge
        ? m.name + '满 18 岁成年了，往后进公司历练、自立还是继续读书，该拿主意了。'
        : m.name + '过生日，满 ' + Math.floor(age) + ' 岁了（' + _fdr2MemberStage(m, day) + '）。';
      v.life.familyEvents.push({ day: day, note: note });
      summary.familyEvents.push({ memberId: m.id, name: m.name, age: Math.floor(age), note: note });
    }
  });
  if (v.life.familyEvents.length > 30) v.life.familyEvents.splice(0, v.life.familyEvents.length - 30);

  _fdr2HealthTick(v, day, gap, summary);
  _fdr2Tick244(v, day, summary);

  /* 圈层事：每月 1 日至多新来一件；放着不管过期，关系淡一点，不扣钱 */
  v.life.socialEvents.forEach(function (e) {
    if (e.status === 'pending' && day - e.day > FDR2_PARAMS.socialEventExpireDays) {
      e.status = 'expired';
      _fdr2CircleAdd(v.life, e.circleId, -1);
    }
  });

  /* 人脉线索月结：每月 1 日结算一次，月份键防重。
   * 月结口径保持原样（人脉决定），声誉与精力只折算圈层引荐那一单，不重复算。 */
  var date = _fdrDate(day);
  if (date.getDate() === 1) {
    var newEv = _fdr2GenSocialEvent(v.life, day);
    if (newEv) summary.socialEvent = _fdr2SocialEventView(v.life, newEv);
    var key = _fdrMonthKey(day);
    if (v.life.lastLeadKey !== key) {
      v.life.lastLeadKey = key;
      var network = v.life.network;
      if (network >= FDR2_PARAMS.leadNetworkMin) {
        var roll = _fdrHash('lead:' + key + ':' + network) % 100;
        if (network >= FDR2_PARAMS.leadNetworkSure || roll < network) {
          var amountYuan = Math.round((FDR2_PARAMS.leadBaseYuan + network * FDR2_PARAMS.leadPerNetworkYuan +
            (_fdrHash('leadAmt:' + key) % FDR2_PARAMS.leadSpreadYuan)) / 100) * 100;
          var kindTxt = (_fdrHash('leadKind:' + key) % 2 === 0) ? '团餐订单' : '加盟线索';
          var earned = false;
          try {
            if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
              GAME.mut.money.earn(amountYuan, '人脉带来的' + kindTxt);
              earned = true;
            }
          } catch (e) {}
          if (earned) {
            _fdrLedger(v.st, day, 'social', 0, '圈子里的人脉起了作用：这个月带来一笔' + kindTxt + '，公司入账 ' + _fdrMoneyTxt(amountYuan) + '（生意收入进公司账，没进个人账户）。');
            summary.lead = { kind: kindTxt, amountYuan: amountYuan, network: network };
          }
        }
      }
    }
  }

  _fdr2TickSuccession(v, day, summary); // v2.60 轮岗到期结业

  /* 信托年度分配：设立满周年那天，按余额 4% 分给受益人（家人），信托余额真减少 */
  var trust = v.legacy.trust;
  if (trust && day > trust.setupDay && (day - trust.setupDay) % 365 === 0 && trust.lastDistDay !== day) {
    var distC = Math.round(trust.balanceC * FDR2_PARAMS.trustDistAnnualRate);
    if (distC > 0) {
      trust.balanceC -= distC;
      trust.distributedC += distC;
      trust.lastDistDay = day;
      _fdrLedger(v.st, day, 'trust', 0, '家族信托满一年，按余额 4% 给家人分配了 ' + _fdrMoneyTxt(_fdrY(distC)) + '，信托里还剩 ' + _fdrMoneyTxt(_fdrY(trust.balanceC)) + ' 继续受保护。');
      summary.trustDistribution = { amountYuan: _fdrY(distC), balanceYuan: _fdrY(trust.balanceC) };
    }
  }
  return summary;
}

/* ================= v2.60 创始人传承深化 =================
 * ①接班人培养计划 ②家族宪章执行复盘 ③个人资产配置再平衡。
 * 状态挂 legacy.succession（随 founderLife 一起存档，不新增存档键）；
 * 查看只读构造不落键，全部亲手开启，默认没计划、没目标配置、每月零支出。
 * 花的每一分都是个人账户的钱，绝不动公司现金；现金不够明确拒绝、零副作用。
 * 候选人读真实家庭成员与真实高管花名册；资产配置读真实个人资产，
 * 房产/车/收藏流动性差不在再平衡里硬卖（要卖走挂牌或急售八二折），
 * 只在现金与理财之间调仓，手续费真扣。 */
function _fdr2SeedSuccession() {
  return {
    plan: null,          // {startedDay, candidates:[...], planB:null|{candidateId,trigger,day}}
    charterExec: [],     // 宪章逐年实际执行 {year, day, reserveC, charityC}（v2.60 起留账）
    charterReviews: [],  // {year, day, feeYuan, score, deviations, items:[{id,name,status,note}]}
    allocTarget: null,   // {cash, steady, growth, day} 百分比，合计 100
    rebalanceHist: [],   // {day, feeYuan, trades:[{bucket,dir,amountYuan}]}
    pilots: [],          // v2.61 代管试点 {id,candidateId,targetId,...,status,before,after,report}
    boardEvals: [],      // v2.61 董事会/家族评估 {day,candidateId,mode,score,conclusion,...}
    familyMeetings: [],  // v2.61 家族会议 {day,feeYuan,topics:[{id,title,detail,resolution}]}
    appointment: null,   // v2.63 正式任命 {candidateId,roleId,status:'交接中'|'在任',...}，默认没任命
    appointmentHist: [], // v2.63 任命/交接完成/撤销/退居二线/恢复亲政留档
    backstage: { on: false, sinceDay: null, lastDelegatedDay: null, lastAdvisorDay: null }, // v2.63 退居二线默认关；v2.64 记代行与顾问会议的日子
    lastRevokeDay: null, // 上次撤销任命的日子，再任命要隔冷却期
    backstageLog: [],    // v2.64 退居二线期间接班人代行的日常事 {day,title,detail,impact,...}
    advisorLog: [],      // v2.64 创始人顾问会议留档 {day,feeYuan,note,...}
    appointmentAlert: null, // v2.64 任命后定级掉到「可接班」以下的预警，待处置/观察期
    delegateLimitNotice: null, // v2.66 代行限制自动失效的提示 {day,previousLimit,reason,note,dismissedDay}；v2.67 你亲手收起后记 dismissedDay，卡上不再摆，留档本身还在
    majorConfirmLog: [], // v2.67 你亲手拍板放行的大事 {day,kind,label,amountYuan,note,mode}，有界保留；没确认过是空表
    majorConfirmReignRecord: false, // v2.68 亲政时办的大事也逐笔留档，默认关；关着时亲政办的不记，与旧口径一致
    majorSpendLog: [], // v2.74 近 30 天同类大笔支出/承诺 {day,kind,amountYuan}，拆分聚合判定用；没退居、没立董事会不记
  };
}
function _fdr2NormSuccession(raw) {
  var out = _fdr2SeedSuccession();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (raw.plan && typeof raw.plan === 'object') {
    var cands = Array.isArray(raw.plan.candidates) ? raw.plan.candidates.filter(function (c) {
      return c && typeof c === 'object' && c.id && (c.kind === 'child' || c.kind === 'exec');
    }).map(function (c) {
      return {
        id: String(c.id), kind: c.kind, refId: c.refId != null ? c.refId : null,
        name: String(c.name || '候选人'),
        enrolledDay: (typeof c.enrolledDay === 'number') ? c.enrolledDay : _fdrDay(),
        rotations: (Array.isArray(c.rotations) ? c.rotations : []).filter(function (r) {
          return r && _fdr2InList(FDR2_PARAMS.succession.stages, r.stageId);
        }).map(function (r) {
          return {
            stageId: r.stageId,
            startDay: (typeof r.startDay === 'number') ? r.startDay : _fdrDay(),
            dueDay: (typeof r.dueDay === 'number') ? r.dueDay : _fdrDay(),
            status: r.status === '已结业' ? '已结业' : '轮岗中',
            score: (typeof r.score === 'number') ? r.score : null,
          };
        }),
        assessments: (Array.isArray(c.assessments) ? c.assessments : []).filter(function (a) {
          return a && typeof a.day === 'number' && typeof a.score === 'number';
        }).map(function (a) { return { day: a.day, score: a.score, grade: String(a.grade || '待培养') }; }).slice(-10),
        grade: c.grade ? String(c.grade) : null,
        lastAssessDay: (typeof c.lastAssessDay === 'number') ? c.lastAssessDay : null,
      };
    }) : [];
    var planB = null;
    if (raw.plan.planB && typeof raw.plan.planB === 'object' && raw.plan.planB.candidateId) {
      planB = {
        candidateId: String(raw.plan.planB.candidateId),
        trigger: String(raw.plan.planB.trigger || '创始人暂时不能理事时'),
        day: (typeof raw.plan.planB.day === 'number') ? raw.plan.planB.day : _fdrDay(),
      };
    }
    out.plan = {
      startedDay: (typeof raw.plan.startedDay === 'number') ? raw.plan.startedDay : _fdrDay(),
      candidates: cands, planB: planB,
    };
  }
  if (Array.isArray(raw.charterExec)) {
    out.charterExec = raw.charterExec.filter(function (e) { return e && typeof e.year === 'number'; }).map(function (e) {
      return { year: e.year, day: (typeof e.day === 'number') ? e.day : _fdrDay(), reserveC: Math.max(0, Math.round(+e.reserveC || 0)), charityC: Math.max(0, Math.round(+e.charityC || 0)) };
    }).slice(-20);
  }
  if (Array.isArray(raw.charterReviews)) {
    out.charterReviews = raw.charterReviews.filter(function (r) { return r && typeof r.year === 'number'; }).map(function (r) {
      return {
        year: r.year, day: (typeof r.day === 'number') ? r.day : _fdrDay(),
        feeYuan: Math.max(0, Math.round(+r.feeYuan || 0)),
        score: (typeof r.score === 'number') ? r.score : 0,
        deviations: Math.max(0, Math.round(+r.deviations || 0)),
        items: (Array.isArray(r.items) ? r.items : []).map(function (i) {
          return { id: String(i.id || ''), name: String(i.name || ''), status: String(i.status || ''), note: String(i.note || '') };
        }),
      };
    }).slice(-20);
  }
  if (raw.allocTarget && typeof raw.allocTarget === 'object') {
    var t = raw.allocTarget;
    var cash = +t.cash, steady = +t.steady, growth = +t.growth;
    if (isFinite(cash) && isFinite(steady) && isFinite(growth) && cash >= 0 && steady >= 0 && growth >= 0 &&
        Math.abs(cash + steady + growth - 100) < 0.01) {
      out.allocTarget = { cash: cash, steady: steady, growth: growth, day: (typeof t.day === 'number') ? t.day : _fdrDay() };
    }
  }
  if (Array.isArray(raw.rebalanceHist)) {
    out.rebalanceHist = raw.rebalanceHist.filter(function (r) { return r && typeof r.day === 'number'; }).map(function (r) {
      return {
        day: r.day, feeYuan: Math.max(0, Math.round(+r.feeYuan || 0)),
        trades: (Array.isArray(r.trades) ? r.trades : []).map(function (x) {
          return { bucket: String(x.bucket || ''), dir: String(x.dir || ''), amountYuan: Math.round(+x.amountYuan || 0) };
        }),
      };
    }).slice(-20);
  }
  /* v2.61 实战三账：旧档没有就是真没办过，补空；残缺记录丢弃不编。 */
  function normSnap(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
    return {
      headlineLabel: String(s.headlineLabel || ''),
      headlineYuan: (typeof s.headlineYuan === 'number' && isFinite(s.headlineYuan)) ? Math.round(s.headlineYuan) : null,
      lines: (Array.isArray(s.lines) ? s.lines : []).map(function (l) {
        return { label: String((l && l.label) || ''), valueYuan: (l && typeof l.valueYuan === 'number' && isFinite(l.valueYuan)) ? Math.round(l.valueYuan) : null, note: String((l && l.note) || '') };
      }).filter(function (l) { return l.label; }),
    };
  }
  if (Array.isArray(raw.pilots)) {
    out.pilots = raw.pilots.filter(function (p) {
      return p && typeof p === 'object' && p.id && p.candidateId && p.targetId &&
        ['代管中', '已期满', '已叫停'].indexOf(p.status) >= 0;
    }).map(function (p) {
      return {
        id: String(p.id), candidateId: String(p.candidateId), candidateName: String(p.candidateName || ''),
        targetId: String(p.targetId), targetKind: String(p.targetKind || ''), targetName: String(p.targetName || ''),
        startDay: (typeof p.startDay === 'number') ? p.startDay : _fdrDay(),
        dueDay: (typeof p.dueDay === 'number') ? p.dueDay : _fdrDay(),
        endDay: (typeof p.endDay === 'number') ? p.endDay : null,
        /* v2.62 多期代管：这是他第几期、这一摊的第几任、上一期/上一任是谁。
         * 旧档没有这些字段，下面按留档顺序补齐，不串人、不串摊子。 */
        termForCandidate: (typeof p.termForCandidate === 'number' && p.termForCandidate >= 1) ? Math.round(p.termForCandidate) : null,
        termForTarget: (typeof p.termForTarget === 'number' && p.termForTarget >= 1) ? Math.round(p.termForTarget) : null,
        prevCandidatePilotId: p.prevCandidatePilotId ? String(p.prevCandidatePilotId) : null,
        prevTargetPilotId: p.prevTargetPilotId ? String(p.prevTargetPilotId) : null,
        settledDay: (typeof p.settledDay === 'number') ? p.settledDay : null,
        status: p.status, feeYuan: Math.max(0, Math.round(+p.feeYuan || 0)),
        refundYuan: Math.max(0, Math.round(+p.refundYuan || 0)),
        /* 导师与审计费派出去时一次付清，期满收尾没有尾款要另扣（既有口径） */
        feeTailYuan: (typeof p.feeTailYuan === 'number') ? Math.max(0, Math.round(p.feeTailYuan)) : (p.status === '代管中' ? null : 0),
        before: normSnap(p.before), after: normSnap(p.after),
        report: (p.report && typeof p.report === 'object') ? {
          score: (typeof p.report.score === 'number') ? p.report.score : null,
          headlineDeltaYuan: (typeof p.report.headlineDeltaYuan === 'number') ? Math.round(p.report.headlineDeltaYuan) : null,
          abilityGain: (typeof p.report.abilityGain === 'number') ? p.report.abilityGain : 0,
          horizonGain: (typeof p.report.horizonGain === 'number') ? p.report.horizonGain : 0,
          feeTailYuan: (typeof p.report.feeTailYuan === 'number') ? Math.max(0, Math.round(p.report.feeTailYuan)) : 0,
          note: String(p.report.note || ''),
        } : null,
      };
    }).slice(-100); // 多期成绩单要留档对照，留存期数放宽（存档仍挂同一子键）
    var candTerms = {}, targetTerms = {}, lastByCand = {}, lastByTarget = {};
    out.pilots.forEach(function (p) {
      candTerms[p.candidateId] = (candTerms[p.candidateId] || 0) + 1;
      targetTerms[p.targetId] = (targetTerms[p.targetId] || 0) + 1;
      if (p.termForCandidate == null) p.termForCandidate = candTerms[p.candidateId];
      if (p.termForTarget == null) p.termForTarget = targetTerms[p.targetId];
      if (!p.prevCandidatePilotId && lastByCand[p.candidateId]) p.prevCandidatePilotId = lastByCand[p.candidateId];
      if (!p.prevTargetPilotId && lastByTarget[p.targetId]) p.prevTargetPilotId = lastByTarget[p.targetId];
      lastByCand[p.candidateId] = p.id;
      lastByTarget[p.targetId] = p.id;
    });
  }
  if (Array.isArray(raw.boardEvals)) {
    out.boardEvals = raw.boardEvals.filter(function (e) {
      return e && typeof e === 'object' && e.candidateId && typeof e.day === 'number' && typeof e.score === 'number';
    }).map(function (e) {
      return {
        day: e.day, candidateId: String(e.candidateId), candidateName: String(e.candidateName || ''),
        mode: e.mode === 'board' ? 'board' : 'family',
        feeYuan: Math.max(0, Math.round(+e.feeYuan || 0)),
        score: e.score, conclusion: String(e.conclusion || '待培养'),
        gradeBefore: e.gradeBefore ? String(e.gradeBefore) : null,
        gradeAfter: e.gradeAfter ? String(e.gradeAfter) : null,
        pilotId: e.pilotId ? String(e.pilotId) : null,
        note: String(e.note || '').slice(0, 256),
      };
    }).slice(-20);
  }
  if (Array.isArray(raw.familyMeetings)) {
    out.familyMeetings = raw.familyMeetings.filter(function (m) {
      return m && typeof m === 'object' && typeof m.day === 'number';
    }).map(function (m) {
      return {
        day: m.day, feeYuan: Math.max(0, Math.round(+m.feeYuan || 0)),
        topics: (Array.isArray(m.topics) ? m.topics : []).map(function (t) {
          return { id: String((t && t.id) || ''), title: String((t && t.title) || ''), detail: String((t && t.detail) || ''), resolution: String((t && t.resolution) || '') };
        }).filter(function (t) { return t.title; }),
      };
    }).slice(-20);
  }
  /* v2.63 任命三账：旧档没有就是没任命过、没退居二线，补空不编；
   * 写坏的任命整条丢弃，退居二线只认「有人正式在任」时开着，防串档。 */
  if (raw.appointment && typeof raw.appointment === 'object' && raw.appointment.candidateId &&
      _fdr2InList(FDR2_PARAMS.succession.appointmentRoles, raw.appointment.roleId) &&
      ['交接中', '在任'].indexOf(raw.appointment.status) >= 0) {
    var ap = raw.appointment;
    var role = _fdr2InList(FDR2_PARAMS.succession.appointmentRoles, ap.roleId);
    out.appointment = {
      candidateId: String(ap.candidateId), candidateName: String(ap.candidateName || ''),
      kind: ap.kind === 'exec' ? 'exec' : 'child',
      roleId: role.id, roleName: role.name, status: ap.status,
      appointedDay: (typeof ap.appointedDay === 'number') ? ap.appointedDay : _fdrDay(),
      effectiveDay: (typeof ap.effectiveDay === 'number') ? ap.effectiveDay : _fdrDay(),
      completedDay: (typeof ap.completedDay === 'number') ? ap.completedDay : null,
      ceremonyFeeYuan: Math.max(0, Math.round(+ap.ceremonyFeeYuan || 0)),
      ceremonyDays: Math.max(0, Math.round(+ap.ceremonyDays || 0)),
    };
  }
  if (Array.isArray(raw.appointmentHist)) {
    out.appointmentHist = raw.appointmentHist.filter(function (e) {
      return e && typeof e === 'object' && typeof e.day === 'number' && e.action;
    }).map(function (e) {
      return {
        day: e.day, action: String(e.action),
        candidateId: e.candidateId ? String(e.candidateId) : null,
        candidateName: String(e.candidateName || ''), roleName: String(e.roleName || ''),
        feeYuan: Math.max(0, Math.round(+e.feeYuan || 0)), note: String(e.note || ''),
      };
    }).slice(-30);
  }
  out.lastRevokeDay = (typeof raw.lastRevokeDay === 'number') ? raw.lastRevokeDay : null;
  /* v2.64 代行/顾问/预警三账：旧档没有就是没发生过，补空不编；
   * 预警只认眼下这位任命者，串到别人头上的整条丢弃，防串档。 */
  if (Array.isArray(raw.backstageLog)) {
    out.backstageLog = raw.backstageLog.filter(function (e) {
      return e && typeof e === 'object' && typeof e.day === 'number' && e.title;
    }).map(function (e) {
      return {
        day: e.day, candidateId: e.candidateId ? String(e.candidateId) : null,
        candidateName: String(e.candidateName || ''),
        styleId: ['steady', 'enterprising', 'pragmatic'].indexOf(e.styleId) >= 0 ? e.styleId : null,
        styleName: String(e.styleName || '暂无'),
        title: String(e.title), detail: String(e.detail || ''), impact: String(e.impact || ''),
        abilityGain: Math.max(0, Math.min(FDR2_PARAMS.succession.delegatedGainCap, +e.abilityGain || 0)),
        /* v2.65 这周代行对来客的影响与限制档；旧档没有就是没记过，不编 */
        opsDelta: (typeof e.opsDelta === 'number' && isFinite(e.opsDelta))
          ? Math.max(-FDR2_PARAMS.succession.delegatedOps.cap,
              Math.min(FDR2_PARAMS.succession.delegatedOps.cap, e.opsDelta)) : null,
        delegateLimit: _fdr2InList(FDR2_PARAMS.succession.delegateLimits, e.delegateLimit) ? e.delegateLimit : 'normal',
        skipped: e.skipped === true,
      };
    }).slice(-30);
  }
  if (Array.isArray(raw.advisorLog)) {
    out.advisorLog = raw.advisorLog.filter(function (e) {
      return e && typeof e === 'object' && typeof e.day === 'number' && e.note;
    }).map(function (e) {
      return {
        day: e.day, feeYuan: Math.max(0, Math.round(+e.feeYuan || 0)),
        candidateId: e.candidateId ? String(e.candidateId) : null,
        candidateName: String(e.candidateName || ''), note: String(e.note),
      };
    }).slice(-30);
  }
  if (raw.appointmentAlert && typeof raw.appointmentAlert === 'object' && out.appointment &&
      String(raw.appointmentAlert.candidateId || '') === out.appointment.candidateId &&
      ['待处置', '观察期'].indexOf(raw.appointmentAlert.status) >= 0) {
    var al = raw.appointmentAlert;
    out.appointmentAlert = {
      day: (typeof al.day === 'number') ? al.day : _fdrDay(),
      candidateId: out.appointment.candidateId,
      candidateName: String(al.candidateName || out.appointment.candidateName),
      gradeBefore: String(al.gradeBefore || '可接班'),
      gradeAfter: String(al.gradeAfter || '未定级'),
      status: al.status,
      observeUntilDay: (al.status === '观察期' && typeof al.observeUntilDay === 'number') ? al.observeUntilDay : null,
      /* v2.65 代行限制档随预警走；旧档没有就是照常代行，写坏的也回照常 */
      delegateLimit: _fdr2InList(FDR2_PARAMS.succession.delegateLimits, al.delegateLimit) ? al.delegateLimit : 'normal',
      note: String(al.note || ''),
    };
  }
  /* v2.66 代行限制自动失效的提示：只认眼下这位任命者的，
   * 串到别人头上或写坏的整条丢弃；旧档没有就是没失效过。 */
  if (raw.delegateLimitNotice && typeof raw.delegateLimitNotice === 'object' &&
      out.appointment &&
      String(raw.delegateLimitNotice.candidateId || '') === out.appointment.candidateId &&
      ['observe-expired', 'alert-cleared'].indexOf(raw.delegateLimitNotice.reason) >= 0 &&
      raw.delegateLimitNotice.note) {
    var dn = raw.delegateLimitNotice;
    out.delegateLimitNotice = {
      day: (typeof dn.day === 'number') ? dn.day : _fdrDay(),
      candidateId: out.appointment.candidateId,
      candidateName: String(dn.candidateName || out.appointment.candidateName),
      previousLimit: _fdr2InList(FDR2_PARAMS.succession.delegateLimits, dn.previousLimit) &&
        dn.previousLimit !== 'normal' ? dn.previousLimit : 'small',
      reason: dn.reason,
      note: String(dn.note),
      /* v2.67 你亲手收起这条提示的日子；旧档没有就是还
       * 没收起、照常明示，写坏的也当没收起，不替你收。 */
      dismissedDay: (typeof dn.dismissedDay === 'number' &&
        isFinite(dn.dismissedDay)) ? dn.dismissedDay : null,
    };
  }
  /* v2.67 你亲手拍板放行的大事留档：旧档没有就是没确认
   * 过，补空表不编；残缺的整条丢弃，只留最近若干笔。
   * 记录不挂在某位接班人头上，任命了结了也留着可查。
   * v2.68 每笔标明当时情形：亲政时办的，还是退居二线
   * 时拦到面前确认放行的；旧档没有这个标记的，当年只
   * 记退居二线确认放行的，照那一类认，不编。亲政留档
   * 的开关旧档没有就是关着，写坏的也回关着。 */
  if (Array.isArray(raw.majorConfirmLog)) {
    out.majorConfirmLog = _fdr2MajorConfirmClean(raw.majorConfirmLog);
  }
  out.majorConfirmReignRecord = raw.majorConfirmReignRecord === true;
  /* v2.74 聚合账自愈：旧档没有就是空表、从眼下起记，不
   * 把以前办过的编进来；写坏的、日子在将来（串了别局
   * 的账）、类别认不出的整条丢弃，只留最近若干笔。 */
  out.majorSpendLog = _fdr2MajorSpendClean(raw.majorSpendLog);
  var rawBs = (raw.backstage && typeof raw.backstage === 'object') ? raw.backstage : {};
  var lastAdvisorDay = (typeof rawBs.lastAdvisorDay === 'number') ? rawBs.lastAdvisorDay : null;
  if (rawBs.on === true && out.appointment && out.appointment.status === '在任') {
    var sinceDay = (typeof rawBs.sinceDay === 'number') ? rawBs.sinceDay : _fdrDay();
    out.backstage = {
      on: true, sinceDay: sinceDay,
      lastDelegatedDay: (typeof rawBs.lastDelegatedDay === 'number') ? rawBs.lastDelegatedDay : sinceDay,
      lastAdvisorDay: lastAdvisorDay,
    };
  } else if (lastAdvisorDay != null) {
    /* 亲政时也记着上次顾问会议，免得开关一拨就绕过间隔 */
    out.backstage = { on: false, sinceDay: null, lastDelegatedDay: null, lastAdvisorDay: lastAdvisorDay };
  }
  return out;
}

/* ---- 候选人池：真实家庭成员（满 12 岁的孩子）+ 真实高管（总监/副总监/经理） ---- */
function _fdr2ExecPool() {
  var out = [];
  try {
    if (typeof EMP !== 'undefined' && !EMP && typeof seedTalent === 'function') seedTalent();
    if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
      EMP.filter(function (e) {
        return e && ['总监', '副总监', '办公室副主任', '经理'].indexOf(e.level) >= 0;
      }).sort(function (a, b) {
        return ((b.ability || 0) * 0.6 + (b.perf || 0) * 0.4) - ((a.ability || 0) * 0.6 + (a.perf || 0) * 0.4);
      }).slice(0, 8).forEach(function (e) {
        var deptName = '';
        try { if (typeof deptById === 'function') deptName = deptById(e.dept).name; } catch (err) {}
        out.push({
          id: 'emp:' + e.id, kind: 'exec', refId: e.id, name: e.name,
          title: (deptName ? deptName + ' · ' : '') + (e.pos || e.level),
          ability: Math.round(e.ability || 0), perf: Math.round(e.perf || 0),
          potential: e.potential || null,
        });
      });
    }
  } catch (e) {}
  return out;
}
function _fdr2CandidatePool(life) {
  var day = _fdrDay();
  var pool = [];
  (life.members || []).forEach(function (m) {
    if (m.role !== 'child') return;
    var age = _fdr2MemberAge(m, day);
    pool.push({
      id: m.id, kind: 'child', refId: m.id, name: m.name,
      title: '自家孩子 · ' + Math.floor(age) + ' 岁 · ' + _fdr2MemberStage(m, day),
      age: Math.floor(age), ability: Math.round(m.ability), horizon: Math.round(m.horizon),
      eligible: age >= FDR2_PARAMS.succession.childMinAge,
      ineligibleReason: age >= FDR2_PARAMS.succession.childMinAge ? null
        : m.name + '才 ' + Math.floor(age) + ' 岁，满 ' + FDR2_PARAMS.succession.childMinAge + ' 岁再进培养名单，先把书读好',
    });
  });
  _fdr2ExecPool().forEach(function (e) { e.eligible = true; e.ineligibleReason = null; pool.push(e); });
  return pool;
}
function _fdr2FindCandidate(succ, candidateId) {
  if (!succ.plan) return null;
  var found = null;
  succ.plan.candidates.forEach(function (c) { if (c.id === candidateId) found = c; });
  return found;
}
function _fdr2CandidateLive(life, cand) {
  /* 候选人眼下的真实底子：孩子读成员表，高管读花名册；人不在了明示 */
  if (cand.kind === 'child') {
    var m = _fdr2FindMember(life, cand.refId);
    if (!m) return { gone: true, ability: 0, horizon: 0 };
    return { gone: false, ability: m.ability, horizon: m.horizon, age: Math.floor(_fdr2MemberAge(m, _fdrDay())), career: m.career || null };
  }
  var emp = null;
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
      EMP.forEach(function (e) { if (e.id === cand.refId) emp = e; });
    }
  } catch (e) {}
  if (!emp) return { gone: true, ability: 0, perf: 0 };
  return { gone: false, ability: emp.ability || 0, perf: emp.perf || 0, level: emp.level, pos: emp.pos };
}
function _fdr2GradeOf(score) {
  var grades = FDR2_PARAMS.succession.grades;
  for (var i = 0; i < grades.length; i++) if (score >= grades[i].min) return grades[i].name;
  return '待培养';
}
function _fdr2CandidateView(life, cand) {
  var live = _fdr2CandidateLive(life, cand);
  var done = cand.rotations.filter(function (r) { return r.status === '已结业'; });
  var active = null;
  cand.rotations.forEach(function (r) { if (r.status === '轮岗中') active = r; });
  var nextStage = null;
  FDR2_PARAMS.succession.stages.forEach(function (st) {
    if (!nextStage && !cand.rotations.some(function (r) { return r.stageId === st.id; })) nextStage = st;
  });
  return {
    id: cand.id, kind: cand.kind, name: cand.name, enrolledDay: cand.enrolledDay,
    gone: live.gone,
    goneNote: live.gone ? (cand.kind === 'child' ? '家里成员表里找不到这个人了' : '已经不在公司花名册里了，培养记录留着，人选要重新考虑') : null,
    ability: Math.round(live.ability || 0),
    horizon: live.horizon != null ? Math.round(live.horizon) : null,
    perf: live.perf != null ? Math.round(live.perf) : null,
    grade: cand.grade,
    rotationsDone: done.length,
    rotations: cand.rotations.map(function (r) {
      var st = _fdr2InList(FDR2_PARAMS.succession.stages, r.stageId);
      return { stageId: r.stageId, stageName: st ? st.name : r.stageId, startDay: r.startDay, dueDay: r.dueDay, status: r.status, score: r.score };
    }),
    activeRotation: active ? { stageId: active.stageId, dueDay: active.dueDay } : null,
    nextStage: (!active && nextStage) ? { id: nextStage.id, name: nextStage.name, desc: nextStage.desc } : null,
    assessments: cand.assessments.slice(-3),
    lastAssessDay: cand.lastAssessDay,
  };
}

/* ---- 个人资产配置：读真实个人资产分桶 ---- */
var FDR2_ALLOC_BUCKETS = [
  { id: 'cash', name: '现金', liquidNote: '随时能用' },
  { id: 'steady', name: '稳健理财', liquidNote: '货币/债券基金，赎回约 2 天到账' },
  { id: 'growth', name: '进取投资', liquidNote: '指数基金与个人证券，赎回约 2 天到账，涨跌大' },
  { id: 'house', name: '房产', liquidNote: '挂牌卖要 45–90 天，急售只给估值的 82%' },
  { id: 'other', name: '车与收藏', liquidNote: '挂牌卖要 2–4 周，急售只给估值的 82%' },
];
function _fdr2AllocRead(st) {
  var bucketsC = { cash: Math.max(0, _fdrBankC()), steady: 0, growth: _fdrSecValueC(), house: 0, other: 0 };
  var finAssets = { steady: [], growth: [] };
  (st.assets || []).forEach(function (a) {
    if (a.status !== '持有' && a.status !== '出售中') return;
    if (a.kind === 'fin') {
      var b = a.catalogId === 'fin-index' ? 'growth' : 'steady';
      bucketsC[b] += a.valueC || 0;
      if (a.status === '持有') finAssets[b].push(a);
    } else if (a.kind === 'house') bucketsC.house += a.valueC || 0;
    else bucketsC.other += a.valueC || 0;
  });
  var totalC = bucketsC.cash + bucketsC.steady + bucketsC.growth + bucketsC.house + bucketsC.other;
  var movableC = bucketsC.cash + bucketsC.steady + bucketsC.growth;
  return { bucketsC: bucketsC, totalC: totalC, movableC: movableC, finAssets: finAssets, secC: _fdrSecValueC() };
}
function _fdr2AllocView(st, succ) {
  var read = _fdr2AllocRead(st);
  var target = succ.allocTarget;
  var movable = read.movableC;
  function pctOf(c, base) { return base > 0 ? Math.round(c / base * 1000) / 10 : 0; }
  var buckets = FDR2_ALLOC_BUCKETS.map(function (b) {
    var c = read.bucketsC[b.id];
    var isMovable = ['cash', 'steady', 'growth'].indexOf(b.id) >= 0;
    return {
      id: b.id, name: b.name, amountYuan: _fdrY(c),
      pctOfTotal: pctOf(c, read.totalC),
      pctOfMovable: isMovable ? pctOf(c, movable) : null,
      targetPct: (target && isMovable) ? target[b.id] : null,
      deviationPp: (target && isMovable) ? Math.round((pctOf(c, movable) - target[b.id]) * 10) / 10 : null,
      liquidNote: b.liquidNote, movable: isMovable,
    };
  });
  var maxDev = 0;
  buckets.forEach(function (b) { if (b.deviationPp != null) maxDev = Math.max(maxDev, Math.abs(b.deviationPp)); });
  return {
    totalYuan: _fdrY(read.totalC), movableYuan: _fdrY(movable),
    buckets: buckets,
    target: target ? { cash: target.cash, steady: target.steady, growth: target.growth, day: target.day } : null,
    maxDeviationPp: Math.round(maxDev * 10) / 10,
    needsRebalance: !!target && maxDev >= FDR2_PARAMS.alloc.minDeviationPp,
    redeemFeeRate: FDR2_PARAMS.alloc.redeemFeeRate, buyFeeRate: FDR2_PARAMS.alloc.buyFeeRate,
    note: '再平衡只在现金和理财之间调；房产、车和收藏卖起来慢，真要动它们走挂牌出售，急售只给估值的 82%。',
    hist: succ.rebalanceHist.slice(-5),
  };
}

function _fdr2SuccessionView(v) {
  var succ = _fdr2NormSuccession(v.legacy.succession);
  var P = FDR2_PARAMS.succession;
  var pool = _fdr2CandidatePool(v.life);
  var enrolledIds = succ.plan ? succ.plan.candidates.map(function (c) { return c.id; }) : [];
  return {
    planStarted: !!succ.plan,
    planStartedDay: succ.plan ? succ.plan.startedDay : null,
    planSetupFeeYuan: P.planSetupFeeYuan, enrollFeeYuan: P.enrollFeeYuan,
    rotationFeeYuan: P.rotationFeeYuan, rotationDays: P.rotationDays,
    assessFeeYuan: P.assessFeeYuan, planBFeeYuan: P.planBFeeYuan,
    charterReviewFeeYuan: P.charterReviewFeeYuan,
    maxCandidates: P.maxCandidates,
    stages: P.stages.map(function (s) { return { id: s.id, name: s.name, desc: s.desc }; }),
    pool: pool.map(function (c) {
      return {
        id: c.id, kind: c.kind, name: c.name, title: c.title,
        ability: c.ability, horizon: c.horizon != null ? c.horizon : null,
        perf: c.perf != null ? c.perf : null, potential: c.potential || null,
        eligible: c.eligible, ineligibleReason: c.ineligibleReason,
        enrolled: enrolledIds.indexOf(c.id) >= 0,
      };
    }),
    candidates: succ.plan ? succ.plan.candidates.map(function (c) {
      var view = _fdr2CandidateView(v.life, c);
      var active = _fdr2ActivePilot(succ, c.id, null);
      var latest = _fdr2LatestPilot(succ, c.id);
      var ev = _fdr2LatestEval(succ, c.id);
      view.activePilot = active ? { pilotId: active.id, targetName: active.targetName, dueDay: active.dueDay, termForCandidate: active.termForCandidate } : null;
      view.latestPilot = latest ? { pilotId: latest.id, targetName: latest.targetName, status: latest.status, termForCandidate: latest.termForCandidate, report: latest.report } : null;
      /* v2.62 累计代管留档：派过几期、结了几期、成绩单合计与平均 */
      var pilotSum = _fdr2PilotSummary(succ, c.id);
      view.pilotTermCount = pilotSum.termCount;
      view.pilotSettledCount = pilotSum.settledCount;
      view.pilotTotalScore = pilotSum.totalScore;
      view.pilotAvgScore = pilotSum.avgScore;
      view.pilotBestScore = pilotSum.bestScore;
      view.pilotHistory = pilotSum.history;
      view.latestEval = ev ? { day: ev.day, mode: ev.mode, score: ev.score, conclusion: ev.conclusion } : null;
      view.pilotEligible = _fdr2GradeRank(c.grade) >= _fdr2GradeRank('可担一面') && !active;
      view.appointmentEligible = c.grade === '可接班' && !view.gone && !succ.appointment;
      return view;
    }) : [],
    planB: succ.plan && succ.plan.planB ? {
      candidateId: succ.plan.planB.candidateId,
      candidateName: (function () { var c = _fdr2FindCandidate(succ, succ.plan.planB.candidateId); return c ? c.name : succ.plan.planB.candidateId; })(),
      trigger: succ.plan.planB.trigger, day: succ.plan.planB.day,
    } : null,
    charterReviews: succ.charterReviews.slice(-5),
    alloc: _fdr2AllocView(v.st, succ),
    /* v2.61 接班人实战 */
    pilotDays: P.pilotDays, pilotFeeYuan: P.pilotFeeYuan,
    boardEvalFeeYuan: P.boardEvalFeeYuan, familyEvalFeeYuan: P.familyEvalFeeYuan,
    familyMeetingFeeYuan: P.familyMeetingFeeYuan,
    pilotTargets: fdr2PilotTargetsView(),
    pilots: succ.pilots.slice(-8),
    /* v2.62 每个摊子的历任代管留档，前后任成绩摆在一起对照（摊子停了也留着） */
    pilotHistoryByTarget: _fdr2PilotHistoryByTarget(succ),
    board: _fdr2BoardState(),
    boardEvals: succ.boardEvals.slice(-8),
    familyMeetings: succ.familyMeetings.slice(-4),
    nextFamilyMeetingDay: succ.familyMeetings.length
      ? succ.familyMeetings[succ.familyMeetings.length - 1].day + P.familyMeetingCooldownDays : null,
    /* v2.63 正式任命与退居二线（只读构造，默认没任命、退居二线关） */
    appointment: succ.appointment ? {
      candidateId: succ.appointment.candidateId, candidateName: succ.appointment.candidateName,
      kind: succ.appointment.kind, roleId: succ.appointment.roleId, roleName: succ.appointment.roleName,
      status: succ.appointment.status, appointedDay: succ.appointment.appointedDay,
      effectiveDay: succ.appointment.effectiveDay, completedDay: succ.appointment.completedDay,
      ceremonyFeeYuan: succ.appointment.ceremonyFeeYuan, ceremonyDays: succ.appointment.ceremonyDays,
      daysLeft: succ.appointment.status === '交接中' ? Math.max(0, succ.appointment.effectiveDay - _fdrDay()) : 0,
    } : null,
    appointmentRoles: P.appointmentRoles.map(function (r) {
      return { id: r.id, name: r.name, ceremonyFeeYuan: r.ceremonyFeeYuan, ceremonyDays: r.ceremonyDays, desc: r.desc };
    }),
    revokeAppointmentFeeYuan: P.revokeAppointmentFeeYuan,
    appointmentHist: succ.appointmentHist.slice(-8),
    /* v2.64 退居二线深化与任命后联动（只读构造，默认全空/关） */
    successorStyle: succ.appointment ? _fdr2SuccessorStyle(v.life, succ, succ.appointment) : null,
    appointmentGrade: (function () {
      if (!succ.appointment) return null;
      var c = _fdr2FindCandidate(succ, succ.appointment.candidateId);
      return c ? (c.grade || '未定级') : null;
    })(),
    appointmentAlert: succ.appointmentAlert ? {
      day: succ.appointmentAlert.day, candidateId: succ.appointmentAlert.candidateId,
      candidateName: succ.appointmentAlert.candidateName,
      gradeBefore: succ.appointmentAlert.gradeBefore, gradeAfter: succ.appointmentAlert.gradeAfter,
      status: succ.appointmentAlert.status, observeUntilDay: succ.appointmentAlert.observeUntilDay,
      observeDays: P.alertObserveDays, note: succ.appointmentAlert.note,
      delegateLimit: succ.appointmentAlert.delegateLimit || 'normal',
      delegateLimitName: _fdr2DelegateLimitName(succ.appointmentAlert.delegateLimit),
      delegateLimitOptions: P.delegateLimits.map(function (l) {
        return { id: l.id, name: l.name, desc: l.desc, current: (succ.appointmentAlert.delegateLimit || 'normal') === l.id };
      }),
    } : null,
    backstageLog: succ.backstageLog.slice(-8),
    /* v2.66 代行日志按种类翻看（只管展示）与限制自动
     * 失效的提示（失效那一回留下的，界面明示）。 */
    delegateLog: _fdr2DelegateLogView(succ),
    delegateLimitNotice: succ.delegateLimitNotice ? {
      day: succ.delegateLimitNotice.day,
      candidateId: succ.delegateLimitNotice.candidateId,
      candidateName: succ.delegateLimitNotice.candidateName,
      previousLimit: succ.delegateLimitNotice.previousLimit,
      previousLimitName: _fdr2DelegateLimitName(succ.delegateLimitNotice.previousLimit),
      reason: succ.delegateLimitNotice.reason,
      note: succ.delegateLimitNotice.note,
      /* v2.67 你亲手收起过这条提示：卡上不再摆，留档还在 */
      dismissed: succ.delegateLimitNotice.dismissedDay != null,
      dismissedDay: succ.delegateLimitNotice.dismissedDay != null
        ? succ.delegateLimitNotice.dismissedDay : null,
    } : null,
    /* v2.67 你亲手拍板放行的大事，最近若干笔；没确认过是空表。
     * v2.68 亲政留档开关默认关，亲政办的与退居确认的分开数。 */
    majorConfirmLog: (succ.majorConfirmLog || []).slice(-10),
    majorConfirmCount: (succ.majorConfirmLog || []).length,
    majorConfirmReignRecordOn: succ.majorConfirmReignRecord === true,
    majorConfirmReignCount: (succ.majorConfirmLog || []).filter(function (e) {
      return e.mode === 'reign'; }).length,
    majorConfirmBackstageCount: (succ.majorConfirmLog || []).filter(function (e) {
      return e.mode !== 'reign'; }).length,
    advisor: {
      feeYuan: P.advisorFeeYuan, cooldownDays: P.advisorCooldownDays, energyCost: P.advisorEnergyCost,
      energyRecoverDaysPerPoint: P.advisorEnergyRecoverDaysPerPoint,
      energyRecoverDays: P.advisorEnergyCost * P.advisorEnergyRecoverDaysPerPoint,
      energyRemaining: _fdr2AdvisorEnergyRemaining(v.legacy, _fdrDay()),
      energyNote: '开一次顾问会议耗 ' + P.advisorEnergyCost + ' 点精力：当天就会跌下去，往后每 ' +
        P.advisorEnergyRecoverDaysPerPoint + ' 天养回 1 点，约 ' +
        (P.advisorEnergyCost * P.advisorEnergyRecoverDaysPerPoint) +
        ' 天养满；没养满之前，精力养不到退居二线的底线 ' + P.backstageEnergyFloor + '。',
      lastDay: succ.backstage && succ.backstage.lastAdvisorDay != null ? succ.backstage.lastAdvisorDay : null,
      nextDay: succ.backstage && succ.backstage.lastAdvisorDay != null
        ? succ.backstage.lastAdvisorDay + P.advisorCooldownDays : null,
      canHold: !!(succ.backstage && succ.backstage.on && succ.appointment && succ.appointment.status === '在任' &&
        (succ.backstage.lastAdvisorDay == null || _fdrDay() - succ.backstage.lastAdvisorDay >= P.advisorCooldownDays)),
      log: succ.advisorLog.slice(-4),
    },
    majorMatters: _fdr2MajorMattersView(succ),
    backstage: {
      on: !!(succ.backstage && succ.backstage.on),
      sinceDay: succ.backstage && succ.backstage.on ? succ.backstage.sinceDay : null,
      canToggle: !!(succ.appointment && succ.appointment.status === '在任'),
      energyFloor: succ.backstage && succ.backstage.on ? P.backstageEnergyFloor : FDR2_PARAMS.energyFloor,
      /* v2.65 眼下代行对来客的影响（亲政/暂停时为零），与限制档 */
      delegateLimit: _fdr2EffectiveDelegateLimit(succ),
      delegateLimitName: _fdr2DelegateLimitName(_fdr2EffectiveDelegateLimit(succ)),
      opsFactor: _fdr2DelegatedOpsOf(v.life, succ).factor,
      opsDelta: _fdr2DelegatedOpsOf(v.life, succ).delta,
      opsNote: _fdr2DelegatedOpsNote(v.life, succ),
      note: succ.backstage && succ.backstage.on
        ? '你退居二线了：日常决策由' + succ.appointment.candidateName + '代行，你只看大事；歇得着了，精力不再往下掉（回落底线 ' + P.backstageEnergyFloor + '，平常是 ' + FDR2_PARAMS.energyFloor + '）。随时可以恢复亲政。'
        : '你还在亲政：日常决策都过你的手，精力忙起来会往下掉。有人正式在任后，可以退居二线歇一歇。',
    },
  };
}
/* 查看传承/代管总览时，先把已到期还没出成绩单的代管结算掉（v2.62）：
 * 没有到期的照旧只读构造、不落键；有到期的才落键结算，重复查看不重复算。 */
function fdr2SuccessionOverview() {
  fdr2LazySettleDuePilots();
  fdr2LazySettleSuccessionLinkage(); // 交接到期、定级预警、离开名单、每周代行一并对齐
  return _fdr2SuccessionView(_fdr2Peek());
}

/* ---- ① 接班人培养计划动作 ---- */
function fdr2StartSuccessionPlan() {
  var peek = _fdr2Peek();
  if (peek.legacy.succession.plan) return { ok: false, reason: '接班人培养计划已经在走了' };
  var fee = FDR2_PARAMS.succession.planSetupFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '把接班人培养计划定下来');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.legacy.succession.plan = { startedDay: today, candidates: [], planB: null };
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), '接班人培养计划定下来了：请顾问费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出。往后挑人、轮岗、考核都按这个计划走，家业交到谁手里，提前几年就开始准备。');
  _fdrEmit();
  return { ok: true, feeYuan: fee, note: '接班人培养计划定下来了，先从名单里挑候选人' };
}
function fdr2EnrollSuccessor(candidateId) {
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  if (!succ.plan) return { ok: false, reason: '接班人培养计划还没定，先把计划定下来再挑人' };
  if (_fdr2FindCandidate(succ, candidateId)) return { ok: false, reason: '这个人已经在培养名单里了' };
  if (succ.plan.candidates.length >= FDR2_PARAMS.succession.maxCandidates) {
    return { ok: false, reason: '培养名单最多 ' + FDR2_PARAMS.succession.maxCandidates + ' 个人，摊子铺太大谁都培养不出来' };
  }
  var pool = _fdr2CandidatePool(peek.life);
  var entry = null;
  pool.forEach(function (c) { if (c.id === candidateId) entry = c; });
  if (!entry) return { ok: false, reason: '名单里没有这个人' };
  if (!entry.eligible) return { ok: false, reason: entry.ineligibleReason };
  var fee = FDR2_PARAMS.succession.enrollFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '给' + entry.name + '做入选测评');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.legacy.succession.plan.candidates.push({
    id: entry.id, kind: entry.kind, refId: entry.refId, name: entry.name,
    enrolledDay: today, rotations: [], assessments: [], grade: null, lastAssessDay: null,
  });
  if (entry.kind === 'child' && v.legacy.familyOffice.tier) {
    v.legacy.familyOffice.roles[entry.id] = 'successor';
  }
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), entry.name + '（' + entry.title + '）进了接班人培养名单，入选测评费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出。接下来按站轮岗历练，考核定级看真本事。');
  _fdrEmit();
  return { ok: true, candidateId: entry.id, name: entry.name, kind: entry.kind, feeYuan: fee, note: entry.name + '进了培养名单，接下来安排轮岗' };
}
function fdr2StartRotation(candidateId, stageId) {
  fdr2LazySettleDuePilots(); // 代管已到期就先出成绩单，别误拦轮岗
  var peek = _fdr2Peek();
  var cand = _fdr2FindCandidate(peek.legacy.succession, candidateId);
  if (!cand) return { ok: false, reason: '这个人不在培养名单里' };
  var live = _fdr2CandidateLive(peek.life, cand);
  if (live.gone) return { ok: false, reason: cand.name + '已经不在' + (cand.kind === 'child' ? '家里成员表' : '公司花名册') + '里了，轮岗安排不了' };
  if (cand.rotations.some(function (r) { return r.status === '轮岗中'; })) {
    return { ok: false, reason: cand.name + '正在轮岗中，这一站结业了再安排下一站' };
  }
  var piloting = _fdr2ActivePilot(peek.legacy.succession, candidateId, null);
  if (piloting) return { ok: false, reason: cand.name + '正在代管' + piloting.targetName + '，代管期满了再安排轮岗，一次只担一件事' };
  var nextStage = null;
  FDR2_PARAMS.succession.stages.forEach(function (st) {
    if (!nextStage && !cand.rotations.some(function (r) { return r.stageId === st.id; })) nextStage = st;
  });
  if (!nextStage) return { ok: false, reason: cand.name + '四站轮岗都走完了，接下来看考核定级' };
  if (stageId && stageId !== nextStage.id) {
    return { ok: false, reason: '轮岗要一站站来，' + cand.name + '下一站是「' + nextStage.name + '」，不能跳站' };
  }
  var fee = FDR2_PARAMS.succession.rotationFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '安排' + cand.name + '去「' + nextStage.name + '」轮岗');
  if (short) return short;
  var today = _fdrDay();
  var dueDay = today + FDR2_PARAMS.succession.rotationDays;
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var vc = _fdr2FindCandidate(v.legacy.succession, candidateId);
  vc.rotations.push({ stageId: nextStage.id, startDay: today, dueDay: dueDay, status: '轮岗中', score: null });
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), cand.name + '去「' + nextStage.name + '」轮岗了，为期 ' + FDR2_PARAMS.succession.rotationDays + ' 天，导师与培训费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出。' + nextStage.desc);
  _fdrEmit();
  return { ok: true, candidateId: candidateId, name: cand.name, stageId: nextStage.id, stageName: nextStage.name, dueDay: dueDay, feeYuan: fee, note: cand.name + '去「' + nextStage.name + '」轮岗了，' + FDR2_PARAMS.succession.rotationDays + ' 天后结业' };
}
function _fdr2TickSuccession(v, day, summary) {
  var succ = v.legacy.succession;
  if (!succ) return;
  /* v2.61 代管试点到期出成绩单（幂等：状态翻过去就不再结算） */
  var pilotSettled = [];
  (succ.pilots || []).forEach(function (pilot) {
    if (pilot.status !== '代管中' || day < pilot.dueDay) return;
    _fdr2SettlePilot(v, pilot, pilot.dueDay, false, day);
    pilotSettled.push({ pilotId: pilot.id, candidateId: pilot.candidateId, name: pilot.candidateName, targetName: pilot.targetName, score: pilot.report ? pilot.report.score : null });
  });
  if (pilotSettled.length) summary.successionPilots = pilotSettled;
  var apptDone = _fdr2SettleAppointment(v, day);
  if (apptDone) summary.successionAppointment = apptDone;
  /* v2.64 任命后联动：人离开名单自动撤销、定级掉档预警、退居二线每周代行 */
  if (succ.appointment) {
    var presence = _fdr2AppointmentPresence(v.life, succ);
    if (!presence.present) {
      summary.successionAutoRevoke = _fdr2AutoDisposeAppointment(v, day, presence.reason);
    } else {
      var alertChange = _fdr2SyncAppointmentAlert(v, day);
      if (alertChange) summary.successionAlert = alertChange;
      var delegated = _fdr2SettleDelegated(v, day);
      if (delegated.length) summary.successionDelegated = delegated;
    }
  }
  if (!succ.plan) return;
  var settled = [];
  succ.plan.candidates.forEach(function (cand) {
    cand.rotations.forEach(function (r) {
      if (r.status !== '轮岗中' || day < r.dueDay) return;
      var live = _fdr2CandidateLive(v.life, cand);
      var base = live.gone ? 50 : (live.ability || 50);
      var score = Math.max(30, Math.min(98, Math.round(base * 0.7 + 18 + (_fdrHash('rotation:' + cand.id + ':' + r.stageId + ':' + r.startDay) % 15))));
      r.status = '已结业'; r.score = score;
      /* 结业真长本事：孩子涨能力与见识，高管涨能力（封顶） */
      if (!live.gone && cand.kind === 'child') {
        var m = _fdr2FindMember(v.life, cand.refId);
        if (m) {
          m.ability = Math.min(100, Math.round((m.ability + 2.5) * 100) / 100);
          m.horizon = Math.min(100, Math.round((m.horizon + 2) * 100) / 100);
        }
      } else if (!live.gone && cand.kind === 'exec') {
        try {
          if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
            EMP.forEach(function (e) { if (e.id === cand.refId) e.ability = Math.min(98, (e.ability || 0) + 1); });
          }
        } catch (e) {}
      }
      var st = _fdr2InList(FDR2_PARAMS.succession.stages, r.stageId);
      _fdrLedger(v.st, day, 'succession', 0, cand.name + '在「' + (st ? st.name : r.stageId) + '」的轮岗结业了，带教评价 ' + score + ' 分。' +
        (score >= 80 ? '这一站学得很扎实，底下的人也服气。' : score >= 60 ? '该看的都看了，还得在实事上多磨。' : '这一站有点吃力，往后要多盯着些。'));
      settled.push({ candidateId: cand.id, name: cand.name, stageId: r.stageId, score: score });
    });
  });
  if (settled.length) summary.successionRotations = settled;
}
function fdr2AssessSuccessor(candidateId) {
  var peek = _fdr2Peek();
  var cand = _fdr2FindCandidate(peek.legacy.succession, candidateId);
  if (!cand) return { ok: false, reason: '这个人不在培养名单里' };
  var live = _fdr2CandidateLive(peek.life, cand);
  if (live.gone) return { ok: false, reason: cand.name + '已经不在' + (cand.kind === 'child' ? '家里成员表' : '公司花名册') + '里了，考核不了' };
  var done = cand.rotations.filter(function (r) { return r.status === '已结业'; });
  if (!done.length) return { ok: false, reason: cand.name + '一站轮岗都还没结业，先历练再考核，光看底子定不了级' };
  var today = _fdrDay();
  if (cand.lastAssessDay != null && today - cand.lastAssessDay < FDR2_PARAMS.succession.assessCooldownDays) {
    return { ok: false, reason: cand.name + '刚考核过没多久，隔 ' + FDR2_PARAMS.succession.assessCooldownDays + ' 天再考，中间先历练' };
  }
  var fee = FDR2_PARAMS.succession.assessFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '给' + cand.name + '做考核定级');
  if (short) return short;
  var rotAvg = done.reduce(function (n, r) { return n + (r.score || 0); }, 0) / done.length;
  var base = cand.kind === 'child'
    ? (live.ability || 0) * 0.55 + (live.horizon || 0) * 0.25
    : (live.ability || 0) * 0.55 + (live.perf || 0) * 0.25;
  var score = Math.max(0, Math.min(100, Math.round(base + rotAvg * 0.2 + done.length * 1.5)));
  var grade = _fdr2GradeOf(score);
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var vc = _fdr2FindCandidate(v.legacy.succession, candidateId);
  vc.assessments.push({ day: today, score: score, grade: grade });
  vc.grade = grade; vc.lastAssessDay = today;
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), '给' + cand.name + '做了考核定级：' + score + ' 分，定为「' + grade + '」（已结业 ' + done.length + ' 站轮岗，带教均分 ' + Math.round(rotAvg) + '）。考核费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出。');
  /* v2.64：任命者定级掉到「可接班」以下当场预警，回到门槛当场解除 */
  var alertChange = _fdr2SyncAppointmentAlert(v, today);
  _fdrEmit();
  return { ok: true, candidateId: candidateId, name: cand.name, score: score, grade: grade, rotationsDone: done.length, feeYuan: fee, appointmentAlert: v.legacy.succession.appointmentAlert, alertChange: alertChange, note: cand.name + '考核 ' + score + ' 分，定为「' + grade + '」' + (alertChange && alertChange.status && alertChange.candidateId === candidateId ? '；他身上有正式任命，定级预警已经留档，等你处置' : '') };
}
function fdr2SetSuccessionPlanB(candidateId, trigger) {
  var peek = _fdr2Peek();
  var cand = _fdr2FindCandidate(peek.legacy.succession, candidateId);
  if (!cand) return { ok: false, reason: '接班预案里的人要先在培养名单里' };
  if (!cand.grade || cand.grade === '待培养') {
    return { ok: false, reason: cand.name + '还没通过考核定级（现在是' + (cand.grade || '未定级') + '），预案里托付的人要先证明担得起' };
  }
  var live = _fdr2CandidateLive(peek.life, cand);
  if (live.gone) return { ok: false, reason: cand.name + '已经不在' + (cand.kind === 'child' ? '家里成员表' : '公司花名册') + '里了，预案托付不了' };
  trigger = String(trigger || '创始人暂时不能理事时').slice(0, 60);
  var fee = FDR2_PARAMS.succession.planBFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '把接班预案落纸');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  v.legacy.succession.plan.planB = { candidateId: candidateId, trigger: trigger, day: today };
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), '接班预案落纸了：' + trigger + '，由' + cand.name + '（考核定级「' + cand.grade + '」）临时接手理事，律师费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出。真到了那一天，公司不至于群龙无首。');
  _fdrEmit();
  return { ok: true, candidateId: candidateId, name: cand.name, grade: cand.grade, trigger: trigger, feeYuan: fee, note: '接班预案定好了：' + trigger + '，由' + cand.name + '临时接手' };
}

/* ---- v2.61 接班人实战：代管试点 / 董事会评估 / 家族会议 ----
 * 轮岗是跟人学，代管是真担事：考核到「可担一面」以上的人，派去代管
 * 一个真实在运作的区域总部、已登记子公司或海外店，90 天后拿成绩单。
 * 没有真实对象就明说、拒绝，绝不编一个摊子出来。导师与审计费、评估费、
 * 会议费全从个人账户出，公司现金一分不动。 */
var FDR2_CLUSTER_NAMES = { gba: '粤港澳大湾区', yrd: '长三角', jjj: '京津冀' };
var FDR2_MARKET_NAMES = { singapore: '新加坡', bangkok: '曼谷', kualalumpur: '吉隆坡', sydney: '悉尼' };
function _fdr2GameState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _fdr2NumOrNull(v) { return (typeof v === 'number' && isFinite(v)) ? Math.round(v) : null; }
function _fdr2GradeRank(grade) {
  var order = ['待培养', '可担一面', '接班梯队', '可接班'];
  return order.indexOf(grade);
}
/* 眼下真能派去代管的摊子：只读各家的账，读不到就不列、不编。
 * 已登记成子公司的区域/海外店只以子公司面目出现，同一摊生意不列两遍。 */
function _fdr2PilotTargets() {
  var st = _fdr2GameState();
  var out = [];
  if (!st) return out;
  var registeredSources = {};
  var subs = (st.groupfin && Array.isArray(st.groupfin.subs)) ? st.groupfin.subs : [];
  subs.forEach(function (sub) {
    if (!sub || !sub.active || !sub.id || !sub.name) return;
    if (sub.sourceId) registeredSources[sub.sourceId] = true;
    out.push({
      id: 'sub:' + sub.id, kind: 'subsidiary', kindName: '子公司', name: String(sub.name),
      snapshot: {
        headlineLabel: '子公司账上现金', headlineYuan: _fdr2NumOrNull(sub.cashYuan),
        lines: [
          { label: '账上现金', valueYuan: _fdr2NumOrNull(sub.cashYuan), note: '' },
          { label: '欠着的管理费', valueYuan: _fdr2NumOrNull(sub.arrearsYuan), note: '' },
          { label: '已交管理费', valueYuan: _fdr2NumOrNull(sub.mgmtFeesPaidYuan), note: '' },
          { label: '已分回母公司的红', valueYuan: _fdr2NumOrNull(sub.dividendsPaidYuan), note: '' },
        ],
      },
    });
  });
  var clusters = (st.region && st.region.clusters && typeof st.region.clusters === 'object') ? st.region.clusters : {};
  Object.keys(FDR2_CLUSTER_NAMES).forEach(function (cid) {
    var rec = clusters[cid];
    if (!rec || !rec.active || registeredSources['region:' + cid]) return;
    var storeCount = null;
    try {
      if (typeof regionOverview === 'function') {
        regionOverview().clusters.forEach(function (c) { if (c.id === cid) storeCount = _fdr2NumOrNull(c.storeCount); });
      }
    } catch (e) {}
    out.push({
      id: 'region:' + cid, kind: 'region', kindName: '区域总部', name: FDR2_CLUSTER_NAMES[cid] + '区域总部',
      snapshot: {
        headlineLabel: '区域协同省下的钱（累计）', headlineYuan: _fdr2NumOrNull(rec.savingsGot),
        lines: [
          { label: '这一片的门店', valueYuan: null, note: storeCount == null ? '暂无' : storeCount + ' 家' },
          { label: '协同省下的钱（累计）', valueYuan: _fdr2NumOrNull(rec.savingsGot), note: '' },
          { label: '已交运营费', valueYuan: _fdr2NumOrNull(rec.feesPaid), note: '' },
          { label: '欠着的运营费', valueYuan: _fdr2NumOrNull(rec.arrears), note: '' },
        ],
      },
    });
  });
  var ov = (st.overseas && typeof st.overseas === 'object') ? st.overseas : null;
  var stores = ov ? (Array.isArray(ov.stores) ? ov.stores : (ov.store ? [ov.store] : [])) : [];
  stores.forEach(function (store) {
    if (!store || (store.status !== 'open' && store.status !== 'paused')) return;
    var market = FDR2_MARKET_NAMES[store.marketId];
    if (!market) return;
    var storeKey = store.id ? String(store.id) : ('ov-store-' + (_fdr2NumOrNull(store.storeNo) || 1));
    if (registeredSources['overseas:' + storeKey]) return;
    var t = (store.totals && typeof store.totals === 'object') ? store.totals : null;
    var no = _fdr2NumOrNull(store.storeNo) || 1;
    out.push({
      id: 'overseas:' + storeKey, kind: 'overseas', kindName: '海外店',
      name: '行无疆·' + market + (no > 1 ? no + '店' : '') + '（海外店）',
      snapshot: {
        headlineLabel: '开业以来净赚（累计）', headlineYuan: t ? _fdr2NumOrNull(t.netCny) : null,
        lines: [
          { label: '累计营收', valueYuan: t ? _fdr2NumOrNull(t.revenueCny) : null, note: '' },
          { label: '累计净赚', valueYuan: t ? _fdr2NumOrNull(t.netCny) : null, note: '' },
          { label: '店里欠着的钱', valueYuan: _fdr2NumOrNull(store.debtCny), note: '' },
        ],
      },
    });
  });
  return out;
}
/* 一期代管的留档行：每期独立快照与成绩单，累计与对照都从这里派生 */
function _fdr2PilotHistoryRow(p) {
  return {
    pilotId: p.id, candidateId: p.candidateId, candidateName: p.candidateName,
    targetId: p.targetId, targetName: p.targetName,
    termForCandidate: p.termForCandidate, termForTarget: p.termForTarget,
    prevCandidatePilotId: p.prevCandidatePilotId || null,
    prevTargetPilotId: p.prevTargetPilotId || null,
    startDay: p.startDay, dueDay: p.dueDay, endDay: p.endDay, settledDay: p.settledDay,
    status: p.status, feeYuan: p.feeYuan, refundYuan: p.refundYuan,
    feeTailYuan: p.feeTailYuan,
    before: p.before, after: p.after,
    score: p.report ? p.report.score : null,
    headlineDeltaYuan: p.report ? p.report.headlineDeltaYuan : null,
    abilityGain: p.report ? p.report.abilityGain : 0,
    horizonGain: p.report ? p.report.horizonGain : 0,
    report: p.report,
  };
}
function _fdr2PilotSummary(succ, candidateId) {
  var history = (succ.pilots || []).filter(function (p) { return p.candidateId === candidateId; })
    .map(_fdr2PilotHistoryRow);
  var settled = history.filter(function (r) { return r.status !== '代管中' && r.score != null; });
  var total = settled.reduce(function (n, r) { return n + r.score; }, 0);
  return {
    termCount: history.length,
    settledCount: settled.length,
    totalScore: total,
    avgScore: settled.length ? Math.round(total / settled.length * 10) / 10 : null,
    bestScore: settled.length ? Math.max.apply(null, settled.map(function (r) { return r.score; })) : null,
    history: history,
  };
}
function _fdr2PilotHistoryByTarget(succ) {
  var byTarget = {}, order = [];
  (succ.pilots || []).forEach(function (p) {
    if (!byTarget[p.targetId]) {
      byTarget[p.targetId] = { targetId: p.targetId, targetName: p.targetName, terms: [] };
      order.push(p.targetId);
    }
    byTarget[p.targetId].targetName = p.targetName;
    byTarget[p.targetId].terms.push(_fdr2PilotHistoryRow(p));
  });
  return order.map(function (id) { return byTarget[id]; });
}
function fdr2PilotTargetsView() {
  fdr2LazySettleDuePilots(); // 到期的先出成绩单，这一摊才看得出眼下归谁担
  var peek = _fdr2Peek();
  return _fdr2PilotTargets().map(function (t) {
    var busy = null;
    var history = [];
    peek.legacy.succession.pilots.forEach(function (p) {
      if (p.targetId !== t.id) return;
      history.push(_fdr2PilotHistoryRow(p));
      if (p.status === '代管中') busy = p;
    });
    var settled = history.filter(function (r) { return r.status !== '代管中'; });
    return {
      id: t.id, kind: t.kind, kindName: t.kindName, name: t.name, snapshot: t.snapshot,
      busyBy: busy ? busy.candidateName : null,
      termCount: history.length, history: history,
      lastPilot: settled.length ? settled[settled.length - 1] : null,
    };
  });
}
/* v2.62 懒结算：已到期、还没出成绩单的代管，在查看总览（或再派下一期）时
 * 就地结算——成绩单、本事与见识涨幅都按期满口径；导师与审计费派出去时
 * 已一次付清，收尾没有尾款、绝不重复扣钱，更不动公司现金。没有到期的
 * 直接返回、不落键（默认开局与平常查看零变化）；状态翻过去后重复调用
 * 找不到待结算的，自然幂等。 */
function fdr2LazySettleDuePilots() {
  var today = _fdrDay();
  var peek = _fdr2Peek();
  var due = (peek.legacy.succession.pilots || []).some(function (p) {
    return p.status === '代管中' && today >= p.dueDay;
  });
  if (!due) return [];
  var v = _fdr2Ensure();
  var settled = [];
  (v.legacy.succession.pilots || []).forEach(function (pilot) {
    if (pilot.status !== '代管中' || today < pilot.dueDay) return;
    _fdr2SettlePilot(v, pilot, pilot.dueDay, false, today);
    settled.push({
      pilotId: pilot.id, candidateId: pilot.candidateId, name: pilot.candidateName,
      targetId: pilot.targetId, targetName: pilot.targetName,
      termForCandidate: pilot.termForCandidate, termForTarget: pilot.termForTarget,
      score: pilot.report ? pilot.report.score : null,
      abilityGain: pilot.report ? pilot.report.abilityGain : 0,
      horizonGain: pilot.report ? pilot.report.horizonGain : 0,
      feeTailYuan: 0,
    });
  });
  return settled;
}
function _fdr2ActivePilot(succ, candidateId, targetId) {
  var found = null;
  (succ.pilots || []).forEach(function (p) {
    if (p.status !== '代管中') return;
    if (candidateId && p.candidateId === candidateId) found = p;
    if (targetId && p.targetId === targetId) found = p;
  });
  return found;
}
function _fdr2LatestPilot(succ, candidateId) {
  var found = null;
  (succ.pilots || []).forEach(function (p) {
    if (p.candidateId === candidateId && p.status !== '代管中') found = p;
  });
  return found;
}
function _fdr2LatestEval(succ, candidateId) {
  var found = null;
  (succ.boardEvals || []).forEach(function (e) { if (e.candidateId === candidateId) found = e; });
  return found;
}
function fdr2StartSuccessionPilot(candidateId, targetId) {
  fdr2LazySettleDuePilots(); // 上一期到期了先出成绩单，再派下一期不被误拦
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  var cand = _fdr2FindCandidate(succ, candidateId);
  if (!cand) return { ok: false, reason: '这个人不在培养名单里，先进名单、轮岗、考核，再谈代管' };
  if (_fdr2GradeRank(cand.grade) < _fdr2GradeRank('可担一面')) {
    return { ok: false, reason: cand.name + '考核定级是「' + (cand.grade || '未定级') + '」，代管一摊生意要先到「可担一面」——先轮岗考核，把本事练出来再派出去' };
  }
  var live = _fdr2CandidateLive(peek.life, cand);
  if (live.gone) return { ok: false, reason: cand.name + '已经不在' + (cand.kind === 'child' ? '家里成员表' : '公司花名册') + '里了，派不出去' };
  if (cand.rotations.some(function (r) { return r.status === '轮岗中'; })) {
    return { ok: false, reason: cand.name + '正在轮岗中，这一站结业了再派去代管，一次只担一件事' };
  }
  var mine = _fdr2ActivePilot(succ, candidateId, null);
  if (mine) return { ok: false, reason: cand.name + '正在代管' + mine.targetName + '，这一期到期或叫停了再派下一摊' };
  var targets = _fdr2PilotTargets();
  if (!targets.length) {
    return { ok: false, reason: '眼下没有真能派去代管的摊子：还没有设立区域总部、没有登记子公司、也没有开业的海外店。先把这些生意办起来，再派人去代管——不拿编出来的摊子练人' };
  }
  var target = null;
  targets.forEach(function (t) { if (t.id === targetId) target = t; });
  if (!target) return { ok: false, reason: '要代管的这个摊子眼下不存在或已经停了，换一个真在运作的' };
  var busy = _fdr2ActivePilot(succ, null, targetId);
  if (busy) return { ok: false, reason: target.name + '正由' + busy.candidateName + '代管着，一摊生意不能两个人同时当家' };
  var fee = FDR2_PARAMS.succession.pilotFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '派' + cand.name + '去代管' + target.name + '（导师陪跑与审计费）');
  if (short) return short;
  var today = _fdrDay();
  var dueDay = today + FDR2_PARAMS.succession.pilotDays;
  /* v2.62 多期：这是他第几期、这一摊的第几任，上一期与上一任的成绩单
   * 都留着对照；每一期单独记派出去那天的经营数，单独出成绩单。 */
  var prevCandidatePilot = null, prevTargetPilot = null, candTerms = 0, targetTerms = 0;
  succ.pilots.forEach(function (p) {
    if (p.candidateId === candidateId) { candTerms++; prevCandidatePilot = p; }
    if (p.targetId === targetId) { targetTerms++; prevTargetPilot = p; }
  });
  var termForCandidate = candTerms + 1, termForTarget = targetTerms + 1;
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var pilot = {
    id: 'pilot-' + today + '-' + (v.legacy.succession.pilots.length + 1) + '-' + (_fdrHash('pilot:' + candidateId + ':' + targetId + ':' + today + ':' + termForCandidate + ':' + termForTarget) % 10000),
    candidateId: candidateId, candidateName: cand.name,
    targetId: target.id, targetKind: target.kind, targetName: target.name,
    startDay: today, dueDay: dueDay, endDay: null, settledDay: null, status: '代管中',
    termForCandidate: termForCandidate, termForTarget: termForTarget,
    prevCandidatePilotId: prevCandidatePilot ? prevCandidatePilot.id : null,
    prevTargetPilotId: prevTargetPilot ? prevTargetPilot.id : null,
    feeYuan: fee, refundYuan: 0, feeTailYuan: null, before: target.snapshot, after: null, report: null,
  };
  v.legacy.succession.pilots.push(pilot);
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), cand.name + '（考核定级「' + cand.grade + '」）派去代管' + target.name + '了' +
    (termForCandidate > 1 ? '，这是他代管的第 ' + termForCandidate + ' 期' : '') +
    (prevTargetPilot && prevTargetPilot.candidateId !== candidateId ? '，上一任是' + prevTargetPilot.candidateName + '（成绩单 ' + (prevTargetPilot.report ? prevTargetPilot.report.score : '暂无') + ' 分）' : '') +
    '，为期 ' + FDR2_PARAMS.succession.pilotDays + ' 天。导师陪跑与审计费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出，公司账上不动——练接班人是家里的事，不占公司的钱。派出去那天' + target.snapshot.headlineLabel + '是 ' + (target.snapshot.headlineYuan == null ? '暂无记录' : _fdrMoneyTxt(target.snapshot.headlineYuan)) + '，到期拿成绩单对照。');
  _fdrEmit();
  return {
    ok: true, pilotId: pilot.id, candidateId: candidateId, name: cand.name,
    targetId: target.id, targetName: target.name, dueDay: dueDay, feeYuan: fee,
    termForCandidate: termForCandidate, termForTarget: termForTarget,
    prevCandidatePilot: prevCandidatePilot ? _fdr2PilotHistoryRow(prevCandidatePilot) : null,
    prevTargetPilot: prevTargetPilot ? _fdr2PilotHistoryRow(prevTargetPilot) : null,
    before: target.snapshot,
    note: cand.name + '去代管' + target.name + '了' + (termForCandidate > 1 ? '（第 ' + termForCandidate + ' 期）' : '') + '，' + FDR2_PARAMS.succession.pilotDays + ' 天后出成绩单',
  };
}
/* v2.62 续期：上一期出完成绩单后，再派同一摊子接着担，或换一个真在
 * 运作的摊子轮换着练。摊子没了/眼下没有真摊子，照旧明说拒绝、不编；
 * 每一期的导师与审计费照旧只从个人账户出。 */
function fdr2RenewSuccessionPilot(pilotId, targetId) {
  fdr2LazySettleDuePilots();
  var peek = _fdr2Peek();
  var prev = null;
  peek.legacy.succession.pilots.forEach(function (p) { if (p.id === pilotId) prev = p; });
  if (!prev) return { ok: false, reason: '没有这一期代管，续期无从谈起' };
  if (prev.status === '代管中') {
    return { ok: false, reason: prev.candidateName + '这一期代管还没到期，等成绩单出来再续下一期' };
  }
  var nextTargetId = targetId || prev.targetId;
  var r = fdr2StartSuccessionPilot(prev.candidateId, nextTargetId);
  if (!r.ok) return r;
  r.renewedFromPilotId = prev.id;
  r.previousScore = prev.report ? prev.report.score : null;
  r.rotated = nextTargetId !== prev.targetId;
  r.note = prev.candidateName + (r.rotated ? '换到' + r.targetName + '接着代管' : '再派' + r.targetName + '接着代管') +
    '，这是第 ' + r.termForCandidate + ' 期，' + FDR2_PARAMS.succession.pilotDays + ' 天后出这一期的成绩单' +
    (r.previousScore != null ? '（上一期成绩单 ' + r.previousScore + ' 分，留着对照）' : '');
  return r;
}
/* 代管收尾：读对象眼下的真实数与派出去那天对照，成绩单留档，人真长本事。
 * 对象中途停了/账读不到了，after 明示暂无，不拿旧数冒充。 */
function _fdr2SettlePilot(v, pilot, endDay, stopped, settledDay) {
  if (pilot.status !== '代管中') return pilot; // 已出过成绩单，绝不重复结算、重复涨本事
  var target = null;
  _fdr2PilotTargets().forEach(function (t) { if (t.id === pilot.targetId) target = t; });
  pilot.after = target ? target.snapshot : null;
  pilot.endDay = endDay;
  pilot.settledDay = (typeof settledDay === 'number') ? settledDay : endDay;
  pilot.status = stopped ? '已叫停' : '已期满';
  pilot.feeTailYuan = 0; // 导师与审计费派出去时一次付清，收尾没有尾款另扣
  var served = Math.max(0, Math.min(FDR2_PARAMS.succession.pilotDays, endDay - pilot.startDay));
  var ratio = served / FDR2_PARAMS.succession.pilotDays;
  var cand = _fdr2FindCandidate(v.legacy.succession, pilot.candidateId);
  var live = cand ? _fdr2CandidateLive(v.life, cand) : { gone: true, ability: 50 };
  var delta = (pilot.before && pilot.before.headlineYuan != null && pilot.after && pilot.after.headlineYuan != null)
    ? pilot.after.headlineYuan - pilot.before.headlineYuan : null;
  var deltaPts = delta == null ? 0 : Math.max(-10, Math.min(10, Math.round(delta / 20000)));
  var score = Math.max(30, Math.min(98, Math.round((live.ability || 50) * 0.7 + 16 + deltaPts +
    (_fdrHash('pilot-score:' + pilot.id) % 11) - (stopped ? 4 : 0))));
  var abilityGain = 0, horizonGain = 0;
  if (cand && !live.gone && cand.kind === 'child') {
    abilityGain = Math.round(3 * ratio * 10) / 10;
    horizonGain = Math.round(3 * ratio * 10) / 10;
    var m = _fdr2FindMember(v.life, cand.refId);
    if (m) {
      m.ability = Math.min(100, Math.round((m.ability + abilityGain) * 100) / 100);
      m.horizon = Math.min(100, Math.round((m.horizon + horizonGain) * 100) / 100);
    }
  } else if (cand && !live.gone && cand.kind === 'exec') {
    abilityGain = Math.round(2 * ratio * 10) / 10;
    try {
      if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
        EMP.forEach(function (e) { if (e.id === cand.refId) e.ability = Math.min(98, (e.ability || 0) + abilityGain); });
      }
    } catch (e) {}
  }
  var headlineTxt = pilot.before ? pilot.before.headlineLabel : '经营数';
  var compareTxt = delta == null
    ? headlineTxt + '派出去那天与收尾这天有一头暂无记录，对照不了，成绩单只看带教与审计的评价'
    : headlineTxt + '从 ' + _fdrMoneyTxt(pilot.before.headlineYuan) + ' 变成 ' + _fdrMoneyTxt(pilot.after.headlineYuan) + '（' + (delta >= 0 ? '多了 ' : '少了 ') + _fdrMoneyTxt(Math.abs(delta)) + '）';
  pilot.report = {
    score: score, headlineDeltaYuan: delta, abilityGain: abilityGain, horizonGain: horizonGain,
    feeTailYuan: 0,
    note: pilot.candidateName + '代管' + pilot.targetName + (stopped ? '提前叫停' : '期满') +
      (pilot.termForCandidate > 1 ? '（第 ' + pilot.termForCandidate + ' 期）' : '') +
      '，实际担了 ' + served + ' 天。' + compareTxt + '。成绩单 ' + score + ' 分' +
      (score >= 80 ? '，这一摊交到手里让人放心。' : score >= 60 ? '，担得起事，还有要磨的地方。' : '，这一摊担得吃力，往后派活要掂量。') +
      (!stopped && pilot.feeYuan > 0 ? '导师与审计费派出去时已一次付清，这一期收尾不再另扣。' : ''),
  };
  _fdrLedger(v.st, endDay, 'succession', 0, pilot.report.note + '本事' + (abilityGain ? '涨了 ' + abilityGain + ' 分' : '没怎么涨') + (horizonGain ? '，见识涨了 ' + horizonGain + ' 分' : '') + '。');
  return pilot;
}
function fdr2StopSuccessionPilot(pilotId) {
  var peek = _fdr2Peek();
  var pilot = null;
  peek.legacy.succession.pilots.forEach(function (p) { if (p.id === pilotId) pilot = p; });
  if (!pilot) return { ok: false, reason: '没有这一期代管' };
  if (pilot.status !== '代管中') return { ok: false, reason: '这一期代管已经' + (pilot.status === '已期满' ? '期满出成绩单了' : '叫停过了') };
  var today = _fdrDay();
  var served = Math.max(0, Math.min(FDR2_PARAMS.succession.pilotDays, today - pilot.startDay));
  var remain = FDR2_PARAMS.succession.pilotDays - served;
  var refund = Math.round(pilot.feeYuan * remain / FDR2_PARAMS.succession.pilotDays);
  var v = _fdr2Ensure();
  var vp = null;
  v.legacy.succession.pilots.forEach(function (p) { if (p.id === pilotId) vp = p; });
  if (refund > 0) _fdrBankAddC(_fdrC(refund));
  vp.refundYuan = refund;
  _fdr2SettlePilot(v, vp, today, true);
  _fdrLedger(v.st, today, 'succession', _fdrC(refund), pilot.candidateName + '代管' + pilot.targetName + '提前叫停：担了 ' + served + ' 天，导师与审计费按天结算，已花的 ' + _fdrMoneyTxt(pilot.feeYuan - refund) + ' 不退，没走完的 ' + remain + ' 天退回个人账户 ' + _fdrMoneyTxt(refund) + '。');
  _fdrEmit();
  return { ok: true, pilotId: pilotId, servedDays: served, feeYuan: pilot.feeYuan, spentYuan: pilot.feeYuan - refund, refundYuan: refund, report: vp.report, note: '代管叫停了，担了 ' + served + ' 天，退回 ' + _fdrMoneyTxt(refund) + ' 到个人账户' };
}
/* 董事会眼下立没立：只读治理账，任期满了没改选的按没法评估算 */
function _fdr2BoardState() {
  var st = _fdr2GameState();
  var board = (st && st.governance && st.governance.board && typeof st.governance.board === 'object')
    ? st.governance.board : null;
  if (!board) return { hasBoard: false, expired: false, seats: 0, note: '董事会还没立起来' };
  var seats = Array.isArray(board.seats) ? board.seats.filter(function (s) { return s && !s.vacant; }).length : 0;
  var expired = typeof board.termEndDay === 'number' && _fdrDay() > board.termEndDay;
  return {
    hasBoard: !expired, expired: expired, seats: seats,
    establishedDay: (typeof board.establishedDay === 'number') ? board.establishedDay : null,
    termEndDay: (typeof board.termEndDay === 'number') ? board.termEndDay : null,
    note: expired ? '这一届董事会任期已满、还没改选，眼下请不动它评估' : '董事会立着，在任董事 ' + seats + ' 位',
  };
}
/* 请董事会评估接班人：没立董事会（或任期已满）时明示改走家族评估——
 * 家里长辈加顾问看人，分量不如董事会，结论最高到「接班梯队」，
 * 「可接班」这一档要等董事会立起来再评。结论直接改接班定级，留档。 */
function fdr2BoardEvalSuccessor(candidateId) {
  fdr2LazySettleDuePilots(); // 代管到期先出成绩单，评估才有这一期的实事可看
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  var cand = _fdr2FindCandidate(succ, candidateId);
  if (!cand) return { ok: false, reason: '这个人不在培养名单里' };
  var live = _fdr2CandidateLive(peek.life, cand);
  if (live.gone) return { ok: false, reason: cand.name + '已经不在' + (cand.kind === 'child' ? '家里成员表' : '公司花名册') + '里了，评估不了' };
  var active = _fdr2ActivePilot(succ, candidateId, null);
  if (active) return { ok: false, reason: cand.name + '正在代管' + active.targetName + '，等这一期出成绩单再评估，评估才有实事可看' };
  var pilot = _fdr2LatestPilot(succ, candidateId);
  if (!cand.grade && !pilot) return { ok: false, reason: cand.name + '还没考核定级、也没代管过一摊生意，先历练出成绩再请人评估' };
  var today = _fdrDay();
  var lastEval = _fdr2LatestEval(succ, candidateId);
  if (lastEval && today - lastEval.day < FDR2_PARAMS.succession.evalCooldownDays) {
    return { ok: false, reason: cand.name + '上次评估才过去 ' + (today - lastEval.day) + ' 天，隔 ' + FDR2_PARAMS.succession.evalCooldownDays + ' 天再评，中间先拿实事说话' };
  }
  var board = _fdr2BoardState();
  var mode = board.hasBoard ? 'board' : 'family';
  var fee = mode === 'board' ? FDR2_PARAMS.succession.boardEvalFeeYuan : FDR2_PARAMS.succession.familyEvalFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), (mode === 'board' ? '请董事会评估' : '请家里长辈和顾问评估') + cand.name);
  if (short) return short;
  var done = cand.rotations.filter(function (r) { return r.status === '已结业'; });
  var rotAvg = done.length ? done.reduce(function (n, r) { return n + (r.score || 0); }, 0) / done.length : 0;
  var base = cand.kind === 'child'
    ? (live.ability || 0) * 0.55 + (live.horizon || 0) * 0.25
    : (live.ability || 0) * 0.55 + (live.perf || 0) * 0.25;
  var raw = base + rotAvg * 0.2 + done.length * 1.5;
  if (pilot && pilot.report && pilot.report.score != null) raw = raw * 0.7 + pilot.report.score * 0.3;
  var score = Math.max(0, Math.min(100, Math.round(raw)));
  var conclusion = _fdr2GradeOf(score);
  var capped = false;
  if (mode === 'family' && conclusion === '可接班') { conclusion = '接班梯队'; capped = true; }
  var gradeBefore = cand.grade;
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var vc = _fdr2FindCandidate(v.legacy.succession, candidateId);
  vc.grade = conclusion;
  var modeTxt = mode === 'board'
    ? '董事会评估'
    : '家族评估（' + board.note + '，这次改走家族评估：家里长辈和顾问一起看人）';
  var record = {
    day: today, candidateId: candidateId, candidateName: cand.name, mode: mode, feeYuan: fee,
    score: score, conclusion: conclusion, gradeBefore: gradeBefore, gradeAfter: conclusion,
    pilotId: pilot ? pilot.id : null,
    note: modeTxt + '：' + cand.name + ' ' + score + ' 分，结论「' + conclusion + '」' +
      (pilot ? '（看了代管' + pilot.targetName + '的成绩单 ' + (pilot.report ? pilot.report.score : '暂无') + ' 分）' : '（还没代管过一摊生意，看的是轮岗与考核）') +
      (capped ? '。家族评估分量有限，「可接班」这一档要等董事会立起来再评，这次先到「接班梯队」' : '') +
      '。接班定级由「' + (gradeBefore || '未定级') + '」改成「' + conclusion + '」。',
  };
  v.legacy.succession.boardEvals.push(record);
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), record.note + '评估费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出。');
  /* v2.64：任命者评估结论掉到「可接班」以下当场预警，回到门槛当场解除 */
  var alertChange = _fdr2SyncAppointmentAlert(v, today);
  _fdrEmit();
  return {
    ok: true, candidateId: candidateId, name: cand.name, mode: mode, boardNote: board.note,
    feeYuan: fee, score: score, conclusion: conclusion, gradeBefore: gradeBefore, gradeAfter: conclusion,
    pilotId: record.pilotId, appointmentAlert: v.legacy.succession.appointmentAlert, alertChange: alertChange,
    note: record.note + (alertChange && alertChange.status && alertChange.candidateId === candidateId ? '他身上有正式任命，定级预警已经留档，等你处置。' : ''),
  };
}
/* 家族会议议题：读眼下真实状态现拟，不写空话 */
function _fdr2FamilyMeetingTopics(v) {
  var succ = v.legacy.succession;
  var topics = [];
  if (!succ.plan) {
    topics.push({ id: 'succession', title: '接班人选还没开始培养', detail: '培养计划还没定，往后家业交到谁手里，纸上心里都没底。', resolution: '决议：尽快把接班人培养计划定下来，先挑候选人进名单。' });
  } else if (!succ.plan.candidates.length) {
    topics.push({ id: 'succession', title: '培养名单还是空的', detail: '计划定下了，人还没挑。', resolution: '决议：从孩子和高管里挑人进名单，别让计划空转。' });
  } else {
    var lines = succ.plan.candidates.map(function (c) {
      var ev = _fdr2LatestEval(succ, c.id);
      var pilot = _fdr2ActivePilot(succ, c.id, null) || _fdr2LatestPilot(succ, c.id);
      return c.name + '定级「' + (c.grade || '未定级') + '」' +
        (pilot ? (pilot.status === '代管中' ? '，正在代管' + pilot.targetName : '，代管' + pilot.targetName + '成绩单 ' + (pilot.report ? pilot.report.score : '暂无') + ' 分') : '，还没代管过一摊生意') +
        (ev ? '，上次' + (ev.mode === 'board' ? '董事会' : '家族') + '评估结论「' + ev.conclusion + '」' : '');
    });
    topics.push({
      id: 'succession', title: '接班进度到哪一步了', detail: lines.join('；') + '。',
      resolution: succ.plan.planB
        ? '决议：接班预案已落纸（' + succ.plan.planB.trigger + '），照预案走，培养不停。'
        : '决议：考核过关的人里挑一个把接班预案落纸，免得真有事时群龙无首。',
    });
  }
  var fo = v.legacy.familyOffice;
  if (!fo.tier || !fo.charter) {
    topics.push({ id: 'charter', title: '家族宪章还没立', detail: '留存、公益、接班人选这些规矩还没写成纸，家里花钱办事全凭一时兴起。', resolution: '决议：先把家族办公室和宪章办起来，规矩立在前头。' });
  } else {
    var year = _fdrDate(_fdrDay()).getFullYear();
    var items = _fdr2CharterReviewItems(v, year);
    var bad = items.filter(function (i) { return i.status !== '达标'; });
    topics.push({
      id: 'charter', title: '宪章规矩守住了没有',
      detail: bad.length ? bad.map(function (i) { return i.name + '「' + i.status + '」'; }).join('、') + '，其余条条达标。' : year + ' 年逐项核对，条条达标。',
      resolution: bad.length ? '决议：偏离的几条逐条补上，年底复盘再看。' : '决议：照宪章继续走，明年再复盘。',
    });
  }
  var alloc = _fdr2AllocView(v.st, succ);
  if (!alloc.target) {
    topics.push({ id: 'alloc', title: '个人资产还没定配置', detail: '能随时调动的钱 ' + _fdrMoneyTxt(alloc.movableYuan) + '，现金、稳健、进取各占多少还没想清楚。', resolution: '决议：把目标配置定下来，钱别全趴在现金上，也别全压进取。' });
  } else {
    topics.push({
      id: 'alloc', title: '个人资产配置偏了多少',
      detail: '目标现金 ' + alloc.target.cash + '%、稳健 ' + alloc.target.steady + '%、进取 ' + alloc.target.growth + '%，眼下最大偏离 ' + alloc.maxDeviationPp + ' 个百分点。',
      resolution: alloc.needsRebalance ? '决议：偏得多了，找个日子按目标调一次仓。' : '决议：离目标不远，不用来回调仓白付手续费。',
    });
  }
  return topics;
}
function fdr2HoldFamilyMeeting() {
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  if (!succ.plan && !peek.legacy.familyOffice.tier) {
    return { ok: false, reason: '接班人培养计划还没定、家族办公室也还没办，眼下开家族会议没什么可议的——先把这两件办起一件再开会' };
  }
  var today = _fdrDay();
  var year = _fdrDate(today).getFullYear();
  var thisYear = succ.familyMeetings.filter(function (m) { return _fdrDate(m.day).getFullYear() === year; });
  var last = succ.familyMeetings.length ? succ.familyMeetings[succ.familyMeetings.length - 1] : null;
  if (thisYear.length >= 2) return { ok: false, reason: year + ' 年家族会议已经开了两次，一年至多两次，明年再议' };
  if (last && today - last.day < FDR2_PARAMS.succession.familyMeetingCooldownDays) {
    return { ok: false, reason: '上次家族会议才过去 ' + (today - last.day) + ' 天，隔 ' + FDR2_PARAMS.succession.familyMeetingCooldownDays + ' 天再开——决议先落实，别光开会' };
  }
  var fee = FDR2_PARAMS.succession.familyMeetingFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '开一次家族会议（场地与顾问）');
  if (short) return short;
  var topics = _fdr2FamilyMeetingTopics(peek);
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var record = { day: today, feeYuan: fee, topics: topics };
  v.legacy.succession.familyMeetings.push(record);
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), '开了一次家族会议，场地与顾问费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出。议了 ' + topics.length + ' 件事：' +
    topics.map(function (t) { return '「' + t.title + '」' + t.detail + t.resolution; }).join(' '));
  _fdrEmit();
  return { ok: true, day: today, feeYuan: fee, topics: topics, note: '家族会议开完了，' + topics.length + ' 项决议都留了档' };
}

/* ---- ② 家族宪章执行复盘 ---- */
function _fdr2CharterReviewItems(v, year) {
  var fo = v.legacy.familyOffice;
  var charter = fo.charter;
  var items = [];
  var exec = null;
  (v.legacy.succession.charterExec || []).forEach(function (e) { if (e.year === year) exec = e; });
  /* 留存：照宪章比例应留多少 vs 逐年留账实际划了多少 */
  var reserveWantYuan = Math.round(_fdrY(_fdrSalaryMonthlyC()) * 12 * charter.reservePct / 100);
  if (charter.reservePct <= 0) {
    items.push({ id: 'reserve', name: '家族储备留存', status: '达标', note: '宪章里没定留存比例，今年不用留。' });
  } else if (!exec) {
    items.push({ id: 'reserve', name: '家族储备留存', status: '暂无记录', note: '宪章定了每年留存 ' + charter.reservePct + '%（约 ' + _fdrMoneyTxt(reserveWantYuan) + '），但 ' + year + ' 年实际划了多少没有逐年留账——那一年要么还没到 1 月划账，要么是留账之前的事，复盘不拿猜的数充数。' });
  } else if (_fdrY(exec.reserveC) >= reserveWantYuan * 0.99) {
    items.push({ id: 'reserve', name: '家族储备留存', status: '达标', note: '照宪章留存 ' + charter.reservePct + '%，今年实际划入家族储备 ' + _fdrMoneyTxt(_fdrY(exec.reserveC)) + '，储备里一共 ' + _fdrMoneyTxt(_fdrY(fo.reserveC)) + '。' });
  } else {
    items.push({ id: 'reserve', name: '家族储备留存', status: '偏离', note: '宪章定了留存 ' + charter.reservePct + '%（约 ' + _fdrMoneyTxt(reserveWantYuan) + '），今年实际只划了 ' + _fdrMoneyTxt(_fdrY(exec.reserveC)) + '，差 ' + _fdrMoneyTxt(reserveWantYuan - _fdrY(exec.reserveC)) + '——多半是划账时个人账户不够，有多少划多少。' });
  }
  /* 公益：宪章年度额 vs 当年捐赠账实捐 */
  var charity = _fdr2NormCharity(v.life.charity);
  var donatedC = 0;
  charity.donations.forEach(function (d) { if (d.year === year) donatedC += d.amountC; });
  if (charter.charityAnnualYuan <= 0) {
    items.push({ id: 'charity', name: '年度公益', status: '达标', note: '宪章里没定每年公益的钱数' + (donatedC ? '，今年自愿捐了 ' + _fdrMoneyTxt(_fdrY(donatedC)) + '。' : '。') });
  } else if (_fdrY(donatedC) >= charter.charityAnnualYuan * 0.99) {
    items.push({ id: 'charity', name: '年度公益', status: '达标', note: '宪章定了每年拿 ' + _fdrMoneyTxt(charter.charityAnnualYuan) + ' 做公益，今年捐赠账上实捐 ' + _fdrMoneyTxt(_fdrY(donatedC)) + '。' });
  } else {
    items.push({ id: 'charity', name: '年度公益', status: '偏离', note: '宪章定了每年拿 ' + _fdrMoneyTxt(charter.charityAnnualYuan) + ' 做公益，今年捐赠账上只有 ' + _fdrMoneyTxt(_fdrY(donatedC)) + '，还差 ' + _fdrMoneyTxt(charter.charityAnnualYuan - _fdrY(donatedC)) + '。' });
  }
  /* 接班人选：宪章写的人是否还在培养/分工上 */
  if (!charter.successorId) {
    items.push({ id: 'successor', name: '接班人选', status: '偏离', note: '宪章里还没写接班人选。家业往后交到谁手里，纸上没定，心里就没底。' });
  } else {
    var member = _fdr2FindMember(v.life, charter.successorId);
    var cand = _fdr2FindCandidate(v.legacy.succession, charter.successorId);
    var roleOk = fo.roles[charter.successorId] === 'successor';
    /* v2.61 只读消费最近一次董事会/家族评估结论，不另算一遍分 */
    var lastEval = _fdr2LatestEval(v.legacy.succession, charter.successorId);
    var evalTxt = lastEval ? '最近一次' + (lastEval.mode === 'board' ? '董事会' : '家族') + '评估结论「' + lastEval.conclusion + '」（' + lastEval.score + ' 分）' : '';
    if (lastEval && lastEval.conclusion === '待培养') {
      items.push({ id: 'successor', name: '接班人选', status: '偏离', note: '宪章里定的' + (member ? member.name : charter.successorId) + '，' + evalTxt + '——评估的人认为眼下还担不起，宪章这条要盯紧：要么加紧历练，要么重新考虑人选。' });
    } else if (cand && (cand.grade || cand.rotations.length)) {
      items.push({ id: 'successor', name: '接班人选', status: '达标', note: '宪章里定的' + (member ? member.name : charter.successorId) + '正在培养计划里历练' + (cand.grade ? '，接班定级「' + cand.grade + '」' : '') + (evalTxt ? '，' + evalTxt : '') + '，纸上写的和实际在做的对得上。' });
    } else if (cand || roleOk) {
      items.push({ id: 'successor', name: '接班人选', status: '偏离', note: '宪章里定的' + (member ? member.name : charter.successorId) + '名分在，但还没真正开始轮岗历练——光写在纸上不算培养。' });
    } else {
      items.push({ id: 'successor', name: '接班人选', status: '偏离', note: '宪章里写了接班人选，但培养名单和家里分工里都没有这个人，纸和实际脱节了。' });
    }
  }
  /* 控股线 */
  var combined = Math.round((_fdrFounderPct() + _fdr2FamilyPct()) * 100) / 100;
  items.push(combined >= FDR2_PARAMS.familyKeepPct
    ? { id: 'control', name: '家族控股', status: '达标', note: '你和家族合计持股 ' + combined + '%，守在 51% 控股线之上，公司还是自家说了算。' }
    : { id: 'control', name: '家族控股', status: '偏离', note: '你和家族合计持股只剩 ' + combined + '%，跌破 51% 控股线——这是宪章里最不该破的一条。' });
  /* 公私分明：当年有没有动公司钱办私事 */
  var relatedYear = (v.st.related || []).filter(function (r) { return _fdrDate(r.day).getFullYear() === year; });
  var warnYear = (v.st.relatedWarnings || []).filter(function (w) { return _fdrDate(w.day).getFullYear() === year && w.status !== '已拦截'; });
  if (!relatedYear.length && !warnYear.length) {
    items.push({ id: 'separation', name: '公私分明', status: '达标', note: year + ' 年没有动公司账户办私事，个人的钱和公司的钱分得清清楚楚。' });
  } else {
    items.push({ id: 'separation', name: '公私分明', status: '偏离', note: year + ' 年有 ' + Math.max(relatedYear.length, warnYear.length) + ' 笔用公司账户办私事被关联交易审查盯上，宪章里公私分明这条没守住。' });
  }
  return items;
}
function fdr2CharterReview(year) {
  var peek = _fdr2Peek();
  var fo = peek.legacy.familyOffice;
  if (!fo.tier || !fo.charter) return { ok: false, reason: '家族宪章还没立，复盘无从谈起——先把家族办公室和宪章办起来' };
  var today = _fdrDay();
  year = (typeof year === 'number' && isFinite(year)) ? Math.round(year) : _fdrDate(today).getFullYear();
  if (year > _fdrDate(today).getFullYear()) return { ok: false, reason: year + ' 年还没到，复盘不了将来的事' };
  if (peek.legacy.succession.charterReviews.some(function (r) { return r.year === year; })) {
    return { ok: false, reason: year + ' 年的宪章复盘已经做过了，一年一次，结论在记录里' };
  }
  var fee = FDR2_PARAMS.succession.charterReviewFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '做 ' + year + ' 年家族宪章复盘');
  if (short) return short;
  var items = _fdr2CharterReviewItems(peek, year);
  var deviations = items.filter(function (i) { return i.status === '偏离'; }).length;
  var unknown = items.filter(function (i) { return i.status === '暂无记录'; }).length;
  var score = Math.max(0, 100 - deviations * 20 - unknown * 8);
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var record = { year: year, day: today, feeYuan: fee, score: score, deviations: deviations, items: items };
  v.legacy.succession.charterReviews.push(record);
  _fdrLedger(v.st, today, 'family-office', -_fdrC(fee), '做了 ' + year + ' 年家族宪章执行复盘（复盘费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出）：逐项核对 ' + items.length + ' 条，' +
    (deviations ? deviations + ' 条偏离了宪章' : '没有偏离') + (unknown ? '，' + unknown + ' 条暂无逐年记录' : '') + '，执行分 ' + score + '。' +
    items.filter(function (i) { return i.status !== '达标'; }).map(function (i) { return i.name + '：' + i.note; }).join(' '));
  _fdrEmit();
  return { ok: true, year: year, feeYuan: fee, score: score, deviations: deviations, items: items, note: year + ' 年宪章复盘做完了：执行分 ' + score + (deviations ? '，' + deviations + ' 条偏离已明示' : '，条条达标') };
}

/* ---- ③ 个人资产配置再平衡 ---- */
function fdr2SetAllocTarget(opts) {
  opts = opts || {};
  var cash = Math.round((+opts.cash || 0) * 10) / 10;
  var steady = Math.round((+opts.steady || 0) * 10) / 10;
  var growth = Math.round((+opts.growth || 0) * 10) / 10;
  if (cash < 0 || steady < 0 || growth < 0) return { ok: false, reason: '配置比例不能是负数' };
  if (Math.abs(cash + steady + growth - 100) > 0.01) {
    return { ok: false, reason: '现金、稳健理财、进取投资三份加起来是 ' + (Math.round((cash + steady + growth) * 10) / 10) + '%，要正好 100%（房产、车和收藏不在调仓范围里）' };
  }
  var today = _fdrDay();
  var v = _fdr2Ensure();
  v.legacy.succession.allocTarget = { cash: cash, steady: steady, growth: growth, day: today };
  var alloc = _fdr2AllocView(v.st, v.legacy.succession);
  _fdrLedger(v.st, today, 'alloc', 0, '个人资产目标配置定下了：能随时调动的钱里，现金 ' + cash + '%、稳健理财 ' + steady + '%、进取投资 ' + growth + '%。眼下最大偏离 ' + alloc.maxDeviationPp + ' 个百分点' + (alloc.needsRebalance ? '，可以调一次仓' : '，离目标不远') + '。');
  _fdrEmit();
  return { ok: true, target: { cash: cash, steady: steady, growth: growth }, maxDeviationPp: alloc.maxDeviationPp, needsRebalance: alloc.needsRebalance, note: '目标配置定下了：现金 ' + cash + '%、稳健 ' + steady + '%、进取 ' + growth + '%' };
}
function fdr2Rebalance() {
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  if (!succ.allocTarget) return { ok: false, reason: '还没定目标配置，先想清楚现金、稳健、进取各占多少再调仓' };
  var read = _fdr2AllocRead(peek.st);
  var movableC = read.movableC;
  if (movableC <= 0) return { ok: false, reason: '能调动的钱一分都没有，调不了仓' };
  /* 个人证券在进取桶里但不在理财资产里，调仓动不了它：目标按可调部分算，
   * 证券超配时明示、只调理财那截。 */
  var secC = read.secC;
  var targetC = {
    cash: Math.round(movableC * succ.allocTarget.cash / 100),
    steady: Math.round(movableC * succ.allocTarget.steady / 100),
    growth: Math.round(movableC * succ.allocTarget.growth / 100),
  };
  var curC = { cash: read.bucketsC.cash, steady: read.bucketsC.steady, growth: read.bucketsC.growth };
  var deltaC = { steady: targetC.steady - curC.steady, growth: targetC.growth - curC.growth };
  /* 进取桶里证券那截动不了：可卖的只有理财部分 */
  var growthFinC = read.finAssets.growth.reduce(function (n, a) { return n + (a.valueC || 0); }, 0);
  if (deltaC.growth < -growthFinC) deltaC.growth = -growthFinC;
  var trades = [];
  ['steady', 'growth'].forEach(function (b) {
    if (Math.abs(deltaC[b]) >= _fdrC(FDR2_PARAMS.alloc.minTradeYuan)) {
      trades.push({ bucket: b, deltaC: deltaC[b] });
    }
  });
  var allocView = _fdr2AllocView(peek.st, succ);
  if (!trades.length || allocView.maxDeviationPp < FDR2_PARAMS.alloc.minDeviationPp) {
    return { ok: false, reason: '眼下配置离目标最大只偏 ' + allocView.maxDeviationPp + ' 个百分点，不值得来回调仓白付手续费' };
  }
  /* 先算清手续费与现金够不够，够了才动手（零副作用拒绝） */
  var feeC = 0;
  trades.forEach(function (t) {
    feeC += Math.round(Math.abs(t.deltaC) * (t.deltaC < 0 ? FDR2_PARAMS.alloc.redeemFeeRate : FDR2_PARAMS.alloc.buyFeeRate));
  });
  var sellProceedsC = trades.filter(function (t) { return t.deltaC < 0; }).reduce(function (n, t) { return n - t.deltaC; }, 0);
  var buyCostC = trades.filter(function (t) { return t.deltaC > 0; }).reduce(function (n, t) { return n + t.deltaC; }, 0);
  if (curC.cash + sellProceedsC < buyCostC + feeC) {
    return { ok: false, reason: '现金加上赎回的钱不够申购和手续费，差 ' + _fdrMoneyTxt(_fdrY(buyCostC + feeC - curC.cash - sellProceedsC)) + '；先把目标里的现金留多一点，或等个人账户宽裕些' };
  }
  var today = _fdrDay();
  var v = _fdr2Ensure();
  var liveRead = _fdr2AllocRead(v.st);
  var tradeViews = [];
  /* 先赎回超配的：从持有中的理财资产里按大到小减，赎完的标记已售 */
  trades.filter(function (t) { return t.deltaC < 0; }).forEach(function (t) {
    var remainC = -t.deltaC;
    var assets = liveRead.finAssets[t.bucket].slice().sort(function (a, b) { return (b.valueC || 0) - (a.valueC || 0); });
    assets.forEach(function (a) {
      if (remainC <= 0) return;
      var cutC = Math.min(a.valueC || 0, remainC);
      a.valueC -= cutC; remainC -= cutC;
      if (a.valueC <= 0) { a.valueC = 0; a.status = '已售'; }
    });
    var gotC = -t.deltaC - remainC;
    if (gotC > 0) _fdrBankAddC(gotC);
    tradeViews.push({ bucket: t.bucket, dir: '赎回', amountYuan: _fdrY(gotC) });
  });
  /* 再申购低配的：已有同类理财就加仓，没有就新申购一份 */
  trades.filter(function (t) { return t.deltaC > 0; }).forEach(function (t) {
    var catalogId = t.bucket === 'growth' ? 'fin-index' : 'fin-money';
    var existing = null;
    (v.st.assets || []).forEach(function (a) {
      if (!existing && a.kind === 'fin' && a.status === '持有' && a.catalogId === catalogId) existing = a;
    });
    _fdrBankAddC(-t.deltaC);
    if (existing) {
      existing.valueC += t.deltaC; existing.buyPriceC += t.deltaC;
    } else {
      var item = _fdrCatalogOf(catalogId);
      var asset = _fdrNewAsset(v.st, item, today, t.deltaC, '资产再平衡时申购的，收益涨跌都算自己的。');
      v.st.assets.push(asset);
    }
    tradeViews.push({ bucket: t.bucket, dir: '申购', amountYuan: _fdrY(t.deltaC) });
  });
  if (feeC > 0) _fdrBankAddC(-feeC);
  v.legacy.succession.rebalanceHist.push({ day: today, feeYuan: _fdrY(feeC), trades: tradeViews });
  var bucketName = { steady: '稳健理财', growth: '进取投资' };
  _fdrLedger(v.st, today, 'alloc', -feeC, '个人资产再平衡调了一次仓：' +
    tradeViews.map(function (t) { return t.dir + bucketName[t.bucket] + ' ' + _fdrMoneyTxt(t.amountYuan); }).join('，') +
    '，手续费 ' + _fdrMoneyTxt(_fdrY(feeC)) + ' 从个人账户出。房产、车和收藏没动——它们卖起来慢，真要动走挂牌出售。' +
    (secC > 0 && succ.allocTarget.growth * movableC / 100 < secC ? '个人证券那截在进取里占比偏高，调仓动不了它，只能靠往后少买。' : ''));
  _fdrEmit();
  var after = _fdr2AllocView(v.st, v.legacy.succession);
  return {
    ok: true, trades: tradeViews, feeYuan: _fdrY(feeC),
    maxDeviationPp: after.maxDeviationPp,
    buckets: after.buckets,
    note: '调仓完成，手续费 ' + _fdrMoneyTxt(_fdrY(feeC)) + '，现在离目标最大偏 ' + after.maxDeviationPp + ' 个百分点',
  };
}

/* ---- v2.63 接班人正式任命 / 退居二线 ----
 * 门槛定案：培养名单里定级「可接班」的人，才可任命副董事长或联席 CEO
 * （二选一，同一时间只任命一人）。任命先办权力交接仪式：费用从个人
 * 账户一次付清、耗时若干天（副董事长 14 天 / 联席 CEO 21 天），期满
 * 才正式在任；交接中或在任时重复任命、换人、换职都拒绝——先撤销，
 * 撤销后隔 90 天才能再任命。撤销收文书费、即时生效、退居二线随之关闭，
 * 已花的仪式费不退。退居二线只在有人正式在任时可开，默认关零变化；
 * 开启后日常决策由接班人代行，数值上只抬高精力回落底线并封顶
 * （55→70），不另叠其他好处；恢复亲政随时可办、不收费。全部费用
 * 只扣个人账，公司现金一分不动；任命、交接完成、撤销、退居二线、
 * 恢复亲政都留档，并守卫式记进企业档案/决策历史。 */
function _fdr2BackstageEnergyFloor(legacy) {
  var succ = legacy && legacy.succession ? _fdr2NormSuccession(legacy.succession) : null;
  if (succ && succ.backstage && succ.backstage.on && succ.appointment && succ.appointment.status === '在任') {
    return Math.min(100, FDR2_PARAMS.succession.backstageEnergyFloor);
  }
  return FDR2_PARAMS.energyFloor;
}

/* ---- v2.64 退居二线深化 / 任命后评估联动 ----
 * 接班人的做事路子只从他真实的本事、见识/绩效、轮岗、考核与代管
 * 成绩里看，读不到就标「暂无」，不编。退居二线期间他每周代行一件
 * 日常事并留档，路子决定他先抓什么；代行带来的长进只经
 * _fdr2DelegatedWeeklyGain 这一处、封顶，没退居二线零变化。
 * 收购、分红、股权变动不论金额，大额投资满那条线，都是大事：
 * 退居二线时也不由接班人代行，须创始人亲手拍板（与董事会重大
 * 事项同一口径）。任命后定级掉到「可接班」以下先预警、给观察期
 * 或撤销两个处置，不静默撤销；人离开名单则自动撤销任命、退居
 * 二线随之关闭并明示原因，不留悬空任命。顾问会议与撤销文书费
 * 只扣个人账，公司现金一分不动。 */
var FDR2_SUCCESSOR_STYLES = [
  { id: 'steady', name: '稳健', weeklyGain: 0.2,
    desc: '先守住成本和账面，宁可慢一点，不让小窟窿变大窟窿。',
    decisions: [
      { title: '逐店核对食材损耗', scope: 'normal', detail: '把各店这一周的损耗单拉出来，损耗偏高的店逐家问清原因。', impact: '损耗的口子先堵住，店长们知道这笔账有人盯着。' },
      { title: '把排班和加班先稳住', scope: 'small', detail: '高峰时段的人手先排满，闲时少排人，加班逐笔说清缘由。', impact: '人力花得明明白白，忙时也不至于手忙脚乱。' },
      { title: '供应商账期逐笔对清', scope: 'normal', detail: '到期的账一笔笔对，欠着的说清日子，不让供货卡在账上。', impact: '供货稳当，供应商也愿意先紧着咱们的货。' },
    ] },
  { id: 'enterprising', name: '进取', weeklyGain: 0.3,
    desc: '敢试新东西，先小范围试出结果，再决定要不要放大。',
    decisions: [
      { title: '挑两家店试新菜', scope: 'normal', detail: '新菜先在两家店上，卖得动再往其他店推，卖不动就撤。', impact: '试错的代价压在两家店里，成了就是全连锁的新招牌。' },
      { title: '商圈活动先小范围试', scope: 'normal', detail: '和商圈谈一场小活动，先看带来多少客人，再谈大的。', impact: '花小钱探路，客人进门了才算数。' },
      { title: '外卖页面换新图试一周', scope: 'small', detail: '招牌菜的图换一版，盯一周下单的变化，不行就换回来。', impact: '线上的门面动一动，下单的人多了少了一目了然。' },
    ] },
  { id: 'pragmatic', name: '务实', weeklyGain: 0.25,
    desc: '盯着一线把事做实，客人、店长、出餐速度，哪样弱补哪样。',
    decisions: [
      { title: '盯午市出餐速度', scope: 'small', detail: '午市最忙的时段亲自去后厨看，卡在哪一步就补哪一步的人。', impact: '出餐快了，客人等得少，翻台也跟着快。' },
      { title: '亲自回访投诉的客人', scope: 'small', detail: '这一周投诉的客人逐个回访，该赔的赔、该改的改。', impact: '客人气消了，毛病也摆到了明处。' },
      { title: '带店长复盘一周的账', scope: 'normal', detail: '把一周的营业额和成本摊开看，哪家店掉队就帮哪家想办法。', impact: '店长心里有数，下一周知道劲往哪儿使。' },
    ] },
];
var FDR2_DELEGATED_ROUTINE = [
  { title: '听各中心汇报这一周的事', scope: 'small', detail: '各中心把这一周的事逐个汇报，能定的当场定下。', impact: '日常事没有积压，大事留着等你拍板。' },
  { title: '去门店走一圈', scope: 'small', detail: '挑几家店实地看看，排班、出餐、客人脸色都看在眼里。', impact: '底下的人知道上头有人盯着，做事不敢糊弄。' },
];
function _fdr2StyleById(id) { return _fdr2InList(FDR2_SUCCESSOR_STYLES, id); }
/* 代行长进的单一出口：路子不同长进略有不同，封顶；看不出路子
 * 时只按例行公事算，长进减半。没退居二线根本走不到这里。 */
function _fdr2DelegatedWeeklyGain(styleId) {
  var st = _fdr2StyleById(styleId);
  var gain = st ? st.weeklyGain : 0.1;
  return Math.min(FDR2_PARAMS.succession.delegatedGainCap, gain);
}
/* ---- v2.65 代行经营影响 / 代行限制 / 顾问会议精力 ----
 * 代行对经营的影响只有一个出口 fdr2DelegatedOpsFactor：退居二线
 * 且有人在任代行时，各店来客按接班人的路子与本事小幅浮动，
 * 封顶 ±2%；亲政、没人代行、暂停代行恒为 1。限制档只在定级
 * 预警/观察期间可定，记在预警账上，预警解除或观察期满自动回
 * 照常。顾问会议耗的精力按每 3 天 1 点养回，没养满前精力养不
 * 到底线（养回账只从上次会议日子推算，不新增存档键）。 */
function _fdr2DelegateLimitName(limit) {
  var def = _fdr2InList(FDR2_PARAMS.succession.delegateLimits, limit);
  return def ? def.name : '照常代行';
}
/* 眼下生效的限制档：没有预警就是照常，限制随预警来、随预警走 */
function _fdr2EffectiveDelegateLimit(succ) {
  var al = succ && succ.appointmentAlert;
  if (!al || !succ.appointment || String(al.candidateId || '') !== succ.appointment.candidateId) return 'normal';
  return _fdr2InList(FDR2_PARAMS.succession.delegateLimits, al.delegateLimit) ? al.delegateLimit : 'normal';
}
/* ---- v2.66 代行限制自动失效提示 / 代行日志筛选 ----
 * 限制随预警解除或观察期满自动失效时，那一回就把提示
 * 留档并在界面明示：提示记在传承账上（随档保存），同
 * 一回失效不重复记；下回再定限制、再起预警或任命了结
 * 时旧提示作废。日志筛选只管界面上看哪一类，筛选选
 * 择只记在这一页的翻看状态里，不进存档、不动现金。 */
var _fdr2DelegateLogFilter = 'all';
function _fdr2DelegateLogFilterDef(filter) {
  return _fdr2InList(FDR2_PARAMS.succession.delegateLogFilters, filter) ||
    FDR2_PARAMS.succession.delegateLogFilters[0];
}
function _fdr2SetDelegateLimitNotice(succ, day, appt, previousLimit, reason) {
  if (!succ || !appt || !previousLimit || previousLimit === 'normal') {
    return null;
  }
  var prevName = _fdr2DelegateLimitName(previousLimit);
  var note = reason === 'observe-expired'
    ? '观察期满了，之前给' + appt.candidateName + '定的代行限制「' +
      prevName + '」已经自动失效，代行范围恢复照常：日常事照旧由他' +
      '代行，你只看大事。要再限，等下回定级预警再定。'
    : appt.candidateName + '定级回到「可接班」，预警解除，之前定的' +
      '代行限制「' + prevName + '」随之解除，代行范围恢复照常：' +
      '日常事照旧由他代行，你只看大事。';
  var old = succ.delegateLimitNotice;
  if (old && old.day === day && old.candidateId === appt.candidateId &&
      old.reason === reason && old.previousLimit === previousLimit) {
    return old; // 同一回失效已经提示过，不重复留档
  }
  /* 新一回失效就是一条新提示：还没被你收起，照常明示，
   * 上一回收起过的不吞这一回。 */
  var notice = { day: day, candidateId: appt.candidateId,
    candidateName: appt.candidateName, previousLimit: previousLimit,
    reason: reason, note: note, dismissedDay: null };
  succ.delegateLimitNotice = notice;
  _fdr2AppointmentHist(succ, day, '代行限制解除', appt, 0, note);
  try {
    if (typeof histRecord === 'function') {
      histRecord('组织', appt.candidateName + '的代行范围恢复照常',
        note, 0);
    }
  } catch (e) {}
  return notice;
}
/* 代行日志的全部条目：每周代行/暂停跳过，加上代行范围
 * 定过、解除过的留档。只代行小事与暂停的那几周也算限
 * 制相关，翻到那一类时一并看得到。 */
function _fdr2DelegateLogEntries(succ) {
  var entries = [];
  (succ.backstageLog || []).forEach(function (e) {
    var tags = [e.skipped ? 'skipped' : 'routine'];
    if (e.delegateLimit && e.delegateLimit !== 'normal') {
      tags.push('limit');
    }
    entries.push({ day: e.day, kind: tags[0], tags: tags,
      candidateId: e.candidateId, candidateName: e.candidateName,
      title: e.title, detail: e.detail, impact: e.impact,
      delegateLimit: e.delegateLimit || 'normal',
      delegateLimitName: _fdr2DelegateLimitName(e.delegateLimit),
      skipped: !!e.skipped, opsDelta: e.opsDelta,
      abilityGain: e.abilityGain });
  });
  (succ.appointmentHist || []).forEach(function (e) {
    if (e.action !== '代行限制' && e.action !== '代行限制解除') return;
    entries.push({ day: e.day, kind: 'limit', tags: ['limit'],
      candidateId: e.candidateId, candidateName: e.candidateName,
      title: e.action, detail: e.note, impact: '',
      delegateLimit: null, delegateLimitName: null,
      skipped: false, opsDelta: null, abilityGain: 0 });
  });
  entries.sort(function (a, b) { return a.day - b.day; });
  return entries;
}
var _FDR2_DELEGATE_LOG_EMPTY = {
  all: '还没有代行留档，退居二线后他每周代行的日常事会逐件留在这里。',
  routine: '这阵子还没有他代行日常事的留档，日常事照旧等你过目。',
  skipped: '没有哪一周暂停过代行，日常事都照旧由他盯着。',
  limit: '还没定过代行范围的限制，日常事照旧由他代行，你只看大事。',
};
function _fdr2DelegateLogView(succ, filter) {
  var def = _fdr2DelegateLogFilterDef(
    filter != null ? filter : _fdr2DelegateLogFilter);
  var all = _fdr2DelegateLogEntries(succ || {});
  var counts = { all: all.length, routine: 0, skipped: 0, limit: 0 };
  all.forEach(function (e) {
    e.tags.forEach(function (t) { counts[t] += 1; });
  });
  var entries = def.id === 'all' ? all
    : all.filter(function (e) { return e.tags.indexOf(def.id) >= 0; });
  return { filter: def.id, filterName: def.name,
    options: FDR2_PARAMS.succession.delegateLogFilters.map(function (f) {
      return { id: f.id, name: f.name, count: counts[f.id],
        current: f.id === def.id };
    }),
    totalCount: all.length, counts: counts,
    entries: entries,
    emptyText: entries.length ? '' : _FDR2_DELEGATE_LOG_EMPTY[def.id] };
}
/* 翻看哪一类代行日志：只换这一页的看法，不落键、不动账。 */
function fdr2SetDelegateLogFilter(filter) {
  var def = _fdr2DelegateLogFilterDef(filter);
  _fdr2DelegateLogFilter = def.id;
  return { ok: true, filter: def.id, filterName: def.name,
    delegateLog: _fdr2DelegateLogView(_fdr2Peek().legacy.succession) };
}
function fdr2DelegateLogView(filter) {
  return _fdr2DelegateLogView(_fdr2Peek().legacy.succession, filter);
}
/* ---- v2.67 代行范围恢复提示可亲手收起 ----
 * 限制自动失效那一回的提示摆在任命卡上，你看过了可以
 * 亲手收起：收起后卡上不再摆这条，代行范围照常，失效
 * 那一回的留档本身保留（代行日志里还查得到）。下回再
 * 有限制失效，是新的一条提示，照常摆出来。眼下没提示、
 * 或已经收起过，再点什么都不动、不落键。 */
function fdr2DismissDelegateLimitNotice() {
  var peek = _fdr2Peek();
  var notice = peek.legacy.succession.delegateLimitNotice;
  if (!notice || notice.dismissedDay != null) {
    return { ok: false, reason: '眼下没有要收起的提醒，代行照旧' };
  }
  var today = _fdrDay();
  var v = _fdr2Ensure();
  var live = v.legacy.succession.delegateLimitNotice;
  if (!live || live.dismissedDay != null) {
    return { ok: false, reason: '眼下没有要收起的提醒，代行照旧' };
  }
  live.dismissedDay = today;
  _fdrEmit();
  return { ok: true, dismissedDay: today,
    candidateId: live.candidateId, candidateName: live.candidateName,
    note: '这条提醒收起来了：' + live.candidateName +
      '的代行范围照常，日常事照旧由他代行，你只看大事；' +
      '那一回的留档还在代行日志里，查得到。' };
}
/* 路子 + 本事 -> 来客浮动（封顶）；暂停代行为零，只代行小事减半 */
function _fdr2DelegatedOpsDelta(styleId, ability, limit) {
  if (limit === 'paused') return 0;
  var P = FDR2_PARAMS.succession.delegatedOps;
  var key = _fdr2StyleById(styleId) ? styleId : 'unknown';
  var ab = (typeof ability === 'number' && isFinite(ability)) ? ability : P.neutralAbility;
  var delta = P.styleBias[key] + (ab - P.neutralAbility) * P.perAbilityPoint * P.styleScale[key];
  if (limit === 'small') delta *= P.smallOnlyScale;
  delta = Math.max(-P.cap, Math.min(P.cap, delta));
  return Math.round(delta * 10000) / 10000;
}
function _fdr2OpsDeltaText(delta) {
  var pct = Math.round(Math.abs(delta) * 1000) / 10;
  if (pct < 0.05) return '各店来客基本没变';
  return '各店来客约' + (delta > 0 ? '多' : '少') + ' ' + pct + '%';
}
/* 给定已规范化的 life/succ，算眼下代行的影响；没代行恒零 */
function _fdr2DelegatedOpsOf(life, succ) {
  var zero = { factor: 1, delta: 0, limit: 'normal', styleId: null, styleName: null, ability: null };
  if (!succ || !succ.appointment || succ.appointment.status !== '在任' ||
      !succ.backstage || !succ.backstage.on) return zero;
  var limit = _fdr2EffectiveDelegateLimit(succ);
  if (limit === 'paused') {
    return { factor: 1, delta: 0, limit: limit, styleId: null, styleName: null, ability: null };
  }
  var cand = _fdr2FindCandidate(succ, succ.appointment.candidateId);
  if (!cand) return zero;
  var live = _fdr2CandidateLive(life, cand);
  if (live.gone) return zero;
  var style = _fdr2SuccessorStyle(life, succ, succ.appointment);
  var delta = _fdr2DelegatedOpsDelta(style ? style.id : null, live.ability, limit);
  return {
    factor: Math.round((1 + delta) * 10000) / 10000, delta: delta, limit: limit,
    styleId: style ? style.id : null, styleName: style ? style.name : '暂无',
    ability: Math.round((live.ability || 0) * 100) / 100,
  };
}
function _fdr2DelegatedOpsNote(life, succ) {
  if (!succ || !succ.appointment || succ.appointment.status !== '在任' ||
      !succ.backstage || !succ.backstage.on) return null;
  var who = succ.appointment.candidateName;
  var ops = _fdr2DelegatedOpsOf(life, succ);
  if (ops.limit === 'paused') {
    return '代行暂停着：日常事等你过目，' + who + '先歇着，各店来客不受代行影响。';
  }
  return who + '代行日常事' + (ops.limit === 'small' ? '（只代行小事）' : '') +
    '，他做事偏' + (ops.styleName || '暂无') + '、本事 ' + Math.round(ops.ability || 0) +
    '，这阵子' + _fdr2OpsDeltaText(ops.delta) + '。';
}
/* 代行来客影响的单一出口（sim 来客合并处只乘这一截）：只读原始
 * 状态、不落键，亲政/没代行/读不到恒 1，默认开局零变化。同一天
 * 同一人同档位同本事走缓存，免得每家店每时段重算路子。 */
var _fdr2OpsCache = { key: null, factor: 1 };
function fdr2DelegatedOpsFactor(day) {
  try {
    day = (typeof day === 'number' && isFinite(day)) ? Math.round(day) : _fdrDay();
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.founderLife : null;
    var succ = st && st.legacy && st.legacy.succession;
    if (!succ || !succ.appointment || succ.appointment.status !== '在任' ||
        !succ.backstage || !succ.backstage.on) return 1;
    var limit = _fdr2EffectiveDelegateLimit(succ);
    if (limit === 'paused') return 1;
    var cand = _fdr2FindCandidate(succ, succ.appointment.candidateId);
    if (!cand) return 1;
    var rotCount = (cand.rotations || []).filter(function (r) { return r && r.status === '已结业'; }).length;
    var assessCount = (cand.assessments || []).length;
    /* 高管接班人走缓存时只核对上次那条花名册记录，不每店扫全表 */
    var c0 = _fdr2OpsCache;
    if (cand.kind === 'exec' && c0.day === day && c0.candidateId === succ.appointment.candidateId &&
        c0.limit === limit && c0.grade === (cand.grade || '') &&
        c0.rotCount === rotCount && c0.assessCount === assessCount &&
        c0.empRef && c0.empRef.id === cand.refId &&
        Math.round((c0.empRef.ability || 0) * 100) === c0.abilityBucket &&
        Math.round((c0.empRef.perf || 0) * 100) === c0.secondBucket) {
      return c0.factor;
    }
    var life = st.life && Array.isArray(st.life.members) ? st.life : { members: [] };
    var live = _fdr2CandidateLive(life, cand);
    if (live.gone) return 1;
    var abilityBucket = Math.round((live.ability || 0) * 100);
    var secondBucket = Math.round(((cand.kind === 'child' ? live.horizon : live.perf) || 0) * 100);
    var key = day + '|' + succ.appointment.candidateId + '|' + limit + '|' +
      (cand.grade || '') + '|' + abilityBucket + '|' + secondBucket + '|' +
      rotCount + '|' + assessCount;
    if (_fdr2OpsCache.key === key) return _fdr2OpsCache.factor;
    var style = _fdr2SuccessorStyle(life, succ, succ.appointment);
    var delta = _fdr2DelegatedOpsDelta(style ? style.id : null, live.ability, limit);
    var factor = Math.round((1 + delta) * 10000) / 10000;
    var empRef = null;
    if (cand.kind === 'exec') {
      try {
        if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
          EMP.forEach(function (e) { if (e.id === cand.refId) empRef = e; });
        }
      } catch (e) {}
    }
    _fdr2OpsCache = { key: key, factor: factor, day: day,
      candidateId: succ.appointment.candidateId, limit: limit, grade: cand.grade || '',
      rotCount: rotCount, assessCount: assessCount, empRef: empRef,
      abilityBucket: abilityBucket, secondBucket: secondBucket };
    return factor;
  } catch (e) { return 1; }
}
/* 顾问会议耗的精力还没养回多少：从上次会议日子推算，每 3 天
 * 养回 1 点；没开过会、或早养满了，就是零，口径与旧版一致。 */
function _fdr2AdvisorEnergyRemaining(legacy, day) {
  var P = FDR2_PARAMS.succession;
  var succ = legacy && legacy.succession;
  var last = succ && succ.backstage ? succ.backstage.lastAdvisorDay : null;
  if (typeof last !== 'number' || !isFinite(last)) return 0;
  day = (typeof day === 'number' && isFinite(day)) ? Math.round(day) : _fdrDay();
  if (day < last) return 0;
  var recovered = Math.floor((day - last) / P.advisorEnergyRecoverDaysPerPoint);
  return Math.max(0, P.advisorEnergyCost - recovered);
}
/* 接班人的做事路子：只读真实底子与履历，依据逐条写明数字；
 * 人不在名单里、或只有一句定级没有实事可看，就标「暂无」。 */
function _fdr2SuccessorStyle(life, succ, appt) {
  if (!appt) return null;
  var cand = _fdr2FindCandidate(succ, appt.candidateId);
  if (!cand) {
    return { id: null, name: '暂无', desc: null, basis: [], weeklyGain: _fdr2DelegatedWeeklyGain(null),
      note: appt.candidateName + '已经不在培养名单里，看不出他做事的路子，先标暂无。' };
  }
  var live = _fdr2CandidateLive(life, cand);
  if (live.gone) {
    return { id: null, name: '暂无', desc: null, basis: [], weeklyGain: _fdr2DelegatedWeeklyGain(null),
      note: cand.name + '已经不在' + (cand.kind === 'child' ? '家里成员表' : '公司花名册') + '里，看不出他做事的路子，先标暂无。' };
  }
  var doneRot = cand.rotations.filter(function (r) { return r.status === '已结业' && typeof r.score === 'number'; });
  var assess = cand.assessments.filter(function (a) { return typeof a.score === 'number'; });
  var pilotScores = (succ.pilots || []).filter(function (p) {
    return p.candidateId === cand.id && p.report && typeof p.report.score === 'number';
  }).map(function (p) { return p.report.score; });
  if (!doneRot.length && !assess.length && !pilotScores.length) {
    return { id: null, name: '暂无', desc: null, basis: [], weeklyGain: _fdr2DelegatedWeeklyGain(null),
      note: cand.name + '还没有轮岗、考核或代管的实事可看，做事的路子先标暂无，历练出成绩再看。' };
  }
  var ability = Math.round(live.ability || 0);
  var secondLabel = cand.kind === 'child' ? '见识' : '绩效';
  var second = Math.round((cand.kind === 'child' ? live.horizon : live.perf) || 0);
  var latestScore = assess.length ? assess[assess.length - 1].score
    : (pilotScores.length ? pilotScores[pilotScores.length - 1] : null);
  function rotAvgOf(stageIds) {
    var rows = doneRot.filter(function (r) { return stageIds.indexOf(r.stageId) >= 0; });
    if (!rows.length) return null;
    return Math.round(rows.reduce(function (n, r) { return n + r.score; }, 0) / rows.length);
  }
  var guardAvg = rotAvgOf(['finance', 'supply']);   // 财务与供应链：守账的本事
  var storeAvg = rotAvgOf(['store']);               // 门店一线：做实的本事
  var pilotAvg = pilotScores.length
    ? Math.round(pilotScores.reduce(function (n, s) { return n + s; }, 0) / pilotScores.length) : null;
  var assessRange = assess.length >= 2
    ? Math.max.apply(null, assess.map(function (a) { return a.score; })) -
      Math.min.apply(null, assess.map(function (a) { return a.score; })) : null;
  var basis = ['本事 ' + ability + '、' + secondLabel + ' ' + second];
  if (guardAvg != null) basis.push('财务与供应链轮岗均分 ' + guardAvg);
  if (storeAvg != null) basis.push('门店一线轮岗 ' + storeAvg + ' 分');
  if (latestScore != null) basis.push('最近一次考核/评估 ' + latestScore + ' 分');
  if (pilotAvg != null) basis.push('代管成绩单均分 ' + pilotAvg);
  var styleId;
  if (second >= 70 && latestScore != null && latestScore >= 88) styleId = 'enterprising';
  else if ((guardAvg != null && guardAvg >= 82) || (assessRange != null && assessRange <= 5 && latestScore >= 85)) styleId = 'steady';
  else if ((storeAvg != null && storeAvg >= 80) || (pilotAvg != null && pilotAvg >= 80)) styleId = 'pragmatic';
  else if (second > ability + 8) styleId = 'enterprising';
  else if (ability > second + 8) styleId = 'pragmatic';
  else styleId = 'steady';
  var st = _fdr2StyleById(styleId);
  return {
    id: st.id, name: st.name, desc: st.desc, basis: basis,
    weeklyGain: _fdr2DelegatedWeeklyGain(st.id),
    note: cand.name + '做事的路子偏「' + st.name + '」：' + st.desc + '（看的是' + basis.join('、') + '。）',
  };
}
/* 大事清单：与董事会重大事项同一口径——收购、分红、股权变动
 * 不论金额，大额投资满那条线。v2.69 金额线单一事实源在
 * 董事会那边（governanceMajorLineYuan）：任命卡清单文案、
 * 判定口、自检基准全读这一支，董事会改线各处跟着走；
 * 董事会那份没拼进来或读到的数写坏了，回退现行线
 * ¥500,000，不崩、开局零变化。 */
var FDR2_MAJOR_LINE_FALLBACK_YUAN = 500000;
function _fdr2MajorLineValid(v) {
  return (typeof v === 'number' && isFinite(v) && v > 0)
    ? Math.round(v) : null;
}
function _fdr2MajorInvestLineYuan() {
  try {
    if (typeof governanceMajorLineYuan === 'function') {
      var fromBoard = _fdr2MajorLineValid(governanceMajorLineYuan());
      if (fromBoard != null) return fromBoard;
    }
  } catch (e) {}
  try {
    if (typeof GV_PARAMS !== 'undefined' && GV_PARAMS) {
      var fromParams = _fdr2MajorLineValid(GV_PARAMS.majorInvestYuan);
      if (fromParams != null) return fromParams;
    }
  } catch (e) {}
  return FDR2_MAJOR_LINE_FALLBACK_YUAN;
}
/* v2.67 大事清单摆全：收购、分红、股权变动不论金额；
 * 大额投资满那条线；或有承诺——开承兑票据、签担保、
 * 给子公司授信、跟供应商签框架协议——敞口满同一条线。
 * 清单与下面判定同一口径，摆在任命卡上让你一眼看全：
 * 退居二线后哪些事不由接班人代行、须你亲手拍板。 */
var FDR2_MAJOR_MATTERS = [
  { kind: 'acquire', label: '收购', always: true },
  { kind: 'dividend', label: '分红', always: true },
  { kind: 'equity', label: '股权变动', always: true },
  { kind: 'invest', label: '大额投资', always: false },
  { kind: 'contingent', label: '或有承诺', always: false,
    detail: '开承兑票据、签担保、给子公司授信、跟供应商签框架协议' },
];
/* 事项类别认这几种说法，归到清单上同一条；认不出的
 * 不硬猜，免得把日常事误当大事、或把大事放过去。 */
var FDR2_MAJOR_KIND_ALIASES = {
  acceptance: 'contingent', guarantee: 'contingent',
  credit: 'contingent', framework: 'contingent',
};
function _fdr2MajorDef(kind) {
  var k = FDR2_MAJOR_KIND_ALIASES[kind] || kind;
  var def = null;
  FDR2_MAJOR_MATTERS.forEach(function (m) { if (m.kind === k) def = m; });
  return def;
}
function _fdr2MajorMattersView(succ) {
  var line = _fdr2MajorInvestLineYuan();
  var on = !!(succ.backstage && succ.backstage.on && succ.appointment);
  var who = succ.appointment ? succ.appointment.candidateName : '接班人';
  return {
    investLineYuan: line,
    backstageOn: on,
    items: FDR2_MAJOR_MATTERS.map(function (m) {
      return {
        kind: m.kind, label: m.label, alwaysMajor: m.always,
        detail: m.detail || '',
        lineYuan: m.always ? null : line,
        note: m.always ? '不论金额，都是大事'
          : m.kind === 'contingent'
            ? '敞口满 ' + _fdrMoneyTxt(line) + ' 算大事'
            : '满 ' + _fdrMoneyTxt(line) + ' 算大事',
      };
    }),
    note: on
      ? '你退居二线了，这些大事不由' + who + '代行，须你亲手拍板；日常事才由他代行。'
      : '你还在亲政，这些大事本来就过你的手；退居二线后也不由' + who + '代行，须你亲手拍板。',
  };
}
/* ---- v2.74 反拆分：同类事拆小了也躲不过大事线 ----
 * 大额投资、或有承诺（开承兑票据、签担保、给子公司
 * 授信、跟供应商签框架协议四种说法归同一类）单笔没
 * 到大事线，但近 30 天内同类已经办过的加上这一笔满
 * 线，就按大事看：退居二线时拦到创始人面前亲手拍
 * 板，立了董事会时也要先上会表决。聚合账只记日子、
 * 类别、金额，有界保留；旧档没有这笔账就从眼下起
 * 记，不把以前的编进来。判定不记新笔；读到超长坏账时
 * 只把清洗折叠后的有界结果写回，同一份坏账只洗一次。
 * 只有真去办（执行处过门放行、或亲手确认后放行）才
 * 由 fdr2NoteMajorSpend 记一笔，被拦下没确认的不记、
 * 先看一眼的预览不记，免得看一眼就把账刷花。没退
 * 居二线、也没立董事会时一概不记，开局零变化。 */
/* 单笔记账上限只钳不丢（v2.77）：超大额真办了就得进账，
 * 钳到这个数仍远满大事线，下一笔拆分照样拦得住；记账
 * 与读账同一口径。 */
var FDR2_MAJOR_SPEND_AMT_MAX = 1000000000000;
function _fdr2MajorSpendClean(raw) {
  if (!Array.isArray(raw)) return [];
  var today = _fdrDay();
  var out = [];
  raw.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var kind = (e.kind === 'invest' || e.kind === 'contingent') ? e.kind
      : (_fdr2MajorDef(e.kind) || {}).kind;
    if (kind !== 'invest' && kind !== 'contingent') return;
    var day = (typeof e.day === 'number' && isFinite(e.day)) ? Math.round(e.day) : null;
    var amt = (typeof e.amountYuan === 'number' && isFinite(e.amountYuan))
      ? Math.round(e.amountYuan) : null;
    if (day == null || day < 0 || day > today) return;
    if (amt == null || amt <= 0) return;
    var entry = { day: day, kind: kind,
      amountYuan: Math.min(amt, FDR2_MAJOR_SPEND_AMT_MAX) };
    /* 折叠条目（v2.77）：条数超上限时旧笔折进一条，金额
     * 与笔数都留着（folded = 折了几笔），不静默丢金额。 */
    if (typeof e.folded === 'number' && isFinite(e.folded) && e.folded > 1) {
      entry.folded = Math.min(1000000, Math.round(e.folded));
    }
    /* v2.75 过门先记的这一笔带个记号：事后没办成时凭记号
     * 只撤这一笔，同日同类同金额的别笔不动。旧档没有记号
     * 照旧认，记号写坏的只丢记号、这笔账照记。折叠条目
     * 带记号清单（每张记号各自的金额），撤哪张减哪张。 */
    if (typeof e.ticket === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(e.ticket)) {
      entry.ticket = e.ticket;
    }
    if (Array.isArray(e.tickets)) {
      var tks = [];
      e.tickets.slice(-200).forEach(function (tk) {
        if (!tk || typeof tk !== 'object') return;
        if (typeof tk.ticket !== 'string' ||
            !/^[A-Za-z0-9_-]{1,64}$/.test(tk.ticket)) return;
        var ta = (typeof tk.amountYuan === 'number' && isFinite(tk.amountYuan))
          ? Math.round(tk.amountYuan) : null;
        if (ta == null || ta <= 0) return;
        tks.push({ ticket: tk.ticket,
          amountYuan: Math.min(ta, FDR2_MAJOR_SPEND_AMT_MAX) });
      });
      if (tks.length) entry.tickets = tks.slice(-200);
    }
    out.push(entry);
  });
  /* 条数超上限不截断丢金额（v2.77）：先把同日同类的旧笔
   * 折成一条（日子不变、金额笔数相加）；还超就把最旧的
   * 同类两笔折一条，日子取较晚那天——金额在窗口里只会
   * 多留几天、不会提前掉出，刷小额挤不掉大额那笔。
   * v2.85 B1：一遍分组 + 按类队列并最旧，整体 O(n)，
   * 不再逐对找同日同类再 splice（异日异类 2 万条曾卡
   * 十几秒且每次过门重算）。 */
  var max = FDR2_PARAMS.succession.majorSpendLogMax;
  if (out.length <= max) {
    out.sort(function (a, b) { return a.day - b.day; });
    return out;
  }
  var mergeInto = function (dst, src) {
    var srcTks = src.tickets || (src.ticket
      ? [{ ticket: src.ticket, amountYuan: src.amountYuan }] : null);
    if (srcTks) {
      var dstTks = dst.tickets || (dst.ticket
        ? [{ ticket: dst.ticket, amountYuan: dst.amountYuan }] : []);
      dst.tickets = dstTks.concat(srcTks).slice(-200);
      delete dst.ticket;
    }
    dst.amountYuan = Math.min(FDR2_MAJOR_SPEND_AMT_MAX,
      dst.amountYuan + src.amountYuan);
    dst.folded = (dst.folded || 1) + (src.folded || 1);
    return dst;
  };
  var groups = {}, grouped = [];
  out.forEach(function (e) {
    var key = e.kind + '|' + e.day;
    if (groups[key]) mergeInto(groups[key], e);
    else { groups[key] = e; grouped.push(e); }
  });
  grouped.sort(function (a, b) { return a.day - b.day; });
  if (grouped.length <= max) return grouped;
  /* 还超：按类排队，最旧的那笔并进同类下一笔（日子取
   * 较晚那天），直到条数落回上限；指针推进不 shift。 */
  var queues = { invest: [], contingent: [] };
  grouped.forEach(function (e) { queues[e.kind].push(e); });
  var heads = { invest: 0, contingent: 0 };
  var excess = grouped.length - max;
  while (excess > 0) {
    var pick = null;
    ['invest', 'contingent'].forEach(function (kind) {
      var q = queues[kind], h = heads[kind];
      if (q.length - h < 2) return;
      if (!pick || q[h].day < queues[pick][heads[pick]].day) pick = kind;
    });
    if (!pick) break; /* 两类各一条还超上限不会发生 */
    var q2 = queues[pick], h2 = heads[pick];
    /* 记号按时间先后留：最旧那笔的记号排在下一笔前面 */
    var older = q2[h2], newer = q2[h2 + 1];
    var olderTks = older.tickets || (older.ticket
      ? [{ ticket: older.ticket, amountYuan: older.amountYuan }] : []);
    var newerTks = newer.tickets || (newer.ticket
      ? [{ ticket: newer.ticket, amountYuan: newer.amountYuan }] : []);
    mergeInto(newer, older);
    if (olderTks.length || newerTks.length) {
      newer.tickets = olderTks.concat(newerTks).slice(-200);
      delete newer.ticket;
    }
    heads[pick] = h2 + 1;
    excess--;
  }
  var foldedOut = [];
  ['invest', 'contingent'].forEach(function (kind) {
    for (var i = heads[kind]; i < queues[kind].length; i++) {
      foldedOut.push(queues[kind][i]);
    }
  });
  foldedOut.sort(function (a, b) { return a.day - b.day; });
  return foldedOut;
}
/* 近 30 天同类已办多少（现算，不落新键）：日子在窗口外
 * （满 30 天以前）的不算，过期自然掉出。v2.85 B1 直读
 * 原始账不经播种视图；清洗折叠后条数变了就把有界结果
 * 写回原处，同一份超长坏账只洗一次、不再每次过门重折。 */
function fdr2MajorSpendWindow(kind) {
  var def = _fdr2MajorDef(kind);
  var win = { kind: def ? def.kind : null, sumYuan: 0, count: 0,
    windowDays: FDR2_PARAMS.succession.majorSpendWindowDays };
  if (!def || (def.kind !== 'invest' && def.kind !== 'contingent')) return win;
  var today = _fdrDay();
  var succ = null;
  try {
    var fl = (typeof GAME !== 'undefined' && GAME && GAME.state)
      ? GAME.state.founderLife : null;
    if (fl && typeof fl === 'object' && !Array.isArray(fl) &&
        fl.legacy && typeof fl.legacy === 'object' && !Array.isArray(fl.legacy) &&
        fl.legacy.succession && typeof fl.legacy.succession === 'object' &&
        !Array.isArray(fl.legacy.succession)) succ = fl.legacy.succession;
  } catch (e) { succ = null; }
  var rawLog = succ ? succ.majorSpendLog : null;
  var log = _fdr2MajorSpendClean(rawLog);
  if (succ && Array.isArray(rawLog) && log.length !== rawLog.length) {
    try { succ.majorSpendLog = log; } catch (e) {}
  }
  log.forEach(function (e) {
    if (e.kind === def.kind && today - e.day < win.windowDays) {
      win.sumYuan += e.amountYuan;
      win.count += (e.folded || 1);
    }
  });
  return win;
}
function _fdr2BoardEstablished() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME && GAME.state &&
      GAME.state.governance && GAME.state.governance.board);
  } catch (e) { return false; }
}
/* 真去办一笔才记：执行处过门放行后调这里。没退居二
 * 线、也没立董事会时不记（这两道门都不在，记了也没
 * 人看，开局与旧玩法零变化）；收购、分红、股权变动
 * 不论金额本来就是大事，不进这笔账。记完顺手把窗口
 * 外的旧笔清掉，账不会越攒越大。 */
function fdr2NoteMajorSpend(kind, amountYuan, ticketId) {
  var def = _fdr2MajorDef(kind);
  if (!def || (def.kind !== 'invest' && def.kind !== 'contingent')) {
    return { ok: false, recorded: false, reason: '这类事不论金额都是大事，不进同类累计的账。' };
  }
  var amount = (typeof amountYuan === 'number' && isFinite(amountYuan))
    ? Math.round(amountYuan) : null;
  if (amount == null || amount <= 0) {
    return { ok: false, recorded: false, reason: '金额没说清，这笔先不记。' };
  }
  var succ = _fdr2Peek().legacy.succession;
  var on = !!(succ.backstage && succ.backstage.on &&
    succ.appointment && succ.appointment.status === '在任');
  if (!on && !_fdr2BoardEstablished()) {
    return { ok: false, recorded: false,
      reason: '你还在亲政、董事会也没立起来，这笔照旧过你的手，不用记同类累计。' };
  }
  var today = _fdrDay();
  var winDays = FDR2_PARAMS.succession.majorSpendWindowDays;
  var v = _fdr2Ensure();
  var log = _fdr2MajorSpendClean(v.legacy.succession.majorSpendLog)
    .filter(function (e) { return today - e.day < winDays; });
  amount = Math.min(amount, FDR2_MAJOR_SPEND_AMT_MAX);
  var entry = { day: today, kind: def.kind, amountYuan: amount };
  if (typeof ticketId === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(ticketId)) {
    entry.ticket = ticketId;
  }
  log.push(entry);
  /* 超条数上限走清洗折叠，金额不丢（v2.77） */
  v.legacy.succession.majorSpendLog = _fdr2MajorSpendClean(log);
  _fdrEmit();
  var win = fdr2MajorSpendWindow(def.kind);
  return { ok: true, recorded: true, kind: def.kind, amountYuan: amount,
    windowSumYuan: win.sumYuan, windowCount: win.count,
    windowDays: win.windowDays };
}
/* v2.75 过门记账回滚：过门放行时先记的这一笔，若随后
 * 没办成（钱没付出去等），凭记号把这一笔从同类累计里
 * 撤掉，不占近 30 天窗口，免得没办成的事也算一笔、把
 * 后面的日常事误拦成大事。只撤带这个记号的那一笔；
 * 已经撤过、或账上没有这一笔，再撤什么都不动（防重复
 * 回滚把别笔也撤掉）。没退居、没立董事会时本来就没记
 * 账，这里同样什么都不动。 */
function fdr2RollbackMajorSpend(ticketId) {
  if (typeof ticketId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(ticketId)) {
    return { ok: false, removed: false, reason: '这笔没留记号，撤不了。' };
  }
  var peek = _fdr2Peek();
  var log = _fdr2MajorSpendClean(
    peek.legacy.succession.majorSpendLog);
  var idx = -1, tkAmt = null;
  for (var i = log.length - 1; i >= 0 && idx < 0; i--) {
    if (log[i].ticket === ticketId) { idx = i; break; }
    var tks = log[i].tickets || [];
    for (var j = tks.length - 1; j >= 0; j--) {
      if (tks[j].ticket === ticketId) {
        idx = i; tkAmt = tks[j].amountYuan;
        tks.splice(j, 1);
        break;
      }
    }
  }
  if (idx < 0) {
    return { ok: true, removed: false, already: true,
      reason: '这一笔不在同类累计账上，不用再撤。' };
  }
  var removed = log[idx];
  var removedAmt = removed.amountYuan;
  if (tkAmt != null && (removed.folded || 1) > 1) {
    /* 折叠条目只减这一张记号那笔，余下的账照留（v2.77） */
    removedAmt = tkAmt;
    removed.amountYuan -= tkAmt;
    removed.folded -= 1;
    if (removed.amountYuan <= 0 || removed.folded <= 0) log.splice(idx, 1);
    else if (removed.folded === 1) delete removed.folded;
  } else {
    log.splice(idx, 1);
  }
  var v = _fdr2Ensure();
  v.legacy.succession.majorSpendLog = log;
  _fdrEmit();
  var win = fdr2MajorSpendWindow(removed.kind);
  return { ok: true, removed: true, kind: removed.kind,
    amountYuan: removedAmt,
    windowSumYuan: win.sumYuan, windowCount: win.count,
    windowDays: win.windowDays };
}
/* 改线复盘记账：董事会改过大事金额线之后，退居二线时
 * 大事真拦到你面前（真去办被拦下）、送来核对没到新线
 * 当日常事代行，都往董事会那笔复盘账上记一次（只记次
 * 数、类别、金额档，不改变拦不拦的判定与说法）。没改
 * 过线、董事会那份不在场，一概不记。只是先看一眼的核
 * 对——填金额时预览、总览重摆、日界自己核对要不要自动
 * 补付、自己核对清单、记确认记录前的复核——走 probe
 * （第三个参数 { probe: true } 或 _fdr2MajorGateProbe），
 * 不算真拦下、不记账，免得看一眼就把复盘账刷花。 */
var _fdr2MajorGateProbeDepth = 0;
function _fdr2NoteMajorLineEvent(outcome, kind, amountYuan) {
  if (_fdr2MajorGateProbeDepth > 0) return;
  try {
    if (typeof gvNoteMajorLineGateEvent === 'function') {
      gvNoteMajorLineGateEvent(outcome, kind, amountYuan);
    }
  } catch (e) {}
}
function _fdr2MajorGateProbe(kind, amountYuan) {
  _fdr2MajorGateProbeDepth += 1;
  try { return fdr2BackstageMajorGate(kind, amountYuan); }
  finally { _fdr2MajorGateProbeDepth -= 1; }
}
/* 清单自检只核单笔口径：近 30 天同类累计满线是另一
 * 层拦法，不算清单与判定口对不上。 */
function _fdr2MajorGateSingleProbe(kind, amountYuan) {
  _fdr2MajorGateProbeDepth += 1;
  try { return fdr2BackstageMajorGate(kind, amountYuan, { probe: true, singleOnly: true }); }
  finally { _fdr2MajorGateProbeDepth -= 1; }
}
/* 退居二线时这件事能不能代行：没退居二线照旧亲政、零变化；
 * 退居二线时大事拦下明示须创始人亲手拍板，日常事放行代行。
 * 董事会那道表决守卫只读并排核对，不在这里替它做决定。 */
function fdr2BackstageMajorGate(kind, amountYuan, opts) {
  var probe = !!(opts && opts.probe);
  var def = _fdr2MajorDef(kind);
  if (!def) {
    return { ok: false, kind: kind || null, label: null, major: false, backstageOn: false,
      canDelegate: false, founderMustDecide: false,
      reason: '先说清是收购、分红、股权变动、大额投资还是或有承诺，才知道这件事算不算大事' };
  }
  kind = def.kind;
  var amount = (typeof amountYuan === 'number' && isFinite(amountYuan)) ? Math.round(amountYuan) : null;
  var line = _fdr2MajorInvestLineYuan();
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  var on = !!(succ.backstage && succ.backstage.on && succ.appointment && succ.appointment.status === '在任');
  var who = succ.appointment ? succ.appointment.candidateName : '接班人';
  var boardReason = null;
  try {
    if (typeof governanceMajorGate === 'function') {
      var g = governanceMajorGate(kind, amount || 0);
      if (g && g.reason) boardReason = g.reason;
    }
  } catch (e) {}
  if (!def.always && amount == null) {
    return { ok: false, kind: kind, label: def.label, amountYuan: null, major: false, backstageOn: on,
      canDelegate: false, founderMustDecide: on, investLineYuan: line, boardReason: boardReason,
      reason: def.kind === 'contingent'
        ? '这笔或有承诺先说清敞口：开承兑票据、签担保、给子公司授信、跟供应商签框架协议，敞口满 ' + _fdrMoneyTxt(line) + ' 是大事，须你亲手拍板；没到那条线，日常事' + (on ? '由' + who + '代行' : '照旧过你的手')
        : '这笔投资先说清金额：满 ' + _fdrMoneyTxt(line) + ' 是大事，须你亲手拍板；没到那条线，日常事' + (on ? '由' + who + '代行' : '照旧过你的手') };
  }
  /* 反拆分：单笔没到线，近 30 天同类已办的加上这一
   * 笔满线，也按大事看（只读聚合账，不在这里记账）。 */
  var win = (!def.always && !(opts && opts.singleOnly))
    ? fdr2MajorSpendWindow(kind)
    : { sumYuan: 0, count: 0, windowDays: FDR2_PARAMS.succession.majorSpendWindowDays };
  var aggregated = !def.always && amount > 0 && amount < line && win.sumYuan > 0 &&
    win.sumYuan + amount >= line;
  var major = def.always || amount >= line || aggregated;
  var aggFields = { aggregated: aggregated, windowSumYuan: win.sumYuan,
    windowCount: win.count, windowDays: win.windowDays,
    totalYuan: win.sumYuan + amount };
  if (!on) {
    return Object.assign({ ok: true, kind: kind, label: def.label, amountYuan: amount, major: major, backstageOn: false,
      canDelegate: false, founderMustDecide: false, investLineYuan: line, boardReason: boardReason,
      reason: '你还在亲政，' + def.label + '照旧过你的手' + (major ? '，这是大事' : '，这笔没到大事那条线') }, aggFields);
  }
  if (major) {
    if (!probe) _fdr2NoteMajorLineEvent('blocked', kind, amount);
    return Object.assign({ ok: true, kind: kind, label: def.label, amountYuan: amount, major: true, backstageOn: true,
      canDelegate: false, founderMustDecide: true, investLineYuan: line, boardReason: boardReason,
      reason: aggregated
        ? '你退居二线了，这笔' + def.label + '单看没到 ' + _fdrMoneyTxt(line) +
          ' 那条线，可这阵子同类事已经办了 ' + win.count + ' 笔、共 ' +
          _fdrMoneyTxt(win.sumYuan) + '，加上这一笔 ' + _fdrMoneyTxt(amount) +
          '，近 ' + win.windowDays + ' 天同类事加起来已满线（共 ' +
          _fdrMoneyTxt(win.sumYuan + amount) + '），拆成几笔办也算大事，不由' +
          who + '代行，须你亲手拍板'
        : '你退居二线了，但' + def.label + (def.always ? '不论金额都是大事'
            : def.kind === 'contingent' ? '敞口满 ' + _fdrMoneyTxt(line) + ' 是大事'
            : '满 ' + _fdrMoneyTxt(line) + ' 是大事') +
          '，不由' + who + '代行，须你亲手拍板' }, aggFields);
  }
  if (!probe) _fdr2NoteMajorLineEvent('passedDaily', kind, amount);
  return Object.assign({ ok: true, kind: kind, label: def.label, amountYuan: amount, major: false, backstageOn: true,
    canDelegate: true, founderMustDecide: false, investLineYuan: line, boardReason: boardReason,
    reason: (def.kind === 'contingent' ? '这笔或有承诺的敞口没到 ' : '这笔投资没到 ') +
      _fdrMoneyTxt(line) + ' 那条线' +
      (win.sumYuan > 0
        ? '，这阵子同类事已办了 ' + _fdrMoneyTxt(win.sumYuan) + '，加上这一笔共 ' +
          _fdrMoneyTxt(win.sumYuan + amount) + '，还没满线'
        : '') +
      '，是日常事，由' + who + '代行，你不用出面' }, aggFields);
}
/* ---- v2.68 大事清单与判定口对不对得上，自己先核一遍 ----
 * 任命卡上摆的五条，与办大事时拦不拦的那道判定，类别
 * 与金额线须一字不差：收购、分红、股权变动不论金额，
 * 大额投资与或有承诺敞口满董事会那条线。核的法子是
 * 拿清单逐条对着判定口试：线下、线上、线上的金额各
 * 试一遍，认不出的类别须拦下说清。哪一条对不上，就
 * 把对不上的地方一条条列出来，不含糊带过。只读不写，
 * 不落键、不动账；也可以把一份待核的清单递进来核
 * （items / investLineYuan），不递就核眼下这份。
 * v2.69 自检基准不再写死：跟任命卡清单、判定口一样
 * 读董事会那条线（_fdr2MajorInvestLineYuan），董事会
 * 改线自检自动跟上，读不到回退 ¥500,000。 */
var FDR2_MAJOR_MATTERS_EXPECTED = [
  { kind: 'acquire', label: '收购', always: true },
  { kind: 'dividend', label: '分红', always: true },
  { kind: 'equity', label: '股权变动', always: true },
  { kind: 'invest', label: '大额投资', always: false },
  { kind: 'contingent', label: '或有承诺', always: false,
    detailParts: ['开承兑票据', '签担保', '给子公司授信', '跟供应商签框架协议'] },
];
function fdr2MajorMattersSelfCheck(candidate) {
  var problems = [];
  var expectedLine = _fdr2MajorInvestLineYuan();
  var peek = _fdr2Peek();
  var view = _fdr2MajorMattersView(peek.legacy.succession);
  var items = (candidate && Array.isArray(candidate.items))
    ? candidate.items : view.items;
  var line = (candidate && typeof candidate.investLineYuan === 'number')
    ? candidate.investLineYuan : view.investLineYuan;
  if (line !== expectedLine) {
    problems.push('金额线对不上：清单上是 ' + _fdrMoneyTxt(line) +
      '，该是 ' + _fdrMoneyTxt(expectedLine));
  }
  if (items.length !== FDR2_MAJOR_MATTERS_EXPECTED.length) {
    problems.push('清单条数对不上：摆了 ' + items.length +
      ' 条，该是 ' + FDR2_MAJOR_MATTERS_EXPECTED.length + ' 条');
  }
  FDR2_MAJOR_MATTERS_EXPECTED.forEach(function (exp, i) {
    var item = items[i];
    if (!item) {
      problems.push('清单少了第 ' + (i + 1) + ' 条「' + exp.label + '」');
      return;
    }
    if (item.kind !== exp.kind || item.label !== exp.label) {
      problems.push('清单第 ' + (i + 1) + ' 条对不上：摆的是「' +
        (item.label || item.kind || '没写清') + '」，该是「' + exp.label + '」');
    }
    var always = item.alwaysMajor != null ? item.alwaysMajor : item.always;
    if (!!always !== exp.always) {
      problems.push('「' + exp.label + '」对不上：清单上' +
        (always ? '不论金额都是大事' : '满那条线才算大事') + '，该是' +
        (exp.always ? '不论金额都是大事' : '满那条线才算大事'));
    }
    var itemLine = item.lineYuan != null ? item.lineYuan : null;
    if (exp.always && itemLine != null) {
      problems.push('「' + exp.label + '」不论金额都是大事，清单上却摆了金额线 ' +
        _fdrMoneyTxt(itemLine));
    }
    if (!exp.always && itemLine !== expectedLine) {
      problems.push('「' + exp.label + '」的金额线对不上：清单上是 ' +
        (itemLine == null ? '没摆' : _fdrMoneyTxt(itemLine)) +
        '，该是 ' + _fdrMoneyTxt(expectedLine));
    }
    (exp.detailParts || []).forEach(function (part) {
      if (String(item.detail || '').indexOf(part) < 0) {
        problems.push('「' + exp.label + '」清单上少写了「' + part + '」');
      }
    });
    /* 判定口逐档试：线下不算、满线算；不论金额的，
     * 一块钱也是大事。判定说的大事与否须与清单一致。 */
    var probes = exp.always ? [0, 1, expectedLine]
      : [expectedLine - 1, expectedLine,
         expectedLine + 1];
    probes.forEach(function (amt) {
      var gate = _fdr2MajorGateSingleProbe(exp.kind, amt);
      var wantMajor = exp.always || amt >= expectedLine;
      if (!gate.ok || gate.kind !== exp.kind ||
          gate.label !== exp.label || gate.major !== wantMajor ||
          gate.investLineYuan !== expectedLine) {
        problems.push('判定口对不上：「' + exp.label + '」' +
          _fdrMoneyTxt(amt) + ' 判定为' + (gate.major ? '大事' : '日常事') +
          '，按清单该是' + (wantMajor ? '大事' : '日常事') +
          '（判定口的线是 ' + _fdrMoneyTxt(gate.investLineYuan || 0) + '）');
      }
    });
  });
  /* 或有承诺的四种说法都归到同一条，认不出的不硬猜 */
  ['acceptance', 'guarantee', 'credit', 'framework'].forEach(function (alias) {
    var gate = _fdr2MajorGateSingleProbe(alias, expectedLine);
    if (!gate.ok || gate.kind !== 'contingent' || !gate.major) {
      problems.push('判定口对不上：「' + alias +
        '」满线时没归到或有承诺那一条大事');
    }
  });
  var unknown = _fdr2MajorGateSingleProbe('party', expectedLine);
  if (unknown.ok) {
    problems.push('判定口对不上：认不出的类别也放行了，该先说清是哪一类大事');
  }
  return {
    ok: problems.length === 0,
    problems: problems,
    investLineYuan: line,
    expectedLineYuan: expectedLine,
    items: items,
    note: problems.length
      ? '大事清单与判定口有 ' + problems.length + ' 处对不上：' +
        problems.join('；')
      : '大事清单五条与判定口对得上：收购、分红、股权变动不论金额，' +
        '大额投资满 ' + _fdrMoneyTxt(expectedLine) +
        '，或有承诺敞口满 ' + _fdrMoneyTxt(expectedLine) + '。',
  };
}
/* ---- v2.67 你亲手拍板放行的大事留档 ----
 * 退居二线时大事先拦下、你亲手确认才放行；放行那一
 * 笔留一条记录：哪天、什么类别、多少钱、一句说明，
 * 任命卡上查得到最近确认过的。只留最近若干笔，更早
 * 的自然顶掉。没到大事那条线、类别说不清的都不记；
 * 不记时什么都不动、不落键。
 * v2.68 亲政时办的大事可以可选留档：开关默认关，关
 * 着时亲政办的一概不记、与旧口径一字不差；你亲手打
 * 开后，亲政时办的满线大事也逐笔留档，并与退居二线
 * 时确认放行的分开标注，一眼分得清是哪一情形办的。 */
function _fdr2MajorConfirmModeLabel(mode) {
  return mode === 'reign' ? '亲政时办的' : '退居二线时确认放行';
}
function _fdr2PushMajorConfirm(succ, kind, amountYuan, note, day, mode) {
  var def = _fdr2MajorDef(kind);
  if (!succ || !def) return null;
  if (!Array.isArray(succ.majorConfirmLog)) succ.majorConfirmLog = [];
  var amount = (typeof amountYuan === 'number' && isFinite(amountYuan) &&
    amountYuan >= 0) ? Math.round(amountYuan) : null;
  var recMode = mode === 'reign' ? 'reign' : 'backstage';
  var rec = {
    day: (typeof day === 'number') ? day : _fdrDay(),
    kind: def.kind, label: def.label, amountYuan: amount,
    note: String(note || (def.label + (recMode === 'reign'
      ? '，亲政时办的，留档记下' : '，你亲手拍板放行办了'))).slice(0, 256),
    mode: recMode, modeLabel: _fdr2MajorConfirmModeLabel(recMode),
  };
  succ.majorConfirmLog.push(rec);
  var max = FDR2_PARAMS.succession.majorConfirmLogMax;
  if (succ.majorConfirmLog.length > max) {
    succ.majorConfirmLog.splice(0, succ.majorConfirmLog.length - max);
  }
  /* 退居二线时亲手确认放行的，往董事会改线复盘账上也
   * 记一次（改过线才记，亲政时办的不算放行、不记）。 */
  if (recMode === 'backstage') _fdr2NoteMajorLineEvent('confirmed', def.kind, amount);
  return rec;
}
/* 各处大事办成后记一笔：类别与清单同一套说法（收购
 * acquire / 分红 dividend / 股权变动 equity / 大额投资
 * invest / 或有承诺 contingent，金额是那笔的金额或敞
 * 口，说明写清办的是什么事）。也可以把三样装在一个
 * 对象里传。退居二线时确认放行的照常记；亲政时办的
 * 满线大事，只在你打开亲政留档后才记，关着时一概不
 * 记。记上了返回那条记录，没记上明说为什么。 */
function fdr2RecordMajorConfirm(kind, amountYuan, note, opts) {
  if (kind && typeof kind === 'object') {
    opts = kind.opts || opts;
    note = kind.note;
    amountYuan = kind.amountYuan;
    kind = kind.kind;
  }
  /* 单笔口径先核；拆分聚合另算：执行处过门放行时这
   * 一笔已经记进同类累计（opts.alreadyCounted），核的
   * 是记之前同类已办的加上这一笔满没满线，不能把这
   * 一笔算两遍——不然没到线的日常事办完也会被误当
   * 大事留档。没走执行门的直接记账，累计里还没有这
   * 一笔，就按已办的加上这一笔算。 */
  var gate = _fdr2MajorGateSingleProbe(kind, amountYuan);
  if (!gate.ok) return { ok: false, reason: gate.reason };
  if (!gate.major && gate.amountYuan != null && gate.amountYuan > 0) {
    var win = fdr2MajorSpendWindow(gate.kind);
    var beforeYuan = (opts && opts.alreadyCounted)
      ? Math.max(0, win.sumYuan - gate.amountYuan) : win.sumYuan;
    if (beforeYuan > 0 && beforeYuan + gate.amountYuan >= gate.investLineYuan) {
      gate.major = true;
      gate.aggregated = true;
      gate.windowSumYuan = beforeYuan;
      gate.totalYuan = beforeYuan + gate.amountYuan;
      if (gate.backstageOn) gate.founderMustDecide = true;
    }
  }
  var mode = null;
  if (gate.founderMustDecide) {
    mode = 'backstage';
  } else if (!gate.backstageOn && gate.major &&
      _fdr2Peek().legacy.succession.majorConfirmReignRecord === true) {
    mode = 'reign';
  }
  if (!mode) {
    return { ok: false, kind: gate.kind, label: gate.label,
      reason: gate.backstageOn
        ? '这件事没到大事那条线，是日常事，没拦到你面前，不用留这笔'
        : gate.major
          ? '你还在亲政，这件事本来就过你的手，没拦到你面前，不用留这笔'
          : '这件事没到大事那条线，是日常事，不用留这笔' };
  }
  var v = _fdr2Ensure();
  var rec = _fdr2PushMajorConfirm(v.legacy.succession, gate.kind,
    gate.amountYuan, note, _fdrDay(), mode);
  _fdrEmit();
  return { ok: true, record: rec, mode: rec.mode, modeLabel: rec.modeLabel,
    count: v.legacy.succession.majorConfirmLog.length,
    note: mode === 'reign'
      ? '记下了：' + _fdr2DateTxt(rec.day) + ' 亲政时办了' + rec.label +
        (rec.amountYuan != null ? '（' + _fdrMoneyTxt(rec.amountYuan) + '）' : '') +
        '，留档在任命卡上查得到。'
      : '记下了：' + _fdr2DateTxt(rec.day) + ' 你亲手拍板放行了' + rec.label +
        (rec.amountYuan != null ? '（' + _fdrMoneyTxt(rec.amountYuan) + '）' : '') +
        '，任命卡上查得到。' };
}
/* 亲政留档开还是关，你亲手定：打开后亲政时办的满线
 * 大事逐笔留档，关掉后照旧只记退居二线确认放行的；
 * 已经留下的记录不因开关拨动而删。定成眼下的样子再
 * 点，什么都不动、不落键。不花钱。 */
function fdr2SetMajorConfirmReignRecord(on) {
  var want = on === true;
  var peek = _fdr2Peek();
  if ((peek.legacy.succession.majorConfirmReignRecord === true) === want) {
    return { ok: false, on: want,
      reason: want ? '亲政留档已经开着，亲政时办的满线大事逐笔留档'
        : '亲政留档本来就关着，亲政时办的大事不记，退居二线确认放行的照常记' };
  }
  var v = _fdr2Ensure();
  v.legacy.succession.majorConfirmReignRecord = want;
  _fdrEmit();
  return { ok: true, on: want,
    note: want
      ? '亲政留档打开了：往后亲政时办的满线大事也逐笔留档，和退居二线时确认放行的分开标注。'
      : '亲政留档关掉了：往后亲政时办的大事不再记，退居二线时确认放行的照常记；已经留下的还在。' };
}
/* 最近确认过的大事，只读查看：没确认过是空表，不落键。 */
function fdr2MajorConfirmLogView(limit) {
  var succ = _fdr2Peek().legacy.succession;
  var log = succ.majorConfirmLog || [];
  var n = (typeof limit === 'number' && isFinite(limit) && limit > 0)
    ? Math.min(Math.round(limit),
        FDR2_PARAMS.succession.majorConfirmLogMax)
    : 10;
  return {
    totalCount: log.length,
    entries: log.slice(-n),
    reignRecordOn: succ.majorConfirmReignRecord === true,
    reignCount: log.filter(function (e) { return e.mode === 'reign'; }).length,
    backstageCount: log.filter(function (e) {
      return e.mode !== 'reign'; }).length,
    emptyText: log.length ? ''
      : '还没有大事拦到你面前亲手拍板过。这里记的是退居二线时' +
        '亲手拍板放行的大事，往后逐笔留在这里；眼下是空的，' +
        '下载也只有表头。',
  };
}
/* ---- v2.68 确认记录导出一份留底 ----
 * 把留档的每一笔抄成一份可以整段复制的内容：表格的
 * 一份（逗号分列，贴进表格软件就能看），文字的一份
 * （逐笔一行）。只读抄写，不花钱、不改记录、不落键；
 * 还没留过档时也抄得出表头，明说眼下是空的。 */
function _fdr2CsvCell(text) {
  var s = String(text == null ? '' : text);
  /* 文字格以 = + - @ | % 打头时加个记号，表格软件打开只当
   * 文字看、不当公式算；前导空白/全角空格/BOM 后跟公式符
   * 同样防（表格软件会先剥空白再认公式）；数字本身照旧。
   * v3.41 B 组补：零宽/控制字符打头、全角公式符（＝＋－＠）
   * 打头同样加记号，剥掉不可见字符后认公式的软件也挡住。 */
  if (typeof text === 'string' &&
      /^[\s\u3000\ufeff\u200b-\u200d\u2060\u0000-\u001f\u007f]*[=+\-@|%＝＋－＠]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
/* 确认记录清洗（恢复与导出共用同一口径）：v2.85 B6 先截
 * 最近若干笔再逐条清洗，超长坏账不全量建对象；B8 金额与
 * 聚合账同口径封顶，天文日子整条丢弃（串档）；确认记录
 * 是历史账，只钳到存档日子上限，不按今天截（旧档往返）。 */
function _fdr2MajorConfirmClean(rawLog) {
  if (!Array.isArray(rawLog)) return [];
  return rawLog
    .slice(-FDR2_PARAMS.succession.majorConfirmLogMax)
    .filter(function (e) {
      return e && typeof e === 'object' && typeof e.day === 'number' &&
        isFinite(e.day) && e.day >= 0 && e.day <= 36500 &&
        _fdr2MajorDef(e.kind);
    }).map(function (e) {
      var def = _fdr2MajorDef(e.kind);
      var mode = e.mode === 'reign' ? 'reign' : 'backstage';
      return {
        day: Math.round(e.day), kind: def.kind,
        label: String(e.label || def.label).slice(0, 64), /* v2.81 限长，防超长进导出 */
        amountYuan: (typeof e.amountYuan === 'number' &&
          isFinite(e.amountYuan) && e.amountYuan >= 0)
          ? Math.min(FDR2_MAJOR_SPEND_AMT_MAX, Math.round(e.amountYuan)) : null,
        note: String(e.note || '').slice(0, 256),
        mode: mode, modeLabel: _fdr2MajorConfirmModeLabel(mode),
      };
    });
}
function fdr2MajorConfirmExport(format) {
  var fmt = format == null ? 'csv' : String(format);
  if (fmt !== 'csv' && fmt !== 'text') {
    return { ok: false,
      reason: '导出要说清抄成表格还是文字，眼下这两种都能抄' };
  }
  /* v2.85 B8 导出只读：直读原始记录清洗抄写，不经播种
   * 视图——残缺 founderLife 导出前后逐位不变，种子资产
   * 不顺手写进活状态随下一次保存落盘。 */
  var rawLog = null;
  try {
    var fl = (typeof GAME !== 'undefined' && GAME && GAME.state)
      ? GAME.state.founderLife : null;
    if (fl && typeof fl === 'object' && !Array.isArray(fl) &&
        fl.legacy && typeof fl.legacy === 'object' && !Array.isArray(fl.legacy) &&
        fl.legacy.succession && typeof fl.legacy.succession === 'object' &&
        !Array.isArray(fl.legacy.succession)) {
      rawLog = fl.legacy.succession.majorConfirmLog;
    }
  } catch (e) { rawLog = null; }
  var log = _fdr2MajorConfirmClean(rawLog);
  var content;
  if (fmt === 'csv') {
    var lines = ['日期,类别,金额（元）,当时情形,说明'];
    log.forEach(function (e) {
      lines.push([_fdr2DateTxt(e.day), e.label,
        e.amountYuan != null ? e.amountYuan : '',
        _fdr2MajorConfirmModeLabel(e.mode), e.note || '']
        .map(_fdr2CsvCell).join(','));
    });
    content = lines.join('\n');
  } else {
    var rows = ['你亲手拍板过的大事（共 ' + log.length + ' 笔）'];
    if (!log.length) rows.push('还没有留档的大事。');
    log.forEach(function (e) {
      rows.push(_fdr2DateTxt(e.day) + ' · ' + e.label +
        (e.amountYuan != null ? ' · ' + _fdrMoneyTxt(e.amountYuan) : '') +
        ' · ' + _fdr2MajorConfirmModeLabel(e.mode) +
        (e.note ? ' · ' + e.note : ''));
    });
    content = rows.join('\n');
  }
  return {
    ok: true, format: fmt, count: log.length, content: content,
    filename: fmt === 'csv' ? '大事确认记录.csv' : '大事确认记录.txt',
    note: log.length
      ? '抄好了：一共 ' + log.length + ' 笔，整段复制就能留底。导出不花钱，记录本身不动。'
      : '眼下还没有留档的大事，这份' +
        (fmt === 'csv' ? '只有表头' : '是空的') +
        '；导出不花钱，记录本身不动。',
  };
}
/* 任命卡上眼下摆不摆导出那一份、摆哪一种：只换这一
 * 页的看法，不进存档、不动账，与代行日志翻看同理。 */
var _fdr2MajorExportFormat = null;
function fdr2ShowMajorConfirmExport(format) {
  if (format == null || format === '' || format === 'hide') {
    _fdr2MajorExportFormat = null;
    return { ok: true, format: null, note: '导出那一份收起来了，记录照旧留着。' };
  }
  var exp = fdr2MajorConfirmExport(format);
  if (!exp.ok) return exp;
  _fdr2MajorExportFormat = exp.format;
  return exp;
}
/* ---- v2.69 确认记录存成一份文件带走 ----
 * 整段复制留底照旧不动；另给一份真文件：表格的存
 * 成表格文件、文字的存成文字文件，文件名带上今天
 * 的日子。抄内容走上面同一支导出（表格的逗号/引号/
 * 换行都已包好，还没留过档时只有表头），这里只管
 * 起名与存文件；存文件不花钱、不改记录、不落键。
 * 纯的那支只算文件名与内容，谁都能测；真存的那支
 * 才碰存文件的本事，碰不到就明说存不了、请整段复
 * 制留底，不崩。 */
function _fdr2MajorConfirmFileDate(dateStr) {
  if (typeof dateStr === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  try {
    if (typeof gameDate === 'function') {
      var dt = gameDate(_fdrDay());
      if (dt && typeof dt.getFullYear === 'function') {
        var mm = String(dt.getMonth() + 1);
        var dd = String(dt.getDate());
        return dt.getFullYear() + '-' +
          (mm.length < 2 ? '0' + mm : mm) + '-' +
          (dd.length < 2 ? '0' + dd : dd);
      }
    }
  } catch (e) {}
  var now = new Date();
  var m2 = String(now.getMonth() + 1);
  var d2 = String(now.getDate());
  return now.getFullYear() + '-' +
    (m2.length < 2 ? '0' + m2 : m2) + '-' +
    (d2.length < 2 ? '0' + d2 : d2);
}
function fdr2MajorConfirmDownloadFile(format, dateStr) {
  var exp = fdr2MajorConfirmExport(format);
  if (!exp.ok) return exp;
  var isCsv = exp.format === 'csv';
  return {
    ok: true, format: exp.format, count: exp.count,
    filename: '确认记录-' + _fdr2MajorConfirmFileDate(dateStr) +
      (isCsv ? '.csv' : '.txt'),
    /* 表格文件打头带个记号，表格软件打开时中文不乱 */
    content: isCsv ? '\ufeff' + exp.content : exp.content,
    mimeType: isCsv ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8',
    note: exp.count
      ? '一共 ' + exp.count + ' 笔，存成一份文件带走；存文件不花钱，记录本身不动。'
      : '眼下还没有留档的大事，这份文件' +
        (isCsv ? '只有表头' : '是空的') +
        '；存文件不花钱，记录本身不动。',
  };
}
function _fdr2DownloadPick(opts, name) {
  if (opts && Object.prototype.hasOwnProperty.call(opts, name)) {
    return opts[name];
  }
  try {
    if (name === 'document' &&
        typeof document !== 'undefined') return document;
    if (name === 'Blob' && typeof Blob !== 'undefined') return Blob;
    if (name === 'URL' && typeof URL !== 'undefined') return URL;
    if (typeof window !== 'undefined' && window) return window[name];
  } catch (e) {}
  return null;
}
function fdr2DownloadMajorConfirm(format, opts) {
  var file = fdr2MajorConfirmDownloadFile(format,
    opts && opts.date);
  if (!file.ok) return file;
  var fail = {
    ok: false, format: file.format, count: file.count,
    filename: file.filename, content: file.content,
    reason: '眼下这台机器存不了文件，先把确认记录整段复制留底，记录本身不动。',
  };
  var url = null;
  var link = null;
  var doc = null;
  try {
    doc = _fdr2DownloadPick(opts, 'document');
    var BlobCtor = _fdr2DownloadPick(opts, 'Blob');
    var urlApi = _fdr2DownloadPick(opts, 'URL');
    if (!doc || typeof doc.createElement !== 'function' ||
        typeof BlobCtor !== 'function' || !urlApi ||
        typeof urlApi.createObjectURL !== 'function') {
      return fail;
    }
    url = urlApi.createObjectURL(
      new BlobCtor([file.content], { type: file.mimeType }));
    link = doc.createElement('a');
    link.href = url;
    link.download = file.filename;
    if (link.style) link.style.display = 'none';
    if (doc.body && typeof doc.body.appendChild === 'function') {
      doc.body.appendChild(link);
    }
    link.click();
    if (link.parentNode &&
        typeof link.parentNode.removeChild === 'function') {
      link.parentNode.removeChild(link);
    } else if (typeof link.remove === 'function') {
      link.remove();
    }
    link = null;
    if (typeof urlApi.revokeObjectURL === 'function') {
      var revoke = function () {
        try { urlApi.revokeObjectURL(url); } catch (e) {}
      };
      if (typeof setTimeout === 'function') setTimeout(revoke, 1000);
      else revoke();
    }
    return {
      ok: true, format: file.format, count: file.count,
      filename: file.filename, content: file.content,
      note: file.count
        ? '存好了：一共 ' + file.count + ' 笔，已经存成「' +
          file.filename + '」带走。存文件不花钱，记录本身不动。'
        : '存好了：眼下还没有留档的大事，「' + file.filename +
          '」' + (file.format === 'csv' ? '只有表头' : '是空的') +
          '。存文件不花钱，记录本身不动。',
    };
  } catch (e) {
    try {
      if (link && link.parentNode &&
          typeof link.parentNode.removeChild === 'function') {
        link.parentNode.removeChild(link);
      }
    } catch (e2) {}
    return fail;
  }
}
/* 任命者眼下还在不在名单里：培养名单、家里成员表、公司花名册
 * 三处有一处对不上，就不能再让他占着这个职位。 */
function _fdr2AppointmentPresence(life, succ) {
  var appt = succ.appointment;
  if (!appt) return { present: false, reason: '眼下没有正式任命' };
  var cand = _fdr2FindCandidate(succ, appt.candidateId);
  if (!cand) return { present: false, reason: appt.candidateName + '已经不在接班人培养名单里' };
  var live = _fdr2CandidateLive(life, cand);
  if (live.gone) {
    return { present: false, reason: appt.candidateName + '已经不在' +
      (cand.kind === 'child' ? '家里成员表' : '公司花名册') + '里' };
  }
  return { present: true, candidate: cand, live: live };
}
/* 人离开名单的自动处置：撤销任命、退居二线随之关闭、预警一并
 * 清掉，留档明示原因。不收文书费——人不是你赶走的，这笔账不
 * 该你出；也不设再任命的间隔，职位空出来就该能重新挑人。 */
function _fdr2AutoDisposeAppointment(v, day, reason) {
  var succ = v.legacy.succession;
  var gone = succ.appointment;
  if (!gone) return null;
  var wasBackstage = !!(succ.backstage && succ.backstage.on);
  var lastAdvisorDay = succ.backstage ? succ.backstage.lastAdvisorDay : null;
  succ.appointment = null;
  succ.appointmentAlert = null;
  succ.delegateLimitNotice = null;
  succ.backstage = { on: false, sinceDay: null, lastDelegatedDay: null, lastAdvisorDay: lastAdvisorDay != null ? lastAdvisorDay : null };
  var note = reason + '，他的' + gone.roleName + '任命自动撤销，职位空出来了' +
    (wasBackstage ? '；没人代行日常决策，你随之恢复亲政' : '') +
    '。这一步不收文书费，也不设再任命的间隔——重新挑一位「可接班」的人就能再任命。';
  _fdr2AppointmentHist(succ, day, '自动撤销', gone, 0, note);
  _fdrLedger(v.st, day, 'succession', 0, note);
  try { if (typeof histRecord === 'function') histRecord('组织', gone.candidateName + '的' + gone.roleName + '任命自动撤销', note, 0); } catch (e) {}
  return { candidateId: gone.candidateId, name: gone.candidateName, roleName: gone.roleName,
    wasStatus: gone.status, backstageOff: wasBackstage, feeYuan: 0, reason: reason, note: note };
}
/* 定级预警同步：任命者定级掉到「可接班」以下就预警留档（同档
 * 不重复刷），回到门槛就解除留档；观察期满还没回到门槛，重新
 * 摆到你面前待处置。任命本身不动——撤不撤由你处置。 */
function _fdr2SyncAppointmentAlert(v, day) {
  var succ = v.legacy.succession;
  var appt = succ.appointment;
  if (!appt) { succ.appointmentAlert = null; return null; }
  var cand = _fdr2FindCandidate(succ, appt.candidateId);
  if (!cand) return null; // 人不在名单走自动处置，不在这里预警
  var gradeLabel = cand.grade || '未定级';
  var existing = succ.appointmentAlert;
  if (cand.grade === '可接班') {
    if (!existing) return null;
    var prevLimit = _fdr2EffectiveDelegateLimit(succ);
    var wasLimited = prevLimit !== 'normal';
    succ.appointmentAlert = null;
    var clearNote = appt.candidateName + '的定级回到「可接班」了，先前的预警解除，' + appt.roleName + '任命照旧' +
      (wasLimited ? '；代行限制也随之解除，恢复照常代行' : '') + '。';
    _fdr2AppointmentHist(succ, day, '预警解除', appt, 0, clearNote);
    _fdrLedger(v.st, day, 'succession', 0, clearNote);
    /* 限制随预警解除自动失效：这一回留档提示，界面明示，
     * 往后重复查看不再重复记（v2.66）。 */
    var clearNotice = wasLimited
      ? _fdr2SetDelegateLimitNotice(succ, day, appt, prevLimit,
          'alert-cleared') : null;
    return { cleared: true, candidateId: appt.candidateId, name: appt.candidateName, note: clearNote,
      delegateLimitNotice: clearNotice };
  }
  if (existing && existing.candidateId === appt.candidateId && existing.gradeAfter === gradeLabel) {
    if (existing.status === '观察期' && existing.observeUntilDay != null && day > existing.observeUntilDay) {
      var prevLimit2 = _fdr2EffectiveDelegateLimit(succ);
      var wasLimited2 = prevLimit2 !== 'normal';
      existing.status = '待处置';
      existing.observeUntilDay = null;
      existing.day = day;
      existing.delegateLimit = 'normal'; // 观察期满，代行限制自动失效，要限再重新定
      existing.note = appt.candidateName + '的观察期满了，定级还是「' + gradeLabel + '」，没回到「可接班」。任命还留着，等你处置：再定一期观察，还是撤销任命' +
        (wasLimited2 ? '；观察期间定的代行限制已自动失效，恢复照常代行，要限再重新定' : '') + '。';
      _fdr2AppointmentHist(succ, day, '观察期满', appt, 0, existing.note);
      _fdrLedger(v.st, day, 'succession', 0, existing.note);
      /* 限制随观察期满自动失效：这一回留档提示，界面明
       * 示，往后重复查看不再重复记（v2.66）。 */
      if (wasLimited2) {
        _fdr2SetDelegateLimitNotice(succ, day, appt, prevLimit2,
          'observe-expired');
      }
      return existing;
    }
    return null; // 同一档已经预警过，不刷屏
  }
  /* 观察期已经满了、定级又变一档：限制照样到期失效并
   * 提示，不因为换了新预警就一直限下去（v2.66）。 */
  var observeExpired = !!(existing &&
    existing.candidateId === appt.candidateId &&
    existing.status === '观察期' && existing.observeUntilDay != null &&
    day > existing.observeUntilDay);
  var prevLimit3 = observeExpired
    ? _fdr2EffectiveDelegateLimit(succ) : 'normal';
  var alert = {
    day: day, candidateId: appt.candidateId, candidateName: appt.candidateName,
    gradeBefore: existing && existing.candidateId === appt.candidateId ? existing.gradeAfter : '可接班',
    gradeAfter: gradeLabel, status: '待处置', observeUntilDay: null,
    /* 定级又变一档、预警还在：你定的代行限制不悄悄丢掉；
     * 观察期满了的除外，限制到期失效恢复照常。 */
    delegateLimit: observeExpired ? 'normal'
      : existing && existing.candidateId === appt.candidateId
        ? _fdr2EffectiveDelegateLimit(succ) : 'normal',
    note: appt.candidateName + '身上有' + appt.roleName + '的正式任命，眼下定级是「' + gradeLabel +
      '」，够不上任命时的「可接班」门槛了。任命先留着不静默撤销，等你处置：定 ' +
      FDR2_PARAMS.succession.alertObserveDays + ' 天观察期看他能不能回到门槛，还是撤销任命。' +
      (observeExpired && prevLimit3 !== 'normal'
        ? '先前观察期间定的代行限制已经期满失效，恢复照常代行，要限再重新定。'
        : ''),
  };
  succ.appointmentAlert = alert;
  succ.delegateLimitNotice = null; // 新预警起来，旧的恢复提示作废
  _fdr2AppointmentHist(succ, day, '定级预警', appt, 0, alert.note);
  if (observeExpired && prevLimit3 !== 'normal') {
    _fdr2SetDelegateLimitNotice(succ, day, appt, prevLimit3,
      'observe-expired');
  }
  _fdrLedger(v.st, day, 'succession', 0, alert.note);
  try { if (typeof histRecord === 'function') histRecord('组织', appt.candidateName + '定级降到「' + gradeLabel + '」，任命待处置', alert.note, 0); } catch (e) {}
  return alert;
}
function _fdr2AlertSyncNeeded(peek, day) {
  var succ = peek.legacy.succession;
  var appt = succ.appointment;
  if (!appt) return false;
  var cand = _fdr2FindCandidate(succ, appt.candidateId);
  if (!cand) return false;
  var existing = succ.appointmentAlert;
  if (cand.grade === '可接班') return !!existing;
  var gradeLabel = cand.grade || '未定级';
  if (!existing || existing.candidateId !== appt.candidateId || existing.gradeAfter !== gradeLabel) return true;
  return existing.status === '观察期' && existing.observeUntilDay != null && day > existing.observeUntilDay;
}
/* 退居二线期间每周代行一件日常事：路子决定先抓什么，做完留档
 * 并长一点本事（封顶）。一次至多补记四周，久未打开不刷屏；
 * 没退居二线、没人在任，一件都不代行。 */
function _fdr2SettleDelegated(v, day) {
  var succ = v.legacy.succession;
  var appt = succ.appointment;
  var out = [];
  if (!appt || appt.status !== '在任' || !succ.backstage || !succ.backstage.on) return out;
  var P = FDR2_PARAMS.succession;
  var last = succ.backstage.lastDelegatedDay != null ? succ.backstage.lastDelegatedDay : succ.backstage.sinceDay;
  if (last == null) last = day;
  while (day - last >= P.delegatedEveryDays && out.length < P.delegatedCatchupMax) {
    var dueDay = last + P.delegatedEveryDays;
    var limit = _fdr2EffectiveDelegateLimit(succ);
    var style = _fdr2SuccessorStyle(v.life, succ, appt);
    if (limit === 'paused') {
      /* 暂停代行：这一周跳过并留档明示原因，本事不长、来客不受影响 */
      var skipEntry = {
        day: dueDay, candidateId: appt.candidateId, candidateName: appt.candidateName,
        styleId: style ? style.id : null, styleName: style ? style.name : '暂无',
        title: '这一周没代行日常事',
        detail: '定级预警期间你定了暂停代行，日常事等你过目，' + appt.candidateName + '先歇着。',
        impact: '这一周没有代行，各店来客不受代行影响。',
        abilityGain: 0, opsDelta: 0, delegateLimit: limit, skipped: true,
      };
      succ.backstageLog.push(skipEntry);
      out.push(skipEntry);
      last = dueDay;
      continue;
    }
    var catalogue = style && style.id ? _fdr2StyleById(style.id).decisions : FDR2_DELEGATED_ROUTINE;
    if (limit === 'small') {
      var smallOnly = catalogue.filter(function (d) { return d.scope === 'small'; });
      catalogue = smallOnly.length ? smallOnly
        : FDR2_DELEGATED_ROUTINE.filter(function (d) { return d.scope === 'small'; });
    }
    var decision = catalogue[_fdrHash('delegated:' + appt.candidateId + ':' + dueDay) % catalogue.length];
    var gain = _fdr2DelegatedWeeklyGain(style ? style.id : null);
    var cand = _fdr2FindCandidate(succ, appt.candidateId);
    if (cand && cand.kind === 'child') {
      var m = _fdr2FindMember(v.life, cand.refId);
      if (m) m.ability = Math.min(100, Math.round((m.ability + gain) * 100) / 100);
    } else if (cand && cand.kind === 'exec') {
      try {
        if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
          EMP.forEach(function (e) { if (e.id === cand.refId) e.ability = Math.min(98, Math.round(((e.ability || 0) + gain) * 100) / 100); });
        }
      } catch (e) {}
    }
    var ops = _fdr2DelegatedOpsOf(v.life, succ);
    var entry = {
      day: dueDay, candidateId: appt.candidateId, candidateName: appt.candidateName,
      styleId: style ? style.id : null, styleName: style ? style.name : '暂无',
      title: decision.title, detail: decision.detail,
      impact: decision.impact + appt.candidateName + '亲自盯了一周，本事也长了一点。' +
        (limit === 'small' ? '这一周只代行小事，稍大一点的日常事等你过目。' : '') +
        '他代行这阵子，' + _fdr2OpsDeltaText(ops.delta) + '。',
      abilityGain: gain, opsDelta: ops.delta, delegateLimit: limit, skipped: false,
    };
    succ.backstageLog.push(entry);
    out.push(entry);
    last = dueDay;
  }
  if (out.length) {
    succ.backstage.lastDelegatedDay = last;
    if (succ.backstageLog.length > 30) succ.backstageLog.splice(0, succ.backstageLog.length - 30);
  }
  return out;
}
/* 打开传承页/动手前先把联动对齐：交接到期、离开名单、定级预警、
 * 每周代行。什么都不用办时只读不落键，默认开局零变化。 */
function fdr2LazySettleSuccessionLinkage() {
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  var appt = succ.appointment;
  if (!appt) return null;
  var today = _fdrDay();
  var P = FDR2_PARAMS.succession;
  var settleDue = appt.status === '交接中' && today >= appt.effectiveDay;
  var presence = _fdr2AppointmentPresence(peek.life, succ);
  var delegatedDue = false;
  if (presence.present && succ.backstage && succ.backstage.on && (appt.status === '在任' || settleDue)) {
    var last = succ.backstage.lastDelegatedDay != null ? succ.backstage.lastDelegatedDay : succ.backstage.sinceDay;
    delegatedDue = last != null && today - last >= P.delegatedEveryDays;
  }
  if (!settleDue && presence.present && !_fdr2AlertSyncNeeded(peek, today) && !delegatedDue) return null;
  var v = _fdr2Ensure();
  var out = {};
  var done = _fdr2SettleAppointment(v, today);
  if (done) out.settled = done;
  var now = _fdr2AppointmentPresence(v.life, v.legacy.succession);
  if (!now.present) {
    out.autoRevoked = _fdr2AutoDisposeAppointment(v, today, now.reason);
  } else {
    var alertChange = _fdr2SyncAppointmentAlert(v, today);
    if (alertChange) out.alert = alertChange;
    var delegated = _fdr2SettleDelegated(v, today);
    if (delegated.length) out.delegated = delegated;
  }
  _fdrEmit();
  return out;
}
/* 定级预警的处置：定观察期（不收费，看他能不能回到门槛）或
 * 撤销任命（走既有撤销，文书费与间隔照旧）。 */
function fdr2ResolveAppointmentAlert(choice) {
  fdr2LazySettleSuccessionLinkage();
  var peek = _fdr2Peek();
  var alert = peek.legacy.succession.appointmentAlert;
  if (!alert) return { ok: false, reason: '眼下没有待处置的定级预警' };
  if (choice === 'revoke') {
    var r = fdr2RevokeSuccessorAppointment();
    if (r.ok) r.alertResolved = 'revoke';
    return r;
  }
  if (choice !== 'observe') {
    return { ok: false, reason: '处置要在定观察期和撤销任命里选一个' };
  }
  if (alert.status === '观察期') {
    return { ok: false, reason: alert.candidateName + '已经在观察期里了，到 ' + _fdr2DateTxt(alert.observeUntilDay) + ' 再看定级回没回到「可接班」' };
  }
  var today = _fdrDay();
  var v = _fdr2Ensure();
  var live = v.legacy.succession.appointmentAlert;
  var appt = v.legacy.succession.appointment;
  live.status = '观察期';
  live.observeUntilDay = today + FDR2_PARAMS.succession.alertObserveDays;
  live.note = alert.candidateName + '定级「' + alert.gradeAfter + '」的预警先定 ' +
    FDR2_PARAMS.succession.alertObserveDays + ' 天观察期：任命留着，' + _fdr2DateTxt(live.observeUntilDay) +
    ' 再看定级回没回到「可接班」，回不来再处置。';
  _fdr2AppointmentHist(v.legacy.succession, today, '定观察期', appt, 0, live.note);
  _fdrLedger(v.st, today, 'succession', 0, live.note);
  _fdrEmit();
  return { ok: true, choice: 'observe', candidateId: alert.candidateId, name: alert.candidateName,
    gradeAfter: alert.gradeAfter, observeUntilDay: live.observeUntilDay, feeYuan: 0,
    note: alert.candidateName + '先观察 ' + FDR2_PARAMS.succession.alertObserveDays + ' 天，任命留着' };
}
/* 预警/观察期间定代行限制：照常、只代行小事、暂停代行三档，
 * 不收费。没有预警时不能定——平常代行照旧，不给日常事加枷锁；
 * 预警解除或观察期满，限制自动失效恢复照常。 */
function fdr2SetDelegateLimit(limit) {
  fdr2LazySettleSuccessionLinkage();
  var def = _fdr2InList(FDR2_PARAMS.succession.delegateLimits, limit);
  if (!def) return { ok: false, reason: '代行范围要在照常代行、只代行小事、暂停代行里选一个' };
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  var alert = succ.appointmentAlert;
  if (!alert || !succ.appointment) {
    return { ok: false, reason: '眼下没有定级预警，代行照旧，不用定限制——等定级掉到「可接班」以下预警了，再定他代行的范围' };
  }
  if ((alert.delegateLimit || 'normal') === limit) {
    return { ok: false, reason: '眼下已经是「' + def.name + '」了，不用重复定' };
  }
  var today = _fdrDay();
  var v = _fdr2Ensure();
  var live = v.legacy.succession.appointmentAlert;
  var appt = v.legacy.succession.appointment;
  live.delegateLimit = limit;
  v.legacy.succession.delegateLimitNotice = null; // 重新定了范围，旧的恢复提示作废
  var note = alert.candidateName + '定级「' + alert.gradeAfter + '」预警期间，代行范围定为「' + def.name + '」：' +
    def.desc + (alert.status === '观察期'
      ? '观察期到 ' + _fdr2DateTxt(alert.observeUntilDay) + '，期满限制自动失效；定级回到「可接班」预警解除，限制也随之解除。'
      : '预警解除后限制随之解除，恢复照常代行。');
  _fdr2AppointmentHist(v.legacy.succession, today, '代行限制', appt, 0, note);
  _fdrLedger(v.st, today, 'succession', 0, note);
  _fdrEmit();
  return { ok: true, delegateLimit: limit, delegateLimitName: def.name,
    candidateId: alert.candidateId, name: alert.candidateName, feeYuan: 0, note: note };
}
/* 创始人顾问会议：退居二线后接班人请你以顾问身份把关。真花
 * 个人钱、真耗精力、隔 30 天才能再开；谈什么看眼下真实的事——
 * 有预警先谈预警，有代行留档就着最近一件谈，都没有就谈交接
 * 至今的局面，不编数字。 */
function fdr2HoldAdvisorMeeting() {
  fdr2LazySettleSuccessionLinkage();
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  var appt = succ.appointment;
  if (!appt || appt.status !== '在任' || !succ.backstage || !succ.backstage.on) {
    return { ok: false, reason: '你还在亲政，日常事都过你的手，用不着顾问会议——退居二线后，' +
      (appt ? appt.candidateName : '接班人') + '拿不准的事再请你以顾问身份把关' };
  }
  var P = FDR2_PARAMS.succession;
  var today = _fdrDay();
  var lastDay = succ.backstage.lastAdvisorDay;
  if (lastDay != null && today - lastDay < P.advisorCooldownDays) {
    return { ok: false, reason: '上次顾问会议才过去 ' + (today - lastDay) + ' 天，隔 ' + P.advisorCooldownDays +
      ' 天再开——你退居二线是养身子的，天天开会和亲政没两样' };
  }
  var short = _fdr2RefuseIfShort(_fdrC(P.advisorFeeYuan), '开一次顾问会议（场地与记录）');
  if (short) return short;
  var style = _fdr2SuccessorStyle(peek.life, succ, appt);
  var topic;
  if (succ.appointmentAlert) {
    topic = '先谈他的定级：眼下「' + succ.appointmentAlert.gradeAfter + '」，够不上「可接班」门槛，' +
      (succ.appointmentAlert.status === '观察期'
        ? '观察期到 ' + _fdr2DateTxt(succ.appointmentAlert.observeUntilDay) + '，回来之前要拿实事说话'
        : '预警还等着处置，观察还是撤销，你当面把话说清');
  } else if (succ.backstageLog.length) {
    var latest = succ.backstageLog[succ.backstageLog.length - 1];
    topic = '就着他最近代行的「' + latest.title + '」谈：' + latest.impact +
      '你提醒他' + (style && style.id === 'enterprising' ? '试新东西可以，放大之前先看试出来的结果'
        : style && style.id === 'steady' ? '账守得住是好事，也别把机会都守没了'
        : style && style.id === 'pragmatic' ? '一线盯得紧是好事，大方向也要抬头看'
        : '日常事自己拿主意，大事再来找你');
  } else {
    var cand = _fdr2FindCandidate(succ, appt.candidateId);
    topic = '谈交接至今的局面：他定级「' + ((cand && cand.grade) || '未定级') + '」，你退居二线 ' +
      Math.max(0, today - (succ.backstage.sinceDay || today)) + ' 天了，日常事由他代行，大事须你亲手拍板，这条线当面再说清一遍';
  }
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(P.advisorFeeYuan))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var energyBefore = Math.round(v.life.energy);
  v.life.energy = Math.max(0, energyBefore - P.advisorEnergyCost);
  v.legacy.succession.backstage.lastAdvisorDay = today;
  var note = appt.candidateName + '请你以顾问身份把关，开了一次顾问会议：' + topic +
    '。场地与记录费 ' + _fdrMoneyTxt(P.advisorFeeYuan) + ' 从个人账户出，公司账上不动；你耗了 ' +
    P.advisorEnergyCost + ' 点精力（' + energyBefore + ' 降到 ' + v.life.energy + '），往后每 ' +
    P.advisorEnergyRecoverDaysPerPoint + ' 天养回 1 点，约 ' +
    (P.advisorEnergyCost * P.advisorEnergyRecoverDaysPerPoint) +
    ' 天养满，没养满之前精力养不到退居二线的底线 ' + P.backstageEnergyFloor + '。';
  v.legacy.succession.advisorLog.push({
    day: today, feeYuan: P.advisorFeeYuan, candidateId: appt.candidateId,
    candidateName: appt.candidateName, note: note,
  });
  if (v.legacy.succession.advisorLog.length > 30) {
    v.legacy.succession.advisorLog.splice(0, v.legacy.succession.advisorLog.length - 30);
  }
  _fdrLedger(v.st, today, 'succession', -_fdrC(P.advisorFeeYuan), note);
  try { if (typeof histRecord === 'function') histRecord('组织', '创始人顾问会议', note, -P.advisorFeeYuan); } catch (e) {}
  _fdrEmit();
  return { ok: true, feeYuan: P.advisorFeeYuan, energyCost: P.advisorEnergyCost,
    energyBefore: energyBefore, energyAfter: v.life.energy,
    energyRecoverDays: P.advisorEnergyCost * P.advisorEnergyRecoverDaysPerPoint,
    nextDay: today + P.advisorCooldownDays, candidateId: appt.candidateId, name: appt.candidateName, note: note };
}
function _fdr2AppointmentHist(succ, day, action, appt, feeYuan, note) {
  succ.appointmentHist.push({
    day: day, action: action,
    candidateId: appt ? appt.candidateId : null,
    candidateName: appt ? appt.candidateName : '',
    roleName: appt ? appt.roleName : '',
    feeYuan: feeYuan || 0, note: note || '',
  });
  if (succ.appointmentHist.length > 30) succ.appointmentHist.splice(0, succ.appointmentHist.length - 30);
}
function _fdr2SettleAppointment(v, day) {
  var succ = v.legacy.succession;
  var appt = succ && succ.appointment;
  if (!appt || appt.status !== '交接中' || day < appt.effectiveDay) return null;
  appt.status = '在任';
  appt.completedDay = appt.effectiveDay;
  var note = appt.candidateName + '正式出任' + appt.roleName + '：权力交接办完了，各中心往后先向他汇报，大事再到你这里。';
  _fdr2AppointmentHist(succ, appt.effectiveDay, '交接完成', appt, 0, note);
  _fdrLedger(v.st, appt.effectiveDay, 'succession', 0, note + '仪式费早已从个人账户付清，这一步不再扣钱，公司账上也不动。');
  try { if (typeof histRecord === 'function') histRecord('组织', appt.candidateName + '正式出任' + appt.roleName, note, 0); } catch (e) {}
  return { candidateId: appt.candidateId, name: appt.candidateName, roleId: appt.roleId, roleName: appt.roleName, effectiveDay: appt.effectiveDay };
}
/* 查看传承页/总览时懒结算到期交接：没到期只读不落键，重复看不重复记。 */
function fdr2LazySettleAppointment() {
  var peek = _fdr2Peek();
  var appt = peek.legacy.succession.appointment;
  if (!appt || appt.status !== '交接中' || _fdrDay() < appt.effectiveDay) return null;
  var v = _fdr2Ensure();
  var done = _fdr2SettleAppointment(v, _fdrDay());
  if (done) _fdrEmit();
  return done;
}
function fdr2AppointSuccessor(candidateId, roleId) {
  fdr2LazySettleSuccessionLinkage(); // 先任命者离开名单的，先自动处置再谈新任命
  var role = _fdr2InList(FDR2_PARAMS.succession.appointmentRoles, roleId);
  if (!role) return { ok: false, reason: '任命的职位要在副董事长和联席 CEO 里选一个' };
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  if (succ.appointment) {
    var cur = succ.appointment;
    return { ok: false, reason: cur.candidateName + (cur.status === '交接中'
      ? '正在办出任' + cur.roleName + '的交接，' + _fdr2DateTxt(cur.effectiveDay) + ' 正式在任；想换人或换职，先撤销这次任命'
      : '已经正式出任' + cur.roleName + '了；想换人或换职，先撤销任命，隔 ' + FDR2_PARAMS.succession.reappointCooldownDays + ' 天再任命') };
  }
  var today = _fdrDay();
  if (succ.lastRevokeDay != null && today - succ.lastRevokeDay < FDR2_PARAMS.succession.reappointCooldownDays) {
    return { ok: false, reason: '上次任命撤销才过去 ' + (today - succ.lastRevokeDay) + ' 天，隔满 ' + FDR2_PARAMS.succession.reappointCooldownDays + ' 天再任命，免得朝令夕改' };
  }
  var cand = _fdr2FindCandidate(succ, candidateId);
  if (!cand) return { ok: false, reason: '这个人不在接班人培养名单里，正式任命要从名单里挑' };
  if (cand.grade !== '可接班') {
    return { ok: false, reason: cand.name + '的定级是「' + (cand.grade || '未定级') + '」，还没到「可接班」；正式任命' + role.name + '要等考核定级或董事会评估到了「可接班」再说' };
  }
  var live = _fdr2CandidateLive(peek.life, cand);
  if (live.gone) return { ok: false, reason: cand.name + '已经不在' + (cand.kind === 'child' ? '家里成员表' : '公司花名册') + '里了，任命不了' };
  if (_fdr2ActivePilot(succ, candidateId, null)) {
    return { ok: false, reason: cand.name + '正在代管一摊生意，代管期满出成绩单了再办正式任命，一次只担一件事' };
  }
  if (cand.rotations.some(function (r) { return r.status === '轮岗中'; })) {
    return { ok: false, reason: cand.name + '正在轮岗中，这一站结业了再办正式任命' };
  }
  var fee = role.ceremonyFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '办' + cand.name + '出任' + role.name + '的交接仪式');
  if (short) return short;
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var appt = {
    candidateId: cand.id, candidateName: cand.name, kind: cand.kind,
    roleId: role.id, roleName: role.name, status: '交接中',
    appointedDay: today, effectiveDay: today + role.ceremonyDays, completedDay: null,
    ceremonyFeeYuan: fee, ceremonyDays: role.ceremonyDays,
  };
  v.legacy.succession.appointment = appt;
  v.legacy.succession.appointmentAlert = null; // 新任命从干净的账开始
  var note = '任命' + cand.name + '出任' + role.name + '，权力交接仪式开始：文书、公告、向各中心交代清楚要 ' + role.ceremonyDays + ' 天，仪式费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出，公司账上不动。期满那天正式在任。';
  _fdr2AppointmentHist(v.legacy.succession, today, '任命', appt, fee, note);
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), note);
  try { if (typeof histRecord === 'function') histRecord('组织', '任命' + cand.name + '出任' + role.name, note, -fee); } catch (e) {}
  _fdrEmit();
  return { ok: true, candidateId: cand.id, name: cand.name, roleId: role.id, roleName: role.name, status: '交接中', appointedDay: today, effectiveDay: appt.effectiveDay, ceremonyDays: role.ceremonyDays, feeYuan: fee, note: cand.name + '出任' + role.name + '的交接开始了，' + role.ceremonyDays + ' 天后正式在任' };
}
function fdr2RevokeSuccessorAppointment() {
  fdr2LazySettleSuccessionLinkage();
  var peek = _fdr2Peek();
  var appt = peek.legacy.succession.appointment;
  if (!appt) return { ok: false, reason: '眼下没有正式任命，无从撤销' };
  var fee = FDR2_PARAMS.succession.revokeAppointmentFeeYuan;
  var short = _fdr2RefuseIfShort(_fdrC(fee), '办撤销任命的文书');
  if (short) return short;
  var today = _fdrDay();
  var v = _fdr2Ensure();
  if (!_fdrBankAddC(-_fdrC(fee))) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var gone = v.legacy.succession.appointment;
  var wasBackstage = !!(v.legacy.succession.backstage && v.legacy.succession.backstage.on);
  var lastAdvisorDay = v.legacy.succession.backstage ? v.legacy.succession.backstage.lastAdvisorDay : null;
  v.legacy.succession.appointment = null;
  v.legacy.succession.appointmentAlert = null; // 任命撤销，预警一并了结
  v.legacy.succession.delegateLimitNotice = null;
  v.legacy.succession.backstage = { on: false, sinceDay: null, lastDelegatedDay: null, lastAdvisorDay: lastAdvisorDay != null ? lastAdvisorDay : null };
  v.legacy.succession.lastRevokeDay = today;
  var note = '撤销了' + gone.candidateName + '的' + gone.roleName + '任命' + (gone.status === '交接中' ? '（交接还没办完就叫停）' : '') +
    '，文书与公告费 ' + _fdrMoneyTxt(fee) + ' 从个人账户出，已花的交接仪式费不退' +
    (wasBackstage ? '；你也随之恢复亲政' : '') + '。隔 ' + FDR2_PARAMS.succession.reappointCooldownDays + ' 天才能再任命。';
  _fdr2AppointmentHist(v.legacy.succession, today, '撤销', gone, fee, note);
  _fdrLedger(v.st, today, 'succession', -_fdrC(fee), note);
  try { if (typeof histRecord === 'function') histRecord('组织', '撤销' + gone.candidateName + '的' + gone.roleName + '任命', note, -fee); } catch (e) {}
  _fdrEmit();
  return { ok: true, candidateId: gone.candidateId, name: gone.candidateName, roleName: gone.roleName, wasStatus: gone.status, feeYuan: fee, backstageOff: wasBackstage, nextAppointDay: today + FDR2_PARAMS.succession.reappointCooldownDays, note: gone.candidateName + '的' + gone.roleName + '任命撤销了' + (wasBackstage ? '，你恢复亲政' : '') };
}
function fdr2SetFounderBackstage(on) {
  fdr2LazySettleSuccessionLinkage();
  on = !!on;
  var peek = _fdr2Peek();
  var succ = peek.legacy.succession;
  var isOn = !!(succ.backstage && succ.backstage.on);
  if (on === isOn) return { ok: false, reason: on ? '你已经退居二线了' : '你本来就在亲政' };
  if (on && (!succ.appointment || succ.appointment.status !== '在任')) {
    return { ok: false, reason: succ.appointment
      ? succ.appointment.candidateName + '还在办交接，正式在任了你才能退居二线'
      : '还没有人正式任命在任，你退居二线了日常决策没人代行——先任命一位「可接班」的人' };
  }
  var today = _fdrDay();
  var v = _fdr2Ensure();
  var appt = v.legacy.succession.appointment;
  var lastAdvisorDay = v.legacy.succession.backstage ? v.legacy.succession.backstage.lastAdvisorDay : null;
  v.legacy.succession.backstage = on
    ? { on: true, sinceDay: today, lastDelegatedDay: today, lastAdvisorDay: lastAdvisorDay != null ? lastAdvisorDay : null }
    : { on: false, sinceDay: null, lastDelegatedDay: null, lastAdvisorDay: lastAdvisorDay != null ? lastAdvisorDay : null };
  var note = on
    ? '你退居二线了：日常决策由' + appt.candidateName + '（' + appt.roleName + '）代行，你只看大事；歇得着了，精力回落底线抬到 ' + FDR2_PARAMS.succession.backstageEnergyFloor + '（平常 ' + FDR2_PARAMS.energyFloor + '），身子慢慢养回来。'
    : '你恢复亲政了：日常决策重新过你的手' + (appt ? '，' + appt.candidateName + '仍是' + appt.roleName + '，大事小事一起商量' : '') + '；精力忙起来会照常往下掉。';
  _fdr2AppointmentHist(v.legacy.succession, today, on ? '退居二线' : '恢复亲政', appt, 0, note);
  _fdrLedger(v.st, today, 'succession', 0, note);
  try { if (typeof histRecord === 'function') histRecord('组织', on ? '创始人退居二线' : '创始人恢复亲政', note, 0); } catch (e) {}
  _fdrEmit();
  return { ok: true, on: on, sinceDay: on ? today : null, energyFloor: _fdr2BackstageEnergyFloor(v.legacy), note: on ? '你退居二线了，日常决策由' + appt.candidateName + '代行' : '你恢复亲政了' };
}

/* ---- 挂载用卡片（财富传承页签追加；按钮 data-fdr-act 由界面层绑定） ---- */
function _fdr2SuccEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function fdr2SuccessionHTML() {
  fdr2LazySettleDuePilots(); // 打开传承页先把到期代管的成绩单结算出来
  var o = fdr2SuccessionOverview();
  var h = '<div class="miniCard glass"><h4>接班人培养</h4>';
  if (!o.planStarted) {
    h += '<div class="cpNote">家业往后交到谁手里，提前几年就开始准备：从自家孩子和高管里挑候选人，一站站轮岗历练，考核定级。请顾问定计划 ' + _fdrMoneyTxt(o.planSetupFeeYuan) + '，从个人账户出。</div>' +
      '<div style="margin-top:8px"><button class="actBtn blue" data-fdr-act="succ-start-plan">定下培养计划</button></div>';
  } else {
    h += o.candidates.map(function (c) {
      return '<div class="kvR"><span>' + _fdr2SuccEsc(c.name) + (c.grade ? ' · ' + _fdr2SuccEsc(c.grade) : ' · 未定级') +
        ' · 轮岗结业 ' + c.rotationsDone + '/4 站' + (c.activeRotation ? ' · 正在轮岗' : '') + (c.goneNote ? ' · ' + _fdr2SuccEsc(c.goneNote) : '') + '</span>' +
        '<span>' + (c.nextStage ? '<button class="actBtn" data-fdr-act="succ-rotation" data-fdr-id="' + _fdr2SuccEsc(c.id) + '">去「' + _fdr2SuccEsc(c.nextStage.name) + '」轮岗</button> ' : '') +
        '<button class="actBtn" data-fdr-act="succ-assess" data-fdr-id="' + _fdr2SuccEsc(c.id) + '">考核定级</button></span></div>';
    }).join('');
    h += o.pool.filter(function (c) { return !c.enrolled; }).map(function (c) {
      return '<div class="kvR"><span>' + _fdr2SuccEsc(c.name) + ' · ' + _fdr2SuccEsc(c.title) + (c.eligible ? '' : ' · ' + _fdr2SuccEsc(c.ineligibleReason)) + '</span>' +
        (c.eligible ? '<button class="actBtn" data-fdr-act="succ-enroll" data-fdr-id="' + _fdr2SuccEsc(c.id) + '">进培养名单</button>' : '') + '</div>';
    }).join('');
    h += '<div class="cpNote">' + (o.planB
      ? '接班预案：' + _fdr2SuccEsc(o.planB.trigger) + '，由' + _fdr2SuccEsc(o.planB.candidateName) + '临时接手理事。'
      : '接班预案还没落纸：考核过关的人里挑一个，写明什么情形下由他临时接手。') + '</div>';
    var graded = o.candidates.filter(function (c) { return c.grade && c.grade !== '待培养'; });
    if (graded.length) {
      h += '<div style="margin-top:8px"><select id="fdrSuccPlanBWho" style="padding:6px;font-size:13px">' +
        graded.map(function (c) { return '<option value="' + _fdr2SuccEsc(c.id) + '">' + _fdr2SuccEsc(c.name) + '（' + _fdr2SuccEsc(c.grade) + '）</option>'; }).join('') +
        '</select> <input id="fdrSuccPlanBTrigger" type="text" placeholder="什么情形下接手，如：我住院超过一个月" style="width:240px;padding:6px;font-size:13px"> ' +
        '<button class="actBtn blue" data-fdr-act="succ-planb">定接班预案</button></div>';
    }
  }
  h += '</div>';
  var lastReview = o.charterReviews.length ? o.charterReviews[o.charterReviews.length - 1] : null;
  h += '<div class="miniCard glass"><h4>家族宪章执行复盘</h4><div class="cpNote">' +
    (lastReview
      ? lastReview.year + ' 年复盘：执行分 ' + lastReview.score + (lastReview.deviations ? '，' + lastReview.deviations + ' 条偏离已明示' : '，条条达标') + '。'
      : '宪章立下之后，每年逐项核对留存、公益、接班人选、控股和公私分明做到了没有，偏离的明说。') +
    '复盘费 ' + _fdrMoneyTxt(o.charterReviewFeeYuan) + ' 从个人账户出，一年一次。</div>' +
    '<div style="margin-top:8px"><button class="actBtn blue" data-fdr-act="succ-charter-review">做今年的复盘</button></div></div>';
  /* v2.61 代管试点：真派去担一摊生意，成绩单对照派出去那天 */
  var pilotReady = o.candidates.filter(function (c) { return c.pilotEligible; });
  h += '<div class="miniCard glass"><h4>代管试点</h4><div class="cpNote">' +
    '考核到「可担一面」以上的人，可以真派去代管一个区域总部、子公司或海外店，担满 ' + o.pilotDays + ' 天出成绩单。一期期满后可以再派同一摊子接着担，也可以换一摊子接着练；换个人代管同一摊子，前后任的成绩单都留着对照。每期的导师陪跑与审计费 ' + _fdrMoneyTxt(o.pilotFeeYuan) + ' 从个人账户出；提前叫停按担过的天数结算，没走完的退回。</div>';
  if (!o.pilotTargets.length) {
    h += '<div class="cpNote">眼下没有真能派去代管的摊子：还没有设立区域总部、没有登记子公司、也没有开业的海外店。先把这些生意办起来，再派人去练。</div>';
  } else {
    h += o.pilotTargets.map(function (t) {
      return '<div class="kvR"><span>' + _fdr2SuccEsc(t.name) + (t.busyBy ? ' · 正由' + _fdr2SuccEsc(t.busyBy) + '代管' : '') +
        (t.termCount ? ' · 已有 ' + t.termCount + ' 任代管过' : '') +
        (t.lastPilot && t.lastPilot.score != null ? '，上一任' + _fdr2SuccEsc(t.lastPilot.candidateName) + '成绩单 ' + t.lastPilot.score + ' 分' : '') + '</span><b>' +
        _fdr2SuccEsc(t.snapshot.headlineLabel) + ' ' + (t.snapshot.headlineYuan == null ? '暂无' : _fdrMoneyTxt(t.snapshot.headlineYuan)) + '</b></div>';
    }).join('');
    if (pilotReady.length) {
      h += '<div style="margin-top:8px"><select id="fdrPilotWho" style="padding:6px;font-size:13px">' +
        pilotReady.map(function (c) { return '<option value="' + _fdr2SuccEsc(c.id) + '">' + _fdr2SuccEsc(c.name) + '（' + _fdr2SuccEsc(c.grade) + '）</option>'; }).join('') +
        '</select> <select id="fdrPilotTarget" style="padding:6px;font-size:13px">' +
        o.pilotTargets.filter(function (t) { return !t.busyBy; }).map(function (t) { return '<option value="' + _fdr2SuccEsc(t.id) + '">' + _fdr2SuccEsc(t.name) + '</option>'; }).join('') +
        '</select> <button class="actBtn blue" data-fdr-act="succ-pilot-start">派去代管</button></div>';
    } else if (o.planStarted) {
      h += '<div class="cpNote">培养名单里还没人考核到「可担一面」，先轮岗考核，够格了再派出去。</div>';
    }
  }
  h += o.candidates.filter(function (c) { return c.pilotTermCount > 0; }).map(function (c) {
    return '<div class="cpNote">' + _fdr2SuccEsc(c.name) + '已代管 ' + c.pilotTermCount + ' 期' +
      (c.pilotSettledCount ? '，出过 ' + c.pilotSettledCount + ' 张成绩单，合计 ' + c.pilotTotalScore + ' 分，平均 ' + c.pilotAvgScore + ' 分' : '，这一期还没到期') + '。</div>';
  }).join('');
  if (!o.pilots.length && o.pilotTargets.length) {
    h += '<div class="cpNote">还没有人真正代管过一摊生意，派出去的第一期期满后，成绩单会留在这里。</div>';
  }
  h += o.pilots.slice().reverse().map(function (p) {
    var targetNow = null;
    o.pilotTargets.forEach(function (t) { if (t.id === p.targetId) targetNow = t; });
    var canRenew = p.status !== '代管中' && targetNow && !targetNow.busyBy &&
      pilotReady.some(function (c) { return c.id === p.candidateId; });
    return '<div class="kvR"><span>' + _fdr2SuccEsc(p.candidateName) + '代管' + _fdr2SuccEsc(p.targetName) +
      ' · 第 ' + p.termForCandidate + ' 期 · ' + _fdr2SuccEsc(p.status) +
      (p.report ? ' · 成绩单 ' + p.report.score + ' 分' : '') + '</span>' +
      (p.status === '代管中'
        ? '<button class="actBtn" data-fdr-act="succ-pilot-stop" data-fdr-id="' + _fdr2SuccEsc(p.id) + '">提前叫停</button>'
        : (canRenew ? '<button class="actBtn" data-fdr-act="succ-pilot-renew" data-fdr-id="' + _fdr2SuccEsc(p.id) + '">再派一期到同一摊子</button>' : '')) + '</div>' +
      (p.report ? '<div class="cpNote">' + _fdr2SuccEsc(p.report.note) + '</div>' : '');
  }).join('');
  h += o.pilotHistoryByTarget.filter(function (g) { return g.terms.length > 1; }).map(function (g) {
    return '<div class="cpNote">' + _fdr2SuccEsc(g.targetName) + '前后任对照：' + g.terms.map(function (r) {
      return '第 ' + r.termForTarget + ' 任' + _fdr2SuccEsc(r.candidateName) +
        (r.score != null ? '成绩单 ' + r.score + ' 分' : '还在代管中');
    }).join('；') + '。</div>';
  }).join('') + '</div>';
  /* v2.61 董事会评估：没立董事会明示改走家族评估 */
  h += '<div class="miniCard glass"><h4>请人评估接班人</h4><div class="cpNote">' +
    (o.board.hasBoard
      ? '董事会立着，可以请董事们评估候选人，结论直接定接班等级。评估费 ' + _fdrMoneyTxt(o.boardEvalFeeYuan) + ' 从个人账户出。'
      : _fdr2SuccEsc(o.board.note) + '，眼下改走家族评估：家里长辈和顾问一起看人，结论最高到「接班梯队」，「可接班」要等董事会立起来再评。评估费 ' + _fdrMoneyTxt(o.familyEvalFeeYuan) + ' 从个人账户出。') + '</div>' +
    o.candidates.filter(function (c) { return c.grade || c.latestPilot; }).map(function (c) {
      return '<div class="kvR"><span>' + _fdr2SuccEsc(c.name) + ' · 定级「' + _fdr2SuccEsc(c.grade || '未定级') + '」' +
        (c.latestEval ? ' · 上次评估「' + _fdr2SuccEsc(c.latestEval.conclusion) + '」' + c.latestEval.score + ' 分' : '') + '</span>' +
        '<button class="actBtn" data-fdr-act="succ-board-eval" data-fdr-id="' + _fdr2SuccEsc(c.id) + '">' + (o.board.hasBoard ? '请董事会评估' : '请家里评估') + '</button></div>';
    }).join('') + '</div>';
  /* v2.61 家族会议 */
  var lastMeeting = o.familyMeetings.length ? o.familyMeetings[o.familyMeetings.length - 1] : null;
  h += '<div class="miniCard glass"><h4>家族会议</h4><div class="cpNote">' +
    (lastMeeting
      ? '上次会议议了 ' + lastMeeting.topics.length + ' 件事，决议都留了档。一年至多两次，隔半年再开。'
      : '把家里人叫到一起，议接班进度、宪章守住了没有、个人资产配置偏了多少，决议留档。一年至多两次。') +
    '场地与顾问费 ' + _fdrMoneyTxt(o.familyMeetingFeeYuan) + ' 从个人账户出。</div>' +
    (lastMeeting ? lastMeeting.topics.map(function (t) {
      return '<div class="kvR"><span>' + _fdr2SuccEsc(t.title) + '</span></div><div class="cpNote">' + _fdr2SuccEsc(t.detail) + _fdr2SuccEsc(t.resolution) + '</div>';
    }).join('') : '') +
    '<div style="margin-top:8px"><button class="actBtn blue" data-fdr-act="succ-family-meeting">开一次家族会议</button></div></div>';
  /* v2.63 正式任命与退居二线 */
  h += '<div class="miniCard glass"><h4>正式任命</h4>';
  if (o.appointment) {
    var ap = o.appointment;
    h += '<div class="cpNote">' + _fdr2SuccEsc(ap.candidateName) + (ap.status === '交接中'
      ? '正在办出任' + _fdr2SuccEsc(ap.roleName) + '的权力交接，还有 ' + ap.daysLeft + ' 天正式在任。仪式费 ' + _fdrMoneyTxt(ap.ceremonyFeeYuan) + ' 已从个人账户出。'
      : '已经正式出任' + _fdr2SuccEsc(ap.roleName) + '，各中心先向他汇报，大事再到你这里。') + '</div>' +
      '<div class="cpNote">' + _fdr2SuccEsc(o.backstage.note) + '</div>' +
      (o.backstage.opsNote ? '<div class="cpNote">' + _fdr2SuccEsc(o.backstage.opsNote) + '</div>' : '') +
      /* 代行限制自动失效的提示（v2.66）：失效那一回留档，
       * 这里明示恢复照常，免得玩家还以为限着。v2.67 你
       * 看过了可以亲手收起这条，收起后卡上不再摆，留档
       * 本身还在代行日志里；没提示时收起的入口不出现。 */
      (o.delegateLimitNotice && !o.delegateLimitNotice.dismissed
        ? '<div class="alertStrip"><span class="alertChip info">' +
          '代行范围已恢复照常：' + _fdr2DateTxt(o.delegateLimitNotice.day) +
          ' 起，之前定的「' +
          _fdr2SuccEsc(o.delegateLimitNotice.previousLimitName) +
          '」不再限着' + _fdr2SuccEsc(o.delegateLimitNotice.candidateName) +
          '，日常事照旧由他代行，你只看大事。</span> ' +
          '<button class="actBtn" data-fdr-act="succ-dismiss-delegate-notice">知道了，收起这条</button></div>'
        : '') +
      (o.successorStyle
        ? '<div class="cpNote">' + _fdr2SuccEsc(ap.candidateName) + '做事的路子：' + _fdr2SuccEsc(o.successorStyle.name) +
          (o.successorStyle.desc ? '。' + _fdr2SuccEsc(o.successorStyle.desc) : '。') +
          (o.successorStyle.basis && o.successorStyle.basis.length
            ? '看的是' + _fdr2SuccEsc(o.successorStyle.basis.join('、')) + '。'
            : _fdr2SuccEsc(o.successorStyle.note || '')) + '</div>'
        : '') +
      (o.appointmentAlert
        ? '<div class="cpNote">' + _fdr2SuccEsc(o.appointmentAlert.note) + '</div>' +
          (o.appointmentAlert.status === '待处置'
            ? '<div style="margin-top:8px"><button class="actBtn blue" data-fdr-act="succ-alert-observe">定 ' +
              o.appointmentAlert.observeDays + ' 天观察期</button> ' +
              '<button class="actBtn" data-fdr-act="succ-alert-revoke">撤销任命 · 文书费 ' +
              _fdrMoneyTxt(o.revokeAppointmentFeeYuan) + '</button></div>'
            : '<div class="cpNote">观察期到 ' + _fdr2DateTxt(o.appointmentAlert.observeUntilDay) + '，定级回不到「可接班」再处置。</div>') +
          '<div class="cpNote">预警期间他代行的范围，眼下是「' + _fdr2SuccEsc(o.appointmentAlert.delegateLimitName) +
          '」。预警解除或观察期满，自动恢复照常代行。</div>' +
          '<div style="margin-top:8px">' + o.appointmentAlert.delegateLimitOptions.map(function (l) {
            return '<button class="actBtn' + (l.current ? ' blue' : '') + '" data-fdr-act="succ-delegate-limit" data-fdr-id="' +
              _fdr2SuccEsc(l.id) + '">' + _fdr2SuccEsc(l.name) + (l.current ? '（眼下）' : '') + '</button> ';
          }).join('') + '</div>'
        : '') +
      '<div class="cpNote">须你亲手拍板的大事：</div>' +
      o.majorMatters.items.map(function (m) {
        return '<div class="kvR"><span>' + _fdr2SuccEsc(m.label) +
          (m.detail ? '（' + _fdr2SuccEsc(m.detail) + '）' : '') +
          '</span><span>' + _fdr2SuccEsc(m.note) + '，须你亲手拍板</span></div>';
      }).join('') +
      '<div class="cpNote">' + _fdr2SuccEsc(o.majorMatters.note) + '</div>' +
      /* 代行日志按种类翻看（v2.66）：只换看哪一类，留档
       * 本身不动；每一类没有时明示那一类的空样子。 */
      (o.delegateLog && o.delegateLog.totalCount
        ? '<div class="cpNote">代行留档，翻看哪一类：</div>' +
          '<div style="margin-top:8px">' +
          o.delegateLog.options.map(function (f) {
            return '<button class="actBtn' + (f.current ? ' blue' : '') +
              '" data-fdr-act="succ-delegate-log-filter" data-fdr-id="' +
              _fdr2SuccEsc(f.id) + '">' + _fdr2SuccEsc(f.name) +
              '（' + f.count + '）' + (f.current ? '（眼下）' : '') +
              '</button> ';
          }).join('') + '</div>' +
          (o.delegateLog.entries.length
            ? o.delegateLog.entries.slice(-8).reverse().map(function (e) {
                return e.kind === 'limit'
                  ? '<div class="cpNote">' + _fdr2SuccEsc(e.title) +
                    '：' + _fdr2SuccEsc(e.detail) + '</div>'
                  : '<div class="cpNote">' +
                    _fdr2SuccEsc(e.candidateName) + '代行：' +
                    _fdr2SuccEsc(e.title) + '。' +
                    _fdr2SuccEsc(e.detail) + _fdr2SuccEsc(e.impact) +
                    '</div>';
              }).join('')
            : '<div class="cpNote">' +
              _fdr2SuccEsc(o.delegateLog.emptyText) + '</div>')
        : (o.backstage.on
          ? '<div class="cpNote">' + _fdr2SuccEsc(ap.candidateName) + '代行的日常事会逐件留在这里，一周一件。</div>' : '')) +
      (o.advisor.log.length
        ? o.advisor.log.slice().reverse().map(function (e) {
            return '<div class="cpNote">顾问会议：' + _fdr2SuccEsc(e.note) + '</div>';
          }).join('')
        : '') +
      '<div style="margin-top:8px">' +
      (ap.status === '在任'
        ? (o.backstage.on
          ? '<button class="actBtn blue" data-fdr-act="succ-backstage-off">恢复亲政</button> ' +
            (o.advisor.canHold
              ? '<button class="actBtn" data-fdr-act="succ-advisor-meeting">请你以顾问身份把关 · ' + _fdrMoneyTxt(o.advisor.feeYuan) + '</button> '
              : '')
          : '<button class="actBtn blue" data-fdr-act="succ-backstage-on">退居二线</button> ')
        : '') +
      '<button class="actBtn" data-fdr-act="succ-revoke-appointment">撤销任命 · 文书费 ' + _fdrMoneyTxt(o.revokeAppointmentFeeYuan) + '</button></div>' +
      (o.backstage.on
        ? '<div class="cpNote">' + _fdr2SuccEsc(o.advisor.energyNote) + '</div>' : '') +
      (o.backstage.on && !o.advisor.canHold && o.advisor.nextDay != null
        ? '<div class="cpNote">顾问会议隔 ' + o.advisor.cooldownDays + ' 天开一次，下一回 ' + _fdr2DateTxt(o.advisor.nextDay) + ' 之后。</div>' : '') +
      '<div class="cpNote">撤销后已花的交接仪式费不退，隔 90 天才能再任命；退居二线时撤销，你随之恢复亲政。</div>';
  } else {
    var ready = o.candidates.filter(function (c) { return c.grade === '可接班' && !c.gone; });
    h += '<div class="cpNote">定级到了「可接班」的人，可以正式任命为副董事长或联席 CEO，二选一、同一时间只任命一人。任命要办权力交接仪式，费用从个人账户出，交接期满才正式在任；有人在任后，你可以退居二线，日常决策由他代行，你歇一歇养身子。</div>';
    if (ready.length) {
      h += ready.map(function (c) {
        return '<div class="kvR"><span>' + _fdr2SuccEsc(c.name) + ' · 可接班</span><span>' +
          o.appointmentRoles.map(function (r) {
            return '<button class="actBtn blue" data-fdr-act="succ-appoint" data-fdr-id="' + _fdr2SuccEsc(c.id) + '" data-fdr-role="' + _fdr2SuccEsc(r.id) + '">任命' + _fdr2SuccEsc(r.name) + ' · 仪式 ' + _fdrMoneyTxt(r.ceremonyFeeYuan) + ' / ' + r.ceremonyDays + ' 天</button> ';
          }).join('') + '</span></div>';
      }).join('') + o.appointmentRoles.map(function (r) {
        return '<div class="cpNote">' + _fdr2SuccEsc(r.name) + '：' + _fdr2SuccEsc(r.desc) + '</div>';
      }).join('');
    } else {
      h += '<div class="cpNote">培养名单里还没有人定级到「可接班」，先轮岗、代管、考核，够格了再正式任命。</div>';
    }
  }
  /* v2.67 你亲手拍板放行的大事，任命卡上查最近确认过
   * 的；任命了结了记录也留着。还没确认过时明说空着。
   * v2.68 亲政留档开关摆在这里，默认关：打开后亲政
   * 时办的满线大事也逐笔留档，每笔标明当时情形；有
   * 记录时可以导出一份整段复制留底，导出不花钱。
   * v2.69 另可把确认记录存成一份文件带走（表格/文
   * 字两种，文件名带日子），整段复制照旧留着。
   * v2.70 还没留过档时也摆导出与下载，并明说这里
   * 记的是什么、眼下下载只有表头；有记录时照旧。 */
  h += '<div class="cpNote">你亲手拍板过的大事：</div>' +
    '<div class="cpNote">' + (o.majorConfirmReignRecordOn
      ? '亲政留档开着：亲政时办的满线大事也逐笔留在这里，和退居二线时确认放行的分开标注。'
      : '亲政留档关着：亲政时办的大事不记，退居二线后拦到你面前确认放行的照常逐笔留档。') +
    '</div><div style="margin-top:8px">' +
    (o.majorConfirmReignRecordOn
      ? '<button class="actBtn" data-fdr-act="succ-major-reign-record-off">关掉亲政留档</button> '
      : '<button class="actBtn" data-fdr-act="succ-major-reign-record-on">打开亲政留档</button> ') +
    '<button class="actBtn" data-fdr-act="succ-major-export" data-fdr-id="csv">导出确认记录（表格）</button> ' +
    '<button class="actBtn" data-fdr-act="succ-major-export" data-fdr-id="text">导出确认记录（文字）</button> ' +
    '<button class="actBtn" data-fdr-act="succ-major-download" data-fdr-id="csv">下载确认记录（表格）</button> ' +
    '<button class="actBtn" data-fdr-act="succ-major-download" data-fdr-id="text">下载确认记录（文字）</button>' +
    '</div>' +
    (_fdr2MajorExportFormat
      ? (function () {
          var exp = fdr2MajorConfirmExport(_fdr2MajorExportFormat);
          return '<div class="cpNote">' + _fdr2SuccEsc(exp.note) +
            '下面这份整段复制就能留底。</div>' +
            '<textarea readonly rows="8" style="width:100%;box-sizing:border-box;padding:6px;font-size:13px">' +
            _fdr2SuccEsc(exp.content) + '</textarea>' +
            '<div style="margin-top:8px"><button class="actBtn" data-fdr-act="succ-major-export-hide">收起这一份</button></div>';
        })()
      : '') +
    (o.majorConfirmLog.length
      ? o.majorConfirmLog.slice().reverse().map(function (e) {
          return '<div class="kvR"><span>' + _fdr2DateTxt(e.day) + ' · ' +
            _fdr2SuccEsc(e.label) + ' · ' +
            _fdr2SuccEsc(e.modeLabel || _fdr2MajorConfirmModeLabel(e.mode)) +
            '</span><span>' +
            (e.amountYuan != null ? _fdrMoneyTxt(e.amountYuan) + ' · ' : '') +
            _fdr2SuccEsc(e.note) + '</span></div>';
        }).join('') +
        (o.majorConfirmCount > o.majorConfirmLog.length
          ? '<div class="cpNote">这里摆最近 ' + o.majorConfirmLog.length +
            ' 笔，' + (o.majorConfirmReignCount
              ? '一共留档 ' + o.majorConfirmCount + ' 笔大事（亲政时办的 ' +
                o.majorConfirmReignCount + ' 笔、退居二线时确认放行的 ' +
                o.majorConfirmBackstageCount + ' 笔）。'
              : '一共确认放行过 ' + o.majorConfirmCount + ' 笔大事。') +
            '</div>'
          : '')
      : '<div class="cpNote">还没有大事拦到你面前亲手拍板过。' +
        '这里记的是退居二线时拦到你面前、由你亲手拍板放行的大事，' +
        '往后逐笔留在这里，哪一天、什么事、多少钱、当时情形都写清' +
        (o.majorConfirmReignRecordOn
          ? '；亲政留档开着，亲政时办的满线大事也记。'
          : '。') +
        '眼下这份记录是空的，现在下载只会得到只有表头的空表，' +
        '点导出摆出来整段复制的也一样是空的，都不花钱、记录本身不动。</div>');
  if (o.appointmentHist.length) {
    /* 代行范围定过、解除过的留档已经在上面的代行日志里
     * 按种类翻看，这里不再重复列；没任命时照旧全列。 */
    h += o.appointmentHist.filter(function (e) {
      return !o.appointment ||
        (e.action !== '代行限制' && e.action !== '代行限制解除');
    }).slice().reverse().map(function (e) {
      return '<div class="cpNote">' + _fdr2SuccEsc(e.action) + '：' + _fdr2SuccEsc(e.note) + '</div>';
    }).join('');
  }
  h += '</div>';
  var alloc = o.alloc;
  h += '<div class="miniCard glass"><h4>个人资产配置</h4>' +
    alloc.buckets.map(function (b) {
      return '<div class="kvR"><span>' + b.name + ' · ' + b.liquidNote + '</span><b>' + _fdrMoneyTxt(b.amountYuan) + ' · ' + b.pctOfTotal + '%' +
        (b.targetPct != null ? '（目标 ' + b.targetPct + '%，偏 ' + b.deviationPp + ' 个百分点）' : '') + '</b></div>';
    }).join('') +
    '<div class="cpNote">' + alloc.note + '</div>' +
    '<div style="margin-top:8px">现金 <input id="fdrAllocCash" type="number" min="0" max="100" step="5" placeholder="%" style="width:64px;padding:6px;font-size:13px"> % ' +
    '稳健 <input id="fdrAllocSteady" type="number" min="0" max="100" step="5" placeholder="%" style="width:64px;padding:6px;font-size:13px"> % ' +
    '进取 <input id="fdrAllocGrowth" type="number" min="0" max="100" step="5" placeholder="%" style="width:64px;padding:6px;font-size:13px"> % ' +
    '<button class="actBtn" data-fdr-act="succ-alloc-target">定目标配置</button> ' +
    '<button class="actBtn blue" data-fdr-act="succ-rebalance">按目标调仓</button></div></div>';
  return h;
}

/* ================= 注册（追加，不覆盖上半场） ================= */
function fdr2Install() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.fdrLifeOverview) GAME.sel.fdrLifeOverview = fdrLifeOverview;
    if (GAME.sel && !GAME.sel.fdrReputationImpact) GAME.sel.fdrReputationImpact = fdr2ReputationImpact;
    if (GAME.sel && !GAME.sel.fdrWorkCapacity) GAME.sel.fdrWorkCapacity = fdr2WorkCapacity;
    if (GAME.sel && !GAME.sel.fdrPublicImageImpact) GAME.sel.fdrPublicImageImpact = fdr2PublicImageImpact;
    if (GAME.sel && !GAME.sel.fdrFamilyOfficeOverview) GAME.sel.fdrFamilyOfficeOverview = fdr2FamilyOfficeOverview;
    if (GAME.sel && !GAME.sel.fdrSuccessionOverview) GAME.sel.fdrSuccessionOverview = fdr2SuccessionOverview;
    if (GAME.sel && !GAME.sel.fdrPilotTargets) GAME.sel.fdrPilotTargets = fdr2PilotTargetsView;
    if (GAME.sel && !GAME.sel.fdrBackstageMajorGate) GAME.sel.fdrBackstageMajorGate = fdr2BackstageMajorGate;
    if (GAME.sel && !GAME.sel.fdrMajorSpendWindow) GAME.sel.fdrMajorSpendWindow = fdr2MajorSpendWindow;
    if (GAME.sel && !GAME.sel.fdrDelegatedOpsFactor) GAME.sel.fdrDelegatedOpsFactor = fdr2DelegatedOpsFactor;
    if (GAME.sel && !GAME.sel.fdrDelegateLogView) GAME.sel.fdrDelegateLogView = fdr2DelegateLogView;
    if (GAME.sel && !GAME.sel.fdrMajorConfirmLog) GAME.sel.fdrMajorConfirmLog = fdr2MajorConfirmLogView;
    if (GAME.sel && !GAME.sel.fdrMajorConfirmExport) GAME.sel.fdrMajorConfirmExport = fdr2MajorConfirmExport;
    if (GAME.sel && !GAME.sel.fdrMajorMattersSelfCheck) GAME.sel.fdrMajorMattersSelfCheck = fdr2MajorMattersSelfCheck;
    if (GAME.sel && !GAME.sel.fdrMajorConfirmDownloadFile) GAME.sel.fdrMajorConfirmDownloadFile = fdr2MajorConfirmDownloadFile;
    if (GAME.sel && !GAME.sel.fdrMajorConfirmDownload) GAME.sel.fdrMajorConfirmDownload = fdr2DownloadMajorConfirm;
    if (GAME.mut) {
      if (!GAME.mut.founder) GAME.mut.founder = {};
      var m = GAME.mut.founder;
      if (!m.setHousing) m.setHousing = function (tierId) { return fdr2SetHousing(tierId); };
      if (!m.setFamily) m.setFamily = function (opts) { return fdr2SetFamily(opts); };
      if (!m.travel) m.travel = function (id) { return fdr2Travel(id); };
      if (!m.social) m.social = function (id) { return fdr2Social(id); };
      if (!m.hobby) m.hobby = function (id) { return fdr2Hobby(id); };
      if (!m.hireTeam) m.hireTeam = function (roleId, tier) { return fdr2HireTeam(roleId, tier); };
      if (!m.fireTeam) m.fireTeam = function (roleId) { return fdr2FireTeam(roleId); };
      if (!m.setWill) m.setWill = function (sp, ch, ca) { return fdr2SetWill(sp, ch, ca); };
      if (!m.gift) m.gift = function (to, amountYuan) { return fdr2Gift(to, amountYuan); };
      if (!m.setupTrust) m.setupTrust = function (amountYuan) { return fdr2SetupTrust(amountYuan); };
      if (!m.trustWithdraw) m.trustWithdraw = function (amountYuan) { return fdr2TrustWithdraw(amountYuan); };
      if (!m.transferFamilyEquity) m.transferFamilyEquity = function (pct, opts) { return fdr2TransferFamilyEquity(pct, opts); };
      if (!m.setEduPath) m.setEduPath = function (memberId, pathId) { return fdr2SetEduPath(memberId, pathId); };
      if (!m.setMemberCareer) m.setMemberCareer = function (memberId, career) { return fdr2SetMemberCareer(memberId, career); };
      if (!m.resolveSocialEvent) m.resolveSocialEvent = function (eventId, choiceId) { return fdr2ResolveSocialEvent(eventId, choiceId); };
      if (!m.healthCheckup) m.healthCheckup = function (packageId) { return fdr2HealthCheckup(packageId); };
      if (!m.setPrivateDoctor) m.setPrivateDoctor = function (doctorId) { return fdr2SetPrivateDoctor(doctorId); };
      if (!m.setRoutine) m.setRoutine = function (routineId) { return fdr2SetRoutine(routineId); };
      if (!m.donate) m.donate = function (amountYuan, opts) { return fdr2Donate(amountYuan, opts); };
      if (!m.brandActivity) m.brandActivity = function (id) { return fdr2BrandActivity(id); };
      if (!m.setBrandAccount) m.setBrandAccount = function (tierId) { return fdr2SetBrandAccount(tierId); };
      if (!m.repairBrand) m.repairBrand = function (id) { return fdr2RepairBrand(id); };
      if (!m.startCharityProject) m.startCharityProject = function (id) { return fdr2StartCharityProject(id); };
      if (!m.stopCharityProject) m.stopCharityProject = function (id) { return fdr2StopCharityProject(id); };
      if (!m.setupFamilyOffice) m.setupFamilyOffice = function (tierId) { return fdr2SetupFamilyOffice(tierId); };
      if (!m.assignFamilyRole) m.assignFamilyRole = function (memberId, roleId) { return fdr2AssignFamilyRole(memberId, roleId); };
      if (!m.setFamilyCharter) m.setFamilyCharter = function (opts) { return fdr2SetFamilyCharter(opts); };
      if (!m.startSuccessionPlan) m.startSuccessionPlan = function () { return fdr2StartSuccessionPlan(); };
      if (!m.enrollSuccessor) m.enrollSuccessor = function (candidateId) { return fdr2EnrollSuccessor(candidateId); };
      if (!m.startRotation) m.startRotation = function (candidateId, stageId) { return fdr2StartRotation(candidateId, stageId); };
      if (!m.assessSuccessor) m.assessSuccessor = function (candidateId) { return fdr2AssessSuccessor(candidateId); };
      if (!m.setSuccessionPlanB) m.setSuccessionPlanB = function (candidateId, trigger) { return fdr2SetSuccessionPlanB(candidateId, trigger); };
      if (!m.charterReview) m.charterReview = function (year) { return fdr2CharterReview(year); };
      if (!m.setAllocTarget) m.setAllocTarget = function (opts) { return fdr2SetAllocTarget(opts); };
      if (!m.rebalance) m.rebalance = function () { return fdr2Rebalance(); };
      if (!m.startSuccessionPilot) m.startSuccessionPilot = function (candidateId, targetId) { return fdr2StartSuccessionPilot(candidateId, targetId); };
      if (!m.stopSuccessionPilot) m.stopSuccessionPilot = function (pilotId) { return fdr2StopSuccessionPilot(pilotId); };
      if (!m.renewSuccessionPilot) m.renewSuccessionPilot = function (pilotId, targetId) { return fdr2RenewSuccessionPilot(pilotId, targetId); };
      if (!m.boardEvalSuccessor) m.boardEvalSuccessor = function (candidateId) { return fdr2BoardEvalSuccessor(candidateId); };
      if (!m.holdFamilyMeeting) m.holdFamilyMeeting = function () { return fdr2HoldFamilyMeeting(); };
      if (!m.appointSuccessor) m.appointSuccessor = function (candidateId, roleId) { return fdr2AppointSuccessor(candidateId, roleId); };
      if (!m.revokeSuccessorAppointment) m.revokeSuccessorAppointment = function () { return fdr2RevokeSuccessorAppointment(); };
      if (!m.setFounderBackstage) m.setFounderBackstage = function (on) { return fdr2SetFounderBackstage(on); };
      if (!m.resolveSuccessorAppointmentAlert) m.resolveSuccessorAppointmentAlert = function (choice) { return fdr2ResolveAppointmentAlert(choice); };
      if (!m.holdAdvisorMeeting) m.holdAdvisorMeeting = function () { return fdr2HoldAdvisorMeeting(); };
      if (!m.setDelegateLimit) m.setDelegateLimit = function (limit) { return fdr2SetDelegateLimit(limit); };
      if (!m.dismissDelegateLimitNotice) m.dismissDelegateLimitNotice = function () { return fdr2DismissDelegateLimitNotice(); };
      if (!m.recordMajorConfirm) m.recordMajorConfirm = function (kind, amountYuan, note, opts) { return fdr2RecordMajorConfirm(kind, amountYuan, note, opts); };
      if (!m.setMajorConfirmReignRecord) m.setMajorConfirmReignRecord = function (on) { return fdr2SetMajorConfirmReignRecord(on); };
      if (!m.noteMajorSpend) m.noteMajorSpend = function (kind, amountYuan, ticketId) { return fdr2NoteMajorSpend(kind, amountYuan, ticketId); };
      if (!m.rollbackMajorSpend) m.rollbackMajorSpend = function (ticketId) { return fdr2RollbackMajorSpend(ticketId); };
    }
    return true;
  } catch (e) { return false; }
}
fdr2Install();
FDR2_READY = true;
