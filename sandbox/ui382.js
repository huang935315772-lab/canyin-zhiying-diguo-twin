/* ================= 总部粘性条瘦身与零重叠 v3.82（sandbox/ui382.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v381.js 之后（新块
 * start 标记即本文件首行，须同步把 ui-deep-v381.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v382Install()），也可显式调
 * ui382Mount()，重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、总部粘性条瘦身：摊位钮、提示行、急事行行距与
 *     内边距压紧，锚点预留按粘性条实高走，不再一律
 *     空留一大截；窄宽时摊位钮折行全露，不重叠不裁切。
 * 二、地图详细版守卫：只读看立体建筑开没开、按钮字
 *     对不对、地图底色是不是一片白；只对齐按钮字，
 *     不替玩家开关、不动任何经营数值。底色垫城市地皮
 *     色，道路河流绿地地名没摆齐前也不白屏。
 * 三、本版新卡（382Box）零重叠加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var V382_CSS = [
  /* —— 二、地图详细版：底垫地皮色，不一片白 —— */
  '#crFull,#crStage,#crMap{background:#C7C0A6!important}',
  '#crMap canvas{background:#C7C0A6}',
  '#crWxCanvas{background:transparent!important}', /* v4.13 天气画布在地图上层，垫地皮色会把整张地图盖成淡黄 */
  '#crAtmo{opacity:.18!important}',
  '#crFog{max-height:100%}',
  '#mapTools button[data-ml="d3"]{min-width:92px;min-height:44px;' +
    'white-space:nowrap;box-sizing:border-box}',
  /* —— 一、粘性条瘦身：压行距与内边距，内容全露 —— */
  '#hqsplit370Bar{max-height:168px;overflow-y:auto;overflow-x:hidden;' +
    'position:sticky;top:-10px;z-index:9;max-width:100%;' +
    'box-sizing:border-box;padding:6px 8px!important;' +
    'line-height:1.3;font-size:12.5px}',
  '#hqsplit370Bar.v377Open{max-height:min(72dvh,680px);' +
    'overflow-y:auto!important;overflow-x:hidden!important;' +
    'scrollbar-width:thin}',
  '#hqsplit370Bar>div:first-child{display:flex;flex-wrap:wrap!important;' +
    'overflow-x:visible!important;overflow-y:visible!important;' +
    'gap:5px!important;row-gap:5px!important;' +
    'align-content:flex-start;max-width:100%;box-sizing:border-box}',
  '#hqsplit370Bar [data-hqsplit370-group],#v377DirToggle{' +
    'flex:1 1 112px!important;min-width:0;min-height:44px;' +
    'white-space:normal!important;overflow-wrap:anywhere;' +
    'text-align:center;box-sizing:border-box;' +
    'padding:4px 7px!important;line-height:1.25!important;' +
    'font-size:12.5px!important}',
  '#v371HqHint{display:block!important;flex:1 1 100%;' +
    'max-width:100%;min-width:0;box-sizing:border-box;' +
    'line-height:1.35!important;padding:0 2px!important;' +
    'font-size:12px;overflow-wrap:anywhere}',
  /* 急事行（379/380/381 及以后同名行）常驻且压紧 */
  '#hqsplit370Bar:not(.v377Open) [id^="hqsplit3"][id$="Row"]{' +
    'display:flex!important;flex-wrap:wrap;gap:5px;' +
    'align-items:center}',
  '#hqsplit370Bar [id^="hqsplit3"][id$="Row"]{margin-top:5px!important;' +
    'padding:5px 7px!important;max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere;line-height:1.35}',
  '#hqsplit370Bar [id^="hqsplit3"][id$="Row"]>*{min-width:0;' +
    'max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}',
  '#hqsplit370Bar [id^="hqsplit3"][id$="Row"] button{' +
    'flex:1 1 128px;min-height:44px!important;' +
    'padding:4px 10px!important;line-height:1.3;' +
    'white-space:normal;box-sizing:border-box}',
  '#hqsplit370Bar [id^="hqsplit3"][id$="Status"]{flex:1 1 100%;' +
    'line-height:1.35;overflow-wrap:anywhere}',
  /* 锚点预留按粘性条实高（JS 量好写进变量），不空留 */
  '#sheetBody{scroll-padding-top:var(--v382-sticky-h,156px);' +
    'scroll-padding-bottom:56px;overflow-x:hidden;' +
    'padding-bottom:56px!important}',
  '#sheetBody>*{scroll-margin-top:var(--v382-sticky-h,156px);' +
    'scroll-margin-bottom:56px;max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  /* 功能页信息不被挡：卡片表格行全露、弹层钳在屏内 */
  '#sheetBody .card,#sheetBody [class*="Card"]{max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-wrap:anywhere}',
  '#sheetBody table{max-width:100%}',
  '#sheetBody td,#sheetBody th{overflow-wrap:anywhere;' +
    'white-space:normal}',
  '#sheet{max-height:calc(100dvh - 12px)!important;' +
    'max-width:calc(100vw - 12px)!important;box-sizing:border-box}',
  '.modal,.drawer,.popover,[role="dialog"]{' +
    'max-height:calc(100dvh - 16px);max-width:calc(100vw - 16px);' +
    'overflow:auto;box-sizing:border-box}',
  /* 粘性条再瘦身：封顶内滚，不盖住下面信息 */
  '#hqsplit370Bar{max-height:168px;overflow-y:auto;' +
    'scrollbar-gutter:stable}',
  '#sheetBody [class*="chip"],#sheetBody [class*="Chip"]{' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere}',
  '#bottom .kpi3 .l,#bottom .card *{overflow-wrap:anywhere}',
  '#rail{overflow-y:auto;scrollbar-gutter:stable;' +
    'padding-bottom:24px!important;max-height:calc(100dvh - 210px)}',
  /* 审计真遮挡修复：双区县条去重、步进钮不互叠、底卡可滚 */
  '#crDistSw{display:none!important}',
  '.uiStepBtn{position:static!important;display:inline-flex!important}',
  '#bottom .bcard{overflow-y:auto!important;' +
    'scrollbar-gutter:stable}',
  '@media (min-width:1600px){#oppCard{max-height:42dvh;' +
    'overflow-y:auto}}',
  /* —— 窄宽折行：摊位钮三列、再窄两列，全露不裁 —— */
  '@media (min-width:961px) and (max-width:1280px){' +
    '#hqsplit370Bar [data-hqsplit370-group],#v377DirToggle{' +
    'flex:1 1 104px!important}}',
  '@media (max-width:960px){' +
    '#hqsplit370Bar{top:-8px;padding:6px!important}' +
    '#hqsplit370Bar [data-hqsplit370-group],#v377DirToggle{' +
    'flex:1 1 calc(33.333% - 5px)!important}' +
    '#hqsplit370Bar [id^="hqsplit3"][id$="Row"] button{' +
    'flex:1 1 140px}' +
    '#sheetBody{--v382-sticky-h:188px}}',
  '@media (max-width:640px){' +
    '#hqsplit370Bar [data-hqsplit370-group],#v377DirToggle{' +
    'flex:1 1 calc(50% - 4px)!important;font-size:12px!important}' +
    '#hqsplit370Bar [id^="hqsplit3"][id$="Row"] button{' +
    'flex:1 1 calc(50% - 4px);min-height:44px!important}' +
    '#v371HqHint{font-size:11.5px}' +
    '#sheetBody{--v382-sticky-h:224px}}',
  '@media (max-width:400px){' +
    '#hqsplit370Bar{padding:5px!important;font-size:12px}' +
    '#hqsplit370Bar [data-hqsplit370-group],#v377DirToggle{' +
    'padding:4px 5px!important;font-size:11.5px!important}' +
    '#hqsplit370Bar [id^="hqsplit3"][id$="Row"] button{' +
    'flex:1 1 100%}}',
  /* —— 三、本版新卡零重叠加固 —— */
  '#sheetBody [id$="382Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="382Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="382Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="382Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="382Box"] td,#sheetBody [id$="382Box"] th{' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="382Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="382Box"] input,#sheetBody [id$="382Box"] select,' +
    '#sheetBody [id$="382Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="382Box"] img,#sheetBody [id$="382Box"] svg,' +
    '#sheetBody [id$="382Box"] canvas,#sheetBody [id$="382Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="382Box"] pre,#sheetBody [id$="382Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#sheetBody [id$="382Box"] button{flex:1 1 calc(50% - 4px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#hqsplit370Bar{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v382Classify(id, title) {
  try {
    if (typeof v381Classify === 'function') {
      return v381Classify(id, title);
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
/* 锚点预留：粘性条实高加一口气；条展开内滚时封顶，
 * 量不到时按上一版瘦身后的常高兜底。纯摆法，不碰数值。 */
function v382StickyPad(height, open) {
  var h = Math.round(+height || 0);
  if (h <= 0) return 156;
  var pad = h + 10;
  if (pad < 96) pad = 96;
  var cap = open ? 248 : 320;
  if (pad > cap) pad = cap;
  return pad;
}
/* 地图详细版只读判定：立体建筑开没开、按钮字对不对、
 * 底色是不是一片白。只判定，不开关、不改任何数。 */
function v382MapStatus(input) {
  var o = input || {};
  var known = typeof o.d3 === 'boolean';
  var on = known ? o.d3 : null;
  var label = on == null ? '' : (on ? '立体建筑：开' : '立体建筑：关');
  var bg = String(o.background == null ? '' : o.background)
    .trim().toLowerCase().replace(/\s+/g, '');
  var white = bg === '' || bg === 'transparent' || bg === '#fff' ||
    bg === '#ffffff' || bg === 'white' ||
    bg === 'rgb(255,255,255)' || bg === 'rgba(255,255,255,1)' ||
    bg === 'rgba(0,0,0,0)';
  return {
    known: known,
    d3On: on,
    label: label,
    labelOk: !!label && String(o.buttonText || '').trim() === label,
    groundOk: !white,
    detailed: on === true && !white,
    note: on === true
      ? '立体建筑开着，道路河流绿地地名都摆着'
      : (on === false
        ? '立体建筑关着，平面图上道路河流绿地地名仍摆着'
        : '地图正在摆，道路河流绿地地名随后就到'),
  };
}
function _v382All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v382ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
/* 地图守卫（只读）：看真状态，对齐按钮字与底色垫层，
 * 不替玩家开关立体建筑，不动经营数值。 */
function _v382MapGuard() {
  var btn = null;
  _v382All('#mapTools button[data-ml="d3"]').forEach(function (b) {
    btn = b;
  });
  var d3;
  try {
    if (typeof CITYREAL !== 'undefined' && CITYREAL &&
        typeof CITYREAL.state === 'function') {
      var st = CITYREAL.state();
      if (st && typeof st.d3 === 'boolean') d3 = st.d3;
    }
  } catch (e) {}
  var bg = '';
  try {
    var mapEl = _v382ById('crMap') || _v382ById('crStage') ||
      _v382ById('crFull');
    if (mapEl && typeof getComputedStyle === 'function') {
      bg = getComputedStyle(mapEl).backgroundColor || '';
    }
    if (mapEl && mapEl.style && !bg) bg = mapEl.style.background || '';
    /* 本版样式已给容器垫地皮色，量不到底色也按垫好算 */
    if (!bg) bg = '#C7C0A6';
  } catch (e) { bg = '#C7C0A6'; }
  var status = v382MapStatus({
    d3: d3,
    buttonText: btn ? btn.textContent : '',
    background: bg,
  });
  if (btn && status.known) {
    try {
      if (btn.textContent !== status.label) {
        btn.textContent = status.label;
      }
      if (btn.classList && btn.classList.toggle) {
        btn.classList.toggle('on', status.d3On);
      }
      if (btn.setAttribute) {
        btn.setAttribute('aria-pressed',
          status.d3On ? 'true' : 'false');
        btn.setAttribute('title', status.d3On
          ? '立体建筑开着，点一下回平面城市图'
          : '立体建筑关着，点一下看立体楼群');
      }
      if (btn.dataset) {
        btn.dataset.v382Map = status.detailed ? 'detailed' : 'plain';
      }
    } catch (e) {}
  }
  return status;
}
/* 粘性条实高量好写进变量，卡头不被盖也不空留一大截。 */
var _v382LastPad = 0;
function _v382StickyMeasure() {
  var bar = _v382ById('hqsplit370Bar');
  var body = _v382ById('sheetBody');
  if (!bar || !body) return 0;
  var open = !!(bar.classList && bar.classList.contains &&
    bar.classList.contains('v377Open'));
  var pad = v382StickyPad(bar.offsetHeight, open);
  if (pad !== _v382LastPad) {
    _v382LastPad = pad;
    try {
      if (body.style && body.style.setProperty) {
        body.style.setProperty('--v382-sticky-h', pad + 'px');
      }
    } catch (e) {}
  }
  return pad;
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v382NewCards() {
  var body = _v382ById('sheetBody');
  var bar = _v382ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v382All('#sheetBody [id$="382Box"]').forEach(function (card) {
    try {
      var title = '';
      if (card.querySelector) {
        var h = card.querySelector('h4');
        if (h && h.textContent) title = String(h.textContent).trim();
      }
      var group = v382Classify(card.id, title);
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v382Top) {
        card.dataset.v382Top = '1';
        if (card.style) card.style.order = '-15';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function v382Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v382ById('v382-style');
    var cssOk = el && el.textContent === V382_CSS;
    _v382MapGuard();
    _v382StickyMeasure();
    _v382NewCards();
    if (cssOk) return false;
    return v382Install();
  } catch (e) { return false; }
}
var _v382Watching = false;
function v382Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v382ById('v382-style');
    if (old) { old.textContent = V382_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v382-style';
      el.textContent = V382_CSS;
      document.head.appendChild(el);
    }
    _v382MapGuard();
    _v382StickyMeasure();
    _v382NewCards();
    if (!_v382Watching && typeof setInterval === 'function') {
      _v382Watching = true;
      setInterval(v382Guard, 1500);
      try {
        if (typeof addEventListener === 'function') {
          addEventListener('resize', _v382StickyMeasure);
        }
      } catch (e) {}
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui382Mount() { return v382Install(); }
v382Install();
/* ================= 总部粘性条瘦身与零重叠结束 v3.82 ================= */
