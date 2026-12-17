/* ================= 地图纵深与内部层零重叠 v3.66（sandbox/ui-deep-v366.js） =================
 * 在 v3.64（水面反光/绿化街道）与 v3.65（内部层修复/去处目录）
 * 之上再进一档，守硬验收「干干净净没有一丁点 UI 界面重叠痕迹」。
 * 一、地图纵深：楼顶冠饰与树冠更实、裙楼招牌光晕微柔、次干道
 *     与支路分级补齐、轨道交通线更清、车流人流站点随缩放长大、
 *     路牌与路灯光晕层次分开、绿地园界描边柔化。只动前几版没
 *     动过的属性（不透明度/线宽/模糊/半径/抗锯齿），不与
 *     v3.60–v3.64 的落点打架；颜色明暗仍归昼夜调色管。
 * 二、UI 内部层四边钳制：抽屉正文/右面板/底卡里的卡片、表格、
 *     长词、按钮行一律钳在容器内——卡片不超宽、锚点跳转不被
 *     去处目录压住、宽表单元格整词换行、长链接长编号不断界、
 *     按钮行自动折行、滚动条预留位置不挤内容；1280/1440/1920
 *     三档内边距与网格最小列宽成对收放。
 * 纯视觉层：不改经营数值、不落存档键、不新增文案。地图未开时
 * 静默跳过，样式照常生效。 */
var V366_CSS = [
  /* ========== 一、地图画布：通透再进一档，不压面板 ========== */
  '#crMap canvas{filter:saturate(1.20) contrast(1.08) brightness(1.035)}',

  /* ========== 二、抽屉内部层：卡片四边钳在正文内 ========== */
  '#sheetBody{scrollbar-gutter:stable}',
  /* 去处目录粘在顶部，锚点卡片跳转时留出目录高度不被压住 */
  '#sheetBody>*{scroll-margin-top:64px}',
  '#sheetBody>div,#sheetBody>section,#sheetBody>article{' +
    'max-width:100%;box-sizing:border-box;overflow-wrap:break-word}',
  '#sheetBody>div:last-child,#sheetBody>section:last-child{margin-bottom:4px}',
  '#sheetBody fieldset{min-width:0;max-width:100%;box-sizing:border-box}',
  '#sheetBody legend{max-width:100%;overflow-wrap:anywhere}',
  '#sheetBody details{max-width:100%;box-sizing:border-box}',
  '#sheetBody summary{cursor:pointer;overflow-wrap:anywhere;line-height:1.5}',
  /* 内联 flex 行自动折行，按钮组不横向撑出卡片右边缘 */
  '#sheetBody [style*="display:flex"],#cityPanel [style*="display:flex"],' +
    '#bottom [style*="display:flex"]{flex-wrap:wrap;row-gap:6px}',
  /* 长词/长编号/长链接：整段可断但不溢出，数字仍等宽对齐 */
  '#sheetBody a,#cityPanel a,#bottom a{overflow-wrap:anywhere;word-break:break-word}',
  '#sheetBody code,#sheetBody kbd{overflow-wrap:anywhere;word-break:break-all}',
  '#sheetBody pre{white-space:pre-wrap;overflow-wrap:anywhere}',
  '#sheetBody input,#sheetBody select{text-overflow:ellipsis;min-width:0}',
  '#sheetBody textarea{resize:vertical;min-width:0}',

  /* ========== 三、表格：宽表单元格换行，表头不压内容 ========== */
  '#sheetBody table,#cityPanel table,.imm-dialog table{' +
    'width:100%;border-collapse:collapse;box-sizing:border-box}',
  '#sheetBody th,#sheetBody td,#cityPanel th,#cityPanel td,' +
    '.imm-dialog th,.imm-dialog td{overflow-wrap:anywhere;word-break:break-word;' +
    'vertical-align:top;line-height:1.5}',
  '#sheetBody caption{caption-side:top;text-align:left;overflow-wrap:anywhere;' +
    'padding-bottom:6px;line-height:1.5}',
  '#sheetBody thead th{position:sticky;top:0;z-index:2}',

  /* ========== 四、按钮：长文案折行居中，不撑界不裁字 ========== */
  '#sheetBody button,.imm-dialog button{white-space:normal;text-align:center;' +
    'line-height:1.35;min-height:40px;box-sizing:border-box}',
  '#cityPanel button{white-space:normal;line-height:1.35;min-height:38px;' +
    'box-sizing:border-box}',
  '#bottom button{max-width:100%;overflow:hidden;text-overflow:ellipsis;' +
    'box-sizing:border-box}',
  '#sheetBody button:focus-visible,#cityPanel button:focus-visible,' +
    '#bottom button:focus-visible,.imm-dialog button:focus-visible{' +
    'outline:2px solid #F5C86B!important;outline-offset:2px;' +
    'box-shadow:0 0 0 5px rgba(245,200,107,.30)}',

  /* ========== 五、右面板/底卡内部层：行不撑界、滚动不挤内容 ========== */
  '#cityPanel{scrollbar-gutter:stable}',
  '#cityPanel .cpRow>*{min-width:0;overflow-wrap:anywhere}',
  '#cityPanel .cpRow>:first-child{flex:1 1 0}',
  '#bottom .bcard{scrollbar-gutter:stable}',
  '#bottom .bcard>*{min-width:0;max-width:100%;box-sizing:border-box}',
  '#bottom .todoRow>:first-child,#bottom .rankRow>:first-child{' +
    'flex:1 1 0;min-width:0}',

  /* ========== 六、三档宽度内部层：1280 收、1440 中、1920 放 ========== */
  /* 1280：正文内边距与网格最小列宽收一档，表格字号略小不横滚 */
  '@media (min-width:1280px) and (max-width:1439px){' +
    '#sheetBody{padding:14px 16px 18px}' +
    '#sheetBody .deptGrid,#sheetBody .campGrid{' +
    'grid-template-columns:repeat(auto-fit,minmax(min(216px,100%),1fr))}' +
    '#sheetBody .kpiRow{grid-template-columns:repeat(auto-fit,minmax(min(144px,100%),1fr))}' +
    '#sheetBody table{font-size:12px}' +
    '#sheetBody th,#sheetBody td{padding:6px 8px}' +
    '#cityPanel{padding:12px}}',
  /* 1440：基准档，内边距与列宽居中 */
  '@media (min-width:1440px) and (max-width:1919px){' +
    '#sheetBody{padding:16px 18px 20px}' +
    '#sheetBody th,#sheetBody td{padding:7px 9px}}',
  /* 1920：正文更舒展，卡片列宽放宽，表格行距放宽 */
  '@media (min-width:1920px){' +
    '#sheetBody{padding:20px 24px 24px}' +
    '#sheetBody .deptGrid,#sheetBody .campGrid{' +
    'grid-template-columns:repeat(auto-fit,minmax(min(264px,100%),1fr))}' +
    '#sheetBody .kpiRow{grid-template-columns:repeat(auto-fit,minmax(min(176px,100%),1fr))}' +
    '#sheetBody th,#sheetBody td{padding:8px 10px}' +
    '#cityPanel{padding:16px}}',
  /* 窄于 1280：内部层再收，按钮与表格不横向溢出 */
  '@media (max-width:1279px){' +
    '#sheetBody{padding:12px 14px 16px}' +
    '#sheetBody table{font-size:12px}' +
    '#sheetBody th,#sheetBody td{padding:6px 7px}' +
    '#sheetBody button{min-height:38px}}',

  /* ========== 七、减少动态 ========== */
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody button,#cityPanel button,#bottom button{' +
    'transition:none!important;transform:none!important}}',
].join('\n');

/* ---------- 建筑街道光影细节：只动前几版没动过的属性 ---------- */
var V366_PAINT = [
  /* 楼顶冠饰与树冠更实，高处轮廓不发虚 */
  ['crowns', 'fill-extrusion-opacity', 0.97],
  ['tree-canopy', 'fill-extrusion-opacity', 0.96],
  /* 裙楼招牌光晕微柔，像灯光落在临街立面上 */
  ['b3-sign', 'line-blur', 0.5],
  /* 平面楼体边缘抗锯齿，远看楼群边界干净 */
  ['buildings', 'fill-antialias', true],
  /* 绿地园界描边柔化并略收，园界是界不是硬线 */
  ['landuse-line', 'line-opacity', 0.88],
  ['landuse-line', 'line-blur', 0.4],
  /* 次干道路缘线宽随缩放分级，与高速/主干拉开主次 */
  ['casing-minor', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 12, 1.2, 13.5, 2.6, 15, 4.6, 16.5, 6.8]],
  /* 支路略收、车道线更清，街面层次分得开 */
  ['roads-local', 'line-opacity', 0.94],
  ['road-lane', 'line-opacity', 0.90],
  ['road-lane', 'line-blur', 0.3],
  /* 轨道交通：轨线加宽、路基描边柔化，穿城而过读得清 */
  ['transit-rail', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 12, 1.4, 14, 2.4, 16.5, 3.6]],
  ['transit-rail', 'line-opacity', 0.95],
  ['transit-casing', 'line-blur', 0.5],
  /* 车流/人流/站点随缩放长大，近看是街上的人和车不是点 */
  ['cars', 'circle-radius',
    ['interpolate', ['linear'], ['zoom'], 13.4, 2.4, 15, 3.6, 16.5, 4.8]],
  ['cars', 'circle-blur', 0.12],
  ['peds', 'circle-radius',
    ['interpolate', ['linear'], ['zoom'], 14, 1.8, 15.5, 2.8, 16.5, 3.6]],
  ['bus-stops', 'circle-radius',
    ['interpolate', ['linear'], ['zoom'], 13.6, 2.6, 15.5, 4.0, 16.5, 5.0]],
  /* 路牌随缩放长大、边缘微柔；路灯光晕略收不糊成一片 */
  ['street-sign', 'circle-radius',
    ['interpolate', ['linear'], ['zoom'], 14, 2.2, 15.5, 3.4, 16.5, 4.4]],
  ['street-sign', 'circle-blur', 0.15],
  ['street-lamp-glow', 'circle-opacity', 0.55],
  /* 机构名光晕微柔，浮在街景上不抢楼群 */
  ['labels-civic', 'text-halo-blur', 0.5],
];

function v366ApplyMap(map) {
  try {
    if (!map || !map.getLayer || !map.setPaintProperty) return false;
    V366_PAINT.forEach(function (row) {
      try { if (map.getLayer(row[0])) map.setPaintProperty(row[0], row[1], row[2]); } catch (e) {}
    });
    return !!(map.getLayer('crowns') && map.getLayer('cars'));
  } catch (e) { return false; }
}
/* 切城重建样式会丢属性：查一处落点，不在就重落，不靠猜时机 */
function v366PaintIntact(map) {
  try {
    if (!map || !map.getPaintProperty) return true;
    return map.getPaintProperty('landuse-line', 'line-opacity') === 0.88;
  } catch (e) { return false; }
}
var _v366Map = null, _v366PaintDone = false, _v366Watching = false;
function v366Tick() {
  try {
    var cr = (typeof CITYREAL !== 'undefined') ? CITYREAL :
      (typeof window !== 'undefined' ? window.CITYREAL : null);
    var map = cr && cr._map ? cr._map() : null;
    if (!map) { _v366Map = null; _v366PaintDone = false; return false; }
    var fresh = map !== _v366Map;
    if (fresh || !_v366PaintDone || !v366PaintIntact(map)) {
      _v366Map = map;
      _v366PaintDone = v366ApplyMap(map);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function v366Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v366-style');
    if (old) { old.textContent = V366_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v366-style';
      el.textContent = V366_CSS;
      document.head.appendChild(el);
    }
    v366Tick();
    if (!_v366Watching && typeof setInterval === 'function') {
      _v366Watching = true;
      setInterval(v366Tick, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v366Install();
/* ================= 地图纵深与内部层零重叠结束 v3.66 ================= */
