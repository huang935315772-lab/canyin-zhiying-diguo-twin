/* ================= 深查遮挡清零 v3.85（sandbox/ui385.js） =================
 * 集成说明（集成组）：拼版排在 ui384.js 之后（新块
 * start 标记即本文件首行，须同步把 ui384.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v385Install()），也可显式调
 * ui385Mount()，重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、左导航不再压底卡：导航格子收进自己那一行，
 *     钮多就在导航里自己往下翻，底卡左边的题完整露出。
 * 二、城市总览与底卡改明滚：里面自己往下翻，标题
 *     粘在卡顶不被行盖住，末行留足一整行高滑得出来，
 *     行距收紧不再半截露在卡边。
 * 三、1280 顶栏配送完整露出：品牌副行先收起、组距
 *     与数据卡内距收紧，配送钮整枚在屏内。
 * 四、1280 功能页避开左导航与顶栏：页摆在顶栏下方、
 *     导航右边，不压导航、不盖顶栏。
 * 五、启动屏盖严实：启动屏在最上层，底下顶栏的红
 *     牌半截不再露在屏边。
 * 六、本版可见改进：城市总览与底卡标题粘顶并带
 *     「往下翻」小提示，一眼知道下面还有、翻到哪了。
 * 界面话只说游戏世界的事。 */
var V385_CSS = [
  /* —— 一、左导航收进自己那一行，不压底卡左题 —— */
  '#twin{grid-template-rows:58px minmax(0,1fr) 176px 32px!important}',
  '#rail{min-height:0!important;height:calc(100% - 20px)!important;max-height:calc(100% - 20px)!important;' +
    'align-self:stretch;overflow-y:auto!important;' +
    'overflow-x:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-top:12px;scroll-padding-bottom:28px}',
  '#bottom{position:relative;z-index:31;min-height:0}',
  '#cityPanel{min-height:0!important;max-height:100%!important}',
  /* —— 二、城市总览与底卡明滚，标题粘顶、末行整行露 —— */
  '#cityPanel{overflow-y:auto!important;overflow-x:hidden!important;' +
    'scrollbar-gutter:stable;scroll-padding-top:52px;' +
    'scroll-padding-bottom:36px;padding-bottom:36px!important;' +
    'overscroll-behavior:contain}',
  '#bottom .bcard{overflow-y:auto!important;overflow-x:hidden!important;' +
    'scrollbar-gutter:stable;scroll-padding-top:44px;' +
    'scroll-padding-bottom:32px;padding-bottom:28px!important;' +
    'overscroll-behavior:contain;min-height:0}',
  '#cityPanel>h3,#bottom .bcard>h3{position:sticky;top:-14px;z-index:3;' +
    'margin:-4px -6px 8px;padding:8px 6px 7px;' +
    'background:linear-gradient(180deg,rgba(13,30,52,.98),' +
    'rgba(13,30,52,.94));border-radius:0 0 8px 8px}',
  '#cityPanel>h3::after,#bottom .bcard>h3::after{' +
    'content:"往下翻看更多";margin-left:auto;font-size:10.5px;' +
    'font-weight:700;color:#9FB8D4;letter-spacing:0;white-space:nowrap}',
  '#cityPanel>*:last-child,#bottom .bcard>*:last-child{' +
    'margin-bottom:16px}',
  /* 底卡行距收紧：一屏三行整行露，不半截贴卡边 */
  '#bottom .rankRow,#bottom .todoRow{min-height:0!important;' +
    'padding:5px 2px!important;line-height:1.4}',
  '#bottom .kpis3{margin-top:7px}',
  '#bottom .kpi3{padding:6px 8px 4px}',
  '#bottom .bcard{padding-top:9px}',
  /* —— 三、1280 顶栏：配送整枚露出 —— */
  '@media (min-width:961px) and (max-width:1400px){' +
    '#top{gap:8px!important;padding:0 10px!important}' +
    '#top .brand{padding-right:8px!important}' +
    '#top .brand .bm,#top .brand .bs{display:none!important}' +
    '#top .tchip{font-size:12.5px}' +
    '#top .tstat{padding:5px 8px!important;gap:6px}' +
    '#top .tstat .v{font-size:15px}' +
    '#top .tstat .l{font-size:9.5px}' +
    '#top .tbtn,#top #immBell{width:44px!important;min-width:44px!important;height:44px;min-height:44px;padding:0!important}' +
    '#dmCtl .tbtn{width:auto!important;padding:0 8px!important}}',
  /* —— 四、功能页避开左导航与顶栏（窄宽档） —— */
  '@media (min-width:961px) and (max-width:1500px){' +
    '#sheetWrap{padding:70px 12px 12px 118px!important;' +
    'box-sizing:border-box;place-items:stretch center}' +
    '#sheet{width:100%!important;' +
    'max-width:min(1120px,calc(100vw - 130px))!important;' +
    'max-height:calc(100dvh - 82px)!important;' +
    'margin:0 auto;box-sizing:border-box}}',
  /* —— 五、启动屏盖严实，底下红牌不露半截 —— */
  '#twin-start-screen{z-index:100000!important}',
  '#twin-start-screen{inset:0!important;margin:0!important;width:100vw!important;height:100dvh!important;transform:none!important}',
  'html:has(#twin-start-screen) #twin{visibility:hidden!important}',
    'html:has(#twin-start-screen) #twin{visibility:hidden!important}',
  '#twin-start-cover{z-index:100001!important}',
  'body:has(#twin-start-screen) #toast,' +
    'body:has(#twin-start-screen) #crisisTopAlertSlot{' +
    'visibility:hidden!important}',
  /* —— 本版新卡同口径加固 —— */
  '#sheetBody [id$="385Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="385Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="385Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="385Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '@media (prefers-reduced-motion: reduce){' +
    '#cityPanel,#bottom .bcard{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v385Classify(id, title) {
  try {
    if (typeof v384Classify === 'function') {
      return v384Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 壳层几何判定（只算摆法）：导航底边不压底卡顶边、
 * 顶栏内容不宽过屏、功能页不压导航不盖顶栏。 */
function v385ShellOk(input) {
  var o = input || {};
  var railBottom = +o.railBottom || 0;
  var bottomTop = +o.bottomTop || 0;
  var topScrollW = +o.topScrollW || 0;
  var topClientW = +o.topClientW || 0;
  var sheetX = +o.sheetX || 0;
  var railRight = +o.railRight || 0;
  var sheetY = +o.sheetY || 0;
  var topBottom = +o.topBottom || 0;
  return {
    railClear: railBottom <= bottomTop + 1,
    topFits: topScrollW <= topClientW + 1,
    sheetClear: sheetX >= railRight - 1 && sheetY >= topBottom - 1,
  };
}
function _v385All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v385ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v385NewCards() {
  var body = _v385ById('sheetBody');
  var bar = _v385ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v385All('#sheetBody [id$="385Box"]').forEach(function (card) {
    try {
      var title = '';
      if (card.querySelector) {
        var h = card.querySelector('h4');
        if (h && h.textContent) title = String(h.textContent).trim();
      }
      var group = v385Classify(card.id, title);
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v385Top) {
        card.dataset.v385Top = '1';
        if (card.style) card.style.order = '-18';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function v385Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v385ById('v385-style');
    var cssOk = el && el.textContent === V385_CSS;
    _v385NewCards();
    if (cssOk) return false;
    return v385Install();
  } catch (e) { return false; }
}
var _v385Watching = false;
function v385Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v385ById('v385-style');
    if (old) { old.textContent = V385_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v385-style';
      el.textContent = V385_CSS;
      document.head.appendChild(el);
    }
    _v385NewCards();
    if (!_v385Watching && typeof setInterval === 'function') {
      _v385Watching = true;
      setInterval(v385Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui385Mount() { return v385Install(); }
v385Install();
/* ================= 深查遮挡清零结束 v3.85 ================= */
