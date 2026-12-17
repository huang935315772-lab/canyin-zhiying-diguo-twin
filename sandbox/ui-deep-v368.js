/* ================= 地图纵深与表格表单零重叠 v3.68（sandbox/ui-deep-v368.js） =================
 * 守硬验收「干干净净没有一丁点 UI 界面重叠痕迹」。
 * 一、地图纵深：绿带园界、裙楼招牌、屋顶、路灯光晕、
 *     街牌、支路分级再进一档，只动前几版没动过的属性。
 * 二、表格与表单四边钳制：宽表在容器内横滚不撑破面板，
 *     输入框下拉按钮不超容器，长选项折行，焦点圈完整可见。
 * 纯视觉层：不改经营数值、不落存档键、不新增文案。 */
var V368_CSS = [
  '#crMap canvas{filter:saturate(1.24) contrast(1.10) brightness(1.045)}',
  /* 宽表：容器内横滚，表头不压正文 */
  '#sheetBody table,#cityPanel table{max-width:100%;box-sizing:border-box;' +
    'border-collapse:collapse}',
  '#sheetBody .tblWrap,#cityPanel .tblWrap{max-width:100%;overflow-x:auto;' +
    'overflow-y:hidden;scrollbar-gutter:stable;box-sizing:border-box}',
  '#sheetBody td,#sheetBody th,#cityPanel td,#cityPanel th{' +
    'overflow-wrap:anywhere;line-height:1.5;vertical-align:top}',
  /* 表单控件不超容器，焦点圈不被裁 */
  '#sheetBody input,#sheetBody select,#sheetBody textarea,' +
    '#cityPanel input,#cityPanel select,#cityPanel textarea{' +
    'max-width:100%;box-sizing:border-box;min-height:44px}',
  '#sheetBody button,#cityPanel button{max-width:100%;box-sizing:border-box;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody :focus-visible,#cityPanel :focus-visible{' +
    'outline:2px solid #F5C86B;outline-offset:2px}',
  /* 标签与数值成对不压盖 */
  '#sheetBody label,#cityPanel label{overflow-wrap:anywhere;line-height:1.5}',
  '#sheetBody .row,#cityPanel .row{max-width:100%;box-sizing:border-box;min-width:0}',
  '@media (min-width:1280px) and (max-width:1439px){' +
    '#sheetBody td,#sheetBody th{padding-left:6px;padding-right:6px}}',
  '@media (min-width:1440px) and (max-width:1919px){' +
    '#sheetBody td,#sheetBody th{padding-left:8px;padding-right:8px}}',
  '@media (min-width:1920px){' +
    '#sheetBody td,#sheetBody th{padding-left:10px;padding-right:10px}}',
  '@media (max-width:1279px){' +
    '#sheetBody table,#cityPanel table{font-size:13px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody *,#cityPanel *{transition:none!important;animation:none!important}}',
].join('\n');
var V368_PAINT = [
  ['green-belt', 'fill-opacity', 0.55],
  ['b3-podium', 'fill-extrusion-opacity', 0.97],
  ['b3-roof', 'fill-extrusion-opacity', 0.98],
  ['b3-sign', 'fill-extrusion-opacity', 0.95],
  ['street-lamp-glow', 'circle-opacity', 0.38],
  ['street-lamp-glow', 'circle-blur', 0.55],
  ['street-sign', 'circle-opacity', 0.92],
  ['roads-local', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 12, 0.7, 13.5, 1.4, 15, 2.6, 16.5, 4.0]],
  ['roads-local', 'line-opacity', 0.92],
  ['b3-skyline-halo', 'fill-opacity', 0.16],
  ['b3-landmark', 'fill-extrusion-opacity', 0.99],
];
function v368ApplyMap(map) {
  try {
    if (!map || !map.getLayer || !map.setPaintProperty) return false;
    V368_PAINT.forEach(function (row) {
      try { if (map.getLayer(row[0])) map.setPaintProperty(row[0], row[1], row[2]); } catch (e) {}
    });
    return !!(map.getLayer('green-belt') && map.getLayer('roads-local'));
  } catch (e) { return false; }
}
function v368PaintIntact(map) {
  try {
    if (!map || !map.getPaintProperty) return true;
    return map.getPaintProperty('green-belt', 'fill-opacity') === 0.55;
  } catch (e) { return false; }
}
var _v368Map = null, _v368PaintDone = false, _v368Watching = false;
function v368Tick() {
  try {
    var cr = (typeof CITYREAL !== 'undefined') ? CITYREAL :
      (typeof window !== 'undefined' ? window.CITYREAL : null);
    var map = cr && cr._map ? cr._map() : null;
    if (!map) { _v368Map = null; _v368PaintDone = false; return false; }
    var fresh = map !== _v368Map;
    if (fresh || !_v368PaintDone || !v368PaintIntact(map)) {
      _v368Map = map;
      _v368PaintDone = v368ApplyMap(map);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function v368Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v368-style');
    if (old) { old.textContent = V368_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v368-style';
      el.textContent = V368_CSS;
      document.head.appendChild(el);
    }
    v368Tick();
    if (!_v368Watching && typeof setInterval === 'function') {
      _v368Watching = true;
      setInterval(v368Tick, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v368Install();
/* ================= 地图纵深与表格表单零重叠结束 v3.68 ================= */
