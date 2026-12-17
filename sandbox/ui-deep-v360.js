/* ================= 地图纵深第二步 v3.60（sandbox/ui-deep-v360.js） =================
 * 在 v3.59（倾斜视角 + 分类型立面 + 深玻璃面板）之上再走一步，
 * 按用户参考图（明亮写实城市倾斜全屏作底、深色半透明玻璃面板
 * 浮于城市之上、金蓝点缀，功能按钮不照搬、不贴图冒充）与批评
 * （地图像美化的导航图，要真实纵深城市，保留广州河流/道路/密度/
 * 商业区，自然光照、建筑细节、绿化与高低层次）：
 * 一、建筑去玻璃感：城中村/普通低层换混凝土与砖墙面（砖缝、
 *     窗框、窗帘、空调外机、排水管水渍），住宅阳台窗型再分化
 *     （封阳台玻璃、栏杆、推拉门、晾晒小件、空调位），商业底商
 *     招牌带+雨棚+店内暖光，酒店石材分缝，写字楼收起整面镜面
 *     幕墙、改石材竖柱+层间实墙带+灰蓝窗格（部分百叶半开）；
 *     屋顶加碎石面层与分缝，夜间亮窗带阳台栏杆影与冷暖两色。
 *     立面图案就地换内容，昼/昏/夜三态切换仍用同一批图案，
 *     不与昼夜调色打架；每类仍是三个变体防重复感。
 * 二、街道与绿化：人行道铺装分缝、斑马线加宽做旧、车道虚线、
 *     绿化带分段护栏感、路灯灯头与辉光、行道树冠加大加描边、
 *     公园草地与江面加细碎纹理、路名地名光晕加宽保可读。
 *     只改昼夜调色不覆盖的属性（宽度/虚线/描边/纹理/不透明度），
 *     颜色仍归昼夜调色管，白天明亮、入夜转深不冲突。
 * 三、深玻璃与明亮城市统一：面板略透、模糊加深，城市透过面板
 *     边缘透出；地图画布自然提亮（不再过饱和），中央留一层
 *     极淡的阳光与远景空气感，门店图钉与地名签同玻璃语言。
 * 纯视觉层：不改经营数值、不落存档键、开局零变化、不新增文案，
 * 按钮最小 44px、焦点金圈、减少动态尊重。地图未开或图案画布
 * 不可用时静默跳过，样式照常生效。 */
var V360_CSS = [
  /* ========== 一、明亮城市底：自然光、空气感、纵深 ========== */
  /* 地图画布在 #crMap 下（v3.59 的 #center canvas 打偏了，这里纠正）：
     饱和克制、对比略升，混凝土与砖色不被滤成糖果色 */
  '#crMap canvas{filter:saturate(1.16) contrast(1.06) brightness(1.04)}',
  '#crStage{background:linear-gradient(180deg,#BFE0F2 0%,#DCEBF2 42%,#E9E2CC 100%)}',
  /* 中央一层极淡阳光罩 + 四周轻压暗，楼群前后拉开层次；
     不挡点击，商圈签/工具条/商圈卡压在其上 */
  '#center::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;' +
    'background:radial-gradient(1100px 560px at 78% -12%,rgba(255,216,150,.20),transparent 58%),' +
    'linear-gradient(180deg,rgba(190,224,248,.10) 0%,transparent 30%,transparent 72%,rgba(10,26,44,.14) 100%),' +
    'radial-gradient(120% 105% at 50% 46%,transparent 64%,rgba(8,22,40,.16) 100%)}',
  '#districts,#mapTools,#tradeCard{z-index:3}',
  '#districts button,#mapTools button{min-height:44px}',

  /* ========== 二、深玻璃面板与明亮城市统一：略透、透出城市 ========== */
  '.glass,#rail,#cityPanel,#bottom .bcard{' +
    'background:radial-gradient(720px 300px at 88% -20%,rgba(245,200,107,.15),transparent 55%),' +
    'radial-gradient(640px 420px at -10% 115%,rgba(83,183,245,.17),transparent 55%),' +
    'linear-gradient(165deg,rgba(18,36,60,.84),rgba(10,22,40,.82) 55%,rgba(8,17,32,.87))!important;' +
    'backdrop-filter:blur(18px) saturate(1.30);-webkit-backdrop-filter:blur(18px) saturate(1.30);' +
    'border-top:1px solid rgba(245,200,107,.42)!important;border-radius:18px!important;' +
    'box-shadow:0 20px 48px rgba(2,8,18,.46),0 0 0 1px rgba(125,195,255,.10),' +
    'inset 0 1px 0 rgba(255,255,255,.18),inset 0 -18px 34px rgba(83,183,245,.06)}',
  '#top{backdrop-filter:blur(18px) saturate(1.30);-webkit-backdrop-filter:blur(18px) saturate(1.30)}',
  '#ticker{backdrop-filter:blur(18px) saturate(1.30);-webkit-backdrop-filter:blur(18px) saturate(1.30)}',
  '#sheet{border-radius:20px!important;' +
    'backdrop-filter:blur(20px) saturate(1.32);-webkit-backdrop-filter:blur(20px) saturate(1.32)}',

  /* ========== 三、地图图钉与地名签：同玻璃语言、落在街景里 ========== */
  '.cr-pin{filter:drop-shadow(0 4px 6px rgba(6,18,34,.45))}',
  '.cr-pin .dot{box-shadow:0 0 0 3px rgba(245,200,107,.38),0 6px 14px rgba(6,18,34,.55),' +
    'inset 0 1px 0 rgba(255,255,255,.55)}',
  '.cr-pin .lb{background:linear-gradient(165deg,rgba(18,36,60,.92),rgba(9,19,36,.90));' +
    'border:1px solid rgba(245,200,107,.60);border-radius:8px;padding:2px 8px;' +
    'box-shadow:0 8px 20px rgba(2,8,18,.45);backdrop-filter:blur(8px) saturate(1.25)}',
  '.cr-place{background:linear-gradient(165deg,rgba(18,36,60,.66),rgba(9,19,36,.62));' +
    'border:1px solid rgba(125,195,255,.34);color:#EAF3FC;border-radius:999px;padding:2px 9px;' +
    'box-shadow:0 6px 16px rgba(2,8,18,.34);backdrop-filter:blur(7px) saturate(1.2)}',
  '.cr-poi{border:1px solid rgba(255,255,255,.50);border-radius:999px;' +
    'box-shadow:0 4px 12px rgba(6,18,34,.38),inset 0 1px 0 rgba(255,255,255,.45)}',
  '.cr-nat .nl{background:linear-gradient(165deg,rgba(18,36,60,.90),rgba(9,19,36,.88));' +
    'border:1px solid rgba(245,200,107,.55);border-radius:8px;' +
    'box-shadow:0 8px 20px rgba(2,8,18,.42);backdrop-filter:blur(8px) saturate(1.25)}',
  '.cr-station .nm{box-shadow:0 4px 12px rgba(6,18,34,.36)}',

  /* ========== 四、全屏城市图外框：深玻璃同语言、按钮够得着 ========== */
  '#crBar{background:linear-gradient(180deg,rgba(16,34,58,.94),rgba(9,19,36,.92));' +
    'border-bottom:1px solid rgba(245,200,107,.42);' +
    'backdrop-filter:blur(16px) saturate(1.3);-webkit-backdrop-filter:blur(16px) saturate(1.3)}',
  '#crBar button{min-height:44px;padding:9px 16px;border-radius:11px}',
  '#crLayers,#crDistSw{background:rgba(10,22,40,.88);' +
    'backdrop-filter:blur(14px) saturate(1.25);-webkit-backdrop-filter:blur(14px) saturate(1.25)}',
  '.crchip{min-height:44px;padding:9px 16px;border-radius:999px;' +
    'background:rgba(125,195,255,.10);color:#C9DDF2;border:1px solid rgba(125,195,255,.34);' +
    'transition:transform .16s ease,border-color .16s ease,color .16s ease}',
  '.crchip:hover{transform:translateY(-1px);color:#FFD98A;border-color:rgba(245,200,107,.70)}',
  '.crchip.on{background:linear-gradient(160deg,#FFD98A,#F5A83D);color:#3A2703;' +
    'border-color:#FFE9BC;font-weight:900;box-shadow:0 8px 22px rgba(245,168,61,.42)}',
  '#crCitySw button,#crDistSw button{min-height:44px;padding:9px 16px}',
  '#crSheet{background:radial-gradient(640px 280px at 88% -20%,rgba(245,200,107,.16),transparent 55%),' +
    'linear-gradient(165deg,rgba(18,36,60,.92),rgba(9,19,36,.92));' +
    'border:1px solid rgba(245,200,107,.52);border-top:2px solid rgba(245,200,107,.80);' +
    'border-radius:16px;backdrop-filter:blur(16px) saturate(1.3);' +
    '-webkit-backdrop-filter:blur(16px) saturate(1.3);' +
    'box-shadow:0 22px 52px rgba(2,8,18,.56),inset 0 1px 0 rgba(255,255,255,.15)}',
  '#crSheet .cr-btn{min-height:44px;padding:9px 16px;border-radius:11px}',
  '#crSheet .x{min-width:44px;min-height:44px;border-radius:11px}',
  '.cr-hibtn{min-height:44px;padding:9px 18px}',
  '.cr-refchip{min-height:44px;display:inline-flex;align-items:center;padding:6px 14px}',
  '#crLoad{background:radial-gradient(900px 560px at 78% -10%,rgba(255,214,150,.30),transparent 58%),' +
    'linear-gradient(180deg,#9CC8E8 0%,#CDE7F5 48%,#E8E4CE 100%)}',
  '.cr-load-card{background:linear-gradient(165deg,rgba(18,36,60,.90),rgba(9,19,36,.88));' +
    'border:1px solid rgba(245,200,107,.52);border-radius:16px;padding:26px 28px;' +
    'box-shadow:0 24px 56px rgba(2,8,18,.50),inset 0 1px 0 rgba(255,255,255,.16);' +
    'backdrop-filter:blur(16px) saturate(1.3)}',

  /* ========== 五、焦点金圈 / 减少动态 ========== */
  'button:focus-visible,a:focus-visible,[tabindex]:focus-visible{' +
    'outline:2px solid #F5C86B!important;outline-offset:2px;' +
    'box-shadow:0 0 0 5px rgba(245,200,107,.30),0 10px 24px rgba(2,8,18,.40)}',
  '@media (prefers-reduced-motion: reduce){' +
    '.crchip,#districts button,#mapTools button{transition:none!important;transform:none!important}}',
].join('\n');

/* ---------- 立面图案：就地换内容，昼/昏/夜切换不丢 ---------- */
function v360Rng(seed) {
  var sd = seed % 2147483647; if (sd <= 0) sd += 2147483646;
  return function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
}
function v360Pat(draw) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext && c.getContext('2d');
    if (!g || !g.getImageData) return null;
    draw(g);
    return g.getImageData(0, 0, 128, 128);
  } catch (e) { return null; }
}
function v360Grain(g, seed, n, a) {
  var rn = v360Rng(seed);
  for (var i = 0; i < n; i++) {
    g.fillStyle = rn() < 0.5 ? 'rgba(62,50,38,' + a + ')' : 'rgba(255,252,244,' + a + ')';
    g.fillRect(rn() * 128, rn() * 128, 1.4, 1.4);
  }
}
/* 混凝土/砖墙面：砖缝横纹 + 竖向错缝，水渍从窗下拖下 */
function v360Wall(g, bg, brick, seed) {
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  var rn = v360Rng(seed), y, x;
  g.fillStyle = brick;
  for (y = 3; y < 128; y += 4) g.fillRect(0, y, 128, 0.7);
  for (y = 0; y < 128; y += 8) for (x = (y % 16 ? 6 : 0); x < 128; x += 12) g.fillRect(x, y, 0.7, 4);
  for (var i = 0; i < 7; i++) { /* 雨水渍 */
    g.fillStyle = 'rgba(88,76,60,' + (0.05 + rn() * 0.07).toFixed(3) + ')';
    g.fillRect(rn() * 124, rn() * 60, 2 + rn() * 3, 34 + rn() * 60);
  }
  v360Grain(g, seed + 300, 420, 0.07);
}
var V360_WIN = ['#33455A', '#46586C', '#5B7186', '#2C3E52'];
function v360Window(g, rn, x, y, w, h, litRate) {
  var r = rn();
  g.fillStyle = '#F6F1E4'; g.fillRect(x - 0.8, y - 0.8, w + 1.6, h + 1.6); /* 窗框 */
  g.fillStyle = r < litRate ? '#FFDF9E' : V360_WIN[Math.floor(rn() * 4)];
  g.fillRect(x, y, w, h);
  if (rn() < 0.34) { /* 窗帘半拉 */
    g.fillStyle = rn() < 0.5 ? 'rgba(240,232,214,.88)' : 'rgba(198,214,226,.85)';
    g.fillRect(x, y, w * (0.3 + rn() * 0.4), h);
  }
  g.fillStyle = 'rgba(246,241,228,.75)'; g.fillRect(x + w / 2 - 0.4, y, 0.8, h); /* 中梃 */
  g.fillStyle = 'rgba(255,255,255,.20)'; g.fillRect(x, y, w, 1.1); /* 玻璃上沿反光，克制 */
}
/* 城中村/普通低层：密窗 + 砖墙 + 空调外机 + 楼层分缝 */
function v360Village(seed, step, acRate, bg, brick) {
  return v360Pat(function (g) {
    v360Wall(g, bg, brick, seed);
    var rn = v360Rng(seed + 17);
    for (var y = 2; y < 124; y += step) {
      g.fillStyle = 'rgba(120,104,82,.55)'; g.fillRect(0, y + step - 2.2, 128, 1.7);
      for (var x = 2; x < 124; x += step) {
        v360Window(g, rn, x, y, step - 4, step - 3.6, 0.09);
        if (rn() < acRate) {
          g.fillStyle = '#F4EFE2'; g.fillRect(x + 0.4, y + step - 3.8, 4.2, 2.6);
          g.fillStyle = '#9A8C72'; g.fillRect(x + 0.4, y + step - 1.8, 4.2, 0.7);
          g.fillStyle = 'rgba(70,58,44,.35)'; g.fillRect(x + 0.4, y + step - 1.1, 4.2, 0.6);
        }
      }
    }
    g.fillStyle = 'rgba(96,84,68,.5)'; g.fillRect(62, 0, 1.6, 128); /* 排水管 */
  });
}
/* 住宅：阳台横带再分化——封阳台/栏杆/推拉门/晾晒/空调位 */
function v360Resi(seed, floorH, winW, bg, brick) {
  return v360Pat(function (g) {
    v360Wall(g, bg, brick, seed);
    var rn = v360Rng(seed + 23);
    for (var y = 0; y < 128; y += floorH) {
      g.fillStyle = 'rgba(255,251,240,.92)'; g.fillRect(0, y + floorH - 4.4, 128, 3.2); /* 阳台板 */
      g.fillStyle = 'rgba(104,90,70,.65)'; g.fillRect(0, y + floorH - 1.3, 128, 1.5);
      g.fillStyle = 'rgba(140,124,98,.45)'; g.fillRect(0, y, 128, 1.2); /* 层间混凝土带 */
      for (var x = 2; x < 122; x += winW + 7) {
        var sealed = rn() < 0.42;
        if (sealed) { /* 封阳台：整面灰蓝玻璃 + 竖框 */
          g.fillStyle = rn() < 0.14 ? '#E8C98E' : '#66798C';
          g.fillRect(x, y + 2, winW + 3, floorH - 7);
          g.fillStyle = 'rgba(246,241,228,.85)';
          for (var bx = x; bx <= x + winW + 3; bx += 4.5) g.fillRect(bx, y + 2, 0.9, floorH - 7);
          g.fillRect(x, y + 2, winW + 3, 1);
        } else { /* 开敞阳台：推拉门 + 栏杆 + 侧窗 */
          v360Window(g, rn, x, y + 2, winW - 3, floorH - 8, 0.13);
          g.fillStyle = '#4E5A66';
          for (var rx = x - 1; rx < x + winW + 3; rx += 2.4) g.fillRect(rx, y + floorH - 10, 1, 5.6);
          g.fillRect(x - 1, y + floorH - 10.6, winW + 5, 1.1);
          if (rn() < 0.30) { /* 晾晒小件，生活气 */
            g.fillStyle = ['#C96F5A', '#7FA3B8', '#E4D6B8', '#8FAE8B'][Math.floor(rn() * 4)];
            g.fillRect(x + 1 + rn() * 4, y + floorH - 10, 3.4, 4.2);
          }
        }
        if (rn() < 0.5) { g.fillStyle = '#F4EFE2'; g.fillRect(x + winW + 3.6, y + floorH - 8.6, 3.6, 3); }
      }
    }
  });
}
/* 商业街：招牌带 + 雨棚条纹 + 底商大玻璃透出店内暖光 */
function v360Comm(seed, sign, awning) {
  return v360Pat(function (g) {
    v360Wall(g, '#EFE6D4', 'rgba(150,130,102,.28)', seed);
    var rn = v360Rng(seed + 31);
    for (var y = 0; y < 128; y += 32) {
      g.fillStyle = sign; g.fillRect(0, y, 128, 9.5);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y + 8.2, 128, 1.3);
      for (var x = 4; x < 120; x += 12) { /* 招牌字块，大小错落 */
        g.fillStyle = rn() < 0.55 ? '#FFF3D6' : '#FFE3A8';
        g.fillRect(x, y + 2.4, 5 + rn() * 4, 4.6);
      }
      for (var ax = 0; ax < 128; ax += 8) { /* 雨棚条纹 */
        g.fillStyle = (ax / 8) % 2 ? awning : '#F6EFE0';
        g.fillRect(ax, y + 9.5, 8, 3.4);
      }
      g.fillStyle = 'rgba(60,46,32,.4)'; g.fillRect(0, y + 12.9, 128, 1.1);
      for (var sx = 2; sx < 124; sx += 16) {
        g.fillStyle = '#3A2E20'; g.fillRect(sx, y + 14, 13.4, 17.4); /* 门框 */
        g.fillStyle = rn() < 0.72 ? '#E9B96E' : '#54687C'; /* 店内暖光或冷玻璃 */
        g.fillRect(sx + 1, y + 15, 11.4, 15.4);
        g.fillStyle = 'rgba(255,244,214,.5)'; g.fillRect(sx + 2, y + 16, 3.4, 13);
        g.fillStyle = 'rgba(58,46,32,.8)'; g.fillRect(sx + 6.4, y + 15, 0.9, 15.4);
        if (rn() < 0.4) { g.fillStyle = 'rgba(90,64,40,.55)'; g.fillRect(sx + 2, y + 24, 9, 5); } /* 柜台影 */
      }
    }
  });
}
/* 酒店：石材分缝 + 整齐窗格 + 窗帘分开 + 窗台线 */
function v360Hotel(seed) {
  return v360Pat(function (g) {
    g.fillStyle = '#F0E4D0'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(158,132,98,.5)';
    for (var y = 0; y < 128; y += 13) g.fillRect(0, y + 11.6, 128, 1.2);
    for (var x = 0; x < 128; x += 16) g.fillRect(x, 0, 0.9, 128);
    var rn = v360Rng(seed);
    for (var fy = 0; fy < 128; fy += 13) for (var fx = 3; fx < 122; fx += 13) {
      v360Window(g, rn, fx, fy + 2, 7.4, 8.2, 0.17);
      g.fillStyle = '#FBF5E8'; g.fillRect(fx - 1, fy + 10.4, 9.4, 1.5);
    }
    v360Grain(g, seed + 300, 260, 0.05);
  });
}
/* 写字楼去玻璃感：石材竖柱 + 层间实墙带 + 灰蓝窗格（百叶半开） */
function v360Office(seed, pane, pier, spandrel, tones) {
  return v360Pat(function (g) {
    g.fillStyle = spandrel; g.fillRect(0, 0, 128, 128);
    var rn = v360Rng(seed);
    for (var y = 0; y < 128; y += pane + 4) {
      g.fillStyle = spandrel; g.fillRect(0, y + pane, 128, 4); /* 层间实墙 */
      g.fillStyle = 'rgba(90,84,72,.45)'; g.fillRect(0, y + pane + 3.2, 128, 0.9);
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
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y + 0.8, pane, 1);
      }
    }
    g.fillStyle = pier; /* 石材竖柱压过窗格，楼体先读作实体 */
    for (var px = 0; px <= 128; px += pane + 5) g.fillRect(px, 0, 5, 128);
    g.fillStyle = 'rgba(96,88,74,.5)';
    for (var sx2 = 0; sx2 <= 128; sx2 += pane + 5) g.fillRect(sx2 + 4.2, 0, 0.8, 128);
    v360Grain(g, seed + 300, 200, 0.045);
  });
}
/* 夜间：深暖灰墙面 + 阳台栏杆影 + 暖光窗夹冷色电视光 */
function v360Night(seed) {
  return v360Pat(function (g) {
    g.fillStyle = '#5E6B7C'; g.fillRect(0, 0, 128, 128);
    var rn = v360Rng(seed);
    for (var y = 2; y < 124; y += 13) {
      g.fillStyle = 'rgba(30,40,54,.55)'; g.fillRect(0, y + 10.6, 128, 1.6); /* 阳台板影 */
      for (var x = 3; x < 122; x += 13) {
        var r = rn();
        g.fillStyle = r < 0.34 ? '#FFC978' : r < 0.43 ? '#FFE2AA' :
          r < 0.50 ? '#A8C8E0' : '#26344A';
        g.fillRect(x, y, 7.6, 8.6);
        if (r < 0.5 && rn() < 0.5) { g.fillStyle = 'rgba(120,80,40,.55)'; g.fillRect(x + 3.4, y, 0.9, 8.6); }
        g.fillStyle = 'rgba(24,34,48,.7)';
        for (var bx = x - 1; bx < x + 9; bx += 2.2) g.fillRect(bx, y + 7.6, 0.8, 3);
      }
    }
    v360Grain(g, seed + 300, 160, 0.05);
  });
}
/* 屋顶碎石面：细砂砾 + 分缝 + 偶见天窗/设备基座 */
function v360Roof(seed) {
  return v360Pat(function (g) {
    g.fillStyle = '#EDEAE2'; g.fillRect(0, 0, 128, 128);
    var rn = v360Rng(seed);
    for (var i = 0; i < 900; i++) {
      g.fillStyle = rn() < 0.5 ? 'rgba(110,108,100,.35)' : 'rgba(255,255,250,.5)';
      g.fillRect(rn() * 128, rn() * 128, 1.3, 1.3);
    }
    g.fillStyle = 'rgba(120,118,110,.55)';
    for (var x = 0; x <= 128; x += 32) g.fillRect(x, 0, 1.1, 128);
    for (var y = 0; y <= 128; y += 32) g.fillRect(0, y, 128, 1.1);
    for (var k = 0; k < 3; k++) {
      g.fillStyle = 'rgba(140,150,158,.75)';
      g.fillRect(10 + rn() * 96, 10 + rn() * 96, 12 + rn() * 10, 8 + rn() * 7);
      g.fillStyle = 'rgba(90,96,104,.6)';
      g.fillRect(10 + rn() * 96, 10 + rn() * 96, 6, 4);
    }
  });
}
/* 草地细碎纹：近白底乘公园绿，只加明暗斑驳不改色相 */
function v360Grass(seed) {
  return v360Pat(function (g) {
    g.fillStyle = '#F2F4EC'; g.fillRect(0, 0, 128, 128);
    var rn = v360Rng(seed);
    for (var i = 0; i < 1100; i++) {
      g.fillStyle = rn() < 0.55 ? 'rgba(96,124,84,.34)' : 'rgba(255,255,246,.42)';
      g.fillRect(rn() * 128, rn() * 128, 1.6, 2.4);
    }
    for (var k = 0; k < 9; k++) { /* 树影团 */
      g.fillStyle = 'rgba(70,98,62,.16)';
      g.fillRect(rn() * 112, rn() * 112, 10 + rn() * 14, 8 + rn() * 10);
    }
  });
}
/* 江面细纹：近白底乘江水色，横向碎光 */
function v360Water(seed) {
  return v360Pat(function (g) {
    g.fillStyle = '#F0F4F6'; g.fillRect(0, 0, 128, 128);
    var rn = v360Rng(seed);
    for (var i = 0; i < 150; i++) {
      g.fillStyle = rn() < 0.6 ? 'rgba(120,160,190,.30)' : 'rgba(255,255,255,.55)';
      g.fillRect(rn() * 118, rn() * 128, 5 + rn() * 11, 1.1);
    }
  });
}
/* 图案表：名字与城市图既有立面名一致，就地换内容；
   屋顶/草地/江面为新增纹理名，只作纯视觉。 */
var V360_PATTERNS = {
  'winpat': function () { return v360Village(7, 10, 0.3, '#F0E8D8', 'rgba(150,130,102,.30)'); },
  'facade-village': function () { return v360Village(23, 9, 0.3, '#EFE3CE', 'rgba(158,128,96,.34)'); },
  'facade-village2': function () { return v360Village(29, 8, 0.48, '#E9DCC2', 'rgba(146,112,84,.38)'); },
  'facade-village3': function () { return v360Village(31, 10.5, 0.18, '#F3ECDC', 'rgba(150,134,108,.26)'); },
  'facade-resi': function () { return v360Resi(41, 16, 10, '#F0E7D6', 'rgba(150,128,100,.28)'); },
  'facade-resi2': function () { return v360Resi(43, 14, 8, '#E9DEC8', 'rgba(142,116,88,.32)'); },
  'facade-resi3': function () { return v360Resi(47, 18, 12, '#F5EFE1', 'rgba(152,136,110,.24)'); },
  'facade-comm': function () { return v360Comm(53, '#D97E2B', '#B85A30'); },
  'facade-comm2': function () { return v360Comm(59, '#C4503E', '#8E4A3A'); },
  'facade-comm3': function () { return v360Comm(61, '#2E8A78', '#3E6E5E'); },
  'facade-hotel': function () { return v360Hotel(67); },
  'facade-office': function () {
    return v360Office(83, 9, '#E8E2D4', '#CFC6B2', ['#8AA2B4', '#6E879C', '#546E84']);
  },
  'facade-office2': function () {
    return v360Office(89, 8, '#E2E4DA', '#C4C8BC', ['#8CA8A2', '#6E8E88', '#54746E']);
  },
  'facade-office3': function () {
    return v360Office(97, 11, '#ECE4D2', '#D6CCB4', ['#96AABE', '#7A90A4', '#5E768C']);
  },
  'winpatGlassDay': function () {
    return v360Office(83, 9, '#E8E2D4', '#CFC6B2', ['#8AA2B4', '#6E879C', '#546E84']);
  },
  'winpatGlassDusk': function () {
    return v360Office(83, 9, '#E8DCC2', '#CDBB9C', ['#C4A878', '#A68C62', '#846E4E']);
  },
  'winpatNight': function () { return v360Night(11); },
  'roof-v360': function () { return v360Roof(103); },
  'grass-v360': function () { return v360Grass(107); },
  'water-v360': function () { return v360Water(109); },
};
var V360_IMAGE_NAMES = Object.keys(V360_PATTERNS);

/* ---------- 街道/绿化/屋顶属性：只改昼夜调色不覆盖的项 ---------- */
var V360_B3 = ['b3-base', 'b3-base2', 'b3-base3', 'b3-base-hi',
  'b3-resi', 'b3-resi2', 'b3-resi3', 'b3-comm', 'b3-comm2', 'b3-comm3',
  'b3-hotel', 'b3-office', 'b3-office2', 'b3-office3', 'b3-landmark'];
var V360_PAINT = [];
V360_B3.forEach(function (id) {
  V360_PAINT.push([id, 'fill-extrusion-opacity', 1]); /* 实体墙面，不透光不发飘 */
  V360_PAINT.push([id, 'fill-extrusion-vertical-gradient', true]);
});
V360_PAINT.push(
  ['b3-roof', 'fill-extrusion-pattern', 'roof-v360'],
  ['b3-roof', 'fill-extrusion-opacity', 0.98],
  ['b3-roof', 'fill-extrusion-vertical-gradient', true],
  ['b3-sign', 'line-width', ['interpolate', ['linear'], ['zoom'], 14, 2.2, 15.5, 3.6, 16.5, 5]],
  ['b3-podium', 'line-blur', 0.3],
  /* 绿化：树冠加大加描边，绿带分段读作绿篱护栏 */
  ['trees', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 13.2, 4.2, 14.4, 6.6, 15.5, 9, 16.5, 11]],
  ['trees', 'circle-stroke-color', 'rgba(30,52,24,0.72)'],
  ['trees', 'circle-stroke-width', 1.1],
  ['trees', 'circle-blur', 0.08],
  ['tree-canopy', 'fill-extrusion-vertical-gradient', true],
  ['green-belt', 'line-width', ['interpolate', ['linear'], ['zoom'], 13.4, 11, 15, 16.5, 16.5, 22.5]],
  ['green-belt', 'line-dasharray', [2.6, 0.5]],
  ['green-belt', 'line-blur', 0.35],
  /* 街道：人行道铺装分缝、斑马线加宽、车道虚线、路缘加深 */
  ['road-sidewalk', 'line-width', ['interpolate', ['linear'], ['zoom'], 13.6, 9, 15, 13, 16.5, 18]],
  ['road-sidewalk', 'line-opacity', 0.66],
  ['road-sidewalk', 'line-dasharray', [3.2, 0.22]],
  ['road-crossing', 'line-width', ['interpolate', ['linear'], ['zoom'], 14.6, 6.4, 15.5, 9.2, 16.5, 11.6]],
  ['road-crossing', 'line-color', '#F8F4E8'],
  ['road-crossing', 'line-dasharray', [0.42, 5.2]],
  ['road-crossing', 'line-blur', 0.25],
  ['road-lane', 'line-width', ['interpolate', ['linear'], ['zoom'], 13.8, 1.1, 15, 1.6, 16.5, 2.2]],
  ['road-lane', 'line-dasharray', [1.8, 1.6]],
  ['casing-highway', 'line-width', ['interpolate', ['linear'], ['zoom'], 11, 3, 12, 5.1, 13.5, 8.8, 15, 14.4, 16.5, 20.5]],
  ['casing-major', 'line-width', ['interpolate', ['linear'], ['zoom'], 11, 2.3, 12, 3.9, 13.5, 6.9, 15, 11.5, 16.5, 16.6]],
  ['casing-minor', 'line-opacity', 0.82],
  ['paths-green', 'line-width', ['interpolate', ['linear'], ['zoom'], 14.5, 1.6, 17, 3.8]],
  ['paths-green', 'line-opacity', 0.85],
  /* 路灯：灯头更实、辉光更柔（颜色与辉光透明度仍归昼夜调色） */
  ['street-lamp', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 13.4, 2.1, 15, 3, 16.5, 3.8]],
  ['street-lamp', 'circle-stroke-color', 'rgba(84,78,64,0.85)'],
  ['street-lamp', 'circle-stroke-width', 0.9],
  ['street-lamp-glow', 'circle-radius', ['interpolate', ['linear'], ['zoom'], 13.4, 6, 15, 10, 16.5, 14]],
  ['street-lamp-glow', 'circle-blur', 0.85],
  /* 地名路名光晕加宽，压在明亮街景上仍读得清 */
  ['labels-places', 'text-halo-width', 1.7],
  ['labels-places', 'text-halo-blur', 0.4],
  ['labels-roads', 'text-halo-width', 1.4],
  ['labels-roads', 'text-halo-blur', 0.3],
  ['labels-pois', 'text-halo-width', 1.2],
  ['labels-pois', 'text-halo-blur', 0.3]
);

/* 把图案与街道属性落到一张地图上；图层未建好时只落图案，
   返回街道属性是否已落全（哨兵图层存在才算）。 */
function v360ApplyMap(map) {
  try {
    if (!map || !map.hasImage || !map.addImage) return false;
    V360_IMAGE_NAMES.forEach(function (name) {
      var img = V360_PATTERNS[name]();
      if (!img) return;
      try {
        if (map.hasImage(name)) { if (map.updateImage) map.updateImage(name, img); }
        else map.addImage(name, img);
      } catch (e) {}
    });
    if (!map.getLayer || !map.setPaintProperty) return false;
    V360_PAINT.forEach(function (row) {
      try { if (map.getLayer(row[0])) map.setPaintProperty(row[0], row[1], row[2]); } catch (e) {}
    });
    return !!(map.getLayer('b3-roof') && map.getLayer('road-crossing'));
  } catch (e) { return false; }
}
var _v360Map = null, _v360PaintDone = false, _v360Watching = false;
function v360Tick() {
  try {
    var cr = (typeof CITYREAL !== 'undefined') ? CITYREAL :
      (typeof window !== 'undefined' ? window.CITYREAL : null);
    var map = cr && cr._map ? cr._map() : null;
    if (!map) { _v360Map = null; _v360PaintDone = false; return false; }
    var fresh = map !== _v360Map;
    /* 切城重建样式会丢图案：图案不在了就重落，不靠猜时机 */
    var lost = map.hasImage && !map.hasImage('facade-resi');
    if (fresh || lost || !_v360PaintDone) {
      _v360Map = map;
      _v360PaintDone = v360ApplyMap(map);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function v360Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v360-style');
    if (old) { old.textContent = V360_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v360-style';
      el.textContent = V360_CSS;
      document.head.appendChild(el);
    }
    v360Tick();
    if (!_v360Watching && typeof setInterval === 'function') {
      _v360Watching = true;
      setInterval(v360Tick, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v360Install();
/* ================= 地图纵深第二步结束 v3.60 ================= */
