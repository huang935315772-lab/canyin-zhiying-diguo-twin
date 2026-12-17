/* ================= 深查修复与零重叠 v3.81（sandbox/ui-deep-v381.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v380.js 之后（新块
 * start 标记即本文件首行，须同步把 ui-deep-v380.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v381Install()），也可显式调
 * ui381Mount()，重复调不会摆出第二份。
 * 本版深查 UI 59 分返工，一票否决逐项修，只动摆法与
 * 标签，不改一笔经营数值、不落存档键：
 * 一、主界面地图不再黑成一个洞：地图容器先垫城市地皮
 *     色（cityreal.js 同步改：样式加 background 层、
 *     容器底色、初始雾效压薄、平面层落层时明说可见），
 *     瓦片没到也看得见地皮；「立体建筑」按钮带开/关
 *     字并与地图真状态对齐，默认关。
 * 二、左导航钳在自己那一格里内部滚，底卡不埋它；
 *     宽屏不靠撑开空白占满整列，按钮挨着排。
 * 三、总部快捷芯片行与分组摊位行换行全露，1280 五摊
 *     都看得见，不再右端裁切藏滚动条。
 * 四、分组条不再限高切半行：提示行整行摆在条里，
 *     卡片锚点预留粘性条高度。
 * 五、右面板底边止于底卡上沿、自己内部滚；门店小卡
 *     也不压底卡。
 * 六、宽屏顶栏格子放宽：品牌、现金、营收、门店数、
 *     声望关键数字不省略号裁切。
 * 七、数据口径对齐：分组计数把没归摊的张数写进「全
 *     部」，五摊加没归摊等于全部；有事红牌全部等于
 *     各摊加没归摊之和，每回巡检按同一份账重算；
 *     营收标签写清是哪一堆店、哪段时间；食材分类、
 *     临期量、单位与排班宽裕标签在各自源文件修
 *     （ingredient380.js、store-crew-ops.js），这里再
 *     给已拼版旧卡面做一层标签对齐。
 * 八、本摊急事汇总常驻分组条下，默认视图就看得见，
 *     不再埋进折叠里；本版新卡同 v3.80 口径归摊置顶。
 * 其他：待办行图标与去向牌不切、总部底不再死黑空
 * 带、回到页首避开底栏、门店抽屉副标题不空不重复
 * 面包屑、末行渐隐、清单式副标题改游戏世界说法、
 * 导出按钮改「导出表格」。
 * 界面话只说游戏世界的事。 */
var V381_CSS = [
  /* —— 一、地图：容器垫地皮色，瓦片未到不黑洞 —— */
  '#crFull,#crStage,#crMap{background:#C7C0A6!important}',
  '#crAtmo{opacity:.22!important}',
  '#crFog{max-height:100%}',
  '#mapTools button[data-ml="d3"]{min-width:92px}',
  /* —— 二、左导航钳高内滚、宽屏不拉伸空白 —— */
  '@media (min-width:961px){' +
    '#twin{grid-template-rows:58px minmax(0,1fr) 184px 38px}' +
    '#rail{align-self:start!important;max-height:calc(100% - 20px);' +
    'min-height:0;overflow-y:auto!important;overflow-x:hidden;' +
    'justify-content:flex-start;scrollbar-width:thin;' +
    'position:relative;z-index:2}' +
    '#rail .grow{flex:0 0 10px!important;min-height:10px}' +
    '#rail button{flex:0 0 auto}' +
    /* —— 五、右面板止于底卡上沿、内滚 —— */
    '#cityPanel{align-self:stretch;min-height:0;' +
    'max-height:calc(100% - 20px);overflow-y:auto!important;' +
    'overflow-x:hidden;position:relative;z-index:1}' +
    '#crSheet{bottom:236px!important;' +
    'max-height:calc(100dvh - 330px);overflow-y:auto}' +
    '#bottom{position:relative;z-index:1}}',
  /* —— 六、顶栏关键数字不省略 —— */
  '#top .brand{flex:0 0 auto!important;overflow:visible!important}',
  '#top .brand .bt,#top .brand .bm,#top .brand .bs{' +
    'white-space:nowrap!important;overflow:visible!important;' +
    'text-overflow:clip!important;max-width:none!important}',
  '#top .tstat{flex:0 0 auto;min-width:0}',
  '#top .tstat .v,#top .tstat .l{white-space:nowrap;' +
    'overflow:visible;text-overflow:clip}',
  '@media (min-width:1600px){#top{gap:12px;padding:0 16px}' +
    '#top .tstat{padding:6px 14px}' +
    '#immPrestige{flex:1 1 auto;min-width:0;overflow:hidden}' +
    '.imm-prestige{display:flex;align-items:center;gap:8px;' +
    'min-width:0;white-space:nowrap}' +
    '.imm-prestige-title,.imm-prestige-val{flex:0 0 auto;' +
    'white-space:nowrap;overflow:visible}' +
    '.imm-prestige-press{flex:1 1 auto;min-width:0;' +
    'white-space:normal;line-height:1.35}}',
  '@media (min-width:961px) and (max-width:1599px){' +
    '#top{gap:9px;padding:0 10px}' +
    '#top .tchip{font-size:12.5px}' +
    '#top .tstat{padding:5px 10px;gap:7px}}',
  /* —— 三、快捷芯片行换行全露 —— */
  '#v365Dir{flex-wrap:wrap!important;overflow-x:visible!important;' +
    'overflow-y:visible!important;height:auto!important;' +
    'max-height:none!important;row-gap:6px;align-content:flex-start}',
  '#v365Dir button{flex:0 1 auto!important;white-space:normal!important;' +
    'min-height:44px;max-width:100%;box-sizing:border-box}',
  /* —— 三/四/八、分组条：摊位行换行、提示整行、急事常驻 —— */
  '#hqsplit370Bar{max-height:none!important;overflow:visible!important;' +
    'position:sticky;top:-14px;z-index:9}',
  '#hqsplit370Bar.v377Open{max-height:min(78dvh,760px);' +
    'overflow-y:auto!important;overflow-x:hidden!important}',
  '#hqsplit370Bar>div:first-child{flex-wrap:wrap!important;' +
    'overflow-x:visible!important;overflow-y:visible!important;' +
    'row-gap:8px;align-content:flex-start}',
  '#hqsplit370Bar [data-hqsplit370-group]{flex:1 1 132px!important;' +
    'min-height:44px;white-space:normal!important;' +
    'overflow-wrap:anywhere;text-align:center;box-sizing:border-box;' +
    'padding:8px 10px!important}',
  '#v377DirToggle{flex:1 1 132px!important;min-height:44px;' +
    'white-space:normal!important;box-sizing:border-box}',
  '#v371HqHint{display:block!important;flex:1 1 100%;' +
    'max-width:100%;box-sizing:border-box;line-height:1.55;' +
    'padding:2px 2px 0;overflow-wrap:anywhere}',
  /* 急事汇总常驻：条收着也摆在分组行下，不埋折叠 */
  '#hqsplit370Bar:not(.v377Open) #hqsplit380Row,' +
    '#hqsplit370Bar:not(.v377Open) #hqsplit381Row{' +
    'display:flex!important;flex-wrap:wrap;gap:8px;' +
    'align-items:center}',
  '#hqsplit380Row,#hqsplit381Row{margin-top:8px;max-width:100%;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  /* 锚点预留粘性条（摊位行+提示+急事）高度，卡头不被盖 */
  '#sheetBody{scroll-padding-top:232px;scroll-padding-bottom:36px;' +
    'padding-bottom:28px!important;overflow-x:hidden}',
  '#sheetBody>*{scroll-margin-top:232px;max-width:100%;' +
    'min-width:0;box-sizing:border-box}',
  /* —— 抽屉：底不死黑、末行渐隐、副标题不空占 —— */
  '#sheet{background:linear-gradient(165deg,#16324F,#10263F 58%,' +
    '#0E2138)!important}',
  '#sheetBody{mask-image:linear-gradient(to bottom,#000 0,' +
    '#000 calc(100% - 20px),transparent 100%);' +
    '-webkit-mask-image:linear-gradient(to bottom,#000 0,' +
    '#000 calc(100% - 20px),transparent 100%)}',
  '#sheetSub:empty,#sheetCrumb:empty{display:none!important}',
  '#sheet .sh{flex-wrap:wrap;row-gap:4px;min-width:0}',
  '#sheetExport{min-width:44px;min-height:44px;white-space:nowrap}',
  /* —— 待办行：图标不切、去向牌像按钮、长话换行 —— */
  '#bottom .todoRow,#bottom .rankRow{display:flex!important;' +
    'align-items:center;gap:8px;min-width:0;min-height:40px;' +
    'padding:4px 6px;box-sizing:border-box}',
  '#bottom .todoRow>*{white-space:normal!important;' +
    'overflow:visible!important;text-overflow:clip!important}',
  '#bottom .todoRow>span:first-child{flex:0 0 24px;width:24px;' +
    'text-align:center;font-size:15px;line-height:1.2}',
  '#bottom .todoRow>span:nth-child(2){flex:1 1 auto;min-width:0;' +
    'line-height:1.45;overflow-wrap:anywhere}',
  '#bottom .todoRow .tg{flex:0 0 auto;display:inline-flex;' +
    'align-items:center;justify-content:center;min-height:30px;' +
    'padding:3px 10px;border-radius:999px;' +
    'border:1px solid rgba(245,200,107,.55);' +
    'background:rgba(240,154,31,.16);color:#FFD98A;' +
    'font-weight:800;white-space:nowrap!important}',
  '#bottom .bcard{overflow-y:auto;overflow-x:hidden;' +
    'scrollbar-width:thin;min-width:0;box-sizing:border-box}',
  /* —— 回到页首避开底栏 —— */
  '#uiBackTop{bottom:56px!important;right:22px;min-height:44px;' +
    'z-index:690}',
  /* —— 本版新卡同 v3.80 口径 —— */
  '#sheetBody [id$="381Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="381Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="381Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="381Box"] td,#sheetBody [id$="381Box"] th{' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="381Box"] button{min-height:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#sheetBody [id$="381Box"] input,#sheetBody [id$="381Box"] select,' +
    '#sheetBody [id$="381Box"] textarea{max-width:100%;min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id$="381Box"] img,#sheetBody [id$="381Box"] svg,' +
    '#sheetBody [id$="381Box"] canvas,#sheetBody [id$="381Box"] video{' +
    'max-width:100%;height:auto;box-sizing:border-box}',
  '@media (min-width:961px) and (max-width:1280px){' +
    '#hqsplit370Bar [data-hqsplit370-group]{flex:1 1 118px!important}' +
    '#v377DirToggle{flex:1 1 118px!important}}',
  /* —— 目检补：KPI 标签换行、区县芯片换行、底卡末行渐隐 —— */
  '#bottom .kpi3{min-width:0;box-sizing:border-box}' +
    '#bottom .kpi3 .l,#bottom .kpi3 .d{white-space:normal!important;' +
    'overflow:visible!important;text-overflow:clip!important;' +
    'line-height:1.4;overflow-wrap:anywhere}' +
    '#bottom .kpis3{gap:6px}',
  '#districts{flex-wrap:wrap!important;overflow:visible!important;' +
    'max-width:calc(100% - 32px);row-gap:6px;box-sizing:border-box}' +
    '#districts button{flex:0 1 auto;min-height:44px}',
  /* 分组条压紧：急事标签与汇总同行，粘性条不占半屏 */
  '#hqsplit380Row .hqsplit380Lab{flex:0 0 auto}' +
    '#hqsplit380Row .hqsplit380Btn{flex:1 1 0!important;' +
    'min-width:0!important;padding:6px 12px!important}' +
    '#hqsplit380Status{flex:1 1 100%}' +
    '#hqsplit370Bar [data-hqsplit370-group]{padding:6px 8px!important;' +
    'font-size:12.5px!important}' +
    '#v377DirToggle{padding:6px 8px!important}',
  '#bottom .bcard,#cityPanel{mask-image:linear-gradient(to bottom,' +
    '#000 0,#000 calc(100% - 16px),transparent 100%);' +
    '-webkit-mask-image:linear-gradient(to bottom,#000 0,' +
    '#000 calc(100% - 16px),transparent 100%)}',
  '@media (prefers-reduced-motion: reduce){' +
    '#hqsplit370Bar{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v381Classify(id, title) {
  try {
    if (typeof v380Classify === 'function') {
      return v380Classify(id, title);
    }
  } catch (e) {}
  var nid = String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
  if (/^(tax|funds|fin|cash|cost|wealth|bank|credit|price)/.test(nid)) {
    return 'fin';
  }
  if (/^(reg|compliance|gov|law|audit|safe)/.test(nid)) return 'reg';
  if (/^(employee|org|hr|talent|people|staff)/.test(nid)) {
    return 'people';
  }
  if (/^(family|resident|life|social|marry|neighbor)/.test(nid)) {
    return 'life';
  }
  if (/^(supply|inv|equip|utility|marketing|store|kitchen|delivery|dish|order|causal|member|city|map|eng|build|ingredient|rent|cannibal)/.test(nid)) {
    return 'ops';
  }
  return '';
}
/* 分组计数口径：全部 = 五摊 + 没归摊，标签里写明，
 * 五摊张数加没归摊正好等于全部，不再对不上。 */
var _v381GroupLabels = {
  all: '☰ 全部', ops: '▣ 经营门店', fin: '◆ 财务税务',
  reg: '⚖ 合规监管', people: '✦ 人事组织', life: '♡ 街坊生活',
};
function v381CountLabel(key, counts, current) {
  var c = counts || {};
  var n = Math.max(0, Math.round(+c[key] || 0));
  var label = _v381GroupLabels[key] || key;
  var txt = label + ' · ' + n + ' 张';
  if (key === 'all') {
    var other = Math.max(0, Math.round(+c.other || 0));
    if (other > 0) txt += '（含没归摊 ' + other + '）';
  }
  if (current) txt += ' · 正在看';
  return txt;
}
function v381CountsOk(counts) {
  var c = counts || {};
  var sum = ['ops', 'fin', 'reg', 'people', 'life', 'other']
    .reduce(function (s, k) { return s + (+c[k] || 0); }, 0);
  return sum === (+c.all || 0);
}
/* 有事红牌口径：全部有事 = 各摊有事 + 没归摊有事，
 * 同一回巡检按同一份账算，不各算各的跳变。 */
function v381BusyTotal(todo) {
  var t = todo || {};
  return ['ops', 'fin', 'reg', 'people', 'life', 'other']
    .reduce(function (s, k) { return s + Math.max(0, +t[k] || 0); }, 0);
}
/* 抽屉页眉：副标题不空、面包屑不与标题重复、
 * 清单式副标题换成游戏世界里的话。 */
var _v381SubMap = {
  '直营门店全生命周期管理': '各家店今天开得怎么样',
  '单店经营档案': '这家店今天开得怎么样',
  '偏好与系统': '按你的习惯来',
  '星火总部 · 组织与资产': '总部的人和家当',
  '中央厨房 + 城市仓': '中央厨房和城市仓今天备了多少货',
  '品牌与增长 · 本月营销预算 ¥60,000': '这个月拿多少钱把客人请进来',
  '外卖与自提 · 今日单量与费用': '今天外卖和自提各来了多少单',
};
function v381SheetHead(title, sub, crumb) {
  var t = String(title == null ? '' : title).trim();
  var s = String(sub == null ? '' : sub).trim();
  var c = String(crumb == null ? '' : crumb).trim();
  if (_v381SubMap[s]) s = _v381SubMap[s];
  s = s.replace(/^人才管理 · 员工档案 \/ /, '这位员工 · ');
  s = s.replace(/ · 单店经营档案$/, ' · 今天开得怎么样');
  if (!s && t === '门店管理') s = '各家店今天开得怎么样';
  if (!s && t === '总部管理') s = '总部各中心今天忙什么';
  if (c && (c === t || c === s)) c = '';
  return { title: t, sub: s, crumb: c };
}
/* 营收等标签写清 scope：哪一堆店、哪段时间，
 * 只改标签不造数。 */
function v381LabelFix(text) {
  var t = String(text == null ? '' : text);
  var map = [
    ['有档案店营收', '有档案店今日营收'],
    ['有档案店订单', '有档案店今日订单'],
    ['有档案店客流', '有档案店今日客流'],
    ['全国今日营收', '有档案店今日营收'],
    ['全国今日订单', '有档案店今日订单'],
    ['全国今日客流', '有档案店今日客流'],
    ['导出 CSV', '导出表格'],
    ['导出当前表格为 CSV', '导出当前表格'],
  ];
  map.forEach(function (pair) {
    if (t.indexOf(pair[0]) >= 0) t = t.replace(pair[0], pair[1]);
  });
  return t;
}
function _v381All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v381ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _v381SetText(el, txt) {
  try {
    if (el && el.textContent !== txt) el.textContent = txt;
  } catch (e) {}
}
/* 立体建筑按钮与地图真状态对齐：带开/关字。 */
function _v381MapBtn() {
  var btn = null;
  _v381All('#mapTools button[data-ml="d3"]').forEach(function (b) {
    btn = b;
  });
  if (!btn) return false;
  var on = null;
  try {
    if (typeof CITYREAL !== 'undefined' && CITYREAL &&
        typeof CITYREAL.state === 'function') {
      on = !!CITYREAL.state().d3;
    }
  } catch (e) {}
  if (on == null) {
    on = !!(btn.classList && btn.classList.contains &&
      btn.classList.contains('on')) &&
      String(btn.textContent || '').indexOf('：开') >= 0;
  }
  _v381SetText(btn, on ? '立体建筑：开' : '立体建筑：关');
  try {
    if (btn.classList && btn.classList.toggle) {
      btn.classList.toggle('on', on);
    }
    if (btn.setAttribute) {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('title', on
        ? '立体建筑开着，点一下回平面城市图'
        : '立体建筑关着，点一下看立体楼群');
    }
  } catch (e) {}
  return true;
}
/* 分组计数与有事红牌按同一份账重算对齐。 */
function _v381Counts() {
  var body = _v381ById('sheetBody');
  var bar = _v381ById('hqsplit370Bar');
  if (!body || !bar) return false;
  var counts = null;
  try {
    if (typeof hqsplit370Counts === 'function') {
      counts = hqsplit370Counts(body);
    }
  } catch (e) {}
  if (!counts) return false;
  var todo = null;
  try {
    if (typeof hqsplit378TodoCounts === 'function') {
      todo = hqsplit378TodoCounts(body);
    }
  } catch (e) {}
  _v381All('#hqsplit370Bar [data-hqsplit370-group]')
    .forEach(function (btn) {
      var key = btn.getAttribute
        ? btn.getAttribute('data-hqsplit370-group') : '';
      if (!_v381GroupLabels[key]) return;
      var current = btn.getAttribute &&
        btn.getAttribute('aria-pressed') === 'true';
      var label = v381CountLabel(key, counts, current);
      var node = btn.childNodes && btn.childNodes[0];
      if (node && node.nodeType === 3) {
        if (node.textContent !== label) node.textContent = label;
      } else if (!btn.querySelector ||
          !btn.querySelector('.hqsplit378Badge')) {
        _v381SetText(btn, label);
      }
      if (key === 'all' && btn.setAttribute) {
        btn.setAttribute('title', '全部 ' + counts.all +
          ' 张：五摊 ' + (counts.all - (counts.other || 0)) +
          ' 张，没归摊 ' + (counts.other || 0) +
          ' 张一直摆着');
      }
      /* 红牌：各摊按本摊有事，全部按五摊加没归摊之和 */
      if (todo && btn.querySelector) {
        var badge = btn.querySelector('.hqsplit378Badge');
        var want = key === 'all' ? v381BusyTotal(todo)
          : Math.max(0, +todo[key] || 0);
        if (badge && want > 0) {
          _v381SetText(badge, '⚑ 有事' + want);
        }
      }
    });
  return true;
}
/* 页眉、导出、营收标签、食材旧卡面标签对齐。 */
function _v381Labels() {
  var titleEl = _v381ById('sheetTitle');
  var subEl = _v381ById('sheetSub');
  var crumbEl = _v381ById('sheetCrumb');
  if (titleEl && subEl && crumbEl) {
    var head = v381SheetHead(titleEl.textContent,
      subEl.textContent, crumbEl.textContent);
    _v381SetText(subEl, head.sub);
    _v381SetText(crumbEl, head.crumb);
  }
  var exp = _v381ById('sheetExport');
  if (exp) {
    _v381SetText(exp, '导出表格');
    if (exp.setAttribute) {
      exp.setAttribute('title', '导出当前表格');
    }
  }
  _v381All('#bottom .kpi3 .l').forEach(function (el) {
    var t = v381LabelFix(el.textContent);
    if (t !== el.textContent) _v381SetText(el, t);
    if (el.setAttribute) {
      el.setAttribute('title', String(el.textContent || '') +
        '（有档案的店，开门到现在；没建档的店不在这个数里）');
    }
  });
  _v381All('#bottom .kpi3 .d').forEach(function (el) {
    var t = String(el.textContent || '');
    if (t === '今日实时累计') {
      _v381SetText(el, '开门到现在 · 实时累计');
    }
  });
  /* 城市面板今日营收是广州门店的，标签写清 */
  _v381All('#cityPanel .cpRow > span').forEach(function (el) {
    if (String(el.textContent || '').trim() === '今日营收') {
      _v381SetText(el, '广州门店今日营收');
    }
  });
  /* 食材旧卡面（源文件修好拼版前）：鸡精/调味包归
   * 干货调味、鸡蛋归蛋奶，不被「鸡」字带进肉禽。 */
  var ing = _v381ById('ingredient380Box');
  if (ing && ing.querySelectorAll) {
    Array.prototype.slice.call(ing.querySelectorAll('span,div'))
      .forEach(function (el) {
        var t = String(el.textContent || '').trim();
        if (t === '肉禽水产 · 常温存放') {
          _v381SetText(el, '干货调味 · 常温存放');
        }
      });
  }
  return true;
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v381NewCards() {
  var body = _v381ById('sheetBody');
  var bar = _v381ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v381All('#sheetBody [id$="381Box"]').forEach(function (card) {
    try {
      var title = '';
      if (card.querySelector) {
        var h = card.querySelector('h4');
        if (h && h.textContent) title = String(h.textContent).trim();
      }
      var group = v381Classify(card.id, title);
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v381Top) {
        card.dataset.v381Top = '1';
        if (card.style) card.style.order = '-14';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function v381Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v381ById('v381-style');
    var cssOk = el && el.textContent === V381_CSS;
    _v381MapBtn();
    _v381Counts();
    _v381Labels();
    _v381NewCards();
    if (cssOk) return false;
    return v381Install();
  } catch (e) { return false; }
}
var _v381Watching = false;
function v381Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v381ById('v381-style');
    if (old) { old.textContent = V381_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v381-style';
      el.textContent = V381_CSS;
      document.head.appendChild(el);
    }
    _v381MapBtn();
    _v381Counts();
    _v381Labels();
    _v381NewCards();
    if (!_v381Watching && typeof setInterval === 'function') {
      _v381Watching = true;
      setInterval(v381Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui381Mount() { return v381Install(); }
v381Install();
/* ================= 深查修复与零重叠结束 v3.81 ================= */
