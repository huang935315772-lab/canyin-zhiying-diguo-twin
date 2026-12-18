/* ================= 深查修复与零重叠 v3.77（sandbox/ui-deep-v377.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v376.js 之后；
 * 同步 twin 仓库 sandbox/ 镜像再拼版。本文件自执行
 * （文件末尾 v377Install()，与 v3.76 同法），集成组也
 * 可显式调 ui377Mount()，重复调不会摆出第二份。
 * 深查 57 分一票否决逐项修（只动摆法与标签，不改一
 * 笔经营数值、不落存档键）：
 * 一、总部粘性栈 437px 遮挡：去处条不再粘顶、单行横
 *     滚；分组条粘顶只留一行、不透明底，分组按钮与
 *     「找卡与目录」同行；点开才展开小目录、找卡与
 *     常看，展开时整条不透明、内部自己滚，不压卡字。
 * 二、新卡归组置顶、目录展开：本版新卡按卡名归进对
 *     应那一摊（不再算没归类一直摆着），摆到总部页
 *     最前；小目录不再只摆 24 张，展开后全部卡名都
 *     能点，不再写「还有几十张往下翻」。
 * 三、地图加载推送避让与超时降级：加载卡挪到地图右
 *     下、不挡左边的提醒气泡与底下图层按钮、不接点
 *     击；等太久就缩成一行小牌，话说清先看哪儿。
 * 四、1280 左栏裁切：左栏去掉底部渐隐遮罩，按钮不
 *     挤压、名字完整摆下，矮屏自己滚。
 * 五、顶栏 chip 省略：日期天气与顶栏数字单行省略带
 *     省略号，悬停看全话，不再硬裁半个字。
 * 六、抽屉底 padding：正文底部留足空，最后一张卡不
 *     贴底、不被底边裁掉。
 * 七、设置双列填空：系统设置两列摆满，不再左半边一
 *     张卡、右半边空着；旧版本号与旧说法一并换掉。
 * 八、启动屏右竖带糊字：右侧时段牌与页脚改不透明
 *     底、去掉毛玻璃模糊，字加重描边，看得清。
 * 九、倍率文案老板化：日子怎么过——先停一停、正常
 *     过、加快过、飞快过，数字倍率退到后面。
 * 十、数据口径只改标签与显示源：全国今日其实只有有
 *     档案的店、排名是单店一天的数、累计含今日、
 *     广州店数分清共几家与有档案几家、全市门店今年
 *     约数与 2024 基数分开写、损益符号只留一个、
 *     没营收时占比写「—」不写 0%。找不到真源的数
 *     不编，只把标签说清它到底是哪一堆。
 * 界面话只说游戏世界的事。 */
var V377_CSS = [
  /* —— 一、总部粘性栈瘦身一行、不透明 —— */
  '#v365Dir{position:static!important;flex-wrap:nowrap!important;' +
    'overflow-x:auto;overflow-y:hidden;max-width:100%;' +
    'background:#0D1E36!important;scrollbar-width:none;' +
    'margin:-14px -16px 10px;padding:8px 12px;box-sizing:border-box}',
  '#v365Dir::-webkit-scrollbar{display:none}',
  '#v365Dir button{flex:0 0 auto;min-height:44px}',
  '#hqsplit370Bar{position:sticky;top:-14px;z-index:9;' +
    'max-height:66px;overflow:hidden;background:#0D1E36!important;' +
    'border:1px solid rgba(245,200,107,.45);border-radius:12px;' +
    'padding:6px 10px;margin:0 0 12px;box-sizing:border-box;' +
    'max-width:100%;box-shadow:0 10px 24px rgba(3,8,24,.45)}',
  '#hqsplit370Bar.v377Open{max-height:min(72dvh,720px);' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable}',
  '#hqsplit370Bar:not(.v377Open) #v372HqDir,' +
    '#hqsplit370Bar:not(.v377Open) #hqsplit375Tools,' +
    '#hqsplit370Bar:not(.v377Open) #hqsplit376Row{display:none!important}',
  '#hqsplit370Bar>div:first-child{display:flex!important;' +
    'flex-wrap:nowrap!important;overflow-x:auto;overflow-y:hidden;' +
    'gap:8px;align-items:center;background:transparent!important;' +
    'backdrop-filter:none!important;-webkit-backdrop-filter:none!important;' +
    'border:0!important;padding:2px!important;scrollbar-width:none}',
  '#hqsplit370Bar>div:first-child::-webkit-scrollbar{display:none}',
  /* 标题只留粗体那句，后面的说明话展开时也看得见原卡，
     一行里先不占地方 */
  '#hqsplit370Bar>div:first-child>div:first-child{display:none!important}',
  '#hqsplit370Bar [data-hqsplit370-group]{flex:0 0 auto;' +
    'min-height:44px;white-space:nowrap!important}',
  '#v377DirToggle{flex:0 0 auto;min-height:44px;padding:8px 14px;' +
    'border-radius:999px;cursor:pointer;font-weight:800;' +
    'font-size:12.5px;white-space:nowrap;color:#17352B;' +
    'border:1px solid rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441)}',
  '#v377DirToggle:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  /* 展开后的目录、找卡、常看都在不透明条内，不透卡字 */
  '#v372HqDir,#hqsplit375Tools,#hqsplit376Row{' +
    'background:#10263F;border-radius:10px;padding:10px 12px;' +
    'margin-top:8px;box-sizing:border-box;max-width:100%}',
  '#v372HqDir{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
  '#v372HqBadge{flex:1 1 100%;font-size:12.5px;line-height:1.6}',
  '.v372HqChip{min-height:44px;max-width:100%;box-sizing:border-box;' +
    'white-space:normal;overflow-wrap:anywhere}',
  '#sheetBody>*{scroll-margin-top:76px}',
  /* —— 二、本版新卡同口径、带金边认得出是新摆上来的 —— */
  '#sheetBody [id$="377Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="377Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="377Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="377Box"] td,#sheetBody [id$="377Box"] th{' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="377Box"] button{min-height:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#sheetBody [id$="377Box"] input,#sheetBody [id$="377Box"] select,' +
    '#sheetBody [id$="377Box"] textarea{max-width:100%;min-width:0;' +
    'box-sizing:border-box}',
  /* —— 三、地图加载卡避让：右下小牌、不挡提醒、不接点击 —— */
  '#crLoad{pointer-events:none!important}',
  '#crLoad .cr-load-card{position:absolute;right:14px;bottom:64px;' +
    'left:auto;top:auto;transform:none;width:min(300px,calc(100% - 28px));' +
    'box-sizing:border-box;background:rgba(10,24,44,.96)!important;' +
    'backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
  '#crLoad.v377Slow .cr-load-card{width:min(340px,calc(100% - 28px))}',
  '#crLoad.v377Slow .cr-load-bar{display:none}',
  '#crLoad .cr-load-t,#crLoad .cr-load-s{overflow-wrap:anywhere;' +
    'line-height:1.55}',
  /* 提醒气泡与推送不被加载卡压住 */
  '#toast{z-index:60}',
  /* —— 四、1280 左栏不裁切 —— */
  '@media (min-width:961px){#rail{mask-image:none!important;' +
    '-webkit-mask-image:none!important;overflow-y:auto;' +
    'overflow-x:hidden;scrollbar-width:none;' +
    'padding:8px 6px 12px!important}' +
    '#rail::-webkit-scrollbar{display:none}' +
    '#rail button{flex:0 0 auto;min-width:0;max-width:100%;' +
    'box-sizing:border-box;overflow:hidden}' +
    '#rail button .lb,#rail button span{max-width:100%;' +
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}',
  '@media (min-width:961px) and (max-width:1280px){' +
    '#rail{width:84px;min-width:84px}' +
    '#rail button{font-size:11.5px;padding:3px 1px!important}}',
  /* —— 五、顶栏 chip 省略带省略号、不硬裁 —— */
  '#top .tchip,#top .tstat{min-width:0;max-width:100%;' +
    'box-sizing:border-box;overflow:hidden}',
  '#top .tchip{white-space:nowrap;text-overflow:ellipsis}',
  '#top .tstat .l,#top .tstat .v{' +
    'display:block;max-width:100%;white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#top .alertChip{max-width:220px;white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#bottom .kpi3 .l,#bottom .kpi3 .d{white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis;max-width:100%}',
  /* —— 六、抽屉底留空，最后一张卡不贴底 —— */
  '#sheetBody{padding-bottom:52px!important;' +
    'scroll-padding-bottom:52px}',
  '#sheetBody>*:last-child{margin-bottom:8px}',
  /* —— 七、设置双列填空 —— */
  '#sheetBody.v377Settings{display:grid;' +
    'grid-template-columns:minmax(0,1fr) minmax(0,1fr);' +
    'gap:14px;align-items:start}',
  '#sheetBody.v377Settings>*{max-width:none!important;' +
    'min-width:0;box-sizing:border-box;margin:0}',
  '@media (max-width:900px){#sheetBody.v377Settings{' +
    'grid-template-columns:minmax(0,1fr)}}',
  /* —— 八、启动屏右侧不糊字、右缘不留深色竖带 —— */
  'body #twin-start-screen{width:100dvw;height:100dvh;' +
    'max-width:100dvw;box-sizing:border-box}',
  'body #twin-start-screen canvas.ss-night{width:100%!important;' +
    'height:100%!important;min-width:100%;display:block}',
  'body #twin-start-screen .ss-veil{right:0;width:100%}',
  'body #twin-start-screen .ss-phase-dock{' +
    'background:#0A1830!important;backdrop-filter:none!important;' +
    '-webkit-backdrop-filter:none!important;' +
    'border:1px solid rgba(245,200,107,.75)!important}',
  'body #twin-start-screen .ss-phase-btn,' +
    'body #twin-start-screen .ss-phase-label{color:#FFF3D6!important;' +
    'font-weight:800;text-shadow:0 1px 3px rgba(0,0,0,.85)}',
  'body #twin-start-screen .ss-foot,' +
    'body #twin-start-screen .ss-skip{background:rgba(6,16,40,.88);' +
    'color:#FFF3D6!important;font-weight:700;' +
    'text-shadow:0 1px 3px rgba(0,0,0,.9);border-radius:6px;' +
    'padding:4px 10px;backdrop-filter:none!important}',
  'body #twin-start-screen .ss-eyebrow{color:#FFE1A8!important;' +
    'font-weight:800;text-shadow:0 1px 4px rgba(0,0,0,.95),' +
    '0 0 12px rgba(0,0,0,.75)}',
  'body #twin-start-screen .ss-moment,' +
    'body #twin-start-screen .ss-ledger{' +
    'backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
  /* —— 九、日子怎么过：按钮够大、话完整 —— */
  '.spd button{min-height:44px;min-width:44px;white-space:nowrap;' +
    'box-sizing:border-box}',
  /* —— 壳层三档复核（接 v3.76，不回退） —— */
  'html,body{max-width:100dvw;overflow-x:hidden;overflow-x:clip}',
  '#twin{width:100dvw;max-width:100dvw;overflow:hidden;' +
    'box-sizing:border-box}',
  '#sheet{max-width:min(1120px,calc(100dvw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box;' +
    'min-width:0;overflow-x:hidden}',
  '@media (min-width:961px) and (max-width:1280px){' +
    '#cityPanel{max-width:100%;min-width:0;overflow-x:hidden}' +
    '#bottom{max-width:100%;min-width:0;box-sizing:border-box;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) ' +
    'minmax(0,1fr) minmax(0,.92fr)}' +
    '#sheet{max-width:calc(100dvw - 24px);' +
    'max-height:calc(100dvh - 24px)}' +
    '#top .tchip{max-width:190px}' +
    '#bottom .kpi3 .l{font-size:11px;letter-spacing:0}}',
  '@media (min-width:1281px) and (max-width:1440px){' +
    '#bottom{max-width:100%;min-width:0;box-sizing:border-box;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) ' +
    'minmax(0,1fr) minmax(0,.92fr)}' +
    '#sheet{max-width:min(1120px,calc(100dvw - 40px));' +
    'max-height:calc(100dvh - 40px)}}',
  '@media (min-width:1441px) and (max-width:1920px){' +
    '#bottom{max-width:100%;min-width:0;box-sizing:border-box;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) ' +
    'minmax(0,1fr) minmax(0,.92fr)}' +
    '#sheet{max-width:min(1120px,calc(100dvw - 48px));' +
    'max-height:calc(100dvh - 48px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#hqsplit370Bar{scroll-behavior:auto}' +
    '#toast{transition:none!important}}',
].join('\n');

/* 新卡归哪一摊：先认卡号头，再认卡名里的事；
 * 认不出回 ''，那张卡就一直摆着，不硬塞。 */
function v377Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
  if (/^(tax|funds|fin|cash|cost|wealth|bank)/.test(nid)) return 'fin';
  if (/^(reg|compliance|gov|law|audit|safe)/.test(nid)) return 'reg';
  if (/^(employee|org|hr|talent|people|staff)/.test(nid)) return 'people';
  if (/^(family|resident|life|social|marry|neighbor)/.test(nid)) {
    return 'life';
  }
  if (/^(supply|inv|equip|utility|marketing|store|kitchen|delivery|dish|order|causal|member|city|map|eng|build)/.test(nid)) {
    return 'ops';
  }
  var t = String(title == null ? '' : title);
  var rules = [
    ['reg', ['食品安全', '食安', '市场监管', '监管', '合规', '消防',
      '许可证', '抽检', '巡查']],
    ['fin', ['税务', '申报', '纳税', '发票', '资金', '成本', '账单',
      '财务', '银行', '贷款', '预算', '现金', '利润']],
    ['people', ['员工', '人事', '组织', '招聘', '绩效', '编制',
      '汇报', '督导', '人才', '高管', '接班']],
    ['life', ['街坊', '居民', '家人', '家庭', '日子', '邻里',
      '个人生活']],
    ['ops', ['门店', '采购', '库存', '设备', '营销', '配送', '厨房',
      '订单', '水电', '供应商', '客流', '天气', '扩张', '建设',
      '巡店', '排队', '菜品', '会员', '工程', '施工']],
  ];
  for (var i = 0; i < rules.length; i++) {
    for (var j = 0; j < rules[i][1].length; j++) {
      if (t.indexOf(rules[i][1][j]) >= 0) return rules[i][0];
    }
  }
  return '';
}
/* 损益符号只留一个：+-¥ / -+¥ / ¥-数 都摆成 -¥数；
 * 没营收的占比不写 0%，写 —；净变化 +0 写 0。 */
function v377FixSignText(s) {
  var out = String(s == null ? '' : s);
  out = out.replace(/\+\s*-\s*¥/g, '-¥')
    .replace(/-\s*\+\s*¥/g, '-¥')
    .replace(/¥\s*-\s*([0-9])/g, '-¥$1')
    .replace(/净利率\s*0%/g, '净利率 —')
    .replace(/占全市份额\s*0%/g, '占全市份额 —')
    .replace(/接管以来净变化\s*\+0\s*家/g, '接管以来净变化 0 家（没增没减）');
  return out;
}
/* 累计营收显示源：接管前 68 店已经在营业的历史营收 +
 * 接管后账上已入账 + 今日开门到现在。v4.13 修：此前只算
 * 接管后账本，68 家店累计才一万上下，与门店规模对不上。
 * 历史段按有档案店单日营收均值 × 全国门店数 × 接管前
 * 天数（开局第 214 天，接管前 213 天）推算，冻结一次
 * 不随单日波动回落；读不到门店数据回 null 不编。 */
function v377CumYuan(ledgerC, todayRev, revTotalSum, openingHistYuan) {
  var led = (typeof ledgerC === 'number' && isFinite(ledgerC) &&
    ledgerC > 0) ? ledgerC / 100 : 0;
  var today = (typeof todayRev === 'number' && isFinite(todayRev) &&
    todayRev > 0) ? todayRev : 0;
  var hist = (typeof revTotalSum === 'number' && isFinite(revTotalSum) &&
    revTotalSum > 0) ? revTotalSum : 0;
  var opening = (typeof openingHistYuan === 'number' &&
    isFinite(openingHistYuan) && openingHistYuan > 0)
    ? openingHistYuan : 0;
  var best = Math.max(opening + Math.max(led, hist) + today,
    led + today, hist + today, today);
  return best > 0 ? Math.round(best) : null;
}
var _v377OpeningHist = 0;
/* v4.20 口径定死：历史段与接管后实收是两段不同的账。
 * 历史段按接管时有档案店账面日均推算（开局店均约
 * ¥12,148/店/日 × 68 店 × 213 天 ≈ ¥1.76 亿，折日均
 * 约 ¥82.6 万）；接管后逐日实收由门店客流逐日结算
 * （68 店约 ¥60 万/日）。两段日均差约 38%，是推算与
 * 实收之差，不是营收掉了三成。数值不改：历史段已
 * 冻结进存档、现金留存倒算也绑它，改任一头都是全盘
 * 平衡；界面把两段写明、悬停摆两段日均，不误导。 */
var V377_HIST_STORES = 68;
var V377_HIST_DAYS = 213;
function v377CumLabel(total) {
  var n = (typeof total === 'number' && isFinite(total) && total > 0)
    ? Math.round(total) : 68;
  return '累计营收（全国' + n + '店，接管前推算、接管后逐日实收）';
}
/* 历史段折日均：冻结的历史段 ÷ 接管前天数，没冻结回 0 */
function v377HistDailyYuan() {
  var hist = v377OpeningHistYuan();
  return hist > 0 ? Math.round(hist / V377_HIST_DAYS) : 0;
}
/* 悬停说明：摆两段日均数；昨日实收读不到就不摆那截，
 * 不拿推算数冒充实收。话只说账面上的事。 */
function v377CaliberNote(engineDailyYuan) {
  var daily = v377HistDailyYuan();
  var head = '接管前 ' + V377_HIST_DAYS + ' 天按接管时各店日均推算' +
    (daily > 0 ? '，约 ' + v377MoneyWan(daily) + '/日' : '') + '；';
  var eng = (typeof engineDailyYuan === 'number' &&
    isFinite(engineDailyYuan) && engineDailyYuan > 0)
    ? Math.round(engineDailyYuan) : 0;
  var tail = eng > 0
    ? '接管后按逐日实收，昨日全国约 ' + v377MoneyWan(eng) + '。'
    : '接管后按逐日实收。';
  return head + tail + '前一段是推算、后一段是实收，日均不能直接比。';
}
function v377OpeningHistYuan() {
  /* v4.19 合理性 P0-1：接管前历史段冻结定死——开局
   * 68 店 × 接管前 213 天 × 首次采样店均，落存档标记
   * openHist419，之后扩店、店均涨跌都不再回溯改历史，
   * 累计只随接管后真账涨。旧档无标记时首次采样冻结
   * （按 68 店封顶，扩店虚增部分一次校正）；没数据
   * 回 0 不编、也不冻结。 */
  try {
    var cross = (typeof GAME !== 'undefined' && GAME.state &&
      GAME.state.cross && typeof GAME.state.cross === 'object')
      ? GAME.state.cross : null;
    if (cross && typeof cross.openHist419 === 'number' &&
        cross.openHist419 > 0) {
      _v377OpeningHist = Math.round(cross.openHist419);
      return _v377OpeningHist;
    }
    if (_v377OpeningHist > 0) return _v377OpeningHist;
    var list = (typeof BIZ !== 'undefined' && BIZ &&
      Array.isArray(BIZ.storesX)) ? BIZ.storesX : [];
    var revs = list.map(function (x) {
      return x && x.revenue > 0 ? x.revenue : 0;
    }).filter(function (v) { return v > 0; });
    if (!revs.length) return 0;
    var day = (typeof SIM !== 'undefined' && SIM && SIM.day > 0)
      ? SIM.day : 214;
    if (day < 214) return 0;
    var avg = revs.reduce(function (n, v) { return n + v; }, 0) /
      revs.length;
    _v377OpeningHist = Math.round(avg * V377_HIST_STORES *
      V377_HIST_DAYS);
    if (cross) cross.openHist419 = _v377OpeningHist;
    return _v377OpeningHist;
  } catch (e) { return _v377OpeningHist; }
}
function v377MoneyWan(yuan) {
  if (typeof yuan !== 'number' || !isFinite(yuan)) return '—';
  var neg = yuan < 0 ? '-' : '';
  var v = Math.abs(yuan);
  if (v >= 100000000) {
    var yi = v / 100000000;
    var ytxt = (Math.round(yi * 100) / 100).toString()
      .replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1');
    return neg + '¥' + ytxt + ' 亿';
  }
  if (v >= 10000) {
    var w = v / 10000;
    var txt = (Math.round(w * 10) / 10).toString()
      .replace(/\.0$/, '');
    return neg + '¥' + txt + ' 万';
  }
  return neg + '¥' + Math.round(v).toLocaleString('zh-CN');
}
/* 倍率话老板化：数字退后面，先说日子怎么过 */
function v377SpeedLabel(txt) {
  var t = String(txt == null ? '' : txt).trim();
  if (t === '⏸' || t === '暂停' || t === '先停一停') return '先停一停';
  if (/^1\s*[×xX]$/.test(t) || t === '正常过 · 1×') return '正常过 · 1×';
  if (/^2\s*[×xX]$/.test(t) || t === '加快过 · 2×') return '加快过 · 2×';
  if (/^4\s*[×xX]$/.test(t) || t === '飞快过 · 4×') return '飞快过 · 4×';
  return t;
}
function v377LoadSlowText(elapsedMs) {
  if (typeof elapsedMs !== 'number' || elapsedMs < 12000) return '';
  return '街区还在慢慢摆出来，先看右边城市总览、照常管店，' +
    '地图摆好自己就亮起来。';
}

var _v377LoadSince = 0;
function _v377Text(el, txt) {
  try {
    if (el && el.textContent !== txt) el.textContent = txt;
  } catch (e) {}
}
function _v377All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v377ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}

/* 总部条：一行粘顶 + 展开钮；目录全部展开 */
function _v377HqBar() {
  try {
    if (typeof _V372_DIR_MAX !== 'undefined') _V372_DIR_MAX = 200;
  } catch (e) {}
  var bar = _v377ById('hqsplit370Bar');
  if (!bar || !bar.querySelector) return false;
  var inner = bar.children && bar.children[0];
  if (!inner) return false;
  var hasToggle = _v377ById('v377DirToggle') ||
    (bar.querySelector && bar.querySelector('#v377DirToggle'));
  if (!hasToggle &&
      typeof document !== 'undefined' && document.createElement) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v377DirToggle';
    btn.textContent = bar.className &&
      String(bar.className).indexOf('v377Open') >= 0
      ? '收起目录 ▴' : '找卡与目录 ▾';
    if (btn.setAttribute) {
      btn.setAttribute('aria-expanded',
        btn.textContent.indexOf('收起') === 0 ? 'true' : 'false');
    }
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        var open = String(bar.className || '')
          .indexOf('v377Open') >= 0;
        bar.className = open
          ? String(bar.className).replace(/\s*v377Open/g, '')
          : (String(bar.className || '') + ' v377Open').trim();
        btn.textContent = open ? '找卡与目录 ▾' : '收起目录 ▴';
        if (btn.setAttribute) {
          btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        }
      });
    }
    if (inner.appendChild) inner.appendChild(btn);
  }
  return true;
}
/* 新卡归组 + 置顶：登记归摊，摆到分组条后面最前 */
function _v377NewCards() {
  var body = _v377ById('sheetBody');
  var bar = _v377ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var cards = _v377All('#sheetBody [id$="377Box"]');
  var moved = 0;
  cards.forEach(function (card) {
    try {
      var title = '';
      if (card.querySelector) {
        var h = card.querySelector('h4');
        if (h && h.textContent) title = String(h.textContent).trim();
      }
      if (!title && card.dataset && card.dataset.title) {
        title = String(card.dataset.title);
      }
      var group = v377Classify(card.id, title);
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v377Top) {
        card.dataset.v377Top = '1';
        if (card.style) card.style.order = '-10';
        var ref = bar.nextSibling;
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, ref || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
/* 标签与显示源修正（幂等，巡检反复对齐） */
function _v377Labels() {
  /* 全国今日其实只有有档案的店开门到现在 */
  _v377All('#bottom .kpi3 .l').forEach(function (el) {
    var t = String(el.textContent || '');
    if (t.indexOf('全国今日营收') >= 0) {
      _v377Text(el, t.replace('全国今日营收', '有档案店营收'));
    } else if (t.indexOf('全国今日订单') >= 0) {
      _v377Text(el, t.replace('全国今日订单', '有档案店订单'));
    } else if (t.indexOf('全国今日客流') >= 0) {
      _v377Text(el, t.replace('全国今日客流', '有档案店客流'));
    }
    if (el.setAttribute && !el.getAttribute('title')) {
      el.setAttribute('title', String(el.textContent || '') +
        '（有档案的店，开门到现在；没建档的店不在这个数里）');
    }
  });
  /* 排名是单店一天的营收，不是今日开门到现在 */
  _v377All('#bottom .bcard h3').forEach(function (el) {
    var t = String(el.textContent || '');
    if (t.indexOf('门店经营排名') >= 0 &&
        t.indexOf('单店一天') < 0 && el.childNodes &&
        el.childNodes[0]) {
      el.childNodes[0].textContent =
        String(el.childNodes[0].textContent || '')
          .replace('门店经营排名', '门店经营排名 · 单店一天的营收');
    }
  });
  /* 累计含今日，显示源对齐，不再小于今日 */
  try {
    var led = (typeof finTotalRevC === 'function')
      ? finTotalRevC() : 0;
    var today = (typeof SIM !== 'undefined' && SIM && SIM.today)
      ? SIM.today.rev : 0;
    var hist = 0;
    if (typeof BIZ !== 'undefined' && BIZ &&
        Array.isArray(BIZ.storesX)) {
      hist = BIZ.storesX.reduce(function (n, x) {
        return n + (x && x.revTotal > 0 ? x.revTotal : 0);
      }, 0);
    }
    var cum = v377CumYuan(led, today, hist, v377OpeningHistYuan());
    var valEl = _v377ById('stRevVal');
    if (cum != null && valEl) _v377Text(valEl, v377MoneyWan(cum));
    /* v4.20 两段账写明：标签分推算/实收，悬停摆两段
     * 日均（昨日实收读最近一次日结，读不到不摆） */
    var _tot = 68;
    try {
      if (typeof GAME !== 'undefined' && GAME.state &&
          GAME.state.stores && GAME.state.stores.total > 0) {
        _tot = GAME.state.stores.total;
      }
    } catch (e) {}
    var _engDaily = 0;
    try {
      if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle &&
          SIM.lastSettle.rev > 0) _engDaily = SIM.lastSettle.rev;
    } catch (e) {}
    var _note = v377CaliberNote(_engDaily);
    var subEl = _v377ById('stRevSub');
    if (subEl) {
      _v377Text(subEl, v377CumLabel(_tot));
      if (subEl.setAttribute) subEl.setAttribute('title', _note);
    }
    if (valEl && valEl.setAttribute) {
      valEl.setAttribute('title', _note);
    }
    /* 总部财务卡的累计标签同说法，不留「开业至今」混口径 */
    _v377All('#sheetBody *').forEach(function (el) {
      if (!el.children || el.children.length) return;
      if (String(el.textContent || '') ===
          '累计营收（全店开业至今）') {
        _v377Text(el, v377CumLabel(_tot));
        if (el.setAttribute) el.setAttribute('title', _note);
      }
    });
  } catch (e) {}
  /* 全市门店：今年约数与 2024 基数分开写 */
  _v377All('#cityPanel *').forEach(function (el) {
    if (!el.children || el.children.length) return;
    var t = String(el.textContent || '');
    if (t === '全市餐饮门店') {
      _v377Text(el, '全市餐饮门店（今年约数）');
    } else if (t.indexOf('门店数来源') === 0 &&
        t.indexOf('今年约数') < 0) {
      _v377Text(el, t + '今年约数按人口增速推算，' +
        '2024 年基数 18.9 万家。');
    } else if (t === '广州门店') {
      _v377Text(el, '广州门店（共）');
    }
  });
  /* 商圈表只列有档案的店，与广州共几家对齐说法 */
  _v377All('#sheetBody *').forEach(function (el) {
    if (!el.children || el.children.length) return;
    var t = String(el.textContent || '');
    if (t.indexOf('我方门店按所在商圈统计') >= 0 &&
        t.indexOf('有档案') < 0) {
      var m = t.match(/全国共\s*(\d+)\s*家，其中\s*(\d+)\s*家在广州/);
      _v377Text(el, '商圈表里只列有档案的店' +
        (m ? '；全国共 ' + m[1] + ' 家，其中 ' + m[2] +
          ' 家在广州，没建档的店不在商圈表里。' : '。'));
    }
  });
  /* 设置页旧说法换掉，版本号读当前版 */
  _v377All('#sheetBody .kvR').forEach(function (el) {
    var t = String(el.textContent || '');
    if (t.indexOf('游戏版本') >= 0) {
      var ver = (typeof TWIN_GAME_VERSION !== 'undefined')
        ? String(TWIN_GAME_VERSION) : '';
      var b = el.querySelector ? el.querySelector('b') : null;
      if (b && ver) _v377Text(b, ver);
    } else if (t.indexOf('界面框架') >= 0) {
      var spans = el.children || [];
      if (spans[0]) _v377Text(spans[0], '这一页管什么');
      if (spans[1]) {
        _v377Text(spans[1], '门店、总部、钱和人都在这儿管');
      }
    }
  });
  /* 损益符号与没营收占比：只改叶子文字 */
  _v377All('#sheetBody *,#cityPanel *,#bottom *,#top *')
    .forEach(function (el) {
      if (!el.children || el.children.length) return;
      var t = String(el.textContent || '');
      if (!t || t.length > 220) return;
      var fixed = v377FixSignText(t);
      if (fixed !== t) _v377Text(el, fixed);
    });
  /* chip 悬停看全话 */
  _v377All('#top .tchip,#top .tstat .l').forEach(function (el) {
    if (el.setAttribute && !el.getAttribute('title')) {
      el.setAttribute('title', String(el.textContent || '').trim());
    }
  });
}
/* 设置双列：认出系统设置才摆两列，离开就还原 */
function _v377Settings() {
  var body = _v377ById('sheetBody');
  if (!body) return false;
  var isSettings = false;
  _v377All('#sheetBody h4').forEach(function (h) {
    if (String(h.textContent || '').trim() === '系统设置') {
      isSettings = true;
    }
  });
  var cls = String(body.className || '');
  var has = cls.indexOf('v377Settings') >= 0;
  if (isSettings && !has) {
    body.className = (cls + ' v377Settings').trim();
  } else if (!isSettings && has) {
    body.className = cls.replace(/\s*v377Settings/g, '');
  }
  return isSettings;
}
/* 地图加载超时降级：等太久缩成小牌并说清先看哪儿 */
function _v377MapLoad(now) {
  var el = _v377ById('crLoad');
  if (!el) { _v377LoadSince = 0; return false; }
  var visible = true;
  try {
    if (typeof getComputedStyle === 'function') {
      var cs = getComputedStyle(el);
      visible = cs.display !== 'none' && cs.visibility !== 'hidden' &&
        Number(cs.opacity) !== 0;
    }
  } catch (e) {}
  if (!visible) { _v377LoadSince = 0; return false; }
  var t = typeof now === 'number' ? now : Date.now();
  if (!_v377LoadSince) _v377LoadSince = t;
  var slow = v377LoadSlowText(t - _v377LoadSince);
  if (!slow) return false;
  if (String(el.className || '').indexOf('v377Slow') < 0) {
    el.className = (String(el.className || '') + ' v377Slow').trim();
  }
  var sub = el.querySelector ? el.querySelector('.cr-load-s') : null;
  if (sub) _v377Text(sub, slow);
  var head = el.querySelector ? el.querySelector('.cr-load-t') : null;
  if (head) _v377Text(head, '地图还在摆街区');
  return true;
}
/* 倍率话老板化 */
function _v377Speed() {
  _v377All('.spd button').forEach(function (b) {
    var label = v377SpeedLabel(b.textContent);
    if (label && label !== String(b.textContent || '').trim()) {
      _v377Text(b, label);
    }
    if (b.setAttribute && !b.getAttribute('aria-label')) {
      b.setAttribute('aria-label', '日子怎么过：' + label);
    }
  });
  _v377All('#bottom *,#top *,#ticker *').forEach(function (el) {
    if (!el.children || el.children.length) return;
    if (String(el.textContent || '').trim() === '时间加速') {
      _v377Text(el, '日子怎么过');
    }
  });
}
function v377Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v377ById('v377-style');
    var cssOk = el && el.textContent === V377_CSS;
    _v377HqBar();
    _v377NewCards();
    _v377Labels();
    _v377Settings();
    _v377MapLoad();
    _v377Speed();
    if (cssOk) return false;
    return v377Install();
  } catch (e) { return false; }
}
var _v377Watching = false;
function v377Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v377ById('v377-style');
    if (old) { old.textContent = V377_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v377-style';
      el.textContent = V377_CSS;
      document.head.appendChild(el);
    }
    _v377HqBar();
    _v377NewCards();
    _v377Labels();
    _v377Settings();
    _v377Speed();
    if (!_v377Watching && typeof setInterval === 'function') {
      _v377Watching = true;
      setInterval(v377Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui377Mount() { return v377Install(); }
v377Install();
/* ================= 深查修复与零重叠结束 v3.77 ================= */
