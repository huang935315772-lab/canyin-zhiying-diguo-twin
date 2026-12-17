/* ================= 地图纵深与总部分组零重叠 v3.70（sandbox/ui-deep-v370.js） =================
 * 一、地图纵深纯视觉层：只作用于现有地图容器（#crStage/#crMap/
 *     #center 与地图标记、控件），画布滤镜再进一档，舞台加一层
 *     柔光暗角（天光在上、地面沉在下），标记地名描边加深，
 *     让建筑、水岸、绿带、路灯光晕在明亮底图上分得开层次。
 *     柔光层不接点击，不挡拖图与点标记。
 * 二、零重叠加固：总部分组条与去处目录两条粘顶条定高叠放、
 *     不压卡（锚点卡预留粘顶高度）；抽屉与地图弹层四边钳制；
 *     1280 窄宽下右面板与底卡不横溢。
 * 纯视觉层：不改经营数值、不落存档键、不新增文案。 */
var V370_CSS = [
  /* —— 地图纵深：画布滤镜（接 v3.68 的 1.24/1.10/1.045 再进一档） —— */
  '#crMap canvas{filter:saturate(1.26) contrast(1.11) brightness(1.05)}',
  /* 舞台柔光暗角：上缘天光、下缘地面阴影、四角微沉，纵深靠光影分层 */
  '#crStage::after{content:"";position:absolute;inset:0;z-index:1;' +
    'pointer-events:none;background:' +
    'linear-gradient(180deg,rgba(255,236,190,.10) 0%,rgba(255,236,190,0) 22%,' +
    'rgba(10,24,44,0) 68%,rgba(10,24,44,.16) 100%),' +
    'radial-gradient(120% 90% at 50% 42%,rgba(0,0,0,0) 62%,rgba(8,18,36,.18) 100%)}',
  /* 主界面地图区同样的天光与内阴影，区县条与图层按钮浮在柔光之上 */
  '#center{box-shadow:inset 0 0 110px rgba(20,40,70,.20),' +
    'inset 0 46px 60px -30px rgba(255,226,170,.35)}',
  '#center::after{content:"";position:absolute;inset:0;z-index:1;' +
    'pointer-events:none;background:' +
    'linear-gradient(180deg,rgba(255,236,190,.08) 0%,rgba(255,236,190,0) 26%,' +
    'rgba(10,24,44,0) 72%,rgba(10,24,44,.12) 100%)}',
  '#districts,#mapTools{z-index:3}',
  /* 标记与地名描边：亮底图上字不糊、牌不飘 */
  '.cr-pin .lb{text-shadow:0 1px 2px rgba(4,12,26,.65);' +
    'box-shadow:0 2px 8px rgba(4,12,26,.5),inset 0 1px 0 rgba(255,243,214,.35)}',
  '.cr-place{text-shadow:0 1px 2px rgba(4,12,26,.7)}',
  '.cr-nat .nl{text-shadow:0 1px 2px rgba(4,12,26,.6)}',
  '.cr-poi{box-shadow:0 1px 4px rgba(10,24,44,.35),' +
    'inset 0 1px 0 rgba(255,255,255,.45)}',
  '.cr-station .nm{box-shadow:0 1px 4px rgba(10,24,44,.35)}',
  /* 地图控件四边钳制：署名不溢出舞台，缩放钮够大好点且不压弹层 */
  '#crStage .maplibregl-ctrl-attrib{max-width:calc(100% - 16px);' +
    'box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#crStage .maplibregl-ctrl-bottom-right{right:8px;bottom:8px;max-width:calc(100% - 16px)}',
  '#crStage .maplibregl-ctrl-group button{width:36px;height:36px}',
  /* —— 零重叠：去处目录定高单行横滚，分组条粘在其下，不压卡 —— */
  '#v365Dir{flex-wrap:nowrap!important;overflow-x:auto;overflow-y:hidden;' +
    'max-width:100%;scrollbar-width:none}',
  '#v365Dir::-webkit-scrollbar{display:none}',
  '#v365Dir button{flex:0 0 auto}',
  '#hqsplit370Bar{position:sticky;top:49px;z-index:7;display:flex;' +
    'flex-wrap:wrap;gap:6px;align-items:center;max-width:100%;' +
    'box-sizing:border-box;padding:8px 12px;margin:0 0 12px;' +
    'background:rgba(13,30,54,.94);border:1px solid rgba(245,200,107,.35);' +
    'border-radius:12px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}',
  '#hqsplit370Bar::-webkit-scrollbar{display:none}',
  '#hqsplit370Bar button{flex:0 0 auto;min-height:44px;max-width:100%;' +
    'box-sizing:border-box;white-space:nowrap}',
  '#hqsplit370Bar button:focus-visible{outline:2px solid #F5C86B;outline-offset:2px}',
  /* 锚点落点预留两条粘顶条的高度，跳过去卡头不被条压住 */
  '#sheetBody [id]{scroll-margin-top:132px}',
  /* —— 抽屉与弹层四边钳制复核 —— */
  '#sheetWrap{padding:16px;box-sizing:border-box}',
  '#sheet{max-width:min(1120px,calc(100vw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box}',
  '#crSheet{max-width:calc(100% - 20px);max-height:calc(100% - 24px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box;scrollbar-gutter:stable}',
  '#toast{max-width:calc(100vw - 32px);box-sizing:border-box}',
  '#popBox{max-width:100%;box-sizing:border-box;min-width:0}',
  /* —— 1280 窄宽：右面板与底卡不横溢 —— */
  '@media (min-width:961px) and (max-width:1280px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;box-sizing:border-box;overflow-x:hidden;min-width:0}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;box-sizing:border-box}}',
  /* 减少动态：柔光与雾层不渐变、标记不脉冲、粘顶条不平滑滚 */
  '@media (prefers-reduced-motion: reduce){' +
    '#crAtmo,#crFog,#toast{transition:none!important}' +
    '.cr-pin .bdg.queue{animation:none!important}' +
    '#v365Dir,#hqsplit370Bar,#sheetBody{scroll-behavior:auto}}',
].join('\n');
function v370Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById && document.getElementById('v370-style');
    if (el && el.textContent === V370_CSS) return false;
    return v370Install();
  } catch (e) { return false; }
}
var _v370Watching = false;
function v370Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v370-style');
    if (old) { old.textContent = V370_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v370-style';
      el.textContent = V370_CSS;
      document.head.appendChild(el);
    }
    if (!_v370Watching && typeof setInterval === 'function') {
      _v370Watching = true;
      setInterval(v370Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v370Install();
/* ================= 地图纵深与总部分组零重叠结束 v3.70 ================= */
