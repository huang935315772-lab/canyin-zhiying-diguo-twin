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
};
var FDR2_TEAM_NAMES = ['陈师傅', '刘姐', '周师傅', '吴姐', '郑师傅', '王姐', '冯师傅', '许姐', '何师傅', '罗姐'];

/* ================= 状态：种子与自愈 ================= */
function _fdr2SeedLife() {
  return {
    housingTier: 'current',
    family: { spouse: true, children: 2, education: 'public', medical: 'basic' },
    energy: FDR2_PARAMS.energySeed,
    network: FDR2_PARAMS.networkSeed,
    hobbyPoints: 0,
    lastLeadKey: '',        // 人脉线索已结算月份键，防重
    lastTickDay: null,      // fdr2Tick 已推进到的天，防重
  };
}
function _fdr2SeedTeam() { return { members: {} }; } // {roleId: {name, tier, salaryC, hireDay}}
function _fdr2SeedLegacy() {
  return {
    will: null,             // {spousePct, childrenPct, charityPct, day, revisions}
    gifts: [],              // {day, year, to, amountC, taxC}
    trust: null,            // {balanceC, setupDay, lastDistDay, distributedC}
    familyEquityPct: 0,     // 已转到家族成员名下的持股（与 equityStruct.familyPct 对账）
  };
}
function _fdr2InList(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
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
function _fdr2FamilyMonthlyC(life) {
  var edu = _fdr2InList(FDR2_PARAMS.education, life.family.education);
  var med = _fdr2InList(FDR2_PARAMS.medical, life.family.medical);
  var base = FDR2_PARAMS.familyBaseYuan + life.family.children * FDR2_PARAMS.familyPerChildYuan;
  return _fdrC(base + (edu ? edu.monthlyYuan : 0) + (med ? med.monthlyYuan : 0));
}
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
  var trustC = _fdr2TrustFeeMonthlyC(legacy);
  if (trustC > 0) parts.push({ label: '家族信托管理费', amountC: trustC });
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
  var v = _fdr2Ensure();
  v.life.family = next;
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
    return {
      ledgerNote: '带家人去' + item.name + '，花了 ' + _fdrMoneyTxt(item.costYuan) + ' 个人账户的钱，回来整个人都松快了。',
      note: item.name + '回来，身心状态恢复到 ' + v.life.energy,
    };
  }, '没有这个旅行安排');
}
function fdr2Social(id) {
  return _fdr2SpendLife(FDR2_PARAMS.social, id, 'social', function (v, item) {
    v.life.network = Math.min(FDR2_PARAMS.networkMax, v.life.network + item.network);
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
    v.life.hobbyPoints = Math.min(30, v.life.hobbyPoints + 3);
    return {
      ledgerNote: '给自己安排了' + item.name + '，花了 ' + _fdrMoneyTxt(item.costYuan) + ' 个人账户的钱，日子过得有滋味些。',
      note: item.name + '安排上了，生活品质又好了一点',
    };
  }, '没有这个爱好安排');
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
function fdr2TransferFamilyEquity(pct) {
  pct = Math.round((+pct || 0) * 100) / 100;
  if (!(pct > 0)) return { ok: false, reason: '要转多少个百分点到家族名下，先写清楚' };
  var founderPct = _fdrFounderPct();
  var familyPct = _fdr2FamilyPct();
  if (pct > founderPct) return { ok: false, reason: '你名下只有 ' + founderPct + '%，转不出 ' + pct + ' 个百分点' };
  if (founderPct + familyPct < FDR2_PARAMS.familyKeepPct) {
    return { ok: false, reason: '你和家族合计只剩 ' + (Math.round((founderPct + familyPct) * 100) / 100) + '%，已经守不住 51% 控股线，不能再往外划转' };
  }
  var cap = null;
  try { if (typeof capState === 'function') cap = capState(); } catch (e) {}
  if (!cap || !cap.equityStruct) return { ok: false, reason: '股权登记还没准备好，稍后再试' };
  var today = _fdrDay();
  var v = _fdr2Ensure();
  cap.equityStruct.founderPct = Math.round((cap.equityStruct.founderPct - pct) * 100) / 100;
  cap.equityStruct.familyPct = Math.round(((cap.equityStruct.familyPct || 0) + pct) * 100) / 100;
  if (!Array.isArray(cap.equityStruct.history)) cap.equityStruct.history = [];
  cap.equityStruct.history.push({ day: today, kind: '家族持股', note: '创始人把 ' + pct + '% 股权转到家族成员名下，创始人 ' + cap.equityStruct.founderPct + '% + 家族 ' + cap.equityStruct.familyPct + '%，合计守住控股' });
  v.legacy.familyEquityPct = cap.equityStruct.familyPct;
  _fdrLedger(v.st, today, 'legacy', 0, '把 ' + pct + ' 个百分点股权转到家族成员名下：你还剩 ' + cap.equityStruct.founderPct + '%、家族持有 ' + cap.equityStruct.familyPct + '%，合计 ' + (Math.round((cap.equityStruct.founderPct + cap.equityStruct.familyPct) * 100) / 100) + '%，控股还稳稳在自家人手里。');
  try { if (typeof histRecord === 'function') histRecord('股权', '创始人转 ' + pct + ' 个百分点股权到家族名下', '创始人 ' + cap.equityStruct.founderPct + '% + 家族 ' + cap.equityStruct.familyPct + '%，合计守住控股', 0); } catch (e) {}
  _fdrEmit();
  return { ok: true, pct: pct, founderPct: cap.equityStruct.founderPct, familyPct: cap.equityStruct.familyPct, combinedPct: Math.round((cap.equityStruct.founderPct + cap.equityStruct.familyPct) * 100) / 100, note: pct + ' 个百分点股权转到家族名下了，你和家族合计还握着 ' + (Math.round((cap.equityStruct.founderPct + cap.equityStruct.familyPct) * 100) / 100) + '%' };
}

/* ================= 日界推进 fdr2Tick(day) =================
 * founder.js 的 fdrTick 逐日守卫调用；同日重复调用不重复结算。
 * 每天：身心状态向基线回落。每月 1 日：人脉够高时确定性带来团餐/加盟线索，
 * 收入进公司现金（生意收入），账目写清。信托满周年：按余额 4% 分给受益人。 */
function fdr2Tick(day) {
  day = (typeof day === 'number' && isFinite(day)) ? Math.round(day) : _fdrDay();
  var summary = { ok: true, day: day, lead: null, trustDistribution: null };
  var v = _fdr2Ensure();
  if (v.life.lastTickDay != null && day <= v.life.lastTickDay) return summary;
  var gap = (v.life.lastTickDay == null) ? 1 : Math.max(1, day - v.life.lastTickDay);
  if (v.life.energy > FDR2_PARAMS.energyFloor) {
    v.life.energy = Math.max(FDR2_PARAMS.energyFloor, v.life.energy - FDR2_PARAMS.energyDecayPerDay * gap);
  } else if (v.life.energy < FDR2_PARAMS.energyFloor) {
    v.life.energy = Math.min(FDR2_PARAMS.energyFloor, v.life.energy + gap);
  }
  v.life.lastTickDay = day;

  /* 人脉线索月结：每月 1 日结算一次，月份键防重 */
  var date = _fdrDate(day);
  if (date.getDate() === 1) {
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

/* ================= 注册（追加，不覆盖上半场） ================= */
function fdr2Install() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.fdrLifeOverview) GAME.sel.fdrLifeOverview = fdrLifeOverview;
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
      if (!m.transferFamilyEquity) m.transferFamilyEquity = function (pct) { return fdr2TransferFamilyEquity(pct); };
    }
    return true;
  } catch (e) { return false; }
}
fdr2Install();
FDR2_READY = true;
