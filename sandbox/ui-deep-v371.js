/* ================= 地图纵深与总部拆分零重叠 v3.71（sandbox/ui-deep-v371.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v370 之后（同批新卡
 * fin371Box/store371Box 谁先谁后均可，本文件只给挂载区防溢出
 * 样式、卡没挂上时样式不生效也不报错）；同步 twin 仓库
 * sandbox/ 镜像再拼版。分组条仍由 hqsplit370Mount 挂，本文件
 * 不另挂条、只在条上补一句提示并记住上次看的那摊。
 * 一、地图纵深再进一档：画布滤镜微进，舞台与主界面地图区
 *     各加一层远景雾（上缘渐隐的浅雾带，远楼沉进雾里、近处
 *     店牌仍清楚），标记地名描边再加一圈，图钉圆点与站点牌
 *     带一层暖光晕，像傍晚街灯亮起来。雾层与光晕不接点击，
 *     不挡拖图、点标记与地图控件；不新增瓦片请求、不贴图。
 * 二、总部分组查看第二步：分组条记住上次看的那摊（只记在
 *     这一页打开期间的内存里，不落存档、刷新就从全部看起），
 *     重新打开总部页自动回到那一摊；条内加一句「这一摊先看
 *     什么」的提示，跟着正在看的那一摊换。认不出分组条或
 *     按钮时什么都不做、不藏任何卡。
 * 三、零重叠加固：新卡 fin371Box/store371Box 挂载区防溢出
 *     （宽表在卡内横滚、长词断行、按钮不超容器），抽屉与
 *     地图弹层四边钳制复核，1280 窄宽不横溢。
 * 纯视觉/查看层：不改经营数值、不落存档键。 */
var V371_CSS = [
  /* —— 地图纵深：画布滤镜（接 v3.70 的 1.26/1.11/1.05 再进一档） —— */
  '#crMap canvas{filter:saturate(1.28) contrast(1.12) brightness(1.05)}',
  /* 远景雾层：上缘浅雾渐隐，远处楼群沉下去、近处街面仍透亮 */
  '#crStage::before{content:"";position:absolute;inset:0;z-index:1;' +
    'pointer-events:none;background:' +
    'linear-gradient(180deg,rgba(226,238,248,.34) 0%,rgba(226,238,248,.14) 18%,' +
    'rgba(226,238,248,0) 38%),' +
    'linear-gradient(90deg,rgba(190,216,196,.10) 0%,rgba(190,216,196,0) 16%,' +
    'rgba(168,200,224,.10) 84%,rgba(168,200,224,.16) 100%)}',
  '#center::before{content:"";position:absolute;inset:0;z-index:1;' +
    'pointer-events:none;background:' +
    'linear-gradient(180deg,rgba(226,238,248,.26) 0%,rgba(226,238,248,.10) 16%,' +
    'rgba(226,238,248,0) 34%)}',
  /* 区县条与图层按钮浮在雾层之上，雾不压控件 */
  '#districts,#mapTools{z-index:3}',
  /* 地名描边再加一圈：亮底图、绿带与水岸边上字都站得住 */
  '.cr-pin .lb{text-shadow:0 1px 2px rgba(4,12,26,.7),0 0 6px rgba(4,12,26,.45);' +
    'box-shadow:0 3px 10px rgba(4,12,26,.52),inset 0 1px 0 rgba(255,243,214,.4)}',
  '.cr-place{text-shadow:0 1px 2px rgba(4,12,26,.75),0 0 5px rgba(4,12,26,.5)}',
  '.cr-nat .nl{text-shadow:0 1px 2px rgba(4,12,26,.65),0 0 5px rgba(4,12,26,.45)}',
  /* 路灯光晕：图钉圆点与站点牌一层暖晕，傍晚街面有灯火气 */
  '.cr-pin .dot{box-shadow:0 0 0 3px rgba(245,200,107,.42),' +
    '0 0 14px 4px rgba(255,196,96,.45),0 6px 14px rgba(6,18,34,.55)}',
  '.cr-poi{box-shadow:0 1px 4px rgba(10,24,44,.38),0 0 8px rgba(255,214,140,.35),' +
    'inset 0 1px 0 rgba(255,255,255,.5)}',
  '.cr-station .nm{box-shadow:0 1px 4px rgba(10,24,44,.38),' +
    '0 0 9px rgba(140,190,235,.4)}',
  /* 地图控件四边钳制复核：署名与缩放钮不溢出舞台 */
  '#crStage .maplibregl-ctrl-attrib{max-width:calc(100% - 16px);' +
    'box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#crStage .maplibregl-ctrl-bottom-right{right:8px;bottom:8px;max-width:calc(100% - 16px)}',
  '#crStage .maplibregl-ctrl-group button{width:36px;height:36px}',
  /* —— 总部分组提示行：占满条内一行，长句换行不横溢 —— */
  '#v371HqHint{flex:1 1 100%;max-width:100%;box-sizing:border-box;' +
    'font-size:12.5px;line-height:1.6;color:#E8C87E;overflow-wrap:anywhere}',
  /* —— 新卡挂载区防溢出：宽表卡内横滚、长词断行、按钮不超容器 —— */
  '#fin371Box,#store371Box{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden;overflow-wrap:anywhere}',
  '#fin371Box table,#store371Box table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#fin371Box td,#fin371Box th,#store371Box td,#store371Box th{' +
    'overflow-wrap:anywhere}',
  '#fin371Box button,#store371Box button{max-width:100%;min-height:44px;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#fin371Box input,#fin371Box select,#store371Box input,#store371Box select{' +
    'max-width:100%;box-sizing:border-box;min-width:0}',
  '#fin371Box img,#fin371Box svg,#store371Box img,#store371Box svg{' +
    'max-width:100%;height:auto}',
  /* —— 抽屉与弹层四边钳制复核 —— */
  '#sheetWrap{padding:16px;box-sizing:border-box}',
  '#sheet{max-width:min(1120px,calc(100vw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box}',
  '#sheetBody{max-width:100%;min-width:0;box-sizing:border-box}',
  '#crSheet{max-width:calc(100% - 20px);max-height:calc(100% - 24px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box;scrollbar-gutter:stable}',
  '#toast{max-width:calc(100vw - 32px);box-sizing:border-box;overflow-wrap:anywhere}',
  '#popBox{max-width:100%;box-sizing:border-box;min-width:0;overflow-wrap:anywhere}',
  /* —— 1280 窄宽：右面板、底卡与新卡不横溢 —— */
  '@media (min-width:961px) and (max-width:1280px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;box-sizing:border-box;overflow-x:hidden;min-width:0}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;box-sizing:border-box}' +
    '#fin371Box,#store371Box{max-width:100%;min-width:0}}',
  /* 减少动态：雾层不渐变、提示行不平滑滚 */
  '@media (prefers-reduced-motion: reduce){' +
    '#crAtmo,#crFog,#toast{transition:none!important}' +
    '.cr-pin .bdg.queue{animation:none!important}' +
    '#hqsplit370Bar,#sheetBody{scroll-behavior:auto}}',
].join('\n');
/* 每一摊先看什么：只说游戏世界里的事，跟着正在看的那摊换 */
var V371_HQ_HINTS = {
  all: '这一摊先看什么：先扫一眼哪一摊事多、哪张卡上有要紧事，再点那一摊细看。',
  ops: '这一摊先看什么：先看今天哪家店排队、出餐慢，再看库存和设备有没有拖后腿。',
  fin: '这一摊先看什么：先看手头现金够不够周转，再看这个月要交的税和到期的账。',
  reg: '这一摊先看什么：先看有没有待整改、待复查的，再看抽检和投诉走到哪一步。',
  people: '这一摊先看什么：先看哪家店缺人、谁的班排不开，再看新招的人到岗没有。',
  life: '这一摊先看什么：先看街坊这周爱吃什么、常来不常来，再看家里人过得怎么样。',
};
/* 上次看的那一摊：只记在这一页打开期间，不落存档 */
var _v371HqLast = 'all';
function v371HqHintText(group) {
  return V371_HQ_HINTS[group] || V371_HQ_HINTS.all;
}
function v371HqRemembered() { return _v371HqLast; }
function _v371HqCurrent(bar) {
  try {
    if (!bar || !bar.querySelector) return '';
    var on = bar.querySelector('[data-hqsplit370-group][aria-pressed="true"]');
    if (on && on.getAttribute) {
      return on.getAttribute('data-hqsplit370-group') || '';
    }
  } catch (e) {}
  return '';
}
/* 提示行摆进分组条里面（不另占总部页一张卡的位置，
 * 免得按钮上的张数对不上）；条内重画后由巡检补回。 */
function _v371HqHintSync(bar, group) {
  try {
    if (!bar || typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var hint = bar.querySelector ? bar.querySelector('#v371HqHint') : null;
    if (!hint) {
      hint = document.createElement('div');
      hint.id = 'v371HqHint';
      if (bar.appendChild) bar.appendChild(hint);
      else return false;
    }
    var txt = v371HqHintText(group);
    if (hint.textContent !== txt) hint.textContent = txt;
    return true;
  } catch (e) { return false; }
}
/* 分组条守卫：认不出条或按钮就什么都不做、不藏卡。
 * 新摆出的条（重新打开总部页）先回到上次看的那一摊；
 * 点哪一摊就记哪一摊，提示跟着换。 */
function v371HqWatch() {
  try {
    if (typeof document === 'undefined' || !document.getElementById) return false;
    var bar = document.getElementById('hqsplit370Bar');
    if (!bar || !bar.querySelectorAll) return false;
    var btns = bar.querySelectorAll('[data-hqsplit370-group]');
    if (!btns || !btns.length) return false;
    if (!bar._v371Armed) {
      bar._v371Armed = true;
      if (bar.addEventListener) {
        bar.addEventListener('click', function (ev) {
          try {
            var t = ev && ev.target;
            var g = t && t.getAttribute
              ? t.getAttribute('data-hqsplit370-group') : '';
            if (g && V371_HQ_HINTS[g]) _v371HqLast = g;
            _v371HqHintSync(bar, _v371HqCurrent(bar) || _v371HqLast);
          } catch (e) {}
        });
      }
      /* 重新打开总部页：条是新摆的、还停在全部，就回到上次那摊 */
      if (_v371HqLast !== 'all' && _v371HqCurrent(bar) === 'all') {
        for (var i = 0; i < btns.length; i++) {
          if (btns[i].getAttribute &&
              btns[i].getAttribute('data-hqsplit370-group') === _v371HqLast &&
              btns[i].click) {
            btns[i].click();
            break;
          }
        }
      }
    }
    return _v371HqHintSync(bar, _v371HqCurrent(bar) || _v371HqLast);
  } catch (e) { return false; }
}
function v371Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById && document.getElementById('v371-style');
    var cssOk = el && el.textContent === V371_CSS;
    v371HqWatch();
    if (cssOk) return false;
    return v371Install();
  } catch (e) { return false; }
}
var _v371Watching = false;
function v371Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v371-style');
    if (old) { old.textContent = V371_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v371-style';
      el.textContent = V371_CSS;
      document.head.appendChild(el);
    }
    v371HqWatch();
    if (!_v371Watching && typeof setInterval === 'function') {
      _v371Watching = true;
      setInterval(v371Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v371Install();
/* ================= 地图纵深与总部拆分零重叠结束 v3.71 ================= */
