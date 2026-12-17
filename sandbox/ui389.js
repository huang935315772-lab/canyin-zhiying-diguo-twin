/* ================= 深查遮挡清零 v3.89（sandbox/ui389.js） =================
 * 集成说明（集成组）：拼版排在 ui388.js 之后（新块
 * start 标记即本文件首行，须同步把 ui388.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v389Install()），也可显式调
 * ui389Mount()，重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、地图加载只留右下小牌：整屏那层透掉，地图照常
 *     看得见，小牌让开底卡与回到页首浮钮。
 * 二、总部分组钮照字宽摆，不裁字；状态小牌照字宽
 *     摆、长话折行，不切半截。
 * 三、粘顶条上沿贴齐并带顶衬，不再半截露在页边；
 *     逐张看卡跳过去时卡头让开粘顶条实高，浮钮让开
 *     底卡。功能页底留足一整行，末行整行露。
 * 四、底栏收进屏内四像素，底卡末行整行露；左导航
 *     窄宽时字照样全露，钮一律至少四十四像素高。
 * 五、供应链等宽表列宽照内容摆，窄了在卡里明滚，
 *     不挤成一团；提醒条挪到右上，不盖功能页正文。
 * 六、本版新卡（389Box）同口径加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var V389_CSS = [
  /* —— 一、地图加载透明，只留小牌 —— */
  '#crLoad{background:transparent!important;background-image:none!important;' +
    'pointer-events:none!important;backdrop-filter:none!important;' +
    '-webkit-backdrop-filter:none!important}',
  '#crLoad .cr-load-card{position:absolute;right:16px;bottom:224px;' +
    'left:auto;top:auto;transform:none;' +
    'width:min(300px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'box-sizing:border-box;padding:14px 16px;' +
    'background:rgba(10,24,44,.96)!important;' +
    'backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
  '#crLoad.v377Slow .cr-load-card{width:min(320px,calc(100vw - 32px))}',
  /* —— 二、分组钮与状态小牌照字宽摆 —— */
  '#hqsplit370Bar [data-hqsplit370-group],#v377DirToggle,' +
    '#v387DensityBtn,#v388WalkBtn{flex:0 1 auto!important;' +
    'width:auto!important;max-width:100%;min-width:44px;' +
    'min-height:44px!important;white-space:normal!important;' +
    'overflow:visible!important;text-overflow:clip!important;' +
    'overflow-wrap:anywhere;box-sizing:border-box}',
  '.pill{width:auto!important;max-width:100%;height:auto;' +
    'min-height:24px;white-space:normal!important;' +
    'overflow:visible!important;text-overflow:clip!important;' +
    'overflow-wrap:anywhere;line-height:1.35;box-sizing:border-box}',
  '#sheetBody .pill{display:inline-flex;align-items:center}',
  /* —— 三、粘顶贴齐带顶衬，锚点让开实高 —— */
  '#hqsplit370Bar{top:0!important;' +
    'box-shadow:0 12px 28px rgba(2,8,18,.45),' +
    'inset 0 1px 0 rgba(245,200,107,.35)}',
  '#v365Dir{top:0!important;' +
    'box-shadow:0 10px 24px rgba(2,8,18,.40)}',
  '#cityPanel>h3,#bottom .bcard>h3{top:0!important;margin-top:0!important}',
  '#sheetBody thead th{top:0;z-index:2;' +
    'background:rgba(13,30,52,.97);' +
    'box-shadow:inset 0 -1px 0 rgba(245,200,107,.35)}',
  '#sheetBody{scroll-padding-top:var(--v382-sticky-h,156px);' +
    'scroll-padding-bottom:88px;padding-bottom:88px!important}',
  '#sheetBody>*{scroll-margin-top:var(--v382-sticky-h,156px);' +
    'scroll-margin-bottom:88px}',
  '#sheetBody>* .v388Here,#sheetBody>.v388Here{' +
    'scroll-margin-top:var(--v382-sticky-h,156px);' +
    'scroll-margin-bottom:96px}',
  '#sheetBody tr,#sheetBody li{scroll-margin-top:' +
    'var(--v382-sticky-h,156px);scroll-margin-bottom:88px}',
  '#sheetBody>*:last-child{margin-bottom:28px}',
  /* 浮钮让开底卡与加载小牌 */
  '#uiBackTop{right:16px!important;bottom:224px!important;' +
    'min-height:44px;max-width:calc(100vw - 32px);box-sizing:border-box}',
  /* —— 四、底栏收进屏内、底卡末行整行露 —— */
  '#bottom{box-sizing:border-box;max-width:100vw;' +
    'padding-left:4px!important;padding-right:4px!important;' +
    'overflow:hidden}',
  '#bottom .bcard{box-sizing:border-box;min-width:0;' +
    'max-height:100%;overflow-y:auto;overscroll-behavior:contain;' +
    'padding-bottom:40px!important;scroll-padding-bottom:40px;' +
    'scroll-padding-top:44px}',
  '#bottom .bcard>*:last-child{margin-bottom:20px}',
  '#bottom button{max-width:calc(100% - 4px);min-height:44px;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#bottom .rankRow,#bottom .todoRow{height:auto!important;' +
    'min-height:0!important;line-height:1.45}',
  /* —— 左导航窄宽全露、钮高四十四 —— */
  '#rail button,#top button,#hqsplit370Bar button,' +
    '#sheetTabs button,#mapTools button,.actBtn{' +
    'min-height:44px!important;box-sizing:border-box}',
  '#rail button{height:auto!important;white-space:normal;' +
    'overflow:visible!important;line-height:1.3}',
  '#rail button .lb,#rail button span{white-space:normal!important;' +
    'overflow:visible!important;text-overflow:clip!important;' +
    'overflow-wrap:anywhere;max-width:100%}',
  '@media (min-width:961px) and (max-width:1400px){' +
    '#rail{width:92px!important;min-width:92px!important;' +
    'padding:8px 5px 16px!important}' +
    '#rail button{font-size:11.5px;padding:5px 2px!important}' +
    '#top .tbtn,#top #immBell{width:44px!important;' +
    'min-width:44px!important;height:44px!important}}',
  /* —— 五、宽表列宽照内容，窄了卡里明滚 —— */
  '#sheetBody .miniCard{overflow-x:auto;scrollbar-gutter:stable;' +
    'overscroll-behavior:contain}',
  '#sheetBody table.pl{width:100%;min-width:640px;' +
    'table-layout:auto;border-collapse:collapse}',
  '#sheetBody table.pl td,#sheetBody table.pl th{' +
    'overflow-wrap:anywhere;white-space:normal;line-height:1.45;' +
    'vertical-align:middle}',
  '#sheetBody table.pl td.r,#sheetBody table.pl th.r{' +
    'white-space:nowrap;width:1%}',
  '#sheetBody table.pl td:first-child,#sheetBody table.pl th:first-child{' +
    'min-width:120px}',
  '@media (max-width:760px){#sheetBody table.pl{min-width:560px}}',
  /* 提醒条右上让开正文与底卡 */
  '#toast{top:70px!important;bottom:auto!important;left:auto!important;' +
    'right:min(412px,calc(100vw - 462px))!important;' +
    'width:min(430px,calc(100vw - 32px))!important;' +
    'max-width:calc(100vw - 32px)!important;box-sizing:border-box;' +
    'transform:translateY(-16px)!important;overflow-wrap:anywhere}',
  '#toast.on{transform:translateY(0)!important}',
  '#toast button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere}',
  /* 页签与区县条折行全露 */
  '#sheetTabs,#districts{display:flex;flex-wrap:wrap;gap:6px;' +
    'max-width:100%;box-sizing:border-box}',
  '#sheetTabs button,#districts button{flex:0 1 auto;width:auto;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere}',
  '#cityPanel{max-width:min(380px,calc(100vw - 140px));' +
    'box-sizing:border-box}',
  '@media (max-width:1280px){#cityPanel{' +
    'max-width:min(340px,calc(100vw - 128px))}}',
  /* —— 六、本版新卡同口径加固 —— */
  '#sheetBody [id$="389Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="389Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="389Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="389Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v389Classify(id, title) {
  try {
    if (typeof v388Classify === 'function') {
      return v388Classify(id, title);
    }
  } catch (e) {}
  try {
    if (typeof v386Classify === 'function') {
      return v386Classify(id, title);
    }
  } catch (e) {}
  return '';
}
function _v389All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v389ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _v389TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 粘顶条实高量好写进预留：逐张看卡与锚点跳过去时
 * 卡头整行露在条下，不被条盖住半截。 */
function _v389StickyH() {
  var body = _v389ById('sheetBody');
  var bar = _v389ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var h = (+bar.offsetHeight || 0) + 16;
  if (h > 16 && body.style && body.style.setProperty) {
    body.style.setProperty('--v382-sticky-h', h + 'px');
  }
  return h;
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v389NewCards() {
  var body = _v389ById('sheetBody');
  var bar = _v389ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v389All('#sheetBody [id$="389Box"]').forEach(function (card) {
    try {
      var group = v389Classify(card.id, _v389TitleOf(card));
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v389Top) {
        card.dataset.v389Top = '1';
        if (card.style) card.style.order = '-22';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function _v389Sync() {
  _v389NewCards();
  _v389StickyH();
  return 1;
}
function v389Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v389ById('v389-style');
    var cssOk = el && el.textContent === V389_CSS;
    _v389Sync();
    if (cssOk) return false;
    return v389Install();
  } catch (e) { return false; }
}
var _v389Watching = false;
function v389Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v389ById('v389-style');
    if (old) { old.textContent = V389_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v389-style';
      el.textContent = V389_CSS;
      document.head.appendChild(el);
    }
    _v389Sync();
    if (!_v389Watching && typeof setInterval === 'function') {
      _v389Watching = true;
      setInterval(v389Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui389Mount() { return v389Install(); }
v389Install();
/* ================= 深查遮挡清零结束 v3.89 ================= */
