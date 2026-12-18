/* CityReal: real city map (MapLibre GL + Protomaps PMTiles, OSM data) with game overlays.
   v3.81 深查修复：主界面地图中心不再黑成一个洞——样式加 background 地皮层、
   容器先垫地皮色（瓦片未到也看得见地皮，不露深色壳底），初始天空雾效压薄，
   立体关时平面层（水系/道路/地名/足迹）落层明说可见；立体开关默认开（v3.81 还原）。
   v3.81 地图还原（用户圈图定「还原成这样的吧，现在这个地图一片白」，
   撤销 v3.80 平面化）：建筑挤出/3D 建筑层默认开、开局倾斜鸟瞰详细城市图
   （建筑/道路/河流/绿地/地名/地铁/门店图钉层次丰富，足迹色恢复）；
   「立体建筑」开关默认开、文案带开/关状态，玩家可主动关回平面。
   v3.59 地图第一步（用户 2026-12-16 23:56 批评 + 12-17 参考图定风格）：平面导航图升级为
   有真实空间纵深的城市 3D 场景——默认倾斜鸟瞰（广州 zoom15.15/pitch65/bearing-18，珠江前景塔群中景）、
   分类型立面窗格（城中村密窗/住宅阳台横带/商业底商招牌/写字楼幕墙）、屋顶女儿墙与
   更实的阴影、更密绿化与可见车流人流路灯；保留广州珠江/路网/建筑密度/商业区真实地理，
   明亮自然光不暗沉不发白，不贴参考图冒充。Three.js/Blender GLB 为后续步，本步不换引擎。
   v2.92 地图渲染向照片级 3D 鸟瞰靠拢（建模组+美术组）：冷灰白建筑+蓝灰玻璃、灰沥青白标线、
   深饱和绿化、钢蓝江水、柔和光影与通透雾效（inZOI 云族裔画风），默认鸟瞰相机，街区体量加密。
   Day/night styles, traffic flow on real roads, weather, store/rival/candidate pins. */
(function () {
  // GAME/SIM 是顶层 const，不在 window 上，必须裸读（v2.35.1 修复：此前 G()
  // 读法恒为空，客流/订单联动一直在走回退值）
  const G = () => (typeof GAME !== 'undefined' ? GAME : null);
  const S = () => (typeof SIM !== 'undefined' ? SIM : null);
  const style = document.createElement('style');
  style.textContent = `
  #crFull{position:fixed;inset:0;z-index:510;background:#C7C0A6;display:none;flex-direction:column}
  #crFull.on{display:flex}
  #crBar{display:flex;align-items:center;gap:8px;padding:10px 12px;color:#EDEAE0;background:linear-gradient(180deg,#1B2129,#12161C);flex-wrap:wrap}
  #crBar button{background:#E8890C;color:#fff;border:none;border-radius:9px;padding:7px 12px;font-weight:800}
  #crWx{background:#232B35!important;color:#EDEAE0!important;border:1px solid #3A4552!important}
  #crClock{font-size:12px;color:#F3C26B;font-weight:700}
  #crLayers{display:flex;gap:6px;padding:8px 12px;background:#141A21;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
  #crSeason{white-space:nowrap}
  #crCitySw button,#crDistSw button{border:1px solid #3A4552;background:#1B232D;color:#9AA3AD;border-radius:999px;padding:4px 13px;font-size:11px;font-weight:700}
  #crCitySw button.on,#crDistSw button.on{background:#F3C26B;border-color:#F3C26B;color:#23180A}
  #crDistSw{display:none;gap:6px;padding:6px 12px 0;background:#141A21;overflow-x:auto;scrollbar-width:none}
  #crDistSw::-webkit-scrollbar{display:none}
  #crDistSw button{flex:0 0 auto;padding:3px 11px;font-size:10.5px}
  .crchip{border:1px solid #3A4552;background:#1B232D;color:#9AA3AD;border-radius:999px;padding:4px 11px;font-size:11px;font-weight:700;white-space:nowrap;flex:0 0 auto}
  .crchip.on{background:#E8890C;border-color:#E8890C;color:#fff}
  #crStage{flex:1;position:relative;overflow:hidden;background:#C7C0A6}
  #crMap{position:absolute;inset:0;background:#C7C0A6}
  #crWxCanvas{position:absolute;inset:0;pointer-events:none;z-index:3;background:transparent}
  #crAtmo{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:0;transition:opacity 1.2s}
  #crFog{position:absolute;inset:0;background:#E8ECEE;opacity:0;pointer-events:none;z-index:4;transition:opacity 1.2s}
  #crFlash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:5}
  #crLoad{position:absolute;inset:0;background:#0E141B;display:none;align-items:center;justify-content:center;z-index:7}
  #crLoad.on{display:flex}
  .cr-load-card{width:min(320px,82vw);text-align:center;color:#EDEAE0}
  .cr-load-t{font-size:15px;font-weight:900;color:#FFF3D6;margin-bottom:12px}
  .cr-load-bar{height:8px;border-radius:99px;background:#232B35;overflow:hidden;border:1px solid #3A4552}
  .cr-load-bar i{display:block;height:100%;width:0%;background:linear-gradient(90deg,#E8890C,#F3C26B);border-radius:99px;transition:width .25s}
  .cr-load-s{font-size:11.5px;color:#9AA3AD;font-weight:700;margin-top:9px}
  .cr-pin{display:flex;flex-direction:column;align-items:center;cursor:pointer;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
  .cr-pin .dot{width:26px;height:26px;border-radius:50%;background:#E8890C;border:2.5px solid #fff;color:#fff;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 3px rgba(245,200,107,.35),0 3px 10px rgba(0,0,0,.55)}
  .cr-pin.rival .dot{background:#4A4238;width:21px;height:21px;font-size:11px}
  .cr-pin.cand .dot{background:#FFF3D6;border:2px dashed #E8890C;color:#B96A00;width:23px;height:23px;font-size:11px;border-radius:7px}
  .cr-pin .lb{margin-top:3px;background:rgba(12,24,42,.92);color:#FFE9AD;border:1px solid rgba(245,200,107,.55);font-size:10px;font-weight:800;padding:1px 7px;border-radius:6px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.45)}
  .cr-pin.rival .lb{background:rgba(36,34,32,.9);color:#D6CEC4;border-color:rgba(255,255,255,.22)}.cr-pin.cand .lb{background:rgba(255,245,220,.95);color:#8A5A00;border-color:rgba(232,137,12,.5)}
  .cr-place{background:rgba(20,26,34,.55);color:#EDEAE0;font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;white-space:nowrap;pointer-events:none}
  .cr-nat{display:flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap;filter:drop-shadow(0 1px 3px rgba(0,0,0,.4))}
  .cr-nat .nd{width:11px;height:11px;border-radius:50%;background:#C9A227;border:2px solid #FFF3D6;flex:0 0 auto;box-sizing:border-box}
  .cr-nat .nl{font-size:11px;font-weight:800;color:#FFF3D6;background:rgba(12,24,42,.85);padding:1px 6px;border-radius:6px;border:1px solid rgba(245,200,107,.5)}
  .cr-nat .nb{font-size:10px;font-weight:800;color:#23180A;background:#F3C26B;padding:1px 6px;border-radius:999px}
  .cr-nat.off .nd{width:7px;height:7px;background:#8A929C;border:1.5px solid rgba(255,255,255,.7)}
  .cr-nat.off .nl{color:#C9D2DC;background:rgba(20,26,34,.6);border-color:rgba(255,255,255,.18);font-weight:700}
  .cr-poi{font-size:9.5px;font-weight:800;padding:1px 6px;border-radius:999px;white-space:nowrap;pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,.25)}
  .cr-poi.mall{background:#F6C26B;color:#5A3A00}
  .cr-poi.metro{background:#3E6FA8;color:#fff}
  .cr-poi.fun{background:#7A9A5B;color:#fff}
  .cr-poi.station{background:#6B5B95;color:#fff}
  .cr-poi.school{background:#2E7D74;color:#fff}
  .cr-poi.hospital{background:#C4553B;color:#fff}
  .cr-poi.park{background:#5F8A4C;color:#fff}
  .cr-poi.bank{background:#8A6D3B;color:#fff}
  .cr-poi.area{background:#5B6B7B;color:#fff}
  .cr-poi.food{background:#D96C3F;color:#fff}
  .cr-poi.shop{background:#A05B8A;color:#fff}
  .cr-poi.hotel{background:#A9714B;color:#fff}
  .cr-poi.home{background:#7D8471;color:#fff}
  .cr-poi.life{background:#4E7A86;color:#fff}
  .cr-poi.civic{background:#46618A;color:#fff}
  .cr-poi{border:1px solid rgba(255,255,255,.38);opacity:.94}
  #crFull.cr-zoom-mid .cr-poi{font-size:9px;padding:0 5px;opacity:.9}
  #crFull.cr-zoom-far .cr-poi{font-size:8.5px;padding:0 4px;opacity:.85}
  /* v2.31 徽章降级态：建筑密集区里的次要徽章缩小变淡让出楼体，拉近后恢复原样（不用 transform，标记定位归地图） */
  #crFull .cr-poi.dim{font-size:8.5px;padding:0 4px;opacity:.55;box-shadow:none}
  .cr-refchip{display:inline-block;background:#2E6DA4;color:#fff;border-radius:999px;padding:2px 9px;margin:2px 3px 2px 0;font-weight:800;font-size:11px;cursor:pointer}
  .cr-hibtn{display:inline-block;background:#E8890C;color:#fff;border:none;border-radius:999px;padding:3px 12px;margin-top:6px;font-weight:800;font-size:11.5px;cursor:pointer}
  .cr-station{display:flex;align-items:center;gap:4px;cursor:pointer;pointer-events:auto}
  .cr-station .m{background:#00629B;color:#fff;font-weight:900;font-size:10px;width:16px;height:16px;border-radius:4px;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)}
  .cr-station .nm{background:rgba(255,255,255,.94);color:#1B2A3A;font-size:9.5px;font-weight:800;padding:1px 5px;border-radius:4px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.3)}
  #crFull.cr-zoom-far .cr-station .nm{display:none}
  #crFull.cr-zoom-far .cr-station .m{width:13px;height:13px;font-size:8px;opacity:.82}
  .cr-pin .bdg{position:absolute;top:-3px;right:6px;width:10px;height:10px;border-radius:50%;border:2px solid #fff;background:#57A773}
  .cr-pin .bdg.queue{background:#E8890C;animation:c2pulse 1.6s infinite}
  .cr-pin .bdg.closed{background:#8A929C}
  .cr-pin{position:relative}
  .cr-pin.closed{opacity:.55;filter:grayscale(.6)}
  #crSheet{position:absolute;left:10px;right:10px;bottom:12px;background:linear-gradient(160deg,rgba(15,28,48,.96),rgba(8,16,30,.96));color:#F2F7FD;border:1px solid rgba(245,200,107,.42);border-top:2px solid rgba(245,200,107,.75);border-radius:14px;padding:13px 15px;display:none;z-index:6;backdrop-filter:blur(10px);box-shadow:0 16px 36px rgba(1,4,10,.62);font-variant-numeric:tabular-nums}
  #crSheet.on{display:block}
  #crSheet h4{margin:0 0 6px;font-size:14.5px;font-weight:900;color:#FFF3D6;display:flex;align-items:center;gap:7px;padding-right:22px}
  #crSheet p{margin:3px 0;font-size:12px;color:#ACC7E2;line-height:1.65}
  #crSheet .cr-meta{font-size:11px;color:#93B2D0;margin-bottom:6px;font-weight:700}
  #crSheet .cr-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:7px 0}
  #crSheet .cr-box{background:rgba(18,40,68,.58);border:1px solid rgba(125,195,255,.2);border-radius:8px;padding:6px 8px}
  #crSheet .cr-box .l{font-size:10px;color:#93B2D0;font-weight:700}
  #crSheet .cr-box .v{font-size:13.5px;color:#FFF3D6;font-weight:900;margin-top:1px}
  #crSheet .cr-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}
  #crSheet .cr-btn{background:rgba(232,137,12,.18);border:1px solid rgba(245,200,107,.5);color:#FFD98A;border-radius:7px;padding:5px 10px;font-size:11.5px;font-weight:800;cursor:pointer;font-family:inherit}
  #crSheet .cr-btn:hover{background:rgba(232,137,12,.32)}
  #crSheet .cr-btn.blue{background:rgba(43,127,212,.18);border-color:rgba(83,183,245,.5);color:#9ADCFB}
  #crSheet .cr-btn.red{background:rgba(229,72,77,.16);border-color:rgba(229,72,77,.48);color:#FF9D9D}
  #crSheet .cr-pill{display:inline-block;padding:1px 7px;border-radius:9px;font-size:10.5px;font-weight:800;background:rgba(123,201,143,.18);color:#7BC98F;border:1px solid rgba(123,201,143,.35)}
  #crSheet .cr-pill.warn{background:rgba(229,72,77,.18);color:#FF9D9D;border-color:rgba(229,72,77,.38)}
  #crSheet .cr-pill.mid{background:rgba(245,200,107,.16);color:#FFD98A;border-color:rgba(245,200,107,.38)}
  #crSheet .x{position:absolute;right:10px;top:9px;background:none;border:none;color:#9AA3AD;font-size:15px;cursor:pointer}
  #crBlockNote{position:absolute;left:108px;bottom:292px;z-index:6;pointer-events:none;display:none;font-size:10.5px;font-weight:700;color:#D8E6F2;background:rgba(10,22,40,.62);border:1px solid rgba(245,200,107,.35);border-radius:999px;padding:3px 10px;backdrop-filter:blur(6px)}
  #crBlockNote.on{display:block}
  /* v2.30 底部四卡与右侧总览下钻：可点处给手型与金色悬停描边（事件委托见文件末尾） */
  #bottom .kpi3,#bottom .bcard h3,#oppCard,#cityPanel .cs,#cityPanel .ring,#cityPanel .cpRow,#cityPanel #cpDistricts tr,#cityPanel #cpRivals .cpNote,#cityPanel canvas{cursor:pointer}
  #bottom .kpi3:hover,#cityPanel .ring:hover{outline:1px solid rgba(245,200,107,.55);outline-offset:-1px;border-radius:8px}
  #cityPanel .cs:hover,#cityPanel .cpRow:hover,#cityPanel #cpDistricts tr:hover td,#cityPanel #cpRivals .cpNote:hover{color:#FFE9AD}
  #oppCard:hover{outline:1px solid rgba(245,200,107,.65);outline-offset:-1px}
  /* v2.33 HUD 底部四卡与商圈浮窗密度终对齐（对照参考图，只统一版式不改数据）：
     四卡等高、金描边与圆角一致，标题 14 / 大数字 21 / 行 12.5，数字等宽右对齐；
     选址卡改参考图式左缩略图+右文案。仅桌面宽度生效，不碰窄屏单行布局。 */
  @media (min-width:961px){
    /* 中间行允许收缩、右栏内滚，否则右栏内容把中间行撑高、底部四卡与跑马灯被裁出屏外 */
    #twin{grid-template-rows:58px minmax(0,1fr) 176px 38px}
    #cityPanel,#rail{min-height:0;overflow-y:auto;scrollbar-width:none}
    #cityPanel::-webkit-scrollbar,#rail::-webkit-scrollbar{display:none}
    #bottom{align-items:stretch}
    #bottom .bcard,#bottom #oppCard{border:1px solid rgba(245,200,107,.38);border-top:2px solid rgba(245,200,107,.55);border-radius:14px;font-variant-numeric:tabular-nums}
    #bottom .bcard{display:flex;flex-direction:column;padding:11px 14px}
    #bottom .bcard h3{font-size:14px;letter-spacing:.04em;padding-bottom:6px;border-bottom:1px solid rgba(125,195,255,.14);margin-bottom:2px}
    #bottom .bcard h3 .more{font-size:11px}
    #bottom .kpis3{gap:9px;margin-top:9px;flex:1}
    #bottom .kpi3{padding:8px 11px 5px;border:1px solid rgba(245,200,107,.16);border-radius:11px}
    #bottom .kpi3 .l{font-size:11px}
    #bottom .kpi3 .v{font-size:21px;line-height:1.15}
    #bottom .kpi3 .d{font-size:10.5px}
    #bottom .rankRow,#bottom .todoRow{padding:6.8px 2px;font-size:12.5px}
    #bottom .rankRow .rv2{margin-left:auto;font-size:13.5px}
    #bottom .rankRow .rd2{font-size:11px;min-width:46px;text-align:right}
    #oppCard img{width:38%;right:auto}
    #oppCard .ov{left:38%;background:linear-gradient(160deg,rgba(11,23,42,.94),rgba(6,13,26,.94));padding:12px 14px}
    #oppCard .ot{font-size:16px}
    #oppCard .od{font-size:12.5px;line-height:1.55}
    #oppCard .cr-more{position:absolute;top:12px;right:14px;font-size:11px;color:#93B2D0;font-weight:700}
    #tradeCard{width:244px;padding:13px 15px 9px;border:1px solid rgba(245,200,107,.5);border-top:2px solid rgba(245,200,107,.65);border-radius:14px;font-variant-numeric:tabular-nums}
    #tradeCard .tn{font-size:15.5px;padding-bottom:7px}
    #tradeCard .tr{font-size:12px;padding:6.5px 0;margin-top:0;border-top:1px dashed rgba(245,200,107,.16)}
    #tradeCard .tr b{font-size:13.5px;text-align:right}
  }
  .maplibregl-ctrl-attrib{font-size:9px!important}
  `;
  document.head.appendChild(style);
  const overlay = document.createElement('div');
  overlay.id = 'crFull';
  overlay.innerHTML = `<div id="crBar"><button id="crExit">← 返回地图</button><span id="crTitle">真实城市地图</span><span id="crClock"></span><button id="crWx"></button><button id="crSeason" title="点击快进 30 天" style="background:#232B35;color:#EDEAE0;border:1px solid #3A4552;border-radius:8px;padding:4px 8px;font-size:11px;font-weight:700"></button></div>
  <div id="crCitySw" style="display:none;gap:6px;padding:6px 12px 0;background:#141A21"></div>
  <div id="crDistSw"></div>
  <div id="crLayers">
    <button class="crchip on" data-l="labels">地名标注</button>
    <button class="crchip on" data-l="d3" aria-pressed="true">立体建筑：开</button>
    <button class="crchip on" data-l="poi">名称徽章</button>
    <button class="crchip on" data-l="routes">路线</button>
    <button class="crchip" data-l="bus">公交</button>
    <button class="crchip on" data-l="heat">商圈热力</button>
    <button class="crchip on" data-l="delivery">外卖配送</button>
    <button class="crchip on" data-l="traffic">交通流量</button>
    <button class="crchip on" data-l="street">人流街区</button>
    <button class="crchip on" data-l="glow">夜间灯光</button>
    <button class="crchip on" data-l="rivals">竞品</button>
    <button class="crchip on" data-l="cand">候选铺位</button>
  </div>
  <div id="crStage"><div id="crMap"></div><div id="crAtmo"></div><canvas id="crWxCanvas"></canvas><div id="crFog"></div><div id="crFlash"></div><div id="crLoad"><div class="cr-load-card"><div class="cr-load-t">正在加载地图…</div><div class="cr-load-bar"><i></i></div><div class="cr-load-s">正在准备城市街道</div></div></div><div id="crSheet"></div><div id="crBlockNote"></div></div>`;
  document.body.appendChild(overlay);
  const sheet = overlay.querySelector('#crSheet');
  const clockEl = overlay.querySelector('#crClock');
  const wxEl = overlay.querySelector('#crWx');
  const seasonEl = overlay.querySelector('#crSeason');
  const wxCanvas = overlay.querySelector('#crWxCanvas');
  const fogEl = overlay.querySelector('#crFog');
  const atmoEl = overlay.querySelector('#crAtmo');
  const flashEl = overlay.querySelector('#crFlash');

  const CITIES = {
    '广州市': { key: 'guangzhou', center: [113.3275, 23.1185], zoom: 15.15, pitch: 65, bearing: -18,
      rivals: { '老灶台': [113.3285, 23.1378], '川香阁': [113.3210, 23.1210], '巷子口': [113.3360, 23.1372] },
      cands: [[113.3418, 23.1388], [113.3248, 23.1148]] },
    '上海市': { key: 'shanghai', center: [121.4720, 31.2300], zoom: 14.6, pitch: 62, bearing: -18,
      rivals: { '老灶台': [121.4758, 31.2358], '川香阁': [121.4468, 31.2278], '巷子口': [121.4998, 31.2358] },
      cands: [[121.4698, 31.2218], [121.5118, 31.2298]] }
  };
  const CITY_GEO = {
    '北京市': ['beijing', 116.407, 39.904], '天津市': ['tianjin', 117.201, 39.126], '重庆市': ['chongqing', 106.551, 29.563],
    '石家庄市': ['shijiazhuang', 114.515, 38.042], '太原市': ['taiyuan', 112.549, 37.871], '沈阳市': ['shenyang', 123.432, 41.805],
    '长春市': ['changchun', 125.324, 43.887], '哈尔滨市': ['haerbin', 126.642, 45.757], '南京市': ['nanjing', 118.797, 32.060],
    '杭州市': ['hangzhou', 120.155, 30.274], '合肥市': ['hefei', 117.283, 31.861], '福州市': ['fuzhou', 119.297, 26.078],
    '南昌市': ['nanchang', 115.858, 28.683], '济南市': ['jinan', 117.021, 36.670], '郑州市': ['zhengzhou', 113.665, 34.758],
    '武汉市': ['wuhan', 114.305, 30.593], '长沙市': ['changsha', 112.939, 28.228], '海口市': ['haikou', 110.324, 20.032],
    '成都市': ['chengdu', 104.066, 30.660], '贵阳市': ['guiyang', 106.630, 26.647], '昆明市': ['kunming', 102.712, 25.041],
    '西安市': ['xian', 108.940, 34.261], '兰州市': ['lanzhou', 103.834, 36.061], '西宁市': ['xining', 101.778, 36.617],
    '台北市': ['taibei', 121.565, 25.033], '呼和浩特市': ['huhehaote', 111.749, 40.842], '南宁市': ['nanning', 108.366, 22.817],
    '拉萨市': ['lasa', 91.111, 29.662], '银川市': ['yinchuan', 106.231, 38.487], '乌鲁木齐市': ['wulumuqi', 87.617, 43.826],
    '香港': ['hongkong', 114.173, 22.320], '澳门': ['macau', 113.550, 22.198], '深圳市': ['shenzhen', 113.995, 22.540]
  };
  for (const [name, g] of Object.entries(CITY_GEO)) {
    if (!CITIES[name]) CITIES[name] = { key: g[0], center: [g[1], g[2]], zoom: 13.4 };
  }
  // 深圳中心与坐标校准表收敛（组长裁定）：[114.057, 22.543]
  CITY_GEO['深圳市'] = ['shenzhen', 114.057, 22.543];
  if (CITIES['深圳市']) CITIES['深圳市'].center = [114.057, 22.543];
  // 若坐标组 GEOBASE 在场，城市中心优先读其校准表（cityCenter 可为函数或 {城市名:[lng,lat]} 映射）；不在场时用上面的字面量（须与校准值一致）
  function applyGeoCenters() {
    try {
      const GB = window.GEOBASE;
      if (!GB) return;
      const cc = GB.cityCenter;
      for (const name of Object.keys(CITIES)) {
        let v = null;
        if (typeof cc === 'function') { try { v = cc(name); } catch (e) {} }
        else if (cc && typeof cc === 'object') v = cc[name] || cc[name.replace(/市$/, '')];
        if (Array.isArray(v) && v.length >= 2 && isFinite(v[0]) && isFinite(v[1])) CITIES[name].center = [+v[0], +v[1]];
        else if (v && isFinite(v.lng) && isFinite(v.lat)) CITIES[name].center = [+v.lng, +v.lat];
      }
    } catch (e) {}
  }
  applyGeoCenters();
  // v3.59 统一「回家视角」：开局/立体建筑开关/鸟瞰复位共用同一组 zoom/pitch/bearing，
  // 不再各写一份互相打架（旧版开局 58°、apply3D 又 ease 回 56°，纵深被吃掉一截）。
  function homeView() {
    const c = (typeof cityCfg !== 'undefined' && cityCfg) || CITIES['广州市'];
    // 广州回家视角固定构图（珠江前景/珠江新城塔群中景/天河背景），不被坐标校准表中心覆盖
    if (c.key === 'guangzhou') return { center: [113.3275, 23.1185], zoom: 15.15, pitch: 65, bearing: -18 };
    return { center: c.center, zoom: c.zoom != null ? c.zoom : 14.6, pitch: c.pitch != null ? c.pitch : 62, bearing: c.bearing != null ? c.bearing : -18 };
  }
  const PROV_CITIES = { '广东省': ['广州市', '深圳市'] };
  const DISTRICTS = { '广州市': [['天河区', 113.3350, 23.1310], ['越秀区', 113.2666, 23.1286], ['海珠区', 113.3173, 23.0838], ['荔湾区', 113.2389, 23.1259], ['白云区', 113.2660, 23.2060], ['黄埔区', 113.4597, 23.1059], ['番禺区', 113.3838, 22.9376], ['花都区', 113.2115, 23.4037], ['南沙区', 113.5244, 22.7947]] };
  const POI = { '天河': [113.3237, 23.1355], '外滩': [121.4905, 31.2397], '静安': [121.4409, 31.2243], '陆家嘴': [121.5055, 31.2395], '三里屯': [116.4551, 39.9335], '湖滨': [120.1619, 30.2568], '新街口': [118.7842, 32.0478], '海岸城': [113.9363, 22.5174] };
  const CITY_KEYS = { '广州市': ['广州', '天河'], '上海市': ['上海', '外滩', '静安', '陆家嘴'], '北京市': ['北京', '三里屯'], '杭州市': ['杭州', '湖滨'], '南京市': ['南京', '新街口'], '深圳市': ['深圳', '海岸城'] };

  const DAY = { earth: '#C7C0A6', landcover: '#6FA45A', park: '#579A46', water: '#3D84B2', building: '#B7A67F', buildingLine: '#8A8474', roadCasing: '#666E75', roadMajor: '#98A0A5', roadMinor: '#B4B8B2', highway: '#7C838B' , routeEdge: '#2E9E44' };
  function shadeOf(hex, f) { const n = parseInt(hex.slice(1), 16); const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f))), g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f))), b = Math.max(0, Math.min(255, Math.round((n & 255) * f))); return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'); }
  // v2.28 立面明暗分级：楼间三档色差拉开（背光楼压暗、受光楼提亮），同一栋再随高度渐亮——
  // 高层顶部吃光、低层沉在街谷里，配合方向光（setLight）与地面投影层近似参考图的光影层次。
  function shadeExpr(base) {
    const ramp = f => ['interpolate', ['linear'], ['coalesce', ['get', 'height'], 18],
      0, shadeOf(base, f * 0.86), 35, shadeOf(base, f), 90, shadeOf(base, f * 1.05), 160, shadeOf(base, f * 1.08)];
    return ['match', ['%', ['floor', ['/', ['coalesce', ['id'], 0], 3]], 3], 0, ramp(0.76), 1, ramp(0.97), ramp(1.07)];
  }
  // v2.28 绿地层次：林地深、草坪亮、球场饱和、墓园沉一档，不再一整片同色绿
  function parkExpr(P) {
    return ['match', ['get', 'kind'],
      'forest', shadeOf(P.park, 0.7), 'nature_reserve', shadeOf(P.park, 0.76),
      'pitch', lerpC(P.park, '#3E9E57', 0.45), 'cemetery', shadeOf(P.park, 0.84),
      'grass', shadeOf(P.park, 1.09), 'meadow', shadeOf(P.park, 1.05), P.park];
  }
  // v2.28 植被底色分级：林地压深、农田转暖黄、裸地向大地色靠，城市绿意有深浅
  function lcExpr(P) {
    return ['match', ['get', 'kind'],
      'forest', shadeOf(P.landcover, 0.74), 'grassland', shadeOf(P.landcover, 1.05),
      'farmland', lerpC(P.landcover, '#D9C98C', 0.5), 'scrub', shadeOf(P.landcover, 0.9),
      'barren', lerpC(P.landcover, P.earth, 0.6), P.landcover];
  }
  // v2.26 地图向参考图靠拢第一步：高度夸张随缩放分级——12 级真实高度只有几像素，放大 3 倍才读得出天际线；
  // 15.5 级以上回落到接近真实，避免贴脸时楼体冲出画面。瓦片源在低 zoom 只保留高层建筑（实测天河瓦片
  // z12 约 10 栋、z13 约 46 栋、z14 约 84 栋、z15 才约 784 栋），挤出层提前到 12.2-12.4 的要素量天然受控。
  // 注意：zoom 只能作顶层 interpolate 的输入（乘法里嵌 zoom 会让整个样式被拒、地图黑屏），故夸张系数写进停靠点
  // v3.74 巨柱修复：旧式 min(h,360)×夸张系数在默认视角（zoom15.15，系数≈1.64）把
  // 广州塔 600m / 东塔 530m 的 building_part 分段顶到 ≈589m 视觉高，成两根冲天灰柱；
  // 且各 b3 层基底用原始 min_height（未封顶未夸张，如 583.5/454），与楼顶不在同一
  // 尺度，分段柱体错位拉长。改分段压缩 HEXC：55m 以下原样（低层纵深不变），
  // 55–140m 只计 45%，140–620m 只计 14%，620m 以上硬封顶——600m 塔默认视角
  // ≈258m 视觉高、仍是全城最高，但不再冲天。楼顶与基底（min_height）必须同走
  // HEXAG，塔冠/屋顶盖/雾晕同理，否则分段建筑还会错位。纯视觉，不改经营数值。
  const HEXC = h => {
    const c = () => JSON.parse(JSON.stringify(h)); // 同一子表达式重复用，深拷贝防共享引用
    return ['+', ['min', ['max', c(), 0], 55],
      ['*', 0.45, ['min', ['max', ['-', c(), 55], 0], 85]],
      ['*', 0.14, ['min', ['max', ['-', c(), 140], 0], 480]]];
  };
  const HEXAG = h => ['interpolate', ['linear'], ['zoom'], 12.2, ['*', HEXC(h), 3.4], 13.0, ['*', HEXC(h), 2.7], 13.8, ['*', HEXC(h), 2.15], 14.6, ['*', HEXC(h), 1.85], 15.5, ['*', HEXC(h), 1.5], 16.5, ['*', HEXC(h), 1.25]];
  // HEXC/HEXAG 的数值版（与表达式同口径）：地标真模型（landmarks.js）高度
  // 必须走同一压缩，否则模型按真实高×夸张（东塔 530×1.15≈608m）与挤出
  // 楼体（压缩后 ≈242m）双高并存、成冲天灰柱。landmarks 渲染时按
  // CITYREAL.landmarkScaleY(模型真实高, zoom) 定 inner.scale.y。
  const HEXC_NUM = h => Math.min(Math.max(h, 0), 55)
    + 0.45 * Math.min(Math.max(h - 55, 0), 85)
    + 0.14 * Math.min(Math.max(h - 140, 0), 480);
  const HEXAG_K = [[12.2, 3.4], [13.0, 2.7], [13.8, 2.15], [14.6, 1.85], [15.5, 1.5], [16.5, 1.25]];
  function heightVisualNum(h, zoom) {
    const z = isFinite(zoom) ? zoom : 15.15;
    let k = HEXAG_K[HEXAG_K.length - 1][1];
    if (z <= HEXAG_K[0][0]) k = HEXAG_K[0][1];
    else for (let i = 0; i < HEXAG_K.length - 1; i++) {
      if (z >= HEXAG_K[i][0] && z <= HEXAG_K[i + 1][0]) {
        k = HEXAG_K[i][1] + (HEXAG_K[i + 1][1] - HEXAG_K[i][1]) * ((z - HEXAG_K[i][0]) / (HEXAG_K[i + 1][0] - HEXAG_K[i][0]));
        break;
      }
    }
    return HEXC_NUM(h) * k;
  }
  // 瓦片建筑多无 feature id：裸 ['id'] 求值为 null 会让整条高度表达式变 null、楼体挤出为 0
  // （旧版建筑几乎看不见的根因之一），必须 coalesce 兜底。
  const HGT = (def, jit) => HEXAG(['coalesce', ['get', 'height'], ['+', def, ['%', ['coalesce', ['id'], 0], jit]]]);
  // v2.34 生成体量（塔冠/远景剪影/桥梁）的高度表达式：塔冠必须与楼体同一夸张系数
  // 才能严丝合缝坐在屋顶上（HEXAGP 与 HEXAG 停靠点一致，只是读 GeoJSON 属性）；
  // 远景剪影与桥梁用更温和的系数，免得远楼/桥塔在中缩放段冲得比近景还高。
  const HEXAGP = p => HEXAG(['get', p]); // 与楼体同一压缩+系数，塔冠严丝合缝坐在屋顶上
  // 远景剪影生成端已封顶 105m、桥塔 ≤72m，表达式再封一层防数据异常放大（v3.74）
  const SKYH = ['interpolate', ['linear'], ['zoom'], 11.8, ['*', ['min', ['get', 'h'], 110], 1.9], 12.6, ['*', ['min', ['get', 'h'], 110], 1.7], 13.6, ['*', ['min', ['get', 'h'], 110], 1.5], 14.6, ['*', ['min', ['get', 'h'], 110], 1.35]];
  const BRH = p => ['interpolate', ['linear'], ['zoom'], 12.3, ['*', ['min', ['get', p], 90], 1.55], 13.6, ['*', ['min', ['get', p], 90], 1.3], 14.6, ['*', ['min', ['get', p], 90], 1.15], 15.5, ['*', ['min', ['get', p], 90], 1.05]];
  // 多数建筑没有 kind_detail（瓦片实测），b3-base 按高度分色：低层暖米、高层蓝灰玻璃，再叠 id 三档明暗拉开楼间层次
  function baseRampExpr(C) {
    const ramp = f => ['interpolate', ['linear'], ['coalesce', ['get', 'height'], 12],
      0, shadeOf(C.extBase, 0.95 * f), 25, shadeOf(C.extBase, f), 55, shadeOf(C.extResi, f),
      90, shadeOf(C.extOffice, 1.04 * f), 140, shadeOf(C.extLandmark, f)];
    return ['match', ['%', ['coalesce', ['id'], 0], 3], 0, ramp(0.78), 1, ramp(0.97), ramp(1.06)];
  }
  // v3.75 普通建筑纵深再进一档（纯视觉）：不新增图层/数据源/瓦片请求，
  // 只加密既有立面图案、给既有裙楼/招牌/屋顶盖层换 paint、树冠同数量换
  // 树种规格。高度仍全走 HEXAG 分段压缩封顶（v3.74 口径不破），坐标与
  // 经营数值一概不碰、不落任何存档键。
  // 屋顶盖抬升按 id 四档（女儿墙矮/设备层高读作屋顶机房与水箱体量差），
  // 抬升量先加进真实高再走 HEXAG，超高层仍被压缩封顶、不会再冲天。
  const ROOF_LIFT = ['match', ['%', ['coalesce', ['id'], 0], 4], 0, 2.2, 1, 3.1, 2, 2.6, 3.8];
  function roofHeightExpr() { return HEXAG(['+', ['get', 'height'], JSON.parse(JSON.stringify(ROOF_LIFT))]); }
  // 屋顶盖按用途分色：住宅暖灰、商业陶土灰、写字楼蓝灰、酒店石材灰，
  // 无类型按 id 四档灰阶；dk 为夜间暗度（applyCycle 同步调用）。
  function roofToneExpr(dk) {
    const m = (day, night) => lerpC(day, night, dk);
    return ['match', ['get', 'kind_detail'],
      ['residential', 'apartments', 'dormitory'], m('#8A7A68', '#3A342C'),
      ['commercial', 'retail'], m('#96755E', '#40322A'),
      'office', m('#6E7E8E', '#2E3A46'),
      'hotel', m('#8E7A66', '#3C332A'),
      ['match', ['%', ['coalesce', ['id'], 0], 4], 0, m('#7E858C', '#39434F'), 1, m('#6B7278', '#313A46'), 2, m('#8E939A', '#424C58'), m('#5F666E', '#2C343F')]];
  }
  // 行道树五树种规格（广州常见行道树体量近似）：榕树宽冠低、樟树中高、
  // 芒果树圆冠、凤凰木伞冠、小叶榄仁窄冠高；r=冠半径(m) h=冠顶高(m)，
  // 生成端再加 ≤2m/≤1.8m 抖动，冠顶恒 ≤17.3m、在图层 20m 封顶之内。
  const CANOPY_SPECIES = [
    { r: 11, h: 11 }, { r: 9.5, h: 14 }, { r: 8.5, h: 12.5 },
    { r: 11.5, h: 13 }, { r: 7.5, h: 15.5 }];
  function canopySpec(s) { return CANOPY_SPECIES[Math.abs(Math.floor(s) || 0) % CANOPY_SPECIES.length]; }
  const TREE_TONES = [['#35652A', '#1A2E1C'], ['#4E8438', '#243C26'], ['#55963E', '#2B452C'],
    ['#6FA03C', '#2E4224'], ['#3E7A52', '#1E3628']];
  function treeToneExpr(dk) {
    return ['match', ['get', 's'],
      0, lerpC(TREE_TONES[0][0], TREE_TONES[0][1], dk),
      1, lerpC(TREE_TONES[1][0], TREE_TONES[1][1], dk),
      2, lerpC(TREE_TONES[2][0], TREE_TONES[2][1], dk),
      3, lerpC(TREE_TONES[3][0], TREE_TONES[3][1], dk),
      lerpC(TREE_TONES[4][0], TREE_TONES[4][1], dk)];
  }
  // v3.76 街道纵深再进一档（纯视觉）：不新增图层/数据源/瓦片请求，
  // 只给既有街道/招牌层换 paint、给既有立面图案添笔触。高度仍全走
  // HEXAG 分段压缩封顶（v3.74 口径不破），坐标与经营数值一概不碰、
  // 不落任何存档键。
  // 招牌按用途分色：商业暖橙、零售青、酒店金、高层办公蓝灰，
  // 无类型高层按 id 五色轮换（与 v3.75 分段招牌同节奏）。
  function signToneExpr() {
    return ['match', ['get', 'kind_detail'],
      ['commercial'], '#F08A3C',
      ['retail'], '#3EC6D8',
      'hotel', '#E8B84B',
      'office', '#7FA8CC',
      ['match', ['%', ['coalesce', ['id'], 0], 5], 0, '#F5A83D', 1, '#E85D4A', 2, '#3EC6D8', 3, '#E87AB0', '#7BC98F']];
  }
  // 人行道铺装分缝：虚线缝露出底下绿带，读作一块块铺装砖；
  // 主干道双车道线：中线成双、间距随缩放走，街道有车道纵深。
  const SIDEWALK_DASH = [7, 0.4];
  const LANE_GAP = ['interpolate', ['linear'], ['zoom'], 13.8, 2.2, 15, 3.4, 16.5, 4.6];
  const PAL_NIGHT = { earth: '#141E2B', landcover: '#1B2B22', park: '#1D3020', water: '#0F2C47', building: '#223144', buildingLine: '#33465F', roadCasing: '#0B1119', roadMajor: '#33465E', roadMinor: '#263448', highway: '#8A6A2F', extOffice: '#2F4E6E', extComm: '#8F6C33', extHotel: '#6E5040', extResi: '#3A4656', extBase: '#2A3646', lbRoad: '#93A9C4', lbPlace: '#C3D3E6', lbPoi: '#A9BCD4', lbWater: '#5E84AC', lbHalo: '#131C29', lbCivic: '#7FA98B', routeEdge: '#2F8F4E', roadLocal: '#1E2C3E', extLandmark: '#27435F', dark: 1 };
  const PAL_DAY = { earth: '#C7C0A6', landcover: '#6FA45A', park: '#579A46', water: '#3D84B2', building: '#B7A67F', buildingLine: '#8A8474', roadCasing: '#666E75', roadMajor: '#98A0A5', roadMinor: '#B4B8B2', highway: '#7C838B', extOffice: '#44739F', extComm: '#A85A24', extHotel: '#8F6847', extResi: '#9E7F52', extBase: '#A68A5C', lbRoad: '#46525C', lbPlace: '#3E4A52', lbPoi: '#55606A', lbWater: '#2F6488', lbHalo: '#F2F4EF', lbCivic: '#356B3A', routeEdge: '#35B44A', roadLocal: '#C4C8BE', extLandmark: '#38679C', dark: 0 };
  const PAL_DAWN = { earth: '#E3D3BE', landcover: '#ACB98C', park: '#A4BC84', water: '#7AA8C4', building: '#D9C6A6', buildingLine: '#B09A78', roadCasing: '#CDBBA0', roadMajor: '#FFF3DC', roadMinor: '#F3E7CE', highway: '#F2B25C', extOffice: '#84A8CC', extComm: '#E5A83F', extHotel: '#D6A687', extResi: '#C2B498', extBase: '#CDBFA6', lbRoad: '#96795A', lbPlace: '#7A6748', lbPoi: '#8A7350', lbWater: '#5E84AC', lbHalo: '#F3E8D2', lbCivic: '#5E7A4E', routeEdge: '#3AA84E', roadLocal: '#E2D6BE', extLandmark: '#527CA8', dark: 0.3 };
  const PAL_DUSK = { earth: '#D8B98F', landcover: '#93A878', park: '#8AA06B', water: '#4E7CA6', building: '#D3B992', buildingLine: '#A8895F', roadCasing: '#C2A87F', roadMajor: '#F7E3C2', roadMinor: '#EDD9B4', highway: '#EE9E4A', extOffice: '#7494B4', extComm: '#E29A38', extHotel: '#C98F6E', extResi: '#B09A80', extBase: '#C4B096', lbRoad: '#8A6A44', lbPlace: '#6E5638', lbPoi: '#7D6242', lbWater: '#54749C', lbHalo: '#F0DFC2', lbCivic: '#6B7A44', routeEdge: '#379E49', roadLocal: '#DCCBA6', extLandmark: '#4A6E96', dark: 0.5 };
  const KEYS = [[0, PAL_NIGHT], [5.5, PAL_NIGHT], [7.2, PAL_DAWN], [9.5, PAL_DAY], [16.5, PAL_DAY], [18.2, PAL_DUSK], [19.8, PAL_NIGHT], [24, PAL_NIGHT]];
  // ===== calendar - seasons - holidays - sun (synced to game date) =====
  function mulC(hex, m) { const n = parseInt(hex.slice(1), 16); const cl = v => Math.max(0, Math.min(255, Math.round(v))); return '#' + [cl(((n >> 16) & 255) * m[0]), cl(((n >> 8) & 255) * m[1]), cl((n & 255) * m[2])].map(v => v.toString(16).padStart(2, '0')).join(''); }
  function dateOf(dn) { const d = new Date(Date.UTC(2026, 4, 4) + (dn - 1) * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; } // 第 1 天 = 2026-05-04，与游戏内日历（store.js GAME_ANCHOR）一致；第 214 天 = 2026-12-03
  function doyOf(y, m, d) { return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1; }
  function seasonOf(m) { return m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬'; }
  const HOLI_FIXED = [{ m: 1, d: 1, len: 1, name: '元旦', boost: 1.15, color: '#D64533' }, { m: 4, d: 4, len: 3, name: '清明', boost: 0.95, color: '#7A8B6F' }, { m: 5, d: 1, len: 5, name: '五一', boost: 1.22, color: '#D64533' }, { m: 10, d: 1, len: 7, name: '国庆', boost: 1.3, color: '#D64533' }, { m: 12, d: 25, len: 1, name: '圣诞', boost: 1.15, color: '#3E7C4F' }];
  const HOLI_LUNAR = { 2025: [{ m: 1, d: 28, len: 8, name: '春节', boost: 1.28, color: '#D64533' }, { m: 5, d: 31, len: 1, name: '端午', boost: 1.1, color: '#5F8A4C' }, { m: 10, d: 6, len: 3, name: '中秋', boost: 1.18, color: '#E8A33D' }], 2026: [{ m: 2, d: 16, len: 8, name: '春节', boost: 1.28, color: '#D64533' }, { m: 6, d: 19, len: 1, name: '端午', boost: 1.1, color: '#5F8A4C' }, { m: 9, d: 25, len: 3, name: '中秋', boost: 1.18, color: '#E8A33D' }], 2027: [{ m: 2, d: 6, len: 8, name: '春节', boost: 1.28, color: '#D64533' }, { m: 6, d: 9, len: 1, name: '端午', boost: 1.1, color: '#5F8A4C' }, { m: 9, d: 15, len: 3, name: '中秋', boost: 1.18, color: '#E8A33D' }] };
  function holidayOf(dt) { const doy = doyOf(dt.y, dt.m, dt.d); for (const h of [...HOLI_FIXED, ...(HOLI_LUNAR[dt.y] || HOLI_LUNAR[2025])]) { const s = doyOf(dt.y, h.m, h.d); if (doy >= s && doy < s + h.len) return h; } return null; }
  function sunTimes(lat, doy) { const decl = -23.44 * Math.cos((doy + 10) / 365 * 2 * Math.PI) * Math.PI / 180; const la = lat * Math.PI / 180; let cosH = -Math.tan(la) * Math.tan(decl); cosH = Math.max(-1, Math.min(1, cosH)); const H = Math.acos(cosH) * 180 / Math.PI / 15; return { sunrise: 12 - H, sunset: 12 + H, maxElev: Math.max(12, 90 - Math.abs(lat - decl * 180 / Math.PI)) }; }
  let curDate = dateOf(214), curSeason = seasonOf(curDate.m), curHoliday = null, curSun = sunTimes(23.1, 337), snowF = 0, wetF = 0, curLat = 23.1, curLng = 113.3; // 337 = 2026-12-03 的年积日
  function seasonChipText() { const ic = { '春': '🌸', '夏': '🌿', '秋': '🍂', '冬': '❄' }[curSeason]; return `${ic} ${curSeason}季${curHoliday ? ' · ' + curHoliday.name : ''} · ${curDate.m}月${curDate.d}日`; }
  function refreshCalendar() {
    curDate = dateOf(day); curSeason = seasonOf(curDate.m); curHoliday = holidayOf(curDate);
    if (typeof cityCfg !== 'undefined' && cityCfg && cityCfg.center) { curLng = cityCfg.center[0]; curLat = cityCfg.center[1]; } else if (cfg && cfg.center) { curLng = cfg.center[0]; curLat = cfg.center[1]; }
    const lat = curLat;
    const doy = doyOf(curDate.y, curDate.m, curDate.d);
    curSun = sunTimes(lat, doy);
    const noonShift = (120 - curLng) / 15; curSun.sunrise += noonShift; curSun.sunset += noonShift;
    const sr = curSun.sunrise, ss = curSun.sunset;
    const nk = [[0, PAL_NIGHT], [Math.max(0.1, sr - 0.8), PAL_NIGHT], [sr + 0.5, PAL_DAWN], [sr + 1.7, PAL_DAY], [Math.max(sr + 2.2, ss - 1.7), PAL_DAY], [ss - 0.4, PAL_DUSK], [Math.min(23.9, ss + 0.7), PAL_NIGHT], [24, PAL_NIGHT]];
    KEYS.length = 0; for (const k of nk) KEYS.push(k);
    tempBase = Math.round((29 - lat * 0.35) + (8 + lat * 0.12) * Math.cos((doy - 200) / 365 * 2 * Math.PI));
    if (typeof seasonEl !== 'undefined' && seasonEl) seasonEl.textContent = seasonChipText();
  }
  function pickWx() {
    const lat = curLat; const m = curDate.m; let w;
    if (curSeason === '春') w = { sun: 40, cloud: 30, rain: 20, storm: 3, fog: 5, snow: lat > 36 && m === 3 ? 2 : 0 };
    else if (curSeason === '夏') w = (m >= 6 && m <= 7 && lat >= 27 && lat <= 34) ? { sun: 24, cloud: 26, rain: 32, storm: 12, fog: 4, snow: 0 } : { sun: 38, cloud: 27, rain: 17, storm: 13, fog: 3, snow: 0 };
    else if (curSeason === '秋') w = { sun: 54, cloud: 30, rain: 8, storm: 1, fog: 7, snow: 0 };
    else w = { sun: 40, cloud: 32, rain: 8, storm: 0, fog: 12, snow: lat > 37 ? 16 : lat > 30 ? 6 : 0 };
    let tot = 0; for (const k in w) tot += w[k];
    let r = Math.random() * tot;
    for (let i = 0; i < WXS.length; i++) { r -= w[WXS[i].k] || 0; if (r <= 0) return i; }
    return 0;
  }
  // 天气唯一口径（v2.43）：画面天气读 DynCity.wxOfDay，与预报/结账同源；
  // DynCity 不在场时回退旧随机。点按只作预览，预览结束回到当天天气。
  function wxFromDyn() {
    try {
      if (typeof DynCity !== 'undefined' && DynCity && DynCity.wxOfDay) {
        const w = DynCity.wxOfDay(day, { lat: curLat });
        if (w && w.weather) { const i = WXS.findIndex(x => x.k === w.weather); if (i >= 0) return i; }
      }
    } catch (e) {}
    return pickWx();
  }
  function holidayInfoStr() { return curHoliday ? `<br>节假日（${curHoliday.name}）：商圈客流 ${curHoliday.boost >= 1 ? '+' : ''}${Math.round((curHoliday.boost - 1) * 100)}% · 节庆氛围布置中` : ''; }
  function lerpC(a, b, t) {
    const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  function paletteAt(h) {
    for (let i = 0; i < KEYS.length - 1; i++) {
      const [h0, p0] = KEYS[i], [h1, p1] = KEYS[i + 1];
      if (h >= h0 && h <= h1) {
        const t = h1 === h0 ? 0 : (h - h0) / (h1 - h0);
        const out = {};
        for (const k in p0) out[k] = k === 'dark' ? p0.dark + (p1.dark - p0.dark) * t : lerpC(p0[k], p1[k], t);
        return out;
      }
    }
    return PAL_DAY;
  }
  const NIGHT = { earth: '#141E2B', landcover: '#1B2B22', park: '#1D3020', water: '#0F2C47', building: '#223144', buildingLine: '#33465F', roadCasing: '#0B1119', roadMajor: '#33465E', roadMinor: '#263448', highway: '#8A6A2F' , routeEdge: '#35B44A' };

  const TILE_BASE = window.__TILE_BASE__ || 'http://127.0.0.1:8897';
  const MAP_BASE = window.__MAP_BASE__ || null; // hosted mode: absolute URL of map-assets folder
  const ASSET = MAP_BASE || 'assets/';
  const ATTRIB = '© OpenStreetMap contributors · Protomaps';
  const CHINA_MAXZOOM = 8; // 全国底图 china.pmtiles 的 maxzoom = 8（瓦片组 CHINA-TILE-INFO.md 定版：z9 成品超体积硬限降档至 z8）；写高了会请求档案外层级拿到空瓦片。nat- 图层 maxzoom 11.4 靠 z8 瓦片 overzoom 放大渲染
  const NAT_MAXZOOM = 11.4; // nat- 图层统一上限：进城市档自动让位给城市源
  function makeStyle(key, P) {
    const src = MAP_BASE ? { type: 'vector', url: 'pmtiles://' + MAP_BASE + 'maps/' + key + '.pmtiles', maxzoom: 15, attribution: ATTRIB } : { type: 'vector', tiles: [TILE_BASE + '/' + key + '/{z}/{x}/{y}.mvt'], maxzoom: 15, attribution: ATTRIB };
    const natSrc = MAP_BASE ? { type: 'vector', url: 'pmtiles://' + MAP_BASE + 'maps/china.pmtiles', maxzoom: CHINA_MAXZOOM, attribution: ATTRIB } : { type: 'vector', tiles: [TILE_BASE + '/china/{z}/{x}/{y}.mvt'], maxzoom: CHINA_MAXZOOM, attribution: ATTRIB };
    return {
      version: 8,
      sky: { 'sky-color': '#6FA8DC', 'horizon-color': '#D9E8F2', 'fog-color': '#C7DCEC', 'fog-ground-blend': 0.18, 'horizon-fog-blend': 0.38, 'atmosphere-blend': 0.42 },
      glyphs: MAP_BASE ? MAP_BASE + 'fonts/{fontstack}/{range}.pbf' : location.origin + '/assets/fonts/{fontstack}/{range}.pbf',
      sources: { basemap: src, natmap: natSrc },
      layers: [
        { id: 'background', type: 'background', paint: { 'background-color': P.earth } },
        { id: 'nat-earth', type: 'fill', source: 'natmap', 'source-layer': 'earth', maxzoom: NAT_MAXZOOM, paint: { 'fill-color': P.earth } },
        { id: 'nat-landcover', type: 'fill', source: 'natmap', 'source-layer': 'landcover', maxzoom: NAT_MAXZOOM, paint: { 'fill-color': lcExpr(P), 'fill-opacity': 0.7 } },
        { id: 'nat-landuse', type: 'fill', source: 'natmap', 'source-layer': 'landuse', maxzoom: NAT_MAXZOOM, filter: ['in', ['get', 'kind'], ['literal', ['park', 'pitch', 'cemetery', 'nature_reserve', 'forest', 'grass', 'meadow']]], paint: { 'fill-color': parkExpr(P), 'fill-opacity': 0.92 } },
        { id: 'nat-water', type: 'fill', source: 'natmap', 'source-layer': 'water', maxzoom: NAT_MAXZOOM, paint: { 'fill-color': P.water } },
        { id: 'nat-water-line', type: 'line', source: 'natmap', 'source-layer': 'water', maxzoom: NAT_MAXZOOM, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': shadeOf(P.water, 0.66), 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 10, 1.1, 11.4, 1.5] } },
        { id: 'nat-boundaries', type: 'line', source: 'natmap', 'source-layer': 'boundaries', maxzoom: NAT_MAXZOOM, filter: ['in', ['get', 'kind'], ['literal', ['country', 'region']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#9A8F76', 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['zoom'], 3.6, 0.8, 7, 1.4, 11.4, 2.2] } },
        { id: 'nat-roads-highway', type: 'line', source: 'natmap', 'source-layer': 'roads', maxzoom: NAT_MAXZOOM, filter: ['==', ['get', 'kind'], 'highway'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': P.highway, 'line-width': ['interpolate', ['linear'], ['zoom'], 3.6, 0.6, 7, 1.4, 10, 2.4, 11.4, 3.4] } },
        { id: 'nat-roads-major', type: 'line', source: 'natmap', 'source-layer': 'roads', maxzoom: NAT_MAXZOOM, filter: ['==', ['get', 'kind'], 'major_road'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': P.roadMajor, 'line-width': ['interpolate', ['linear'], ['zoom'], 3.6, 0.4, 7, 1, 10, 1.8, 11.4, 2.6] } },
        { id: 'nat-labels-places', type: 'symbol', source: 'natmap', 'source-layer': 'places', minzoom: 3.5, maxzoom: NAT_MAXZOOM, filter: ['in', ['get', 'kind'], ['literal', ['country', 'state', 'city', 'town']]], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 7, 12.5, 10, 14, 11.4, 14.5], 'text-padding': 2 }, paint: { 'text-color': '#66583F', 'text-halo-color': '#F7F3E8', 'text-halo-width': 1.4 } },
        { id: 'earth', type: 'fill', source: 'basemap', 'source-layer': 'earth', paint: { 'fill-color': P.earth } },
        { id: 'landcover', type: 'fill', source: 'basemap', 'source-layer': 'landcover', paint: { 'fill-color': lcExpr(P), 'fill-opacity': 0.72 } },
        { id: 'landuse', type: 'fill', source: 'basemap', 'source-layer': 'landuse', filter: ['in', ['get', 'kind'], ['literal', ['park', 'pitch', 'cemetery', 'nature_reserve', 'forest', 'grass', 'meadow']]], paint: { 'fill-color': parkExpr(P), 'fill-opacity': 0.94 } },
        { id: 'landuse-line', type: 'line', source: 'basemap', 'source-layer': 'landuse', minzoom: 12.6, filter: ['in', ['get', 'kind'], ['literal', ['park', 'pitch', 'cemetery', 'nature_reserve', 'forest', 'grass', 'meadow']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': shadeOf(P.park, 0.66), 'line-opacity': 0.6, 'line-width': ['interpolate', ['linear'], ['zoom'], 12.6, 0.7, 14, 1.2, 16, 1.8] } },
        { id: 'water', type: 'fill', source: 'basemap', 'source-layer': 'water', paint: { 'fill-color': P.water } },
        { id: 'water-shine', type: 'line', source: 'basemap', 'source-layer': 'water', minzoom: 11.5, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': lerpC(P.water, '#FFFFFF', 0.55), 'line-opacity': 0.4, 'line-blur': 3.5, 'line-width': ['interpolate', ['linear'], ['zoom'], 11.5, 2.5, 13, 4.5, 15, 7, 16.5, 10] } },
        { id: 'water-line', type: 'line', source: 'basemap', 'source-layer': 'water', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': shadeOf(P.water, 0.62), 'line-opacity': 0.85, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.9, 13, 1.5, 15, 2.2] } },
        { id: 'buildings', type: 'fill', source: 'basemap', 'source-layer': 'buildings', minzoom: 13.2, filter: ['!=', ['get', 'kind'], 'address'], paint: { 'fill-color': P.building, 'fill-outline-color': P.buildingLine, 'fill-opacity': 0.9 } },
        { id: 'b3-shadow', type: 'fill', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['!=', ['get', 'kind'], 'address'], layout: { visibility: 'none' }, paint: { 'fill-color': ['interpolate', ['linear'], ['coalesce', ['get', 'height'], 14], 0, 'rgba(42,52,66,0.5)', 35, 'rgba(42,52,66,0.72)', 90, 'rgba(36,46,60,0.9)', 160, 'rgba(30,40,54,1)'], 'fill-opacity': 0.42, 'fill-translate': [-10, -6], 'fill-translate-anchor': 'map' } },
        // v2.34 天际线层次①真实高层雾晕剪影：55 米以上楼体同轮廓再挤出一层高出
        // 14 米的低对比雾色体量，顶部一截淡出在雾色里，与近景实楼拉开前后层次；
        // 颜色随雾色走（applyCycle），14.4 级后淡出，贴近时不糊楼。近似示意，图例见 crBlockNote。
        { id: 'b3-skyline-halo', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.0, maxzoom: 14.45, filter: ['all', ['!=', ['get', 'kind'], 'address'], ['>=', ['coalesce', ['get', 'height'], 0], 55]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': '#C7DCEC', 'fill-extrusion-height': HEXAG(['+', ['get', 'height'], 14]), 'fill-extrusion-base': 0, 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 12.0, 0, 12.6, 0.3, 13.8, 0.22, 14.45, 0], 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-base', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['!=', ['get', 'kind'], 'address'], ['!', ['in', ['get', 'kind_detail'], ['literal', ['office', 'commercial', 'retail', 'hotel', 'residential', 'apartments', 'dormitory']]]], ['<', ['coalesce', ['get', 'height'], 0], 55], ['==', ['%', ['coalesce', ['id'], 0], 3], 0]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': baseRampExpr({ extBase: '#B49B6E', extResi: '#AC8F63', extOffice: '#4E7FAE', extLandmark: '#38679C' }), 'fill-extrusion-height': HGT(26, 18), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.98, 'fill-extrusion-vertical-gradient': true } },
        // v3.59 无类型高层（55–110m）单独一层套玻璃幕墙立面，不再与城中村低层共用密窗图案
        { id: 'b3-base-hi', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['!=', ['get', 'kind'], 'address'], ['!', ['in', ['get', 'kind_detail'], ['literal', ['office', 'commercial', 'retail', 'hotel', 'residential', 'apartments', 'dormitory']]]], ['>=', ['coalesce', ['get', 'height'], 0], 55], ['<', ['coalesce', ['get', 'height'], 0], 110]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#4E7FAE'), 'fill-extrusion-height': HGT(76, 18), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.98, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-base2', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['!=', ['get', 'kind'], 'address'], ['!', ['in', ['get', 'kind_detail'], ['literal', ['office', 'commercial', 'retail', 'hotel', 'residential', 'apartments', 'dormitory']]]], ['<', ['coalesce', ['get', 'height'], 0], 55], ['==', ['%', ['coalesce', ['id'], 0], 3], 1]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': baseRampExpr({ extBase: '#B49B6E', extResi: '#AC8F63', extOffice: '#4E7FAE', extLandmark: '#38679C' }), 'fill-extrusion-height': HGT(26, 18), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.98, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-base3', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['!=', ['get', 'kind'], 'address'], ['!', ['in', ['get', 'kind_detail'], ['literal', ['office', 'commercial', 'retail', 'hotel', 'residential', 'apartments', 'dormitory']]]], ['<', ['coalesce', ['get', 'height'], 0], 55], ['==', ['%', ['coalesce', ['id'], 0], 3], 2]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': baseRampExpr({ extBase: '#B49B6E', extResi: '#AC8F63', extOffice: '#4E7FAE', extLandmark: '#38679C' }), 'fill-extrusion-height': HGT(26, 18), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.98, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-resi', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['in', ['get', 'kind_detail'], ['literal', ['residential', 'apartments', 'dormitory']]], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 0]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#AC8F63'), 'fill-extrusion-height': HGT(48, 24), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-resi2', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['in', ['get', 'kind_detail'], ['literal', ['residential', 'apartments', 'dormitory']]], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 1]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#AC8F63'), 'fill-extrusion-height': HGT(48, 24), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-resi3', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['in', ['get', 'kind_detail'], ['literal', ['residential', 'apartments', 'dormitory']]], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 2]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#AC8F63'), 'fill-extrusion-height': HGT(48, 24), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-hotel', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.3, filter: ['all', ['==', ['get', 'kind_detail'], 'hotel'], ['<', ['coalesce', ['get', 'height'], 0], 110]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#9C7350'), 'fill-extrusion-height': HGT(56, 20), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.97, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-comm', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['in', ['get', 'kind_detail'], ['literal', ['commercial', 'retail']]], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 0]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#B8642A'), 'fill-extrusion-height': HGT(30, 14), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.98, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-comm2', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['in', ['get', 'kind_detail'], ['literal', ['commercial', 'retail']]], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 1]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#B8642A'), 'fill-extrusion-height': HGT(30, 14), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.98, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-comm3', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.4, filter: ['all', ['in', ['get', 'kind_detail'], ['literal', ['commercial', 'retail']]], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 2]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#B8642A'), 'fill-extrusion-height': HGT(30, 14), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.98, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-office', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.3, filter: ['all', ['==', ['get', 'kind_detail'], 'office'], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 0]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#4E7FAE'), 'fill-extrusion-height': HGT(80, 26), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.97, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-office2', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.3, filter: ['all', ['==', ['get', 'kind_detail'], 'office'], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 1]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#4E7FAE'), 'fill-extrusion-height': HGT(80, 26), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.97, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-office3', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.3, filter: ['all', ['==', ['get', 'kind_detail'], 'office'], ['<', ['coalesce', ['get', 'height'], 0], 110], ['==', ['%', ['coalesce', ['id'], 0], 3], 2]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#4E7FAE'), 'fill-extrusion-height': HGT(80, 26), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.97, 'fill-extrusion-vertical-gradient': true } },
        { id: 'b3-landmark', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 12.2, filter: ['>=', ['coalesce', ['get', 'height'], 0], 110], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': shadeExpr('#38679C'), 'fill-extrusion-height': HEXAG(['get', 'height']), 'fill-extrusion-base': HEXAG(['coalesce', ['get', 'min_height'], 0]), 'fill-extrusion-opacity': 0.99, 'fill-extrusion-vertical-gradient': true } },
        // v2.32 立面细节（同源派生、minzoom 门控控成本）：裙楼基座边线（同轮廓线宽溢出楼体外，
        // 读作低层基座/临街裙楼的石材收边）、屋顶盖（高层顶部 +2.2m 灰调盖层，读作女儿墙与
        // 屋顶设备体量近似）、人行道边线（比路面宽一圈的浅色铺装，中心被路面盖住只露两侧）。
        // 均为近似示意，图例见 crBlockNote；不新增数据源、不改瓦片。
        { id: 'b3-podium', type: 'line', source: 'basemap', 'source-layer': 'buildings', minzoom: 13.4, filter: ['all', ['!=', ['get', 'kind'], 'address'], ['any', ['>=', ['coalesce', ['get', 'height'], 0], 24], ['in', ['get', 'kind_detail'], ['literal', ['commercial', 'retail', 'office', 'hotel']]]]], layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'kind_detail'], ['commercial', 'retail'], '#8A6A4A', 'office', '#4E6E8E', 'hotel', '#7A5A44', '#6E6250'], 'line-opacity': 0.88, 'line-width': ['interpolate', ['linear'], ['zoom'], 13.8, 2.8, 15, 5.6, 16.5, 8.5], 'line-gap-width': ['interpolate', ['linear'], ['zoom'], 13.8, 1.6, 15, 3.2, 16.5, 5] } },
        { id: 'b3-roof', type: 'fill-extrusion', source: 'basemap', 'source-layer': 'buildings', minzoom: 13.4, filter: ['all', ['!=', ['get', 'kind'], 'address'], ['>=', ['coalesce', ['get', 'height'], 0], 26]], layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': roofToneExpr(0), 'fill-extrusion-height': roofHeightExpr(), 'fill-extrusion-base': HEXAG(['get', 'height']), 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } },
        // v2.33 道路绿化带示意：比人行道宽一圈的绿带压在路面之下，只露两侧；
        // 行道树点阵在 setupGameLayers 的 trees 层。均为绿化示意，图例见 crBlockNote。
        { id: 'green-belt', type: 'line', source: 'basemap', 'source-layer': 'roads', minzoom: 13.4, filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': shadeOf(P.park, 0.82), 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['zoom'], 13.4, 9.5, 15, 14.5, 16.5, 20] } },
        { id: 'road-sidewalk', type: 'line', source: 'basemap', 'source-layer': 'roads', minzoom: 13.6, filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#D8CBA8', 'line-opacity': 0.5, 'line-width': ['interpolate', ['linear'], ['zoom'], 13.6, 7.5, 15, 11, 16.5, 15.5], 'line-dasharray': SIDEWALK_DASH } },
        { id: 'casing-highway', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'highway'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': shadeOf(P.roadCasing, 0.82), 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2.6, 12, 4.4, 13.5, 7.6, 15, 12.5, 16.5, 18] } },
        { id: 'casing-major', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'major_road'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': P.roadCasing, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2.0, 12, 3.4, 13.5, 6.0, 15, 10, 16.5, 14.5] } },
        { id: 'casing-minor', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['all', ['==', ['get', 'kind'], 'minor_road'], ['!', ['in', ['get', 'kind_detail'], ['literal', ['residential', 'unclassified', 'service', 'living_street', 'road']]]]], minzoom: 12.8, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': shadeOf(P.roadCasing, 1.12), 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['zoom'], 12.8, 1.5, 14, 3.2, 15, 5.2, 16.5, 8] } },
        { id: 'paths-green', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'path'], minzoom: 14, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': P.routeEdge, 'line-width': ['interpolate', ['linear'], ['zoom'], 14.5, 1.2, 17, 3], 'line-opacity': 0.78 } },
        { id: 'roads-highway', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'highway'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': P.highway, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.9, 12, 3.2, 13.5, 5.6, 15, 9, 16.5, 13.5] } },
        { id: 'roads-major', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'major_road'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': P.roadMajor, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.4, 12, 2.4, 13.5, 4.4, 15, 7.4, 16.5, 10.5] } },
        { id: 'roads-minor', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['all', ['==', ['get', 'kind'], 'minor_road'], ['!', ['in', ['get', 'kind_detail'], ['literal', ['residential', 'unclassified', 'service', 'living_street', 'road']]]]], minzoom: 13.0, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': P.roadMinor, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.9, 14, 2.0, 15, 3.6, 16.5, 5.4] } },
        { id: 'roads-local', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['all', ['==', ['get', 'kind'], 'minor_road'], ['in', ['get', 'kind_detail'], ['literal', ['residential', 'unclassified', 'service', 'living_street', 'road']]]], minzoom: 14.2, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#E2DAC6', 'line-width': ['interpolate', ['linear'], ['zoom'], 14.2, 0.6, 15.5, 1.4, 16.5, 2.3] } },
        // v2.32 道路标线：主干道中心车道虚线 + 斑马线近似（沿路周期性横带，只在贴近时出现；
        // 横带位置不与真实路口一一对应，属示意，图例已标注）
        { id: 'road-lane', type: 'line', source: 'basemap', 'source-layer': 'roads', minzoom: 13.8, filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]], layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': '#E8E2D2', 'line-opacity': 0.55, 'line-width': ['interpolate', ['linear'], ['zoom'], 13.8, 0.9, 15, 1.3, 16.5, 1.8], 'line-gap-width': LANE_GAP, 'line-dasharray': [2.2, 2.4] } },
        { id: 'road-crossing', type: 'line', source: 'basemap', 'source-layer': 'roads', minzoom: 14.6, filter: ['==', ['get', 'kind'], 'major_road'], layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': '#F2EEE2', 'line-opacity': 0.38, 'line-width': ['interpolate', ['linear'], ['zoom'], 14.6, 5.2, 15.5, 7.6, 16.5, 9.6], 'line-dasharray': [0.32, 5.5] } },
        { id: 'streetglow', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#F2B25C', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 5, 14, 9, 16, 15], 'line-blur': 6, 'line-opacity': 0 } },
        // v2.32 临街招牌近似：商业/酒店/高层楼体轮廓一圈彩色光条（id 五色轮换），
        // 白天淡、夜间在 applyCycle 里提亮加辉光；位置在楼脚临街面，属示意
        { id: 'b3-sign', type: 'line', source: 'basemap', 'source-layer': 'buildings', minzoom: 14, filter: ['all', ['!=', ['get', 'kind'], 'address'], ['any', ['in', ['get', 'kind_detail'], ['literal', ['commercial', 'retail', 'hotel']]], ['>=', ['coalesce', ['get', 'height'], 0], 60]]], layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': signToneExpr(), 'line-opacity': 0.55, 'line-blur': 0, 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 1.8, 15.5, 3, 16.5, 4], 'line-dasharray': [2.8, 1.1] } },
        { id: 'labels-water', type: 'symbol', source: 'basemap', 'source-layer': 'water', minzoom: 11, filter: ['has', 'name'], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10.5, 13, 12, 15, 13], 'text-letter-spacing': 0.08, 'text-padding': 3 }, paint: { 'text-color': '#4E7CA6', 'text-halo-color': '#EAF2F9', 'text-halo-width': 1.2 } },
        { id: 'transit-casing', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'rail'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#F7F3E8', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2.4, 15, 4.4], 'line-opacity': 0.9 } },
        { id: 'transit-subway', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['all', ['==', ['get', 'kind'], 'rail'], ['==', ['get', 'kind_detail'], 'subway']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['case', ['in', '18号线', ['coalesce', ['get', 'name'], '']], '#004B8D', ['in', '13号线', ['coalesce', ['get', 'name'], '']], '#808000', ['in', '14号线', ['coalesce', ['get', 'name'], '']], '#B8860B', ['in', '21号线', ['coalesce', ['get', 'name'], '']], '#7D55C7', ['in', '22号线', ['coalesce', ['get', 'name'], '']], '#004B8D', ['in', '11号线', ['coalesce', ['get', 'name'], '']], '#E8B400', ['in', '10号线', ['coalesce', ['get', 'name'], '']], '#C3A6E0', ['in', '12号线', ['coalesce', ['get', 'name'], '']], '#7BA05B', ['in', '1号线', ['coalesce', ['get', 'name'], '']], '#F3D03E', ['in', '2号线', ['coalesce', ['get', 'name'], '']], '#00629B', ['in', '3号线', ['coalesce', ['get', 'name'], '']], '#ED8B16', ['in', '4号线', ['coalesce', ['get', 'name'], '']], '#008C4C', ['in', '5号线', ['coalesce', ['get', 'name'], '']], '#D2232A', ['in', '6号线', ['coalesce', ['get', 'name'], '']], '#80225F', ['in', '7号线', ['coalesce', ['get', 'name'], '']], '#97C941', ['in', '8号线', ['coalesce', ['get', 'name'], '']], '#009E96', ['in', '9号线', ['coalesce', ['get', 'name'], '']], '#7EC8E3', ['in', '广佛', ['coalesce', ['get', 'name'], '']], '#8CC63E', ['in', '旅客自动输送', ['coalesce', ['get', 'name'], '']], '#A8B8C8', '#3E6FA8'], 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.8, 15, 3.2] } },
        { id: 'transit-rail', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['all', ['==', ['get', 'kind'], 'rail'], ['!=', ['get', 'kind_detail'], 'subway']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#8A8F96', 'line-width': 1.6, 'line-dasharray': [3, 2] } },
        { id: 'labels-roads', type: 'symbol', source: 'basemap', 'source-layer': 'roads', minzoom: 12, filter: ['all', ['has', 'name'], ['in', ['get', 'kind'], ['literal', ['highway', 'major_road', 'minor_road']]]], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'symbol-placement': 'line', 'symbol-spacing': 340, 'text-padding': 2, 'text-size': ['interpolate', ['linear'], ['zoom'], 12, ['match', ['get', 'kind'], 'highway', 11, 'major_road', 10, 8.5], 13.5, ['match', ['get', 'kind'], 'highway', 12.5, 'major_road', 11, 9], 15, ['match', ['get', 'kind'], 'highway', 13.5, 'major_road', 12, 9.5], 17, ['match', ['get', 'kind'], 'highway', 15, 'major_road', 13, 10.5]], 'text-max-angle': 30 }, paint: { 'text-color': '#8A7F63', 'text-halo-color': '#F7F3E8', 'text-halo-width': 1.3 } },
        { id: 'labels-places', type: 'symbol', source: 'basemap', 'source-layer': 'places', minzoom: 9, filter: ['in', ['get', 'kind'], ['literal', ['city', 'town', 'suburb', 'neighbourhood', 'quarter', 'village', 'hamlet', 'locality']]], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 11.5, 12.5, 13, 14, 14.5, 16, 16], 'text-padding': 2 }, paint: { 'text-color': '#66583F', 'text-halo-color': '#F7F3E8', 'text-halo-width': 1.4 } },
        { id: 'labels-pois', type: 'symbol', source: 'basemap', 'source-layer': 'pois', minzoom: 13.8, filter: ['all', ['has', 'name'], ['in', ['get', 'kind'], ['literal', ['restaurant', 'cafe', 'fast_food', 'convenience', 'supermarket', 'bakery', 'bank', 'pharmacy', 'hotel', 'mall', 'company', 'office', 'residential', 'shop', 'store', 'bar', 'marketplace', 'fuel', 'parking', 'department_store']]]], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 13.8, 9.5, 15, 10.5], 'text-padding': ['interpolate', ['linear'], ['zoom'], 13.8, 7, 14.6, 4, 15.5, 2.5], 'symbol-sort-key': ['match', ['get', 'kind'], ['mall', 'department_store', 'marketplace', 'hotel'], 0, ['bank', 'supermarket'], 1, 2] }, paint: { 'text-color': '#7A6A4F', 'text-halo-color': '#F7F3E8', 'text-halo-width': 1.4 } },
        { id: 'labels-civic', type: 'symbol', source: 'basemap', 'source-layer': 'pois', minzoom: 13.2, filter: ['all', ['has', 'name'], ['in', ['get', 'kind'], ['literal', ['school', 'kindergarten', 'university', 'college', 'hospital', 'clinic', 'doctors', 'library', 'museum', 'theatre', 'cinema', 'sports_centre', 'stadium', 'park', 'police', 'fire_station', 'post_office', 'bus_station', 'station', 'subway_entrance', 'government', 'community_centre', 'place_of_worship', 'townhall']]]], layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 13.2, 10, 15, 11], 'text-padding': ['interpolate', ['linear'], ['zoom'], 13.2, 7, 14.4, 4, 15.5, 2.5], 'symbol-sort-key': ['match', ['get', 'kind'], ['station', 'bus_station', 'subway_entrance', 'stadium'], 0, ['hospital', 'university', 'school', 'park'], 1, 2] }, paint: { 'text-color': '#4E7A51', 'text-halo-color': '#F7F3E8', 'text-halo-width': 1.4 } }
      ]
    };
  }
  let lastCycleH = -9, lastCycleAt = 0;
  // v2.30 昼夜过渡动画：hour 是游戏时钟真值（壳层 syncClock 写入），dispHour 是画面实际
  // 显示的时刻——每帧向 hour 平滑靠拢（指数趋近 + 限速，见 loop），调色/天空/光照/灯光
  // 全部按 dispHour 算。跨昼夜、读档跳时、快进时光线都是渐变而非瞬间跳变；
  // 正常走时 dispHour 只落后真值几秒游戏时间，不影响经营时钟与 tick。
  let dispHour = null, curDark = 0, lastDispT = 0;
  function applyCycle() {
    if (!map) return;
    const dh = dispHour == null ? hour : dispHour;
    const P = paletteAt(dh);
    curDark = P.dark;
    // v2.33 玻璃幕墙反射近似：太阳进程 frSun 与低太阳暖度 warmSun 统一在此算，
    // 光照/天空/幕墙色调/窗格高光带共用同一口径，随 dispHour 连续变化。
    const frSun = Math.max(0, Math.min(1, (dh - curSun.sunrise) / Math.max(0.5, curSun.sunset - curSun.sunrise)));
    const elevSun = Math.sin(frSun * Math.PI);
    const warmSun = P.dark >= 1 ? 0 : Math.max(0, 1 - elevSun * 1.6);
    const SMUL = { '春': { park: [1.03, 1.09, 0.9], lc: [1.02, 1.07, 0.92], earth: [1.0, 1.01, 0.98] }, '夏': { park: [0.9, 1.06, 0.82], lc: [0.92, 1.04, 0.85], earth: [1.01, 1.0, 0.96] }, '秋': { park: [1.22, 1.03, 0.68], lc: [1.16, 1.02, 0.74], earth: [1.04, 1.0, 0.92] }, '冬': { park: [0.93, 0.97, 1.03], lc: [0.94, 0.97, 1.02], earth: [0.97, 0.99, 1.05] } }[curSeason];
    if (SMUL) { P.park = mulC(P.park, SMUL.park); P.landcover = mulC(P.landcover, SMUL.lc); P.earth = mulC(P.earth, SMUL.earth); }
    if (curSeason === '冬' && curLat > 33) P.water = lerpC(P.water, '#C3D8E2', 0.45);
    snowF += ((WXS[wxIdx].k === 'snow' ? 1 : 0) - snowF) * 0.02;
    wetF += ((WXS[wxIdx].k === 'rain' || WXS[wxIdx].k === 'storm' ? 1 : 0) - wetF) * 0.03;
    if (snowF > 0.02) { P.earth = lerpC(P.earth, '#EDEEF0', snowF * 0.45); P.park = lerpC(P.park, '#E4E9E4', snowF * 0.5); P.landcover = lerpC(P.landcover, '#E6EBE6', snowF * 0.45); P.extResi = lerpC(P.extResi, '#F2F3F5', snowF * 0.3); P.extBase = lerpC(P.extBase, '#EFF0F2', snowF * 0.3); }
    if (wetF > 0.02) P.earth = lerpC(P.earth, shadeOf(P.earth, 0.8), wetF * 0.45);
    // 图层不存在时不调 setPaintProperty：MapLibre 会对不存在的图层直接报 console error（try/catch 拦不住它内部的 fire），
    // 昼夜调色跑在 rAF 循环里，地图重建、图层未建好时都会撞上；图层本身在 setupGameLayers 里建，这里只加存在性判断。
    const set = (id, prop, v) => { try { if (map.getLayer(id)) map.setPaintProperty(id, prop, v); } catch (e) {} };
    set('background', 'background-color', P.earth); set('earth', 'fill-color', P.earth); set('landcover', 'fill-color', lcExpr(P));
    set('landuse', 'fill-color', parkExpr(P)); set('landuse-line', 'line-color', shadeOf(P.park, 0.66)); set('landuse-line', 'line-opacity', 0.6 - P.dark * 0.3);
    set('water', 'fill-color', P.water); set('water-line', 'line-color', shadeOf(P.water, 0.62));
    set('water-shine', 'line-color', lerpC(P.water, lerpC('#FFFFFF', '#9FC4E8', P.dark), 0.38 - P.dark * 0.14)); set('water-shine', 'line-opacity', 0.28 - P.dark * 0.16);
    // 全国底图基础层同步同一套昼夜调色
    set('nat-earth', 'fill-color', P.earth); set('nat-landcover', 'fill-color', lcExpr(P));
    set('nat-landuse', 'fill-color', parkExpr(P)); set('nat-water', 'fill-color', P.water); set('nat-water-line', 'line-color', shadeOf(P.water, 0.66));
    set('nat-roads-highway', 'line-color', P.highway); set('nat-roads-major', 'line-color', P.roadMajor);
    set('nat-labels-places', 'text-color', P.lbPlace); set('nat-labels-places', 'text-halo-color', P.lbHalo);
    set('buildings', 'fill-color', P.building); set('buildings', 'fill-outline-color', P.buildingLine);
    set('roads-highway', 'line-color', P.highway);
    set('roads-major', 'line-color', P.roadMajor); set('roads-minor', 'line-color', P.roadMinor);
    set('casing-highway', 'line-color', shadeOf(P.roadCasing, 0.82)); set('casing-major', 'line-color', P.roadCasing); set('casing-minor', 'line-color', shadeOf(P.roadCasing, 1.12)); set('paths-green', 'line-color', P.routeEdge); set('roads-local', 'line-color', P.roadLocal);
    set('transit-casing', 'line-color', P.lbHalo);
    for (const id of ['b3-base', 'b3-base2', 'b3-base3']) set(id, 'fill-extrusion-color', baseRampExpr(P)); set('b3-base-hi', 'fill-extrusion-color', shadeExpr(lerpC(P.extOffice, '#9FC6E8', 0.3 * (1 - P.dark)))); for (const id of ['b3-resi', 'b3-resi2', 'b3-resi3']) set(id, 'fill-extrusion-color', shadeExpr(P.extResi));
    set('b3-hotel', 'fill-extrusion-color', shadeExpr(P.extHotel)); for (const id of ['b3-comm', 'b3-comm2', 'b3-comm3']) set(id, 'fill-extrusion-color', shadeExpr(P.extComm));
    // 幕墙色调：写字楼/地标高层白天向通透蓝灰靠，低太阳时向暖金反射靠，入夜回深蓝
    const glassDay = lerpC(P.extOffice, '#9FC6E8', 0.38 * (1 - P.dark));
    const glassWarm = lerpC(glassDay, '#E8A85C', warmSun * 0.28 * (1 - P.dark));
    for (const id of ['b3-office', 'b3-office2', 'b3-office3']) set(id, 'fill-extrusion-color', shadeExpr(glassWarm));
    set('b3-landmark', 'fill-extrusion-color', shadeExpr(lerpC(lerpC(P.extLandmark, '#8FB8DE', 0.34 * (1 - P.dark)), '#DE9A4E', warmSun * 0.26 * (1 - P.dark))));
    try {
      // 光照连续过渡：太阳方位/高度/强度/颜色按暗度向夜间月光插值，黄昏与黎明不再二值跳变
      const fr = frSun;
      const elev = elevSun;
      const azDay = 95 + fr * 170, polDay = Math.max(20, 90 - elev * curSun.maxElev * 0.85);
      const az = azDay + (305 - azDay) * P.dark, pol = polDay + (42 - polDay) * P.dark;
      map.setLight({ anchor: 'viewport', color: lerpC(lerpC('#FFD9A3', '#FFF1DC', elev), '#54678C', P.dark), intensity: 0.98 - P.dark * 0.52, position: [1.5, az, pol] });
      // 地面投影随太阳走：清晨影子朝西偏北、正午收短朝北、黄昏朝东偏北，低太阳影子拉长（屏幕像素近似，只多一层同源填充）；入夜后收成淡影
      const L = 20 - elev * 10;
      const txDay = Math.round((fr - 0.5) * 2 * L), tyDay = -Math.round((0.35 + elev * 0.65) * L * 0.55);
      set('b3-shadow', 'fill-translate', [Math.round(txDay + (5 - txDay) * P.dark), Math.round(tyDay + (-3 - tyDay) * P.dark)]);
      set('b3-shadow', 'fill-opacity', (0.34 + elev * 0.16) * (1 - P.dark) + 0.14 * P.dark);
    } catch (e) {}
    // 大气透视：天空/地平线/雾色随游戏时间走（白天远楼淡入天色、黄昏转暖、夜间深蓝），
    // 再叠一层顶部雾渐变压远景；只改天空参数与一个 div 的透明度，不新增图层、不掉帧。
    try {
      const warm = warmSun;
      const skyC = lerpC(lerpC('#5FA8E6', '#E8B27D', warm * 0.75), '#0B1626', P.dark);
      const horC = lerpC(lerpC('#E6F0F5', '#F2C894', warm * 0.8), '#1B2C44', P.dark);
      const fogC = lerpC(lerpC('#D3E2EC', '#EBC9A0', warm * 0.7), '#132238', P.dark);
      if (map.setSky) map.setSky({ 'sky-color': skyC, 'horizon-color': horC, 'fog-color': fogC, 'fog-ground-blend': 0.18, 'horizon-fog-blend': 0.38, 'atmosphere-blend': 0.42 - P.dark * 0.24 });
      if (atmoEl) {
        atmoEl.style.background = 'linear-gradient(180deg,' + fogC + '38 0%,' + fogC + '18 30%,transparent 54%),radial-gradient(120% 90% at 50% 42%,transparent 62%,rgba(4,10,20,' + (0.05 + P.dark * 0.22).toFixed(2) + ') 100%)';
        atmoEl.style.opacity = (0.34 - P.dark * 0.14).toFixed(2);
      }
      // 窗格三态：玻璃高层（写字楼/地标/无类型高层所在的 b3-base）白天蓝灰高光带、
      // 晨昏暖金高光带、夜间窗光；住宅/商业/酒店只在昼夜两态间换，不带幕墙高光。
      const glassPhase = P.dark > 0.55 ? 'night' : warmSun > 0.35 ? 'dusk' : 'day';
      if (glassPhase !== lastWinNight && map.hasImage && map.hasImage('winpatNight')) {
        lastWinNight = glassPhase;
        // v3.59 分类型立面：城中村密窗/住宅阳台/商业底商/酒店石材/幕墙各用各的图案，
        // 夜间统一换亮窗图案；图案缺失（旧存档重建中）时回退旧 winpat，不报错不黑楼。
        const has = n => map.hasImage && map.hasImage(n);
        const patOf = day => glassPhase === 'night' ? 'winpatNight' : (has(day) ? day : 'winpat');
        const facadeMap = { 'b3-base': patOf('facade-village'), 'b3-base2': patOf('facade-village2'), 'b3-base3': patOf('facade-village3'),
          'b3-resi': patOf('facade-resi'), 'b3-resi2': patOf('facade-resi2'), 'b3-resi3': patOf('facade-resi3'),
          'b3-comm': patOf('facade-comm'), 'b3-comm2': patOf('facade-comm2'), 'b3-comm3': patOf('facade-comm3'), 'b3-hotel': patOf('facade-hotel'),
          'b3-base-hi': patOf(glassPhase === 'dusk' ? 'winpatGlassDusk' : 'facade-office2'), 'b3-office': patOf(glassPhase === 'dusk' ? 'winpatGlassDusk' : 'facade-office'), 'b3-office2': patOf(glassPhase === 'dusk' ? 'winpatGlassDusk' : 'facade-office2'), 'b3-office3': patOf(glassPhase === 'dusk' ? 'winpatGlassDusk' : 'facade-office3'), 'b3-landmark': patOf(glassPhase === 'dusk' ? 'winpatGlassDusk' : 'facade-office') };
        for (const id of Object.keys(facadeMap)) if (map.getLayer(id)) map.setPaintProperty(id, 'fill-extrusion-pattern', facadeMap[id]);
      }
    } catch (e) {}
    // 街区示意体量：始终比真实楼栋更浅、更透（真实楼栋不透明度 .96–.99），夜间转深蓝灰
    const bmBase = 0.8 * (1 - P.dark * 0.3);
    set('blockmass', 'fill-extrusion-opacity', ['interpolate', ['linear'], ['zoom'], 12.2, 0, 12.7, bmBase, 15.45, bmBase, 15.75, 0]);
    set('blockmass', 'fill-extrusion-color', ['interpolate', ['linear'], ['get', 'h'], 8, lerpC('#B08E5E', '#2C3E55', P.dark), 28, lerpC('#8E9CA4', '#364A63', P.dark), 46, lerpC('#6486A6', '#42597A', P.dark)]);
    // 道路车流光带：白天淡金、夜间亮金
    const flBase = 0.6 + P.dark * 0.35;
    set('traffic-flow', 'line-opacity', ['interpolate', ['linear'], ['zoom'], 11.6, 0, 12.2, flBase, 14.5, flBase, 16, flBase * 0.7]);
    set('traffic-flow', 'line-color', lerpC('#FFE9B8', '#FFC978', P.dark));
    // v2.31 夜间泛光近似：不新增图层/数据源，只把已有灯光层（街灯光晕 streetglow、
    // 车流光带底 traffic-glow、窗灯 winlights、商场光晕 mallglow、车灯 cars-glow）
    // 的 blur/半径/宽度随暗度连续放大，亮核外多一层柔边；白天 dark=0 时全部收回
    // 原基线（克制、不糊楼）。「夜间灯光」开关（layers.glow）只关泛光增量，
    // 关掉后回到 v2.30 的灯光强度，不灭灯。paint 设置仍走本函数既有限频。
    const dk = P.dark, dk2 = dk * dk;
    /* v2.44 夜景灯光秀：今晚开秀时泛光增量按编排强度放大，节日招牌染庆典色；
       编排与电费在 DynCity 演算，这里只上色。 */
    let showF = 1, festName = null;
    try {
      if (typeof DynCity !== 'undefined' && DynCity.lightShowPlan && DynCity.lightOnTonight && DynCity.lightOnTonight(day)) {
        const plan = DynCity.lightShowPlan({ day: day, hour: 20 });
        showF = 1 + 0.9 * (plan.intensity || 0); festName = plan.festival;
      }
    } catch (e) {}
    const glowF = layers.glow ? showF : 0;
    set('traffic-flow', 'line-blur', dk2 * 1.1 * glowF);
    set('traffic-glow', 'line-opacity', 0.06 + dk * 0.26 + dk2 * 0.08 * glowF);
    set('traffic-glow', 'line-blur', 4 + dk * 3 * glowF);
    set('traffic-glow', 'line-width', ['interpolate', ['linear'], ['zoom'], 11.6, 3 + dk * 1.5 * glowF, 13, 5 + dk * 2.5 * glowF, 15, 8 + dk * 3.5 * glowF]);
    set('streetglow', 'line-opacity', dk * 0.38 + dk2 * 0.14 * glowF);
    set('streetglow', 'line-blur', 6 + dk * 3.5 * glowF);
    set('streetglow', 'line-width', ['interpolate', ['linear'], ['zoom'], 12, 5 + dk * 2 * glowF, 14, 9 + dk * 3.5 * glowF, 16, 15 + dk * 5 * glowF]);
    set('winlights', 'circle-opacity', dk * (0.6 + 0.35 * glowF));
    set('winlights', 'circle-blur', 0.3 + dk * 0.45 * glowF);
    set('winlights', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 12, 1.6 + dk * 1.1 * glowF, 14, 2.4 + dk * 1.6 * glowF, 16, 3.4 + dk * 2.2 * glowF]);
    set('mallglow', 'circle-opacity', 0.07 + dk * 0.12 + dk2 * 0.08 * glowF);
    set('mallglow', 'circle-radius', 30 + dk * 12 * glowF);
    set('cars-glow', 'circle-opacity', dk * (0.28 + 0.3 * glowF));
    set('cars-glow', 'circle-blur', 0.55 + dk * 0.4 * glowF);
    set('cars-glow', 'circle-radius', 8 + dk * 5 * glowF);
    // v3.59 路灯昼夜：白天浅色灯头、入夜暖黄亮核+辉光（与夜间灯光开关同开同关辉光）
    set('street-lamp', 'circle-color', lerpC('#E8E2D2', '#FFC978', dk));
    set('street-lamp-glow', 'circle-opacity', dk * (0.34 + 0.3 * glowF));
    // v2.32 新图层昼夜：招牌夜间提亮+辉光（与「夜间灯光」开关同开同关辉光增量），
    // 裙楼/屋顶转深蓝灰，标线夜间靠反光提亮，人行道转暗
    set('b3-sign', 'line-opacity', 0.4 + dk * 0.58);
    set('b3-sign', 'line-color', festName ? '#E8452C' : signToneExpr());
    set('b3-sign', 'line-blur', dk2 * 1.7 * glowF);
    set('b3-podium', 'line-color', ['match', ['get', 'kind_detail'], ['commercial', 'retail'], lerpC('#9A7E62', '#4A3E30', dk), 'office', lerpC('#5E7E9E', '#2A3E52', dk), 'hotel', lerpC('#8E7260', '#3E322A', dk), lerpC('#7E7A70', '#33302A', dk)]);
    set('b3-roof', 'fill-extrusion-color', roofToneExpr(dk));
    set('road-lane', 'line-color', lerpC('#F5F3EA', '#FFE9B8', dk)); set('road-lane', 'line-opacity', 0.7 + dk * 0.2);
    set('road-crossing', 'line-opacity', 0.5 + dk * 0.2);
    set('road-sidewalk', 'line-color', lerpC('#D8D2C2', '#24344A', dk));
    set('green-belt', 'line-color', shadeOf(P.park, 0.82)); set('green-belt', 'line-opacity', 0.65 - dk * 0.3);
    set('trees', 'circle-color', treeToneExpr(dk));
    set('trees', 'circle-opacity', 0.92 - dk * 0.45);
    set('tree-canopy', 'fill-extrusion-color', treeToneExpr(dk));
    // v2.34 天际线/塔冠/桥梁/倒影昼夜：远景剪影与高层雾晕始终向当前雾色靠
    // （白天淡蓝、黄昏暖雾、夜间深蓝），低对比淡出；塔冠金顶在低太阳时吃暖光；
    // 桥面/桥塔入夜转深蓝灰，拉索夜间留一线暖光（与「夜间灯光」开关同开同关）；
    // 江面倒影带白天蓝灰、黄昏暖金、夜间沉金，透明度随暖度/暗度连续变化。
    // 全部是近似示意（图例见 crBlockNote），paint 仍走本函数既有限频，不新增图层请求。
    const fogTone = lerpC(lerpC('#D3E2EC', '#EBC9A0', warmSun * 0.7), '#132238', dk);
    const skyFade = 1 - dk * 0.25;
    set('b3-skyline-halo', 'fill-extrusion-color', fogTone);
    set('b3-skyline-halo', 'fill-extrusion-opacity', ['interpolate', ['linear'], ['zoom'], 12.0, 0, 12.6, 0.3 * skyFade, 13.8, 0.22 * skyFade, 14.45, 0]);
    set('skyline', 'fill-extrusion-color', ['match', ['get', 's'], 0, lerpC(fogTone, '#7E97AC', 0.38), 1, lerpC(fogTone, '#93A9BC', 0.3), lerpC(fogTone, '#6E8698', 0.42)]);
    set('skyline', 'fill-extrusion-opacity', ['interpolate', ['linear'], ['zoom'], 11.8, 0, 12.4, 0.46 * skyFade, 14.6, 0.4 * skyFade, 15.85, 0]);
    set('crowns', 'fill-extrusion-color', ['match', ['get', 'k'],
      0, lerpC(lerpC('#D9A84E', '#F2B25C', warmSun * 0.65), '#6E5630', dk),
      1, lerpC(lerpC('#7FA8CC', '#E8A85C', warmSun * 0.4), '#2C4258', dk),
      2, lerpC(lerpC('#C49A72', '#E0A868', warmSun * 0.45), '#4A3A2E', dk),
      lerpC(lerpC('#D8D2C2', '#EBC9A0', warmSun * 0.4), '#3E4A58', dk)]);
    set('bridges', 'fill-extrusion-color', ['match', ['get', 't'],
      0, lerpC('#D8D2C2', '#2E3E52', dk),
      1, lerpC(lerpC('#EFE6D2', '#F2C894', warmSun * 0.35), '#46586E', dk),
      lerpC(lerpC('#C9A86A', '#F2B25C', warmSun * 0.7), glowF ? '#FFC978' : '#8A6A3A', dk)]);
    const reflC = lerpC(lerpC('#BFD9EA', '#F2B25C', warmSun * 0.85), '#8A6A3A', dk);
    set('reflect', 'fill-color', reflC);
    set('reflect', 'fill-opacity', ['*', ['get', 'o'], +(0.3 + warmSun * 0.34 * (1 - dk) + dk * 0.16).toFixed(3)]);
    /* v2.94 地图渲染再靠一档 + v2.95 滨江/桥梁/立面材质深化：读
       DynCity.mapRenderPlan 编排给既有图层定色与强度，细节预算封顶
       只降不升；门店数与街区繁荣度读游戏真实账（无账时按 68 店
       保守预算），编排缺席时保持上面既有口径。不新增图层/请求。 */
    try {
      if (typeof DynCity !== 'undefined' && DynCity.mapRenderPlan) {
        let rpStores = 68, rpPros = 62;
        try {
          const list = (G() && G().state && G().state.stores && Array.isArray(G().state.stores.list)) ? G().state.stores.list : [];
          if (list.length) rpStores = list.filter(st => st && st.status !== '停业整顿' && st.status !== '已关闭').length;
          rpPros = streetNow().score;
        } catch (e) {}
        const rp = DynCity.mapRenderPlan({ hour: dh, day: day, zoom: map.getZoom ? map.getZoom() : 14, stores: rpStores, prosperity: rpPros, weather: WXS[wxIdx] && WXS[wxIdx].k, season: curSeason });
        set('b3-sign', 'line-opacity', Math.min(0.98, 0.25 + rp.sign.brightness * 0.73));
        set('b3-sign', 'line-blur', rp.sign.glow * 1.7 * glowF);
        set('road-lane', 'line-opacity', rp.road.major.markingOpacity);
        set('road-lane', 'line-color', rp.road.major.markingTone);
        set('road-crossing', 'line-opacity', rp.road.major.crosswalk ? rp.road.major.markingOpacity * 0.85 : 0);
        set('road-sidewalk', 'line-color', rp.road.major.sidewalkTone);
        set('tree-canopy', 'fill-extrusion-opacity', 0.72 + rp.green.canopyDensity * 0.28);
        set('trees', 'circle-opacity', (0.68 + rp.green.canopyDensity * 0.32) * (1 - dk * 0.4));
        set('skyline', 'fill-extrusion-opacity', ['interpolate', ['linear'], ['zoom'], 11.8, 0, 12.4, Math.min(0.55, rp.atmosphere.skylineOpacity * 1.25), 14.6, Math.min(0.5, rp.atmosphere.skylineOpacity * 1.15), 15.85, 0]);
        if (map.setSky) map.setSky({ 'sky-color': rp.atmosphere.skyTone, 'horizon-color': rp.atmosphere.horizonTone, 'fog-color': rp.atmosphere.fogTone, 'fog-ground-blend': 0.1 + rp.atmosphere.fogStrength * 0.18, 'horizon-fog-blend': 0.24 + rp.atmosphere.fogStrength * 0.18, 'atmosphere-blend': rp.atmosphere.atmosphereBlend });
        /* v2.95 立面材质分档：玻璃幕墙/石材/涂料分别定 b3-* 基色
           （玻璃再叠低太阳暖反射），裙楼石材边定色/透明度/宽度，
           亮窗随繁荣度定 winlights 强度与半径，塔冠随材质分色。 */
        if (rp.facadeMaterial) {
          const fm = rp.facadeMaterial;
          const glassTone = lerpC(lerpC(P.extOffice, fm.glass.tone, 0.22 + fm.glass.reflect * 0.38), '#E8A85C', warmSun * 0.24 * (1 - dk));
          for (const id of ['b3-office', 'b3-office2', 'b3-office3']) set(id, 'fill-extrusion-color', shadeExpr(glassTone));
          set('b3-landmark', 'fill-extrusion-color', shadeExpr(lerpC(shadeOf(glassTone, 0.84), '#DE9A4E', warmSun * 0.2 * (1 - dk))));
          set('b3-hotel', 'fill-extrusion-color', shadeExpr(lerpC(P.extHotel, fm.stone.tone, 0.42)));
          for (const id of ['b3-comm', 'b3-comm2', 'b3-comm3']) set(id, 'fill-extrusion-color', shadeExpr(lerpC(lerpC(P.extComm, fm.stone.tone, 0.32), '#D97E2B', 0.25 * (1 - dk))));
          for (const id of ['b3-resi', 'b3-resi2', 'b3-resi3']) set(id, 'fill-extrusion-color', shadeExpr(lerpC(P.extResi, fm.coating.tone, 0.42)));
          for (const id of ['b3-base', 'b3-base2', 'b3-base3']) set(id, 'fill-extrusion-color', baseRampExpr({ extBase: lerpC(P.extBase, fm.stone.tone, 0.28), extResi: lerpC(P.extResi, fm.coating.tone, 0.38), extOffice: glassTone, extLandmark: shadeOf(glassTone, 0.84) })); set('b3-base-hi', 'fill-extrusion-color', shadeExpr(glassTone));
          set('blockmass', 'fill-extrusion-color', ['interpolate', ['linear'], ['get', 'h'], 8, lerpC(shadeOf(fm.coating.tone, 0.76), '#2C3E55', dk * 0.7), 28, lerpC(shadeOf(lerpC(fm.coating.tone, fm.glass.tone, 0.45), 0.74), '#364A63', dk * 0.7), 46, lerpC(shadeOf(fm.glass.tone, 0.72), '#42597A', dk * 0.7)]);
          set('b3-podium', 'line-color', ['match', ['get', 'kind_detail'], ['commercial', 'retail'], fm.stone.podiumTone, 'office', lerpC(fm.glass.tone, fm.stone.podiumTone, 0.55), 'hotel', fm.stone.podiumTone, lerpC(fm.coating.tone, fm.stone.podiumTone, 0.6)]);
          set('b3-podium', 'line-opacity', fm.stone.podiumOpacity);
          set('b3-podium', 'line-width', ['interpolate', ['linear'], ['zoom'], 13.8, 2.8 * fm.stone.podiumWidthScale, 15, 5.6 * fm.stone.podiumWidthScale, 16.5, 8.5 * fm.stone.podiumWidthScale]);
          set('b3-podium', 'line-gap-width', ['interpolate', ['linear'], ['zoom'], 13.8, 1.6 * fm.stone.podiumWidthScale, 15, 3.2 * fm.stone.podiumWidthScale, 16.5, 5 * fm.stone.podiumWidthScale]);
          set('winlights', 'circle-opacity', Math.min(0.98, fm.glass.litRatio * (0.75 + 0.45 * glowF)));
          set('winlights', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 12, 1.6 * (0.8 + fm.glass.litRatio * 0.5), 14, 2.4 * (0.8 + fm.glass.litRatio * 0.5), 16, 3.4 * (0.8 + fm.glass.litRatio * 0.5)]);
          set('crowns', 'fill-extrusion-color', ['match', ['get', 'k'],
            0, lerpC(lerpC('#D9A84E', '#F2B25C', warmSun * 0.65), '#6E5630', dk),
            1, lerpC(glassTone, '#2C4258', dk * 0.55),
            2, lerpC(fm.stone.tone, '#4A3A2E', dk * 0.55),
            lerpC(fm.coating.tone, '#3E4A58', dk * 0.55)]);
        }
        /* v2.95 滨江：江面色、倒影带强度与色、岸线波光/步道灯带
           （water-shine 沿岸线光带）、堤岸收边（water-line）。 */
        if (rp.waterfront) {
          const wf = rp.waterfront;
          const waterTone = lerpC(P.water, wf.waterTone, 0.65);
          set('water', 'fill-color', waterTone); set('nat-water', 'fill-color', waterTone);
          set('reflect', 'fill-color', lerpC(wf.reflectTone, reflC, 0.45));
          set('reflect', 'fill-opacity', ['*', ['get', 'o'], +(0.14 + wf.sparkle * 0.36 + wf.reflection * 0.42).toFixed(3)]);
          set('water-shine', 'line-color', lerpC(lerpC(waterTone, '#FFFFFF', 0.4), wf.promenadeTone, 0.35 + wf.promenadeGlow * 0.55));
          set('water-shine', 'line-opacity', Math.min(0.85, 0.08 + wf.sparkle * 0.34 + wf.promenadeGlow * 0.38 * (layers.glow ? 1 : 0.35)));
          set('water-shine', 'line-blur', wf.promenadeBlur);
          set('water-shine', 'line-width', ['interpolate', ['linear'], ['zoom'], 11.5, 2.5 * (0.8 + wf.sparkle * 0.5 + wf.promenadeGlow * 0.4), 13, 4.5 * (0.8 + wf.sparkle * 0.5 + wf.promenadeGlow * 0.4), 15, 7 * (0.8 + wf.sparkle * 0.5 + wf.promenadeGlow * 0.4), 16.5, 10 * (0.8 + wf.sparkle * 0.5 + wf.promenadeGlow * 0.4)]);
          set('water-line', 'line-color', wf.embankmentTone);
          set('water-line', 'line-opacity', wf.embankmentOpacity);
          set('water-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 11, 0.9 * wf.embankmentWidthScale, 13, 1.5 * wf.embankmentWidthScale, 15, 2.2 * wf.embankmentWidthScale]);
        }
        /* v2.95 桥梁：桥面/桥塔/拉索/桥面灯带四类体量定色，拉索与
           灯带辉光随「夜间灯光」开关同开同关（关时压回桥面色）。 */
        if (rp.bridge) {
          const bp = rp.bridge;
          const cableC = lerpC(bp.cableTone, '#FFE9B8', bp.cableGlow * (layers.glow ? 0.7 : 0));
          const deckLightC = layers.glow ? bp.deckLightTone : lerpC(bp.deckLightTone, bp.deckTone, dk * 0.65);
          set('bridges', 'fill-extrusion-color', ['match', ['get', 't'],
            0, bp.deckTone,
            1, lerpC(bp.towerTone, '#F2C894', warmSun * 0.3 * (1 - dk)),
            2, cableC,
            3, deckLightC,
            cableC]);
        }
      }
    } catch (e) {}
    // 地名/徽章文字夜间多一圈柔光描边，与灯光同开同关
    for (const id of ['labels-places', 'labels-pois', 'labels-civic']) set(id, 'text-halo-blur', dk2 * 1.1 * glowF);
    for (const [id, c] of [['labels-roads', P.lbRoad], ['labels-places', P.lbPlace], ['labels-pois', P.lbPoi], ['labels-water', P.lbWater], ['labels-civic', P.lbCivic]]) {
      set(id, 'text-color', c); set(id, 'text-halo-color', P.lbHalo);
    }
  }
  function collectLights() {
    if (!map) return;
    try {
      const feats = map.querySourceFeatures('basemap', { sourceLayer: 'buildings' });
      const ctr = map.getCenter().toArray();
      const pts = []; const seen = new Set();
      for (const f of feats) {
        const pr = f.properties || {};
        const h = pr.height || (pr.kind_detail === 'office' ? 62 : pr.kind_detail === 'hotel' ? 45 : pr.kind_detail === 'residential' || pr.kind_detail === 'apartments' ? 24 : 0);
        if (h < 26 || !f.geometry) continue;
        const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : null;
        if (!ring || ring.length < 2) continue;
        let cx = 0, cy = 0; const n = Math.min(ring.length, 8);
        for (let i = 0; i < n; i++) { cx += ring[i][0]; cy += ring[i][1]; }
        cx /= n; cy /= n;
        const key = cx.toFixed(4) + ',' + cy.toFixed(4);
        if (seen.has(key)) continue; seen.add(key);
        pts.push({ c: [cx, cy], d: distM([cx, cy], ctr) });
      }
      pts.sort((a, b) => a.d - b.d);
      const src = map.getSource('winlights');
      if (src) src.setData({ type: 'FeatureCollection', features: pts.slice(0, 240).map(o => ({ type: 'Feature', geometry: { type: 'Point', coordinates: o.c }, properties: {} })) });
    } catch (e) {}
    const mg = map.getSource('mallglow');
    if (mg) mg.setData({ type: 'FeatureCollection', features: poiList.filter(x => x.cls === 'mall').map(x => ({ type: 'Feature', geometry: { type: 'Point', coordinates: x.coord }, properties: {} })) });
  }

  function hashN(str, salt) { let h = 7; const s = str + ':' + salt; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  const WXS = [
    { k: 'sun', name: '晴', icon: '☀', fx: '到店客流平稳' },
    { k: 'cloud', name: '多云', icon: '☁', fx: '客流无明显变化' },
    { k: 'rain', name: '小雨', icon: '🌧', fx: '外卖 +24% · 到店 -8%' },
    { k: 'storm', name: '暴雨', icon: '⛈', fx: '外卖 +45% · 到店 -22%' },
    { k: 'snow', name: '雪', icon: '❄', fx: '热饮火锅 +30% · 路况缓慢' },
    { k: 'fog', name: '雾', icon: '🌫', fx: '到店 -12% · 能见度低' }
  ];
  let map = null, cfg = null, cityCfg = null, isOpen = false, raf = 0;
  // ===== 首屏加载进度：由地图真实加载事件驱动（styledata / sourcedata / tile / idle），不再白屏干等 =====
  let loadEl = null, loadBarEl = null, loadSubEl = null, loadTiles = 0, loadPct = 0, loadDone = false, loadTimer = 0, loadHideTimer = 0;
  function loadEls() { if (!loadEl) { loadEl = overlay.querySelector('#crLoad'); loadBarEl = loadEl ? loadEl.querySelector('.cr-load-bar i') : null; loadSubEl = loadEl ? loadEl.querySelector('.cr-load-s') : null; } return loadEl; }
  function loadShow(sub, pct) {
    if (loadDone) return;
    const el = loadEls(); if (!el) return;
    el.classList.add('on');
    if (typeof pct === 'number') { loadPct = Math.max(loadPct, Math.min(100, pct)); if (loadBarEl) loadBarEl.style.width = loadPct + '%'; }
    if (sub && loadSubEl) loadSubEl.textContent = sub;
  }
  function loadHide() {
    if (loadDone) return;
    loadDone = true; clearTimeout(loadTimer);
    if (loadBarEl) loadBarEl.style.width = '100%';
    if (loadSubEl) loadSubEl.textContent = '加载完成';
    clearTimeout(loadHideTimer);
    loadHideTimer = setTimeout(() => { if (loadEl) loadEl.classList.remove('on'); }, 260);
  }
  // v3.85 低帧自动降档：软件渲染或帧率持续很低时，车辆/行人
  // 动画与调色降频、像素比收一档，先保街区瓦片加载与画面
  // 完整；瓦片没加载完不静默藏进度，明说还在加载/加载不顺。
  let perfLow = false, perfFps = 0, perfRenderer = '', loadErrors = 0, loadWaits = 0;
  function perfDetectSoftware() {
    try {
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl2') || cv.getContext('webgl');
      if (!gl) return false;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      perfRenderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
      return /swiftshader|llvmpipe|software|angle \(google/i.test(perfRenderer);
    } catch (e) { return false; }
  }
  function perfSetLow(why) {
    if (perfLow) return;
    perfLow = true;
    try { if (map && map.setPixelRatio) map.setPixelRatio(1); } catch (e) {}
    try { if (map && map.triggerRepaint) map.triggerRepaint(); } catch (e) {}
    if (!loadDone) loadShow('这台机器画图吃力，已放慢街上动静，先把街区加载完整', Math.max(loadPct, 30));
  }
  function tilesLoadedNow() {
    try { return !!(map && map.areTilesLoaded && map.areTilesLoaded()); }
    catch (e) { return false; }
  }
  let hour = 10, day = 214, wxIdx = 0, wxTimer = 0, wxHold = 0, tempBase = 24, isNight = false, flashT = 0, lightningAt = 6;
  let segments = [], cars = [], markers = [];
  let minorSegs = [], peds = [], poiList = [], poisInView = 0, poisRendered = 0, poiMarkers = [], storePins = [], congestionSegs = [], lastPhase = '', sheetTimer = 0;
  const layers = { heat: true, traffic: true, street: true, rivals: true, cand: true, d3: true, /* v3.81 还原详细地图：立体建筑默认开（撤销 v3.80 平面化） */ poi: true, labels: true, routes: true, bus: false, delivery: true, glow: true };
  // ===== 全国档位：zoom<6.5 nation / <10.5 region / 其余 city；非 city 档隐藏全部玩法覆盖物 =====
  let natMarkers = [], curTier = 'city', savedVis = null, lastNatVis = null;
  function tierOf(z) { return z < 6.5 ? 'nation' : z < 10.5 ? 'region' : 'city'; }
  const GAMEPLAY_LAYER_IDS = ['trade-fill', 'trade-line', 'heat', 'congestion', 'traffic-glow', 'traffic-flow', 'streetglow', 'blockmass', 'skyline', 'reflect', 'crowns', 'bridges', 'trees', 'tree-canopy', 'peds', 'mallglow', 'winlights', 'cars', 'cars-glow', 'trains', 'trains-label', 'busmove', 'busmove-label', 'hiline-casing', 'hiline', 'hiterm-dot', 'hiterm-label', 'delivery', 'riders', 'riders-label', 'street-sign', 'street-vacant', 'street-lamp', 'street-lamp-glow', 'fest', 'activity'];
  function applyTier() {
    if (!map) return;
    const t = tierOf(map.getZoom());
    const nonCity = t !== 'city';
    if (nonCity !== lastNatVis) {
      lastNatVis = nonCity;
      for (const nm of natMarkers) { try { nm.mk.getElement().style.display = nonCity ? '' : 'none'; } catch (e) {} }
    }
    if (t === curTier) return;
    const wasCity = curTier === 'city';
    curTier = t;
    if (nonCity && wasCity) {
      savedVis = {};
      for (const id of GAMEPLAY_LAYER_IDS) { try { if (map.getLayer(id)) { savedVis[id] = map.getLayoutProperty(id, 'visibility') || 'visible'; map.setLayoutProperty(id, 'visibility', 'none'); } } catch (e) {} }
      for (const m of markers) { try { m.getElement().style.display = 'none'; } catch (e) {} }
      for (const sp of storePins) { try { sp.mk.getElement().style.display = 'none'; } catch (e) {} }
      for (const m of poiMarkers) { try { m.getElement().style.display = 'none'; } catch (e) {} }
      for (const m of stationMarkers) { try { m.getElement().style.display = 'none'; } catch (e) {} }
    } else if (!nonCity && !wasCity) {
      for (const id of GAMEPLAY_LAYER_IDS) {
        try {
          if (!map.getLayer(id)) continue;
          let v = savedVis && savedVis[id] != null ? savedVis[id] : 'visible';
          if (id === 'heat') v = layers.heat ? 'visible' : 'none'; // 热力以图层开关为准，不强行打开玩家关掉的
          if (id === 'congestion' || id === 'traffic-glow' || id === 'traffic-flow') v = layers.traffic ? 'visible' : 'none';
          if (id === 'blockmass' || id === 'skyline' || id === 'reflect' || id === 'crowns' || id === 'bridges' || id === 'tree-canopy') v = layers.d3 ? 'visible' : 'none';
          if ((id === 'delivery' || id === 'riders' || id === 'riders-label') && !layers.delivery) v = 'none';
          if ((id === 'peds' || id === 'street-sign' || id === 'street-vacant' || id === 'street-lamp' || id === 'street-lamp-glow') && !layers.street) v = 'none';
          map.setLayoutProperty(id, 'visibility', v);
        } catch (e) {}
      }
      savedVis = null;
      for (const m of markers) { try { const el = m.getElement(); const grp = el.dataset.grp; el.style.display = grp ? (layers[grp] ? '' : 'none') : ''; } catch (e) {} }
      for (const sp of storePins) { try { sp.mk.getElement().style.display = ''; } catch (e) {} }
      applyPoiLod(); // 回到城市档按当前缩放重新抽稀，不把徽章全放出来
      applyStationVis();
    }
  }
  // ===== 全国玩法层：37 城标记（已进入金点+门店数，未进入灰点） =====
  function _cityKey(n) { return String(n || '').replace(/(市|省)$/, ''); }
  function natCityStats() {
    let raw = null;
    try { if (typeof window.__NAT_CITY_STATS__ === 'function') raw = window.__NAT_CITY_STATS__(); } catch (e) {}
    const stats = {};
    if (raw && typeof raw === 'object') { for (const k of Object.keys(raw)) { const v = +raw[k]; if (isFinite(v) && v > 0) stats[_cityKey(k)] = v; } return stats; }
    let list = null;
    if (G() && G().state && G().state.stores && Array.isArray(G().state.stores.list)) list = G().state.stores.list;
    else if (window.BIZ && Array.isArray(window.BIZ.storesX)) list = window.BIZ.storesX;
    else if (window.MOCK && Array.isArray(window.MOCK.stores)) list = window.MOCK.stores;
    if (Array.isArray(list)) for (const st of list) {
      if (!st) continue;
      let cn = st.city ? _cityKey(st.city) : '';
      if (!cn && st.name) { for (const full of Object.keys(CITIES)) { if (String(st.name).includes(_cityKey(full))) { cn = _cityKey(full); break; } } }
      if (cn) stats[cn] = (stats[cn] || 0) + 1;
    }
    return stats;
  }
  function countEnteredCities() { const stats = natCityStats(); return Object.keys(CITIES).filter(n => (stats[_cityKey(n)] || 0) > 0).length; }
  function buildNatMarkers() {
    natMarkers.forEach(n => { try { n.mk.remove(); } catch (e) {} });
    natMarkers = [];
    if (!map) return;
    const stats = natCityStats();
    const nonCity = tierOf(map.getZoom()) !== 'city';
    for (const name of Object.keys(CITIES)) {
      const c = CITIES[name];
      const cnt = stats[_cityKey(name)] || 0;
      const entered = cnt > 0;
      const el = document.createElement('div');
      el.className = 'cr-nat ' + (entered ? 'on' : 'off');
      el.innerHTML = entered
        ? `<span class="nd"></span><span class="nl">${_cityKey(name)}</span><span class="nb">${cnt} 家店</span>`
        : `<span class="nd"></span><span class="nl">${_cityKey(name)}</span>`;
      el.style.display = nonCity ? '' : 'none';
      el.addEventListener('click', ev => {
        ev.stopPropagation();
        if (cfg && name === cfg.city) { if (map) map.flyTo({ center: c.center, zoom: 12.4, duration: 1500 }); }
        else if (cfg) window.CITYREAL.open(Object.assign({}, cfg, { city: name }));
      });
      const mk = new maplibregl.Marker({ element: el }).setLngLat(c.center).addTo(map);
      natMarkers.push({ name, mk });
    }
    lastNatVis = nonCity;
  }
  let particles = [];

  function circlePoly(c, rMeters, n) {
    const pts = [];
    const dLat = rMeters / 111320, dLng = rMeters / (111320 * Math.cos(c[1] * Math.PI / 180));
    for (let i = 0; i <= (n || 48); i++) { const a = i / (n || 48) * Math.PI * 2; pts.push([c[0] + Math.cos(a) * dLng, c[1] + Math.sin(a) * dLat]); }
    return pts;
  }
  function _storeLists() {
    const lists = [];
    if (G() && G().state && G().state.stores && Array.isArray(G().state.stores.list)) lists.push(G().state.stores.list);
    if (window.BIZ && Array.isArray(window.BIZ.storesX)) lists.push(window.BIZ.storesX);
    if (window.MOCK && Array.isArray(window.MOCK.stores)) lists.push(window.MOCK.stores);
    return lists;
  }
  // 查门店真实坐标：GEOBASE.STORE_COORDS（在场时）→ GAME/BIZ/MOCK 门店列表按名匹配 lng/lat；查不到返回 null
  function storeLngLat(name) {
    if (!name) return null;
    const bare = String(name).replace(/^行无疆·/, '');
    try {
      const SC = window.GEOBASE && window.GEOBASE.STORE_COORDS;
      if (SC) {
        let hit = null;
        if (typeof SC === 'function') { try { hit = SC(name) || SC(bare); } catch (e) {} }
        else if (Array.isArray(SC)) { const st = SC.find(x => x && (x.name === name || x.name === bare)); if (st) hit = st; }
        else if (typeof SC === 'object') hit = SC[name] || SC[bare];
        if (Array.isArray(hit) && isFinite(hit[0]) && isFinite(hit[1])) return [+hit[0], +hit[1]];
        if (hit && isFinite(hit.lng) && isFinite(hit.lat)) return [+hit.lng, +hit.lat];
      }
    } catch (e) {}
    for (const list of _storeLists()) {
      for (const pass of [name, bare]) {
        const st = list.find(x => x && x.name === pass);
        if (st && isFinite(st.lng) && isFinite(st.lat)) return [+st.lng, +st.lat];
      }
    }
    return null;
  }
  function storeCoord(name, idx, center) {
    const real = storeLngLat(name);
    if (real) return real;
    for (const k of Object.keys(POI)) if (name.includes(k)) return POI[k];
    center = center || (typeof cityCfg !== 'undefined' && cityCfg && cityCfg.center) || [113.33, 23.13]; // cfg.center 从未被赋值（open 只传 province/city/stores），无 POI 命中时回退到城市中心
    // 兜底：只剩没有真实坐标的程序化门店才按序号在市中心周围合成落点
    const a = idx * 2.4 + 0.7;
    return [center[0] + Math.cos(a) * 0.018, center[1] + Math.sin(a) * 0.012];
  }
  function cityStores(c) {
    const keys = CITY_KEYS[c.city] || [c.city.replace(/[市省]$/, '')];
    return (c.stores || []).filter(n => keys.some(k => n.includes(k)));
  }

  function segLen(coords) {
    let L = 0; const cum = [0];
    for (let i = 1; i < coords.length; i++) {
      const dx = (coords[i][0] - coords[i - 1][0]) * 95500, dy = (coords[i][1] - coords[i - 1][1]) * 111320;
      L += Math.hypot(dx, dy); cum.push(L);
    }
    return { coords, cum, L };
  }
  function pointAlong(seg, d) {
    const { coords, cum, L } = seg;
    d = ((d % L) + L) % L;
    let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
    const f = (d - cum[i - 1]) / Math.max(1, cum[i] - cum[i - 1]);
    const x = coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * f;
    const y = coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * f;
    // perpendicular lane offset (~5 m to the right of travel)
    const vx = (coords[i][0] - coords[i - 1][0]) * 95500, vy = (coords[i][1] - coords[i - 1][1]) * 111320;
    const vl = Math.hypot(vx, vy) || 1;
    return [x + (vy / vl) * 5 / 95500, y - (vx / vl) * 5 / 111320];
  }
  function collectRoads() {
    if (!map) return;
    try {
      const feats = map.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]] });
      const seen = new Set(); const segs = [];
      for (const f of feats) {
        if (!f.geometry) continue;
        const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
        for (const line of lines) {
          if (line.length < 2) continue;
          const key = line[0].join(',') + '|' + line[line.length - 1].join(',') + '|' + line.length;
          if (seen.has(key)) continue; seen.add(key);
          const s = segLen(line);
          if (s.L > 130) segs.push(s);
        }
      }
      try {
        const mfeats = map.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['in', ['get', 'kind'], ['literal', ['minor_road', 'path']]] });
        const mseen = new Set(); const msegs = [];
        for (const f of mfeats) {
          if (!f.geometry) continue;
          const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
          for (const line of lines) {
            if (line.length < 2) continue;
            const key = line[0].join(',') + '|' + line.length;
            if (mseen.has(key)) continue; mseen.add(key);
            const s = segLen(line);
            if (s.L > 40 && s.L < 500) msegs.push(s);
          }
        }
        if (msegs.length > 6) {
          minorSegs = msegs;
          // v2.35 动态行人：140 人池带 tier 门槛，pedLevelNow()（时段×客流×天气×节假日）
          // 决定上街几人；近三成是进出门店的客人（走到街段端头进店停留再出来），
          // 其余是逛街人流。只在既有 vehStep 节奏里推进，性能门禁不放宽。
          peds = [];
          const pedCols = ['#B96A00', '#7A5C9E', '#2E7D6B', '#A8435F', '#4A6B8A'];
          // v2.42 进店转化：shopTier 是「会不会进店」的门槛，当下转化率
          // （口碑/排队/天气）决定几成路人分流入店，进店的人停留时变金色。
          for (let i = 0; i < 140; i++) peds.push({ seg: minorSegs[Math.floor(Math.random() * minorSegs.length)], d: 0, speed: 1.1 + Math.random() * 0.9, dir: i % 2 ? 1 : -1, tier: (i + 0.5) / 140, shopTier: ((i * 37) % 140 + 0.5) / 140, pause: 0, color: pedCols[i % pedCols.length] });
          peds.forEach(pd => pd.d = Math.random() * pd.seg.L);
        }
      } catch (e) {}
      if (segs.length > 4) {
        segments = segs;
        buildCongestion();
        const cols = ['#C0452F', '#4A6B8A', '#E8E6DF', '#39424D', '#E8890C', '#7A8B6F'];
        // v2.34 动态道路交通：车流实体沿真实道路移动，数量随高峰时段与门店客流增减。
        // 每辆车带 tier 门槛（0–1），当前车流强度 trafficLevel() 决定上路几辆；
        // 上限 96 辆、只在既有 vehStep 节奏里推进，性能门禁不放宽。
        cars = [];
        for (let i = 0; i < 96; i++) {
          const seg = segments[Math.floor(Math.random() * segments.length)];
          // v2.42 绕行：每辆车备一条次干道，拥堵时按绕行比例改走小路（青色）
          const minor = minorSegs.length ? minorSegs[Math.floor(Math.random() * minorSegs.length)] : null;
          cars.push({ seg, minor, curSeg: seg, detourTier: ((i * 53) % 96 + 0.5) / 96, onMinor: false, d: Math.random() * seg.L, speed: 8 + Math.random() * 9, dir: i % 2 ? 1 : -1, tier: (i + 0.5) / 96, rush: i >= 64, color: cols[i % cols.length] });
        }
        spawnRiders(true);
      }
      buildGreenery();
    } catch (e) { /* tiles not ready yet */ }
  }
  // v2.33 行道树点阵（绿化示意）：沿主干道两侧与公园边缘程序生成，位置不代表真实树木。
  // 密度随 zoom 分级（<13.55 不生成、13.55–14.4 间距 72m 上限 700、≥14.4 间距 44m
  // 上限 1150；v3.59 向参考图林荫大道靠拢加密，仍封顶），只在 collectRoads 的既有节流节奏里重建。
  let treeCount = 0, canopyCount = 0, lastTreeBand = -1;
  function treeBandOf(z) { return z < 13.55 ? 0 : z < 14.4 ? 1 : 2; }
  function buildGreenery() {
    if (!map) return;
    const src = map.getSource('greenery');
    if (!src) return;
    const z = map.getZoom();
    lastTreeBand = treeBandOf(z);
    if (lastTreeBand === 0 || curTier !== 'city' || !segments.length) {
      if (treeCount) { treeCount = 0; canopyCount = 0; src.setData({ type: 'FeatureCollection', features: [] }); const cs0 = map.getSource('canopy'); if (cs0) cs0.setData({ type: 'FeatureCollection', features: [] }); }
      return;
    }
    try {
      const spacing = lastTreeBand === 1 ? 72 : 44;
      const cap = lastTreeBand === 1 ? 700 : 1150;
      const feats = []; const seen = new Set();
      const push = (lng, lat, salt) => {
        if (!isFinite(lng) || !isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) return;
        const key = Math.round(lng * 95500 / 20) + ':' + Math.round(lat * 111320 / 20);
        if (seen.has(key) || feats.length >= cap) return;
        seen.add(key);
        feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: { s: hashN(salt, 'tree') % 5 } });
      };
      const roadCap = Math.floor(cap * 0.78);
      for (const seg of segments) {
        if (feats.length >= roadCap) break;
        for (let d = spacing * 0.5; d < seg.L && feats.length < roadCap; d += spacing) {
          let i = 1; while (i < seg.cum.length - 1 && seg.cum[i] < d) i++;
          const f = (d - seg.cum[i - 1]) / Math.max(1, seg.cum[i] - seg.cum[i - 1]);
          const x = seg.coords[i - 1][0] + (seg.coords[i][0] - seg.coords[i - 1][0]) * f;
          const y = seg.coords[i - 1][1] + (seg.coords[i][1] - seg.coords[i - 1][1]) * f;
          const vx = (seg.coords[i][0] - seg.coords[i - 1][0]) * 95500, vy = (seg.coords[i][1] - seg.coords[i - 1][1]) * 111320;
          const vl = Math.hypot(vx, vy) || 1;
          for (const side of [-1, 1]) {
            const h = hashN(seg.coords[0][0].toFixed(4) + ':' + Math.round(d), 'side' + side);
            if (h % 100 < 10) continue; // 留出路口/出入口的空缺，不整排等距假树
            const off = (13 + (h % 5)) * side;
            push(x + (vy / vl) * off / 95500, y - (vx / vl) * off / 111320, h + ':' + side);
          }
        }
      }
      // 公园边缘一圈：沿绿地轮廓按间距取点（只取公园类，球场/墓园不种）
      const pFeats = map.querySourceFeatures('basemap', { sourceLayer: 'landuse', filter: ['in', ['get', 'kind'], ['literal', ['park', 'forest', 'nature_reserve', 'grass', 'meadow']]] });
      let rings = 0;
      for (const pf of pFeats) {
        if (feats.length >= cap || rings >= 60 || !pf.geometry) break;
        const polys = pf.geometry.type === 'Polygon' ? [pf.geometry.coordinates[0]] : pf.geometry.type === 'MultiPolygon' ? pf.geometry.coordinates.map(p => p[0]) : [];
        for (const ring of polys) {
          if (!ring || ring.length < 4 || feats.length >= cap) continue;
          rings++;
          const s = segLen(ring);
          for (let d = spacing * 0.6; d < s.L && feats.length < cap; d += spacing * 1.15) {
            const p = pointAlongRaw(s, d);
            if (hashN(p[0].toFixed(4) + ':' + Math.round(d), 'park') % 100 < 22) continue;
            push(p[0], p[1], 'p' + Math.round(d) + ':' + p[0].toFixed(4));
          }
        }
      }
      treeCount = feats.length;
      src.setData({ type: 'FeatureCollection', features: feats });
      // v2.92 树冠体积：同点位生成六边形挤出树冠（v3.59 上限 820），圆点层退作树影底；
      // 在全部树位里等距取，路边与公园都分得到。
      const csrc = map.getSource('canopy');
      if (csrc) {
        const picked = feats.length <= 820 ? feats
          : Array.from({ length: 820 }, (_, i) => feats[Math.floor(i * feats.length / 820)]);
        canopyCount = picked.length;
        const cfeats = picked.map(f => {
          // v3.75 五树种冠幅/冠高 + 每顶点半径抖动（不规则冠缘，不再整齐六边形）；
          // 数量上限与顶点数不变，冠顶 ≤17.3m 仍在图层 ['min', h, 20] 封顶内。
          const c = f.geometry.coordinates, spec = canopySpec(f.properties.s);
          const r = spec.r + (hashN(c[0].toFixed(4), 'canopy') % 20) / 10;
          const ring = [];
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + 0.4 + (hashN(c[1].toFixed(4) + ':' + i, 'canopya') % 20) / 100;
            const vr = r * (0.82 + (hashN(c[0].toFixed(4) + ':' + i, 'canopyr') % 30) / 100);
            ring.push([c[0] + Math.cos(a) * vr / 95500, c[1] + Math.sin(a) * vr / 111320]);
          }
          ring.push(ring[0].slice());
          return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] },
            properties: { s: f.properties.s, h: spec.h + (hashN(c[1].toFixed(4), 'canopyh') % 18) / 10 } };
        });
        csrc.setData({ type: 'FeatureCollection', features: cfeats });
      }
      buildStreetLamps(spacing);
    } catch (e) { /* 瓦片未就绪时保持上一批 */ }
  }
  // v3.59 路灯（街道设施示意）：沿主干道两侧与行道树错位排布，位置不代表真实灯杆；
  // 上限 480 盏封顶，只随 buildGreenery 的既有节流节奏重建；白天是浅色灯头点、
  // 入夜在 applyCycle 里提亮成暖光（street-lamp-glow 同源辉光层）。
  let lampCount = 0;
  function buildStreetLamps(spacing) {
    if (!map) return;
    const src = map.getSource('streetlamp');
    if (!src) return;
    if (curTier !== 'city' || !segments.length || map.getZoom() < 13.55) {
      if (lampCount) { lampCount = 0; src.setData({ type: 'FeatureCollection', features: [] }); }
      return;
    }
    try {
      const feats = []; const seen = new Set();
      const step = Math.max(56, spacing * 1.35);
      for (const seg of segments) {
        if (feats.length >= 480) break;
        for (let d = step * 0.72; d < seg.L && feats.length < 480; d += step) {
          let i = 1; while (i < seg.cum.length - 1 && seg.cum[i] < d) i++;
          const f = (d - seg.cum[i - 1]) / Math.max(1, seg.cum[i] - seg.cum[i - 1]);
          const x = seg.coords[i - 1][0] + (seg.coords[i][0] - seg.coords[i - 1][0]) * f;
          const y = seg.coords[i - 1][1] + (seg.coords[i][1] - seg.coords[i - 1][1]) * f;
          const vx = (seg.coords[i][0] - seg.coords[i - 1][0]) * 95500, vy = (seg.coords[i][1] - seg.coords[i - 1][1]) * 111320;
          const vl = Math.hypot(vx, vy) || 1;
          const side = (Math.floor(d / step) % 2) ? 1 : -1;
          const off = 10.5 * side;
          const lng = x + (vy / vl) * off / 95500, lat = y - (vx / vl) * off / 111320;
          const key = Math.round(lng * 95500 / 24) + ':' + Math.round(lat * 111320 / 24);
          if (seen.has(key)) continue; seen.add(key);
          feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: {} });
        }
      }
      lampCount = feats.length;
      src.setData({ type: 'FeatureCollection', features: feats });
    } catch (e) { /* 瓦片未就绪时保持上一批 */ }
  }
  // 车流强度 0–1：时段曲线（早晚高峰满、午晚餐次高、深夜低）+ 门店客流联动
  // （本市在营门店当前客流状态越旺，路上车越多；读不到经营数据时只走时段曲线）。
  let _trafficCache = { at: 0, level: 0.4, cust: 0 };
  function trafficLevel() {
    const now = Date.now();
    if (now - _trafficCache.at < 2000) return _trafficCache.level;
    const h = hour;
    let base;
    if (h < 5.5) base = 0.10; else if (h < 7) base = 0.35;
    else if (h < 9.5) base = 1.0; else if (h < 11) base = 0.55;
    else if (h < 13.5) base = 0.78; else if (h < 16.5) base = 0.52;
    else if (h < 19.5) base = 1.0; else if (h < 21.5) base = 0.62;
    else if (h < 23) base = 0.34; else base = 0.16;
    let cust = 0;
    try {
      const list = (G() && G().state && G().state.stores && Array.isArray(G().state.stores.list)) ? G().state.stores.list : [];
      const open = list.filter(st => st && st.status !== '停业整顿' && st.status !== '已关闭');
      if (open.length && S() && typeof S().flowState === 'function') {
        let sum = 0, n = 0;
        for (const st of open.slice(0, 12)) { const f = S().flowState(st); if (f) { const inStore = (f.queue || 0) + (f.seated || 0) + (f.cooking || 0); sum += Math.min(2, Math.max(0.2, 0.35 + inStore / Math.max(20, (st.seats || 40) * 0.9))); n++; } }
        if (n) cust = (sum / n - 1) * 0.18; // 客流比平常旺一倍，车流再加约两成
      }
    } catch (e) {}
    let level = Math.min(1, Math.max(0.08, base * 0.88 + cust));
    // v2.42 拥堵指数与配送侧同口径：时段+门店客流+天气（DynCity 在场时）
    try {
      const D = dyn();
      if (D && typeof D.congestionIndex === 'function') {
        level = Math.max(0.08, D.congestionIndex({ hour, flow: flowRate(), weather: WXS[wxIdx].k, holiday: !!curHoliday }));
      }
    } catch (e) {}
    _trafficCache = { at: now, level, cust };
    return level;
  }
  function congestionNow() { return trafficLevel(); }
  function detourCarsOn() { return cars.filter(c => c.onMinor && c.tier <= trafficLevel()).length; }
  function carsGeoJSON() {
    if (!layers.traffic) return { type: 'FeatureCollection', features: [] };
    const lv = trafficLevel();
    return { type: 'FeatureCollection', features: cars.filter(c => c.tier <= lv).map(c => ({ type: 'Feature', geometry: { type: 'Point', coordinates: pointAlong(c.curSeg || c.seg, c.d) }, properties: { color: c.onMinor ? '#2E9E8B' : c.color } })) };
  }
  function rushNow() { return (hour >= 7 && hour < 9.5) || (hour >= 16.5 && hour < 19.5); }
  // ===== v2.35 四动态：行人 / 配送 / 商业街区 / 城市环境 =====
  // 演算在 sandbox/dyncity.js（DynCity），这里只喂真实数据：门店客流倍率、
  // 外卖在途单量、天气、节假日、自家与同行门店数、停业门店占比。
  function dyn() { return (typeof window !== 'undefined' && window.DynCity) || null; }
  let _flowCache = { at: 0, rate: 1, closedRatio: 0 };
  function flowRate() {
    const now = Date.now();
    if (now - _flowCache.at < 2000) return _flowCache.rate;
    let rate = 1, closedRatio = 0;
    try {
      const list = (G() && G().state && G().state.stores && Array.isArray(G().state.stores.list)) ? G().state.stores.list : [];
      const open = list.filter(st => st && st.status !== '停业整顿' && st.status !== '已关闭');
      if (list.length) closedRatio = 1 - open.length / list.length;
      if (open.length && S() && typeof S().flowState === 'function') {
        let sum = 0, n = 0;
        for (const st of open.slice(0, 12)) { const f = S().flowState(st); if (f) { const inStore = (f.queue || 0) + (f.seated || 0) + (f.cooking || 0); sum += Math.min(2, Math.max(0.2, 0.35 + inStore / Math.max(20, (st.seats || 40) * 0.9))); n++; } }
        if (n) rate = sum / n;
      }
    } catch (e) {}
    _flowCache = { at: now, rate, closedRatio };
    return rate;
  }
  function pedLevelNow() {
    const D = dyn(); if (!D) return 0.5;
    return D.pedLevel({ hour, flow: flowRate(), weather: WXS[wxIdx].k, holiday: !!curHoliday });
  }
  // v2.42 进店转化率：本市门店平均评分 + 门口排队 + 天气；进店人数与
  // 真实到店对账（todayArrived），图上金色的人就是真实客人的样子，不另造。
  let _convCache = { at: 0, rate: 0.18, arrived: 0 };
  function pedConvNow() {
    const now = Date.now();
    if (now - _convCache.at < 3000) return _convCache;
    let rating = 4.3, queue = 0, seats = 60, arrived = 0;
    try {
      const list = (G() && G().state && G().state.stores && Array.isArray(G().state.stores.list)) ? G().state.stores.list : [];
      const open = list.filter(st => st && st.status !== '停业整顿' && st.status !== '已关闭').slice(0, 12);
      if (open.length) {
        rating = open.reduce((a, st) => a + (typeof st.rating === 'number' ? st.rating : 4.3), 0) / open.length;
        seats = Math.max(10, open.reduce((a, st) => a + (st.seats || 60), 0) / open.length);
        if (S() && typeof S().flowState === 'function') {
          for (const st of open) { const f = S().flowState(st); if (f) { queue += f.queue || 0; arrived += f.todayArrived || 0; } }
          queue = queue / open.length;
        }
      }
    } catch (e) {}
    const D = dyn();
    const rate = (D && typeof D.pedConversion === 'function')
      ? D.pedConversion({ rating, queue, seats, weather: WXS[wxIdx].k }) : 0.18;
    _convCache = { at: now, rate, arrived: Math.round(arrived) };
    return _convCache;
  }
  function pedsEnteredOn() {
    const lv = pedLevelNow(), rate = pedConvNow().rate;
    return peds.filter(p => p.tier <= lv && p.shopTier <= rate && p.pause > 0).length;
  }
  function envNow() {
    const D = dyn();
    return D ? D.envFactors({ weather: WXS[wxIdx].k, season: curSeason }) : { dine: 1, takeout: 1, ped: 1, riderSpeed: 1, fog: WXS[wxIdx].k === 'fog' ? 0.85 : 0 };
  }
  let _streetCache = { at: 0, score: 50, sign: 0.6, vacantShown: 2 };
  function streetNow() {
    const now = Date.now();
    if (now - _streetCache.at < 3000) return _streetCache;
    const D = dyn();
    let own = 0, rivals = 0;
    try { own = cityStores(cfg).length * 3; } catch (e) {} // 详细门店代表同城门店群
    try { rivals = Object.keys((cityCfg && cityCfg.rivals) || {}).length * 3; } catch (e) {}
    flowRate();
    const vacant = Math.max(0.03, Math.min(0.8, 0.1 + _flowCache.closedRatio * 0.55 - (flowRate() - 1) * 0.06));
    const r = D ? D.streetProsperity({ own, rivals, flow: flowRate(), vacant }) : { score: 50, sign: 0.6, vacantShown: 2 };
    _streetCache = { at: now, score: r.score, sign: r.sign, vacantShown: r.vacantShown };
    return _streetCache;
  }
  // 街区招牌与空铺：招牌点沿支路排布，亮度随繁荣度与时段；空铺是灰点，
  // 繁荣度越低空铺越多。位置为街区示意，不代表真实铺面。
  let _histDay = -1;
  function refreshStreet() {
    if (!map || !minorSegs.length) return;
    const st = streetNow();
    // v2.42 繁荣度按日留痕（同日只记一次，走势在商圈浮窗里看）
    if (day !== _histDay) {
      _histDay = day;
      try {
        const D = dyn();
        if (D && typeof D.recordProsperity === 'function' && cfg) {
          D.recordProsperity(day, { [cfg.city.replace(/市$/, '')]: st.score });
        }
        if (D && typeof D.dynDayTick === 'function') D.dynDayTick(day);
      } catch (e) {}
    }
    const signSrc = map.getSource('streetsign'), vacSrc = map.getSource('streetvacant');
    if (!signSrc || !vacSrc) return;
    if (!layers.street) { signSrc.setData({ type: 'FeatureCollection', features: [] }); vacSrc.setData({ type: 'FeatureCollection', features: [] }); return; }
    const glow = Math.max(0.08, st.sign * (0.35 + 0.65 * actF()) * (0.55 + 0.45 * curDark + 0.3));
    const signs = [];
    const step = Math.max(1, Math.floor(minorSegs.length / 110));
    for (let i = 0; i < minorSegs.length && signs.length < 110; i += step) {
      const seg = minorSegs[i];
      signs.push({ type: 'Feature', geometry: { type: 'Point', coordinates: pointAlong(seg, seg.L * 0.5) }, properties: { o: +(glow * (0.6 + (hashN('sign' + i, day) % 40) / 100)).toFixed(3) } });
    }
    signSrc.setData({ type: 'FeatureCollection', features: signs });
    const vacs = [];
    for (let i = 0; i < st.vacantShown && minorSegs.length; i++) {
      const seg = minorSegs[(hashN('vac' + i, day) % minorSegs.length)];
      vacs.push({ type: 'Feature', geometry: { type: 'Point', coordinates: pointAlong(seg, seg.L * (0.25 + (i % 3) * 0.25)) }, properties: {} });
    }
    vacSrc.setData({ type: 'FeatureCollection', features: vacs });
  }

  function distM(a, b) { const dx = (a[0] - b[0]) * 95500, dy = (a[1] - b[1]) * 111320; return Math.hypot(dx, dy); }
  function featCoord(f) {
    if (!f.geometry) return null;
    if (f.geometry.type === 'Point') return f.geometry.coordinates;
    const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : f.geometry.type === 'LineString' ? f.geometry.coordinates : null;
    if (!ring || ring.length < 1) return null;
    let cx = 0, cy = 0; const n = Math.min(ring.length, 8);
    for (let i = 0; i < n; i++) { cx += ring[i][0]; cy += ring[i][1]; }
    return [cx / n, cy / n];
  }
  // 名称徽章分级：商场/地铁/车站/片区最重要，其次医院学校公园等公共点，
  // 餐饮零售再次，住宅与生活杂项最后。中缩放段按级放行并做屏幕碰撞抽稀，
  // 建筑不被徽章埋住；14.4 级以上恢复全密度（只留轻微防重叠）。
  // v2.31 建筑密集区避让：collectPOIs 时按真实建筑面算每个徽章周边的建筑密度
  // （poi.bdens，阈值取本批徽章密度的分位数并设下限，稀疏城市不误伤）。
  // 中段里落在密集区的次要徽章先降级（.dim 缩小变淡）、再隐藏，重要徽章
  // （商场/地铁/车站/片区）不降级；门店/竞品/候选引脚与地铁站名先占位，
  // 徽章不许盖住它们。拉近到 14.4 以上密度惩罚全部解除，恢复全密度。
  const POI_PRIO = { mall: 0, metro: 0, station: 0, area: 0, hospital: 1, school: 1, park: 1, fun: 1, hotel: 1, civic: 1, bank: 2, food: 2, shop: 2, home: 3, life: 3 };
  let poiVisCount = 0, poiDimCount = 0, lastWinNight = null, poiLodQueued = false;
  let poiDensHi = 3, poiDensVHi = 6, poiDensMax = 0; // 密集 / 极密集阈值（collectPOIs 按分位数刷新；广州实测建筑面稀疏，3×3 格密度个位数即属楼群）
  function applyPoiLod() {
    if (!map || !poiMarkers.length) return;
    const z = map.getZoom();
    overlay.classList.toggle('cr-zoom-mid', z >= 12 && z < 14.4);
    if (curTier !== 'city' || !layers.poi) { poiVisCount = 0; poiDimCount = 0; return; }
    const band = z < 12 ? { maxP: 0, cap: 28, pad: 16 } : z < 12.8 ? { maxP: 1, cap: 48, pad: 14 }
      : z < 13.6 ? { maxP: 2, cap: 64, pad: 12 } : z < 14.4 ? { maxP: 3, cap: 84, pad: 10 }
      : z < 15.2 ? { maxP: 3, cap: 96, pad: 8 } : z < 15.9 ? { maxP: 3, cap: 140, pad: 5 }
      : { maxP: 3, cap: 9999, pad: 2.5 }; // v3.59 回家视角徽章封顶让出楼体，贴近街区才全放
    const densOf = poi => poi.bdens || 0;
    // 有效优先级：密集区次要徽章排到后面，先被碰撞抽稀淘汰
    const effP = poi => {
      const p = POI_PRIO[poi.cls];
      if (z >= 15.2 || p === 0) return p;
      const d = densOf(poi);
      return p + (d >= poiDensVHi ? 1.5 : d >= poiDensHi ? 0.75 : 0);
    };
    const items = poiMarkers.filter(mk => mk._poi).sort((a, b) =>
      (effP(a._poi) - effP(b._poi)) || (densOf(a._poi) - densOf(b._poi)) || (a._poi.d - b._poi.d));
    // 引脚与站名先占位：徽章避让门店/竞品/候选铺位与地铁站名，不盖住玩法信息
    const taken = [];
    const reserve = (coord, hw, hh) => {
      try { const p = map.project(coord); taken.push([p.x - hw, p.y - hh, p.x + hw, p.y + hh]); } catch (e) {}
    };
    for (const sp of storePins) reserve(sp.coord, 46, 30);
    for (const m of markers) {
      const el = m.getElement();
      if (el.style.display === 'none') continue;
      if (el.dataset.grp === 'rivals' || el.dataset.grp === 'cand') reserve(m.getLngLat().toArray(), 42, 28);
    }
    if (z >= 12.8) for (const m of stationMarkers) {
      if (m.getElement().style.display === 'none') continue;
      reserve(m.getLngLat().toArray(), 38, 13);
    }
    let shown = 0, dimmed = 0;
    for (const mk of items) {
      const el = mk.getElement(), poi = mk._poi, prio = POI_PRIO[poi.cls], dens = densOf(poi);
      // 密集区处置：hide=藏起，dim=缩小变淡让出楼体，show=原样
      let mode = 'show';
      if (z < 15.2 && prio > 0) {
        if (dens >= poiDensVHi) mode = prio >= 2 && z < 13.8 ? 'hide' : prio >= 3 ? 'hide' : 'dim';
        else if (dens >= poiDensHi) mode = prio >= 3 && z < 13.6 ? 'hide' : prio >= 2 && z < 12.8 ? 'hide' : 'dim';
        else if (prio >= 3 && z < 13.2) mode = 'dim';
      }
      let ok = prio <= band.maxP && mode !== 'hide' && shown < band.cap;
      if (ok) {
        const p = map.project(poi.coord);
        const w = (el.textContent.length * 9.5 + 14) / 2, h = 9;
        const pad = band.pad + (mode === 'dim' ? 4 : 0); // 降级徽章留白更大，楼体透出来
        const r = [p.x - w - pad, p.y - h - pad, p.x + w + pad, p.y + h + pad];
        for (const t of taken) { if (r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]) { ok = false; break; } }
        if (ok) taken.push(r);
      }
      el.style.display = ok ? '' : 'none';
      el.classList.toggle('dim', ok && mode === 'dim');
      if (ok) { shown++; if (mode === 'dim') dimmed++; }
    }
    poiVisCount = shown;
    poiDimCount = dimmed;
  }
  function queuePoiLod() {
    if (poiLodQueued) return; poiLodQueued = true;
    requestAnimationFrame(() => { poiLodQueued = false; applyPoiLod(); });
  }
  function collectPOIs() {
    if (!map) return;
    try {
      const feats = map.querySourceFeatures('basemap', { sourceLayer: 'pois' });
      const byKey = new Map();
      for (const f of feats) {
        const pr = f.properties || {};
        if (!pr.name) continue;
        const coord = featCoord(f);
        if (!coord) continue;
        let cls = null;
        if (pr.kind === 'mall' || pr.kind === 'department_store' || pr.kind === 'marketplace') cls = 'mall';
        else if (pr.kind === 'subway_entrance') cls = 'metro';
        else if (pr.kind === 'station' || pr.kind === 'bus_station') cls = 'station';
        else if (['school', 'university', 'college', 'kindergarten'].includes(pr.kind)) cls = 'school';
        else if (pr.kind === 'hospital' || pr.kind === 'clinic' || pr.kind === 'doctors') cls = 'hospital';
        else if (pr.kind === 'bank') cls = 'bank';
        else if (pr.kind === 'park') cls = 'park';
        else if (['museum', 'theatre', 'sports_centre', 'cinema', 'stadium', 'library', 'pitch', 'playground'].includes(pr.kind)) cls = 'fun';
        else if (['police', 'fire_station', 'post_office', 'government', 'community_centre', 'place_of_worship', 'townhall', 'administrative', 'courthouse'].includes(pr.kind)) cls = 'civic';
        else if (['restaurant', 'cafe', 'fast_food', 'food_court', 'bar', 'pub', 'bakery', 'ice_cream', 'tea', 'coffee'].includes(pr.kind)) cls = 'food';
        else if (['hotel', 'hostel', 'motel', 'guest_house'].includes(pr.kind)) cls = 'hotel';
        else if (['convenience', 'supermarket', 'grocery', 'clothes', 'shoes', 'electronics', 'furniture', 'hardware', 'bookstore', 'florist', 'jewelry', 'store', 'shop', 'retail', 'gift', 'mobile_phone', 'car_repair', 'beauty', 'hairdresser'].includes(pr.kind)) cls = 'shop';
        else if (pr.kind === 'residential') cls = 'home';
        else if (['construction', 'toilets', 'bench', 'waste_basket', 'bicycle_parking', 'charging_station'].includes(pr.kind)) continue;
        else cls = 'life';
        if (!cls) continue;
        let nm = pr.name.replace(/[A-ZＡ-Ｚ]?出入口?$/, '').replace(/(地铁)?站$/, '站');
        if (cls === 'metro' && !/站$/.test(nm)) nm += '站';
        const key = cls + ':' + nm + '@' + coord[0].toFixed(3) + ',' + coord[1].toFixed(3);
        const d = distM(coord, map.getCenter().toArray());
        if (!byKey.has(key) || byKey.get(key).d > d) byKey.set(key, { cls, name: nm, coord, d });
      }
      try {
        const pfeats = map.querySourceFeatures('basemap', { sourceLayer: 'places' });
        for (const f of pfeats) {
          const pr = f.properties || {};
          if (!pr.name || !['suburb', 'neighbourhood', 'village', 'quarter', 'hamlet', 'locality'].includes(pr.kind)) continue;
          const coord = featCoord(f);
          if (!coord) continue;
          const key = 'area:' + pr.name;
          const d = distM(coord, map.getCenter().toArray());
          if (!byKey.has(key) || byKey.get(key).d > d) byKey.set(key, { cls: 'area', name: pr.name, coord, d });
        }
      } catch (e) {}
      const QUOTA = { mall: 20, metro: 16, station: 10, school: 40, hospital: 30, park: 20, fun: 20, bank: 16, area: 16, food: 40, shop: 40, hotel: 16, home: 30, life: 44, civic: 24 };
      const picked = [];
      for (const cls of Object.keys(QUOTA)) {
        const list = [...byKey.values()].filter(x => x.cls === cls).sort((a, b) => a.d - b.d).slice(0, QUOTA[cls]);
        picked.push(...list);
      }
      // POI 只画每类配额内、总数 240/420 上限的点（渲染上限，防图层过重），但 poisInView 记
      // 视野内全部去重点数（2026-12-11 v2.0 修正：此前先 slice(0, 240/420) 再取 length，
      // 视野内 POI 一超上限就恒报上限，与真实视野不符；poisRendered 另记实际画出的点数，
      // 供验收区分两者；与 busStops 同款修法）。
      poisInView = byKey.size;
      poiList = picked.sort((a, b) => a.d - b.d).slice(0, (MAP_BASE || window.innerWidth <= 820) ? 240 : 420);
      poisRendered = poiList.length;
      // 建筑密度（徽章避让用）：真实建筑面按约 150 米网格计数，徽章密度取周边
      // 3×3 格（约 450 米见方）建筑数；只在收集徽章时算一次（上限 1.4 万栋、
      // 按要素 id 去重防跨瓦片重复计数），缩放避让时只读 poi.bdens，不查瓦片。
      // 阈值取本批徽章密度的 75/90 分位数并设下限：瓦片重复与城市疏密差异
      // 都不至于让稀疏城区误判密集；建筑没加载出来时密度为 0，不惩罚任何徽章。
      try {
        const grid = new Map(), seenB = new Set();
        let counted = 0;
        for (const f of map.querySourceFeatures('basemap', { sourceLayer: 'buildings' })) {
          if (counted >= 14000) break;
          if (f.id != null) { if (seenB.has(f.id)) continue; seenB.add(f.id); }
          const c = featCoord(f);
          if (!c) continue;
          const key = Math.floor(c[0] / 0.0016) + ':' + Math.floor(c[1] / 0.0016);
          grid.set(key, (grid.get(key) || 0) + 1);
          counted++;
        }
        const densList = [];
        for (const poi of poiList) {
          const gx = Math.floor(poi.coord[0] / 0.0016), gy = Math.floor(poi.coord[1] / 0.0016);
          let sum = 0;
          for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) sum += grid.get((gx + dx) + ':' + (gy + dy)) || 0;
          poi.bdens = sum;
          densList.push(sum);
        }
        poiDensMax = densList.length ? Math.max(...densList) : 0;
        if (densList.length >= 12) {
          densList.sort((a, b) => a - b);
          const q = f => densList[Math.min(densList.length - 1, Math.floor(densList.length * f))];
          poiDensHi = Math.max(3, q(0.75));
          poiDensVHi = Math.max(6, poiDensHi + 2, q(0.9));
        } else { poiDensHi = 3; poiDensVHi = 6; }
      } catch (e) { for (const poi of poiList) poi.bdens = 0; }
    refreshHeat();
      poiMarkers.forEach(m => m.remove()); poiMarkers = [];
      if (layers.poi) for (const poi of poiList) {
        const el = document.createElement('div');
        el.className = 'cr-poi ' + poi.cls;
        el.textContent = (poi.cls === 'mall' ? '商场 · ' : poi.cls === 'metro' ? '地铁 · ' : poi.cls === 'station' ? '车站 · ' : '') + poi.name;
        if (curTier !== 'city') el.style.display = 'none'; // 非 city 档后建的标记也要服从档位隐藏
        const mk = new maplibregl.Marker({ element: el }).setLngLat(poi.coord).addTo(map);
        mk._poi = poi;
        poiMarkers.push(mk);
      }
      applyPoiLod();
    } catch (e) {}
  }
  const LINE_COLORS = [['18号线', '#004B8D'], ['13号线', '#808000'], ['14号线', '#B8860B'], ['21号线', '#7D55C7'], ['22号线', '#004B8D'], ['11号线', '#E8B400'], ['10号线', '#C3A6E0'], ['12号线', '#7BA05B'], ['1号线', '#F3D03E'], ['2号线', '#00629B'], ['3号线', '#ED8B16'], ['4号线', '#008C4C'], ['5号线', '#D2232A'], ['6号线', '#80225F'], ['7号线', '#97C941'], ['8号线', '#009E96'], ['9号线', '#7EC8E3'], ['广佛', '#8CC63E'], ['旅客自动输送', '#A8B8C8']];
  function lineOf(name) {
    if (!name) return null;
    for (const [k, c] of LINE_COLORS) if (name.includes(k)) return { label: k === '广佛' ? '广佛线' : k === '旅客自动输送' ? 'APM线' : k, color: c };
    return null;
  }
  let stationMarkers = [], stationsDone = false;
  let lmAttached = false, lmCity = '';
  function applyStationVis() { stationMarkers.forEach(m => { m.getElement().style.display = (layers.routes && curTier === 'city') ? '' : 'none'; }); }
  function collectStations() {
    if (!map || stationsDone) return;
    // 地铁数据只有广州一份：广州走 metroData，别的城市走瓦片里的真实站点（之前 metroData 一旦载入就全局挡住回退，切城后外地无站）
    if (metroData && cfg && cfg.city === '广州市') return;
    try {
      const feats = map.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['==', ['get', 'kind_detail'], 'station'] });
      try { for (const f of map.querySourceFeatures('basemap', { sourceLayer: 'pois', filter: ['==', ['get', 'kind'], 'station'] })) feats.push(f); } catch (e) {}
      const byName = new Map();
      for (const f of feats) {
        const pr = f.properties || {};
        if (!pr.name) continue;
        const coord = featCoord(f);
        if (!coord) continue;
        const d = distM(coord, map.getCenter().toArray());
        if (!byName.has(pr.name) || byName.get(pr.name).d > d) byName.set(pr.name, { name: pr.name, coord, d });
      }
      if (!byName.size) return;
      stationsDone = true;
      const lineFeats = map.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['in', ['get', 'kind_detail'], ['literal', ['subway', 'light_rail']]] });
      const lines = [];
      for (const f of lineFeats) {
        const li = lineOf((f.properties || {}).name);
        if (!li || !f.geometry) continue;
        const cs = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
        for (const c of cs) lines.push({ li, coords: c });
      }
      const entrances = map.querySourceFeatures('basemap', { sourceLayer: 'pois', filter: ['==', ['get', 'kind'], 'subway_entrance'] });
      const picked = [...byName.values()].sort((a, b) => a.d - b.d).slice(0, 40);
      stationMarkers.forEach(m => m.remove()); stationMarkers = [];
      for (const st of picked) {
        const el = document.createElement('div');
        el.className = 'cr-station';
        el.innerHTML = `<span class="m">M</span><span class="nm">${st.name}</span>`;
        el.addEventListener('click', ev => {
          ev.stopPropagation();
          const serving = new Map();
          for (const L of lines) { for (const pt of L.coords) { if (distM(pt, st.coord) < 340) { serving.set(L.li.label, L.li); break; } } }
          let ents = 0;
          for (const e of entrances) { const c = featCoord(e); if (c && distM(c, st.coord) < 260) ents++; }
          const chips = [...serving.values()].map(li => { const rf = li.label === 'APM线' ? 'APM' : li.label === '广佛线' ? 'GF' : li.label.replace('号线', ''); return `<span style="background:${li.color};color:#fff;border-radius:4px;padding:1px 7px;font-weight:800;cursor:pointer" onclick="CITYREAL.hiMetro('${rf}')">${li.label}</span>`; }).join(' ');
          sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button><h4>${st.name} · 地铁站</h4><p>途经线路：${chips || '—'}<br>出入口 ${ents || '若干'} 个${envLine(st.coord)}</p>`;
          sheet.classList.add('on');
        });
        stationMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(st.coord).addTo(map));
      }
      applyStationVis();
    } catch (e) {}
  }
  let metroData = null, metroLoading = false;
  function metroLineDisplay(ref) {
    const L = metroData && (metroData.lines || []).find(x => x.ref === ref);
    if (/^\d+$/.test(ref)) { const li = lineOf(ref + '号线'); return { label: ref + '号线', color: (li && li.color) || (L && L.colour) || '#3E6FA8' }; }
    if (ref === 'APM') return { label: 'APM线', color: '#A8B8C8' };
    if (ref === 'GF') return { label: '广佛线', color: '#8CC63E' };
    if (L) return { label: L.name.replace(/^地铁\s*/, '').split('：')[0].slice(0, 12), color: L.colour || '#3E6FA8' };
    return { label: ref, color: '#3E6FA8' };
  }
  async function loadMetro() {
    if (metroData || metroLoading) return;
    metroLoading = true;
    try { const r = await fetch(ASSET + 'metro-gz.json'); if (r.ok) metroData = await r.json(); } catch (e) {}
    metroLoading = false;
    if (metroData && map) { stationsDone = true; buildMetroStations(); buildTrains(); }
  }
  function buildMetroStations() {
    if (!map || !metroData || !cfg || cfg.city !== '广州市') return;
    const ctr = map.getCenter().toArray();
    const sorted = metroData.stations.map(s => ({ s, d: distM(s.coord, ctr) })).sort((a, b) => a.d - b.d);
    const picked = [];
    for (const { s } of sorted) { if (picked.length >= 60) break; if (picked.every(p => distM(p.coord, s.coord) > 120)) picked.push(s); }
    stationMarkers.forEach(m => m.remove()); stationMarkers = [];
    let entrances = [];
    try { entrances = map.querySourceFeatures('basemap', { sourceLayer: 'pois', filter: ['==', ['get', 'kind'], 'subway_entrance'] }); } catch (e) {}
    for (const st of picked) {
      const el = document.createElement('div');
      el.className = 'cr-station';
      el.innerHTML = `<span class="m">M</span><span class="nm">${st.name}</span>`;
      el.addEventListener('click', ev => {
        ev.stopPropagation();
        let ents = 0;
        for (const e of entrances) { const c = featCoord(e); if (c && distM(c, st.coord) < 260) ents++; }
        const chips = st.lines.map(r => { const d = metroLineDisplay(r); return `<span style="background:${d.color};color:#fff;border-radius:4px;padding:1px 7px;font-weight:800;cursor:pointer" onclick="CITYREAL.hiMetro('${r}')">${d.label}</span>`; }).join(' ');
        sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button><h4>${st.name} · 地铁站</h4><p>途经线路：${chips || '—'}<br>出入口 ${ents || '若干'} 个${envLine(st.coord)}</p>`;
        sheet.classList.add('on');
      });
      stationMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(st.coord).addTo(map));
    }
    applyStationVis();
  }
  let busData = null, busLoading = false, busDataFile = null, busNoData = false, busInView = 0, busStopsInView = 0, busStopsRendered = 0;
  // 公交数据按城市取文件：bus-gz.json 是广东全省 OSM 公交数据（广州/深圳/佛山等都在其中，buildBus 按当前视野过滤），
  // bus-cd.json 是成都 OSM 公交数据（2026-12-10 从四川包同法提取：30 条线路 / 1605 站，OSM 成都公交覆盖本身较薄，取不到时图层留空、不编数据）。
  const BUS_FILE_BY_CITY = { '广州市': 'bus-gz.json', '深圳市': 'bus-gz.json', '成都市': 'bus-cd.json' };
  function busFileFor(city) { return BUS_FILE_BY_CITY[city] || null; }
  function showBusNoData(city) {
    try {
      sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button><h4>公交</h4><p>${String(city || '').replace(/市$/, '')}还没有公交线路数据。</p>`;
      sheet.classList.add('on');
    } catch (e) {}
  }
  const BUS_COLORS = ['#D96C3F', '#3E6FA8', '#5F8A4C', '#A05B8A', '#C4553B', '#2E7D74', '#8A6D3B', '#46618A', '#7A9A5B', '#B8860B'];
  function busColor(ref) { let h = 0; for (const ch of String(ref)) h = (h * 31 + ch.charCodeAt(0)) % 997; return BUS_COLORS[h % BUS_COLORS.length]; }
  async function loadBus() {
    const city = cfg ? cfg.city : null;
    const file = city ? busFileFor(city) : null;
    if (!file) { busData = { routes: [], stops: [] }; busDataFile = null; busNoData = true; if (layers.bus) buildBus(); if (busNoData && layers.bus && cfg && cfg.city === city) showBusNoData(city); return; }
    if (busData && busDataFile === file) { if (layers.bus) buildBus(); return; }
    if (busLoading) return;
    busLoading = true;
    try {
      const r = await fetch(ASSET + file);
      if (r.ok) { busData = await r.json(); busDataFile = file; busNoData = false; }
      else { busData = { routes: [], stops: [] }; busDataFile = file; busNoData = true; }
    } catch (e) { busData = { routes: [], stops: [] }; busDataFile = file; busNoData = true; }
    busLoading = false;
    if (busData && layers.bus) buildBus();
    if (busNoData && layers.bus && cfg && cfg.city === city) showBusNoData(city);
  }
  function buildBus() {
    if (!map || !busData) return;
    try {
      const b = map.getBounds(), pad = 0.03, ctr = map.getCenter().toArray();
      const inB = (lng, lat) => lng > b.getWest() - pad && lng < b.getEast() + pad && lat > b.getSouth() - pad && lat < b.getNorth() + pad;
      const scored = [];
      for (const r of busData.routes) {
        let best = 1e12, hit = false;
        for (const ln of r.lines) for (let i = 0; i + 1 < ln.length; i += 2) { if (inB(ln[i], ln[i + 1])) { hit = true; const d = distM([ln[i], ln[i + 1]], ctr); if (d < best) best = d; } }
        if (hit) scored.push({ r, best });
      }
      scored.sort((a, b2) => a.best - b2.best);
      busInView = scored.length;
      buildBusVehicles(scored.map(x => x.r));
      const feats = [];
      for (const { r } of scored.slice(0, 110)) for (const ln of r.lines) {
        const coords = [];
        for (let i = 0; i + 1 < ln.length; i += 2) coords.push([ln[i], ln[i + 1]]);
        if (coords.length > 1) feats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: { ref: r.ref, name: r.name, from: r.from, to: r.to, color: busColor(r.ref || r.name) } });
      }
      // 站点只画离中心最近的 420 个（渲染上限，防图层过重），但 busStopsInView 记
      // 视野内全部站点数（2026-12-10 v2.0 修正：此前先 slice(0, 420) 再取 length，
      // 视野内站点一超 420 就恒报 420，广州/深圳/成都三城读数全撞在上限上，与
      // 真实视野不符；busStopsRendered 另记实际画出的站数，供验收区分两者）。
      const stopsInView = busData.stops.filter(s => inB(s[0], s[1]));
      busStopsInView = stopsInView.length;
      const stopFeats = stopsInView.map(s => ({ s, d: distM([s[0], s[1]], ctr) })).sort((a, b2) => a.d - b2.d).slice(0, 420).map(({ s }) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [s[0], s[1]] }, properties: { name: s[2], refs: s[3] } }));
      busStopsRendered = stopFeats.length;
      const gj = { type: 'FeatureCollection', features: feats }, sg = { type: 'FeatureCollection', features: stopFeats };
      if (map.getSource('bus')) { map.getSource('bus').setData(gj); map.getSource('busstops').setData(sg); }
      else {
        map.addSource('bus', { type: 'geojson', data: gj });
        map.addSource('busstops', { type: 'geojson', data: sg });
        map.addLayer({ id: 'bus-lines', type: 'line', source: 'bus', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.1, 15, 2], 'line-opacity': 0.8 } }, 'labels-roads');
        map.addLayer({ id: 'bus-stops', type: 'circle', source: 'busstops', minzoom: 13.5, paint: { 'circle-radius': 3.4, 'circle-color': '#2E6DA4', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } }, 'labels-roads');
        map.on('click', 'bus-lines', e => { const pr = e.features[0].properties; sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button><h4>${pr.ref ? pr.ref + ' 路 · ' : ''}公交线路</h4><p>${pr.name || ''}<br>${pr.from || ''} → ${pr.to || ''}</p><button class="cr-hibtn" onclick="CITYREAL.hiBus('${String(pr.ref).replace(/'/g, "\\'")}')">高亮全线</button>`; sheet.classList.add('on'); });
        map.on('click', 'bus-stops', e => { const pr = e.features[0].properties; const refs = pr.refs ? pr.refs.split(',').map(x => { const lab = /路/.test(x) ? x : x + '路'; return `<span class="cr-refchip" onclick="CITYREAL.hiBus('${x.replace(/'/g, "\\'")}')">${lab}</span>`; }).join('') : '—'; sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button><h4>${pr.name || '公交站'}</h4><p>途经公交（点线路看全线）：<br>${refs}</p>`; sheet.classList.add('on'); });
      }
    } catch (e) {}
  }
  let hiOn = false;
  function hiDim(on) {
    const o = on ? 0.1 : null;
    try { if (map.getLayer('bus-lines')) map.setPaintProperty('bus-lines', 'line-opacity', on ? 0.1 : 0.8); } catch (e) {}
    try { if (map.getLayer('bus-stops')) map.setPaintProperty('bus-stops', 'circle-opacity', on ? 0.2 : 1); } catch (e) {}
    try { if (map.getLayer('transit-subway')) map.setPaintProperty('transit-subway', 'line-opacity', on ? 0.13 : 1); } catch (e) {}
    try { if (map.getLayer('transit-rail')) map.setPaintProperty('transit-rail', 'line-opacity', on ? 0.13 : 1); } catch (e) {}
  }
  function hiShow(feats, color, title, sub, ends) {
    if (!map || !feats.length) return;
    hiOn = true;
    const src = map.getSource('hiline'); if (src) src.setData({ type: 'FeatureCollection', features: feats });
    const ts = map.getSource('hiterm');
    if (ts) ts.setData({ type: 'FeatureCollection', features: ends.filter(e => e.coord).map(e => ({ type: 'Feature', geometry: { type: 'Point', coordinates: e.coord }, properties: { label: e.label, color } })) });
    hiDim(true);
    let minLng = 1e9, minLat = 1e9, maxLng = -1e9, maxLat = -1e9;
    for (const f of feats) for (const c of f.geometry.coordinates) { if (c[0] < minLng) minLng = c[0]; if (c[0] > maxLng) maxLng = c[0]; if (c[1] < minLat) minLat = c[1]; if (c[1] > maxLat) maxLat = c[1]; }
    try { map.fitBounds([[minLng, minLat], [maxLng, maxLat]], { padding: 46, duration: 900, maxZoom: 14.2 }); } catch (e) {}
    sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button><h4>${title}</h4><p>${sub}</p><button class="cr-hibtn" onclick="CITYREAL.clearHi()">取消高亮</button>`;
    sheet.classList.add('on');
  }
  function hiBusLine(ref) {
    if (!busData) return;
    const rs = busData.routes.filter(r => r.ref === ref);
    if (!rs.length) return;
    const color = busColor(ref), feats = [];
    let longest = null;
    for (const r of rs) for (const ln of r.lines) { const coords = flatToCoords(ln); if (coords.length > 1) { feats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: { color } }); const s = segLen(coords); if (!longest || s.L > longest.L) longest = { s, coords }; } }
    const label = ref.length <= 8 && !/路/.test(ref) ? ref + '路' : ref;
    hiShow(feats, color, `${label} · 全线高亮`, `${rs[0].name || ''}<br>${rs[0].from || ''} → ${rs[0].to || ''}`, longest ? [{ coord: longest.coords[0], label: '起点 ' + (rs[0].from || '') }, { coord: longest.coords[longest.coords.length - 1], label: '终点 ' + (rs[0].to || '') }] : []);
  }
  function hiMetroLine(ref) {
    if (!metroData) return;
    const L = (metroData.lines || []).find(x => x.ref === ref);
    if (!L) return;
    const disp = metroLineDisplay(ref), feats = [];
    let longest = null;
    for (const ln of L.lines) {
      const coords = flatToCoords(ln).filter(c => c[0] > 112.9 && c[0] < 114.0 && c[1] > 22.4 && c[1] < 23.75);
      if (coords.length > 1) { feats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: { color: disp.color } }); const s = segLen(coords); if (!longest || s.L > longest.L) longest = { s, coords }; }
    }
    const m = L.name.match(/：(.+?)\s*(?:→|->)\s*(.+)$/);
    const ends = longest ? [{ coord: longest.coords[0], label: m ? '起点 ' + m[1] : '起点' }, { coord: longest.coords[longest.coords.length - 1], label: m ? '终点 ' + m[2] : '终点' }] : [];
    hiShow(feats, disp.color, `${disp.label} · 全线高亮`, L.name, ends);
  }
  function clearHi() {
    hiOn = false;
    if (!map) return;
    const src = map.getSource('hiline'); if (src) src.setData({ type: 'FeatureCollection', features: [] });
    const ts = map.getSource('hiterm'); if (ts) ts.setData({ type: 'FeatureCollection', features: [] });
    hiDim(false);
    sheet.classList.remove('on');
  }
  // ===== city dynamics: activity factor + delivery riders =====
  function actF() { const ph = phaseOf(hour); const base = ph === '午市' ? 1 : ph === '晚市' ? 0.95 : ph === '早市' ? 0.7 : ph === '下午茶' ? 0.5 : ph === '夜宵' ? 0.3 : 0.05; return Math.min(1.25, base * (curHoliday ? curHoliday.boost : 1)); }
  let riders = [], roadGraph = null, dynT = 0;
  function buildGraph() {
    roadGraph = new Map();
    const key = c => c[0].toFixed(4) + ',' + c[1].toFixed(4);
    segments.forEach((s, i) => {
      const a = key(s.coords[0]), b = key(s.coords[s.coords.length - 1]);
      if (!roadGraph.has(a)) roadGraph.set(a, []);
      if (!roadGraph.has(b)) roadGraph.set(b, []);
      roadGraph.get(a).push({ seg: i, end: 0 });
      roadGraph.get(b).push({ seg: i, end: 1 });
    });
  }
  function makeRoute(from) {
    if (!segments.length) return null;
    if (!roadGraph) buildGraph();
    const key = c => c[0].toFixed(4) + ',' + c[1].toFixed(4);
    let best = -1, bd = 1e18;
    segments.forEach((s, i) => { const c = s.coords[Math.floor(s.coords.length / 2)]; const d = (c[0] - from[0]) ** 2 + (c[1] - from[1]) ** 2; if (d < bd) { bd = d; best = i; } });
    if (best < 0) return null;
    const target = 650 + Math.random() * 850;
    const first = segments[best];
    let coords = Math.random() < 0.5 ? [...first.coords] : [...first.coords].reverse();
    let total = first.L;
    const used = new Set([best]);
    let head = coords[coords.length - 1];
    while (total < target && used.size < 18) {
      const opts = (roadGraph.get(key(head)) || []).filter(o => !used.has(o.seg));
      if (!opts.length) break;
      const o = opts[Math.floor(Math.random() * opts.length)];
      const s = segments[o.seg]; used.add(o.seg);
      const pts = o.end === 0 ? s.coords : [...s.coords].reverse();
      coords = coords.concat(pts.slice(1));
      total += s.L; head = coords[coords.length - 1];
    }
    return total >= 260 ? segLen(coords) : null;
  }
  let riderStats = { delivered: 0, onTime: 0 };
  function activeOrdersOf(storeName) {
    try {
      const orders = (G() && G().state && G().state.delivery && Array.isArray(G().state.delivery.orders)) ? G().state.delivery.orders : null;
      if (!orders) return null;
      const real = _findRealStore(storeName);
      const live = ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'];
      return orders.filter(o => live.includes(o.state) && (!real || o.storeId === real.id)).length;
    } catch (e) { return null; }
  }
  function spawnRiders(force) {
    if (!layers.delivery || !segments.length) return;
    const stores = cityStores(cfg);
    const D = dyn();
    for (let i = 0; i < stores.length; i++) {
      const name = stores[i];
      if (!force && Math.random() < 0.3) continue;
      // v2.35 动态配送：骑手数由真实在途单量+时段+天气定（雨天单子涌向外卖，
      // 路上骑手自然变多）；读不到订单时按时段人气估。
      const orders = activeOrdersOf(name);
      const cap = D ? D.riderDemand({ hour, weather: WXS[wxIdx].k, orders: orders == null ? actF() * 36 : orders }) : Math.round(3 * actF());
      let guard = 0;
      while (riders.filter(r => r.store === name).length < cap && guard++ < 6) {
        const route = makeRoute(storeCoord(name, i, cfg.center));
        if (!route) break;
        riders.push({ store: name, route, d: 0, phase: 'pickup', pause: 1 + Math.random() * 2, speed: 8.5 + Math.random() * 3.5, born: Date.now() });
        if (!force) break;
      }
    }
  }
  function stepRiders(dt) {
    const D = dyn();
    // v2.42 骑手速度吃拥堵指数；提前安排了天气补贴的，骑手愿意多跑、快一截
    let prepMul = 1;
    try { if (D && typeof D.wxPrepFactors === 'function') prepMul = D.wxPrepFactors(day).riderSpeedMul; } catch (e) {}
    const spdF = (D ? D.riderSpeedFactor({ weather: WXS[wxIdx].k, traffic: congestionNow() }) : (rushNow() ? 0.6 : 1)) * prepMul;
    for (const r of riders) {
      if (r.phase === 'pickup' || r.phase === 'drop') {
        r.pause -= dt;
        if (r.pause <= 0) r.phase = r.phase === 'pickup' ? 'out' : 'back';
        continue;
      }
      r.d += r.speed * spdF * dt * (r.phase === 'out' ? 1 : -1);
      if (r.phase === 'out' && r.d >= r.route.L) {
        r.d = r.route.L; r.phase = 'drop'; r.pause = 2.5;
        riderStats.delivered++;
        // 准时口径：全程用时（图上时间压缩后）不超过路程对应的承诺时长
        if ((Date.now() - r.born) / 1000 <= r.route.L / 7) riderStats.onTime++;
      }
      else if (r.phase === 'back' && r.d <= 0) r.done = true;
    }
    riders = riders.filter(r => !r.done);
    const ls = map.getSource('delivery'), ps = map.getSource('riders');
    const phaseMeta = { pickup: ['#F6C453', '取餐'], out: ['#E8890C', '送餐'], drop: ['#7BC98F', '送达'], back: ['#8FA3B8', '返程'] };
    if (ls) ls.setData({ type: 'FeatureCollection', features: layers.delivery ? riders.filter(r => r.phase === 'out').map(r => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: r.route.coords }, properties: {} })) : [] });
    if (ps) ps.setData({ type: 'FeatureCollection', features: layers.delivery ? riders.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: pointAlong(r.route, r.d) }, properties: { color: phaseMeta[r.phase][0], label: phaseMeta[r.phase][1] } })) : [] });
  }
  function refreshHeat() {
    if (!map || !poiList.length) return;
    const hs = map.getSource('heat');
    if (hs) { const feats = poiList.filter(p => p.cls === 'mall' || p.cls === 'food' || p.cls === 'shop').slice(0, 70).map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p.coord }, properties: {} })); const sts = cityStores(cfg); sts.forEach((n, i) => feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: storeCoord(n, i, cfg.center) }, properties: {} })); hs.setData({ type: 'FeatureCollection', features: feats }); }
    const as = map.getSource('activity');
    if (as) as.setData({ type: 'FeatureCollection', features: poiList.filter(p => p.cls === 'mall').slice(0, 10).map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p.coord }, properties: {} })) });
    const fs = map.getSource('fest');
    if (fs) { if (curHoliday) { const pts = poiList.filter(p => p.cls === 'mall').slice(0, 8).map(p => p.coord); const sts2 = cityStores(cfg); sts2.forEach((n, i) => pts.push(storeCoord(n, i, cfg.center))); fs.setData({ type: 'FeatureCollection', features: pts.map(c => ({ type: 'Feature', geometry: { type: 'Point', coordinates: c }, properties: { color: curHoliday.color } })) }); } else fs.setData({ type: 'FeatureCollection', features: [] }); }
  }
  function actInfo(coord) {
    if (!coord || !poiList.length) return '';
    let n = 0;
    for (const p of poiList) { const dd = Math.hypot((p.coord[0] - coord[0]) * 95500, (p.coord[1] - coord[1]) * 111320); if (dd < 600) n++; }
    const base = Math.min(100, 26 + n * 3);
    const live = Math.round(base * (0.3 + 0.7 * actF()));
    const st = streetNow();
    // v2.42 路上堵不堵、路过的人进店几成、街区这阵子的走势
    let extra = '';
    try {
      const D = dyn(), cong = congestionNow(), conv = pedConvNow();
      const split = (D && typeof D.pedSplit === 'function')
        ? D.pedSplit({ arrived: conv.arrived, rate: conv.rate }) : null;
      extra = `<br>路上${D && D.congestionLabel ? D.congestionLabel(cong) : ''}（拥堵 ${Math.round(cong * 100)}）` +
        (detourCarsOn() ? ` · ${detourCarsOn()} 辆车改走次干道` : '') +
        (split && split.entered ? `<br>今天路过约 ${split.passersby.toLocaleString()} 人，进店 ${split.entered.toLocaleString()} 人（约 ${Math.round(split.rate * 100)}%）` : `<br>路过的人约 ${Math.round(conv.rate * 100)}% 会进店`);
      if (D && typeof D.prosperityHTML === 'function' && cfg) {
        extra += '<br>' + D.prosperityHTML(cfg.city.replace(/市$/, ''));
      }
    } catch (e) {}
    return `<br>商圈活跃度 <b>${live}</b>（${phaseOf(hour)} · 周边 ${n} 个商业点）<br>街区繁荣度 <b>${st.score}</b> · 招牌${st.sign > 0.75 ? '亮堂' : st.sign > 0.5 ? '寻常' : '冷清'} · 空铺 ${st.vacantShown} 间${extra}`;
  }
  function setBusVis() { for (const id of ['bus-lines', 'bus-stops']) { try { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', layers.bus ? 'visible' : 'none'); } catch (e) {} } }
  let trains = [], busVehicles = [], trainsBuilt = false;
  function flatToCoords(flat) { const c = []; for (let i = 0; i + 1 < flat.length; i += 2) c.push([flat[i], flat[i + 1]]); return c; }
  function pointAlongRaw(seg, d) { const { coords, cum, L } = seg; d = Math.max(0, Math.min(L, d)); let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const f = (d - cum[i - 1]) / Math.max(1, cum[i] - cum[i - 1]); return [coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * f, coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * f]; }
  function buildTrains() {
    if (!metroData || trainsBuilt) return;
    trainsBuilt = true; trains = [];
    for (const L of metroData.lines) {
      let best = null;
      for (const ln of L.lines) { const coords = flatToCoords(ln); if (coords.length > 1) { const s = segLen(coords); if (!best || s.L > best.L) best = s; } }
      if (!best || best.L < 1500) continue;
      const disp = metroLineDisplay(L.ref);
      for (let k = 0; k < 2; k++) trains.push({ seg: best, d: best.L * (0.2 + 0.45 * k), speed: 15 + Math.random() * 4, dir: k ? -1 : 1, color: disp.color, label: disp.label.replace('线', '') });
    }
  }
  function buildBusVehicles(routeList) {
    busVehicles = [];
    for (const r of routeList.slice(0, 12)) {
      let best = null;
      for (const ln of r.lines) { const coords = flatToCoords(ln); if (coords.length > 1) { const s = segLen(coords); if (!best || s.L > best.L) best = s; } }
      if (!best || best.L < 800) continue;
      busVehicles.push({ seg: best, d: Math.random() * best.L, speed: 7 + Math.random() * 3, dir: 1, color: busColor(r.ref || r.name), label: (r.ref || '').slice(0, 5) });
    }
  }
  function transitInfo(coord) {
    if (!coord) return '';
    let score = 0; const parts = [];
    if (metroData) {
      let best = null;
      for (const s of metroData.stations) { const d = distM(coord, s.coord); if (!best || d < best.d) best = { name: s.name, d }; }
      if (best && best.d <= 3000) { parts.push(`地铁 ${best.name}站 ${Math.round(best.d)}m`); score += best.d <= 300 ? 50 : best.d <= 600 ? 38 : best.d <= 1000 ? 25 : best.d <= 1500 ? 12 : 4; }
    }
    if (busData) {
      let bd = 1e9;
      for (const s of busData.stops) { const d = distM(coord, [s[0], s[1]]); if (d < bd) bd = d; }
      let lineCount = 0;
      for (const r of busData.routes) { let hit = false; for (const ln of r.lines) { for (let i = 0; i + 1 < ln.length; i += 4) { if (distM(coord, [ln[i], ln[i + 1]]) <= 500) { hit = true; break; } } if (hit) break; } if (hit) lineCount++; }
      if (bd <= 3000) { parts.push(`公交 ${lineCount} 条线 · 最近站 ${Math.round(bd)}m`); score += lineCount >= 8 ? 30 : lineCount >= 5 ? 22 : lineCount >= 3 ? 14 : lineCount >= 1 ? 7 : 0; score += bd <= 200 ? 20 : bd <= 400 ? 12 : bd <= 800 ? 5 : 0; }
    }
    if (!parts.length) return '';
    return `<br>交通评分 <b>${Math.min(100, score)}</b> · ${parts.join(' · ')}`;
  }
  function applyLabelVis() {
    if (!map) return;
    const txtVis = (layers.labels && !layers.poi) ? 'visible' : 'none';
    for (const id of ['labels-pois', 'labels-civic']) { try { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', txtVis); } catch (e) {} }
    try { if (map.getLayer('labels-places')) map.setLayoutProperty('labels-places', 'visibility', layers.labels ? 'visible' : 'none'); } catch (e) {}
    try { if (map.getLayer('labels-places')) map.setFilter('labels-places', layers.poi ? ['in', ['get', 'kind'], ['literal', ['city', 'town']]] : ['in', ['get', 'kind'], ['literal', ['city', 'town', 'suburb', 'neighbourhood', 'quarter', 'village', 'hamlet', 'locality']]]); } catch (e) {}
  }
  function nearestEnv(coord) {
    const out = {};
    for (const cls of ['mall', 'metro']) {
      let best = null;
      for (const poi of poiList) if (poi.cls === cls) { const d = distM(coord, poi.coord); if (!best || d < best.d) best = { name: poi.name, d: Math.round(d) }; }
      out[cls] = best;
    }
    try {
      const roads = map.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]] });
      let best = null;
      for (const f of roads) {
        const nm = f.properties && f.properties.name; if (!nm || !f.geometry) continue;
        const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
        for (const line of lines) for (const pt of line) { const d = distM(coord, pt); if (!best || d < best.d) best = { name: nm, d: Math.round(d) }; }
      }
      out.road = best;
    } catch (e) {}
    return out;
  }
  function envLine(coord) {
    const env = nearestEnv(coord);
    const parts = [];
    if (env.road && env.road.d < 260) parts.push('临' + env.road.name);
    if (env.mall) parts.push('近' + env.mall.name + ' ' + env.mall.d + 'm');
    if (env.metro) parts.push('地铁' + env.metro.name + ' ' + env.metro.d + 'm');
    return parts.length ? '<br>周边：' + parts.join(' · ') : '';
  }
  function buildCongestion() {
    const ctr = cityCfg ? cityCfg.center : [0, 0];
    congestionSegs = segments.map(s => ({ s, d: distM(s.coords[0], ctr) })).sort((a, b) => a.d - b.d).slice(0, 110).map(o => o.s);
    updateCongestion();
    buildTrafficFlow();
  }
  function updateCongestion() {
    if (!map || !congestionSegs.length) return;
    const rushF = rushNow() ? 1 : (hour >= 11 && hour < 14) || (hour >= 17 && hour < 20) ? 0.55 : 0.2;
    const wxF = WXS[wxIdx].k === 'rain' || WXS[wxIdx].k === 'storm' ? 0.3 : WXS[wxIdx].k === 'snow' || WXS[wxIdx].k === 'fog' ? 0.2 : 0;
    const feats = congestionSegs.map((s, i) => {
      const base = (hashN('cg' + i, cfg ? cfg.city : '') % 100) / 100;
      const lv = Math.min(1, base * 0.45 + rushF * 0.45 + wxF);
      return { type: 'Feature', geometry: { type: 'LineString', coordinates: s.coords }, properties: { color: lv > 0.72 ? '#D64532' : lv > 0.45 ? '#E8B13C' : '#57A773' } };
    });
    const src = map.getSource('congestion');
    if (src) src.setData({ type: 'FeatureCollection', features: layers.traffic ? feats : [] });
  }
  // ===== 道路车流光带：沿真实主干道（congestionSegs 同源同序）的虚线光点流动 =====
  // MapLibre 无 dash-offset，靠周期性切换 dasharray 相位模拟流动；相位序列总长恒定 3.2（线宽倍数）
  const FLOW_DASH = (() => {
    const seq = [], DASH = 1.2, PERIOD = 3.2, STEPS = 16;
    for (let k = 0; k < STEPS; k++) {
      const o = PERIOD * k / STEPS;
      if (o === 0) seq.push([DASH, PERIOD - DASH]);
      else if (o + DASH <= PERIOD) seq.push([0.01, o - 0.01, DASH, PERIOD - o - DASH]);
      else seq.push([o + DASH - PERIOD, PERIOD - DASH, PERIOD - o]);
    }
    return seq;
  })();
  let flowDashIdx = 0, flowSegCount = 0;
  function buildTrafficFlow() {
    if (!map) return;
    const src = map.getSource('trafficflow');
    if (!src) return;
    const feats = congestionSegs.slice(0, 80).map((s, i) => {
      const base = (hashN('cg' + i, cfg ? cfg.city : '') % 100) / 100;
      return { type: 'Feature', geometry: { type: 'LineString', coordinates: s.coords }, properties: { lv: Math.round(base * 100) } };
    });
    flowSegCount = feats.length;
    src.setData({ type: 'FeatureCollection', features: feats });
    syncTrafficFlowVis();
  }
  function syncTrafficFlowVis() {
    if (!map) return;
    for (const id of ['traffic-glow', 'traffic-flow']) {
      try { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', layers.traffic && curTier === 'city' ? 'visible' : 'none'); } catch (e) {}
    }
  }
  // ===== v2.34 天际线层次②/塔冠/桥梁/江面倒影（同源派生示意，图例见 crBlockNote）=====
  // 全部只读已加载瓦片（buildings/roads/water/landuse），不新增瓦片请求、不改 tileSize；
  // 只在 collectAll / moveend 的既有节流节奏里重建，并按「中心 400 米格 + 缩放档 + 城市」
  // 缓存，中心没挪出格就不重算；每层都有 zoom 门控与数量上限（远景 460 / 塔冠 190 /
  // 倒影 80 栋×3 带 / 桥梁 10 座、体量 650）。形态全部由高度、类型与坐标哈希确定性
  // 生成，同一栋楼每次重建长一个样，不随机闪烁。
  let skylineCount = 0, crownCount = 0, bridgeCount = 0, reflectCount = 0, lastSceneryKey = '';
  // 水体/公园多边形收集（bbox 预筛 + 点在环内），街区示意与本节共用
  function avoidPolys(srcLayers, cap) {
    const polys = [];
    for (const layer of srcLayers) {
      let feats = [];
      try { feats = map.querySourceFeatures('basemap', { sourceLayer: layer }); } catch (e) {}
      for (const f of feats) {
        if (!f.geometry || polys.length >= cap) continue;
        if (layer === 'landuse' && !['park', 'pitch', 'cemetery', 'nature_reserve', 'forest', 'grass', 'meadow'].includes((f.properties || {}).kind)) continue;
        const rings = f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map(poly => poly[0]) : [];
        for (const ring of rings) {
          if (!ring || ring.length < 4 || polys.length >= cap) continue;
          let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
          for (const pt of ring) { if (pt[0] < x0) x0 = pt[0]; if (pt[0] > x1) x1 = pt[0]; if (pt[1] < y0) y0 = pt[1]; if (pt[1] > y1) y1 = pt[1]; }
          polys.push({ ring, x0, y0, x1, y1, water: layer === 'water' });
        }
      }
    }
    return polys;
  }
  function inPolys(polys, lng, lat) {
    for (const p of polys) if (lng >= p.x0 && lng <= p.x1 && lat >= p.y0 && lat <= p.y1 && pointInRing([lng, lat], p.ring)) return true;
    return false;
  }
  function buildScenery() {
    if (!map) return;
    const srcSky = map.getSource('skyline'), srcCrown = map.getSource('crowns'),
      srcBridge = map.getSource('bridges'), srcRefl = map.getSource('reflect');
    if (!srcSky || !srcCrown || !srcBridge || !srcRefl) return;
    const empty = { type: 'FeatureCollection', features: [] };
    const clearAll = () => {
      if (skylineCount) { skylineCount = 0; srcSky.setData(empty); }
      if (crownCount) { crownCount = 0; srcCrown.setData(empty); }
      if (bridgeCount) { bridgeCount = 0; srcBridge.setData(empty); }
      if (reflectCount) { reflectCount = 0; srcRefl.setData(empty); }
    };
    const z = map.getZoom();
    if (curTier !== 'city' || z < 11.7) { clearAll(); lastSceneryKey = ''; syncBlockNote(); return; }
    const ctr = map.getCenter().toArray();
    const mPerLng = 111320 * Math.cos(ctr[1] * Math.PI / 180), mPerLat = 111320;
    const zBand = z < 12.6 ? 0 : z < 13.6 ? 1 : z < 14.6 ? 2 : 3;
    /* v2.95 细节预算进几何：缩放/真实门店数定 detailScale（只降不升），
       预算档变化才重建（进缓存键），昼夜/天气只改 paint 不重建几何。 */
    const D95 = dyn();
    let stores95 = 68;
    try {
      const list95 = (G() && G().state && G().state.stores && Array.isArray(G().state.stores.list)) ? G().state.stores.list : [];
      if (list95.length) stores95 = list95.filter(st => st && st.status !== '停业整顿' && st.status !== '已关闭').length;
    } catch (e) {}
    const budget95 = (D95 && D95.detailBudget) ? D95.detailBudget({ zoom: z, stores: stores95 }) : null;
    const scale95 = budget95 ? budget95.detailScale : 0.82;
    const key = Math.round(ctr[0] * mPerLng / 400) + ':' + Math.round(ctr[1] * mPerLat / 400) + ':' + zBand + ':' + (cfg ? cfg.city : '') + ':' + scale95;
    if (key === lastSceneryKey) return;
    try {
      const cityCtr = cityCfg ? cityCfg.center : ctr;
      const polys = avoidPolys(['water', 'landuse'], 300);
      const waterPolys = polys.filter(p => p.water);
      const bFeats = map.querySourceFeatures('basemap', { sourceLayer: 'buildings' });
      if (!bFeats.length && !waterPolys.length) return; // 瓦片还没到：不写缓存，下个节流点再试
      lastSceneryKey = key;
      // 真实建筑中心格（远景剪影避开真楼、塔冠/倒影去重共用）
      const bCell = new Set(), bList = [], bSeen = new Set();
      for (const f of bFeats) {
        if (!f.geometry || (f.properties || {}).kind === 'address') continue;
        const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0]
          : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : null;
        if (!ring || ring.length < 4) continue;
        let cx = 0, cy = 0; const n = ring.length - 1 > 0 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.length - 1 : ring.length;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (let i = 0; i < n; i++) { cx += ring[i][0]; cy += ring[i][1]; if (ring[i][0] < x0) x0 = ring[i][0]; if (ring[i][0] > x1) x1 = ring[i][0]; if (ring[i][1] < y0) y0 = ring[i][1]; if (ring[i][1] > y1) y1 = ring[i][1]; }
        cx /= n; cy /= n;
        bCell.add(Math.round(cx * mPerLng / 120) + ':' + Math.round(cy * mPerLat / 120));
        const dk2 = cx.toFixed(4) + ',' + cy.toFixed(4);
        if (bSeen.has(dk2)) continue; bSeen.add(dk2);
        const pr = f.properties || {};
        const h = pr.height || (pr.kind_detail === 'office' ? 62 : pr.kind_detail === 'hotel' ? 45 : pr.kind_detail === 'residential' || pr.kind_detail === 'apartments' ? 24 : 0);
        bList.push({ ring, n, cx, cy, h, kd: pr.kind_detail || '', w: Math.max(12, (x1 - x0) * mPerLng), seed: hashN(dk2, 'crown') });
      }
      // ---- ① 远景建筑群剪影：中心外 2.35–5.4km 环带，成簇低对比体量补地平线 ----
      // 中缩放段真实瓦片只有零星高层、街区示意只到 2.6km，环带把远景天际线补满；
      // 越靠近市中心越密越高，粗格哈希成簇（不是均匀撒盐），避开水面/公园/真楼。
      if (z <= 14.95) {
        const stepM = z < 12.8 ? 230 : 190, R0 = 2350, R1 = 5400;
        const lngStep = stepM / mPerLng, latStep = stepM / mPerLat;
        const i0 = Math.floor((ctr[0] - R1 / mPerLng) / lngStep), i1 = Math.ceil((ctr[0] + R1 / mPerLng) / lngStep);
        const j0 = Math.floor((ctr[1] - R1 / mPerLat) / latStep), j1 = Math.ceil((ctr[1] + R1 / mPerLat) / latStep);
        const cands = [];
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const lng = (i + 0.5 + (bmRand(i, j, 'sx') - 0.5) * 0.4) * lngStep;
          const lat = (j + 0.5 + (bmRand(i, j, 'sy') - 0.5) * 0.4) * latStep;
          const dCtr = distM([lng, lat], ctr);
          if (dCtr < R0 || dCtr > R1) continue;
          const dCity = distM([lng, lat], cityCtr);
          const cluster = bmRand(Math.floor(i / 4), Math.floor(j / 4), 'skyC');
          const keepP = Math.min(0.72, (dCity < 2500 ? 0.5 : dCity < 4500 ? 0.38 : 0.26) * (0.45 + cluster));
          if (bmRand(i, j, 'skyKeep') > keepP) continue;
          if (bCell.has(Math.round(lng * mPerLng / 120) + ':' + Math.round(lat * mPerLat / 120))) continue;
          if (inPolys(polys, lng, lat)) continue;
          cands.push({ i, j, lng, lat, dCity, cluster, cap: bmRand(i, j, 'skyCap') });
        }
        cands.sort((a, b) => a.cap - b.cap);
        const feats = [];
        for (const c of cands.slice(0, 460)) {
          const w = 32 + bmRand(c.i, c.j, 'sw') * 30, dep = 26 + bmRand(c.i, c.j, 'sd') * 24;
          const rot = (Math.floor(bmRand(c.i, c.j, 'srot') * 5) - 2) * 0.21;
          const cos = Math.cos(rot), sin = Math.sin(rot);
          const ring = [[-w / 2, -dep / 2], [w / 2, -dep / 2], [w / 2, dep / 2], [-w / 2, dep / 2], [-w / 2, -dep / 2]]
            .map(([x, y]) => [c.lng + (x * cos - y * sin) / mPerLng, c.lat + (x * sin + y * cos) / mPerLat]);
          const centerBonus = Math.max(0, 42 - c.dCity / 110) * (0.4 + bmRand(c.i, c.j, 'sh2') * 0.6);
          const h = Math.round(Math.min(105, 15 + bmRand(c.i, c.j, 'sh') * 30 + centerBonus + (c.cluster > 0.78 ? 18 * bmRand(c.i, c.j, 'sh3') : 0)));
          feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: { h, s: Math.floor(bmRand(c.i, c.j, 'ss') * 3) } });
        }
        skylineCount = feats.length;
        srcSky.setData({ type: 'FeatureCollection', features: feats });
      } else if (skylineCount) { skylineCount = 0; srcSky.setData(empty); }
      // ---- ② 高层顶部退台/塔冠：轮廓向中心收分后坐在屋顶盖上，形态按类型分 ----
      // 写字楼收得狠、塔冠高（金/玻璃蓝两色）；酒店中等（暖石）；住宅收得浅、冠低；
      // 135 米以上再叠第二级小塔冠。同一栋的收分与冠高只由坐标哈希与类型决定。
      if (z >= 12.9) {
        const tall = bList.filter(b => b.h >= 55 || ((b.kd === 'office' || b.kd === 'hotel') && b.h >= 42))
          .sort((a, b) => b.h - a.h).slice(0, 150);
        const feats = [];
        const shrink = (b, s) => {
          const ring = [];
          for (let i = 0; i < b.n; i++) ring.push([b.cx + (b.ring[i][0] - b.cx) * s, b.cy + (b.ring[i][1] - b.cy) * s]);
          ring.push(ring[0].slice());
          return ring;
        };
        for (const b of tall) {
          if (feats.length >= 190) break;
          const r = (b.seed % 100) / 100;
          const s = b.kd === 'office' ? 0.58 + r * 0.12 : b.kd === 'hotel' ? 0.66 + r * 0.12
            : (b.kd === 'residential' || b.kd === 'apartments') ? 0.72 + r * 0.12 : 0.62 + r * 0.14;
          const crownH = b.h >= 135 ? 12 + (b.seed % 11) : b.kd === 'office' ? 8 + (b.seed % 9)
            : b.kd === 'hotel' ? 6 + (b.seed % 6) : 4 + (b.seed % 4);
          const k = b.kd === 'office' ? b.seed % 2 : b.kd === 'hotel' ? 2 : b.seed % 4;
          const base = b.h + 2.2, top = base + crownH;
          feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [shrink(b, s)] }, properties: { base, top, k } });
          if (b.h >= 135 && feats.length < 190) {
            feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [shrink(b, s * 0.62)] }, properties: { base: top, top: top + 5 + (b.seed % 6), k } });
          }
        }
        crownCount = feats.length;
        srcCrown.setData({ type: 'FeatureCollection', features: feats });
      } else if (crownCount) { crownCount = 0; srcCrown.setData(empty); }
      // ---- ③ 江面建筑倒影近似：临水高层向水面投三段渐淡色带（非真实反射）----
      // 只取距水面 420 米内、38 米以上的楼，色带自岸线向江心延伸、逐段变淡变窄，
      // 段中点不在水里就截断（凹岸不把倒影画上陆地）；颜色随昼夜在 applyCycle 走。
      if (z >= 12.5 && z <= 15.9 && waterPolys.length) {
        const near = [];
        for (const b of bList) {
          if (b.h < 38 || inPolys(waterPolys, b.cx, b.cy)) continue;
          let best = null, bestD = 421;
          for (const p of waterPolys) {
            const dx = Math.max(p.x0 - b.cx, 0, b.cx - p.x1) * mPerLng, dy = Math.max(p.y0 - b.cy, 0, b.cy - p.y1) * mPerLat;
            if (Math.hypot(dx, dy) > bestD) continue;
            const step = Math.max(1, Math.floor(p.ring.length / 70));
            for (let i = 0; i < p.ring.length; i += step) {
              const d = distM([b.cx, b.cy], p.ring[i]);
              if (d < bestD) { bestD = d; best = p.ring[i]; }
            }
          }
          if (best) near.push({ b, best, bestD, score: b.h / (60 + bestD) });
        }
        near.sort((a, b) => b.score - a.score);
        /* v2.95 倒影栋数/带数读 waterfrontPlan 预算（≤80 栋、带总数
           ≤240，缩放拉远或门店多时只降不升） */
        const wf95 = (D95 && D95.waterfrontPlan) ? D95.waterfrontPlan({ detailScale: scale95 }) : { reflectBuildings: 80, reflectBandsPer: 3 };
        const feats = [];
        for (const { b, best } of near.slice(0, wf95.reflectBuildings)) {
          let vx = (best[0] - b.cx) * mPerLng, vy = (best[1] - b.cy) * mPerLat;
          const vl = Math.hypot(vx, vy) || 1; vx /= vl; vy /= vl;
          const sx = best[0] + vx * 14 / mPerLng, sy = best[1] + vy * 14 / mPerLat;
          const len = Math.min(240, 50 + b.h * 0.9), wid = Math.max(14, Math.min(42, b.w * 0.55));
          const oBase = Math.min(1, b.h / 90);
          let done = 0;
          const fracs = wf95.reflectBandsPer >= 3 ? [0.42, 0.34, 0.24] : [0.55, 0.45];
          const os = wf95.reflectBandsPer >= 3 ? [0.85, 0.5, 0.28] : [0.85, 0.45];
          for (let sIdx = 0; sIdx < fracs.length; sIdx++) {
            const segLenM = len * fracs[sIdx], w2 = wid * (1 - sIdx * 0.18) / 2;
            const mx = sx + vx * (done + segLenM / 2) / mPerLng, my = sy + vy * (done + segLenM / 2) / mPerLat;
            if (!inPolys(waterPolys, mx, my)) break;
            const px = -vy, py = vx;
            const quad = [[done, -w2], [done + segLenM, -w2], [done + segLenM, w2], [done, w2], [done, -w2]]
              .map(([a, c]) => [sx + (vx * a + px * c) / mPerLng, sy + (vy * a + py * c) / mPerLat]);
            feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [quad] }, properties: { o: +(os[sIdx] * oBase).toFixed(3) } });
            done += segLenM;
          }
        }
        reflectCount = feats.length;
        srcRefl.setData({ type: 'FeatureCollection', features: feats });
      } else if (reflectCount) { reflectCount = 0; srcRefl.setData(empty); }
      // ---- ④ 跨江桥梁：主干道穿水段识别 → 桥面/桥塔/分段拉索示意 ----
      // 沿路 35 米采样，落在水里的连续段 ≥110 米即认作一座桥（双向车道按桥心
      // 180 米格合并）；桥面是抬升的带状体量，桥塔按跨长定高，拉索拆成 4 级
      // 台阶小体量逼近斜线（平面线层贴地画不出斜拉索）。形态为示意，不代表
      // 真实桥型；无水/无跨水路时本层为空。
      if (z >= 12.3 && waterPolys.length) {
        const rFeats = map.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]] });
        const seenLine = new Set(), spans = [];
        for (const f of rFeats) {
          if (!f.geometry) continue;
          const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
          for (const line of lines) {
            if (line.length < 2) continue;
            const lk = line[0].join(',') + '|' + line[line.length - 1].join(',') + '|' + line.length;
            if (seenLine.has(lk)) continue; seenLine.add(lk);
            const seg = segLen(line);
            if (seg.L < 120) continue;
            let runStart = -1;
            for (let d = 0; d <= seg.L; d += 35) {
              const p = pointAlongRaw(seg, Math.min(d, seg.L));
              const inW = inPolys(waterPolys, p[0], p[1]);
              if (inW && runStart < 0) runStart = d;
              if ((!inW || d + 35 > seg.L) && runStart >= 0) {
                const runEnd = inW ? Math.min(d + 35, seg.L) : d;
                if (runEnd - runStart >= 110) {
                  const a = Math.max(0, runStart - 30), bb = Math.min(seg.L, runEnd + 30);
                  const coords = [];
                  for (let dd = a; dd <= bb; dd += 40) coords.push(pointAlongRaw(seg, dd));
                  coords.push(pointAlongRaw(seg, bb));
                  spans.push({ coords, len: bb - a, kind: (f.properties || {}).kind });
                }
                runStart = -1;
              }
            }
          }
        }
        spans.sort((a, b) => b.len - a.len);
        const picked = [], pickedCell = new Set();
        for (const sp of spans) {
          if (picked.length >= 10) break;
          const mid = sp.coords[Math.floor(sp.coords.length / 2)];
          const ck = Math.round(mid[0] * mPerLng / 180) + ':' + Math.round(mid[1] * mPerLat / 180);
          if (pickedCell.has(ck)) continue; pickedCell.add(ck);
          picked.push(sp);
        }
        const bufferLine = (coords, widthM) => {
          const left = [], right = [];
          for (let i = 0; i < coords.length; i++) {
            const a = coords[Math.max(0, i - 1)], b = coords[Math.min(coords.length - 1, i + 1)];
            let vx = (b[0] - a[0]) * mPerLng, vy = (b[1] - a[1]) * mPerLat;
            const vl = Math.hypot(vx, vy) || 1; vx /= vl; vy /= vl;
            left.push([coords[i][0] - vy * widthM / 2 / mPerLng, coords[i][1] + vx * widthM / 2 / mPerLat]);
            right.push([coords[i][0] + vy * widthM / 2 / mPerLng, coords[i][1] - vx * widthM / 2 / mPerLat]);
          }
          const ring = left.concat(right.reverse());
          ring.push(ring[0].slice());
          return ring;
        };
        /* v2.95 桥梁几何读 bridgePlan：桥塔高/拉索级数与锚点/桥面
           两侧灯带（t=3）按跨长与细节预算定；总量三重封顶——桥梁
           体量≤预算 bridgeFeats（硬顶 650）、拉索段≤cableSegments
           （硬顶 480）、灯带≤deckLightStrips（硬顶 20），只降不升。 */
        const bridgeFeatCap = budget95 ? budget95.caps.bridgeFeats : 650;
        const cableCap = budget95 ? budget95.caps.cableSegments : 480;
        const deckLightCap = budget95 ? budget95.caps.deckLightStrips : 20;
        let cableUsed = 0, deckLightUsed = 0;
        const offsetCoords = (coords, offM) => coords.map((c, i) => {
          const a = coords[Math.max(0, i - 1)], b = coords[Math.min(coords.length - 1, i + 1)];
          let vx = (b[0] - a[0]) * mPerLng, vy = (b[1] - a[1]) * mPerLat;
          const vl = Math.hypot(vx, vy) || 1; vx /= vl; vy /= vl;
          return [c[0] - vy * offM / mPerLng, c[1] + vx * offM / mPerLat];
        });
        const feats = [];
        picked.forEach((sp, spIdx) => {
          if (feats.length >= bridgeFeatCap) return;
          const bp95 = (D95 && D95.bridgePlan) ? D95.bridgePlan({ spanM: sp.len, detailScale: scale95 })
            : { towerHeightM: Math.max(40, Math.min(72, 34 + sp.len * 0.055)), cableTiers: 4, cableAnchors: 6, deckLightStrips: 2 };
          const deckW = sp.kind === 'highway' ? 17 : 13, deckTop = 8.6;
          feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [bufferLine(sp.coords, deckW)] }, properties: { base: 5, top: deckTop, t: 0 } });
          for (let ls = 0; ls < bp95.deckLightStrips && deckLightUsed < deckLightCap && feats.length < bridgeFeatCap; ls++) {
            const off = (ls === 0 ? -1 : 1) * (deckW / 2 - 0.9);
            feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [bufferLine(offsetCoords(sp.coords, off), 0.9)] }, properties: { base: deckTop, top: deckTop + 0.7, t: 3 } });
            deckLightUsed++;
          }
          if (spIdx >= 8 || sp.len < 150) return; // 短桥/排位靠后的桥只给桥面与灯带，不立塔
          const seg = segLen(sp.coords);
          const towerTop = bp95.towerHeightM;
          const towerFracs = sp.len > 420 ? [0.33, 0.67] : [0.5];
          const anchorOffs = bp95.cableAnchors >= 6 ? [-0.27, -0.18, -0.09, 0.09, 0.18, 0.27]
            : bp95.cableAnchors >= 4 ? [-0.22, -0.11, 0.11, 0.22] : [-0.16, 0.16];
          for (const tf of towerFracs) {
            if (feats.length >= bridgeFeatCap) break;
            const tp = pointAlongRaw(seg, seg.L * tf);
            const hs = 3.6;
            const sq = [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs], [-hs, -hs]]
              .map(([x, y]) => [tp[0] + x / mPerLng, tp[1] + y / mPerLat]);
            feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [sq] }, properties: { base: 0, top: towerTop, t: 1 } });
            for (const off of anchorOffs) {
              const af = tf + off;
              if (af < 0.03 || af > 0.97) continue;
              const ap = pointAlongRaw(seg, seg.L * af);
              const tiers = bp95.cableTiers;
              for (let sIdx = 0; sIdx < tiers && feats.length < bridgeFeatCap && cableUsed < cableCap; sIdx++) {
                const f0 = sIdx / tiers, f1 = (sIdx + 1) / tiers, fm = (f0 + f1) / 2;
                const p0 = [tp[0] + (ap[0] - tp[0]) * f0, tp[1] + (ap[1] - tp[1]) * f0];
                const p1 = [tp[0] + (ap[0] - tp[0]) * f1, tp[1] + (ap[1] - tp[1]) * f1];
                const top = deckTop + (towerTop - deckTop) * (1 - fm);
                feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [bufferLine([p0, p1], 1.7)] }, properties: { base: Math.max(deckTop, top - 1.5), top, t: 2 } });
                cableUsed++;
              }
            }
          }
        });
        bridgeCount = picked.length;
        srcBridge.setData({ type: 'FeatureCollection', features: feats });
      } else if (bridgeCount) { bridgeCount = 0; srcBridge.setData(empty); }
    } catch (e) { /* 瓦片未就绪时保持上一批 */ }
    syncBlockNote();
  }
  // ===== 街区示意体量层：中距离补街区密度，明确不是真实楼栋 =====
  // 确定性网格（全球经纬网格对齐，平移不跳变）+ 哈希抖动/高度；避开真实建筑、道路、水体、公园；
  // 只在 zoom 12.2–14.65 出现（贴近后真实楼栋已密，自动淡出），上限 380 栋、半径 2.6km。
  let blockMassCount = 0, lastBlockCtr = null;
  function bmRand(i, j, salt) { return (hashN(i + ':' + j, salt) % 10000) / 10000; }
  function pointInRing(pt, ring) {
    let inside = false;
    for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
      const xa = ring[a][0], ya = ring[a][1], xb = ring[b][0], yb = ring[b][1];
      if ((ya > pt[1]) !== (yb > pt[1]) && pt[0] < (xb - xa) * (pt[1] - ya) / (yb - ya) + xa) inside = !inside;
    }
    return inside;
  }
  function syncBlockNote() {
    const el = overlay.querySelector('#crBlockNote');
    if (!el) return;
    const z = map ? map.getZoom() : 0;
    el.classList.toggle('on', layers.d3 && curTier === 'city' && z >= 12.25 && (blockMassCount > 0 || skylineCount > 0 || crownCount > 0 || bridgeCount > 0 || reflectCount > 0 || z >= 13.4));
  }
  function buildBlockMass() {
    if (!map) return;
    const src = map.getSource('blockmass');
    if (!src) return;
    const z = map.getZoom();
    if (z < 12.15 || z > 15.7 || curTier !== 'city') { blockMassCount = 0; src.setData({ type: 'FeatureCollection', features: [] }); syncBlockNote(); return; }
    try {
      const ctr = map.getCenter().toArray();
      lastBlockCtr = ctr;
      const cityCtr = cityCfg ? cityCfg.center : ctr;
      const mPerLng = 111320 * Math.cos(ctr[1] * Math.PI / 180), mPerLat = 111320;
      // 阻挡点空间哈希：真实建筑中心 + 道路折点 + 门店图钉
      const CELL = 160, buckets = new Map();
      const addBlocker = (lng, lat, r) => {
        const bx = Math.floor((lng - ctr[0]) * mPerLng / CELL), by = Math.floor((lat - ctr[1]) * mPerLat / CELL);
        const key = bx + ':' + by;
        if (!buckets.has(key)) buckets.set(key, []);
        const arr = buckets.get(key);
        if (arr.length < 60) arr.push([lng, lat, r]);
      };
      let blockerTotal = 0;
      const bFeats = map.querySourceFeatures('basemap', { sourceLayer: 'buildings' });
      for (const f of bFeats) {
        if (blockerTotal >= 5000) break;
        const c = featCoord(f);
        if (c) { addBlocker(c[0], c[1], 58); blockerTotal++; }
      }
      for (const seg of segments.concat(minorSegs)) {
        for (let k = 0; k < seg.coords.length; k += 2) { addBlocker(seg.coords[k][0], seg.coords[k][1], 40); if (++blockerTotal >= 9000) break; }
        if (blockerTotal >= 9000) break;
      }
      for (const sp of storePins) addBlocker(sp.coord[0], sp.coord[1], 75);
      for (const poi of poiList) if (poi.cls === 'mall') addBlocker(poi.coord[0], poi.coord[1], 65);
      const polys = avoidPolys(['water', 'landuse'], 240);
      const blocked = (lng, lat) => {
        const bx = Math.floor((lng - ctr[0]) * mPerLng / CELL), by = Math.floor((lat - ctr[1]) * mPerLat / CELL);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          const arr = buckets.get((bx + dx) + ':' + (by + dy));
          if (!arr) continue;
          for (const b of arr) if (distM([lng, lat], b) < b[2]) return true;
        }
        for (const p of polys) if (lng >= p.x0 && lng <= p.x1 && lat >= p.y0 && lat <= p.y1 && pointInRing([lng, lat], p.ring)) return true;
        return false;
      };
      const stepM = z < 12.8 ? 150 : z < 13.6 ? 112 : z < 14.4 ? 92 : 80;
      const lngStep = stepM / mPerLng, latStep = stepM / mPerLat, R = 2600;
      const i0 = Math.floor((ctr[0] - R / mPerLng) / lngStep), i1 = Math.ceil((ctr[0] + R / mPerLng) / lngStep);
      const j0 = Math.floor((ctr[1] - R / mPerLat) / latStep), j1 = Math.ceil((ctr[1] + R / mPerLat) / latStep);
      const cands = [];
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const lng = (i + 0.5 + (bmRand(i, j, 'jx') - 0.5) * 0.44) * lngStep;
        const lat = (j + 0.5 + (bmRand(i, j, 'jy') - 0.5) * 0.44) * latStep;
        const dCtr = distM([lng, lat], ctr);
        if (dCtr > R) continue;
        const dCity = distM([lng, lat], cityCtr);
        const keepP = dCity < 1500 ? 0.78 : dCity < 3000 ? 0.62 : 0.45;
        if (bmRand(i, j, 'keep') > keepP) continue;
        cands.push({ i, j, lng, lat, dCtr, dCity });
      }
      cands.sort((a, b) => a.dCtr - b.dCtr);
      const feats = [];
      for (const c of cands.slice(0, 2000)) {
        if (feats.length >= 620) break;
        if (blocked(c.lng, c.lat)) continue;
        const w = 30 + bmRand(c.i, c.j, 'w') * 24, dep = 24 + bmRand(c.i, c.j, 'd') * 20;
        const rot = (Math.floor(bmRand(c.i, c.j, 'rot') * 5) - 2) * 0.21; // 0/±12°/±24°
        const cos = Math.cos(rot), sin = Math.sin(rot);
        const ring = [[-w / 2, -dep / 2], [w / 2, -dep / 2], [w / 2, dep / 2], [-w / 2, dep / 2], [-w / 2, -dep / 2]]
          .map(([x, y]) => [c.lng + (x * cos - y * sin) / mPerLng, c.lat + (x * sin + y * cos) / mPerLat]);
        const centerBonus = Math.max(0, 14 - c.dCity / 220);
        const h = Math.round(Math.min(84, 20 + bmRand(c.i, c.j, 'h') * 44 + centerBonus * bmRand(c.i, c.j, 'h2')));
        feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: { h } });
      }
      blockMassCount = feats.length;
      src.setData({ type: 'FeatureCollection', features: feats });
    } catch (e) { blockMassCount = 0; }
    syncBlockNote();
  }
  // ===== 商圈浮窗锚点：#tradeCard（twin.html DOM）跟随所选商圈经纬度投影 =====
  // 显示/隐藏/内容归 map-tabs 与 twin.html；这里只负责定位与边缘避让，不碰 display。
  let tradeAnchor = null, tradePosQueued = false;
  function positionTradeCard() {
    if (!tradeAnchor || !map) return;
    const card = document.getElementById('tradeCard');
    if (!card) return;
    try {
      const parent = card.offsetParent || document.body;
      const pRect = parent.getBoundingClientRect();
      const mRect = map.getContainer().getBoundingClientRect();
      const pt = map.project(tradeAnchor);
      const ax = mRect.left - pRect.left + pt.x, ay = mRect.top - pRect.top + pt.y;
      const w = card.offsetWidth || 244, h = card.offsetHeight || 176;
      const pw = parent.clientWidth || pRect.width, ph = parent.clientHeight || pRect.height;
      const gap = 18, margin = 10, topSafe = 54; // 顶部区县 tabs 行下方
      let side = 'right';
      let left = ax + gap, top = ay - h - gap * 0.6; // 默认锚点右上方（参考图式）
      if (left + w > pw - margin) { left = ax - gap - w; side = 'left'; }
      if (top < topSafe) { top = ay + gap; side += '-below'; }
      left = Math.max(margin, Math.min(left, Math.max(margin, pw - w - margin)));
      top = Math.max(Math.min(topSafe, Math.max(8, ph - h - margin)), Math.min(top, Math.max(8, ph - h - margin)));
      card.style.left = Math.round(left) + 'px';
      card.style.top = Math.round(top) + 'px';
      card.style.right = 'auto';
      card.style.bottom = 'auto';
      card.dataset.crSide = side;
    } catch (e) {}
  }
  function queueTradeCardPos() {
    if (!tradeAnchor || tradePosQueued) return;
    tradePosQueued = true;
    requestAnimationFrame(() => { tradePosQueued = false; positionTradeCard(); });
  }
  function phaseOf(h) { return h < 5 ? '打烊' : h < 10.5 ? '早市' : h < 14 ? '午市' : h < 17 ? '下午茶' : h < 21 ? '晚市' : h < 23 ? '夜宵' : '打烊'; }
  function storeStatus() {
    const ph = phaseOf(hour);
    if (ph === '打烊') return { k: 'closed', label: '已打烊' };
    if ((ph === '午市' || ph === '晚市') && WXS[wxIdx].k !== 'storm') return { k: 'queue', label: '排队中' };
    if (WXS[wxIdx].k === 'storm' || WXS[wxIdx].k === 'rain') return { k: 'queue', label: '外卖爆单' };
    return { k: 'open', label: '营业中' };
  }
  function applyStoreStatus() {
    const st = storeStatus();
    for (const sp of storePins) {
      const sNow = _findRealStore(sp.name);
      const isStopped = sNow && sNow.status && sNow.status !== '营业中';
      const k = isStopped ? 'closed' : st.k;
      const el = sp.mk.getElement();
      el.classList.toggle('closed', k === 'closed');
      const bdg = el.querySelector('.bdg');
      if (bdg) bdg.className = 'bdg ' + k;
      const lb = el.querySelector('.lb');
      if (lb) lb.textContent = sp.name + (isStopped ? ' · ' + sNow.status : k === 'queue' ? ' · ' + st.label : k === 'closed' ? ' · 打烊' : '');
    }
  }
  function apply3D(keepCam) {
    if (!map) return;
    try {
      for (const id of ['b3-shadow', 'b3-base', 'b3-base2', 'b3-base3', 'b3-base-hi', 'b3-resi', 'b3-resi2', 'b3-resi3', 'b3-hotel', 'b3-comm', 'b3-comm2', 'b3-comm3', 'b3-office', 'b3-office2', 'b3-office3', 'b3-landmark', 'b3-skyline-halo', 'b3-podium', 'b3-roof', 'b3-sign', 'blockmass', 'skyline', 'reflect', 'crowns', 'bridges', 'tree-canopy']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', layers.d3 ? 'visible' : 'none');
      syncBlockNote();
      if (window.LANDMARKS) window.LANDMARKS.setVisible(layers.d3);
      if (map.getLayer('buildings')) map.setLayoutProperty('buildings', 'visibility', layers.d3 ? 'none' : 'visible');
      if (!layers.d3) for (const id of ['background', 'earth', 'landcover', 'landuse', 'water', 'water-line', 'roads-highway', 'roads-major', 'roads-minor', 'roads-local', 'labels-places', 'labels-roads', 'labels-water', 'labels-pois']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'visible'); // v3.81 平面城市图：道路/水系/地名/足迹默认可见，不黑洞
      if (!keepCam) { const hv = homeView(); map.easeTo({ pitch: layers.d3 ? hv.pitch : 0, bearing: layers.d3 ? hv.bearing : 0, duration: 900 }); } // 立体开=倾斜纵深，关=俯视平面，可切回；keepCam=开局落层不抢镜头
    } catch (e) {}
  }

  function addPin(coord, kind, label, onClick) {
    const el = document.createElement('div');
    el.className = 'cr-pin' + (kind === 'store' ? '' : ' ' + kind);
    el.innerHTML = `<div class="dot">${kind === 'store' ? '店' : kind === 'rival' ? '竞' : '租'}</div>${kind === 'store' ? '<span class="bdg open"></span>' : ''}<div class="lb">${label}</div>`;
    el.addEventListener('click', ev => { ev.stopPropagation(); onClick(); });
    const mk = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(coord).addTo(map);
    markers.push(mk);
    return mk;
  }
  function _findRealStore(label) {
    const list = (G() && G().state && G().state.stores && Array.isArray(G().state.stores.list))
      ? G().state.stores.list
      : (window.BIZ && Array.isArray(window.BIZ.storesX) ? window.BIZ.storesX : []);
    return list.find(x => x.name === label) || null;
  }
  function showInfo(kind, label, coord) {
    clearInterval(sheetTimer); sheetTimer = 0;
    if (map && coord) { try { map.easeTo({ center: coord, duration: 550 }); } catch (e) {} }
    let html = '';
    if (kind === 'store') {
      const real = _findRealStore(label);
      const st = storeStatus();
      const fmtY = n => '¥' + Math.round(n || 0).toLocaleString('zh-CN');
      const renderStoreCard = () => {
        const sNow = _findRealStore(label) || real;
        const closed = sNow ? (sNow.status && sNow.status !== '营业中') : (st.k === 'closed');
        const statusText = sNow ? (sNow.status || '营业中') : st.label;
        const statusCls = closed ? 'warn' : (st.k === 'queue' ? 'mid' : '');
        const rev = sNow ? fmtY(sNow.revenue) : ('¥' + (cfg.rev && cfg.stores.length ? (cfg.rev / cfg.stores.length).toFixed(1) : '—') + '万');
        const prof = sNow ? fmtY(sNow.profit) : '—';
        const rating = sNow && sNow.rating != null ? sNow.rating : (4.5 + (hashN(label, 's') % 5) / 10).toFixed(1);
        const health = sNow && sNow.health != null ? sNow.health : 88;
        const staff = sNow && sNow.staff != null ? sNow.staff : (9 + hashN(label, 'e') % 8);
        const seats = sNow && sNow.seats != null ? sNow.seats : 40;
        const flow = (sNow && S() && typeof S().flowState === 'function') ? S().flowState(sNow) : null;
        const deliv = (G() && G().state && G().state.delivery && Array.isArray(G().state.delivery.orders) && sNow)
          ? G().state.delivery.orders.filter(o => o.storeId === sNow.id && ['placed','accepted','cooking','ready','dispatched','picked','delivering'].includes(o.state)).length
          : riders.filter(r => r.store === label).length;
        const liveLine = closed
          ? '已停业 / 闭店时段'
          : (flow ? `排队 ${flow.queue} · 在座 ${flow.seated} · 做菜 ${flow.cooking} 人 · 外卖在途 ${deliv} 单` : `在店客流平稳 · 外卖在途 ${deliv} 单`);
        const meta = sNow
          ? `店长 ${sNow.mgr || '—'} · ${sNow.area || 150}㎡ / ${seats}座 · 在店 ${staff}人 · 证照 ${sNow.cert || '齐全'}`
          : `员工 ${staff} 人 · ${st.label}`;
        sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button>` +
          `<h4>${label} <span class="cr-pill ${statusCls}">${statusText}</span></h4>` +
          `<div class="cr-meta">${meta}</div>` +
          `<div class="cr-grid">` +
            `<div class="cr-box"><div class="l">今日营收 / 净利润</div><div class="v">${rev} <small style="font-size:11px;color:${sNow && sNow.profit < 0 ? '#FF9D9D' : '#7BC98F'}">(${prof})</small></div></div>` +
            `<div class="cr-box"><div class="l">评分 / 健康度</div><div class="v">${rating} 分 <small style="font-size:11px;color:${health < 80 ? '#FF9D9D' : '#7BC98F'}">· ${health} 分</small></div></div>` +
          `</div>` +
          `<p><b style="color:#FFE9AD">实时：</b>${liveLine}<br>天气（${WXS[wxIdx].name}）：${WXS[wxIdx].fx}${holidayInfoStr()}${coord ? envLine(coord) : ''}${transitInfo(coord)}${actInfo(coord)}</p>` +
          `<div class="cr-acts">` +
            `<button class="cr-btn" id="crGoDetail">单店详情 →</button>` +
            `<button class="cr-btn blue" id="crInspect">派巡店</button>` +
            `<button class="cr-btn ${closed ? '' : 'red'}" id="crToggle">${closed ? '恢复营业' : '停业整顿'}</button>` +
          `</div>` +
          `<div id="crActMsg" style="font-size:11.5px;color:#7BC98F;font-weight:800;margin-top:6px"></div>`;
        const b1 = sheet.querySelector('#crGoDetail');
        if (b1) b1.addEventListener('click', () => {
          sheet.classList.remove('on');
          if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(label);
        });
        const b2 = sheet.querySelector('#crInspect');
        if (b2) b2.addEventListener('click', () => {
          if (sNow) { sNow.health = Math.min(100, (sNow.health || 80) + 3); }
          renderStoreCard();
          const m = sheet.querySelector('#crActMsg'); if (m) m.textContent = '✔ 已派督导巡店，健康度提升至 ' + (sNow ? sNow.health : 90) + ' 分';
        });
        const b3 = sheet.querySelector('#crToggle');
        if (b3) b3.addEventListener('click', () => {
          if (sNow) sNow.status = closed ? '营业中' : '停业整顿';
          applyStoreStatus();
          renderStoreCard();
          const m = sheet.querySelector('#crActMsg'); if (m) m.textContent = sNow && sNow.status === '营业中' ? '✔ 门店已恢复营业' : '✔ 门店已切换为停业整顿';
        });
      };
      renderStoreCard();
      sheetTimer = setInterval(renderStoreCard, 2500);
    } else if (kind === 'rival') {
      html = `同类直营品牌 · 人均 ¥${52 + hashN(label, 'p') % 30}<br>评分 ${(4.1 + (hashN(label, 's') % 7) / 10).toFixed(1)} · 晚市排队约 ${5 + hashN(label, 'q') % 12} 桌`;
      sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button><h4>竞品 · ${label}</h4><p>${html}</p>`;
    } else {
      const i = hashN(label, 'i') % 3;
      const rent = 3.2 + (hashN(cfg.city, 'rent' + i) % 40) / 10;
      const flow = 1.8 + (hashN(cfg.city, 'flow' + i) % 30) / 10;
      const sc = Math.max(45, Math.min(94, Math.round(cfg.score + 6 - i * 9)));
      html = `月租金 <b>¥${rent.toFixed(1)}万</b> · 日人流约 ${flow.toFixed(1)} 万<br>选址评分 <b>${sc} 分</b> · 面积 180㎡${coord ? envLine(coord) : ''}${transitInfo(coord)}${actInfo(coord)}`;
      sheet.innerHTML = `<button class="x" onclick="document.getElementById('crSheet').classList.remove('on')">✕</button><h4>${label}</h4><p>${html}</p><div class="cr-acts"><button class="cr-btn" id="crGoSite">去选址立项 →</button></div>`;
      const bs = sheet.querySelector('#crGoSite');
      if (bs) bs.addEventListener('click', () => { sheet.classList.remove('on'); if (typeof window.twinOpenDevelop === 'function') window.twinOpenDevelop('选址评估'); });
    }
    sheet.classList.add('on');
  }

  let protocolAdded = false;
  function openCity(c) {
    /* 未知城市先拒绝再动任何状态：此前 cfg/标题先改、cityCfg
     * 为空才抛，切城失败后顶栏与地图对不上。 */
    if (!c || !CITIES[c.city]) return false;
    if (MAP_BASE && window.pmtiles && window.maplibregl && !window.__pmReg) { try { const pr = new pmtiles.Protocol(); maplibregl.addProtocol('pmtiles', pr.tilev4 || pr.tile) /* MapLibre 4.7 须 tilev4 promise 协议，旧 tile 回调式瓦片取到不画只剩地皮淡黄 */; window.__pmReg = true; } catch (e) {} }
    cfg = c; applyGeoCenters(); cityCfg = CITIES[c.city];
    lmAttached = false; lmCity = ''; riders = []; roadGraph = null;
    lastCycleH = -9; // 新地图按当前画面时刻重新调色（切城后不残留白天底色）
    natMarkers = []; savedVis = null; lastNatVis = null;
    // 切城重置本城暂存：广州的地铁站/地铁车/公交车不能带到下座城市（旧站标记数组不清空会挡住外地瓦片站点回退）
    stationsDone = false; stationMarkers = []; trains = []; trainsBuilt = false; busVehicles = []; busCleared = false; trainsCleared = false; busInView = 0; busStopsInView = 0; busStopsRendered = 0; poisInView = 0; poisRendered = 0;
    if (c.city === '广州市') loadMetro();
    loadBus(); // 公交数据按城市取文件：广州/深圳取 bus-gz.json，成都是 bus-cd.json
    refreshCalendar(); wxIdx = wxFromDyn(); wxTimer = 0;
    overlay.querySelector('#crTitle').textContent = '真实地图 · ' + c.city;
    const sw = overlay.querySelector('#crCitySw');
    const sibs = PROV_CITIES[c.province] || [];
    if (sibs.length > 1) {
      sw.style.display = 'flex';
      sw.innerHTML = sibs.map(n => `<button data-city="${n}" class="${n === c.city ? 'on' : ''}">${n.replace(/市$/, '')}</button>`).join('');
      sw.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
        const next = Object.assign({}, cfg, { city: btn.getAttribute('data-city') });
        window.CITYREAL.open(next);
      }));
    } else sw.style.display = 'none';
    const dsw = overlay.querySelector('#crDistSw');
    const dists = DISTRICTS[c.city] || [];
    if (dists.length) {
      dsw.style.display = 'flex';
      dsw.innerHTML = dists.map((d, i) => `<button data-i="${i}" class="${i === 0 ? 'on' : ''}">${d[0]}</button>`).join('');
      dsw.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
        dsw.querySelectorAll('button').forEach(x => x.classList.remove('on'));
        btn.classList.add('on');
        const d = dists[Number(btn.getAttribute('data-i'))];
        if (map) { const hv = homeView(); map.flyTo({ center: [d[1], d[2]], zoom: 13.6, pitch: layers.d3 ? hv.pitch : 0, bearing: layers.d3 ? hv.bearing : 0, duration: 1600 }); }
      }));
    } else dsw.style.display = 'none';
    if (map) { map.remove(); map = null; }
    markers = []; segments = []; cars = [];
    // v3.59 开局旧参数（广州 zoom14.05/pitch58/bearing-14，壳层写死）识别为「回家视角」，
    // 换成本城 homeView 的倾斜纵深视角；其余显式传参（如切城/定位）照单全收不改。
    const legacyHome = c.city === '广州市' && c.zoom === 14.05 && c.pitch === 58;
    const hv0 = homeView();
    const initCenter = legacyHome ? hv0.center : (Array.isArray(c.center) ? c.center : cityCfg.center);
    const initZoom = legacyHome ? hv0.zoom : (typeof c.zoom === 'number' ? c.zoom : cityCfg.zoom);
    // v3.80 立体建筑默认关：开局俯视平面（pitch/bearing 归零），不吃旧倾斜参数；
    // 玩家点开「立体建筑」后 apply3D 才倾斜到回家视角。显式传参也只在立体开时生效。
    const initPitch = layers.d3 ? (legacyHome ? hv0.pitch : (typeof c.pitch === 'number' ? c.pitch : (cityCfg.pitch != null ? cityCfg.pitch : 60))) : 0;
    const initBearing = layers.d3 ? (legacyHome ? hv0.bearing : (typeof c.bearing === 'number' ? c.bearing : (cityCfg.bearing != null ? cityCfg.bearing : -18))) : 0;
    curTier = tierOf(initZoom);
    map = new maplibregl.Map({
      container: 'crMap', style: makeStyle(cityCfg.key, DAY),
      center: initCenter, zoom: initZoom, pitch: initPitch, bearing: initBearing, attributionControl: { compact: true },
      maxZoom: 16.5, minZoom: 3.6, maxPitch: 68, antialias: !perfDetectSoftware(), fadeDuration: 0, maxTileCacheSize: 220, preserveDrawingBuffer: !!perfDetectSoftware(), pixelRatio: perfDetectSoftware() ? 1 : Math.min(window.devicePixelRatio || 1, window.innerWidth <= 820 ? 1.5 : 2)
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true, showCompass: true }), 'bottom-right');
    window.__crMap = map; // 供截图探针核图层（只读引用，不改经营数据）
    // 首屏加载进度：每次建图都重新起一轮，由真实加载事件推进，idle 收尾；15 秒兜底，不一直挡地图
    loadTiles = 0; loadPct = 0; loadDone = false; loadErrors = 0; loadWaits = 0;
    clearTimeout(loadTimer); clearTimeout(loadHideTimer);
    loadShow('正在准备城市街道', 8);
    if (perfDetectSoftware()) perfSetLow('software');
    // 瓦片没齐不静默藏进度：到时先明说、再等一轮并催重画；
    // 等满四轮仍不齐也留提示卡说明先看已加载部分（卡不挡操作）。
    const loadWaitTick = () => {
      if (loadDone) return;
      if (tilesLoadedNow()) { loadHide(); return; }
      loadWaits++;
      if (loadWaits <= 4) {
        loadShow(loadErrors >= 3
          ? '有些街区加载不顺，先看已加载的部分，正在自动再试'
          : '街区还在加载，先看已加载的部分', Math.max(loadPct, 68));
        try { if (map && map.triggerRepaint) map.triggerRepaint(); } catch (e) {}
        loadTimer = setTimeout(loadWaitTick, 15000);
      } else {
        loadShow('有些街区还没加载出来，先看已加载的部分，挪动地图会自动再试', Math.max(loadPct, 68));
      }
    };
    loadTimer = setTimeout(loadWaitTick, 15000);
    map.on('styledata', () => { if (!loadDone) loadShow('正在加载城市道路与建筑', 30); });
    map.on('sourcedata', e => { if (loadDone) return; if (e.sourceId === 'basemap' && e.isSourceLoaded) loadShow('正在加载城市道路与建筑', 68); else if (e.sourceId === 'natmap' && e.isSourceLoaded) loadShow('正在加载全国城市', 45); });
    // 注意：本版 MapLibre 的瓦片加载事件 dataType 是 'source'（tile/coord 挂在事件上），不是 'tile'
    map.on('data', e => { if (loadDone) return; if (e.dataType === 'source' && e.tile) { loadTiles++; if (loadTiles < 5 || loadTiles % 3 === 0) loadShow('已加载 ' + loadTiles + ' 片街区', Math.min(92, 30 + loadTiles * 2)); } });
    map.on('load', () => { if (!loadDone) loadShow('正在加载地图', 85); });
    map.on('idle', () => { loadHide(); });
    map.on('error', () => { loadErrors++; if (!loadDone && loadSubEl) loadSubEl.textContent = loadErrors >= 3 ? '有些街区加载不顺，先看已加载的部分，正在自动再试' : '地图加载较慢，请稍候…'; });
    let setupDone = false;
    const myMap = map;
    const setupBorn = Date.now();
    const setup = () => {
      if (setupDone) return;
      if (!myMap || map !== myMap) return; // 旧地图的兜底定时器不许动新地图
      // 样式没好先等 400ms 再试；5 秒兜底到时照常跑（本机瓦片快，样式一般已就绪；真没好导致 addLayer 抛错时接住继续等，不炸页面）
      if (!myMap.isStyleLoaded() && Date.now() - setupBorn < 5000) { setTimeout(setup, 400); return; }
      try { setupDone = true; setupGameLayers(); }
      catch (e) { if (myMap.getLayer && myMap.getLayer('trade-fill')) { setupDone = true; } else { setupDone = false; setTimeout(setup, 400); } }
      // v3.80：setup 收尾按「立体建筑」开关当前状态统一落层——默认关则压住
      // 全部挤出层与地标模型、只留平面足迹（反转 v3.74 开局自动打开）；
      // 玩家已主动点开则打开。keepCam 不抢开局镜头。
      if (setupDone) apply3D(true);
    };
    map.once('load', setup);
    setTimeout(setup, 5000);
    function setupGameLayers() {
      const stores = cityStores(cfg);
      // trade-area circles
      map.addSource('trade', { type: 'geojson', data: { type: 'FeatureCollection', features: stores.map((n, i) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [circlePoly(storeCoord(n, i, cityCfg.center), 900)] }, properties: {} })) } });
      map.addLayer({ id: 'trade-fill', type: 'fill', source: 'trade', paint: { 'fill-color': '#E8890C', 'fill-opacity': 0.07 } });
      map.addLayer({ id: 'trade-line', type: 'line', source: 'trade', paint: { 'line-color': '#E8890C', 'line-width': 1, 'line-dasharray': [3, 2], 'line-opacity': 0.45 } });
      // heat
      map.addSource('heat', { type: 'geojson', data: { type: 'FeatureCollection', features: [...stores.map((n, i) => storeCoord(n, i, cityCfg.center)), cityCfg.center].map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p }, properties: {} })) } });
      map.addLayer({ id: 'heat', type: 'heatmap', source: 'heat', paint: { 'heatmap-radius': 65, 'heatmap-opacity': 0.5, 'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(232,137,12,0)', 0.5, 'rgba(232,137,12,0.45)', 1, 'rgba(214,69,32,0.75)'] } });
      // congestion overlay (under the 3D buildings)
      map.addSource('congestion', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'congestion', type: 'line', source: 'congestion', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 5, 'line-opacity': 0.5 } }, 'b3-base');
      // 街区示意体量（浅色半透明，与真实楼栋区分；压在真实楼栋与道路之下）
      map.addSource('blockmass', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'blockmass', type: 'fill-extrusion', source: 'blockmass', minzoom: 12.2, maxzoom: 15.75, layout: { visibility: layers.d3 ? 'visible' : 'none' }, paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['get', 'h'], 8, '#B08E5E', 28, '#8E9CA4', 46, '#6486A6'], 'fill-extrusion-height': ['min', ['get', 'h'], 90], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 12.2, 0, 12.7, 0.8, 15.45, 0.8, 15.75, 0], 'fill-extrusion-vertical-gradient': true } }, 'b3-shadow');
      // v2.34 远景剪影（环带低对比体量，压在真实楼栋之下）+ 江面倒影带（贴水面，
      // 在道路/桥面之下）；数据由 buildScenery 在既有节流节奏里生成，示意图例见 crBlockNote
      map.addSource('skyline', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'skyline', type: 'fill-extrusion', source: 'skyline', minzoom: 11.8, maxzoom: 15.85, layout: { visibility: layers.d3 ? 'visible' : 'none' }, paint: { 'fill-extrusion-color': ['match', ['get', 's'], 0, '#B9C9D6', 1, '#A8BCCB', '#C4CFD8'], 'fill-extrusion-height': SKYH, 'fill-extrusion-base': 0, 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 11.8, 0, 12.4, 0.46, 14.6, 0.4, 15.85, 0], 'fill-extrusion-vertical-gradient': true } }, 'b3-shadow');
      map.addSource('reflect', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'reflect', type: 'fill', source: 'reflect', minzoom: 12.5, maxzoom: 15.9, layout: { visibility: layers.d3 ? 'visible' : 'none' }, paint: { 'fill-color': '#BFD9EA', 'fill-opacity': ['*', ['get', 'o'], 0.3] } }, 'b3-shadow');
      // 行道树点阵（绿化示意，压在楼体之下；低 zoom 由 minzoom 与生成分级双重关闭）
      map.addSource('greenery', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addSource('canopy', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'tree-canopy', type: 'fill-extrusion', source: 'canopy', minzoom: 13.4, layout: { visibility: layers.d3 ? 'visible' : 'none' }, paint: { 'fill-extrusion-color': treeToneExpr(0), 'fill-extrusion-height': ['min', ['get', 'h'], 20], 'fill-extrusion-base': 3.2, 'fill-extrusion-opacity': 0.97, 'fill-extrusion-vertical-gradient': true } }, 'b3-base');
      map.addLayer({ id: 'trees', type: 'circle', source: 'greenery', minzoom: 13.2, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.2, 3.4, 14.4, 5.4, 15.5, 7.4, 16.5, 9.2], 'circle-color': treeToneExpr(0), 'circle-opacity': 0.95, 'circle-stroke-color': 'rgba(34,58,28,0.6)', 'circle-stroke-width': 0.8 } }, 'b3-base');
      // 道路车流光带（辉光底 + 虚线光点，虚线相位在动画循环里节流推进）
      map.addSource('trafficflow', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'traffic-glow', type: 'line', source: 'trafficflow', minzoom: 11.6, layout: { 'line-cap': 'round', 'line-join': 'round', visibility: layers.traffic ? 'visible' : 'none' }, paint: { 'line-color': '#FFC978', 'line-width': ['interpolate', ['linear'], ['zoom'], 11.6, 3, 13, 5, 15, 8], 'line-blur': 4, 'line-opacity': 0.06 } }, 'b3-base');
      map.addLayer({ id: 'traffic-flow', type: 'line', source: 'trafficflow', minzoom: 11.6, layout: { 'line-cap': 'round', 'line-join': 'round', visibility: layers.traffic ? 'visible' : 'none' }, paint: { 'line-color': '#FFE9B8', 'line-width': ['interpolate', ['linear'], ['zoom'], 11.6, 1.6, 13, 2.4, 15, 3.4], 'line-dasharray': FLOW_DASH[0], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 11.6, 0, 12.2, 0.6, 14.5, 0.6, 16, 0.42] } }, 'b3-base');
    // pedestrians
      map.addSource('peds', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'peds', type: 'circle', source: 'peds', minzoom: 12.6, layout: { visibility: layers.street ? 'visible' : 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.6, 2.2, 14.5, 3.4, 16, 4.6], 'circle-color': ['get', 'color'], 'circle-stroke-color': '#FFF3D6', 'circle-stroke-width': 0.9, 'circle-opacity': 0.96 } });
      // v3.59 路灯：辉光底 + 灯头点（数据 buildStreetLamps 沿主干道生成，上限 480）
      map.addSource('streetlamp', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'street-lamp-glow', type: 'circle', source: 'streetlamp', minzoom: 13.4, layout: { visibility: layers.street ? 'visible' : 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.4, 5, 15, 8, 16.5, 11], 'circle-color': '#FFD9A0', 'circle-blur': 0.85, 'circle-opacity': 0 } });
      map.addLayer({ id: 'street-lamp', type: 'circle', source: 'streetlamp', minzoom: 13.4, layout: { visibility: layers.street ? 'visible' : 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.4, 1.7, 15, 2.5, 16.5, 3.2], 'circle-color': '#E8E2D2', 'circle-stroke-color': 'rgba(90,84,70,0.8)', 'circle-stroke-width': 0.7, 'circle-opacity': 0.95 } });
      // v2.35 动态商业街区：招牌光点（亮度随繁荣度）+ 空铺灰点（繁荣度低时变多）
      map.addSource('streetsign', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'street-sign', type: 'circle', source: 'streetsign', minzoom: 12.8, layout: { visibility: layers.street ? 'visible' : 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.8, 2.2, 14.5, 3.6, 16, 5], 'circle-color': '#FFC978', 'circle-blur': 0.55, 'circle-opacity': ['get', 'o'] } }, 'b3-base');
      map.addSource('streetvacant', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'street-vacant', type: 'circle', source: 'streetvacant', minzoom: 13.2, layout: { visibility: layers.street ? 'visible' : 'none' }, paint: { 'circle-radius': 3.4, 'circle-color': '#6B7684', 'circle-stroke-color': 'rgba(255,255,255,0.75)', 'circle-stroke-width': 1, 'circle-opacity': 0.85 } });
      // mall glow + night window lights
      map.addSource('mallglow', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'mallglow', type: 'circle', source: 'mallglow', paint: { 'circle-radius': 30, 'circle-color': '#F6A821', 'circle-opacity': 0.07, 'circle-blur': 1 } });
      map.addSource('winlights', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'winlights', type: 'circle', source: 'winlights', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 1.6, 14, 2.4, 16, 3.4], 'circle-color': '#FFC978', 'circle-blur': 0.3, 'circle-opacity': 0 } });
      // cars（cars-glow 带 blur 才是车灯光晕，此前是硬边圆盘）
      map.addSource('cars', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'cars-glow', type: 'circle', source: 'cars', paint: { 'circle-radius': 8, 'circle-color': '#FFD9A0', 'circle-blur': 0.55, 'circle-opacity': 0 } });
      map.addLayer({ id: 'cars', type: 'circle', source: 'cars', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.6, 3.4, 14.5, 5.0, 16, 6.4], 'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } });
      // moving trains + buses
      map.addSource('trains', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'trains', type: 'circle', source: 'trains', paint: { 'circle-radius': 5, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.4 } });
      map.addLayer({ id: 'trains-label', type: 'symbol', source: 'trains', layout: { 'text-field': ['get', 'label'], 'text-size': 8.5, 'text-font': ['Noto Sans Bold'], 'text-allow-overlap': true, 'text-ignore-placement': true, 'text-offset': [0, -1.25] }, paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(20,26,34,0.85)', 'text-halo-width': 2 } });
      map.addSource('busmove', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'busmove', type: 'circle', source: 'busmove', paint: { 'circle-radius': 4.6, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } });
      map.addLayer({ id: 'busmove-label', type: 'symbol', source: 'busmove', layout: { 'text-field': ['get', 'label'], 'text-size': 8, 'text-font': ['Noto Sans Bold'], 'text-allow-overlap': true, 'text-ignore-placement': true, 'text-offset': [0, -1.25] }, paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(20,26,34,0.85)', 'text-halo-width': 2 } });
      // v3.75 立面纵深加密：同 128px 图案、同图片数、一次性绘制零每帧成本——
      // 城中村加窗框凹影/防盗网/排水管/窗台绿植，住宅加阳台板下阴影/玻璃栏板/
      // 花槽/窗帘，商业街加分段招牌板/条纹雨棚/骑楼柱/店内货架暖光，酒店加
      // 石材竖缝/窗框进深，幕墙加层间带/百叶变化；图案仍全不透明（乘法叠加）。
      // v3.59 程序化建筑分类库（混合式渲染第一步）：按真实轮廓与 kind_detail 分类，
      // 每类 3 个立面变体（窗型/阳台/空调/招牌/幕墙格距参数不同），建筑按 id%3 分到
      // 变体图层，同一模型不复制几千次。关键实测：fill-extrusion-pattern 与楼体色是
      // 乘法叠加（pattern RGB × color，alpha 参与），透明底图案会让墙体近乎隐形——
      // 旧版建筑几乎看不见正是此因。故图案全部不透明：墙面近白暖灰（乘出楼体色）、
      // 窗户深蓝灰、阳台板白、招牌暖色；再叠细颗粒噪点与竖向水渍，防塑料感（PBR 近似：
      // 混凝土/涂料靠颗粒与分缝、玻璃靠明暗格与反射带、金属龙骨靠亮线）。
      try {
        const mkPat = draw => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); draw(g); return g.getImageData(0, 0, 128, 128); };
        const rng = seed0 => { let sd = seed0; return () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; };
        const grain = (g, seed, n, a) => { const rn = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = rn() < 0.5 ? 'rgba(60,50,40,' + a + ')' : 'rgba(255,252,244,' + a + ')'; g.fillRect(rn() * 128, rn() * 128, 1.6, 1.6); } };
        const WIN = '#3D4E63', WIN2 = '#61788F', LIT = '#FFE0AA';
        // 通用窗格（blockmass 用）
        if (!map.hasImage('winpat')) map.addImage('winpat', mkPat(g => {
          g.fillStyle = '#EFE9DB'; g.fillRect(0, 0, 128, 128);
          const rn = rng(7);
          for (let y = 3; y < 124; y += 10) for (let x = 3; x < 124; x += 10) {
            const r = rn(); g.fillStyle = r < 0.12 ? LIT : r < 0.3 ? WIN2 : WIN; g.fillRect(x, y, 6, 6);
          }
          grain(g, 71, 260, 0.07);
        }));
        // 城中村/普通低层变体：密窗小格 + 楼层分缝 + 空调外机（密度/格距/底色各异）
        const villagePat = (seed, step, acRate, bg) => mkPat(g => {
          g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
          const rn = rng(seed);
          // 竖向排水管：两道带管卡横节的浅灰竖线，城中村立面标志性竖向节奏
          for (const px of [30, 94]) {
            g.fillStyle = 'rgba(120,108,88,0.55)'; g.fillRect(px, 0, 1.8, 128);
            g.fillStyle = 'rgba(255,250,238,0.5)'; g.fillRect(px, 0, 0.7, 128);
            g.fillStyle = 'rgba(90,80,64,0.6)';
            for (let py = 6; py < 128; py += 18) g.fillRect(px - 0.6, py, 3, 1.2);
          }
          for (let y = 2; y < 126; y += step) {
            g.fillStyle = '#B3A284'; g.fillRect(0, y + step - 2, 128, 1.6);
            for (let x = 2; x < 126; x += step) {
              const ww = step - 3.5, wh = step - 3;
              // 窗框凹影：先压一圈深框再填玻璃，窗洞有进深不再贴纸
              g.fillStyle = 'rgba(74,64,50,0.85)'; g.fillRect(x - 0.7, y - 0.7, ww + 1.4, wh + 1.4);
              const r = rn(); g.fillStyle = r < 0.1 ? LIT : r < 0.34 ? WIN2 : WIN;
              g.fillRect(x, y, ww, wh);
              g.fillStyle = 'rgba(230,242,250,0.5)'; g.fillRect(x, y, ww, 1.1); // 窗上沿受光
              if (rn() < 0.4) { // 防盗网竖杆
                g.fillStyle = 'rgba(52,58,66,0.75)';
                for (let bx = x + 1; bx < x + ww; bx += 2.2) g.fillRect(bx, y, 0.8, wh);
              }
              if (rn() < 0.16) { // 窗台绿植
                g.fillStyle = '#4E7A3A'; g.fillRect(x, y + wh - 1.6, ww, 1.8);
                g.fillStyle = '#6FA04C'; g.fillRect(x + 0.8, y + wh - 2.6, ww - 1.6, 1.2);
              }
              if (rn() < 0.13) { // 窗外晾衣：横杆 + 两件衣物色块，城中村生活气
                g.fillStyle = 'rgba(70,64,54,0.8)'; g.fillRect(x, y + wh + 0.4, ww, 0.7);
                g.fillStyle = rn() < 0.5 ? '#C96F5A' : '#7FA8C4'; g.fillRect(x + 0.6, y + wh + 1.1, ww * 0.34, 2.2);
                g.fillStyle = rn() < 0.5 ? '#E8DCC2' : '#8FB573'; g.fillRect(x + ww * 0.52, y + wh + 1.1, ww * 0.3, 1.8);
              }
              if (rn() < acRate) { g.fillStyle = 'rgba(90,80,64,0.45)'; g.fillRect(x + 0.9, y + step - 2.8, 4, 2.4); g.fillStyle = '#F7F3EA'; g.fillRect(x + 0.5, y + step - 3.4, 4, 2.4); g.fillStyle = '#A79B86'; g.fillRect(x + 0.5, y + step - 1.4, 4, 0.8); }
            }
          }
          grain(g, seed + 100, 320, 0.08);
        });
        if (!map.hasImage('facade-village')) map.addImage('facade-village', villagePat(23, 9, 0.3, '#EFE7D6'));
        if (!map.hasImage('facade-village2')) map.addImage('facade-village2', villagePat(29, 8, 0.48, '#E7DCC6'));
        if (!map.hasImage('facade-village3')) map.addImage('facade-village3', villagePat(31, 10.5, 0.18, '#F3ECDC'));
        // 住宅变体：阳台横带（层高/窗宽/底色各异）+ 栏杆 + 空调位
        const resiPat = (seed, floorH, winW, bg) => mkPat(g => {
          g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
          const rn = rng(seed);
          for (let y = 0; y < 128; y += floorH) {
            // 阳台板：板面受光 + 板下阴影带，层层出挑的横向纵深
            g.fillStyle = 'rgba(96,84,66,0.5)'; g.fillRect(0, y + floorH - 1, 128, 2.2);
            g.fillStyle = '#FBF7EC'; g.fillRect(0, y + floorH - 4, 128, 3);
            g.fillStyle = '#8F8271'; g.fillRect(0, y + floorH - 1, 128, 1.4);
            for (let x = 2; x < 126; x += winW + 6) {
              const r = rn(); g.fillStyle = r < 0.14 ? LIT : r < 0.36 ? WIN2 : WIN;
              g.fillRect(x, y + 2, winW, floorH - 7);
              if (rn() < 0.35) { g.fillStyle = 'rgba(246,238,222,0.85)'; g.fillRect(x, y + 2, winW * 0.42, floorH - 7); } // 半幅窗帘
              g.fillStyle = 'rgba(52,60,70,0.8)'; g.fillRect(x + winW / 2 - 0.5, y + 2, 1, floorH - 7); // 推拉门中梃
              // 玻璃栏板：半透青灰带 + 扶手亮线，替代纯栏杆的单薄感
              g.fillStyle = 'rgba(150,190,205,0.55)'; g.fillRect(x - 1, y + floorH - 9, winW + 2, 5);
              g.fillStyle = '#E8E2D2'; g.fillRect(x - 1, y + floorH - 9.6, winW + 2, 1.1);
              g.fillStyle = '#55606C';
              for (let bx = x; bx < x + winW; bx += 2.5) g.fillRect(bx, y + floorH - 9, 0.8, 5);
              if (rn() < 0.3) { // 阳台花槽绿植
                g.fillStyle = '#4E7A3A'; g.fillRect(x - 0.5, y + floorH - 11.4, winW + 1, 2);
                g.fillStyle = '#74A852'; g.fillRect(x + 0.5, y + floorH - 12.4, winW - 1, 1.2);
              }
              if (rn() < 0.45) { g.fillStyle = 'rgba(90,80,64,0.4)'; g.fillRect(x + winW + 1.4, y + floorH - 7.4, 4, 3.2); g.fillStyle = '#F7F3EA'; g.fillRect(x + winW + 1, y + floorH - 8, 4, 3.2);
                g.fillStyle = 'rgba(110,100,82,0.4)'; g.fillRect(x + winW + 2.2, y + floorH - 4.6, 1.1, 3.4); } // 空调滴水痕：外机下竖向水渍
            }
          }
          grain(g, seed + 100, 240, 0.06);
        });
        if (!map.hasImage('facade-resi')) map.addImage('facade-resi', resiPat(41, 16, 10, '#F0E9DA'));
        if (!map.hasImage('facade-resi2')) map.addImage('facade-resi2', resiPat(43, 14, 8, '#E9E0CC'));
        if (!map.hasImage('facade-resi3')) map.addImage('facade-resi3', resiPat(47, 18, 12, '#F5EFE1'));
        // 商业街变体：招牌带颜色各异（橙/红/青）+ 底商大玻璃
        const commPat = (seed, sign) => mkPat(g => {
          g.fillStyle = '#E9DFCE'; g.fillRect(0, 0, 128, 128);
          const rn = rng(seed);
          for (let y = 0; y < 128; y += 32) {
            // 分段招牌板：一店一块、板间留缝、板下投影，不再整条色带
            for (let x = 0; x < 128; x += 16) {
              g.fillStyle = 'rgba(70,52,36,0.55)'; g.fillRect(x + 0.6, y + 8.4, 14.8, 1.6);
              g.fillStyle = sign; g.fillRect(x + 0.6, y, 14.8, 8.6);
              g.fillStyle = rn() < 0.5 ? '#FFF3D6' : '#FFE3A8'; g.fillRect(x + 3, y + 2.4, 9, 3.8);
            }
            // 条纹雨棚：招牌下斜挑的遮阳棚面（明暗条纹 + 棚下阴影）
            for (let x = 0; x < 128; x += 8) {
              g.fillStyle = (x / 8) % 2 ? '#F3E9D2' : sign; g.fillRect(x, y + 10, 8, 3.4);
            }
            g.fillStyle = 'rgba(60,46,32,0.5)'; g.fillRect(0, y + 13.4, 128, 1.8);
            for (let x = 2; x < 126; x += 16) {
              const r = rn(); g.fillStyle = r < 0.2 ? '#FFDCAA' : '#2F4E6E';
              g.fillRect(x, y + 15.2, 13, 14.8);
              // 店内暖光货架：横线层板 + 吊灯点，底商有室内进深
              g.fillStyle = 'rgba(255,214,150,0.75)';
              for (let sy = y + 19; sy < y + 29; sy += 3.6) g.fillRect(x + 1.4, sy, 10.2, 0.9);
              g.fillStyle = '#FFE9BC'; g.fillRect(x + 5.4, y + 16.2, 2.2, 1.6);
              g.fillStyle = 'rgba(207,230,245,0.65)'; g.fillRect(x + 1, y + 15.8, 3.2, 13.6); // 橱窗反射
              g.fillStyle = 'rgba(52,60,70,0.85)'; g.fillRect(x + 6.2, y + 15.2, 1, 14.8); // 门扇中梃
              g.fillStyle = '#B8A888'; g.fillRect(x + 3.4, y + 29.2, 6.4, 1.4); // 门前台阶：店门落地有进深
              g.fillStyle = 'rgba(80,66,48,0.55)'; g.fillRect(x + 4.4, y + 28.2, 4.4, 1); // 门口地垫暗带
              // 骑楼柱：店间石柱（柱身受光面 + 柱础暗带）
              g.fillStyle = '#D8C9A8'; g.fillRect(x + 13, y + 13.4, 3, 16.6);
              g.fillStyle = '#A89372'; g.fillRect(x + 15, y + 13.4, 1, 16.6);
              g.fillStyle = '#8A7A5E'; g.fillRect(x + 13, y + 28.4, 3, 1.6);
            }
          }
          grain(g, seed + 100, 180, 0.05);
        });
        if (!map.hasImage('facade-comm')) map.addImage('facade-comm', commPat(53, '#F08A3C'));
        if (!map.hasImage('facade-comm2')) map.addImage('facade-comm2', commPat(59, '#D95F4B'));
        if (!map.hasImage('facade-comm3')) map.addImage('facade-comm3', commPat(61, '#3FA08E'));
        // 酒店：石材分缝 + 整齐窗格 + 窗台线
        if (!map.hasImage('facade-hotel')) map.addImage('facade-hotel', mkPat(g => {
          g.fillStyle = '#EFE3D0'; g.fillRect(0, 0, 128, 128);
          const rn = rng(67);
          // 石材竖向分缝：与横缝成网格，干挂石材的板缝节奏
          g.fillStyle = 'rgba(160,134,102,0.6)';
          for (let x = 0; x <= 128; x += 13) g.fillRect(x - 0.5, 0, 1, 128);
          for (let y = 0; y < 128; y += 13) {
            g.fillStyle = '#B49A7C'; g.fillRect(0, y + 11, 128, 1.6);
            for (let x = 3; x < 124; x += 13) {
              g.fillStyle = 'rgba(96,78,56,0.8)'; g.fillRect(x - 0.8, y + 1.2, 8.6, 9.6); // 窗框进深
              const r = rn(); g.fillStyle = r < 0.18 ? LIT : r < 0.4 ? WIN2 : WIN;
              g.fillRect(x, y + 2, 7, 8);
              if (rn() < 0.4) { g.fillStyle = 'rgba(246,238,222,0.8)'; g.fillRect(x, y + 2, 7, 2.6); } // 窗帘上沿
              g.fillStyle = '#FBF5E8'; g.fillRect(x - 1, y + 10, 9, 1.6);
              g.fillStyle = 'rgba(96,78,56,0.45)'; g.fillRect(x - 1, y + 11.6, 9, 1);
            }
          }
          grain(g, 167, 220, 0.06);
        }));
        // 写字楼幕墙变体：格距/玻璃色调各异 + 竖龙骨 + 层间线 + 斜向反射带
        const officePat = (band, pane, tones, seed) => mkPat(g => {
          g.fillStyle = tones[1]; g.fillRect(0, 0, 128, 128);
          const rn = rng(seed);
          for (let y = 0; y < 128; y += pane) for (let x = 0; x < 128; x += pane) {
            const r = rn(); g.fillStyle = r < 0.16 ? tones[0] : r < 0.5 ? tones[1] : tones[2];
            g.fillRect(x + 0.8, y + 0.8, pane - 1.6, pane - 1.6);
            // 层间带（spandrel）：每格下沿压深一截，楼层分层读得出来
            g.fillStyle = 'rgba(38,56,74,0.55)'; g.fillRect(x + 0.8, y + pane - 2.6, pane - 1.6, 1.8);
            if (rn() < 0.22) { g.fillStyle = 'rgba(240,236,224,0.75)'; g.fillRect(x + 0.8, y + 0.8, pane - 1.6, pane * 0.34); } // 百叶半落
          }
          g.fillStyle = '#E8EFF5';
          for (let x = 0; x <= 128; x += pane) g.fillRect(x - 0.7, 0, 1.4, 128);
          g.fillStyle = '#C9D8E4';
          for (let y = 0; y <= 128; y += pane) g.fillRect(0, y - 0.6, 128, 1.2);
          const gr = g.createLinearGradient(0, 128, 128, 0);
          gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.42, 'rgba(255,255,255,0)');
          gr.addColorStop(0.56, band); gr.addColorStop(0.7, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        });
        if (!map.hasImage('facade-office')) map.addImage('facade-office', officePat('rgba(235,246,255,0.3)', 11, ['#C4DCEC', '#7FA6C4', '#4E7396'], 83));
        if (!map.hasImage('facade-office2')) map.addImage('facade-office2', officePat('rgba(235,246,255,0.26)', 9, ['#BCD8D2', '#74A8A0', '#487A74'], 89));
        if (!map.hasImage('facade-office3')) map.addImage('facade-office3', officePat('rgba(255,240,214,0.3)', 13, ['#D2E2EE', '#93B4CC', '#5E82A2'], 97));
        if (!map.hasImage('winpatGlassDay')) map.addImage('winpatGlassDay', officePat('rgba(235,246,255,0.3)', 11, ['#C4DCEC', '#7FA6C4', '#4E7396'], 83));
        if (!map.hasImage('winpatGlassDusk')) map.addImage('winpatGlassDusk', officePat('rgba(255,196,110,0.42)', 11, ['#E4CDA8', '#A88F6E', '#6E5A44'], 83));
        // 夜间亮窗：不透明深蓝灰墙面 + 暖光窗（乘夜间楼体色后仍有明暗对比）
        if (!map.hasImage('winpatNight')) map.addImage('winpatNight', mkPat(g => {
          g.fillStyle = '#66788F'; g.fillRect(0, 0, 128, 128);
          const rn = rng(11);
          g.fillStyle = 'rgba(30,40,54,0.7)';
          for (let y = 0; y < 128; y += 10) g.fillRect(0, y, 128, 1.2); // 夜间仍读得出楼层板
          for (let y = 3; y < 124; y += 10) for (let x = 3; x < 124; x += 10) {
            const r = rn(); g.fillStyle = r < 0.36 ? '#FFC978' : r < 0.46 ? '#FFE2AA' : '#2A3648';
            g.fillRect(x, y, 6, 6);
          }
        }));
        lastWinNight = null; // 新地图图层重建后，下一次昼夜调色重新决定用哪张窗格
        const initPat = { 'b3-base': 'facade-village', 'b3-base2': 'facade-village2', 'b3-base3': 'facade-village3', 'b3-resi': 'facade-resi', 'b3-resi2': 'facade-resi2', 'b3-resi3': 'facade-resi3', 'b3-comm': 'facade-comm', 'b3-comm2': 'facade-comm2', 'b3-comm3': 'facade-comm3', 'b3-hotel': 'facade-hotel', 'b3-base-hi': 'facade-office2', 'b3-office': 'facade-office', 'b3-office2': 'facade-office2', 'b3-office3': 'facade-office3', 'b3-landmark': 'facade-office', 'blockmass': 'winpat' };
        for (const id of Object.keys(initPat)) if (map.getLayer(id)) map.setPaintProperty(id, 'fill-extrusion-pattern', initPat[id]);
      } catch (e) {}
      // v2.34 塔冠退台（坐在屋顶盖上）+ 跨江桥梁（桥面/桥塔/拉索台阶体量）
      map.addSource('crowns', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'crowns', type: 'fill-extrusion', source: 'crowns', minzoom: 12.9, layout: { visibility: layers.d3 ? 'visible' : 'none' }, paint: { 'fill-extrusion-color': ['match', ['get', 'k'], 0, '#D9A84E', 1, '#7FA8CC', 2, '#C49A72', '#D8D2C2'], 'fill-extrusion-height': HEXAGP('top'), 'fill-extrusion-base': HEXAGP('base'), 'fill-extrusion-opacity': 0.97, 'fill-extrusion-vertical-gradient': true } }, 'b3-sign');
      map.addSource('bridges', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'bridges', type: 'fill-extrusion', source: 'bridges', minzoom: 12.3, layout: { visibility: layers.d3 ? 'visible' : 'none' }, paint: { 'fill-extrusion-color': ['match', ['get', 't'], 0, '#D8D2C2', 1, '#EFE6D2', '#C9A86A'], 'fill-extrusion-height': BRH('top'), 'fill-extrusion-base': BRH('base'), 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } }, 'b3-sign');
      // route highlight
      map.addSource('hiline', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'hiline-casing', type: 'line', source: 'hiline', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 9, 'line-opacity': 0.9 } }, 'labels-roads');
      map.addLayer({ id: 'hiline', type: 'line', source: 'hiline', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 5, 'line-opacity': 1 } }, 'labels-roads');
      map.addSource('hiterm', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'hiterm-dot', type: 'circle', source: 'hiterm', paint: { 'circle-radius': 6, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      map.addLayer({ id: 'hiterm-label', type: 'symbol', source: 'hiterm', layout: { 'text-field': ['get', 'label'], 'text-size': 10, 'text-font': ['Noto Sans Bold'], 'text-offset': [0, 1.4], 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#1B2A3A', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.6 } });
      // city dynamics: delivery routes + riders + commercial activity breathing
      map.addSource('delivery', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'delivery', type: 'line', source: 'delivery', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#E8890C', 'line-width': 2.6, 'line-opacity': 0.55, 'line-dasharray': [1.8, 1.2] } }, 'labels-roads');
      map.addSource('riders', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'riders', type: 'circle', source: 'riders', paint: { 'circle-radius': 5.2, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.8 } });
      map.addLayer({ id: 'riders-label', type: 'symbol', source: 'riders', minzoom: 13.8, layout: { 'text-field': ['get', 'label'], 'text-size': 8.5, 'text-font': ['Noto Sans Bold'], 'text-allow-overlap': true, 'text-ignore-placement': true, 'text-offset': [0, -1.3] }, paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(20,26,34,0.85)', 'text-halo-width': 2 } });
      map.addSource('fest', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'fest', type: 'circle', source: 'fest', paint: { 'circle-radius': 17, 'circle-color': ['get', 'color'], 'circle-opacity': 0.38, 'circle-blur': 0.55 } }, 'labels-roads');
      map.addSource('activity', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'activity', type: 'circle', source: 'activity', paint: { 'circle-radius': 30, 'circle-color': '#E8890C', 'circle-opacity': 0.1, 'circle-blur': 0.6 } }, 'heat');
      // pins
      storePins = [];
      stores.forEach((n, i) => { const coord = storeCoord(n, i, cityCfg.center); const mk = addPin(coord, 'store', n, () => showInfo('store', n, coord)); storePins.push({ name: n, coord, mk }); });
      applyStoreStatus();
      buildNatMarkers();
      if (tierOf(map.getZoom()) !== 'city') curTier = 'city'; // 直接以全国/区域档打开时，让 applyTier 走一次完整的 city→非city 隐藏流程
      applyTier();
      const ctr = cityCfg.center;
      const ring = (a, dLng, dLat) => [ctr[0] + Math.cos(a) * dLng, ctr[1] + Math.sin(a) * dLat];
      const rivals = cityCfg.rivals || { '老灶台': ring(0.6, 0.016, 0.011), '川香阁': ring(2.5, 0.019, 0.013), '巷子口': ring(4.4, 0.015, 0.012) };
      Object.entries(rivals).forEach(([n, coord]) => { const mk = addPin(coord, 'rival', n, () => showInfo('rival', n)); mk.getElement().style.display = layers.rivals ? '' : 'none'; mk.getElement().dataset.grp = 'rivals'; });
      scanRivalAlerts(rivals); // 竞品贴近自家门店 → 顶部横幅（同 id 本局只报一次）
      /* v2.40 对手新菜/品牌动作与倒闭空铺上图（数据来自竞品情报，空铺用租牌、热榜用竞牌） */
      try {
        const g = G(); const dyn = (g && g.sel && typeof g.sel.rivalMapMarkers === 'function') ? g.sel.rivalMapMarkers() : [];
        (dyn || []).filter(m => m && m.kind !== 'rival-store' && isFinite(m.lng) && isFinite(m.lat)).slice(0, 24).forEach(m => {
          const kind = m.kind === 'vacancy' ? 'cand' : 'rival';
          const label = m.kind === 'vacancy' ? (m.badge || '空铺挂牌') : (m.name || m.brandName || '竞品动作');
          const mk = addPin([m.lng, m.lat], kind, label, () => showInfo('rival', m.brandName || label));
          mk.getElement().style.display = layers.rivals ? '' : 'none'; mk.getElement().dataset.grp = 'rivals';
        });
      } catch (e) {}
      const nCand = cfg.status === 'in' ? 1 : 2;
      const cands = cityCfg.cands || [ring(1.6, 0.021, 0.015), ring(5.3, 0.018, 0.014)];
      cands.slice(0, nCand).forEach((coord, i) => { const mk = addPin(coord, 'cand', '候选铺位 ' + (i + 1), () => showInfo('cand', '候选铺位 ' + (i + 1), coord)); mk.getElement().style.display = layers.cand ? '' : 'none'; mk.getElement().dataset.grp = 'cand'; });
      // place name chips from real data
      setTimeout(() => {
        try {
          const feats = map.querySourceFeatures('basemap', { sourceLayer: 'places', filter: ['in', ['get', 'kind'], ['literal', ['neighbourhood', 'suburb', 'town', 'quarter']]] });
          const seen = new Set();
          for (const f of feats) {
            const nm = f.properties && f.properties.name;
            if (!nm || seen.has(nm) || seen.size >= 9) continue;
            seen.add(nm);
            const el = document.createElement('div');
            el.className = 'cr-place'; el.textContent = nm;
            if (curTier !== 'city') el.style.display = 'none';
            markers.push(new maplibregl.Marker({ element: el }).setLngLat(f.geometry.coordinates).addTo(map));
          }
        } catch (e) {}
        collectRoads();
      }, 600);
      let lastCollectCtr = null, lastCollectZoom = -1, sdT = 0;
      const collectAll = () => { lastCollectCtr = map.getCenter(); lastCollectZoom = map.getZoom(); collectRoads(); collectPOIs(); collectLights(); collectStations(); buildBlockMass(); buildScenery(); };
      map.on('sourcedata', e => {
        if (e.sourceId !== 'basemap' || !e.isSourceLoaded) return;
        clearTimeout(sdT);
        sdT = setTimeout(() => {
          if (!map) return;
          if (!segments.length) collectRoads();
          else if (!poiList.length) { collectPOIs(); collectLights(); }
          else if (lastCollectCtr && map.getCenter().distanceTo(lastCollectCtr) > 700) collectAll();
          if (!stationsDone) collectStations();
        }, 300);
      });
      map.on('idle', () => { if (!lastCollectCtr || map.getCenter().distanceTo(lastCollectCtr) > 700) collectAll(); });
      let mvT = 0;
      map.on('moveend', () => { queuePoiLod(); queueTradeCardPos(); if (!lastBlockCtr || map.getCenter().distanceTo(lastBlockCtr) > 350) { buildBlockMass(); buildScenery(); } clearTimeout(mvT); mvT = setTimeout(() => { if (!lastCollectCtr || map.getCenter().distanceTo(lastCollectCtr) > 700 || Math.abs(map.getZoom() - lastCollectZoom) > 0.7) { collectAll(); if (layers.bus && busData) buildBus(); if (metroData) buildMetroStations(); } }, 1200); });
      setTimeout(() => { apply3D(true); }, 700); // v3.80 迟到图层按开关当前状态落层，默认关不自动打开
      applyLabelVis();
      // 切城重建后公交图层要跟着新城市走：之前只在平移/开关时重建，切城后图层一直是空的
      if (layers.bus) { if (busData) buildBus(); else loadBus(); }
      setBusVis();
      // 刚建图时还是平视角，视野框比立体视角小得多（深圳实测：平视框里 0 个站，立体视野 334 个站）；
      // 等视角转完、地图空闲后再按真实视野重建一次，4 秒兜底防 idle 不触发
      map.once('idle', () => { if (layers.bus && busData) buildBus(); });
      setTimeout(() => { if (layers.bus && busData) buildBus(); }, 4000);
    }
    const syncZoomLod = () => { if (map) { overlay.classList.toggle('cr-zoom-far', map.getZoom() < 13.0); queuePoiLod(); syncBlockNote(); if (treeBandOf(map.getZoom()) !== lastTreeBand) buildGreenery(); } };
    syncZoomLod();
    map.on('zoom', syncZoomLod);
    map.on('move', queueTradeCardPos); // 商圈浮窗跟随投影（move 含平移/缩放/俯仰/旋转）
    map.on('zoom', queueTradeCardPos);
    map.on('resize', () => { queueTradeCardPos(); syncBlockNote(); });
    queueTradeCardPos();
    map.on('zoom', applyTier); // 档位变化时才真正动作（applyTier 内部按 tier 比对）
    map.on('click', () => { sheet.classList.remove('on'); if (hiOn) clearHi(); });
  }

  function resizeWx() {
    const r = wxCanvas.parentElement.getBoundingClientRect();
    wxCanvas.width = r.width; wxCanvas.height = r.height;
  }
  let wxDirty = true, lastFogOp = -1, lastFlashOp = -1, lastClockStr = '', lastWxStr = '', trainsCleared = false, busCleared = false;
  function seedParticles(kind) {
    particles = []; wxDirty = true;
    const n = kind === 'rain' || kind === 'storm' ? 130 : kind === 'snow' ? 90 : 0;
    for (let i = 0; i < n; i++) particles.push({ x: Math.random() * wxCanvas.width, y: Math.random() * wxCanvas.height, s: 0.5 + Math.random() * 0.9, o: Math.random() * 6.28 });
  }
  let lastT = 0, frame = 0, perfFrameMs = 0, perfSlowFrames = 0, perfLastT = 0;
  let extClock = false, vehT = 0;
  window.addEventListener('resize', () => { queueTradeCardPos(); syncBlockNote(); });
  document.addEventListener('visibilitychange', () => {
    if (!isOpen) return;
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else { lastT = 0; if (!raf) raf = requestAnimationFrame(loop); }
  });
  function loop(t) {
    if (!isOpen || document.hidden) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - lastT) / 1000 || 0.016, 0.05); lastT = t; frame++;
    // 帧率实测：连续慢帧就降档（动画/调色/setData 降频）
    if (perfLastT && t > perfLastT) {
      const ms = t - perfLastT;
      perfFrameMs = perfFrameMs ? perfFrameMs * 0.9 + ms * 0.1 : ms;
      perfFps = perfFrameMs > 0 ? Math.round(1000 / perfFrameMs * 10) / 10 : 0;
      if (!perfLow && frame > 60) {
        if (perfFrameMs > 125) { if (++perfSlowFrames >= 30) perfSetLow('fps'); }
        else perfSlowFrames = 0;
      }
    }
    perfLastT = t;
    vehT += dt; const vehStep = vehT >= (perfLow ? 2.5 : 0.085); const vdt = vehStep ? vehT : 0; if (vehStep) vehT = 0;
    if (!extClock) { hour += dt * 0.5; if (hour >= 24) { hour -= 24; day++; refreshCalendar(); refreshHeat(); } }
    const wx = WXS[wxIdx];
    wxTimer += dt; if (wxHold > 0) wxHold -= dt;
    if (wxTimer > 25 && wxHold <= 0) { wxTimer = 0; wxIdx = wxFromDyn(); seedParticles(WXS[wxIdx].k); }
    const dayF = Math.max(0, Math.sin((hour - 6) / 12 * Math.PI));
    // 昼夜过渡推进：dispHour 指数趋近 hour（时间常数 0.85 秒）且限速 3.5 游戏小时/秒——
    // 跳时约 3 秒滑完黎明/黄昏，正常走时只差几秒游戏时间。调色限频：画面时刻变化
    // 超过 0.025 游戏小时且距上次调色 ≥80ms 才重算（过渡期至多约 12 次/秒，
    // 平稳期与改前同量级），不新增图层、不拖慢 tick。
    // 用真实墙钟推进（不用被钳到 0.05 的帧 dt）：低帧率机器上过渡也按秒滑完，不拖成慢动作
    const dtReal = lastDispT ? Math.min((t - lastDispT) / 1000, 0.5) : dt;
    lastDispT = t;
    if (dispHour == null) dispHour = hour;
    else {
      let diff = ((hour - dispHour + 12) % 24 + 24) % 24 - 12;
      if (Math.abs(diff) < 0.002) dispHour = hour;
      else {
        let step = diff * (1 - Math.exp(-dtReal / 0.85));
        const maxStep = 3.5 * dtReal;
        if (step > maxStep) step = maxStep; else if (step < -maxStep) step = -maxStep;
        dispHour = ((dispHour + step) % 24 + 24) % 24;
      }
    }
    if (map && Math.abs(dispHour - lastCycleH) > 0.025 && t - lastCycleAt >= (perfLow ? 4000 : 80)) { lastCycleH = dispHour; lastCycleAt = t; applyCycle(); }
    const night = curDark > 0.5;
    if (map && night !== isNight) isNight = night;
    // traffic
    if (map && !segments.length && frame % 110 === 0) collectRoads();
    if (map && segments.length && !poiList.length && frame % 200 === 0) { collectPOIs(); collectLights(); }
    if (map && segments.length && !stationsDone && frame % 200 === 0) collectStations();
    if (map && window.LANDMARKS) { if (!lmAttached) { window.LANDMARKS.attach(map, cfg.city); lmAttached = true; lmCity = cfg.city; window.LANDMARKS.setVisible(layers.d3); } else if (lmCity !== cfg.city) { window.LANDMARKS.setCity(cfg.city); lmCity = cfg.city; window.LANDMARKS.setVisible(layers.d3); } } // v3.80 地标模型随立体开关，默认关不留孤柱
    const spdF = wx.k === 'rain' ? 0.6 : wx.k === 'storm' ? 0.5 : wx.k === 'snow' ? 0.55 : wx.k === 'fog' ? 0.7 : 1;
    if (map && vehStep && layers.traffic && curTier === 'city' && map.getZoom() >= 11.8 && map.getLayer('traffic-flow')) {
      flowDashIdx = (flowDashIdx + (rushNow() ? 2 : 1)) % FLOW_DASH.length; // 高峰光带流速翻倍
      try { map.setPaintProperty('traffic-flow', 'line-dasharray', FLOW_DASH[flowDashIdx]); } catch (e) {}
    }
    if (map && segments.length && vehStep) {
      // v2.42 车速随拥堵指数掉，堵起来一部分车改走次干道（青色，稍快一点）
      const D = dyn(), cong = congestionNow();
      const carF = (D && typeof D.carSpeedFactor === 'function')
        ? D.carSpeedFactor({ congestion: cong, weather: WXS[wxIdx].k })
        : 1.18 - cong * 0.58;
      const detour = (D && typeof D.detourShare === 'function') ? D.detourShare(cong) : 0;
      for (const car of cars) {
        const wantMinor = !!(car.minor && car.detourTier <= detour);
        if (wantMinor !== car.onMinor) {
          car.onMinor = wantMinor;
          car.curSeg = wantMinor ? car.minor : car.seg;
          car.d = Math.min(car.d, car.curSeg.L * 0.95);
        }
        car.d += car.speed * spdF * carF * (car.onMinor ? 1.18 : 1) * car.dir * vdt * 2;
      }
      const src = map.getSource('cars');
      if (src) src.setData(carsGeoJSON());
    }
    // trains + moving buses (skip GeoJSON serialization when layer is off)
    if (map && vehStep && (trains.length || busVehicles.length)) {
      if (layers.routes && trains.length) {
        trainsCleared = false;
        for (const v of trains) { v.d += v.speed * v.dir * vdt * 2; if (v.d > v.seg.L) { v.d = v.seg.L; v.dir = -1; } if (v.d < 0) { v.d = 0; v.dir = 1; } }
        const ts = map.getSource('trains');
        if (ts) ts.setData({ type: 'FeatureCollection', features: trains.map(v => ({ type: 'Feature', geometry: { type: 'Point', coordinates: pointAlongRaw(v.seg, v.d) }, properties: { color: v.color, label: v.label } })) });
      } else if (!layers.routes && !trainsCleared) {
        trainsCleared = true; const ts = map.getSource('trains'); if (ts) ts.setData({ type: 'FeatureCollection', features: [] });
      }
      if (layers.bus && busVehicles.length) {
        busCleared = false;
        for (const v of busVehicles) { v.d += v.speed * spdF * v.dir * vdt * 2; if (v.d > v.seg.L) { v.d = v.seg.L; v.dir = -1; } if (v.d < 0) { v.d = 0; v.dir = 1; } }
        const bs = map.getSource('busmove');
        if (bs) bs.setData({ type: 'FeatureCollection', features: busVehicles.map(v => ({ type: 'Feature', geometry: { type: 'Point', coordinates: pointAlong(v.seg, v.d) }, properties: { color: v.color, label: v.label } })) });
      } else if (!layers.bus && !busCleared) {
        busCleared = true; const bs = map.getSource('busmove'); if (bs) bs.setData({ type: 'FeatureCollection', features: [] });
      }
    }
    // pedestrians (update every 2nd vehStep ~170ms)
    if (map && peds.length && vehStep && (frame & (perfLow ? 15 : 1)) === 0) {
      const lv = pedLevelNow();
      const walkF = envNow().ped < 0.8 ? 0.82 : 1; // 雨雪天脚步放慢
      const convRate = pedConvNow().rate; // v2.42 几成路人分流入店
      const onStreet = [];
      for (const pd of peds) {
        if (pd.tier > lv) continue;
        const shopper = pd.shopTier <= convRate;
        if (pd.pause > 0) { pd.pause -= vdt; onStreet.push(pd); continue; } // 在店里挑东西/吃饭（金色）
        pd.d += pd.speed * pd.dir * vdt * 6 * walkF;
        if (pd.d > pd.seg.L) { pd.d = pd.seg.L; pd.dir = -1; if (shopper) pd.pause = 2 + (hashN('in', Math.round(pd.d)) % 4); }
        if (pd.d < 0) { pd.d = 0; pd.dir = 1; if (shopper) pd.pause = 2 + (hashN('out', Math.round(pd.seg.L)) % 4); }
        onStreet.push(pd);
      }
      const src = map.getSource('peds');
      if (src) src.setData({ type: 'FeatureCollection', features: layers.street ? onStreet.map(pd => ({ type: 'Feature', geometry: { type: 'Point', coordinates: pointAlong(pd.seg, pd.d) }, properties: { color: pd.pause > 0 ? '#C9A227' : pd.color } })) : [] });
    }
    if (map && riders.length && vehStep) stepRiders(vdt);
    if (map) { dynT += dt; if (dynT > (perfLow ? 12 : 1.2)) { dynT = 0; spawnRiders(); refreshHeat(); refreshStreet(); try { if (map.getLayer('heat')) map.setPaintProperty('heat', 'heatmap-intensity', 0.25 + actF() * 1.2); if (map.getLayer('activity')) { map.setPaintProperty('activity', 'circle-opacity', layers.heat ? 0.04 + actF() * 0.11 : 0); map.setPaintProperty('activity', 'circle-radius', 24 + actF() * 22 + Math.sin(t / 900) * 5); } if (map.getLayer('fest')) map.setPaintProperty('fest', 'circle-opacity', curHoliday ? 0.3 + 0.16 * (0.5 + 0.5 * Math.sin(t / 520)) : 0); } catch (e) {} } }
    // phase-change hooks: store status + congestion refresh
    const phNow = phaseOf(hour);
    if (phNow !== lastPhase) { lastPhase = phNow; if (map) { applyStoreStatus(); updateCongestion(); } }
    if (frame % 30 === 0) scanStateAlerts(); // 天气/节假日变化 → 顶部横幅（半秒查一次足够）
    if (map && frame % 1500 === 0) updateCongestion();
    // weather canvas (skip clearRect when idle clear weather)
    if (particles.length || wxDirty) {
      const ctx = wxCanvas.getContext('2d');
      ctx.clearRect(0, 0, wxCanvas.width, wxCanvas.height);
      wxDirty = particles.length > 0;
      if (wx.k === 'rain' || wx.k === 'storm') {
        ctx.strokeStyle = 'rgba(174,194,214,0.65)'; ctx.lineWidth = 1.1; ctx.beginPath();
        for (const p of particles) {
          p.y += (560 + p.s * 300) * dt; p.x -= 130 * dt;
          if (p.y > wxCanvas.height) { p.y = -14; p.x = Math.random() * (wxCanvas.width + 60); }
          ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 11);
        }
        ctx.stroke();
      } else if (wx.k === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (const p of particles) {
          p.y += (36 + p.s * 42) * dt; p.x += Math.sin(t / 800 + p.o) * 14 * dt;
          if (p.y > wxCanvas.height) { p.y = -4; p.x = Math.random() * wxCanvas.width; }
          ctx.beginPath(); ctx.arc(p.x, p.y, 1 + p.s * 1.3, 0, 6.29); ctx.fill();
        }
      }
    }
    const fogOp = +(envNow().fog * 0.14).toFixed(3); // v3.59 雾罩压薄：雾天仍有雾感，但不把整座城市洗成平面 // v2.35 雾效随环境能见度连续变化
    if (fogOp !== lastFogOp) { lastFogOp = fogOp; fogEl.style.opacity = fogOp; }
    flashT = Math.max(0, flashT - dt);
    if (wx.k === 'storm') { lightningAt -= dt; if (lightningAt <= 0) { flashT = 0.12; lightningAt = 5 + Math.random() * 9; } }
    const flashOp = flashT > 0 ? 0.5 : 0;
    if (flashOp !== lastFlashOp) { lastFlashOp = flashOp; flashEl.style.opacity = flashOp; }
    const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
    const phase = hour < 5 ? '打烊' : hour < 10 ? '早市' : hour < 14 ? '午市' : hour < 17 ? '下午茶' : hour < 21 ? '晚市' : '夜宵';
    const clockStr = `${curDate.y}年${curDate.m}月${curDate.d}日 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${phase}${curHoliday ? ' · ' + curHoliday.name : ''}`;
    if (clockStr !== lastClockStr) { lastClockStr = clockStr; clockEl.textContent = clockStr; }
    const tOff = { sun: 2, cloud: 0, rain: -3, storm: -4, snow: -11, fog: -2 }[wx.k];
    const wxStr = `${wx.icon} ${wx.name} ${Math.round(tempBase + tOff + (dayF - 0.5) * 3)}°`;
    if (wxStr !== lastWxStr) { lastWxStr = wxStr; wxEl.textContent = wxStr; }
  }

  overlay.querySelectorAll('.crchip').forEach(ch => ch.addEventListener('click', () => {
    const l = ch.getAttribute('data-l');
    layers[l] = !layers[l];
    ch.classList.toggle('on', layers[l]);
    if (!map) return;
    if (l === 'heat') { try { if (map.getLayer('heat')) map.setLayoutProperty('heat', 'visibility', layers.heat ? 'visible' : 'none'); } catch (e) {} }
    if (l === 'delivery') { try { for (const id of ['delivery', 'riders', 'riders-label']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', layers.delivery ? 'visible' : 'none'); } catch (e) {} if (!layers.delivery) riders = []; }
    if (l === 'd3') { ch.textContent = layers.d3 ? '立体建筑：开' : '立体建筑：关'; ch.setAttribute('aria-pressed', layers.d3 ? 'true' : 'false'); apply3D(); }
    if (l === 'poi') { if (layers.poi) collectPOIs(); else { poiMarkers.forEach(m => m.remove()); poiMarkers = []; } applyLabelVis(); }
    if (l === 'traffic') { updateCongestion(); buildTrafficFlow(); }
    if (l === 'street') { for (const id of ['peds', 'street-sign', 'street-vacant', 'street-lamp', 'street-lamp-glow']) { try { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', layers.street ? 'visible' : 'none'); } catch (e) {} } refreshStreet(); }
    if (l === 'glow') applyCycle(); // 立即按新开关重算灯光，不等昼夜变化
    if (l === 'labels') { for (const id of ['labels-roads', 'labels-water']) { try { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', layers.labels ? 'visible' : 'none'); } catch (e) {} } applyLabelVis(); }
    if (l === 'routes') { for (const id of ['casing-highway', 'casing-major', 'casing-minor', 'paths-green', 'transit-casing', 'transit-subway', 'transit-rail', 'road-sidewalk', 'road-lane', 'road-crossing']) { try { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', layers.routes ? 'visible' : 'none'); } catch (e) {} } applyStationVis(); }
    if (l === 'bus') { if (layers.bus) { loadBus(); buildBus(); setBusVis(); } else setBusVis(); }
    if (l === 'rivals' || l === 'cand') markers.forEach(m => { const el = m.getElement(); if (el.dataset.grp === l) el.style.display = layers[l] ? '' : 'none'; });
  }));
  wxEl.addEventListener('click', () => { wxIdx = (wxIdx + 1) % WXS.length; wxTimer = 0; wxHold = 60; seedParticles(WXS[wxIdx].k); });
  seasonEl.addEventListener('click', () => { day += 30; refreshCalendar(); refreshHeat(); if (map) applyCycle(); });
  overlay.querySelector('#crExit').addEventListener('click', () => window.CITYREAL.close());

  // ===== v2.30 底部四卡与右侧总览下钻（事件委托，不改壳层 DOM 结构）=====
  // 已有入口保持原样：排名行→单店详情、待办行→对应处理、「更多 ›」与选址按钮各有绑定。
  // 这里补齐此前点不动的面：经营数据三格、卡片标题、选址卡整卡、右侧总览指标行/圆环/
  // 各区排行行/竞争动态/客流与热力图。去向全部是游戏里已有的详情页与商圈浮窗，
  // 数字仍由原页面同源渲染，这里不算数、不编数。排名行另补地图飞到该店（与详情同店）。
  // v2.33 选址卡补「更多 ›」（参考图与另三卡都有，唯独选址卡缺）；点击仍走整卡下钻
  try {
    const oppOv = document.querySelector('#oppCard .ov');
    if (oppOv && !oppOv.querySelector('.cr-more')) {
      const more = document.createElement('span');
      more.className = 'cr-more'; more.textContent = '更多 ›';
      oppOv.appendChild(more);
    }
  } catch (e) {}
  const GZ_DIST_TRADE = { // 与城市总览各区排行同一口径（区→商圈/中心，citystats 同值）
    '天河区': ['天河商圈', [113.325, 23.135]], '越秀区': ['北京路商圈', [113.267, 23.128]],
    '海珠区': ['江南西商圈', [113.317, 23.095]], '白云区': ['白云商圈', [113.273, 23.285]],
    '番禺区': ['大学城商圈', [113.360, 22.950]]
  };
  function drillGo(k, title, tab) {
    try {
      const rail = document.getElementById('rail');
      if (rail) rail.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === k));
      if (typeof openSheet === 'function') openSheet(k, title);
      if (tab && typeof renderSection === 'function') renderSection(k, tab);
    } catch (e) {}
  }
  function drillTrade(name, center) {
    try { if (map) map.flyTo({ center, zoom: 13.4, pitch: layers.d3 ? 60 : 0, bearing: layers.d3 ? -18 : 0, duration: 1900, essential: true }); } catch (e) {}
    try { if (typeof MAPTABS !== 'undefined' && MAPTABS && MAPTABS.setTrade) MAPTABS.setTrade(name, '广州', center); } catch (e) {}
  }
  if (!window.__crDrillBound) {
    window.__crDrillBound = true;
    document.addEventListener('click', ev => {
      const t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('button, a, input, select, textarea, .more')) return; // 已有绑定自己处理
      const inBottom = t.closest('#bottom'), inCity = t.closest('#cityPanel');
      if (!inBottom && !inCity) return;
      // 选址卡整卡 → 飞到科学城商圈并弹出商圈浮窗（与「立即查看」同去向）
      if (t.closest('#oppCard')) { drillTrade('科学城商圈', [113.443, 23.172]); return; }
      // 排名行：原绑定已开单店详情，这里补地图飞到同一家店
      const rankRow = t.closest('#rankList [data-rank-id]');
      if (rankRow) {
        try {
          const sid = +rankRow.dataset.rankId;
          let list = [];
          try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) list = GAME.state.stores.list || []; } catch (e) {}
          if (!list.length) { try { if (typeof BIZ !== 'undefined' && Array.isArray(BIZ.storesX)) list = BIZ.storesX; } catch (e) {} }
          const st = list.find(x => x.id === sid);
          if (st && typeof st.lng === 'number' && typeof st.lat === 'number' && map) {
            map.flyTo({ center: [st.lng, st.lat], zoom: 14.2, pitch: layers.d3 ? 60 : 0, bearing: layers.d3 ? -18 : 0, duration: 1900, essential: true });
          }
        } catch (e) {}
        return;
      }
      if (t.closest('#todoList [data-todo]')) return; // 待办行原绑定处理
      // 经营数据三格：营收→损益总览，订单→单店对比，客流→城市市场
      const kpi = t.closest('#bottom .kpi3');
      if (kpi) {
        if (kpi.querySelector('#bkRev')) drillGo('analysis', '经营分析', '损益总览');
        else if (kpi.querySelector('#bkOrd')) drillGo('analysis', '经营分析', '单店对比');
        else drillGo('city', '广州市场');
        return;
      }
      // 底部卡片标题 → 与该卡「更多 ›」同去向
      const bh = t.closest('#bottom .bcard h3');
      if (bh) {
        if (bh.querySelector('#bkOverviewMore')) drillGo('analysis', '经营分析', '损益总览');
        else if (bh.querySelector('#bkRankMore')) drillGo('stores', '门店管理', '门店总览');
        else if (bh.querySelector('#bkTodoMore')) drillGo('hq', '总部管理', '审批中心');
        return;
      }
      if (!inCity) return;
      // 各区排行行 → 飞到该区商圈并弹出商圈浮窗；无坐标的区（外地）进城市市场页
      const dtr = t.closest('#cpDistricts tr');
      if (dtr) {
        const name = ((dtr.querySelector('td') || {}).textContent || '').trim();
        const hit = GZ_DIST_TRADE[name];
        if (hit && (!cfg || cfg.city === '广州市')) drillTrade(hit[0], hit[1]);
        else if (name) drillGo('city', '广州市场');
        return;
      }
      if (t.closest('#cpRivals .cpNote')) { drillGo('analysis', '经营分析', '城市市场'); return; }
      // 「行无疆在×」三行：门店数→门店总览，今日营收→损益总览，份额→城市市场
      const cpRow = t.closest('#cityPanel .cpRow');
      if (cpRow) {
        if (cpRow.querySelector('#cpGzStores')) drillGo('stores', '门店管理', '门店总览');
        else if (cpRow.querySelector('#cpOurRev')) drillGo('analysis', '经营分析', '损益总览');
        else drillGo('city', '广州市场');
        return;
      }
      // 城市基本面行 / 双圆环 / 客流曲线 / 热力图 / 面板标题 → 城市市场详情
      if (t.closest('#cityPanel .cs, #cityPanel .ring, #cityPanel canvas, #cityPanel h3')) drillGo('city', '广州市场');
    });
  }

  // ===== v2.31 顶部横幅提醒联动（地图侧数据接口，横幅 DOM 归壳层）=====
  // 壳层接法（三选一或并用）：
  //   1) CITYREAL.onAlert(cb) 订阅，cb(alert) 收到新提醒，返回退订函数；
  //   2) window.addEventListener('cityreal:alert', e => show(e.detail))；
  //   3) CITYREAL.getAlerts() 拉取当前队列（新→旧），横幅关闭时 ackAlert(id)。
  // 横幅「查看」按钮调 CITYREAL.focusAlert(id)：地图飞到提醒地点，商圈类提醒
  // 同时打开商圈浮窗。经营侧事件（商圈客流异动、对手新开店等带真实数字的）
  // 由壳层用 CITYREAL.pushAlert({...}) 注入；地图自己只报它能实测到的变化：
  // 天气转坏/转晴、节假日到来、竞品引脚贴近自家门店（距离按坐标实算）。
  // alert 形状：{ id, kind, level:'info'|'warn'|'alert', title, text,
  //   coord:[lng,lat]|null, tradeName, storeName, city, day, hour, actionLabel }
  // kind 约定：'trade' 商圈异动 / 'rival-open' 对手贴身开店 / 'rival' 竞品动态 /
  //   'store' 门店 / 'weather' 天气 / 'holiday' 节假日，其余字符串壳层自定。
  // 同 id 提醒本局只报一次（pushAlert 传 force:true 可重报）；队列上限 20 条。
  const alertSubs = new Set(), alertQueue = [], alertSeen = new Set();
  let alertSeq = 0;
  function pushAlert(a, force) {
    if (!a || typeof a !== 'object') return null;
    const title = String(a.title || a.text || '').trim();
    if (!title) return null;
    const id = a.id != null ? String(a.id) : 'al-' + (++alertSeq) + '-' + day + '-' + Math.round(hour * 10);
    if (!force && alertSeen.has(id)) return null;
    alertSeen.add(id);
    const coord = Array.isArray(a.coord) && isFinite(a.coord[0]) && isFinite(a.coord[1]) ? [+a.coord[0], +a.coord[1]] : null;
    const alert = {
      id, kind: String(a.kind || 'info'),
      level: ['info', 'warn', 'alert'].includes(a.level) ? a.level : 'info',
      title, text: String(a.text || ''),
      coord, tradeName: a.tradeName || null, storeName: a.storeName || null,
      city: a.city || (cfg ? cfg.city : null), day, hour: +hour.toFixed(2),
      actionLabel: a.actionLabel || (coord ? '查看' : null)
    };
    alertQueue.unshift(alert);
    if (alertQueue.length > 20) alertQueue.length = 20;
    for (const cb of [...alertSubs]) { try { cb(alert); } catch (e) {} }
    try { window.dispatchEvent(new CustomEvent('cityreal:alert', { detail: alert })); } catch (e) {}
    return alert;
  }
  function focusAlert(idOrAlert) {
    const a = typeof idOrAlert === 'object' && idOrAlert ? idOrAlert : alertQueue.find(x => x.id === String(idOrAlert));
    if (!a || !a.coord || !map) return false;
    const zoom = a.kind === 'trade' ? 13.4 : 14.2;
    try { map.flyTo({ center: a.coord, zoom, pitch: layers.d3 ? 60 : 0, bearing: layers.d3 ? -18 : 0, duration: 1900, essential: true }); } catch (e) { return false; }
    if (a.tradeName) {
      try { if (typeof MAPTABS !== 'undefined' && MAPTABS && MAPTABS.setTrade) MAPTABS.setTrade(a.tradeName, (a.city || (cfg ? cfg.city : '')).replace(/市$/, ''), a.coord); } catch (e) {}
      tradeAnchor = a.coord.slice();
      queueTradeCardPos();
    }
    return true;
  }
  // 竞品贴身检查：竞品引脚距自家门店 900 米内即报（距离坐标实算，不编数）
  function scanRivalAlerts(rivals) {
    if (!rivals || !storePins.length) return;
    for (const [name, coord] of Object.entries(rivals)) {
      let best = null;
      for (const sp of storePins) { const d = distM(coord, sp.coord); if (!best || d < best.d) best = { store: sp.name, d }; }
      if (best && best.d <= 900) {
        pushAlert({
          id: 'rival-near:' + (cfg ? cfg.city : '') + ':' + name + ':' + best.store,
          kind: 'rival-open', level: 'warn',
          title: '竞品「' + name + '」就在' + best.store + '附近，步行约 ' + Math.max(1, Math.round(best.d / 80)) + ' 分钟',
          text: '两家店相距约 ' + Math.round(best.d) + ' 米，晚市客流会被分走一部分',
          coord, storeName: best.store
        });
      }
    }
  }
  let lastAlertWx = -1, lastAlertHoliday = '', lastWxWarnDay = -1;
  function scanStateAlerts() {
    // v2.42 明天严重天气提前预警（一天只报一次），应对在城市面板里安排
    if (isOpen && day !== lastWxWarnDay) {
      lastWxWarnDay = day;
      try {
        const D = dyn();
        const warn = (D && typeof D.wxWarning === 'function') ? D.wxWarning(day + 1, { lat: curLat }) : null;
        if (warn) {
          pushAlert({
            id: 'wxwarn:' + warn.forDay + ':' + warn.weather,
            kind: 'weather', level: warn.level,
            title: warn.title,
            text: warn.text + '可提前给骑手加补贴、备货，或调整营业安排。',
            coord: cityCfg ? cityCfg.center : null
          });
        }
      } catch (e) {}
    }
    if (!isOpen || !map) return;
    if (wxIdx !== lastAlertWx) {
      const first = lastAlertWx === -1;
      lastAlertWx = wxIdx;
      const wx = WXS[wxIdx];
      if (!first && ['rain', 'storm', 'fog', 'snow'].includes(wx.k)) {
        pushAlert({
          id: 'wx:' + day + ':' + wx.k + ':' + Math.floor(hour),
          kind: 'weather', level: wx.k === 'storm' ? 'alert' : 'warn',
          title: (cfg ? cfg.city.replace(/市$/, '') : '城里') + '转' + wx.name + '，' + wx.fx,
          coord: cityCfg ? cityCfg.center : null
        });
      }
    }
    const hol = curHoliday ? curHoliday.name : '';
    if (hol !== lastAlertHoliday) {
      const first = lastAlertHoliday === '' && !hol;
      lastAlertHoliday = hol;
      if (hol && !first) {
        pushAlert({
          id: 'holiday:' + day + ':' + hol,
          kind: 'holiday', level: 'info',
          title: '今日是' + hol + '，各商圈客流预计' + (curHoliday.boost >= 1 ? '上升' : '回落') + '约 ' + Math.abs(Math.round((curHoliday.boost - 1) * 100)) + '%',
          text: '节庆氛围布置中，热门商圈晚市容易排队',
          coord: cityCfg ? cityCfg.center : null
        });
      }
    }
  }

  window.CITYREAL = {
    has(city) { return !!CITIES[city]; },
    // 建筑视觉高（米）：与 b3 挤出层 HEXAG 同口径分段压缩，地标模型共用
    heightVisual(h, zoom) { return isFinite(h) ? heightVisualNum(h, zoom) : 0; },
    landmarkScaleY(h, zoom) { return isFinite(h) && h > 0 ? heightVisualNum(h, zoom) / h : 1; },
    // 顶部横幅提醒接口（形状与接法见上方注释块）
    onAlert(cb) { if (typeof cb === 'function') alertSubs.add(cb); return () => alertSubs.delete(cb); },
    pushAlert(a) { return pushAlert(a, !!(a && a.force)); },
    getAlerts() { return alertQueue.slice(); },
    ackAlert(id) { const i = alertQueue.findIndex(x => x.id === String(id)); if (i >= 0) alertQueue.splice(i, 1); return i >= 0; },
    clearAlerts() { alertQueue.length = 0; },
    focusAlert(idOrAlert) { return focusAlert(idOrAlert); },
    setGlow(on) {
      layers.glow = !!on;
      const ch = overlay.querySelector('.crchip[data-l="glow"]');
      if (ch) ch.classList.toggle('on', layers.glow);
      if (map) applyCycle();
      return layers.glow;
    },
    glow() { return !!layers.glow; },
    open(c) {
      if (openCity(c) === false) return false;
      sheet.classList.remove('on');
      overlay.classList.add('on');
      isOpen = true;
      requestAnimationFrame(() => { if (map) map.resize(); resizeWx(); seedParticles(WXS[wxIdx].k); });
      lastT = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      return true;
    },
    close() { isOpen = false; cancelAnimationFrame(raf); clearInterval(sheetTimer); overlay.classList.remove('on'); if (map) { map.remove(); map = null; } },
    setTime(h) { if (isFinite(h)) hour = ((h % 24) + 24) % 24; },
    syncClock(d, h) { extClock = true; if (isFinite(d) && d >= 1 && d !== day) { day = Math.floor(d); refreshCalendar(); refreshHeat(); } if (typeof h === 'number' && isFinite(h)) hour = ((h % 24) + 24) % 24; },
    setWx(i) { if (!WXS[i]) return false; wxIdx = i; wxTimer = 0; wxHold = 600; seedParticles(WXS[i].k); return true; },
    setDay(n) { if (!isFinite(n) || n < 1) return false; day = Math.floor(n); refreshCalendar(); refreshHeat(); if (map) applyCycle(); return true; },
    setTradeAnchor(lng, lat) {
      if (typeof lng !== 'number' || typeof lat !== 'number' || !isFinite(lng) || !isFinite(lat)) return false;
      tradeAnchor = [lng, lat];
      positionTradeCard();
      queueTradeCardPos(); // 卡片刚 display:block 时下一帧按真实尺寸再校一次
      return true;
    },
    clearTradeAnchor() {
      tradeAnchor = null;
      const card = document.getElementById('tradeCard');
      if (card) { card.style.left = ''; card.style.top = ''; card.style.right = ''; card.style.bottom = ''; delete card.dataset.crSide; }
    },
    tradeAnchor() { return tradeAnchor ? tradeAnchor.slice() : null; },
    flyTo(lng, lat, zoom, pitch) {
      if (!map || !isFinite(lng) || !isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) return false;
      const z = isFinite(zoom) ? Math.max(3.6, Math.min(16.5, zoom)) : 12.4;
      const p = isFinite(pitch) ? Math.max(0, Math.min(70, pitch)) : (layers.d3 ? homeView().pitch : 0);
      map.flyTo({ center: [lng, lat], zoom: z, pitch: p, bearing: layers.d3 ? homeView().bearing : 0, duration: 1900, essential: true });
      return true;
    },
    viewPreset(name) {
      if (name !== 'aerial' && name !== 'street' && name !== 'top') return false;
      if (!map) return false;
      const c = homeView().center || (cityCfg && cityCfg.center) || [113.33, 23.133];
      if (!isFinite(c[0]) || !isFinite(c[1])) return false;
      const cur = map.getCenter().toArray();
      if (!isFinite(cur[0]) || !isFinite(cur[1])) return false;
      const hv = homeView();
      // 鸟瞰/复位 = 回家视角（与开局一致）；街区 = 更贴近的倾斜街景；俯视 = 平面可切回
      if (name === 'aerial') map.flyTo({ center: c, zoom: hv.zoom, pitch: layers.d3 ? hv.pitch : 0, bearing: layers.d3 ? hv.bearing : 0, duration: 1600, essential: true });
      else if (name === 'street') map.flyTo({ center: cur, zoom: 15.7, pitch: layers.d3 ? 64 : 0, bearing: layers.d3 ? -24 : 0, duration: 1600, essential: true });
      else map.flyTo({ center: c, zoom: 13.2, pitch: 0, bearing: 0, duration: 1200, essential: true });
      return true;
    },
    state() { const z = map ? map.getZoom() : null; return { hour, dispHour: dispHour == null ? hour : +dispHour.toFixed(3), dark: +curDark.toFixed(3), wx: WXS[wxIdx].name, night: isNight, segs: segments.length, cars: cars.length, clock: clockEl.textContent, trains: trains.length, busVeh: busVehicles.length, metroLines: metroData ? metroData.lines.length : 0, riders: riders.length, pois: poisInView, poisRendered: poisRendered, poiVisible: poiVisCount, poiDim: poiDimCount, poiDensHi, poiDensVHi, poiDensMax, glow: !!layers.glow, d3: !!layers.d3, alerts: alertQueue.length, frame, season: curSeason, holiday: curHoliday ? curHoliday.name : '', sunrise: +curSun.sunrise.toFixed(1), sunset: +curSun.sunset.toFixed(1), temp: tempBase, zoom: z == null ? null : +z.toFixed(1), tier: z == null ? curTier : tierOf(z), natEntered: countEnteredCities(), pins: storePins.map(sp => ({ name: sp.name, coord: sp.coord })), busRoutes: busInView, busStops: busStopsInView, busStopsRendered: busStopsRendered, busNoData: busNoData, loadTiles: loadTiles, blockMass: blockMassCount, skyline: skylineCount, crowns: crownCount, bridges: bridgeCount, reflect: reflectCount, traffic: +trafficLevel().toFixed(3), congestion: +congestionNow().toFixed(3), detourCars: detourCarsOn(), carsOnRoad: cars.filter(c => c.tier <= trafficLevel()).length, pedLevel: +pedLevelNow().toFixed(3), pedsOn: peds.filter(p => p.tier <= pedLevelNow()).length, pedConvRate: pedConvNow().rate, pedsEntered: pedsEnteredOn(), arrivedToday: pedConvNow().arrived, wxWarnTomorrow: (() => { try { const D = dyn(); const w = D && D.wxWarning ? D.wxWarning(day + 1, { lat: curLat }) : null; return w ? w.weather : null; } catch (e) { return null; } })(), ridersByPhase: riders.reduce((a, r) => { a[r.phase] = (a[r.phase] || 0) + 1; return a; }, {}), riderDelivered: riderStats.delivered, riderOnTime: riderStats.delivered ? +(riderStats.onTime / riderStats.delivered).toFixed(3) : null, streetScore: streetNow().score, streetSign: +streetNow().sign.toFixed(3), vacantShown: streetNow().vacantShown, env: envNow(), trees: treeCount, canopies: canopyCount, lamps: lampCount, flowSegs: flowSegCount, tradeAnchor: tradeAnchor ? tradeAnchor.slice() : null }; },
    _map() { return map; },
    perf() { return { low: perfLow, fps: perfFps, renderer: perfRenderer, tilesLoaded: tilesLoadedNow(), loadTiles: loadTiles, loadErrors: loadErrors, loadWaits: loadWaits, loadDone: loadDone }; },
    hiBus(ref) { hiBusLine(ref); },
    hiMetro(ref) { hiMetroLine(ref); },
    clearHi() { clearHi(); }, refreshPins() { applyStoreStatus(); },
    layers() { return Object.assign({}, layers); },
    toggleLayer(l) {
      const ch = overlay.querySelector('.crchip[data-l="' + l + '"]');
      if (ch) ch.click();
      return !!layers[l];
    }
  };
})();
