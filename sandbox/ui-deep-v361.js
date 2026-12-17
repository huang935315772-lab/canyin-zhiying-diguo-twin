/* ================= 界面逐页深优与地图材质 v3.61（sandbox/ui-deep-v361.js） =================
 * 在 v3.60（建筑去玻璃感 + 深玻璃面板 + 明亮城市底）之上做本版
 * 逐页深优与地图材质再去一档塑料感。风格定版不变：明亮写实城市
 * 倾斜鸟瞰全屏作底、深色半透明玻璃面板浮于城市之上、金蓝点缀，
 * 不要暗沉不要太白，不贴图冒充，保留广州河流/路网/密度/商业区。
 * 一、逐页样式一致性精修（同一套深玻璃语言走遍各页）：
 *     主界面（顶栏/左导航/城市面板/底部经营卡/商圈卡/待办浮层）、
 *     总部抽屉（抽屉头/页签/部门导航/部门卡）、财务（账目卡/表格
 *     数字对齐）、行情（K 线框/行业条/盘口数字）、私人生活（房子
 *     车子与创始人一屏卡片）、启动界面（公司名/时刻条/账本卡）。
 *     统一圆角、金色顶边、卡片内阴影、数字等宽、滚动条与选中色，
 *     按钮最小 44px、焦点金圈、减少动态尊重。
 * 二、地图建筑材质再去塑料感：立面图案就地换内容——墙面加岁月
 *     斑驳与窗下水渍、窗台投影、底层勒脚与顶层女儿墙压边、空调
 *     外机滴水痕、阳台底板阴影、底商招牌霓虹边与橱窗倒影、酒店
 *     檐口线、写字楼竖柱侧影与窗格深浅错落、屋顶女儿墙内影与
 *     设备基座。昼/昏/夜三态仍用同一批图案，不与昼夜调色打架；
 *     每类仍是三个变体防重复感。街道只改昼夜调色不覆盖的属性
 *     （线宽/虚线/描边/光晕宽），颜色仍归昼夜调色管。
 * 纯视觉层：不改经营数值、不落存档键、开局零变化、不新增文案。
 * 地图未开或图案画布不可用时静默跳过，样式照常生效。 */
var V361_CSS = [
  /* ========== 一、全页统一：数字等宽、选中色、滚动条 ========== */
  '#top,#rail,#cityPanel,#bottom,#sheet,#ticker,#tradeCard,#evPanel,#oppCard{' +
    'font-variant-numeric:tabular-nums}',
  '#sheet ::selection,#cityPanel ::selection,#bottom ::selection{' +
    'background:rgba(245,200,107,.42);color:#FFF8E8}',
  '#sheetBody::-webkit-scrollbar,#cityPanel::-webkit-scrollbar{width:9px}',
  '#sheetBody::-webkit-scrollbar-track,#cityPanel::-webkit-scrollbar-track{' +
    'background:rgba(125,195,255,.06);border-radius:9px}',
  '#sheetBody::-webkit-scrollbar-thumb,#cityPanel::-webkit-scrollbar-thumb{' +
    'background:linear-gradient(180deg,rgba(245,200,107,.55),rgba(83,183,245,.45));' +
    'border-radius:9px;border:2px solid rgba(10,22,40,.55)}',

  /* ========== 二、主界面：顶栏/左导航/城市面板/底部卡同语言 ========== */
  '#top{border-bottom:1px solid rgba(245,200,107,.40)!important;' +
    'box-shadow:0 14px 36px rgba(2,8,18,.42),inset 0 1px 0 rgba(255,255,255,.16)}',
  /* 顶栏与区域筛选分层防重叠：顶栏置顶不被胶囊遮，日期天气不换行挤压，
     胶囊只在地图区内换行排布，不同宽度自适应 */
  '#top{position:relative;z-index:40;flex-wrap:nowrap;overflow:hidden}',
  '#top>*{flex-shrink:0}',
  '#top .brand,#top .clock,#top .date,#top .weather{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#rail{position:relative;z-index:30}',
  '#center{z-index:1}',
  '#districts{top:12px!important;left:16px!important;right:auto;z-index:3;' +
    'flex-wrap:wrap;max-width:calc(100% - 32px);row-gap:7px}',
  '#districts button{white-space:nowrap;flex-shrink:0}',
  '@media (max-width:1280px){#districts button{padding:6px 11px;font-size:12px}' +
    '#top .tstat{padding-left:8px;padding-right:8px}}',
  '@media (max-width:1024px){#districts{max-width:calc(100% - 24px);left:12px!important}' +
    '#districts button{padding:5px 9px;font-size:11.5px}}',
  '#top .tstat{border-radius:12px;border:1px solid rgba(125,195,255,.20);' +
    'background:linear-gradient(165deg,rgba(125,195,255,.12),rgba(125,195,255,.04));' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.14)}',
  '#top .tstat .v{color:#FFE9BC;text-shadow:0 1px 10px rgba(245,168,61,.35)}',
  '#top .tbtn{min-height:44px;border-radius:11px;border:1px solid rgba(125,195,255,.30);' +
    'transition:transform .16s ease,border-color .16s ease,color .16s ease}',
  '#top .tbtn:hover{transform:translateY(-1px);color:#FFD98A;border-color:rgba(245,200,107,.70)}',
  '#rail button{min-height:44px;border-radius:13px;' +
    'transition:transform .16s ease,background .16s ease,color .16s ease}',
  '#rail button:hover{transform:translateX(2px)}',
  '#rail button.on{background:linear-gradient(160deg,rgba(255,217,138,.96),rgba(245,168,61,.92))!important;' +
    'color:#3A2703!important;box-shadow:0 10px 26px rgba(245,168,61,.42),' +
    'inset 0 1px 0 rgba(255,255,255,.65)}',
  '#cityPanel h3,.bcard h3{letter-spacing:.04em;color:#FFE9BC}',
  '#cityPanel .cpSec,#bottom .bcard .cpSec{border-top:1px solid rgba(125,195,255,.16)}',
  '#cityPanel .cpRow b,#cityPanel .cs b{color:#FFF3D6}',
  '#bottom .bcard{transition:transform .18s ease,box-shadow .18s ease}',
  '#bottom .bcard:hover{transform:translateY(-2px);' +
    'box-shadow:0 26px 56px rgba(2,8,18,.52),0 0 0 1px rgba(245,200,107,.24),' +
    'inset 0 1px 0 rgba(255,255,255,.20)}',
  '#tradeCard,#evPanel,#oppCard{' +
    'background:radial-gradient(560px 240px at 88% -20%,rgba(245,200,107,.15),transparent 55%),' +
    'linear-gradient(165deg,rgba(18,36,60,.88),rgba(9,19,36,.86))!important;' +
    'border:1px solid rgba(125,195,255,.24)!important;' +
    'border-top:1px solid rgba(245,200,107,.46)!important;border-radius:16px!important;' +
    'backdrop-filter:blur(16px) saturate(1.28);-webkit-backdrop-filter:blur(16px) saturate(1.28);' +
    'box-shadow:0 20px 48px rgba(2,8,18,.48),inset 0 1px 0 rgba(255,255,255,.16)}',
  '#evPanel .ev,#oppCard .ob{min-height:44px;border-radius:12px;' +
    'transition:transform .16s ease,background .16s ease}',
  '#evPanel .ev:hover,#oppCard .ob:hover{transform:translateX(2px);' +
    'background:rgba(125,195,255,.10)}',
  '#ticker{border-top:1px solid rgba(245,200,107,.34)!important;' +
    'box-shadow:0 -12px 32px rgba(2,8,18,.40)}',
  '.spd button,.tkBtn{min-height:44px;min-width:44px;border-radius:11px}',

  /* ========== 三、总部抽屉：抽屉头/页签/部门导航/部门卡 ========== */
  '#sheet .sh{border-bottom:1px solid rgba(245,200,107,.36);' +
    'background:radial-gradient(640px 220px at 88% -30%,rgba(245,200,107,.17),transparent 58%),' +
    'linear-gradient(165deg,rgba(24,46,76,.72),rgba(12,26,48,.60))}',
  '#sheet .sh .st{color:#FFF3D6;letter-spacing:.03em}',
  '#sheet .sh .x{min-width:44px;min-height:44px;border-radius:11px;' +
    'border:1px solid rgba(125,195,255,.32)}',
  '#sheetTabs button{min-height:44px;padding:9px 18px;border-radius:11px;' +
    'transition:transform .16s ease,color .16s ease,border-color .16s ease}',
  '#sheetTabs button:hover{transform:translateY(-1px);color:#FFD98A}',
  '#sheetTabs button.on{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;' +
    'color:#3A2703!important;font-weight:900;box-shadow:0 8px 22px rgba(245,168,61,.40)}',
  '.wbNav button{min-height:44px;border-radius:11px;' +
    'transition:transform .16s ease,background .16s ease,color .16s ease}',
  '.wbNav button:hover{transform:translateX(2px);color:#FFD98A}',
  '.miniCard,.revCard,.kpiS,.kpi3,.dept,.camp,.kbCard{border-radius:14px!important;' +
    'border:1px solid rgba(125,195,255,.20)!important;' +
    'background:linear-gradient(165deg,rgba(125,195,255,.10),rgba(10,22,40,.34))!important;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 10px 26px rgba(2,8,18,.30);' +
    'transition:transform .16s ease,border-color .16s ease}',
  '.miniCard:hover,.revCard:hover,.dept:hover,.camp:hover,.kbCard:hover{' +
    'transform:translateY(-2px);border-color:rgba(245,200,107,.48)!important}',
  '#sheet button,.actBtn{min-height:44px;border-radius:11px}',
  '#sheet input,#sheet select,#sheet textarea{min-height:44px;border-radius:11px;' +
    'border:1px solid rgba(125,195,255,.32);background:rgba(8,18,34,.62);color:#EAF3FC}',
  '#sheet input:focus,#sheet select:focus,#sheet textarea:focus{' +
    'border-color:rgba(245,200,107,.78);outline:2px solid rgba(245,200,107,.34);outline-offset:1px}',

  /* ========== 四、财务：账目卡与表格数字对齐、行间呼吸 ========== */
  '#fin3Box,#finLedger342Box{font-variant-numeric:tabular-nums}',
  '#fin3Card,#finLedger342Box .miniCard{border-top:1px solid rgba(245,200,107,.44)!important}',
  '#sheet table{border-collapse:separate;border-spacing:0;font-variant-numeric:tabular-nums}',
  '#sheet th{color:#FFD98A;letter-spacing:.05em;border-bottom:1px solid rgba(245,200,107,.40);' +
    'padding:10px 12px;text-align:left}',
  '#sheet td{border-bottom:1px solid rgba(125,195,255,.13);padding:9px 12px;color:#EAF3FC}',
  '#sheet tr:hover td{background:rgba(125,195,255,.07)}',
  '.kvR{border-bottom:1px dashed rgba(125,195,255,.16);padding:7px 2px}',
  '.kvR b,.kpiS .v,.kpi3 .v{color:#FFE9BC}',

  /* ========== 五、行情：K 线框/行业条深玻璃描边、盘口数字 ========== */
  '#capKlineBox327{border-radius:16px!important;border:1px solid rgba(125,195,255,.26)!important;' +
    'border-top:1px solid rgba(245,200,107,.46)!important;' +
    'box-shadow:0 18px 44px rgba(2,8,18,.46),inset 0 1px 0 rgba(255,255,255,.14);overflow:hidden}',
  '#capSectorBar327 .sectorIndexBar{border-radius:12px;' +
    'border:1px solid rgba(125,195,255,.20);background:rgba(10,22,40,.52);' +
    'font-variant-numeric:tabular-nums}',
  '#kltCanvas{border-radius:12px}',
  '#kltReadout{font-variant-numeric:tabular-nums;color:#FFE9BC;' +
    'background:rgba(8,18,34,.66);border:1px solid rgba(245,200,107,.36);border-radius:10px}',
  '.pill{min-height:44px;display:inline-flex;align-items:center;border-radius:999px;' +
    'border:1px solid rgba(125,195,255,.30);padding:6px 15px}',

  /* ========== 六、私人生活：房子车子与创始人一屏同语言 ========== */
  '#personal355Box,#personal359Box,#founderViewBox{font-variant-numeric:tabular-nums}',
  '#personal355Box .personal355-card,#personal359Box .personal359-card,' +
    '#founderViewCard{border-radius:16px!important;' +
    'border:1px solid rgba(125,195,255,.22)!important;' +
    'border-top:1px solid rgba(245,200,107,.48)!important;' +
    'background:radial-gradient(560px 240px at 88% -20%,rgba(245,200,107,.14),transparent 55%),' +
    'linear-gradient(165deg,rgba(18,36,60,.80),rgba(9,19,36,.78))!important;' +
    'box-shadow:0 18px 44px rgba(2,8,18,.44),inset 0 1px 0 rgba(255,255,255,.15);' +
    'transition:transform .16s ease,border-color .16s ease}',
  '#personal355Box .personal355-card:hover,#personal359Box .personal359-card:hover,' +
    '#founderViewCard:hover{transform:translateY(-2px);border-color:rgba(245,200,107,.50)!important}',
  '#personal355Box button,#personal359Box button,#founderViewBox button{' +
    'min-height:44px;border-radius:11px;padding:9px 16px}',

  /* ========== 七、启动界面：与主界面同一片晨光与金蓝 ========== */
  'body #twin-start-screen canvas.ss-night{filter:brightness(1.15) saturate(1.14) contrast(1.03)}',
  'body #twin-start-screen .ss-veil{background:radial-gradient(960px 580px at 80% 0%,rgba(255,214,150,.36),transparent 58%),' +
    'radial-gradient(720px 460px at 8% 108%,rgba(83,183,245,.24),transparent 56%),' +
    'linear-gradient(180deg,rgba(16,38,62,.10),transparent 42%,rgba(8,20,38,.34))}',
  'body #twin-start-screen .ss-company{color:#FFF3D6;' +
    'text-shadow:0 2px 18px rgba(16,38,58,.78),0 0 26px rgba(255,196,86,.38)}',
  'body #twin-start-screen .ss-line{color:#FFF8E8;' +
    'text-shadow:0 2px 16px rgba(16,38,58,.82),0 0 20px rgba(255,196,86,.30)}',
  'body #twin-start-screen .ss-eyebrow{color:#FFD98A;letter-spacing:.22em;' +
    'text-shadow:0 2px 14px rgba(16,38,58,.82)}',
  'body #twin-start-screen .ss-rule{height:2px;border-radius:2px;' +
    'background:linear-gradient(90deg,transparent,#F5C86B,#7DC3FF,transparent)}',
  'body #twin-start-screen .ss-moment{border-radius:999px;' +
    'border:1px solid rgba(245,200,107,.52);' +
    'background:linear-gradient(160deg,rgba(255,253,248,.94),rgba(255,243,214,.90));' +
    'box-shadow:0 14px 36px rgba(2,8,18,.40);font-variant-numeric:tabular-nums}',
  'body #twin-start-screen .ss-ledger{border-radius:16px;' +
    'border:1px solid rgba(245,200,107,.46);border-top:2px solid rgba(245,200,107,.78);' +
    'box-shadow:0 24px 56px rgba(2,8,18,.50),inset 0 1px 0 rgba(255,255,255,.55)}',
  'body #twin-start-screen button{min-height:44px;border-radius:12px}',

  /* ========== 八、焦点金圈 / 减少动态 ========== */
  'button:focus-visible,a:focus-visible,[tabindex]:focus-visible{' +
    'outline:2px solid #F5C86B!important;outline-offset:2px;' +
    'box-shadow:0 0 0 5px rgba(245,200,107,.30),0 10px 24px rgba(2,8,18,.40)}',
  '@media (prefers-reduced-motion: reduce){' +
    '#rail button,#bottom .bcard,#evPanel .ev,#oppCard .ob,.miniCard,.dept,' +
    '#sheetTabs button,.wbNav button{transition:none!important;transform:none!important}}',
].join('\n');

/* ---------- 立面图案：就地换内容，昼/昏/夜切换不丢 ---------- */
function v361Rng(seed) {
  var sd = seed % 2147483647; if (sd <= 0) sd += 2147483646;
  return function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
}
function v361Pat(draw) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext && c.getContext('2d');
    if (!g || !g.getImageData) return null;
    draw(g);
    return g.getImageData(0, 0, 128, 128);
  } catch (e) { return null; }
}
function v361Grain(g, seed, n, a) {
  var rn = v361Rng(seed);
  for (var i = 0; i < n; i++) {
    g.fillStyle = rn() < 0.5 ? 'rgba(62,50,38,' + a + ')' : 'rgba(255,252,244,' + a + ')';
    g.fillRect(rn() * 128, rn() * 128, 1.4, 1.4);
  }
}
/* 墙面岁月感：砖缝 + 大面斑驳 + 雨水渍，塑料平色再退一档 */
function v361Wall(g, bg, brick, seed) {
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  var rn = v361Rng(seed), y, x, i;
  for (i = 0; i < 14; i++) { /* 大面色差斑驳 */
    g.fillStyle = rn() < 0.5 ? 'rgba(122,102,78,.07)' : 'rgba(255,250,238,.08)';
    g.fillRect(rn() * 104, rn() * 104, 14 + rn() * 26, 10 + rn() * 20);
  }
  g.fillStyle = brick;
  for (y = 3; y < 128; y += 4) g.fillRect(0, y, 128, 0.7);
  for (y = 0; y < 128; y += 8) for (x = (y % 16 ? 6 : 0); x < 128; x += 12) g.fillRect(x, y, 0.7, 4);
  for (i = 0; i < 9; i++) { /* 雨水渍 */
    g.fillStyle = 'rgba(88,76,60,' + (0.05 + rn() * 0.08).toFixed(3) + ')';
    g.fillRect(rn() * 124, rn() * 60, 2 + rn() * 3, 34 + rn() * 60);
  }
  v361Grain(g, seed + 300, 520, 0.075);
}
/* 底层勒脚 + 顶层女儿墙压边：楼体落地有根、收头有沿 */
function v361Trim(g, plinth, parapet) {
  g.fillStyle = parapet; g.fillRect(0, 0, 128, 3.4);
  g.fillStyle = 'rgba(70,60,46,.55)'; g.fillRect(0, 3.4, 128, 1.4);
  g.fillStyle = plinth; g.fillRect(0, 119, 128, 9);
  g.fillStyle = 'rgba(255,251,240,.5)'; g.fillRect(0, 119, 128, 1.2);
  g.fillStyle = 'rgba(52,44,34,.5)';
  for (var x = 0; x < 128; x += 16) g.fillRect(x, 119, 0.9, 9);
}
var V361_WIN = ['#31435A', '#44576B', '#596F84', '#2A3C50'];
function v361Window(g, rn, x, y, w, h, litRate) {
  var r = rn();
  g.fillStyle = '#F6F1E4'; g.fillRect(x - 0.8, y - 0.8, w + 1.6, h + 1.6); /* 窗框 */
  g.fillStyle = r < litRate ? '#FFDF9E' : V361_WIN[Math.floor(rn() * 4)];
  g.fillRect(x, y, w, h);
  if (rn() < 0.36) { /* 窗帘半拉 */
    g.fillStyle = rn() < 0.5 ? 'rgba(240,232,214,.88)' : 'rgba(198,214,226,.85)';
    g.fillRect(x, y, w * (0.3 + rn() * 0.4), h);
  }
  g.fillStyle = 'rgba(246,241,228,.75)'; g.fillRect(x + w / 2 - 0.4, y, 0.8, h); /* 中梃 */
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, w, 1.1); /* 玻璃上沿反光，克制 */
  g.fillStyle = 'rgba(70,58,44,.42)'; g.fillRect(x - 0.8, y + h + 0.8, w + 1.6, 1.1); /* 窗台投影 */
  if (rn() < 0.30) { /* 窗下水渍 */
    g.fillStyle = 'rgba(92,80,64,.16)';
    g.fillRect(x + 0.6, y + h + 1.9, w - 1.2, 3 + rn() * 4);
  }
}
/* 城中村/普通低层：密窗 + 砖墙 + 空调外机滴水痕 + 勒脚女儿墙 */
function v361Village(seed, step, acRate, bg, brick) {
  return v361Pat(function (g) {
    v361Wall(g, bg, brick, seed);
    var rn = v361Rng(seed + 17);
    for (var y = 5; y < 116; y += step) {
      g.fillStyle = 'rgba(120,104,82,.55)'; g.fillRect(0, y + step - 2.2, 128, 1.7);
      for (var x = 2; x < 124; x += step) {
        v361Window(g, rn, x, y, step - 4, step - 3.6, 0.09);
        if (rn() < acRate) {
          g.fillStyle = '#F4EFE2'; g.fillRect(x + 0.4, y + step - 3.8, 4.2, 2.6);
          g.fillStyle = '#9A8C72'; g.fillRect(x + 0.4, y + step - 1.8, 4.2, 0.7);
          g.fillStyle = 'rgba(70,58,44,.38)'; g.fillRect(x + 1.2, y + step - 1.1, 1.1, 3.4);
        }
      }
    }
    g.fillStyle = 'rgba(96,84,68,.5)'; g.fillRect(62, 0, 1.6, 128); /* 排水管 */
    v361Trim(g, '#8A7A62', '#E4DCC8');
  });
}
/* 住宅：阳台分化 + 阳台底板阴影 + 勒脚女儿墙 */
function v361Resi(seed, floorH, winW, bg, brick) {
  return v361Pat(function (g) {
    v361Wall(g, bg, brick, seed);
    var rn = v361Rng(seed + 23);
    for (var y = 4; y < 118; y += floorH) {
      g.fillStyle = 'rgba(255,251,240,.92)'; g.fillRect(0, y + floorH - 4.4, 128, 3.2); /* 阳台板 */
      g.fillStyle = 'rgba(84,72,56,.62)'; g.fillRect(0, y + floorH - 1.3, 128, 1.9); /* 板底阴影 */
      g.fillStyle = 'rgba(140,124,98,.45)'; g.fillRect(0, y, 128, 1.2); /* 层间混凝土带 */
      for (var x = 2; x < 122; x += winW + 7) {
        var sealed = rn() < 0.42;
        if (sealed) { /* 封阳台：灰蓝玻璃 + 竖框 + 底影 */
          g.fillStyle = rn() < 0.14 ? '#E8C98E' : '#64788B';
          g.fillRect(x, y + 2, winW + 3, floorH - 7);
          g.fillStyle = 'rgba(246,241,228,.85)';
          for (var bx = x; bx <= x + winW + 3; bx += 4.5) g.fillRect(bx, y + 2, 0.9, floorH - 7);
          g.fillRect(x, y + 2, winW + 3, 1);
          g.fillStyle = 'rgba(70,58,44,.35)'; g.fillRect(x, y + floorH - 5.6, winW + 3, 1);
        } else { /* 开敞阳台：推拉门 + 栏杆 + 晾晒 */
          v361Window(g, rn, x, y + 2, winW - 3, floorH - 8, 0.13);
          g.fillStyle = '#4E5A66';
          for (var rx = x - 1; rx < x + winW + 3; rx += 2.4) g.fillRect(rx, y + floorH - 10, 1, 5.6);
          g.fillRect(x - 1, y + floorH - 10.6, winW + 5, 1.1);
          if (rn() < 0.30) {
            g.fillStyle = ['#C96F5A', '#7FA3B8', '#E4D6B8', '#8FAE8B'][Math.floor(rn() * 4)];
            g.fillRect(x + 1 + rn() * 4, y + floorH - 10, 3.4, 4.2);
          }
        }
        if (rn() < 0.5) { g.fillStyle = '#F4EFE2'; g.fillRect(x + winW + 3.6, y + floorH - 8.6, 3.6, 3); }
      }
    }
    v361Trim(g, '#93836A', '#EAE2CE');
  });
}
/* 商业街：招牌霓虹边 + 雨棚 + 橱窗倒影与店内暖光 */
function v361Comm(seed, sign, awning, neon) {
  return v361Pat(function (g) {
    v361Wall(g, '#EFE6D4', 'rgba(150,130,102,.28)', seed);
    var rn = v361Rng(seed + 31);
    for (var y = 0; y < 128; y += 32) {
      g.fillStyle = sign; g.fillRect(0, y, 128, 9.5);
      g.fillStyle = neon; g.fillRect(0, y + 8.6, 128, 0.9); /* 招牌下沿霓虹边 */
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y + 9.5, 128, 1);
      for (var x = 4; x < 120; x += 12) {
        g.fillStyle = rn() < 0.55 ? '#FFF3D6' : '#FFE3A8';
        g.fillRect(x, y + 2.4, 5 + rn() * 4, 4.6);
      }
      for (var ax = 0; ax < 128; ax += 8) { /* 雨棚条纹 */
        g.fillStyle = (ax / 8) % 2 ? awning : '#F6EFE0';
        g.fillRect(ax, y + 10.5, 8, 3.2);
      }
      g.fillStyle = 'rgba(60,46,32,.42)'; g.fillRect(0, y + 13.7, 128, 1.2); /* 雨棚投影 */
      for (var sx = 2; sx < 124; sx += 16) {
        g.fillStyle = '#3A2E20'; g.fillRect(sx, y + 15, 13.4, 16.4); /* 门框 */
        g.fillStyle = rn() < 0.72 ? '#E9B96E' : '#52667A';
        g.fillRect(sx + 1, y + 16, 11.4, 14.4);
        g.fillStyle = 'rgba(255,244,214,.42)'; g.fillRect(sx + 2, y + 16, 3, 14.4); /* 橱窗倒影 */
        g.fillStyle = 'rgba(255,255,255,.20)'; g.fillRect(sx + 8.6, y + 16, 1.6, 14.4);
        g.fillStyle = 'rgba(58,46,32,.8)'; g.fillRect(sx + 6.4, y + 16, 0.9, 14.4);
        if (rn() < 0.4) { g.fillStyle = 'rgba(90,64,40,.55)'; g.fillRect(sx + 2, y + 24.6, 9, 4.6); }
      }
    }
  });
}
/* 酒店：石材分缝 + 檐口线 + 窗台投影 */
function v361Hotel(seed) {
  return v361Pat(function (g) {
    g.fillStyle = '#F0E4D0'; g.fillRect(0, 0, 128, 128);
    var rn = v361Rng(seed);
    for (var i = 0; i < 10; i++) {
      g.fillStyle = 'rgba(150,126,94,.07)';
      g.fillRect(rn() * 104, rn() * 104, 16 + rn() * 24, 10 + rn() * 16);
    }
    g.fillStyle = 'rgba(158,132,98,.5)';
    for (var y = 0; y < 128; y += 13) g.fillRect(0, y + 11.6, 128, 1.2);
    for (var x = 0; x < 128; x += 16) g.fillRect(x, 0, 0.9, 128);
    for (var fy = 4; fy < 116; fy += 13) for (var fx = 3; fx < 122; fx += 13) {
      v361Window(g, rn, fx, fy + 2, 7.4, 8.2, 0.17);
      g.fillStyle = '#FBF5E8'; g.fillRect(fx - 1, fy + 10.4, 9.4, 1.5);
    }
    g.fillStyle = '#E2D2B4'; g.fillRect(0, 0, 128, 4); /* 檐口 */
    g.fillStyle = 'rgba(110,92,66,.6)'; g.fillRect(0, 4, 128, 1.4);
    v361Trim(g, '#9A8464', '#E2D2B4');
    v361Grain(g, seed + 300, 300, 0.05);
  });
}
/* 写字楼去塑料感：石材竖柱侧影 + 实墙带 + 窗格深浅错落 */
function v361Office(seed, pane, pier, spandrel, tones) {
  return v361Pat(function (g) {
    g.fillStyle = spandrel; g.fillRect(0, 0, 128, 128);
    var rn = v361Rng(seed);
    for (var y = 0; y < 128; y += pane + 4) {
      g.fillStyle = spandrel; g.fillRect(0, y + pane, 128, 4); /* 层间实墙 */
      g.fillStyle = 'rgba(90,84,72,.48)'; g.fillRect(0, y + pane + 3.2, 128, 0.9);
      g.fillStyle = 'rgba(255,252,244,.35)'; g.fillRect(0, y + pane, 128, 0.8);
      for (var x = 5; x < 124; x += pane + 5) {
        var r = rn();
        g.fillStyle = r < 0.12 ? '#E3C491' : tones[Math.floor(rn() * 3)];
        g.fillRect(x, y + 0.8, pane, pane - 0.8);
        if (rn() < 0.30) { /* 百叶半开 */
          g.fillStyle = 'rgba(238,234,222,.82)';
          g.fillRect(x, y + 0.8, pane, (pane - 0.8) * (0.35 + rn() * 0.4));
          g.fillStyle = 'rgba(120,116,104,.5)';
          for (var ly = y + 2; ly < y + pane * 0.7; ly += 1.8) g.fillRect(x, ly, pane, 0.5);
        }
        g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x, y + 0.8, pane, 1);
        g.fillStyle = 'rgba(52,58,66,.30)'; g.fillRect(x, y + pane - 0.6, pane, 0.9); /* 窗下沿影 */
      }
    }
    g.fillStyle = pier; /* 石材竖柱压过窗格 */
    for (var px = 0; px <= 128; px += pane + 5) g.fillRect(px, 0, 5, 128);
    g.fillStyle = 'rgba(255,252,244,.45)'; /* 竖柱受光面 */
    for (var lx = 0; lx <= 128; lx += pane + 5) g.fillRect(lx, 0, 1.2, 128);
    g.fillStyle = 'rgba(84,76,62,.58)'; /* 竖柱侧影 */
    for (var sx2 = 0; sx2 <= 128; sx2 += pane + 5) g.fillRect(sx2 + 4, 0, 1, 128);
    v361Grain(g, seed + 300, 240, 0.045);
  });
}
/* 夜间：深暖灰墙面 + 阳台栏杆影 + 暖光夹冷色电视光 + 勒脚 */
function v361Night(seed) {
  return v361Pat(function (g) {
    g.fillStyle = '#5C6878'; g.fillRect(0, 0, 128, 128);
    var rn = v361Rng(seed);
    for (var i = 0; i < 10; i++) {
      g.fillStyle = 'rgba(34,44,60,.14)';
      g.fillRect(rn() * 104, rn() * 104, 16 + rn() * 24, 10 + rn() * 16);
    }
    for (var y = 4; y < 116; y += 13) {
      g.fillStyle = 'rgba(28,38,52,.58)'; g.fillRect(0, y + 10.6, 128, 1.7);
      for (var x = 3; x < 122; x += 13) {
        var r = rn();
        g.fillStyle = r < 0.34 ? '#FFC978' : r < 0.43 ? '#FFE2AA' :
          r < 0.50 ? '#A8C8E0' : '#243248';
        g.fillRect(x, y, 7.6, 8.6);
        if (r < 0.5 && rn() < 0.5) { g.fillStyle = 'rgba(120,80,40,.55)'; g.fillRect(x + 3.4, y, 0.9, 8.6); }
        g.fillStyle = 'rgba(22,32,46,.72)';
        for (var bx = x - 1; bx < x + 9; bx += 2.2) g.fillRect(bx, y + 7.6, 0.8, 3);
      }
    }
    g.fillStyle = '#46536A'; g.fillRect(0, 119, 128, 9);
    v361Grain(g, seed + 300, 180, 0.05);
  });
}
/* 屋顶：碎石面 + 女儿墙内影 + 设备基座与天窗 */
function v361Roof(seed) {
  return v361Pat(function (g) {
    g.fillStyle = '#EAE7DE'; g.fillRect(0, 0, 128, 128);
    var rn = v361Rng(seed), i, k;
    for (i = 0; i < 1000; i++) {
      g.fillStyle = rn() < 0.5 ? 'rgba(108,106,98,.36)' : 'rgba(255,255,250,.5)';
      g.fillRect(rn() * 128, rn() * 128, 1.3, 1.3);
    }
    for (i = 0; i < 8; i++) { /* 积水渍斑 */
      g.fillStyle = 'rgba(110,116,120,.13)';
      g.fillRect(rn() * 104, rn() * 104, 12 + rn() * 20, 8 + rn() * 14);
    }
    g.fillStyle = 'rgba(118,116,108,.55)';
    for (var x = 0; x <= 128; x += 32) g.fillRect(x, 0, 1.1, 128);
    for (var y = 0; y <= 128; y += 32) g.fillRect(0, y, 128, 1.1);
    for (k = 0; k < 4; k++) {
      var bx = 12 + rn() * 88, by = 12 + rn() * 88;
      g.fillStyle = 'rgba(88,94,102,.55)'; g.fillRect(bx + 1.6, by + 2, 13, 9); /* 基座投影 */
      g.fillStyle = 'rgba(146,156,164,.85)'; g.fillRect(bx, by, 13, 9);
      g.fillStyle = 'rgba(240,244,246,.5)'; g.fillRect(bx, by, 13, 1.4);
    }
    g.fillStyle = 'rgba(96,100,104,.5)'; /* 女儿墙内影 */
    g.fillRect(0, 0, 128, 3); g.fillRect(0, 125, 128, 3);
    g.fillRect(0, 0, 3, 128); g.fillRect(125, 0, 3, 128);
  });
}
/* 图案表：名字与城市图既有立面名一致，就地换内容 */
var V361_PATTERNS = {
  'winpat': function () { return v361Village(7, 10, 0.3, '#EEE6D6', 'rgba(150,130,102,.30)'); },
  'facade-village': function () { return v361Village(23, 9, 0.3, '#EDE1CC', 'rgba(158,128,96,.34)'); },
  'facade-village2': function () { return v361Village(29, 8, 0.48, '#E7DAC0', 'rgba(146,112,84,.38)'); },
  'facade-village3': function () { return v361Village(31, 10.5, 0.18, '#F1EADA', 'rgba(150,134,108,.26)'); },
  'facade-resi': function () { return v361Resi(41, 16, 10, '#EEE5D4', 'rgba(150,128,100,.28)'); },
  'facade-resi2': function () { return v361Resi(43, 14, 8, '#E7DCC6', 'rgba(142,116,88,.32)'); },
  'facade-resi3': function () { return v361Resi(47, 18, 12, '#F3EDDF', 'rgba(152,136,110,.24)'); },
  'facade-comm': function () { return v361Comm(53, '#D97E2B', '#B85A30', '#FFC978'); },
  'facade-comm2': function () { return v361Comm(59, '#C4503E', '#8E4A3A', '#FF9E8A'); },
  'facade-comm3': function () { return v361Comm(61, '#2E8A78', '#3E6E5E', '#8FE3D2'); },
  'facade-hotel': function () { return v361Hotel(67); },
  'facade-office': function () {
    return v361Office(83, 9, '#E6E0D2', '#CCC3AF', ['#869EB0', '#6A8398', '#506A80']);
  },
  'facade-office2': function () {
    return v361Office(89, 8, '#E0E2D8', '#C1C5B9', ['#88A49E', '#6A8A84', '#506E68']);
  },
  'facade-office3': function () {
    return v361Office(97, 11, '#EAE2D0', '#D3C9B1', ['#92A6BA', '#768CA0', '#5A7288']);
  },
  'winpatGlassDay': function () {
    return v361Office(83, 9, '#E6E0D2', '#CCC3AF', ['#869EB0', '#6A8398', '#506A80']);
  },
  'winpatGlassDusk': function () {
    return v361Office(83, 9, '#E6DAC0', '#CAB999', ['#C0A474', '#A2885E', '#806A4A']);
  },
  'winpatNight': function () { return v361Night(11); },
  'roof-v360': function () { return v361Roof(103); },
};
var V361_IMAGE_NAMES = Object.keys(V361_PATTERNS);

/* ---------- 街道细节：只改昼夜调色不覆盖的项 ---------- */
var V361_PAINT = [
  /* 裙房收边与招牌带更实，楼体落地感 */
  ['b3-podium', 'line-width', ['interpolate', ['linear'], ['zoom'], 13.8, 3.2, 15, 6.2, 16.5, 9.2]],
  ['b3-podium', 'line-opacity', 0.92],
  ['b3-sign', 'line-opacity', 0.62],
  /* 支路与轨道：宽度虚线分清主次 */
  ['roads-local', 'line-width', ['interpolate', ['linear'], ['zoom'], 14.2, 0.8, 15.5, 1.7, 16.5, 2.7]],
  ['roads-minor', 'line-opacity', 0.92],
  ['transit-rail', 'line-dasharray', [3.4, 2.2]],
  ['transit-casing', 'line-opacity', 0.94],
  /* 江名与公共场所名光晕加宽，明亮街景上读得清 */
  ['labels-water', 'text-halo-width', 1.5],
  ['labels-civic', 'text-halo-width', 1.6],
  /* 行人与车辆描边更实，落在街面不发飘 */
  ['peds', 'circle-stroke-width', 1.1],
  ['cars', 'circle-stroke-width', 1.4],
  ['bus-stops', 'circle-stroke-width', 1.4],
  ['street-sign', 'circle-stroke-color', 'rgba(90,66,30,0.65)'],
  ['street-sign', 'circle-stroke-width', 0.9],
];

function v361ApplyMap(map) {
  try {
    if (!map || !map.hasImage || !map.addImage) return false;
    V361_IMAGE_NAMES.forEach(function (name) {
      var img = V361_PATTERNS[name]();
      if (!img) return;
      try {
        if (map.hasImage(name)) { if (map.updateImage) map.updateImage(name, img); }
        else map.addImage(name, img);
      } catch (e) {}
    });
    if (!map.getLayer || !map.setPaintProperty) return false;
    V361_PAINT.forEach(function (row) {
      try { if (map.getLayer(row[0])) map.setPaintProperty(row[0], row[1], row[2]); } catch (e) {}
    });
    return !!(map.getLayer('b3-podium') && map.getLayer('labels-water'));
  } catch (e) { return false; }
}
var _v361Map = null, _v361PaintDone = false, _v361Watching = false;
function v361Tick() {
  try {
    var cr = (typeof CITYREAL !== 'undefined') ? CITYREAL :
      (typeof window !== 'undefined' ? window.CITYREAL : null);
    var map = cr && cr._map ? cr._map() : null;
    if (!map) { _v361Map = null; _v361PaintDone = false; return false; }
    var fresh = map !== _v361Map;
    /* 切城重建样式会丢图案：图案不在了就重落，不靠猜时机 */
    var lost = map.hasImage && !map.hasImage('facade-resi');
    if (fresh || lost || !_v361PaintDone) {
      _v361Map = map;
      _v361PaintDone = v361ApplyMap(map);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function v361Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v361-style');
    if (old) { old.textContent = V361_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v361-style';
      el.textContent = V361_CSS;
      document.head.appendChild(el);
    }
    v361Tick();
    if (!_v361Watching && typeof setInterval === 'function') {
      _v361Watching = true;
      setInterval(v361Tick, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v361Install();
/* ================= 界面逐页深优与地图材质结束 v3.61 ================= */
