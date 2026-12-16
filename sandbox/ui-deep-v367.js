/* ================= 地图纵深与弹层零重叠 v3.67（sandbox/ui-deep-v367.js） =================
 * 在 v3.66 内部层四边钳制之上再进一档，守硬验收
 * 「干干净净没有一丁点 UI 界面重叠痕迹」。
 * 一、地图纵深：车流人流站点边缘更实、路灯光点收紧、
 *     水岸线与水面反光层次分开、次干道线宽分级、楼影
 *     压实、地名在街景上更稳。只动前几版没动过的属性，
 *     不与 v3.60–v3.66 落点打架；明暗仍归昼夜调色。
 * 二、弹层与浮层四边钳制：对话框、提示条、抽屉里的
 *     图片与图示一律钳在视口与容器内，长标题折行不裁，
 *     弹层正文自己滚动不撑出屏幕；三档宽度成对收放。
 * 纯视觉层：不改经营数值、不落存档键、不新增文案。
 * 地图未开时静默跳过，样式照常生效。 */
var V367_CSS = [
  /* ========== 一、地图画布：通透再进一档，不压面板 ========== */
  '#crMap canvas{filter:saturate(1.22) contrast(1.09) brightness(1.04)}',

  /* ========== 二、弹层：钳进视口，正文自己滚动 ========== */
  '.imm-dialog{max-width:min(920px,calc(100vw - 32px));' +
    'max-height:calc(100vh - 32px);box-sizing:border-box;' +
    'overflow:hidden;display:flex;flex-direction:column}',
  '.imm-dialog>*{min-width:0;max-width:100%;box-sizing:border-box}',
  '.imm-dialog .imm-body,.imm-dialog .dlg-body{' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable;' +
    'overflow-wrap:break-word}',
  '.imm-dialog h1,.imm-dialog h2,.imm-dialog h3{' +
    'overflow-wrap:anywhere;line-height:1.4}',
  /* 提示条与浮层不超视口，长句折行不裁尾 */
  '#toast,#tipBar,.floatTip{max-width:min(560px,calc(100vw - 32px));' +
    'box-sizing:border-box;overflow-wrap:anywhere;line-height:1.5}',
  /* 抽屉与面板里的图片图示钳在容器内，不撑宽不压字 */
  '#sheetBody img,#cityPanel img,#bottom img,.imm-dialog img{' +
    'max-width:100%;height:auto;box-sizing:border-box}',
  '#sheetBody svg,#cityPanel svg,.imm-dialog svg{' +
    'max-width:100%;box-sizing:border-box}',
  '#sheetBody canvas,#cityPanel canvas,.imm-dialog canvas{' +
    'max-width:100%;box-sizing:border-box}',
  /* 进度条与分隔线不超容器 */
  '#sheetBody progress,#cityPanel progress{width:100%;max-width:100%}',
  '#sheetBody hr,#cityPanel hr{max-width:100%;box-sizing:border-box}',
  /* 列表缩进收在容器内，长条目折行 */
  '#sheetBody ul,#sheetBody ol,#cityPanel ul,#cityPanel ol{' +
    'max-width:100%;box-sizing:border-box;overflow-wrap:break-word}',
  '#sheetBody li,#cityPanel li{overflow-wrap:anywhere;line-height:1.55}',
  /* 引用与小字说明不溢出 */
  '#sheetBody blockquote,#cityPanel blockquote{' +
    'max-width:100%;box-sizing:border-box;overflow-wrap:break-word}',
  '#sheetBody small,#cityPanel small{overflow-wrap:anywhere;line-height:1.5}',
  /* 选中文字金底深字，读得清 */
  '#sheetBody ::selection,#cityPanel ::selection{background:#F5C86B;color:#17352B}',

  /* ========== 三、三档宽度弹层：1280 收、1440 中、1920 放 ========== */
  '@media (min-width:1280px) and (max-width:1439px){' +
    '.imm-dialog{max-width:min(840px,calc(100vw - 28px))}' +
    '#toast,#tipBar,.floatTip{max-width:min(500px,calc(100vw - 28px))}}',
  '@media (min-width:1440px) and (max-width:1919px){' +
    '.imm-dialog{max-width:min(920px,calc(100vw - 32px))}}',
  '@media (min-width:1920px){' +
    '.imm-dialog{max-width:min(1040px,calc(100vw - 48px))}' +
    '#toast,#tipBar,.floatTip{max-width:min(620px,calc(100vw - 48px))}}',
  '@media (max-width:1279px){' +
    '.imm-dialog{max-width:calc(100vw - 20px);max-height:calc(100vh - 20px)}' +
    '#toast,#tipBar,.floatTip{max-width:calc(100vw - 20px)}}',

  /* ========== 四、减少动态 ========== */
  '@media (prefers-reduced-motion: reduce){' +
    '.imm-dialog,#toast,#tipBar,.floatTip{' +
    'transition:none!important;animation:none!important}}',
].join('\n');

/* ---------- 街道水岸光影细节：只动前几版没动过的属性 ---------- */
var V367_PAINT = [
  /* 车流人流站点边缘更实，近看是街上的人和车 */
  ['cars', 'circle-opacity', 0.96],
  ['peds', 'circle-opacity', 0.95],
  ['peds', 'circle-blur', 0.10],
  ['bus-stops', 'circle-opacity', 0.96],
  ['bus-stops', 'circle-blur', 0.08],
  /* 路灯光点收紧，灯是一盏一盏的不是一片雾 */
  ['street-lamp', 'circle-opacity', 0.92],
  ['street-lamp', 'circle-blur', 0.10],
  /* 行道树更实，树冠下有街面层次 */
  ['trees', 'circle-opacity', 0.94],
  /* 水岸线与水面反光分开，江面有光、岸线有界 */
  ['water-line', 'line-opacity', 0.82],
  ['water-shine', 'line-opacity', 0.62],
  /* 次干道线宽随缩放分级，主次读得清 */
  ['roads-minor', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 12, 1.0, 13.5, 2.0, 15, 3.6, 16.5, 5.4]],
  /* 道路描边微柔，路缘不发硬 */
  ['casing-major', 'line-blur', 0.35],
  ['casing-highway', 'line-blur', 0.4],
  ['casing-minor', 'line-blur', 0.3],
  /* 楼影压实，楼是落在地上的 */
  ['b3-shadow', 'fill-opacity', 0.30],
  /* 地名在街景上更稳，不飘不抢 */
  ['labels-places', 'text-opacity', 0.96],
  ['labels-roads', 'text-opacity', 0.94],
  ['labels-pois', 'text-opacity', 0.95],
  ['labels-water', 'text-opacity', 0.92],
  ['labels-civic', 'text-opacity', 0.96],
];

function v367ApplyMap(map) {
  try {
    if (!map || !map.getLayer || !map.setPaintProperty) return false;
    V367_PAINT.forEach(function (row) {
      try { if (map.getLayer(row[0])) map.setPaintProperty(row[0], row[1], row[2]); } catch (e) {}
    });
    return !!(map.getLayer('cars') && map.getLayer('water-line'));
  } catch (e) { return false; }
}
/* 切城重建样式会丢属性：查一处落点，不在就重落 */
function v367PaintIntact(map) {
  try {
    if (!map || !map.getPaintProperty) return true;
    return map.getPaintProperty('water-line', 'line-opacity') === 0.82;
  } catch (e) { return false; }
}
var _v367Map = null, _v367PaintDone = false, _v367Watching = false;
function v367Tick() {
  try {
    var cr = (typeof CITYREAL !== 'undefined') ? CITYREAL :
      (typeof window !== 'undefined' ? window.CITYREAL : null);
    var map = cr && cr._map ? cr._map() : null;
    if (!map) { _v367Map = null; _v367PaintDone = false; return false; }
    var fresh = map !== _v367Map;
    if (fresh || !_v367PaintDone || !v367PaintIntact(map)) {
      _v367Map = map;
      _v367PaintDone = v367ApplyMap(map);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function v367Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v367-style');
    if (old) { old.textContent = V367_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v367-style';
      el.textContent = V367_CSS;
      document.head.appendChild(el);
    }
    v367Tick();
    if (!_v367Watching && typeof setInterval === 'function') {
      _v367Watching = true;
      setInterval(v367Tick, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v367Install();
/* ================= 地图纵深与弹层零重叠结束 v3.67 ================= */
