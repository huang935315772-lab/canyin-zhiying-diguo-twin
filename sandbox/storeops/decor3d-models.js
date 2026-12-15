/* ================= 3D门店装修 · 家具建模（sandbox/storeops/decor3d-models.js 拼入，务必与源文件同步改） ================= */
// decor3d-models.js — 3D 门店装修程序化建模（建模组 + 美术组）
// 普通 script，非 module。契约：
//   Decor3DModels.build(THREE, catItem)   -> THREE.Group（原点在占地中心，地面 y=0，+z 为正面，1 格 = 1 米）
//   Decor3DModels.buildRoom(THREE, opts)  -> THREE.Group（原点在地面中心，x 向右，z 向前，入口在 +z 边；
//                                             opts.wallStyle/floorStyle 选墙面地面风格，不给是开局样子；
//                                             opts.signStyle 选门头招牌、opts.storeName 写店名）
// 时段氛围（v2.99）：发光材质挂 userData.d3Glow（neon/bulb/halo/pool/streak）
// 与原亮度 d3GlowBase，玻璃挂原色 d3GlassBase，装修界面按清晨/午市/黄昏/
// 夜宵调已有材质亮度与玻璃色调；午市倍率全 1，样子与从前一模一样。
// 家具库扩充（v3.00）：包间隔断、儿童游乐角、自助调料台、等位长椅、
// 明档玻璃柜、绿植墙六件新模型，沿用同一调色板与发光/玻璃记号，
// 占地与家具库 w/d 对齐，缩略图与摆放预览照常走通用路子。
// 橱窗陈列与外摆区（v3.03）：菜品/烘焙/绿植花艺三种橱窗与
// 外摆餐桌椅、遮阳伞、隔离花箱围栏六件新模型。橱窗玻璃挂
// 玻璃记号、柜内灯带与外摆串灯挂发光记号，时段氛围下随档
// 变化、夜宵最亮；占地与家具库 w/d 对齐，缩略图照常通用。
// 门头招牌定制（v3.02）：品牌发光字（开局样子）/原木雕刻字/
// 霓虹灯管字/金属立体字四种，店名现写在招牌上（离线程序画字，
// 不贴外部素材）；字面挂发光记号，亮度随招牌档次与时段氛围走，
// 夜宵最亮。无 canvas 时只留板面与边框灯管，房间照样建得出。
// 门店面积分档（v3.04）：房间按店面宽深建，小店/标准店/大店/
// 旗舰店的墙面装饰、吊灯排、临街面都随大小缩放，墨绿招牌、
// 原木、暖白与黄铜的品牌样子四档一致；地面嵌出后厨出品、
// 堂食、等位临街的分区界线，包间区有地面边框与顶梁，大店
// 与旗舰店门外多一片外摆木平台。分区细节都在地面与墙面上，
// 不挡老板自由摆家具。标准店 14×10 与从前同一副样子。
// 营业高峰细节层（v3.10）：buildStoreDetails(THREE, opts) 程序化摆出
// 桌面餐具摆台、菜单立牌、等位叫号屏、后厨蒸汽与灶火、玻璃幕墙外
// 街道行人车流剪影；落点与件数由装修界面按高峰读数给，这里再封
// 一次硬上限、预算只降不升。动画记号挂 userData.d3Detail
// （steam/flames/movers），界面按帧推进、减少动态时静止、关闭释放。
// 画风：写实拟真、高饱和明快、柔和光影、现代感；木地板 / 墨绿卡座 / 原木桌 / 玻璃幕墙 / 吊灯绿植。
// 全部程序化几何 + MeshStandardMaterial，离线无外部素材/字体：木纹、大理石、皮革、
// 织物、墙面与地板纹理都由离屏 canvas 现画并缓存画布（上限 8 张），每件模型从缓存
// 画布新建贴图，场景关闭时贴图与画布一并释放；无 canvas 时自动降级为纯色材质。
var Decor3DModels = (function () {
  'use strict';

  // ---------- 材质调色板（每件模型独立缓存，避免跨 THREE 实例串扰） ----------
  function palette(THREE) {
    var cache = Object.create(null);
    function mat(color, rough, metal, extra) {
      var key = color + '|' + rough + '|' + metal + '|' + (extra ? JSON.stringify(extra) : '');
      if (cache[key]) return cache[key];
      var opts = { color: color, roughness: rough == null ? 0.75 : rough, metalness: metal == null ? 0 : metal };
      if (extra) for (var k in extra) opts[k] = extra[k];
      var m = new THREE.MeshStandardMaterial(opts);
      cache[key] = m;
      return m;
    }
    // 玻璃单独走清漆面：透光、带高光反射，环境光在表面滑过去
    function glassMat(color, opacity) {
      if (THREE.MeshPhysicalMaterial) {
        return new THREE.MeshPhysicalMaterial({
          color: color, roughness: 0.06, metalness: 0, transparent: true,
          opacity: opacity, clearcoat: 1, clearcoatRoughness: 0.08,
          envMapIntensity: 1.6, depthWrite: false
        });
      }
      return mat(color, 0.08, 0.1, { transparent: true, opacity: opacity, depthWrite: false });
    }
    // 带程序纹理的材质：kind 见 TEX_RECIPES，w/h 为表面大致米数，决定纹理重复尺度。
    // 同一调色板内按 种类+颜色+重复 记忆；无 canvas 时降级纯色，不报错。
    function texMat(kind, color, wMeters, hMeters) {
      var recipe = Object.prototype.hasOwnProperty.call(TEX_RECIPES, kind)
        ? TEX_RECIPES[kind] : null;
      if (!recipe) return mat(color == null ? 0xf6efe3 : color, 0.8);
      var rep = textureRepeat(kind, wMeters, hMeters);
      var key = 'tex|' + kind + '|' + color + '|' + rep.x + '|' + rep.y;
      if (cache[key]) return cache[key];
      var canvas = textureCanvas(kind);
      if (!canvas || !THREE.CanvasTexture) {
        cache[key] = mat(color, recipe.roughness, 0, { envMapIntensity: recipe.envMapIntensity });
        return cache[key];
      }
      function layer(srgb) {
        var t = new THREE.CanvasTexture(canvas);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rep.x, rep.y);
        t.anisotropy = 4;
        if (srgb && THREE.SRGBColorSpace && 'colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }
      var opts = {
        color: color, map: layer(true), roughness: recipe.roughness, metalness: 0,
        envMapIntensity: recipe.envMapIntensity
      };
      if (recipe.bump > 0) { opts.bumpMap = layer(false); opts.bumpScale = recipe.bump; }
      var m;
      if (recipe.clearcoat > 0 && THREE.MeshPhysicalMaterial) {
        opts.clearcoat = recipe.clearcoat;
        opts.clearcoatRoughness = recipe.clearcoatRoughness;
        m = new THREE.MeshPhysicalMaterial(opts);
      } else {
        m = new THREE.MeshStandardMaterial(opts);
      }
      cache[key] = m;
      return m;
    }
    var P = {
      mat: mat,
      texMat: texMat,
      woodTop: function (w, d) { return texMat('wood', 0xe2b47c, w, d); },
      woodPanel: function (w, h) { return texMat('wood', 0xc79a63, w, h); },
      marbleTop: function (w, d) { return texMat('marble', 0xffffff, w, d); },
      leather: function (color, w, h) { return texMat('leather', color, w, h); },
      fabric: function (color, w, h) { return texMat('fabric', color, w, h); },
      wallTex: function (w, h) { return texMat('wall', 0xf7efdd, w, h); },
      wallStyleTex: function (plan, w, h) { return texMat(plan.kind, plan.color, w, h); },
      wood:      mat(0xcf9f63, 0.54, 0, { envMapIntensity: 0.55 }),   // 原木
      woodLight: mat(0xe8bc82, 0.5, 0, { envMapIntensity: 0.6 }),
      woodDark:  mat(0x8f5c33, 0.6),
      woodDeep:  mat(0x6b4226, 0.65),
      green:     mat(0x1e7350, 0.78),          // 墨绿卡座
      greenSoft: mat(0x2f9e68, 0.8),
      greenDeep: mat(0x155c3d, 0.8),
      cream:     mat(0xf8f1e4, 0.88),
      wallWarm:  mat(0xf5ecdb, 0.94),
      white:     mat(0xfdfbf7, 0.42, 0, { envMapIntensity: 0.7 }),
      stone:     mat(0xeee7db, 0.2, 0, { envMapIntensity: 0.95 }),    // 石材台面
      black:     mat(0x2b2f33, 0.45, 0.4),
      steel:     mat(0xc3ccd3, 0.22, 0.9, { envMapIntensity: 1.1 }),
      steelDark: mat(0x85919b, 0.32, 0.85, { envMapIntensity: 0.9 }),
      brass:     mat(0xd4ab52, 0.2, 0.95, { envMapIntensity: 1.2 }),
      copper:    mat(0xc47c4e, 0.26, 0.9, { envMapIntensity: 1.1 }),
      terra:     mat(0xc06a45, 0.85),
      mustard:   mat(0xe0a93e, 0.85),
      rust:      mat(0xc25e3a, 0.85),
      teal:      mat(0x2e8b8b, 0.8),
      navy:      mat(0x27435f, 0.85),
      soil:      mat(0x4a3826, 1),
      leaf1:     mat(0x3d8b4f, 0.9, 0, { flatShading: true }),
      leaf2:     mat(0x57a85e, 0.9, 0, { flatShading: true }),
      leaf3:     mat(0x2c6e3e, 0.9, 0, { flatShading: true }),
      leaf4:     mat(0x7cb668, 0.9, 0, { flatShading: true }),
      glass:     glassMat(0xa8d8ec, 0.24),
      glassWarm: glassMat(0xd4ecdf, 0.19),
      bulb:      mat(0xfff2d8, 0.4, 0, { emissive: 0xffc978, emissiveIntensity: 2.6 }),
      screen:    mat(0x12333a, 0.25, 0.2, { emissive: 0x1d7a86, emissiveIntensity: 0.85 }),
      neonPink:  mat(0xff7ab0, 0.4, 0, { emissive: 0xff4f9a, emissiveIntensity: 2.2 }),
      neonTeal:  mat(0x7ff0e0, 0.4, 0, { emissive: 0x2fd8c4, emissiveIntensity: 2.0 }),
      redLamp:   mat(0xff6a55, 0.4, 0, { emissive: 0xe83a22, emissiveIntensity: 1.4 }),
      amberLamp: mat(0xffc36b, 0.4, 0, { emissive: 0xf59a23, emissiveIntensity: 1.3 })
    };
    // 时段氛围记号：原亮度/原色记下，界面按时段倍率调、切回午市还原
    function tagGlow(m, kind, base) {
      if (m) { m.userData.d3Glow = kind; m.userData.d3GlowBase = base; }
    }
    tagGlow(P.bulb, 'bulb', 2.6);
    tagGlow(P.screen, 'bulb', 0.85);
    tagGlow(P.redLamp, 'bulb', 1.4);
    tagGlow(P.amberLamp, 'bulb', 1.3);
    tagGlow(P.neonPink, 'neon', 2.2);
    tagGlow(P.neonTeal, 'neon', 2.0);
    if (P.glass) P.glass.userData.d3GlassBase = 0xa8d8ec;
    if (P.glassWarm) P.glassWarm.userData.d3GlassBase = 0xd4ecdf;
    return P;
  }

  // ---------- 基础几何助手 ----------
  function finish(mesh, cast, receive) {
    mesh.castShadow = cast !== false;
    mesh.receiveShadow = receive !== false;
    return mesh;
  }
  function B(g, THREE, m, w, h, d, x, y, z, rx, ry, rz) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    g.add(finish(mesh));
    return mesh;
  }
  function CY(g, THREE, m, rt, rb, h, x, y, z, seg, rx, ry, rz) {
    var mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    g.add(finish(mesh));
    return mesh;
  }
  function SP(g, THREE, m, r, x, y, z, sx, sy, sz) {
    var mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m);
    mesh.position.set(x, y, z);
    if (sx || sy || sz) mesh.scale.set(sx || 1, sy || 1, sz || 1);
    g.add(finish(mesh));
    return mesh;
  }
  function ICO(g, THREE, m, r, x, y, z, sx, sy, sz, ry) {
    var mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
    mesh.position.set(x, y, z);
    if (sx || sy || sz) mesh.scale.set(sx || 1, sy || 1, sz || 1);
    if (ry) mesh.rotation.y = ry;
    g.add(finish(mesh));
    return mesh;
  }
  function TOR(g, THREE, m, r, tube, x, y, z, rx, ry, rz, arc) {
    var mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 32, arc || Math.PI * 2), m);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    g.add(finish(mesh));
    return mesh;
  }
  function PLANE(g, THREE, m, w, h, x, y, z, rx, ry, rz) {
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  }
  function glassPanel(g, THREE, P, w, h, d, x, y, z, ry) {
    var mesh = B(g, THREE, P.glass, w, h, d, x, y, z, 0, ry || 0, 0);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return mesh;
  }

  // ---------- 程序生成 canvas 纹理（离线，缺失自动降级） ----------
  function makeCanvas(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      return c;
    } catch (e) { return null; }
  }
  function toTexture(THREE, canvas) {
    if (!canvas || !THREE.CanvasTexture) return null;
    var tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace && 'colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  // ---------- 程序材质配方（纯数据，可单测） ----------
  // 纹理画布以近白的明暗肌理为主，颜色由材质 color 乘出：同一张皮革/织物画布
  // 能染出墨绿卡座、芥黄抱枕等不同颜色，缓存只需每类一张。
  var TEX_RECIPES = {
    wood:    { size: 512, repeatPerMeter: 0.7,  roughness: 0.5,  bump: 0.012,
               clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.65, seed: 1103 },
    marble:  { size: 512, repeatPerMeter: 0.45, roughness: 0.16, bump: 0.004,
               clearcoat: 0.6, clearcoatRoughness: 0.18, envMapIntensity: 1.0, seed: 2207 },
    leather: { size: 256, repeatPerMeter: 2.2,  roughness: 0.66, bump: 0.02,
               clearcoat: 0.18, clearcoatRoughness: 0.5, envMapIntensity: 0.55, seed: 3313 },
    fabric:  { size: 256, repeatPerMeter: 3.0,  roughness: 0.92, bump: 0.016,
               clearcoat: 0, clearcoatRoughness: 0, envMapIntensity: 0.3, seed: 4421 },
    wall:    { size: 256, repeatPerMeter: 0.35, roughness: 0.95, bump: 0.006,
               clearcoat: 0, clearcoatRoughness: 0, envMapIntensity: 0.25, seed: 5531 },
    floor:   { size: 512, repeatPerMeter: 0.5,  roughness: 0.34, bump: 0.01,
               clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.9, seed: 6641 },
    // 墙面地面风格新添两类（v2.96）：品牌砖墙与黑白拼砖画的是真颜色，
    // 其余风格复用上面六类肌理染色，画布总数仍压在上限内。
    brick:   { size: 512, repeatPerMeter: 0.55, roughness: 0.88, bump: 0.02,
               clearcoat: 0, clearcoatRoughness: 0, envMapIntensity: 0.3, seed: 7753 },
    checker: { size: 256, repeatPerMeter: 0.5,  roughness: 0.3,  bump: 0.006,
               clearcoat: 0.5, clearcoatRoughness: 0.28, envMapIntensity: 0.85, seed: 8861 }
  };
  var TEX_KINDS = ['wood', 'marble', 'leather', 'fabric', 'wall', 'floor', 'brick', 'checker'];
  var TEX_CACHE_MAX = 8;

  function materialRecipe(kind) {
    var r = Object.prototype.hasOwnProperty.call(TEX_RECIPES, kind)
      ? TEX_RECIPES[kind] : null;
    if (!r) return null;
    var out = { kind: kind };
    for (var k in r) out[k] = r[k];
    return out;
  }
  // 表面米数 -> 纹理重复次数：按配方密度换算，钳在 0.25–24，坏输入按 1 米算。
  function textureRepeat(kind, wMeters, hMeters) {
    var r = Object.prototype.hasOwnProperty.call(TEX_RECIPES, kind)
      ? TEX_RECIPES[kind] : null;
    var per = r ? r.repeatPerMeter : 1;
    function one(v) {
      var m = (typeof v === 'number' && isFinite(v) && v > 0) ? v : 1;
      var rep = Math.round(m * per * 4) / 4;              // 0.25 步进，限住材质变体数
      return rep < 0.25 ? 0.25 : (rep > 24 ? 24 : rep);
    }
    return { x: one(wMeters), y: one(hMeters) };
  }
  function textureCacheKey(kind) {
    return Object.prototype.hasOwnProperty.call(TEX_RECIPES, kind)
      ? 'decor3d-tex:' + kind + ':' + TEX_RECIPES[kind].size : null;
  }

  // ---------- 墙面地面风格配方（v2.96，纯数据，可单测） ----------
  // 每种风格落到哪类程序肌理、染什么色、光泽多强；认不出的风格
  // 回到开局的暖白抹灰 + 原木地板，房间永远建得出来。
  var ROOM_WALL_STYLES = {
    warmPlaster: { kind: 'wall', color: 0xf7efdd, wainscot: 'wood' },
    greenPanel:  { kind: 'wall', color: 0x22684a, wainscot: 'green', panelTrim: true },
    woodSlat:    { kind: 'wood', color: 0xd9a86c, wainscot: 'wood', slats: true },
    brandBrick:  { kind: 'brick', color: 0xf6e7d8, wainscot: 'woodDark' }
  };
  var ROOM_FLOOR_STYLES = {
    oakFloor:    { kind: 'floor', color: 0xffffff, roughness: 0.34, clearcoat: 0.55, fallback: 0xc79a63 },
    greyStone:   { kind: 'marble', color: 0xcfccc2, roughness: 0.22, clearcoat: 0.6, fallback: 0xb9b6ac },
    checkerTile: { kind: 'checker', color: 0xffffff, roughness: 0.3, clearcoat: 0.5, fallback: 0x8a8a86 },
    darkWood:    { kind: 'floor', color: 0x8f7156, roughness: 0.38, clearcoat: 0.45, fallback: 0x6b4226 }
  };
  function roomStylePlan(wallStyle, floorStyle) {
    var wId = Object.prototype.hasOwnProperty.call(ROOM_WALL_STYLES, wallStyle)
      ? wallStyle : 'warmPlaster';
    var fId = Object.prototype.hasOwnProperty.call(ROOM_FLOOR_STYLES, floorStyle)
      ? floorStyle : 'oakFloor';
    function copy(src, id) {
      var out = { id: id };
      for (var k in src) out[k] = src[k];
      return out;
    }
    return { wall: copy(ROOM_WALL_STYLES[wId], wId), floor: copy(ROOM_FLOOR_STYLES[fId], fId) };
  }

  // ---------- 门头招牌配方（v3.02，纯数据，可单测） ----------
  // 每种招牌的板面、字色、边框与原亮度：霓虹最亮、品牌发光字
  // 次之、金属立体字靠反光、原木雕刻字只借小灯的暖光。原亮度
  // 再乘时段氛围的招牌倍率（清晨 0.7/午市 1/黄昏 1.6/夜宵 2.4），
  // 夜宵最亮。认不出的招牌回开局的品牌发光字。
  var ROOM_SIGN_STYLES = {
    brandGlow:  { kind: 'glow',   board: 0x174f36, ink: '#f6efe3', accent: '#c9a24b',
                  glowBase: 0.55, frame: 'brass' },
    woodCarved: { kind: 'carved', board: 0xc79a63, ink: '#4e3016', accent: '#8f5c33',
                  glowBase: 0.12, frame: 'woodDark', lamps: true },
    neonTube:   { kind: 'neon',   board: 0x221a38, ink: '#ff9ec7', accent: '#2fd8c4',
                  glowBase: 1.1, frame: 'black', tubes: true },
    metal3d:    { kind: 'metal',  board: 0xe6dfd0, ink: '#a87f34', accent: '#c9a24b',
                  glowBase: 0.25, frame: 'brass', depthPlate: true }
  };
  /* 招牌上写的店名清洗：只认一小段真名字，空了回品牌名，
   * 超长截断，控制字符不进画布。 */
  function cleanStoreName(name) {
    var s = (typeof name === 'string') ? name.replace(/[\u0000-\u001f\u007f]/g, '').trim() : '';
    if (!s) return '行无疆';
    return s.slice(0, 20);
  }
  function signStylePlan(signStyle, storeName) {
    var id = (typeof signStyle === 'string' &&
      Object.prototype.hasOwnProperty.call(ROOM_SIGN_STYLES, signStyle))
      ? signStyle : 'brandGlow';
    var src = ROOM_SIGN_STYLES[id];
    var out = { id: id, storeName: cleanStoreName(storeName) };
    for (var k in src) out[k] = src[k];
    /* 板宽随店名长短走：短名不空荡，长名不挤字。 */
    out.boardWidth = Math.min(7.2, Math.max(3.4, out.storeName.length * 0.38 + 0.9));
    out.boardHeight = 0.5;
    return out;
  }

  // 画布缓存：每类只画一次，缩略图与正场景共用画布、各建各的贴图；
  // 贴图随模型释放，画布在场景关闭时由 clearTextureCache 一并放掉。
  var _texCanvasCache = Object.create(null);
  function textureCacheInfo() {
    var kinds = Object.keys(_texCanvasCache);
    var bytes = 0;
    kinds.forEach(function (k) {
      var c = _texCanvasCache[k];
      bytes += (c.width || 0) * (c.height || 0) * 4;
    });
    return { canvases: kinds.length, maxCanvases: TEX_CACHE_MAX, kinds: kinds, bytes: bytes };
  }
  var _auxCanvasCache = Object.create(null);   // 招牌/菜单/光晕小图，上限 12 张
  function auxCanvas(key, w, h, paint) {
    if (_auxCanvasCache[key]) return _auxCanvasCache[key];
    var c = makeCanvas(w, h);
    if (!c || typeof c.getContext !== 'function') return null;
    var ctx = null;
    try { ctx = c.getContext('2d'); } catch (e) { return null; }
    if (!ctx) return null;
    paint(ctx);
    if (Object.keys(_auxCanvasCache).length < 12) _auxCanvasCache[key] = c;
    return c;
  }
  function clearTextureCache() {
    [_texCanvasCache, _auxCanvasCache].forEach(function (cache) {
      Object.keys(cache).forEach(function (k) {
        var c = cache[k];
        try { c.width = 0; c.height = 0; } catch (e) {}
        delete cache[k];
      });
    });
  }
  // 确定性伪随机：同一配方每次画出来一样，重复平铺不跳变。
  function texRand(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  // 圆点按九宫格补画，靠边的肌理平铺时不断口。
  function texDot(ctx, size, x, y, r, fill) {
    ctx.fillStyle = fill;
    for (var dx = -1; dx <= 1; dx++) {
      for (var dy = -1; dy <= 1; dy++) {
        var px = x + dx * size, py = y + dy * size;
        if (px < -r || px > size + r || py < -r || py > size + r) continue;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  function paintWood(ctx, size, rnd) {
    ctx.fillStyle = '#f7efe2';
    ctx.fillRect(0, 0, size, size);
    var i, y;
    for (i = 0; i < 46; i++) {                            // 宽幅色带
      y = rnd() * size;
      ctx.fillStyle = i % 2 ? 'rgba(196,144,88,0.10)' : 'rgba(255,252,246,0.14)';
      ctx.fillRect(0, y, size, 6 + rnd() * 22);
    }
    for (i = 0; i < 90; i++) {                            // 木纹细线（正弦走线，平铺接得上）
      var gy = rnd() * size, amp = 1 + rnd() * 3, phase = rnd() * 6.28;
      ctx.strokeStyle = 'rgba(150,100,54,' + (0.10 + rnd() * 0.18).toFixed(3) + ')';
      ctx.lineWidth = rnd() < 0.2 ? 2 : 1;
      ctx.beginPath();
      for (var x = 0; x <= size; x += 32) {
        var yy = gy + Math.sin(x / size * 6.283 + phase) * amp;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    for (i = 0; i < 5; i++) {                             // 木节
      var kx = 40 + rnd() * (size - 80), ky = 40 + rnd() * (size - 80);
      for (var ring = 4; ring >= 1; ring--) {
        ctx.strokeStyle = 'rgba(140,92,48,' + (0.12 + (4 - ring) * 0.07).toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(kx, ky, ring * 5.5, ring * 3.2, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      texDot(ctx, size, kx, ky, 2.6, 'rgba(120,76,38,0.5)');
    }
  }
  function paintMarble(ctx, size, rnd) {
    ctx.fillStyle = '#fbf8f1';
    ctx.fillRect(0, 0, size, size);
    var i;
    for (i = 0; i < 26; i++) {                            // 云雾底色
      texDot(ctx, size, rnd() * size, rnd() * size, 40 + rnd() * 110,
        i % 2 ? 'rgba(219,208,188,0.10)' : 'rgba(255,255,255,0.16)');
    }
    for (i = 0; i < 9; i++) {                             // 石纹脉络：折线游走，补画平移份防断口
      var pts = [], x = rnd() * size, y = -10, step = 26 + rnd() * 20;
      while (y < size + 10) {
        pts.push([x, y]);
        x += (rnd() - 0.5) * 54;
        y += step;
      }
      var gold = i % 4 === 3;
      ctx.strokeStyle = gold ? 'rgba(186,152,92,0.30)' : 'rgba(138,132,120,0.34)';
      ctx.lineWidth = gold ? 1 : 1 + rnd() * 1.6;
      [[0, 0], [-size, 0], [size, 0]].forEach(function (off) {
        ctx.beginPath();
        pts.forEach(function (p, idx) {
          if (idx === 0) ctx.moveTo(p[0] + off[0], p[1] + off[1]);
          else ctx.lineTo(p[0] + off[0], p[1] + off[1]);
        });
        ctx.stroke();
      });
    }
    for (i = 0; i < 160; i++) {
      texDot(ctx, size, rnd() * size, rnd() * size, 0.8 + rnd() * 1.4, 'rgba(170,160,142,0.16)');
    }
  }
  function paintLeather(ctx, size, rnd) {
    ctx.fillStyle = '#f3f3f3';
    ctx.fillRect(0, 0, size, size);
    for (var i = 0; i < 620; i++) {                       // 荔枝纹颗粒：暗点 + 错位高光
      var x = rnd() * size, y = rnd() * size, r = 2 + rnd() * 3.4;
      texDot(ctx, size, x, y, r, 'rgba(40,40,40,' + (0.05 + rnd() * 0.08).toFixed(3) + ')');
      texDot(ctx, size, x - r * 0.35, y - r * 0.4, r * 0.55, 'rgba(255,255,255,0.13)');
    }
    for (var j = 0; j < 14; j++) {                        // 细褶
      var cy = rnd() * size;
      ctx.strokeStyle = 'rgba(50,50,50,0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var px = 0; px <= size; px += 32) {
        var yy = cy + Math.sin(px / size * 6.283 + j) * 3;
        if (px === 0) ctx.moveTo(px, yy); else ctx.lineTo(px, yy);
      }
      ctx.stroke();
    }
  }
  function paintFabric(ctx, size, rnd) {
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, size, size);
    var p;
    for (p = 0; p < size; p += 4) {                       // 经纬织纹
      ctx.fillStyle = (p / 4) % 2 ? 'rgba(60,60,60,0.07)' : 'rgba(255,255,255,0.10)';
      ctx.fillRect(p, 0, 2, size);
      ctx.fillRect(0, p, size, 2);
    }
    for (var i = 0; i < 240; i++) {                       // 纱线毛羽
      texDot(ctx, size, rnd() * size, rnd() * size, 0.9 + rnd() * 1.3,
        i % 2 ? 'rgba(70,70,70,0.08)' : 'rgba(255,255,255,0.14)');
    }
  }
  function paintWall(ctx, size, rnd) {
    ctx.fillStyle = '#fbf7ee';
    ctx.fillRect(0, 0, size, size);
    var i;
    for (i = 0; i < 30; i++) {                            // 抹灰云斑
      texDot(ctx, size, rnd() * size, rnd() * size, 26 + rnd() * 70,
        i % 2 ? 'rgba(226,212,188,0.12)' : 'rgba(255,255,255,0.18)');
    }
    for (i = 0; i < 420; i++) {                           // 细砂颗粒
      texDot(ctx, size, rnd() * size, rnd() * size, 0.7 + rnd() * 1.1, 'rgba(180,164,138,0.10)');
    }
    ctx.fillStyle = 'rgba(190,172,142,0.20)';             // 墙板竖缝（平铺后约 0.9 米一道）
    ctx.fillRect(0, 0, 2, size);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(2, 0, 1, size);
  }
  function paintFloor(ctx, size, rnd) {
    var plankH = size / 8;
    var tones = ['#c08d54', '#c9955c', '#b9854e', '#c28e55', '#ba874f', '#c6925a'];
    for (var r = 0; r < 8; r++) {
      ctx.fillStyle = tones[r % tones.length];
      ctx.fillRect(0, r * plankH, size, plankH);
      for (var b = 0; b < 4; b++) {                       // 板内色带
        ctx.fillStyle = b % 2 ? 'rgba(255,226,180,0.07)' : 'rgba(110,70,34,0.06)';
        ctx.fillRect(0, r * plankH + rnd() * plankH, size, 4 + rnd() * 10);
      }
      for (var i = 0; i < 8; i++) {                       // 木纹
        var gy = r * plankH + 5 + i * (plankH / 8) + rnd() * 4;
        ctx.strokeStyle = 'rgba(116,74,38,' + (0.12 + rnd() * 0.14).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (var x = 0; x <= size; x += 32) {
          var yy = gy + Math.sin(x / size * 6.283 + r * 1.7 + i) * 1.8;
          if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      if (r % 3 === 1) {                                  // 偶有木节
        var kx = 60 + rnd() * (size - 120), ky = r * plankH + plankH / 2;
        ctx.strokeStyle = 'rgba(110,68,34,0.4)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 9, 5, 0.15, 0, Math.PI * 2);
        ctx.stroke();
        texDot(ctx, size, kx, ky, 2.4, 'rgba(96,58,28,0.55)');
      }
      ctx.fillStyle = 'rgba(255,238,205,0.20)';           // 板边倒角高光
      ctx.fillRect(0, r * plankH + 2, size, 1.5);
      ctx.fillStyle = 'rgba(84,52,26,0.6)';               // 板缝 + 错缝接头
      ctx.fillRect(0, r * plankH, size, 2);
      var joint = Math.floor(rnd() * size);
      ctx.fillRect(joint, r * plankH, 2, plankH);
      ctx.fillRect((joint + size / 2) % size, r * plankH, 2, plankH);
    }
  }
  function paintBrick(ctx, size, rnd) {
    ctx.fillStyle = '#e6d9c2';                            // 灰缝底
    ctx.fillRect(0, 0, size, size);
    var rows = 8, bh = size / rows, bw = size / 4, gap = 5;
    var tones = ['#a8503a', '#b45a40', '#9c4a34', '#ac5540', '#a04e38'];
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * bw / 2;                         // 错缝砌
      for (var c = -1; c < 5; c++) {
        var x = c * bw + off, y = r * bh;
        ctx.fillStyle = tones[Math.floor(rnd() * tones.length)];
        ctx.fillRect(x + gap / 2, y + gap / 2, bw - gap, bh - gap);
        ctx.fillStyle = 'rgba(255,220,190,0.16)';         // 砖面受光
        ctx.fillRect(x + gap / 2, y + gap / 2, bw - gap, 5);
        ctx.fillStyle = 'rgba(60,24,14,0.20)';
        ctx.fillRect(x + gap / 2, y + bh - gap / 2 - 5, bw - gap, 5);
        for (var i = 0; i < 16; i++) {                    // 砖面砂点
          texDot(ctx, size, x + gap + rnd() * (bw - gap * 2),
            y + gap + rnd() * (bh - gap * 2), 0.8 + rnd() * 1.6,
            i % 2 ? 'rgba(70,30,18,0.18)' : 'rgba(255,226,196,0.16)');
        }
      }
    }
  }
  function paintChecker(ctx, size, rnd) {
    var n = 4, cell = size / n;
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        var dark = (r + c) % 2 === 0;
        ctx.fillStyle = dark ? '#2b2f33' : '#f5f1e6';
        ctx.fillRect(c * cell, r * cell, cell, cell);
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.10)' : 'rgba(120,110,90,0.10)';
        ctx.fillRect(c * cell, r * cell, cell, 6);        // 砖边高光
        ctx.strokeStyle = 'rgba(90,84,70,0.55)';          // 砖缝
        ctx.lineWidth = 3;
        ctx.strokeRect(c * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3);
        for (var i = 0; i < 10; i++) {                    // 石面细点
          texDot(ctx, size, c * cell + rnd() * cell, r * cell + rnd() * cell,
            0.7 + rnd() * 1.2, dark ? 'rgba(255,255,255,0.12)' : 'rgba(110,100,80,0.14)');
        }
      }
    }
  }
  var TEX_PAINTERS = {
    wood: paintWood, marble: paintMarble, leather: paintLeather,
    fabric: paintFabric, wall: paintWall, floor: paintFloor,
    brick: paintBrick, checker: paintChecker
  };
  function textureCanvas(kind) {
    var recipe = Object.prototype.hasOwnProperty.call(TEX_RECIPES, kind)
      ? TEX_RECIPES[kind] : null;
    if (!recipe) return null;
    if (_texCanvasCache[kind]) return _texCanvasCache[kind];
    if (Object.keys(_texCanvasCache).length >= TEX_CACHE_MAX) return null;
    var c = makeCanvas(recipe.size, recipe.size);
    if (!c) return null;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    TEX_PAINTERS[kind](ctx, recipe.size, texRand(recipe.seed));
    _texCanvasCache[kind] = c;
    return c;
  }
  function floorTexture(THREE, cols, rows, kind) {
    var k = Object.prototype.hasOwnProperty.call(TEX_RECIPES, kind) ? kind : 'floor';
    var canvas = textureCanvas(k);
    if (!canvas || !THREE.CanvasTexture) return null;
    var tex = toTexture(THREE, canvas);
    if (tex) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      var rep = textureRepeat(k, cols, rows);
      tex.repeat.set(Math.max(1, rep.x), Math.max(1, rep.y));
      tex.anisotropy = 8;
    }
    return tex;
  }
  function signTexture(THREE, main, sub, bg, fg, accent, glow) {
    var c = auxCanvas('sign|' + main + '|' + sub + '|' + bg + '|' + fg + '|' + accent + '|' + !!glow,
      1024, 384, function (ctx) { paintSign(ctx, main, sub, bg, fg, accent, glow); });
    if (!c) return null;
    return toTexture(THREE, c);
  }
  function paintSign(ctx, main, sub, bg, fg, accent, glow) {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 384); }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (glow) { ctx.shadowColor = fg; ctx.shadowBlur = 34; }
    ctx.fillStyle = fg;
    ctx.font = '700 150px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(main, 512, sub ? 150 : 192);
    if (glow) ctx.fillText(main, 512, sub ? 150 : 192);
    ctx.shadowBlur = 0;
    if (accent) {
      ctx.fillStyle = accent;
      ctx.fillRect(412, sub ? 248 : 292, 200, 6);
    }
    if (sub) {
      ctx.fillStyle = fg;
      ctx.font = '500 44px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(sub, 512, 308);
    }
  }
  /* 门头招牌字面：店名现写，四种样子四种写法——发光字带暖光
   * 晕、雕刻字凹下去、霓虹字粉青双色光、金属字金色渐变带
   * 厚度影。底是透的，板面颜色由招牌板本身出。 */
  function paintStoreSign(ctx, plan, W, H) {
    var name = plan.storeName;
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var size = Math.floor(H * 0.58);
    function setFont(px) {
      ctx.font = '700 ' + px + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    }
    setFont(size);
    var tw = (ctx.measureText && ctx.measureText(name) || {}).width || 0;
    if (tw > W * 0.92 && tw > 0) {
      size = Math.max(28, Math.floor(size * W * 0.92 / tw));
      setFont(size);
      tw = (ctx.measureText && ctx.measureText(name) || {}).width || 0;
    }
    var cy = H * 0.5;
    if (plan.kind === 'carved') {
      ctx.fillStyle = 'rgba(255,240,210,0.55)';      // 刻口下沿受光
      ctx.fillText(name, W / 2, cy + Math.max(2, size * 0.035));
      ctx.fillStyle = plan.ink;
      ctx.fillText(name, W / 2, cy);
    } else if (plan.kind === 'neon') {
      ctx.shadowColor = '#ff4f9a';
      ctx.shadowBlur = size * 0.32;
      ctx.fillStyle = plan.ink;
      ctx.fillText(name, W / 2, cy);
      ctx.fillText(name, W / 2, cy);
      ctx.shadowColor = plan.accent;
      ctx.shadowBlur = size * 0.16;
      ctx.fillStyle = '#fff0f7';
      ctx.fillText(name, W / 2, cy);
      ctx.shadowBlur = 0;
    } else if (plan.kind === 'metal') {
      var steps = Math.max(3, Math.round(size * 0.055));
      ctx.fillStyle = '#6e5320';                     // 立体字的侧面厚度
      for (var i = steps; i >= 1; i--) ctx.fillText(name, W / 2 + i, cy + i);
      var grad = ctx.createLinearGradient
        ? ctx.createLinearGradient(0, cy - size * 0.55, 0, cy + size * 0.55) : null;
      if (grad && grad.addColorStop) {
        grad.addColorStop(0, '#f2d98c');
        grad.addColorStop(0.45, '#c9a24b');
        grad.addColorStop(0.72, '#8a6d2f');
        grad.addColorStop(1, '#e8cf8f');
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = plan.ink;
      }
      ctx.fillText(name, W / 2, cy);
    } else {
      ctx.shadowColor = 'rgba(255,205,120,0.95)';
      ctx.shadowBlur = size * 0.26;
      ctx.fillStyle = plan.ink;
      ctx.fillText(name, W / 2, cy);
      ctx.fillText(name, W / 2, cy);
      ctx.shadowBlur = 0;
      ctx.fillStyle = plan.accent;                   // 字下金线
      var lineW = Math.min(W * 0.9, Math.max(120, tw * 0.72));
      ctx.fillRect((W - lineW) / 2, cy + size * 0.52, lineW, Math.max(3, H * 0.022));
    }
  }
  function storeSignTexture(THREE, plan) {
    var H = 224;
    var W = Math.max(768, Math.min(2048,
      Math.round(H * (plan.boardWidth - 0.14) / (plan.boardHeight - 0.06))));
    var c = auxCanvas('storeSign|' + plan.id + '|' + plan.storeName, W, H,
      function (ctx) { paintStoreSign(ctx, plan, W, H); });
    if (!c) return null;
    return toTexture(THREE, c);
  }
  function menuTexture(THREE) {
    var c = auxCanvas('menu', 512, 384, paintMenu);
    if (!c) return null;
    return toTexture(THREE, c);
  }
  function paintMenu(ctx) {
    ctx.fillStyle = '#1d3a2e'; ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 4; ctx.strokeRect(14, 14, 484, 356);
    var cols = ['#f6efe3', '#e8dcc4', '#f6efe3', '#e8dcc4'];
    for (var i = 0; i < 6; i++) {
      var y = 58 + i * 52;
      ctx.fillStyle = i === 0 ? '#e0a93e' : cols[i % 4];
      ctx.fillRect(48, y, i === 0 ? 150 : 200 + ((i * 67) % 90), i === 0 ? 20 : 13);
      ctx.fillStyle = '#e0a93e';
      ctx.fillRect(428, y, 40, 13);
      ctx.fillStyle = 'rgba(246,239,227,0.35)';
      for (var x = 340; x < 420; x += 14) ctx.fillRect(x, y + 5, 6, 3);
    }
  }

  // ---------- 通用部件 ----------
  function chair(g, THREE, P, x, z, ry, cushion) {
    var c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = ry;
    g.add(c);
    B(c, THREE, cushion || P.fabric(0x2f9e68, 0.45, 0.45), 0.44, 0.07, 0.42, 0, 0.46, 0); // 坐垫
    B(c, THREE, P.wood, 0.46, 0.04, 0.44, 0, 0.415, 0);                          // 座板
    var lx = 0.19, lz = 0.18;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(function (p) {
      CY(c, THREE, P.woodDark, 0.021, 0.017, 0.42, p[0], 0.21, p[1], 10);
    });
    B(c, THREE, P.wood, 0.04, 0.46, 0.04, -0.19, 0.68, -0.2);                    // 靠背柱
    B(c, THREE, P.wood, 0.04, 0.46, 0.04, 0.19, 0.68, -0.2);
    B(c, THREE, P.woodLight, 0.42, 0.13, 0.035, 0, 0.86, -0.2, -0.08);           // 靠背板
    B(c, THREE, cushion || P.fabric(0x2f9e68, 0.4, 0.15), 0.36, 0.1, 0.03, 0, 0.7, -0.185, -0.08); // 腰垫
    return c;
  }
  function tableRect(g, THREE, P, w, d, x, z, topY) {
    topY = topY || 0.74;
    B(g, THREE, P.woodTop(w, d), w, 0.045, d, x, topY, z);                       // 桌面（木纹）
    B(g, THREE, P.wood, w - 0.06, 0.03, d - 0.06, x, topY - 0.04, z);            // 桌沿
    if (w > 1.5) {
      [-w / 2 + 0.22, w / 2 - 0.22].forEach(function (dx) {
        CY(g, THREE, P.black, 0.035, 0.035, topY - 0.06, x + dx, (topY - 0.06) / 2, z, 12);
        CY(g, THREE, P.black, 0.24, 0.26, 0.03, x + dx, 0.015, z, 20);
      });
    } else {
      CY(g, THREE, P.black, 0.04, 0.04, topY - 0.06, x, (topY - 0.06) / 2, z, 12);
      CY(g, THREE, P.black, 0.27, 0.3, 0.03, x, 0.015, z, 24);
    }
  }
  function tableSetting(g, THREE, P, x, z, y, ry) {
    var s = new THREE.Group();
    s.position.set(x, y, z);
    s.rotation.y = ry || 0;
    g.add(s);
    CY(s, THREE, P.white, 0.11, 0.085, 0.018, 0, 0.01, 0, 20);                   // 餐盘
    SP(s, THREE, P.mat(0xe8a34c, 0.8), 0.065, 0, 0.025, 0, 1, 0.45, 1);          // 菜品
    CY(s, THREE, P.white, 0.035, 0.028, 0.07, 0.17, 0.035, -0.06, 14);           // 杯
    CY(s, THREE, P.mat(0x6b4226, 0.5), 0.03, 0.03, 0.008, 0.17, 0.068, -0.06, 14);
    B(s, THREE, P.steel, 0.015, 0.006, 0.16, -0.16, 0.008, 0);                   // 餐具
    B(s, THREE, P.steel, 0.015, 0.006, 0.16, 0.16, 0.008, 0.05);
  }
  // 卡座长椅：沿 x 方向，dir=+1 表示靠背在 +z 侧（面朝 -z），dir=-1 反之
  function boothBench(g, THREE, P, len, z, dir) {
    B(g, THREE, P.woodDark, len, 0.14, 0.56, 0, 0.07, z);                        // 底座
    B(g, THREE, P.wood, len, 0.3, 0.5, 0, 0.29, z);                              // 座箱
    var n = Math.max(2, Math.round(len / 0.62));
    for (var i = 0; i < n; i++) {
      var cx = -len / 2 + (i + 0.5) * (len / n);
      B(g, THREE, P.leather(0x1e7350, len / n, 0.5), len / n - 0.035, 0.11, 0.5, cx, 0.485, z - dir * 0.02); // 皮革坐垫分段
      B(g, THREE, P.leather(i % 2 ? 0x2f9e68 : 0x1e7350, len / n, 0.55), len / n - 0.035, 0.52, 0.13,
        cx, 0.82, z + dir * 0.21, dir * -0.07);                                  // 皮革靠背分段
      B(g, THREE, P.cream, len / n - 0.09, 0.012, 0.006, cx, 0.98, z + dir * 0.135, dir * -0.07); // 靠背缝线
    }
    B(g, THREE, P.woodLight, len + 0.04, 0.05, 0.16, 0, 1.1, z + dir * 0.24);     // 靠背顶木压条
    B(g, THREE, P.wood, 0.06, 0.62, 0.56, -len / 2 - 0.01, 0.45, z);              // 端板
    B(g, THREE, P.wood, 0.06, 0.62, 0.56, len / 2 + 0.01, 0.45, z);
  }
  function foliage(g, THREE, P, x, y, z, s) {
    var mats = [P.leaf1, P.leaf2, P.leaf3, P.leaf4];
    ICO(g, THREE, mats[0], 0.3 * s, x, y, z, 1, 0.92, 1, 0.4);
    ICO(g, THREE, mats[1], 0.23 * s, x + 0.2 * s, y + 0.14 * s, z + 0.08 * s, 1, 0.9, 1, 1.2);
    ICO(g, THREE, mats[2], 0.21 * s, x - 0.2 * s, y + 0.1 * s, z - 0.06 * s, 1, 0.95, 1, 2.1);
    ICO(g, THREE, mats[3], 0.17 * s, x + 0.05 * s, y + 0.3 * s, z - 0.1 * s, 1, 0.9, 1, 0.9);
    ICO(g, THREE, mats[1], 0.15 * s, x - 0.08 * s, y - 0.12 * s, z + 0.16 * s, 1, 0.85, 1, 1.7);
  }
  function pottedPlant(g, THREE, P, x, z, s, potMat) {
    s = s || 1;
    CY(g, THREE, potMat || P.terra, 0.2 * s, 0.15 * s, 0.34 * s, x, 0.17 * s, z, 18);
    CY(g, THREE, potMat || P.terra, 0.215 * s, 0.215 * s, 0.06 * s, x, 0.35 * s, z, 18);
    CY(g, THREE, P.soil, 0.18 * s, 0.18 * s, 0.03 * s, x, 0.37 * s, z, 18);
    CY(g, THREE, P.woodDeep, 0.028 * s, 0.04 * s, 0.55 * s, x, 0.62 * s, z, 10);
    foliage(g, THREE, P, x, 1.08 * s, z, s);
  }
  // 暖光晕贴图：径向渐变小图，程序生成、离线可用
  function glowTexture(THREE) {
    var c = auxCanvas('glow', 128, 128, function (ctx) {
      var grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
      grad.addColorStop(0, 'rgba(255,214,150,0.85)');
      grad.addColorStop(0.35, 'rgba(255,190,110,0.32)');
      grad.addColorStop(1, 'rgba(255,180,100,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    });
    if (!c) return null;
    return toTexture(THREE, c);
  }
  function pendantLamp(g, THREE, P, x, z, shadeY, ceilY, shadeMat) {
    ceilY = ceilY || 3.4;
    CY(g, THREE, P.black, 0.008, 0.008, ceilY - shadeY, x, (ceilY + shadeY) / 2 + 0.06, z, 6);
    CY(g, THREE, P.brass, 0.035, 0.045, 0.05, x, ceilY - 0.02, z, 12);           // 吸顶盘
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      shadeMat || P.greenDeep);
    dome.position.set(x, shadeY, z);
    dome.scale.set(1, 0.78, 1);
    g.add(finish(dome));
    TOR(g, THREE, P.brass, 0.17, 0.012, x, shadeY, z, Math.PI / 2);              // 灯罩金边
    var bulb = SP(g, THREE, P.bulb, 0.045, x, shadeY - 0.035, z);
    bulb.castShadow = false;
    // 灯下暖光晕（面向视角的柔光片，不挡视线、不投影）
    var gTex = glowTexture(THREE);
    if (gTex && THREE.Sprite && THREE.SpriteMaterial) {
      var sprMat = new THREE.SpriteMaterial({
        map: gTex, transparent: true, opacity: 0.5, depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      sprMat.userData.d3Glow = 'halo';
      sprMat.userData.d3GlowBase = 0.5;
      var spr = new THREE.Sprite(sprMat);
      spr.position.set(x, shadeY - 0.06, z);
      spr.scale.set(0.95, 0.95, 1);
      g.add(spr);
    }
  }
  function counterBody(g, THREE, P, w, h, d, frontMat, topMat) {
    B(g, THREE, frontMat, w, h - 0.06, d - 0.08, 0, (h - 0.06) / 2 + 0.02, -0.02);
    B(g, THREE, P.black, w - 0.1, 0.1, d - 0.16, 0, 0.05, -0.05);                // 踢脚
    B(g, THREE, topMat || P.marbleTop(w, d), w + 0.08, 0.05, d + 0.06, 0, h - 0.025, 0); // 大理石台面
  }
  function slatFront(g, THREE, P, w, h, z, m) {
    var n = Math.floor(w / 0.11);
    for (var i = 0; i < n; i++) {
      B(g, THREE, m || P.wood, 0.055, h, 0.03, -w / 2 + (i + 0.5) * (w / n), h / 2 + 0.08, z);
    }
  }
  function bottle(g, THREE, P, x, y, z, color, s) {
    s = s || 1;
    var m = P.mat(color, 0.25, 0.1, { transparent: true, opacity: 0.88 });
    CY(g, THREE, m, 0.038 * s, 0.042 * s, 0.2 * s, x, y + 0.1 * s, z, 12);
    CY(g, THREE, m, 0.013 * s, 0.032 * s, 0.09 * s, x, y + 0.24 * s, z, 12);
    CY(g, THREE, P.brass, 0.015 * s, 0.015 * s, 0.03 * s, x, y + 0.3 * s, z, 10);
    B(g, THREE, P.cream, 0.055 * s, 0.08 * s, 0.005, x, y + 0.1 * s, z + 0.041 * s);
  }
  function bowlFood(g, THREE, P, x, y, z, foodColor, s) {
    s = s || 1;
    CY(g, THREE, P.white, 0.085 * s, 0.045 * s, 0.06 * s, x, y + 0.03 * s, z, 18);
    SP(g, THREE, P.mat(foodColor, 0.75), 0.07 * s, x, y + 0.055 * s, z, 1, 0.42, 1);
  }

  // 橱窗柜体：木格栅柜身 + 整面玻璃 + 黄铜边框 + 柜内灯带，
  // 三种橱窗共用，里面摆什么各 builder 自己填。withSign 时
  // 顶部带一块墨绿字牌（与店里其他字牌共用同一张画布）。
  function windowCase(g, THREE, P, w, withSign) {
    B(g, THREE, P.woodDark, w, 0.56, 0.78, 0, 0.32, -0.04);
    slatFront(g, THREE, P, w - 0.18, 0.36, 0.36, P.wood);
    B(g, THREE, P.black, w - 0.1, 0.09, 0.7, 0, 0.045, -0.05);
    B(g, THREE, P.marbleTop(w, 0.86), w + 0.06, 0.045, 0.86, 0, 0.625, -0.02);
    [-w / 4, w / 4].forEach(function (x) {                                      // 柜门缝与铜拉手
      B(g, THREE, P.woodDark, 0.015, 0.34, 0.01, x, 0.34, 0.375);
      CY(g, THREE, P.brass, 0.011, 0.011, 0.18, x + 0.12, 0.46, 0.39, 8, 0, 0, Math.PI / 2);
    });
    B(g, THREE, P.cream, w - 0.04, 1.02, 0.04, 0, 1.16, -0.4);                 // 背墙
    var grooves = Math.max(3, Math.round(w / 0.36));
    for (var t = 0; t <= grooves; t++) {
      B(g, THREE, P.mat(0xe2d5ba, 0.9), 0.014, 0.98, 0.008,
        -w / 2 + 0.08 + t * ((w - 0.16) / grooves), 1.16, -0.375);
    }
    glassPanel(g, THREE, P, w - 0.04, 1.0, 0.015, 0, 1.16, 0.38);
    glassPanel(g, THREE, P, w - 0.04, 0.015, 0.78, 0, 1.67, -0.01);
    glassPanel(g, THREE, P, 0.015, 1.0, 0.78, -w / 2 + 0.01, 1.16, -0.01);
    glassPanel(g, THREE, P, 0.015, 1.0, 0.78, w / 2 - 0.01, 1.16, -0.01);
    [[-w / 2 + 0.01, 0.38], [w / 2 - 0.01, 0.38],
     [-w / 2 + 0.01, -0.4], [w / 2 - 0.01, -0.4]].forEach(function (p) {
      B(g, THREE, P.brass, 0.04, 1.06, 0.04, p[0], 1.16, p[1]);
    });
    B(g, THREE, P.brass, w + 0.02, 0.045, 0.045, 0, 1.69, 0.38);
    B(g, THREE, P.bulb, w - 0.24, 0.02, 0.04, 0, 1.62, 0.3).castShadow = false; // 柜内灯带
    if (withSign) {
      B(g, THREE, P.greenDeep, w * 0.62, 0.3, 0.05, 0, 1.9, -0.05);
      B(g, THREE, P.brass, w * 0.62 + 0.06, 0.36, 0.025, 0, 1.9, -0.085);
      var tex = signTexture(THREE, '行无疆', null, '#155c3d', '#f6efe3', '#c9a24b', false);
      if (tex) {
        PLANE(g, THREE, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
          w * 0.58, 0.26, 0, 1.9, -0.02);
      } else {
        B(g, THREE, P.cream, w * 0.34, 0.12, 0.01, 0, 1.93, -0.02);
        B(g, THREE, P.mustard, w * 0.22, 0.035, 0.01, 0, 1.8, -0.02);
      }
      [-w * 0.36, w * 0.36].forEach(function (x) {
        B(g, THREE, P.woodDark, 0.04, 0.18, 0.04, x, 1.78, -0.05);
        SP(g, THREE, P.bulb, 0.033, x, 1.92, 0.02).castShadow = false;
      });
    }
  }
  // 橱窗里的小价牌：奶油牌面 + 墨绿一行字带，微微后仰
  function priceCard(g, THREE, P, x, y, z) {
    B(g, THREE, P.cream, 0.15, 0.09, 0.008, x, y, z, -0.28);
    B(g, THREE, P.greenDeep, 0.1, 0.028, 0.006, x, y + 0.012, z + 0.008, -0.28);
    B(g, THREE, P.mustard, 0.06, 0.02, 0.006, x, y - 0.026, z + 0.012, -0.28);
  }
  // 一串暖光小灯：黑线垂成弧，灯泡挂发光记号，夜里亮起来
  function stringLights(g, THREE, P, x0, x1, y, z, sag, n) {
    var prev = null;
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var x = x0 + (x1 - x0) * t;
      var yy = y - Math.sin(t * Math.PI) * sag;
      if (prev) {
        var dx = x - prev[0], dy = yy - prev[1];
        var len = Math.hypot(dx, dy);
        B(g, THREE, P.black, len, 0.008, 0.008,
          (x + prev[0]) / 2, (yy + prev[1]) / 2, z, 0, 0, Math.atan2(dy, dx));
      }
      if (i > 0 && i < n) {
        CY(g, THREE, P.black, 0.006, 0.006, 0.05, x, yy - 0.025, z, 6);
        SP(g, THREE, P.bulb, 0.026, x, yy - 0.075, z).castShadow = false;
      }
      prev = [x, yy];
    }
  }
  // 橱窗/外摆小盆栽：陶盆 + 土 + 叶丛 + 一两朵花，y 为盆底
  function miniPot(g, THREE, P, x, y, z, s, flowerColor) {
    s = s || 1;
    CY(g, THREE, P.terra, 0.09 * s, 0.065 * s, 0.13 * s, x, y + 0.065 * s, z, 14);
    CY(g, THREE, P.terra, 0.095 * s, 0.095 * s, 0.025 * s, x, y + 0.135 * s, z, 14);
    CY(g, THREE, P.soil, 0.08 * s, 0.08 * s, 0.02 * s, x, y + 0.145 * s, z, 14);
    ICO(g, THREE, P.leaf1, 0.11 * s, x, y + 0.26 * s, z, 1.15, 0.9, 1, x * 3 + z);
    ICO(g, THREE, P.leaf4, 0.075 * s, x + 0.06 * s, y + 0.34 * s, z + 0.03 * s, 1, 0.85, 1, z * 5);
    if (flowerColor) {
      SP(g, THREE, P.mat(flowerColor, 0.7), 0.028 * s, x - 0.07 * s, y + 0.32 * s, z + 0.06 * s);
      SP(g, THREE, P.mat(flowerColor, 0.7), 0.023 * s, x + 0.09 * s, y + 0.27 * s, z - 0.04 * s);
    }
  }

  // ---------- 各单品建模 ----------
  var builders = {

    booth4: function (g, THREE, P) {
      boothBench(g, THREE, P, 1.72, -0.7, -1);
      boothBench(g, THREE, P, 1.72, 0.7, 1);
      tableRect(g, THREE, P, 1.15, 0.72, 0, 0);
      tableSetting(g, THREE, P, -0.3, -0.16, 0.765, 0);
      tableSetting(g, THREE, P, 0.3, 0.16, 0.765, Math.PI);
      CY(g, THREE, P.teal, 0.035, 0.045, 0.12, 0, 0.83, 0, 12);                   // 桌上小花瓶
      ICO(g, THREE, P.leaf2, 0.07, 0, 0.95, 0, 1, 0.85, 1, 0.6);
      B(g, THREE, P.cream, 0.16, 0.22, 0.012, 0.42, 0.87, -0.2, -0.18, 0.3);      // 菜单牌
    },

    table2: function (g, THREE, P) {
      tableRect(g, THREE, P, 0.92, 0.7, 0, 0);
      chair(g, THREE, P, -0.68, 0, Math.PI / 2);
      chair(g, THREE, P, 0.68, 0, -Math.PI / 2);
      tableSetting(g, THREE, P, -0.18, 0, 0.765, Math.PI / 2);
      tableSetting(g, THREE, P, 0.18, 0, 0.765, -Math.PI / 2);
      CY(g, THREE, P.mustard, 0.03, 0.04, 0.1, 0, 0.815, 0.18, 12);
      ICO(g, THREE, P.leaf4, 0.06, 0, 0.92, 0.18, 1, 0.85, 1, 1.1);
    },

    boothRound: function (g, THREE, P) {
      // 半圆合围：分段弧形卡座，开口朝 +z
      var segs = 7, R = 1.08;
      B(g, THREE, P.woodDark, 2.7, 0.12, 1.5, 0, 0.06, -0.18);                   // 地台
      for (var i = 0; i < segs; i++) {
        var a = Math.PI + (i + 0.5) * (Math.PI / segs);                          // 后半圆
        var sx = Math.cos(a) * R, sz = Math.sin(a) * R * 0.66 - 0.05;
        var ry = -a + Math.PI / 2;
        B(g, THREE, P.wood, 0.52, 0.34, 0.5, sx, 0.29, sz, 0, ry);               // 座箱
        B(g, THREE, P.leather(0x1e7350, 0.55, 0.5), 0.5, 0.11, 0.48, sx * 0.97, 0.5, sz * 0.97 + 0.02, 0, ry);
        var bx = Math.cos(a) * (R + 0.2), bz = Math.sin(a) * (R + 0.2) * 0.66 - 0.05;
        B(g, THREE, P.leather(i % 2 ? 0x2f9e68 : 0x1e7350, 0.55, 0.6), 0.52, 0.56, 0.14, bx, 0.84, bz, 0, ry);
        B(g, THREE, P.woodLight, 0.54, 0.05, 0.18, bx, 1.14, bz, 0, ry);
      }
      CY(g, THREE, P.woodTop(1.2, 1.2), 0.58, 0.58, 0.045, 0, 0.74, -0.05, 32);    // 圆桌（木纹）
      CY(g, THREE, P.wood, 0.5, 0.5, 0.03, 0, 0.7, -0.05, 32);
      CY(g, THREE, P.black, 0.045, 0.045, 0.68, 0, 0.36, -0.05, 12);
      CY(g, THREE, P.black, 0.3, 0.33, 0.03, 0, 0.135, -0.05, 24);
      tableSetting(g, THREE, P, -0.28, -0.28, 0.765, 0.6);
      tableSetting(g, THREE, P, 0.3, -0.24, 0.765, -0.7);
      tableSetting(g, THREE, P, 0, 0.24, 0.765, Math.PI);
      CY(g, THREE, P.terra, 0.04, 0.05, 0.13, 0, 0.83, -0.05, 12);
      ICO(g, THREE, P.leaf2, 0.08, 0, 0.97, -0.05, 1, 0.85, 1, 0.3);
      chair(g, THREE, P, -0.55, 0.62, Math.PI + 0.35, P.fabric(0xe0a93e, 0.45, 0.45));
      chair(g, THREE, P, 0.55, 0.62, Math.PI - 0.35, P.fabric(0xe0a93e, 0.45, 0.45));
    },

    stool: function (g, THREE, P) {
      CY(g, THREE, P.leather(0x1e7350, 0.45, 0.45), 0.21, 0.21, 0.07, 0, 0.78, 0, 24); // 皮革坐垫
      CY(g, THREE, P.woodLight, 0.22, 0.2, 0.035, 0, 0.73, 0, 24);
      [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(function (p) {
        CY(g, THREE, P.woodDark, 0.02, 0.016, 0.74, p[0] * 1.12, 0.36, p[1] * 1.12, 10,
          p[1] > 0 ? 0.09 : -0.09, 0, p[0] > 0 ? -0.09 : 0.09);
      });
      TOR(g, THREE, P.brass, 0.19, 0.012, 0, 0.24, 0, Math.PI / 2);              // 脚踏圈
      TOR(g, THREE, P.greenDeep, 0.205, 0.014, 0, 0.815, 0, Math.PI / 2);         // 坐垫滚边
      SP(g, THREE, P.brass, 0.02, 0, 0.82, 0);                                    // 坐垫拉扣
      B(g, THREE, P.woodDark, 0.34, 0.03, 0.03, 0, 0.32, 0.17);                   // 腿间横档
      B(g, THREE, P.woodDark, 0.34, 0.03, 0.03, 0, 0.32, -0.17);
      B(g, THREE, P.woodDark, 0.03, 0.03, 0.34, -0.17, 0.42, 0);
      B(g, THREE, P.woodDark, 0.03, 0.03, 0.34, 0.17, 0.42, 0);
      B(g, THREE, P.wood, 0.035, 0.34, 0.035, -0.16, 0.97, -0.19, -0.1);
      B(g, THREE, P.wood, 0.035, 0.34, 0.035, 0.16, 0.97, -0.19, -0.1);
      B(g, THREE, P.woodLight, 0.38, 0.11, 0.03, 0, 1.12, -0.21, -0.1);          // 靠背
    },

    booth6: function (g, THREE, P) {
      boothBench(g, THREE, P, 2.62, -0.7, -1);
      boothBench(g, THREE, P, 2.62, 0.7, 1);
      tableRect(g, THREE, P, 1.95, 0.8, 0, 0);
      tableSetting(g, THREE, P, -0.62, -0.18, 0.765, 0);
      tableSetting(g, THREE, P, 0, -0.18, 0.765, 0);
      tableSetting(g, THREE, P, 0.62, -0.18, 0.765, 0);
      tableSetting(g, THREE, P, -0.62, 0.18, 0.765, Math.PI);
      tableSetting(g, THREE, P, 0.62, 0.18, 0.765, Math.PI);
      CY(g, THREE, P.teal, 0.04, 0.05, 0.14, 0, 0.84, 0.05, 12);
      ICO(g, THREE, P.leaf2, 0.085, 0, 0.99, 0.05, 1, 0.85, 1, 0.8);
      B(g, THREE, P.fabric(0xe0a93e, 0.35, 0.35), 0.34, 0.34, 0.1, -1.05, 0.68, -0.78, -0.15, 0, 0.12); // 抱枕
      B(g, THREE, P.fabric(0xc25e3a, 0.35, 0.35), 0.34, 0.34, 0.1, 1.05, 0.68, 0.78, 0.15, 0, -0.1);
    },

    table4: function (g, THREE, P) {
      tableRect(g, THREE, P, 1.02, 1.02, 0, 0);
      chair(g, THREE, P, 0, -0.72, 0);
      chair(g, THREE, P, 0, 0.72, Math.PI);
      chair(g, THREE, P, -0.72, 0, Math.PI / 2, P.fabric(0x2e8b8b, 0.45, 0.45));
      chair(g, THREE, P, 0.72, 0, -Math.PI / 2, P.fabric(0x2e8b8b, 0.45, 0.45));
      tableSetting(g, THREE, P, 0, -0.26, 0.765, 0);
      tableSetting(g, THREE, P, 0, 0.26, 0.765, Math.PI);
      tableSetting(g, THREE, P, -0.26, 0, 0.765, Math.PI / 2);
      tableSetting(g, THREE, P, 0.26, 0, 0.765, -Math.PI / 2);
      CY(g, THREE, P.white, 0.09, 0.07, 0.03, 0, 0.78, 0, 18);                   // 中央分享盘
      SP(g, THREE, P.mat(0xd96c3f, 0.8), 0.07, 0, 0.8, 0, 1, 0.5, 1);
    },

    stove: function (g, THREE, P) {
      B(g, THREE, P.steel, 2.9, 0.82, 0.82, 0, 0.45, -0.04);                     // 灶台主体
      B(g, THREE, P.steelDark, 2.94, 0.05, 0.88, 0, 0.885, -0.02);               // 台面
      B(g, THREE, P.steel, 2.9, 0.42, 0.05, 0, 1.12, -0.44);                     // 后挡板
      B(g, THREE, P.black, 2.8, 0.1, 0.7, 0, 0.05, -0.05);
      // 四眼灶头 + 炉架
      var burners = [[-1.05, -0.2], [-1.05, 0.18], [-0.35, -0.2], [0.35, 0.18]];
      burners.forEach(function (p) {
        CY(g, THREE, P.black, 0.17, 0.19, 0.035, p[0], 0.93, p[1], 24);
        CY(g, THREE, P.steelDark, 0.07, 0.09, 0.04, p[0], 0.95, p[1], 16);
        B(g, THREE, P.black, 0.36, 0.025, 0.045, p[0], 0.975, p[1]);
        B(g, THREE, P.black, 0.045, 0.025, 0.36, p[0], 0.975, p[1]);
      });
      // 炒锅
      var wok = SP(g, THREE, P.black, 0.21, -1.05, 1.06, 0.18, 1, 0.5, 1);
      wok.material = P.mat(0x33383d, 0.45, 0.6);
      SP(g, THREE, P.mat(0xe8a34c, 0.8), 0.16, -1.05, 1.1, 0.18, 1, 0.32, 1);
      CY(g, THREE, P.woodDark, 0.018, 0.018, 0.3, -0.78, 1.12, 0.3, 8, Math.PI / 2.4, 0, -0.7);
      // 汤锅
      CY(g, THREE, P.steel, 0.19, 0.17, 0.24, 0.35, 1.1, 0.18, 24);
      CY(g, THREE, P.steelDark, 0.2, 0.2, 0.03, 0.35, 1.235, 0.18, 24);
      SP(g, THREE, P.black, 0.035, 0.35, 1.27, 0.18);
      // 蒸笼
      CY(g, THREE, P.woodLight, 0.2, 0.2, 0.09, 1.05, 0.97, -0.15, 24);
      CY(g, THREE, P.wood, 0.2, 0.2, 0.09, 1.05, 1.06, -0.15, 24);
      CY(g, THREE, P.woodLight, 0.21, 0.16, 0.07, 1.05, 1.14, -0.15, 24);
      // 前面板：烤箱门 + 旋钮 + 指示灯
      [-0.95, 0, 0.95].forEach(function (x) {
        B(g, THREE, P.steelDark, 0.78, 0.5, 0.03, x, 0.42, 0.385);
        B(g, THREE, P.black, 0.6, 0.3, 0.015, x, 0.44, 0.405);
        CY(g, THREE, P.steel, 0.016, 0.016, 0.62, x, 0.72, 0.43, 10, 0, 0, Math.PI / 2);
      });
      for (var i = 0; i < 6; i++) {
        CY(g, THREE, P.black, 0.032, 0.032, 0.04, -1.15 + i * 0.46, 0.8, 0.4, 14, Math.PI / 2);
        SP(g, THREE, i % 2 ? P.redLamp : P.amberLamp, 0.014, -1.15 + i * 0.46, 0.86, 0.4).castShadow = false;
      }
      // 抽油烟机罩
      B(g, THREE, P.steel, 2.6, 0.08, 0.85, 0, 1.98, -0.05);
      B(g, THREE, P.steelDark, 2.6, 0.34, 0.06, 0, 1.8, 0.36, 0.5);
      B(g, THREE, P.steel, 0.7, 0.75, 0.55, 0, 2.4, -0.12);                       // 风管
      B(g, THREE, P.bulb, 2.2, 0.02, 0.05, 0, 1.93, 0.28).castShadow = false;     // 灶台灯带
    },

    fridge: function (g, THREE, P) {
      B(g, THREE, P.steel, 1.9, 1.95, 0.8, 0, 1.02, -0.05);                      // 柜体
      B(g, THREE, P.steelDark, 1.94, 0.08, 0.84, 0, 2.03, -0.05);                // 顶盖
      B(g, THREE, P.black, 1.8, 0.12, 0.7, 0, 0.06, -0.05);                      // 踢脚/散热
      for (var i = 0; i < 8; i++) B(g, THREE, P.steelDark, 0.16, 0.015, 0.01, -0.75 + i * 0.21, 0.06, 0.31);
      // 左门：不锈钢实门
      B(g, THREE, P.mat(0xc7d0d7, 0.28, 0.85), 0.88, 1.78, 0.04, -0.46, 1.06, 0.37);
      CY(g, THREE, P.steelDark, 0.018, 0.018, 0.85, -0.08, 1.15, 0.43, 10);
      B(g, THREE, P.screen, 0.2, 0.09, 0.015, -0.62, 1.72, 0.4).castShadow = false; // 温控屏
      B(g, THREE, P.neonTeal, 0.12, 0.03, 0.006, -0.62, 1.72, 0.41).castShadow = false;
      // 右门：玻璃门 + 内部层架食材
      B(g, THREE, P.steelDark, 0.88, 1.78, 0.04, 0.46, 1.06, 0.36);
      B(g, THREE, P.cream, 0.74, 1.6, 0.02, 0.46, 1.06, 0.3);
      var foodCols = [0xe4572e, 0xf2b134, 0x57a85e, 0xd94f6a, 0xf6efe3, 0x2e8b8b];
      for (var s = 0; s < 4; s++) {
        var sy = 0.45 + s * 0.4;
        B(g, THREE, P.steel, 0.72, 0.02, 0.05, 0.46, sy, 0.33);
        for (var j = 0; j < 4; j++) {
          var fx = 0.2 + j * 0.18;
          if ((s + j) % 3 === 0) bottle(g, THREE, P, fx, sy + 0.01, 0.33, foodCols[(s + j) % 6], 0.75);
          else B(g, THREE, P.mat(foodCols[(s * 2 + j) % 6], 0.7), 0.12, 0.16, 0.04, fx, sy + 0.09, 0.33);
        }
      }
      glassPanel(g, THREE, P, 0.74, 1.6, 0.015, 0.46, 1.06, 0.39);
      CY(g, THREE, P.steelDark, 0.018, 0.018, 0.85, 0.08, 1.15, 0.43, 10);
      B(g, THREE, P.bulb, 0.7, 0.02, 0.03, 0.46, 1.9, 0.35).castShadow = false;   // 柜内灯
    },

    prep: function (g, THREE, P) {
      B(g, THREE, P.steel, 1.95, 0.05, 0.85, 0, 0.88, 0);                        // 台面
      B(g, THREE, P.steelDark, 1.85, 0.04, 0.75, 0, 0.28, 0);                    // 下层板
      [[-0.9, -0.36], [0.9, -0.36], [-0.9, 0.36], [0.9, 0.36]].forEach(function (p) {
        CY(g, THREE, P.steel, 0.028, 0.028, 0.86, p[0], 0.44, p[1], 12);
        CY(g, THREE, P.black, 0.045, 0.05, 0.04, p[0], 0.02, p[1], 12);
      });
      B(g, THREE, P.woodLight, 0.62, 0.035, 0.42, -0.45, 0.925, 0.05);           // 砧板
      SP(g, THREE, P.mat(0x57a85e, 0.8), 0.09, -0.55, 0.97, 0.02, 1, 0.55, 1);   // 蔬菜堆
      SP(g, THREE, P.mat(0xe4572e, 0.7), 0.045, -0.38, 0.965, 0.12);
      SP(g, THREE, P.mat(0xe4572e, 0.7), 0.045, -0.3, 0.965, 0.02);
      B(g, THREE, P.steel, 0.2, 0.008, 0.045, -0.42, 0.95, -0.14, 0, 0.4);       // 刀身
      CY(g, THREE, P.woodDeep, 0.016, 0.016, 0.13, -0.28, 0.955, -0.19, 8, 0, 0, Math.PI / 2.3);
      // 备料盒一排
      var cols = [0xf2b134, 0xd94f6a, 0x7cb668, 0xf6efe3];
      for (var i = 0; i < 4; i++) {
        var bx = 0.18 + i * 0.24;
        B(g, THREE, P.steel, 0.2, 0.1, 0.26, bx, 0.955, -0.22);
        B(g, THREE, P.mat(cols[i], 0.85), 0.17, 0.03, 0.22, bx, 1.0, -0.22);
      }
      bowlFood(g, THREE, P, 0.55, 0.905, 0.22, 0xe8a34c, 1.1);
      bowlFood(g, THREE, P, 0.82, 0.905, 0.2, 0x57a85e, 0.95);
      // 下层：周转箱 + 叠盘
      B(g, THREE, P.teal, 0.55, 0.3, 0.4, -0.55, 0.45, 0);
      B(g, THREE, P.mustard, 0.55, 0.3, 0.4, 0.12, 0.45, 0);
      for (var k = 0; k < 5; k++) CY(g, THREE, P.white, 0.13, 0.1, 0.02, 0.72, 0.32 + k * 0.028, 0, 20);
      // 挂杆 + 吊挂厨具
      CY(g, THREE, P.steel, 0.014, 0.014, 1.7, 0, 1.62, -0.38, 10, 0, 0, Math.PI / 2);
      CY(g, THREE, P.steel, 0.014, 0.014, 0.72, -0.85, 1.26, -0.38, 8);
      CY(g, THREE, P.steel, 0.014, 0.014, 0.72, 0.85, 1.26, -0.38, 8);
      [-0.55, -0.15, 0.3].forEach(function (x, idx) {
        CY(g, THREE, P.steelDark, 0.01, 0.01, 0.16, x, 1.53, -0.38, 6);
        if (idx === 1) CY(g, THREE, P.steel, 0.09, 0.07, 0.03, x, 1.42, -0.38, 16, Math.PI / 2);
        else B(g, THREE, P.steel, 0.07, 0.16, 0.012, x, 1.4, -0.38);
      });
    },

    sink: function (g, THREE, P) {
      B(g, THREE, P.steel, 1.9, 0.78, 0.8, 0, 0.44, -0.04);
      B(g, THREE, P.steelDark, 1.96, 0.05, 0.88, 0, 0.855, -0.02);
      B(g, THREE, P.black, 1.8, 0.1, 0.68, 0, 0.05, -0.05);
      [-0.48, 0.48].forEach(function (x) {
        B(g, THREE, P.mat(0x5d686f, 0.35, 0.8), 0.78, 0.04, 0.58, x, 0.845, 0);   // 水槽盆
        B(g, THREE, P.mat(0x8fc7d9, 0.15, 0.1, { transparent: true, opacity: 0.75 }),
          0.68, 0.015, 0.48, x, 0.855, 0).castShadow = false;                     // 水面
        CY(g, THREE, P.steelDark, 0.045, 0.045, 0.012, x, 0.868, 0, 16);          // 下水口
        // 鹅颈龙头
        CY(g, THREE, P.steel, 0.022, 0.026, 0.34, x, 1.05, -0.34, 12);
        CY(g, THREE, P.steel, 0.018, 0.018, 0.3, x, 1.22, -0.2, 10, Math.PI / 2);
        CY(g, THREE, P.steel, 0.016, 0.019, 0.12, x, 1.16, -0.06, 10);
        B(g, THREE, P.redLamp, 0.05, 0.02, 0.03, x - 0.09, 0.92, -0.34);
        B(g, THREE, P.mat(0x3a7bd5, 0.5), 0.05, 0.02, 0.03, x + 0.09, 0.92, -0.34);
        B(g, THREE, P.steelDark, 0.72, 0.46, 0.025, x, 0.42, 0.375);              // 柜门
        CY(g, THREE, P.steel, 0.014, 0.014, 0.4, x, 0.68, 0.41, 8, 0, 0, Math.PI / 2);
      });
      // 沥水架 + 立盘
      B(g, THREE, P.steelDark, 0.5, 0.03, 0.34, 0.62, 0.9, 0.18);
      for (var i = 0; i < 4; i++) {
        CY(g, THREE, P.white, 0.11, 0.11, 0.012, 0.47 + i * 0.1, 1.0, 0.18, 20, 0.25, 0, Math.PI / 2);
      }
      bottle(g, THREE, P, -0.85, 0.88, -0.3, 0x7cb668, 0.8);                      // 洗洁精瓶
      SP(g, THREE, P.white, 0.05, -0.2, 0.9, 0.25, 1, 0.6, 1);                    // 泡沫
      SP(g, THREE, P.white, 0.04, 0.25, 0.9, -0.15, 1, 0.6, 1);
    },

    oven: function (g, THREE, P) {
      B(g, THREE, P.steel, 1.9, 1.7, 0.82, 0, 0.95, -0.04);
      B(g, THREE, P.steelDark, 1.94, 0.06, 0.86, 0, 1.83, -0.04);
      B(g, THREE, P.black, 1.8, 0.12, 0.7, 0, 0.06, -0.05);
      [0.55, 1.28].forEach(function (y, idx) {
        B(g, THREE, P.steelDark, 1.66, 0.6, 0.04, 0, y, 0.38);                   // 炉门框
        var win = B(g, THREE, P.mat(0x2a1c12, 0.2, 0.3,
          { emissive: 0xd96c1e, emissiveIntensity: idx ? 0.55 : 0.3 }),
          1.3, 0.36, 0.02, -0.08, y, 0.405);
        win.castShadow = false;                                                   // 炉内火光
        CY(g, THREE, P.steel, 0.018, 0.018, 1.5, 0, y + 0.36, 0.44, 10, 0, 0, Math.PI / 2);
        // 烤盘上的面包（透过炉窗示意）
        for (var i = 0; i < 3; i++) {
          SP(g, THREE, P.mat(0xd99a4e, 0.8), 0.09, -0.5 + i * 0.42, y - 0.08, 0.42, 1.3, 0.62, 0.8);
        }
      });
      // 控制面板
      B(g, THREE, P.black, 1.66, 0.16, 0.03, 0, 1.68, 0.39);
      B(g, THREE, P.screen, 0.34, 0.09, 0.012, -0.5, 1.68, 0.41).castShadow = false;
      B(g, THREE, P.amberLamp, 0.2, 0.035, 0.006, -0.5, 1.68, 0.42).castShadow = false;
      for (var k = 0; k < 4; k++) {
        CY(g, THREE, P.steelDark, 0.035, 0.035, 0.04, 0.05 + k * 0.24, 1.68, 0.41, 14, Math.PI / 2);
      }
      // 顶部烤盘架 + 面包
      B(g, THREE, P.steelDark, 0.8, 0.03, 0.5, -0.45, 1.88, -0.05);
      for (var j = 0; j < 4; j++) {
        SP(g, THREE, P.mat(0xe2b87f, 0.8), 0.085, -0.72 + (j % 2) * 0.42, 1.95, -0.16 + Math.floor(j / 2) * 0.24, 1.35, 0.65, 0.85);
      }
      CY(g, THREE, P.steel, 0.16, 0.14, 0.2, 0.6, 1.96, -0.1, 20);               // 顶部汤桶
    },

    cashier: function (g, THREE, P) {
      counterBody(g, THREE, P, 2.9, 1.08, 0.85, P.woodDark, P.marbleTop(2.9, 0.85));
      slatFront(g, THREE, P, 2.7, 0.82, 0.42, P.wood);                            // 木格栅前脸
      B(g, THREE, P.brass, 2.7, 0.035, 0.02, 0, 1.0, 0.435);                      // 黄铜收边
      CY(g, THREE, P.brass, 0.016, 0.016, 2.6, 0, 0.18, 0.47, 10, 0, 0, Math.PI / 2); // 脚踏杆
      // POS 收银机
      B(g, THREE, P.black, 0.34, 0.04, 0.26, -0.75, 1.1, -0.05);
      CY(g, THREE, P.black, 0.025, 0.025, 0.3, -0.75, 1.26, -0.12, 10);
      var scr = B(g, THREE, P.black, 0.52, 0.36, 0.03, -0.75, 1.48, -0.08, -0.12);
      var face = B(g, THREE, P.screen, 0.47, 0.31, 0.008, -0.75, 1.485, -0.062, -0.12);
      face.castShadow = false;
      for (var i = 0; i < 3; i++) {
        B(g, THREE, P.mat([0xf2b134, 0x57a85e, 0xf6efe3][i], 0.6),
          0.11, 0.07, 0.006, -0.9 + i * 0.15, 1.44, -0.055, -0.12).castShadow = false;
      }
      B(g, THREE, P.white, 0.34, 0.035, 0.006, -0.75, 1.6, -0.07, -0.12).castShadow = false;
      // 客显小屏 + 扫码枪 + 小票机
      B(g, THREE, P.black, 0.2, 0.14, 0.02, -0.25, 1.32, 0.12, -0.15, 0.3);
      B(g, THREE, P.screen, 0.17, 0.11, 0.006, -0.245, 1.325, 0.135, -0.15, 0.3).castShadow = false;
      CY(g, THREE, P.black, 0.02, 0.025, 0.16, -0.25, 1.16, 0.1, 10);
      B(g, THREE, P.white, 0.2, 0.13, 0.24, 0.15, 1.15, -0.12);                   // 小票机
      B(g, THREE, P.white, 0.11, 0.16, 0.006, 0.15, 1.28, -0.05, 0.35);           // 小票纸
      B(g, THREE, P.black, 0.1, 0.16, 0.03, 0.5, 1.18, 0.15, -0.5, -0.3);        // 刷卡机
      B(g, THREE, P.screen, 0.07, 0.06, 0.006, 0.49, 1.22, 0.17, -0.5, -0.3).castShadow = false;
      // 台面陈设：菜单立牌、绿植、纸巾盒、杯架
      B(g, THREE, P.greenDeep, 0.3, 0.4, 0.02, 1.05, 1.3, -0.18, -0.08);
      B(g, THREE, P.cream, 0.24, 0.05, 0.006, 1.05, 1.42, -0.165, -0.08);
      B(g, THREE, P.cream, 0.24, 0.03, 0.006, 1.05, 1.3, -0.16, -0.08);
      B(g, THREE, P.cream, 0.24, 0.03, 0.006, 1.05, 1.2, -0.155, -0.08);
      CY(g, THREE, P.terra, 0.07, 0.055, 0.11, 0.78, 1.14, 0.18, 14);
      ICO(g, THREE, P.leaf2, 0.1, 0.78, 1.3, 0.18, 1, 0.85, 1, 0.5);
      B(g, THREE, P.wood, 0.24, 0.09, 0.13, 1.25, 1.13, 0.15);
      B(g, THREE, P.white, 0.16, 0.05, 0.02, 1.25, 1.19, 0.15, 0.2);
      for (var c = 0; c < 3; c++) CY(g, THREE, P.white, 0.04, 0.033, 0.09, -1.25, 1.13 + c * 0.055, 0.15, 14);
      // 后排高柜台面绿植带
      B(g, THREE, P.woodDark, 2.9, 0.06, 0.22, 0, 1.28, -0.36);
      B(g, THREE, P.wood, 0.05, 0.2, 0.18, -1.35, 1.18, -0.36);
      B(g, THREE, P.wood, 0.05, 0.2, 0.18, 1.35, 1.18, -0.36);
      for (var p = 0; p < 5; p++) ICO(g, THREE, p % 2 ? P.leaf2 : P.leaf1, 0.11, -1.1 + p * 0.55, 1.4, -0.36, 1.25, 0.75, 0.9, p);
    },

    bar: function (g, THREE, P) {
      counterBody(g, THREE, P, 2.9, 1.1, 0.85, P.greenDeep, P.woodTop(2.9, 0.85));
      // 墨绿瓷砖前脸（横向砖缝）
      for (var r = 0; r < 4; r++) {
        B(g, THREE, r % 2 ? P.green : P.greenSoft, 2.78, 0.19, 0.02, 0, 0.22 + r * 0.21, 0.405);
      }
      B(g, THREE, P.brass, 2.78, 0.03, 0.02, 0, 1.02, 0.41);
      CY(g, THREE, P.brass, 0.016, 0.016, 2.6, 0, 0.2, 0.47, 10, 0, 0, Math.PI / 2);
      // 后排酒架
      B(g, THREE, P.woodDark, 2.7, 0.05, 0.3, 0, 1.62, -0.32);
      B(g, THREE, P.woodDark, 2.7, 0.05, 0.3, 0, 1.98, -0.32);
      [-1.3, 1.3].forEach(function (x) { B(g, THREE, P.woodDark, 0.05, 1.0, 0.28, x, 1.6, -0.32); });
      var cols = [0x2c6e3e, 0xb87347, 0x8a2f3a, 0x2e8b8b, 0xf2b134, 0x27435f];
      for (var i = 0; i < 7; i++) bottle(g, THREE, P, -1.08 + i * 0.36, 1.645, -0.32, cols[i % 6], 1);
      for (var j = 0; j < 6; j++) bottle(g, THREE, P, -0.9 + j * 0.36, 2.005, -0.32, cols[(j + 3) % 6], 0.9);
      B(g, THREE, P.bulb, 2.5, 0.018, 0.04, 0, 1.58, -0.2).castShadow = false;    // 酒架灯带
      // 啤酒龙头组
      B(g, THREE, P.steelDark, 0.7, 0.06, 0.22, -0.7, 1.13, -0.05);
      [-0.92, -0.7, -0.48].forEach(function (x, idx) {
        CY(g, THREE, P.brass, 0.02, 0.024, 0.26, x, 1.28, -0.12, 10);
        CY(g, THREE, P.brass, 0.014, 0.014, 0.14, x, 1.4, -0.05, 8, Math.PI / 2);
        CY(g, THREE, P.woodDeep, 0.016, 0.02, 0.11, x, 1.47, -0.12, 8);
        SP(g, THREE, P.mat(cols[idx * 2], 0.6), 0.028, x, 1.54, -0.12);
      });
      // 台面：酒杯、调酒壶、果盘
      [-0.15, 0.05, 0.25].forEach(function (x) {
        CY(g, THREE, P.glassWarm, 0.04, 0.03, 0.11, x, 1.16, 0.18, 14).castShadow = false;
        CY(g, THREE, P.mat(0xf2b134, 0.4), 0.035, 0.028, 0.07, x, 1.145, 0.18, 14);
      });
      CY(g, THREE, P.steel, 0.05, 0.065, 0.2, 0.65, 1.21, 0.05, 16);              // 调酒壶
      CY(g, THREE, P.steelDark, 0.035, 0.045, 0.06, 0.65, 1.34, 0.05, 14);
      CY(g, THREE, P.wood, 0.19, 0.13, 0.07, 1.1, 1.145, 0.08, 20);               // 果盘
      SP(g, THREE, P.mat(0xf28c28, 0.7), 0.055, 1.02, 1.21, 0.05);
      SP(g, THREE, P.mat(0xd94f6a, 0.7), 0.055, 1.16, 1.21, 0.12);
      SP(g, THREE, P.mat(0xf2d13c, 0.7), 0.05, 1.1, 1.25, 0.02);
      // 吊杯架
      CY(g, THREE, P.brass, 0.012, 0.012, 1.6, 0.55, 2.28, -0.05, 8, 0, 0, Math.PI / 2);
      CY(g, THREE, P.black, 0.008, 0.008, 0.5, -0.2, 2.53, -0.05, 6);
      CY(g, THREE, P.black, 0.008, 0.008, 0.5, 1.3, 2.53, -0.05, 6);
      for (var w = 0; w < 5; w++) {
        var gx = -0.05 + w * 0.3;
        CY(g, THREE, P.glassWarm, 0.008, 0.008, 0.09, gx, 2.23, -0.05, 6).castShadow = false;
        SP(g, THREE, P.glassWarm, 0.045, gx, 2.14, -0.05, 1, 1.15, 1).castShadow = false;
      }
    },

    display: function (g, THREE, P) {
      B(g, THREE, P.woodDark, 1.9, 0.55, 0.78, 0, 0.3, -0.03);                   // 底柜
      slatFront(g, THREE, P, 1.75, 0.4, 0.37, P.wood);
      B(g, THREE, P.marbleTop(1.9, 0.8), 1.96, 0.045, 0.84, 0, 0.6, -0.02);
      B(g, THREE, P.black, 1.8, 0.08, 0.68, 0, 0.04, -0.04);
      // 玻璃罩（前/顶/两侧）+ 金属边框
      glassPanel(g, THREE, P, 1.84, 0.72, 0.015, 0, 0.99, 0.36);
      var top = glassPanel(g, THREE, P, 1.84, 0.015, 0.72, 0, 1.36, 0);
      glassPanel(g, THREE, P, 0.015, 0.72, 0.72, -0.92, 0.99, 0);
      glassPanel(g, THREE, P, 0.015, 0.72, 0.72, 0.92, 0.99, 0);
      B(g, THREE, P.cream, 1.84, 0.72, 0.03, 0, 0.99, -0.36);                    // 背板
      [[-0.92, 0.36], [0.92, 0.36], [-0.92, -0.36], [0.92, -0.36]].forEach(function (p) {
        B(g, THREE, P.brass, 0.035, 0.76, 0.035, p[0], 0.99, p[1]);
      });
      B(g, THREE, P.brass, 1.88, 0.04, 0.04, 0, 1.38, 0.36);
      B(g, THREE, P.bulb, 1.7, 0.02, 0.04, 0, 1.33, 0.28).castShadow = false;     // 柜内灯
      // 两层层板 + 甜品
      var cakeCols = [0xf6c6d8, 0xf2b134, 0x8a5a34, 0xf6efe3, 0xd94f6a, 0x7cb668, 0xe8a34c, 0xc9a0dc];
      [0.64, 1.0].forEach(function (sy, layer) {
        B(g, THREE, P.white, 1.78, 0.025, 0.64, 0, sy, 0);
        for (var i = 0; i < 4; i++) {
          var cx = -0.66 + i * 0.44;
          CY(g, THREE, P.white, 0.14, 0.11, 0.02, cx, sy + 0.025, 0.02, 20);     // 蛋糕托
          CY(g, THREE, P.mat(cakeCols[(layer * 4 + i) % 8], 0.65), 0.11, 0.115, 0.11, cx, sy + 0.09, 0.02, 20);
          CY(g, THREE, P.white, 0.112, 0.112, 0.025, cx, sy + 0.145, 0.02, 20);  // 奶油顶
          SP(g, THREE, P.mat(0xc22f4a, 0.5), 0.028, cx, sy + 0.185, 0.02);       // 樱桃
          B(g, THREE, P.cream, 0.12, 0.07, 0.008, cx, sy + 0.06, 0.3, -0.25);    // 价签牌
        }
      });
      // 顶部绿植 + 小招牌
      CY(g, THREE, P.terra, 0.08, 0.06, 0.12, -0.72, 1.46, -0.1, 14);
      ICO(g, THREE, P.leaf2, 0.13, -0.72, 1.62, -0.1, 1, 0.85, 1, 0.7);
      B(g, THREE, P.greenDeep, 0.62, 0.2, 0.03, 0.35, 1.52, -0.12);
      B(g, THREE, P.cream, 0.44, 0.05, 0.008, 0.35, 1.55, -0.1);
      B(g, THREE, P.mustard, 0.3, 0.035, 0.008, 0.35, 1.45, -0.1);
      B(g, THREE, P.woodDark, 0.04, 0.14, 0.04, 0.1, 1.44, -0.12);
      B(g, THREE, P.woodDark, 0.04, 0.14, 0.04, 0.6, 1.44, -0.12);
    },

    pickup: function (g, THREE, P) {
      counterBody(g, THREE, P, 1.9, 0.95, 0.8, P.wood, P.marbleTop(1.9, 0.8));
      slatFront(g, THREE, P, 1.75, 0.68, 0.4, P.woodLight);
      B(g, THREE, P.green, 1.78, 0.14, 0.02, 0, 0.82, 0.405);                    // 墨绿腰线
      // 上层保温架 + 保温灯
      [-0.88, 0.88].forEach(function (x) { B(g, THREE, P.steelDark, 0.045, 0.75, 0.045, x, 1.32, -0.28); });
      B(g, THREE, P.steel, 1.9, 0.04, 0.55, 0, 1.7, -0.08);
      B(g, THREE, P.steelDark, 1.9, 0.1, 0.03, 0, 1.64, 0.19);
      [-0.6, 0, 0.6].forEach(function (x) {
        CY(g, THREE, P.copper, 0.035, 0.13, 0.14, x, 1.58, -0.05, 20);           // 保温灯罩
        SP(g, THREE, P.amberLamp, 0.04, x, 1.52, -0.05).castShadow = false;
      });
      // 出餐托盘 + 餐品
      [-0.6, 0, 0.6].forEach(function (x, idx) {
        B(g, THREE, P.woodDark, 0.48, 0.025, 0.36, x, 0.99, 0.05);
        bowlFood(g, THREE, P, x - 0.1, 1.0, 0.02, [0xe8a34c, 0xd96c3f, 0x57a85e][idx], 1.15);
        CY(g, THREE, P.white, 0.09, 0.07, 0.018, x + 0.14, 1.01, 0.1, 18);
        SP(g, THREE, P.mat(0xf2d13c, 0.8), 0.06, x + 0.14, 1.03, 0.1, 1, 0.45, 1);
        B(g, THREE, P.white, 0.09, 0.13, 0.006, x + 0.16, 1.09, -0.1, -0.2);     // 餐牌
      });
      // 上层待取餐 + 小票轨
      bowlFood(g, THREE, P, -0.55, 1.72, -0.1, 0xe4572e, 1);
      bowlFood(g, THREE, P, 0.1, 1.72, -0.05, 0xf2b134, 1);
      B(g, THREE, P.woodDark, 0.44, 0.025, 0.32, 0.62, 1.735, -0.08);
      bowlFood(g, THREE, P, 0.62, 1.75, -0.08, 0x7cb668, 1);
      CY(g, THREE, P.steel, 0.012, 0.012, 1.7, 0, 1.56, 0.24, 8, 0, 0, Math.PI / 2);
      for (var i = 0; i < 5; i++) {
        B(g, THREE, P.white, 0.09, 0.14, 0.005, -0.68 + i * 0.34, 1.48, 0.24, 0.06, 0, (i % 2 ? 0.05 : -0.05));
      }
      // 取餐号牌
      B(g, THREE, P.greenDeep, 0.34, 0.24, 0.025, 0.72, 1.92, -0.08);
      B(g, THREE, P.cream, 0.2, 0.1, 0.008, 0.72, 1.94, -0.062);
      B(g, THREE, P.mustard, 0.26, 0.035, 0.008, 0.72, 1.83, -0.062);
    },

    shelf: function (g, THREE, P) {
      // 隔断绿植书架：原木框架三层
      [-0.92, 0.92].forEach(function (x) { B(g, THREE, P.woodDark, 0.06, 1.85, 0.4, x, 0.925, 0); });
      B(g, THREE, P.woodDark, 1.9, 0.06, 0.42, 0, 1.88, 0);
      B(g, THREE, P.woodDark, 1.9, 0.08, 0.42, 0, 0.04, 0);
      var shelfY = [0.12, 0.72, 1.28];
      shelfY.forEach(function (y) { B(g, THREE, P.woodPanel(1.8, 0.4), 1.8, 0.045, 0.38, 0, y, 0); });
      var bookCols = [0xc25e3a, 0x27435f, 0x2a7d57, 0xe0a93e, 0x8a5a34, 0xd94f6a, 0x2e8b8b, 0xf6efe3];
      // 下层书
      var bx = -0.78;
      for (var i = 0; i < 9; i++) {
        var bw = 0.045 + (i % 3) * 0.014, bh = 0.3 + (i % 4) * 0.035;
        B(g, THREE, P.mat(bookCols[i % 8], 0.8), bw, bh, 0.24, bx + bw / 2, 0.145 + bh / 2, 0.02,
          0, 0, i === 8 ? -0.16 : 0);
        bx += bw + 0.012;
      }
      CY(g, THREE, P.teal, 0.07, 0.05, 0.2, 0.55, 0.245, 0, 14);                  // 花瓶
      ICO(g, THREE, P.leaf4, 0.11, 0.55, 0.45, 0, 1, 0.9, 1, 1.3);
      B(g, THREE, P.woodLight, 0.3, 0.22, 0.26, 0.82, 0.255, 0);                  // 收纳盒
      // 中层：横叠书 + 摆件 + 小盆栽
      for (var j = 0; j < 3; j++) {
        B(g, THREE, P.mat(bookCols[(j + 3) % 8], 0.8), 0.34, 0.045, 0.25, -0.6, 0.765 + j * 0.048, 0, 0, j * 0.12);
      }
      CY(g, THREE, P.brass, 0.09, 0.11, 0.03, -0.05, 0.76, 0, 18);                // 摆件底座
      TOR(g, THREE, P.brass, 0.11, 0.022, -0.05, 0.9, 0, 0, 0.4);
      CY(g, THREE, P.terra, 0.085, 0.065, 0.14, 0.45, 0.815, 0, 14);
      foliage(g, THREE, P, 0.45, 1.02, 0, 0.55);
      B(g, THREE, P.cream, 0.26, 0.34, 0.03, 0.78, 0.915, -0.05, -0.06, -0.15);   // 相框
      B(g, THREE, P.teal, 0.19, 0.26, 0.008, 0.78, 0.915, -0.03, -0.06, -0.15);
      // 上层书 + 垂吊绿植
      bx = -0.78;
      for (var k = 0; k < 7; k++) {
        var kw = 0.05 + (k % 2) * 0.016, kh = 0.28 + (k % 3) * 0.04;
        B(g, THREE, P.mat(bookCols[(k + 5) % 8], 0.8), kw, kh, 0.24, bx + kw / 2, 1.305 + kh / 2, 0.02);
        bx += kw + 0.012;
      }
      CY(g, THREE, P.white, 0.1, 0.08, 0.16, 0.62, 1.385, 0, 16);
      foliage(g, THREE, P, 0.62, 1.58, 0, 0.7);
      ICO(g, THREE, P.leaf2, 0.1, 0.5, 1.32, 0.2, 0.8, 1.3, 0.8, 0.4);            // 垂藤
      ICO(g, THREE, P.leaf4, 0.08, 0.74, 1.26, 0.2, 0.8, 1.4, 0.8, 1.1);
      // 顶层绿植带
      for (var p = 0; p < 4; p++) {
        CY(g, THREE, p % 2 ? P.terra : P.cream, 0.09, 0.07, 0.13, -0.66 + p * 0.44, 1.975, 0, 14);
        ICO(g, THREE, p % 2 ? P.leaf1 : P.leaf2, 0.15, -0.66 + p * 0.44, 2.14, 0, 1.15, 0.8, 1, p * 0.9);
      }
    },

    plant: function (g, THREE, P) {
      CY(g, THREE, P.cream, 0.3, 0.23, 0.5, 0, 0.25, 0, 22);                     // 大花盆
      CY(g, THREE, P.terra, 0.31, 0.31, 0.07, 0, 0.5, 0, 22);
      CY(g, THREE, P.soil, 0.27, 0.27, 0.04, 0, 0.52, 0, 22);
      CY(g, THREE, P.woodDeep, 0.035, 0.055, 0.85, 0, 0.92, 0, 12);               // 主干
      CY(g, THREE, P.woodDeep, 0.02, 0.03, 0.55, 0.16, 1.35, 0.05, 8, 0, 0, -0.5); // 分枝
      CY(g, THREE, P.woodDeep, 0.018, 0.028, 0.5, -0.15, 1.32, -0.04, 8, 0.15, 0, 0.55);
      foliage(g, THREE, P, 0, 1.72, 0, 1.25);
      foliage(g, THREE, P, 0.34, 1.5, 0.12, 0.75);
      foliage(g, THREE, P, -0.32, 1.46, -0.1, 0.7);
      // 盆边小石与苔藓
      SP(g, THREE, P.mat(0xb9c2c9, 0.9), 0.05, 0.16, 0.55, 0.1, 1, 0.6, 1);
      ICO(g, THREE, P.leaf4, 0.07, -0.14, 0.55, 0.12, 1.2, 0.5, 1, 0.3);
    },

    planter: function (g, THREE, P) {
      B(g, THREE, P.woodDark, 1.9, 0.5, 0.55, 0, 0.28, 0);                       // 花箱
      slatFront(g, THREE, P, 1.8, 0.36, 0.285, P.wood);
      B(g, THREE, P.woodLight, 1.96, 0.05, 0.62, 0, 0.555, 0);                    // 箱口压边
      B(g, THREE, P.soil, 1.8, 0.04, 0.48, 0, 0.56, 0);
      B(g, THREE, P.black, 1.8, 0.07, 0.48, 0, 0.035, 0);
      // 灌木丛 + 小花
      var flowerCols = [0xd94f6a, 0xf2b134, 0xf6efe3, 0xe4572e];
      for (var i = 0; i < 5; i++) {
        var px = -0.72 + i * 0.36;
        ICO(g, THREE, i % 2 ? P.leaf2 : P.leaf1, 0.21, px, 0.78, (i % 2 ? 0.06 : -0.05), 1.15, 0.85, 1, i * 0.8);
        ICO(g, THREE, P.leaf4, 0.13, px + 0.1, 0.92, 0.04, 1, 0.8, 1, i);
        for (var f = 0; f < 3; f++) {
          SP(g, THREE, P.mat(flowerCols[(i + f) % 4], 0.7), 0.028,
            px - 0.1 + f * 0.1, 0.9 + (f % 2) * 0.05, 0.16);
        }
      }
      // 后排格栅隔断
      for (var s = 0; s < 9; s++) {
        B(g, THREE, P.wood, 0.045, 0.85, 0.045, -0.84 + s * 0.21, 0.95, -0.24);
      }
      B(g, THREE, P.woodDark, 1.85, 0.05, 0.06, 0, 1.39, -0.24);
      ICO(g, THREE, P.leaf2, 0.12, -0.6, 1.3, -0.18, 1.3, 0.7, 0.8, 0.5);          // 藤蔓
      ICO(g, THREE, P.leaf4, 0.1, 0.35, 1.34, -0.18, 1.4, 0.65, 0.8, 1.2);
    },

    sofa: function (g, THREE, P) {
      B(g, THREE, P.greenDeep, 1.86, 0.34, 0.82, 0, 0.3, 0);                     // 底座
      [-0.44, 0.44].forEach(function (x, i) {
        B(g, THREE, P.fabric(i ? 0x2f9e68 : 0x1e7350, 0.85, 0.7), 0.8, 0.16, 0.66, x, 0.53, 0.04); // 织物坐垫
        B(g, THREE, P.fabric(i ? 0x1e7350 : 0x2f9e68, 0.85, 0.5), 0.8, 0.48, 0.16, x, 0.82, -0.3, -0.12); // 织物靠背垫
      });
      B(g, THREE, P.greenDeep, 1.86, 0.55, 0.16, 0, 0.72, -0.38);                 // 靠背框
      [-0.88, 0.88].forEach(function (x) {
        B(g, THREE, P.green, 0.18, 0.34, 0.82, x, 0.62, 0);                       // 扶手
        B(g, THREE, P.woodLight, 0.2, 0.035, 0.84, x, 0.805, 0);                  // 扶手木面
      });
      [[-0.8, -0.32], [0.8, -0.32], [-0.8, 0.32], [0.8, 0.32]].forEach(function (p) {
        CY(g, THREE, P.woodDark, 0.025, 0.018, 0.15, p[0], 0.075, p[1], 10);
      });
      B(g, THREE, P.fabric(0xe0a93e, 0.38, 0.38), 0.36, 0.36, 0.11, -0.58, 0.72, -0.18, -0.18, 0.1, 0.14); // 抱枕
      B(g, THREE, P.fabric(0xf8f1e4, 0.38, 0.38), 0.36, 0.36, 0.11, 0.58, 0.72, -0.18, -0.18, -0.08, -0.12);
      B(g, THREE, P.fabric(0xc25e3a, 0.55, 0.75), 0.5, 0.05, 0.7, 0.62, 0.63, 0.12, 0, 0.08); // 搭毯
      B(g, THREE, P.cream, 0.5, 0.02, 0.12, 0.62, 0.665, -0.12, 0, 0.08);
    },

    pendant: function (g, THREE, P) {
      // 吊灯组：三盏错落，灯罩下沿约 2.4m
      pendantLamp(g, THREE, P, 0, 0, 2.42, 3.45, P.greenDeep);
      pendantLamp(g, THREE, P, -0.3, 0.18, 2.58, 3.45, P.brass);
      pendantLamp(g, THREE, P, 0.3, -0.16, 2.3, 3.45, P.black);
      CY(g, THREE, P.black, 0.14, 0.16, 0.045, 0, 3.45, 0, 18);                   // 吸顶盘
      // 灯下地面一圈暖光池，桌面跟着亮起来
      var poolMat = new THREE.MeshBasicMaterial({
        color: 0xffc98a, transparent: true, opacity: 0.13,
        depthWrite: false, blending: THREE.AdditiveBlending
      });
      poolMat.userData.d3Glow = 'pool';
      poolMat.userData.d3GlowBase = 0.13;
      var pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 28), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.02, 0);
      g.add(pool);
    },

    brandwall: function (g, THREE, P) {
      // 贴墙板 + 字牌，占地后部立墙，正面 +z
      B(g, THREE, P.woodDark, 2.95, 0.16, 0.5, 0, 0.08, -0.2);                   // 基座
      B(g, THREE, P.fabric(0x155c3d, 2.9, 2.6), 2.9, 2.6, 0.14, 0, 1.46, -0.36);    // 墨绿织物墙板
      for (var i = 0; i < 12; i++) {                                              // 木格栅饰面
        B(g, THREE, P.wood, 0.07, 2.6, 0.04, -1.32 + i * 0.24, 1.46, -0.27);
      }
      B(g, THREE, P.brass, 2.94, 0.05, 0.18, 0, 2.79, -0.36);                     // 顶部金边
      B(g, THREE, P.woodLight, 2.94, 0.07, 0.2, 0, 0.19, -0.36);
      // 字牌
      B(g, THREE, P.cream, 1.9, 0.72, 0.06, 0, 1.95, -0.2);
      B(g, THREE, P.brass, 1.98, 0.8, 0.03, 0, 1.95, -0.235);
      var tex = signTexture(THREE, '行无疆', 'XING WU JIANG', '#f6efe3', '#174f36', '#c9a24b', false);
      if (tex) {
        var signMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
        PLANE(g, THREE, signMat, 1.86, 0.7, 0, 1.95, -0.165);
      } else {
        B(g, THREE, P.greenDeep, 0.9, 0.3, 0.01, 0, 2.02, -0.165);
        B(g, THREE, P.brass, 0.5, 0.04, 0.01, 0, 1.78, -0.165);
      }
      // 壁灯
      [-1.15, 1.15].forEach(function (x) {
        CY(g, THREE, P.brass, 0.015, 0.015, 0.22, x, 1.95, -0.14, 8, Math.PI / 2);
        CY(g, THREE, P.brass, 0.05, 0.1, 0.13, x, 1.88, -0.03, 16);
        SP(g, THREE, P.bulb, 0.035, x, 1.83, -0.03).castShadow = false;
      });
      // 墙下绿植槽 + 射灯
      B(g, THREE, P.woodDark, 2.5, 0.3, 0.36, 0, 0.31, -0.12);
      for (var p = 0; p < 6; p++) {
        ICO(g, THREE, p % 2 ? P.leaf2 : P.leaf1, 0.15, -1.05 + p * 0.42, 0.56, -0.12, 1.2, 0.75, 0.95, p * 0.7);
      }
      [-0.9, 0, 0.9].forEach(function (x) {
        CY(g, THREE, P.black, 0.035, 0.045, 0.09, x, 0.2, 0.28, 12, -0.7);
        SP(g, THREE, P.bulb, 0.025, x, 0.24, 0.31).castShadow = false;
      });
    },

    neon: function (g, THREE, P) {
      // 招牌灯：深色背板 + 霓虹灯管边框 + 发光字
      [-0.82, 0.82].forEach(function (x) {
        CY(g, THREE, P.black, 0.03, 0.03, 1.15, x, 0.575, -0.1, 10);              // 立柱
        CY(g, THREE, P.black, 0.14, 0.16, 0.04, x, 0.02, -0.1, 16);
      });
      B(g, THREE, P.mat(0x1c2b3a, 0.6, 0.2), 1.95, 0.95, 0.07, 0, 1.62, -0.12);   // 背板
      B(g, THREE, P.woodDark, 2.0, 0.06, 0.1, 0, 2.13, -0.12);
      // 霓虹灯管边框
      var tube = 0.016;
      CY(g, THREE, P.neonPink, tube, tube, 1.8, 0, 2.02, -0.06, 8, 0, 0, Math.PI / 2).castShadow = false;
      CY(g, THREE, P.neonPink, tube, tube, 1.8, 0, 1.22, -0.06, 8, 0, 0, Math.PI / 2).castShadow = false;
      CY(g, THREE, P.neonPink, tube, tube, 0.8, -0.9, 1.62, -0.06, 8).castShadow = false;
      CY(g, THREE, P.neonPink, tube, tube, 0.8, 0.9, 1.62, -0.06, 8).castShadow = false;
      TOR(g, THREE, P.neonTeal, 0.17, 0.014, -0.58, 1.68, -0.06).castShadow = false; // 圆环灯
      CY(g, THREE, P.neonTeal, 0.012, 0.012, 0.85, 0.32, 1.36, -0.06, 8, 0, 0, Math.PI / 2).castShadow = false;
      var tex = signTexture(THREE, '行无疆', null, null, '#ff8fc0', null, true);
      if (tex) {
        var neonMat = new THREE.MeshStandardMaterial({
          map: tex, transparent: true, roughness: 0.5,
          emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.9, depthWrite: false
        });
        neonMat.userData.d3Glow = 'neon';
        neonMat.userData.d3GlowBase = 0.9;
        var plane = PLANE(g, THREE, neonMat, 1.15, 0.43, 0.28, 1.72, -0.055);
        plane.receiveShadow = false;
      } else {
        B(g, THREE, P.neonPink, 0.85, 0.22, 0.015, 0.28, 1.72, -0.06).castShadow = false;
      }
      // 底部小绿植
      pottedPlant(g, THREE, P, -0.82, 0.22, 0.55, P.cream);
      pottedPlant(g, THREE, P, 0.82, 0.22, 0.55, P.terra);
    }    ,

    boothScreen: function (g, THREE, P) {
      // 包间隔断：原木立柱横梁 + 格栅 + 磨砂玻璃，下半截实木裙板，
      // 脚下花槽，正面挂一盏小壁灯，隔出包间又不挡光
      [-0.94, 0.94].forEach(function (x) {
        B(g, THREE, P.woodDark, 0.09, 2.16, 0.09, x, 1.08, -0.05);              // 立柱
        CY(g, THREE, P.brass, 0.055, 0.065, 0.05, x, 0.025, -0.05, 14);         // 柱脚铜套
        SP(g, THREE, P.brass, 0.045, x, 2.2, -0.05);                            // 柱头铜球
      });
      B(g, THREE, P.woodDark, 1.97, 0.09, 0.1, 0, 2.12, -0.05);                 // 顶梁
      B(g, THREE, P.brass, 1.97, 0.025, 0.11, 0, 2.06, -0.05);                  // 顶梁金线
      B(g, THREE, P.wood, 1.82, 0.06, 0.06, 0, 1.02, -0.05);                    // 中横档
      // 上半截：竖格栅疏密相间，两侧磨砂玻璃透光
      for (var i = 0; i < 11; i++) {
        var sx = -0.8 + i * 0.16;
        if (i === 0 || i === 10) continue;                                      // 两端让给玻璃
        B(g, THREE, P.wood, 0.035, 1.0, 0.035, sx, 1.55, -0.05);
      }
      [-0.72, 0.72].forEach(function (x) {
        glassPanel(g, THREE, P, 0.34, 0.98, 0.015, x, 1.55, -0.05);
        B(g, THREE, P.woodLight, 0.38, 0.035, 0.045, x, 2.05, -0.05);
        B(g, THREE, P.woodLight, 0.38, 0.035, 0.045, x, 1.05, -0.05);
      });
      // 中央圆月洞景：铜环 + 绿植剪影，包间一眼有景
      TOR(g, THREE, P.brass, 0.3, 0.02, 0, 1.58, -0.03);
      ICO(g, THREE, P.leaf1, 0.2, -0.08, 1.52, -0.09, 1.15, 0.9, 0.55, 0.5);
      ICO(g, THREE, P.leaf4, 0.14, 0.14, 1.68, -0.09, 1.1, 0.85, 0.5, 1.4);
      CY(g, THREE, P.woodDeep, 0.018, 0.03, 0.42, 0.02, 1.32, -0.09, 8, 0, 0, 0.18);
      // 下半截实木裙板 + 竖拼缝 + 黄铜压条
      B(g, THREE, P.woodPanel(1.82, 0.92), 1.82, 0.92, 0.05, 0, 0.54, -0.05);
      for (var j = 0; j < 7; j++) {
        B(g, THREE, P.woodDark, 0.018, 0.86, 0.012, -0.72 + j * 0.24, 0.54, -0.018);
      }
      B(g, THREE, P.brass, 1.84, 0.03, 0.06, 0, 0.99, -0.05);
      B(g, THREE, P.woodDark, 1.9, 0.1, 0.14, 0, 0.05, -0.05);                  // 踢脚
      // 脚下花槽（正面）：灌木 + 小花，隔断不显生硬
      B(g, THREE, P.woodDark, 1.8, 0.3, 0.34, 0, 0.15, 0.26);
      slatFront(g, THREE, P, 1.68, 0.2, 0.44, P.wood);
      B(g, THREE, P.soil, 1.7, 0.035, 0.28, 0, 0.31, 0.26);
      var flowerCols = [0xd94f6a, 0xf2b134, 0xf6efe3];
      for (var p = 0; p < 5; p++) {
        var px = -0.68 + p * 0.34;
        ICO(g, THREE, p % 2 ? P.leaf2 : P.leaf1, 0.16, px, 0.46, 0.26, 1.15, 0.85, 1, p * 0.8);
        SP(g, THREE, P.mat(flowerCols[p % 3], 0.7), 0.026, px + 0.07, 0.55, 0.36);
        SP(g, THREE, P.mat(flowerCols[(p + 1) % 3], 0.7), 0.022, px - 0.08, 0.52, 0.34);
      }
      // 正面小壁灯：铜臂 + 暖光灯罩
      [-0.55, 0.55].forEach(function (x) {
        CY(g, THREE, P.brass, 0.012, 0.012, 0.2, x, 1.92, 0.04, 8, Math.PI / 2);
        CY(g, THREE, P.greenDeep, 0.035, 0.085, 0.1, x, 1.88, 0.14, 16);
        SP(g, THREE, P.bulb, 0.032, x, 1.82, 0.14).castShadow = false;
      });
    },

    kidsCorner: function (g, THREE, P) {
      // 儿童游乐角：彩色软垫地、矮围栏、小滑梯、海洋球池、
      // 小桌小凳与积木，带娃的客人一眼看得见
      var matCols = [0xf6c6d8, 0xa8d8ec, 0xf2d13c, 0x9fd8b4];
      for (var mx = 0; mx < 4; mx++) {
        for (var mz = 0; mz < 4; mz++) {
          B(g, THREE, P.mat(matCols[(mx + mz * 2) % 4], 0.92), 0.48, 0.035, 0.48,
            -0.75 + mx * 0.5, 0.018, -0.75 + mz * 0.5);
        }
      }
      // 后墙彩绘板：奶油底 + 彩色圆点与小太阳
      B(g, THREE, P.cream, 1.96, 1.5, 0.05, 0, 0.79, -0.95);
      B(g, THREE, P.woodLight, 2.0, 0.06, 0.07, 0, 1.56, -0.95);
      var dotCols = [0xe4572e, 0x2e8b8b, 0xf2b134, 0xd94f6a, 0x57a85e, 0x6fb3d9];
      for (var d = 0; d < 8; d++) {
        CY(g, THREE, P.mat(dotCols[d % 6], 0.8), 0.07 + (d % 3) * 0.02,
          0.07 + (d % 3) * 0.02, 0.015, -0.82 + d * 0.235,
          1.28 - (d % 2) * 0.22, -0.915, 18, Math.PI / 2);
      }
      SP(g, THREE, P.mat(0xf2b134, 0.75), 0.13, 0.78, 1.34, -0.9, 1, 1, 0.35);  // 小太阳
      // 矮围栏（正面留进出口）：彩色圆柱栏杆 + 木扶手
      function fenceRun(x0, z0, x1, z1) {
        var len = Math.hypot(x1 - x0, z1 - z0);
        var n = Math.max(2, Math.round(len / 0.16));
        for (var i = 0; i <= n; i++) {
          var t = i / n;
          CY(g, THREE, P.mat(dotCols[i % 6], 0.75), 0.021, 0.021, 0.52,
            x0 + (x1 - x0) * t, 0.29, z0 + (z1 - z0) * t, 10);
          SP(g, THREE, P.woodLight, 0.03, x0 + (x1 - x0) * t, 0.57, z0 + (z1 - z0) * t);
        }
        var rail = B(g, THREE, P.wood, len, 0.045, 0.06,
          (x0 + x1) / 2, 0.55, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0), 0);
        return rail;
      }
      fenceRun(-0.95, 0.95, -0.28, 0.95);
      fenceRun(0.34, 0.95, 0.95, 0.95);
      fenceRun(-0.95, 0.95, -0.95, -0.9);
      fenceRun(0.95, 0.95, 0.95, -0.9);
      // 小滑梯（左后）：台阶 + 滑道 + 两侧扶手
      for (var s = 0; s < 3; s++) {
        B(g, THREE, P.mat(dotCols[s % 6], 0.8), 0.44, 0.09, 0.24,
          -0.68, 0.14 + s * 0.24, -0.78 + s * 0.02);
      }
      B(g, THREE, P.mat(0xe4572e, 0.55), 0.42, 0.045, 1.05, -0.68, 0.48, -0.18, 0.62);
      [-0.9, -0.46].forEach(function (x) {
        B(g, THREE, P.mat(0xf2b134, 0.6), 0.04, 0.14, 1.05, x, 0.55, -0.18, 0.62);
        CY(g, THREE, P.woodDark, 0.025, 0.025, 0.72, x, 0.36, -0.72, 10);
      });
      B(g, THREE, P.mat(0x2e8b8b, 0.8), 0.5, 0.06, 0.34, -0.68, 0.82, -0.74);   // 滑梯平台
      // 海洋球池（右后）：软包边 + 彩球
      B(g, THREE, P.fabric(0x6fb3d9, 0.8, 0.35), 0.82, 0.34, 0.08, 0.52, 0.2, -0.86);
      B(g, THREE, P.fabric(0x6fb3d9, 0.8, 0.35), 0.82, 0.34, 0.08, 0.52, 0.2, -0.14);
      B(g, THREE, P.fabric(0x2e8b8b, 0.7, 0.35), 0.08, 0.34, 0.72, 0.14, 0.2, -0.5);
      B(g, THREE, P.fabric(0x2e8b8b, 0.7, 0.35), 0.08, 0.34, 0.72, 0.9, 0.2, -0.5);
      var ballCols = [0xe4572e, 0xf2d13c, 0x57a85e, 0xd94f6a, 0x6fb3d9, 0xf6efe3];
      for (var b = 0; b < 22; b++) {
        var bx = 0.24 + (b % 6) * 0.115 + ((b * 7) % 3) * 0.018;
        var bz = -0.74 + Math.floor(b / 6) * 0.16 + ((b * 5) % 3) * 0.02;
        SP(g, THREE, P.mat(ballCols[b % 6], 0.5), 0.055, bx, 0.36 + (b % 3) * 0.035, bz);
      }
      // 小圆桌 + 两只小凳 + 积木塔
      CY(g, THREE, P.woodTop(0.62, 0.62), 0.31, 0.31, 0.04, 0.42, 0.46, 0.52, 24);
      CY(g, THREE, P.white, 0.045, 0.045, 0.42, 0.42, 0.23, 0.52, 12);
      CY(g, THREE, P.white, 0.2, 0.22, 0.03, 0.42, 0.03, 0.52, 20);
      [[0.02, 0.72, 0xd94f6a], [0.82, 0.34, 0x57a85e]].forEach(function (p) {
        CY(g, THREE, P.mat(p[2], 0.8), 0.14, 0.15, 0.07, p[0], 0.3, p[1], 18);
        CY(g, THREE, P.woodDark, 0.03, 0.04, 0.27, p[0], 0.14, p[1], 10);
      });
      for (var k = 0; k < 5; k++) {
        B(g, THREE, P.mat(ballCols[k % 6], 0.75), 0.11, 0.11, 0.11,
          0.34 + (k % 2) * 0.12, 0.54 + Math.floor(k / 2) * 0.115, 0.46, 0, k * 0.35, 0);
      }
      // 摇摇马（左前）与散落的积木
      B(g, THREE, P.wood, 0.5, 0.045, 0.16, -0.55, 0.1, 0.55, 0, 0.4, 0.06);
      SP(g, THREE, P.mat(0xf2b134, 0.75), 0.15, -0.55, 0.34, 0.55, 1.35, 0.85, 0.62);
      SP(g, THREE, P.mat(0xe4572e, 0.75), 0.09, -0.36, 0.47, 0.47, 1.15, 0.9, 0.7);
      CY(g, THREE, P.woodDark, 0.02, 0.02, 0.3, -0.44, 0.3, 0.5, 8, 0.5, 0, 0.4);
      [[-0.12, 0.82], [0.08, 0.16], [-0.85, 0.12]].forEach(function (p, idx) {
        B(g, THREE, P.mat(ballCols[(idx + 2) % 6], 0.75), 0.12, 0.12, 0.12,
          p[0], 0.09, p[1], 0, idx * 0.6, 0);
      });
      // 顶部三角彩旗串
      CY(g, THREE, P.cream, 0.006, 0.006, 1.86, 0, 1.52, -0.86, 6, 0, 0, Math.PI / 2);
      for (var f = 0; f < 7; f++) {
        B(g, THREE, P.mat(dotCols[f % 6], 0.85), 0.13, 0.16, 0.012,
          -0.78 + f * 0.26, 1.42, -0.86, 0, 0, (f % 2 ? 0.1 : -0.1));
      }
    },

    sauceBar: function (g, THREE, P) {
      // 自助调料台：木格栅柜身 + 大理石台面，两层调料碗阵、
      // 油醋瓶、小碟摞与招牌，客人自己取、自己调
      counterBody(g, THREE, P, 1.9, 0.92, 0.8, P.wood, P.marbleTop(1.9, 0.8));
      slatFront(g, THREE, P, 1.75, 0.62, 0.4, P.woodLight);
      B(g, THREE, P.green, 1.78, 0.13, 0.02, 0, 0.79, 0.405);                   // 墨绿腰线
      [-0.46, 0.46].forEach(function (x) {                                      // 柜门缝与铜拉手
        B(g, THREE, P.woodDark, 0.015, 0.52, 0.01, x, 0.42, 0.415);
        CY(g, THREE, P.brass, 0.012, 0.012, 0.16, x + (x < 0 ? 0.09 : -0.09), 0.62, 0.43, 8, 0, 0, Math.PI / 2);
      });
      // 上层架：立柱 + 木层板 + 暖光灯带
      [-0.88, 0.88].forEach(function (x) { B(g, THREE, P.woodDark, 0.045, 0.62, 0.045, x, 1.22, -0.3); });
      B(g, THREE, P.woodPanel(1.9, 0.42), 1.9, 0.04, 0.42, 0, 1.54, -0.14);
      B(g, THREE, P.bulb, 1.7, 0.018, 0.035, 0, 1.51, 0.02).castShadow = false;
      // 招牌板（墨绿底 + 奶油字带 + 金线）
      B(g, THREE, P.greenDeep, 0.96, 0.3, 0.035, 0, 1.78, -0.24);
      B(g, THREE, P.brass, 1.02, 0.36, 0.02, 0, 1.78, -0.265);
      var tex = signTexture(THREE, '行无疆', null, '#155c3d', '#f6efe3', '#c9a24b', false);
      if (tex) {
        PLANE(g, THREE, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
          0.9, 0.27, 0, 1.78, -0.218);
      } else {
        B(g, THREE, P.cream, 0.56, 0.12, 0.01, 0, 1.82, -0.218);
        B(g, THREE, P.mustard, 0.4, 0.035, 0.01, 0, 1.68, -0.218);
      }
      [-0.4, 0.4].forEach(function (x) { B(g, THREE, P.woodDark, 0.035, 0.14, 0.035, x, 1.6, -0.24); });
      // 台面调料碗阵：红油、蒜泥、香菜、花生碎、辣椒圈、葱花
      var sauceCols = [0xc22f1e, 0xf6efe3, 0x3d8b4f, 0xd9a45c, 0xe4572e, 0x57a85e];
      for (var i = 0; i < 6; i++) {
        var bx = -0.75 + i * 0.3;
        bowlFood(g, THREE, P, bx, 0.945, 0.16, sauceCols[i], 1.25);
        CY(g, THREE, P.steel, 0.008, 0.008, 0.2, bx + 0.07, 1.05, 0.1, 6, 0.7, 0, -0.5); // 小勺柄
        SP(g, THREE, P.steel, 0.024, bx + 0.115, 1.12, 0.05, 1, 0.45, 1.3);
        B(g, THREE, P.cream, 0.13, 0.07, 0.008, bx, 0.99, 0.36, -0.3);         // 料牌
      }
      // 上层：油醋酱油瓶 + 小菜碟
      bottle(g, THREE, P, -0.72, 1.56, -0.16, 0x8a5a1e, 0.95);
      bottle(g, THREE, P, -0.52, 1.56, -0.16, 0x3a2a1a, 0.95);
      bottle(g, THREE, P, -0.32, 1.56, -0.16, 0xc22f1e, 0.9);
      bottle(g, THREE, P, 0.62, 1.56, -0.16, 0xe8a34c, 0.9);
      bottle(g, THREE, P, 0.8, 1.56, -0.16, 0x2e8b8b, 0.85);
      bowlFood(g, THREE, P, 0.05, 1.56, -0.14, 0xd94f6a, 1.1);                  // 泡菜碟
      bowlFood(g, THREE, P, 0.32, 1.56, -0.14, 0x7cb668, 1.1);                  // 凉拌黄瓜
      // 台面一角：小碟摞、筷筒、纸巾盒
      for (var s = 0; s < 4; s++) {
        CY(g, THREE, P.white, 0.085, 0.06, 0.02, -0.82, 0.96 + s * 0.022, -0.22, 18);
      }
      CY(g, THREE, P.teal, 0.055, 0.05, 0.13, 0.82, 1.01, -0.2, 14);            // 筷筒
      for (var c = 0; c < 5; c++) {
        CY(g, THREE, P.woodDark, 0.005, 0.005, 0.24,
          0.8 + (c % 3) * 0.02, 1.14, -0.22 + Math.floor(c / 3) * 0.025, 6, 0.12, 0, (c - 2) * 0.07);
      }
      B(g, THREE, P.woodLight, 0.24, 0.09, 0.13, 0.52, 0.99, -0.24);           // 纸巾盒
      B(g, THREE, P.white, 0.16, 0.05, 0.02, 0.52, 1.05, -0.24, 0.25);
      // 柜下小冰箱门（冷藏小菜）+ 散热格栅
      B(g, THREE, P.steel, 0.52, 0.5, 0.02, -0.62, 0.4, 0.42);
      B(g, THREE, P.black, 0.44, 0.06, 0.012, -0.62, 0.16, 0.43);
      CY(g, THREE, P.steelDark, 0.011, 0.011, 0.3, -0.42, 0.44, 0.45, 8);
    },

    waitBench: function (g, THREE, P) {
      // 等位长椅：原木条座面 + 三段织物坐垫、铸铁腿架、扶手分隔，
      // 一头带小边几放杂志绿植，排队的人坐得住
      var seatCols = [0x2f9e68, 0x1e7350, 0x2f9e68];
      for (var i = 0; i < 5; i++) {                                             // 木条座面
        B(g, THREE, P.wood, 2.42, 0.035, 0.1, -0.22, 0.44, -0.22 + i * 0.115);
      }
      [-0.85, 0, 0.85].forEach(function (x, idx) {                              // 三段坐垫
        B(g, THREE, P.fabric(seatCols[idx], 0.78, 0.55), 0.76, 0.09, 0.52, x - 0.07, 0.5, 0.02);
        B(g, THREE, P.fabric(idx === 1 ? 0x2f9e68 : 0x1e7350, 0.78, 0.42),
          0.76, 0.4, 0.13, x - 0.07, 0.76, -0.3, -0.1);                         // 靠背垫
      });
      B(g, THREE, P.woodDark, 2.46, 0.07, 0.06, -0.22, 0.98, -0.36, -0.1);      // 靠背顶木
      B(g, THREE, P.wood, 2.46, 0.05, 0.05, -0.22, 0.62, -0.34, -0.1);
      // 铸铁腿架与扶手（两端 + 中间分隔）
      [-1.38, -0.5, 0.36, 0.98].forEach(function (x) {
        B(g, THREE, P.black, 0.05, 0.44, 0.05, x, 0.22, 0.26);
        B(g, THREE, P.black, 0.05, 0.44, 0.05, x, 0.22, -0.28);
        B(g, THREE, P.black, 0.05, 0.04, 0.62, x, 0.03, -0.01);
        B(g, THREE, P.black, 0.045, 0.3, 0.045, x, 0.58, 0.26);
        B(g, THREE, P.woodLight, 0.07, 0.04, 0.66, x, 0.75, -0.02);             // 木扶手面
      });
      B(g, THREE, P.black, 2.42, 0.035, 0.035, -0.22, 0.16, 0.26);              // 脚踏横杆
      // 抱枕两只，颜色跳一点
      B(g, THREE, P.fabric(0xe0a93e, 0.34, 0.34), 0.33, 0.33, 0.1, -1.02, 0.68, -0.18, -0.16, 0.08, 0.12);
      B(g, THREE, P.fabric(0xc25e3a, 0.34, 0.34), 0.33, 0.33, 0.1, 0.68, 0.68, -0.18, -0.16, -0.06, -0.1);
      // 一头小边几：杂志、叫号牌、小盆栽
      B(g, THREE, P.woodTop(0.44, 0.62), 0.44, 0.04, 0.62, 1.26, 0.56, 0);
      B(g, THREE, P.woodDark, 0.4, 0.5, 0.56, 1.26, 0.29, 0);
      B(g, THREE, P.black, 0.42, 0.06, 0.58, 1.26, 0.03, 0);
      B(g, THREE, P.mat(0xd94f6a, 0.8), 0.24, 0.015, 0.32, 1.24, 0.59, 0.1, 0, 0.25);
      B(g, THREE, P.mat(0x2e8b8b, 0.8), 0.24, 0.015, 0.32, 1.27, 0.605, 0.08, 0, -0.15);
      B(g, THREE, P.cream, 0.2, 0.26, 0.015, 1.3, 0.72, -0.18, -0.18);          // 叫号牌
      B(g, THREE, P.greenDeep, 0.14, 0.09, 0.008, 1.3, 0.76, -0.165, -0.18);
      CY(g, THREE, P.terra, 0.07, 0.055, 0.11, 1.14, 0.64, -0.2, 14);
      ICO(g, THREE, P.leaf2, 0.11, 1.14, 0.8, -0.2, 1.1, 0.85, 1, 0.6);
      // 椅下放一双等位拖鞋与手提袋，生活气
      B(g, THREE, P.mat(0xe88ca0, 0.85), 0.1, 0.035, 0.26, -0.62, 0.02, 0.34, 0, 0.15);
      B(g, THREE, P.mat(0xe88ca0, 0.85), 0.1, 0.035, 0.26, -0.48, 0.02, 0.36, 0, -0.1);
      B(g, THREE, P.fabric(0xf2e3c8, 0.3, 0.34), 0.3, 0.34, 0.14, 0.42, 0.19, 0.32, 0, 0.3);
      TOR(g, THREE, P.woodDark, 0.09, 0.014, 0.42, 0.42, 0.32, 0, 0.3, 0, Math.PI);
    },

    mingdang: function (g, THREE, P) {
      // 明档玻璃柜：不锈钢柜身 + 整面玻璃，里面挂炉烧味、砧板
      // 现切、卤味托盘与保温灯，师傅在柜后当班
      B(g, THREE, P.woodDark, 2.9, 0.62, 0.78, 0, 0.35, -0.04);                // 柜身
      slatFront(g, THREE, P, 2.72, 0.42, 0.36, P.wood);
      B(g, THREE, P.black, 2.8, 0.09, 0.7, 0, 0.045, -0.05);
      B(g, THREE, P.steel, 2.96, 0.045, 0.86, 0, 0.685, -0.02);                 // 不锈钢台面
      [-0.95, 0, 0.95].forEach(function (x) {                                   // 柜门缝与拉手
        B(g, THREE, P.woodDark, 0.015, 0.4, 0.01, x + 0.47, 0.36, 0.37);
        CY(g, THREE, P.brass, 0.011, 0.011, 0.2, x, 0.52, 0.39, 8, 0, 0, Math.PI / 2);
      });
      // 玻璃罩：前/顶/两侧 + 黄铜边框 + 背墙奶油砖
      B(g, THREE, P.cream, 2.86, 1.06, 0.04, 0, 1.24, -0.4);
      for (var t = 0; t < 9; t++) {
        B(g, THREE, P.mat(0xe2d5ba, 0.9), 0.014, 1.02, 0.008, -1.28 + t * 0.32, 1.24, -0.375);
      }
      B(g, THREE, P.mat(0xe2d5ba, 0.9), 2.84, 0.014, 0.008, 0, 1.24, -0.375);
      glassPanel(g, THREE, P, 2.86, 1.04, 0.015, 0, 1.24, 0.38);
      glassPanel(g, THREE, P, 2.86, 0.015, 0.78, 0, 1.77, -0.01);
      glassPanel(g, THREE, P, 0.015, 1.04, 0.78, -1.43, 1.24, -0.01);
      glassPanel(g, THREE, P, 0.015, 1.04, 0.78, 1.43, 1.24, -0.01);
      [[-1.43, 0.38], [1.43, 0.38], [-1.43, -0.4], [1.43, -0.4]].forEach(function (p) {
        B(g, THREE, P.brass, 0.04, 1.1, 0.04, p[0], 1.24, p[1]);
      });
      B(g, THREE, P.brass, 2.92, 0.045, 0.045, 0, 1.79, 0.38);
      B(g, THREE, P.bulb, 2.7, 0.02, 0.04, 0, 1.72, 0.3).castShadow = false;    // 柜内灯带
      // 挂炉：横杆 + 铁钩 + 烧鹅叉烧（油亮棕红，大小错落）
      CY(g, THREE, P.steelDark, 0.016, 0.016, 1.5, -0.62, 1.62, -0.18, 10, 0, 0, Math.PI / 2);
      var roastCols = [0x9a4a22, 0xb45a28, 0x8a3d1e, 0xa8522a, 0x7c3a20];
      for (var r = 0; r < 5; r++) {
        var rx = -1.24 + r * 0.31;
        CY(g, THREE, P.steel, 0.006, 0.006, 0.14, rx, 1.55, -0.18, 6);
        TOR(g, THREE, P.steel, 0.03, 0.006, rx, 1.47, -0.18, 0, 0, 0, Math.PI);
        var body = SP(g, THREE, P.mat(roastCols[r], 0.32, 0.05, { envMapIntensity: 0.9 }),
          0.13, rx, 1.24, -0.18, 0.78, 1.45, 0.72);
        body.rotation.z = (r % 2 ? 0.08 : -0.08);
        SP(g, THREE, P.mat(0xd98a4a, 0.35), 0.055, rx - 0.03, 1.34, -0.1, 0.8, 1.2, 0.6); // 油亮高光面
      }
      // 砧板现切区（中）：圆砧板 + 切好的肉片排 + 菜刀
      CY(g, THREE, P.woodLight, 0.3, 0.32, 0.07, 0.42, 0.745, 0.08, 24);
      for (var s = 0; s < 6; s++) {
        B(g, THREE, P.mat(s % 2 ? 0xc96a3a : 0xb45a28, 0.45), 0.16, 0.018, 0.09,
          0.3 + s * 0.045, 0.79 + s * 0.004, 0.02, 0, 0.12, 0);
      }
      B(g, THREE, P.steel, 0.2, 0.11, 0.012, 0.68, 0.82, 0.16, -0.5, 0.3, 0);   // 菜刀身
      CY(g, THREE, P.woodDark, 0.016, 0.016, 0.13, 0.78, 0.88, 0.2, 8, 0, 0, 1.1);
      // 卤味托盘（右）：三盘不同卤货 + 小价牌
      var braiseCols = [0x6b3a22, 0x8a5a34, 0xd9a45c];
      for (var b = 0; b < 3; b++) {
        var bx2 = 0.98 + (b % 2) * 0.34, bz2 = b === 2 ? 0.18 : -0.12;
        B(g, THREE, P.steel, 0.32, 0.03, 0.26, bx2, 0.725, bz2);
        for (var m = 0; m < 4; m++) {
          SP(g, THREE, P.mat(braiseCols[b], 0.4), 0.045,
            bx2 - 0.09 + (m % 2) * 0.16, 0.77, bz2 - 0.05 + Math.floor(m / 2) * 0.1, 1.25, 0.7, 0.9);
        }
        B(g, THREE, P.cream, 0.11, 0.06, 0.008, bx2, 0.76, bz2 + 0.16, -0.3);
      }
      // 保温灯两盏（铜罩 + 暖光）
      [-0.62, 0.62].forEach(function (x) {
        CY(g, THREE, P.copper, 0.04, 0.14, 0.15, x, 1.66, 0.12, 20);
        SP(g, THREE, P.amberLamp, 0.042, x, 1.59, 0.12).castShadow = false;
        CY(g, THREE, P.black, 0.007, 0.007, 0.12, x, 1.79, 0.12, 6);
      });
      // 顶部招牌：墨绿板 + 字牌 + 两侧小灯
      B(g, THREE, P.greenDeep, 1.7, 0.34, 0.05, 0, 2.02, -0.05);
      B(g, THREE, P.brass, 1.76, 0.4, 0.025, 0, 2.02, -0.085);
      var tex2 = signTexture(THREE, '行无疆', null, '#155c3d', '#f6efe3', '#c9a24b', false);
      if (tex2) {
        PLANE(g, THREE, new THREE.MeshStandardMaterial({ map: tex2, roughness: 0.6 }),
          1.6, 0.3, 0, 2.02, -0.02);
      } else {
        B(g, THREE, P.cream, 0.9, 0.14, 0.01, 0, 2.05, -0.02);
        B(g, THREE, P.mustard, 0.6, 0.04, 0.01, 0, 1.9, -0.02);
      }
      [-0.98, 0.98].forEach(function (x) {
        B(g, THREE, P.woodDark, 0.04, 0.2, 0.04, x, 1.9, -0.05);
        SP(g, THREE, P.bulb, 0.035, x, 2.04, -0.05).castShadow = false;
      });
      // 柜台前小碟与葱花碗，客人点单顺手
      bowlFood(g, THREE, P, -1.15, 0.71, 0.22, 0x57a85e, 0.95);
      bowlFood(g, THREE, P, -0.82, 0.71, 0.24, 0xc22f1e, 0.95);
    },

    greenWall: function (g, THREE, P) {
      // 绿植墙：深色木框 + 一格格种植袋，叶丛深浅错落、小花点缀，
      // 顶部灯带照下来，脚下花槽收边
      B(g, THREE, P.greenDeep, 2.86, 2.3, 0.08, 0, 1.25, -0.32);                // 背板
      B(g, THREE, P.woodDark, 3.0, 0.09, 0.16, 0, 2.44, -0.28);                 // 顶框
      B(g, THREE, P.woodDark, 3.0, 0.09, 0.16, 0, 0.1, -0.28);                  // 底框
      [-1.47, 1.47].forEach(function (x) {
        B(g, THREE, P.woodDark, 0.09, 2.42, 0.16, x, 1.27, -0.28);              // 边框
        CY(g, THREE, P.brass, 0.014, 0.014, 2.2, x * 0.94, 1.27, -0.16, 8);     // 浇灌铜管
      });
      B(g, THREE, P.bulb, 2.8, 0.025, 0.05, 0, 2.38, -0.12).castShadow = false;  // 顶部灯带
      [-0.95, 0, 0.95].forEach(function (x) {                                   // 小射灯
        CY(g, THREE, P.black, 0.032, 0.045, 0.09, x, 2.36, -0.02, 12, 0.6);
        SP(g, THREE, P.bulb, 0.024, x, 2.32, 0.01).castShadow = false;
      });
      // 种植格：4 行 × 6 列，袋口与叶丛逐格错落
      var leafMats = [P.leaf1, P.leaf2, P.leaf3, P.leaf4];
      var flowerCols2 = [0xd94f6a, 0xf2b134, 0xf6efe3, 0xe88ca0];
      for (var row = 0; row < 4; row++) {
        for (var col = 0; col < 6; col++) {
          var cx = -1.18 + col * 0.472;
          var cy = 0.52 + row * 0.47;
          var seed = row * 6 + col;
          B(g, THREE, seed % 2 ? P.mat(0x2a4a38, 0.9) : P.mat(0x22402f, 0.9),
            0.42, 0.36, 0.14, cx, cy, -0.22);                                   // 种植袋
          B(g, THREE, P.soil, 0.38, 0.04, 0.12, cx, cy + 0.18, -0.2);
          ICO(g, THREE, leafMats[seed % 4], 0.19 + (seed % 3) * 0.025,
            cx, cy + 0.16, -0.08, 1.2, 0.95, 0.85, seed * 0.7);
          ICO(g, THREE, leafMats[(seed + 1) % 4], 0.13,
            cx + (seed % 2 ? 0.13 : -0.13), cy + 0.3, -0.06, 1.1, 0.85, 0.8, seed * 1.1);
          if (seed % 3 === 0) {                                                 // 小花点缀
            SP(g, THREE, P.mat(flowerCols2[seed % 4], 0.7), 0.03, cx - 0.08, cy + 0.26, 0.05);
            SP(g, THREE, P.mat(flowerCols2[(seed + 1) % 4], 0.7), 0.025, cx + 0.1, cy + 0.2, 0.06);
          }
          if (row === 3 && col % 2 === 0) {                                     // 顶行垂藤
            ICO(g, THREE, P.leaf2, 0.09, cx + 0.16, cy - 0.12, -0.02, 0.75, 1.5, 0.75, col);
          }
        }
      }
      // 脚下花槽 + 灌木，墙根不露空
      B(g, THREE, P.woodDark, 2.9, 0.3, 0.44, 0, 0.15, 0.08);
      slatFront(g, THREE, P, 2.76, 0.2, 0.31, P.wood);
      B(g, THREE, P.soil, 2.8, 0.035, 0.36, 0, 0.31, 0.08);
      for (var p = 0; p < 7; p++) {
        ICO(g, THREE, p % 2 ? P.leaf2 : P.leaf1, 0.17, -1.2 + p * 0.4, 0.46, 0.1,
          1.2, 0.85, 1, p * 0.9);
      }
      // 正面一排暖光小地灯，夜里墙面有层次
      [-1.1, -0.37, 0.37, 1.1].forEach(function (x) {
        CY(g, THREE, P.black, 0.035, 0.045, 0.07, x, 0.035, 0.42, 12);
        SP(g, THREE, P.bulb, 0.026, x, 0.085, 0.42).castShadow = false;
      });
    },

    dishWindow: function (g, THREE, P) {
      // 菜品展示橱窗：三层阶梯台摆招牌菜，保温灯照着，
      // 临街玻璃后一眼看得见，路过的人先馋了
      windowCase(g, THREE, P, 2.86, true);
      var foodCols = [0xd96c3f, 0xb45a28, 0x57a85e, 0xe8a34c,
        0xc22f1e, 0xf2b134, 0x8a5a34, 0xd94f6a];
      var tiers = [
        { y: 0.65, z: 0.14 }, { y: 0.95, z: -0.06 }, { y: 1.25, z: -0.24 },
      ];
      tiers.forEach(function (tier, ti) {
        B(g, THREE, P.woodPanel(2.6, 0.34), 2.6, 0.04, 0.36, 0, tier.y, tier.z);
        B(g, THREE, P.woodDark, 2.6, tier.y - 0.63, 0.04, 0,
          0.65 + (tier.y - 0.65) / 2, tier.z + 0.16);
        for (var i = 0; i < 4; i++) {
          var x = -0.98 + i * 0.65;
          var col = foodCols[(ti * 4 + i) % foodCols.length];
          CY(g, THREE, P.white, 0.19, 0.13, 0.03, x, tier.y + 0.035, tier.z, 22);
          SP(g, THREE, P.mat(col, 0.42, 0.05, { envMapIntensity: 0.85 }),
            0.14, x, tier.y + 0.07, tier.z, 1.15, 0.5, 1);
          ICO(g, THREE, P.leaf2, 0.045, x + 0.07, tier.y + 0.13, tier.z + 0.05,
            1.2, 0.6, 1, ti + i);
          SP(g, THREE, P.mat(0xc22f1e, 0.6), 0.028, x - 0.08, tier.y + 0.12, tier.z - 0.04);
          if (ti === 0) priceCard(g, THREE, P, x, 0.72, 0.34);
        }
      });
      // 两盏铜罩保温灯悬在菜上方，暖光随夜里更亮
      [-0.7, 0.7].forEach(function (x) {
        CY(g, THREE, P.black, 0.007, 0.007, 0.14, x, 1.6, 0.05, 6);
        CY(g, THREE, P.copper, 0.04, 0.15, 0.16, x, 1.46, 0.05, 20);
        SP(g, THREE, P.amberLamp, 0.045, x, 1.38, 0.05).castShadow = false;
      });
      // 柜台两头小碟与葱花碗，客人点单顺手
      bowlFood(g, THREE, P, -1.28, 0.65, 0.24, 0x57a85e, 0.9);
      bowlFood(g, THREE, P, 1.28, 0.65, 0.24, 0xc22f1e, 0.9);
      // 顶部两头小红灯笼，临街喜庆
      [-1.3, 1.3].forEach(function (x) {
        CY(g, THREE, P.black, 0.006, 0.006, 0.12, x, 1.78, 0.34, 6);
        SP(g, THREE, P.mat(0xd94f3a, 0.65), 0.085, x, 1.63, 0.34, 1, 0.88, 1);
        CY(g, THREE, P.brass, 0.035, 0.035, 0.025, x, 1.715, 0.34, 12);
        CY(g, THREE, P.mustard, 0.012, 0.02, 0.09, x, 1.51, 0.34, 8);
      });
    },

    bakeryWindow: function (g, THREE, P) {
      // 烘焙面包橱窗：三层木架排满面包蛋糕，顶上条纹遮阳
      // 棚，暖光打在面包上，香气像要飘出玻璃
      windowCase(g, THREE, P, 2.86, false);
      var breadCols = [0xe0a95c, 0xc98a44, 0xf0c078, 0xb47a38];
      [0.68, 1.0, 1.32].forEach(function (sy, si) {
        B(g, THREE, P.woodPanel(2.6, 0.5), 2.6, 0.035, 0.52, 0, sy, -0.02);
        [-1.24, 1.24].forEach(function (x) {
          B(g, THREE, P.brass, 0.03, 0.3, 0.03, x, sy - 0.15, 0.18);
        });
        for (var i = 0; i < 4; i++) {
          var x = -0.98 + i * 0.65;
          B(g, THREE, P.steel, 0.5, 0.02, 0.36, x, sy + 0.028, -0.02);       // 烤盘
          if ((si + i) % 3 === 2) {
            // 小蛋糕：糕身 + 奶油顶 + 樱桃
            CY(g, THREE, P.mat(0xf6e3c8, 0.75), 0.15, 0.16, 0.13, x, sy + 0.1, -0.02, 20);
            CY(g, THREE, P.mat(i % 2 ? 0xf2b8c6 : 0xfff6ea, 0.6), 0.155, 0.15, 0.045, x, sy + 0.185, -0.02, 20);
            SP(g, THREE, P.mat(0xc22f3e, 0.35), 0.032, x, sy + 0.235, -0.02);
            SP(g, THREE, P.leaf2, 0.02, x + 0.04, sy + 0.225, 0.01, 1.3, 0.5, 0.8);
          } else if ((si + i) % 3 === 1) {
            // 牛角包一对：弯月形，烤得金黄
            [-0.11, 0.11].forEach(function (dx) {
              TOR(g, THREE, P.mat(breadCols[(si + i) % 4], 0.62), 0.085, 0.042,
                x + dx, sy + 0.075, -0.02, Math.PI / 2, 0, dx > 0 ? 0.5 : 2.2, Math.PI * 1.25);
            });
          } else {
            // 圆面包一只，顶上划两道口
            SP(g, THREE, P.mat(breadCols[(si * 2 + i) % 4], 0.65), 0.16,
              x, sy + 0.1, -0.02, 1.25, 0.62, 1);
            B(g, THREE, P.cream, 0.2, 0.014, 0.035, x, sy + 0.185, -0.02, 0, 0.35, 0.12);
            B(g, THREE, P.cream, 0.16, 0.014, 0.03, x + 0.03, sy + 0.175, 0.04, 0, 0.35, 0.12);
          }
          if (si === 0) priceCard(g, THREE, P, x, 0.75, 0.3);
        }
      });
      // 条纹遮阳棚：墨绿奶油相间，斜斜撑在橱窗上方
      for (var a = 0; a < 8; a++) {
        B(g, THREE, P.fabric(a % 2 ? 0xf6efe3 : 0x1e7350, 0.36, 0.5),
          0.355, 0.03, 0.56, -1.26 + a * 0.36, 1.92, 0.2, 0.52);
        SP(g, THREE, P.fabric(a % 2 ? 0xf6efe3 : 0x1e7350, 0.12, 0.12),
          0.075, -1.26 + a * 0.36, 1.79, 0.43, 1.15, 0.55, 0.6);
      }
      B(g, THREE, P.woodDark, 2.9, 0.05, 0.05, 0, 2.05, -0.02);
      [-1.38, 1.38].forEach(function (x) {
        CY(g, THREE, P.black, 0.012, 0.012, 0.55, x, 1.88, 0.24, 8, 0.9);
      });
      // 柜台一角麦穗瓶与小黑板，烘焙店的招牌气
      CY(g, THREE, P.teal, 0.055, 0.07, 0.2, -1.28, 0.75, 0.2, 14);
      for (var wI = 0; wI < 5; wI++) {
        CY(g, THREE, P.mustard, 0.006, 0.006, 0.34,
          -1.3 + wI * 0.02, 0.98, 0.2, 6, 0, 0, (wI - 2) * 0.14);
        SP(g, THREE, P.mat(0xe8c078, 0.8), 0.028,
          -1.3 + wI * 0.02 - (wI - 2) * 0.045, 1.17, 0.2, 0.7, 1.7, 0.7);
      }
      B(g, THREE, P.mat(0x2b3a33, 0.85), 0.34, 0.42, 0.02, 1.24, 0.88, 0.22, -0.14, -0.2);
      B(g, THREE, P.wood, 0.38, 0.46, 0.012, 1.24, 0.88, 0.205, -0.14, -0.2);
      B(g, THREE, P.cream, 0.2, 0.035, 0.008, 1.24, 0.98, 0.235, -0.14, -0.2);
      B(g, THREE, P.mustard, 0.14, 0.03, 0.008, 1.24, 0.88, 0.24, -0.14, -0.2);
    },

    greenWindow: function (g, THREE, P) {
      // 绿植花艺橱窗：两层花架 + 吊盆 + 串灯，鲜花绿植
      // 装点临街面，客人还没进门心情先好起来
      windowCase(g, THREE, P, 1.86, true);
      var flowerCols = [0xd94f6a, 0xf2b134, 0xe88ca0, 0xf6efe3, 0xa58fd0, 0xe4572e];
      [0.68, 1.08].forEach(function (sy, si) {
        B(g, THREE, P.woodPanel(1.62, 0.44), 1.62, 0.035, 0.46, 0, sy, -0.04);
        [-0.76, 0.76].forEach(function (x) {
          B(g, THREE, P.brass, 0.028, 0.34, 0.028, x, sy - 0.17, 0.12);
        });
        for (var i = 0; i < 3; i++) {
          miniPot(g, THREE, P, -0.54 + i * 0.54, sy + 0.02, -0.04,
            si ? 0.92 : 1.05, flowerCols[(si * 3 + i) % flowerCols.length]);
        }
      });
      // 顶部吊盆三只，垂藤垂下来
      [-0.58, 0, 0.58].forEach(function (x, i) {
        CY(g, THREE, P.black, 0.006, 0.006, 0.2, x, 1.58, 0.16, 6);
        CY(g, THREE, i === 1 ? P.teal : P.terra, 0.1, 0.07, 0.12, x, 1.42, 0.16, 14);
        ICO(g, THREE, P.leaf2, 0.13, x, 1.56, 0.16, 1.2, 0.8, 1, i * 1.3);
        ICO(g, THREE, P.leaf1, 0.07, x + 0.1, 1.36, 0.2, 0.8, 1.5, 0.8, i);
        SP(g, THREE, P.mat(flowerCols[i % flowerCols.length], 0.7),
          0.028, x - 0.08, 1.6, 0.24);
      });
      // 柜台上花瓶与洒水壶，花艺师刚忙完的样子
      CY(g, THREE, P.mat(0x6fb3d9, 0.3, 0.1), 0.05, 0.075, 0.24, -0.72, 0.77, 0.24, 14);
      for (var f = 0; f < 4; f++) {
        CY(g, THREE, P.leaf3, 0.006, 0.006, 0.3, -0.74 + f * 0.03, 1.0, 0.24, 6,
          0, 0, (f - 1.5) * 0.16);
        SP(g, THREE, P.mat(flowerCols[f % flowerCols.length], 0.65), 0.042,
          -0.74 + f * 0.03 - (f - 1.5) * 0.05, 1.17, 0.24, 1, 0.85, 1);
      }
      CY(g, THREE, P.copper, 0.09, 0.11, 0.18, 0.7, 0.74, 0.24, 16);
      CY(g, THREE, P.copper, 0.016, 0.026, 0.24, 0.58, 0.8, 0.24, 8, 0, 0, 0.85);
      TOR(g, THREE, P.copper, 0.075, 0.012, 0.79, 0.82, 0.24, 0, 0, -0.5, Math.PI);
      // 玻璃上沿一串小灯，夜里花影映在玻璃上
      stringLights(g, THREE, P, -0.84, 0.84, 1.66, 0.42, 0.09, 6);
    },

    outdoorSet: function (g, THREE, P) {
      // 外摆餐桌椅：木平台上圆桌四椅，临街吹风吃饭，
      // 座位真实算进店里总座位
      for (var i = 0; i < 6; i++) {
        B(g, THREE, i % 2 ? P.woodPanel(1.9, 0.3) : P.woodTop(1.9, 0.3),
          1.9, 0.045, 0.295, 0, 0.028, -0.79 + i * 0.316);
      }
      B(g, THREE, P.woodDark, 1.94, 0.05, 0.05, 0, 0.028, 0.96);
      B(g, THREE, P.woodDark, 1.94, 0.05, 0.05, 0, 0.028, -0.96);
      CY(g, THREE, P.woodTop(1.05, 1.05), 0.53, 0.53, 0.045, 0, 0.76, 0, 30);
      TOR(g, THREE, P.brass, 0.53, 0.014, 0, 0.765, 0, Math.PI / 2);
      CY(g, THREE, P.black, 0.04, 0.04, 0.7, 0, 0.4, 0, 12);
      CY(g, THREE, P.black, 0.3, 0.33, 0.035, 0, 0.07, 0, 24);
      chair(g, THREE, P, 0, -0.72, 0, P.fabric(0x2e8b8b, 0.45, 0.45));
      chair(g, THREE, P, 0, 0.72, Math.PI, P.fabric(0xe0a93e, 0.45, 0.45));
      chair(g, THREE, P, -0.72, 0, Math.PI / 2, P.fabric(0xe0a93e, 0.45, 0.45));
      chair(g, THREE, P, 0.72, 0, -Math.PI / 2, P.fabric(0x2e8b8b, 0.45, 0.45));
      tableSetting(g, THREE, P, 0, -0.27, 0.785, 0);
      tableSetting(g, THREE, P, 0, 0.27, 0.785, Math.PI);
      CY(g, THREE, P.teal, 0.032, 0.042, 0.11, 0, 0.84, 0, 12);
      SP(g, THREE, P.mat(0xd94f6a, 0.65), 0.04, 0, 0.94, 0, 1, 0.85, 1);
      ICO(g, THREE, P.leaf2, 0.05, 0.05, 0.9, 0.03, 1.1, 0.7, 1, 0.7);
      B(g, THREE, P.cream, 0.15, 0.2, 0.012, 0.34, 0.88, -0.3, -0.18, 0.4);
      // 桌上一盏小提灯，夜里外摆桌也暖起来
      CY(g, THREE, P.black, 0.055, 0.065, 0.02, -0.34, 0.795, 0.3, 14);
      SP(g, THREE, P.bulb, 0.042, -0.34, 0.86, 0.3).castShadow = false;
      CY(g, THREE, P.black, 0.02, 0.06, 0.045, -0.34, 0.93, 0.3, 14);
      TOR(g, THREE, P.black, 0.035, 0.007, -0.34, 0.975, 0.3, 0, 0, 0, Math.PI);
      miniPot(g, THREE, P, -0.8, 0.05, 0.8, 0.9, 0xf2b134);
      miniPot(g, THREE, P, 0.8, 0.05, -0.8, 0.9, 0xd94f6a);
    },

    shadeUmbrella: function (g, THREE, P) {
      // 遮阳伞：奶油伞面配墨绿荷叶边，伞下挂一圈小灯，
      // 白天遮阴、夜里是外摆区的一盏大灯
      CY(g, THREE, P.black, 0.34, 0.38, 0.1, 0, 0.05, 0, 24);
      TOR(g, THREE, P.brass, 0.35, 0.016, 0, 0.1, 0, Math.PI / 2);
      CY(g, THREE, P.woodDark, 0.035, 0.04, 2.2, 0, 1.15, 0, 12);
      B(g, THREE, P.black, 0.09, 0.14, 0.09, 0.07, 1.05, 0);                   // 摇柄盒
      CY(g, THREE, P.steel, 0.012, 0.012, 0.16, 0.16, 0.98, 0, 8, 0, 0, 0.7);
      SP(g, THREE, P.woodLight, 0.028, 0.21, 0.92, 0);
      var canopy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.96, 0.44, 12),
        P.fabric(0xf6efe3, 1.9, 0.6));
      canopy.position.set(0, 2.18, 0);
      g.add(finish(canopy));
      var valance = new THREE.Mesh(
        new THREE.CylinderGeometry(0.96, 0.985, 0.17, 24, 1, true),
        P.mat(0x1e7350, 0.85, 0, { side: THREE.DoubleSide }));
      valance.position.set(0, 1.9, 0);
      g.add(finish(valance));
      for (var i = 0; i < 12; i++) {
        var a = i / 12 * Math.PI * 2;
        SP(g, THREE, i % 2 ? P.cream : P.greenSoft, 0.058,
          Math.cos(a) * 0.96, 1.82, Math.sin(a) * 0.96, 1, 0.62, 1);
        CY(g, THREE, P.woodDark, 0.011, 0.011, 0.92,
          Math.cos(a) * 0.46, 2.02, Math.sin(a) * 0.46, 6,
          Math.sin(a) * 1.18, 0, -Math.cos(a) * 1.18);
      }
      CY(g, THREE, P.brass, 0.045, 0.06, 0.07, 0, 2.43, 0, 12);
      SP(g, THREE, P.brass, 0.04, 0, 2.51, 0);
      // 伞下一圈小灯，夜宵时外摆区亮堂堂
      for (var b = 0; b < 8; b++) {
        var ba = b / 8 * Math.PI * 2 + 0.39;
        var bx = Math.cos(ba) * 0.76, bz = Math.sin(ba) * 0.76;
        CY(g, THREE, P.black, 0.005, 0.005, 0.14, bx, 1.82, bz, 6);
        SP(g, THREE, P.bulb, 0.03, bx, 1.72, bz).castShadow = false;
      }
      // 伞下一张小边几放杯子，旁边一盆花
      CY(g, THREE, P.woodTop(0.5, 0.5), 0.26, 0.26, 0.035, 0.58, 0.56, 0.52, 22);
      CY(g, THREE, P.black, 0.028, 0.028, 0.52, 0.58, 0.29, 0.52, 10);
      CY(g, THREE, P.black, 0.17, 0.19, 0.03, 0.58, 0.035, 0.52, 18);
      CY(g, THREE, P.white, 0.04, 0.032, 0.08, 0.5, 0.62, 0.46, 14);
      CY(g, THREE, P.mat(0x6b4226, 0.5), 0.035, 0.035, 0.01, 0.5, 0.655, 0.46, 14);
      bowlFood(g, THREE, P, 0.68, 0.58, 0.6, 0xe8a34c, 0.85);
      miniPot(g, THREE, P, -0.66, 0, 0.62, 1.15, 0xe88ca0);
      miniPot(g, THREE, P, -0.72, 0, -0.58, 0.95, null);
    },

    flowerFence: function (g, THREE, P) {
      // 隔离花箱围栏：木花箱种满灌木鲜花，身后矮围栏，
      // 围出外摆边界，街面整齐，夜里串灯亮起来
      B(g, THREE, P.woodDark, 2.86, 0.42, 0.5, 0, 0.24, 0.1);
      slatFront(g, THREE, P, 2.7, 0.3, 0.36, P.wood);
      B(g, THREE, P.black, 2.76, 0.07, 0.44, 0, 0.035, 0.1);
      B(g, THREE, P.soil, 2.76, 0.04, 0.42, 0, 0.46, 0.1);
      B(g, THREE, P.woodLight, 2.92, 0.045, 0.56, 0, 0.47, 0.1);
      var flowerCols = [0xd94f6a, 0xf2b134, 0xe88ca0, 0xf6efe3];
      for (var i = 0; i < 7; i++) {
        var x = -1.2 + i * 0.4;
        ICO(g, THREE, i % 2 ? P.leaf2 : P.leaf1, 0.19, x, 0.66, 0.1,
          1.2, 0.9, 1, i * 0.8);
        ICO(g, THREE, P.leaf4, 0.11, x + 0.14, 0.8, 0.16, 1.1, 0.8, 1, i * 1.4);
        SP(g, THREE, P.mat(flowerCols[i % 4], 0.65), 0.035, x - 0.1, 0.78, 0.26);
        SP(g, THREE, P.mat(flowerCols[(i + 1) % 4], 0.65), 0.03, x + 0.12, 0.72, 0.28);
        SP(g, THREE, P.mat(flowerCols[(i + 2) % 4], 0.65), 0.026, x + 0.02, 0.86, 0.2);
      }
      // 身后矮围栏：立柱 + 两道横杆 + 竖条
      [-1.4, -0.7, 0, 0.7, 1.4].forEach(function (x) {
        B(g, THREE, P.woodDark, 0.07, 1.06, 0.07, x, 0.53, -0.32);
        SP(g, THREE, P.brass, 0.045, x, 1.1, -0.32);
      });
      B(g, THREE, P.wood, 2.9, 0.06, 0.045, 0, 0.98, -0.32);
      B(g, THREE, P.wood, 2.9, 0.05, 0.04, 0, 0.58, -0.32);
      for (var s = 0; s < 13; s++) {
        B(g, THREE, P.woodLight, 0.04, 0.72, 0.03, -1.32 + s * 0.22, 0.62, -0.32);
      }
      // 围栏上两段串灯，夜里勾出外摆的边界
      stringLights(g, THREE, P, -1.4, 0, 1.04, -0.24, 0.12, 5);
      stringLights(g, THREE, P, 0, 1.4, 1.04, -0.24, 0.12, 5);
      // 花箱两头小地灯
      [-1.32, 1.32].forEach(function (x) {
        CY(g, THREE, P.black, 0.035, 0.045, 0.07, x, 0.035, 0.44, 12);
        SP(g, THREE, P.bulb, 0.026, x, 0.085, 0.44).castShadow = false;
      });
    }
  };

  var IDS = ['booth4', 'table2', 'boothRound', 'stool', 'booth6', 'table4',
    'stove', 'fridge', 'prep', 'sink', 'oven', 'cashier', 'bar', 'display',
    'pickup', 'sauceBar', 'mingdang', 'shelf', 'plant', 'planter', 'sofa',
    'boothScreen', 'kidsCorner', 'waitBench', 'pendant', 'brandwall', 'neon',
    'greenWall', 'dishWindow', 'bakeryWindow', 'greenWindow', 'outdoorSet',
    'shadeUmbrella', 'flowerFence'];

  function build(THREE, catItem) {
    var g = new THREE.Group();
    var item = (catItem && typeof catItem === 'object') ? catItem : {};
    g.name = 'decor3d_' + (item.id || 'unknown');
    var P = palette(THREE);
    var fn = Object.prototype.hasOwnProperty.call(builders, item.id)
      ? builders[item.id] : null;
    if (fn) {
      fn(g, THREE, P);
    } else {
      // 未知 id 占位盒，尺寸坏数按一格算、封顶十格
      function dim(v) {
        return (typeof v === 'number' && isFinite(v) && v > 0) ? Math.min(v, 10) : 1;
      }
      var w = dim(item.w), d = dim(item.d);
      B(g, THREE, P.mat(0xe0a93e, 0.8), w * 0.9, 0.8, d * 0.9, 0, 0.4, 0);
      B(g, THREE, P.woodDark, w * 0.94, 0.06, d * 0.94, 0, 0.83, 0);
      B(g, THREE, P.black, w * 0.94, 0.08, d * 0.94, 0, 0.04, 0);
    }
    return g;
  }

  // ---------- 店里的人 ----------
  // 店员与顾客简模：比例自然（站高约 1.72 米）、干净明快的配色。
  // opts: { role:'staff'|'customer', duty:'counter'|'kitchen'|'floor',
  //         pose:'stand'|'sit', variant:整数, hold:'tray'|'phone'|null }
  // 原点在脚下地面、面朝 +z；parts 挂在 userData 上供轻微动作使用。
  var PERSON_SKIN = [0xf2c9a4, 0xeab98f, 0xdda075, 0xc98a5e, 0xf6d3ae];
  var PERSON_HAIR = [0x2b211c, 0x4a3220, 0x6b4a2a, 0x1c1c22, 0x8a5a34, 0x3a2a3f];
  var PERSON_OUTFITS = [
    [0xe0a93e, 0x27435f], [0xc25e3a, 0xf0e6d2], [0x2e8b8b, 0x33383d],
    [0xf2e3c8, 0x2a7d57], [0xe88ca0, 0x27435f], [0x6fb3d9, 0xf6efe3],
    [0xa58fd0, 0x33383d], [0xe4572e, 0x3a5a80], [0x57a85e, 0xf0e6d2],
    [0xf6efe3, 0xc25e3a]
  ];
  function capsule(g, THREE, m, r, len, x, y, z, rx, ry, rz, sx, sy, sz) {
    var geo = THREE.CapsuleGeometry
      ? new THREE.CapsuleGeometry(r, len, 6, 14)
      : new THREE.CylinderGeometry(r, r, len + r * 2, 14);
    var mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    if (sx || sy || sz) mesh.scale.set(sx || 1, sy || 1, sz || 1);
    g.add(finish(mesh));
    return mesh;
  }
  // 人物细节构成（纯测算，可单测）：同一 variant 样子确定，坏输入按普通客人算。
  // 店员靠帽子+围裙+工牌认，厨师靠厨师帽+领巾+米白围裙认，客人靠发型与随身小物区分。
  var PERSON_HAIRSTYLES = ['crop', 'bun', 'long', 'bob', 'ponytail', 'curly'];
  function personDetailPlan(opts) {
    opts = (opts && typeof opts === 'object') ? opts : {};
    var variant = Math.abs(Math.floor(
      (typeof opts.variant === 'number' && isFinite(opts.variant)) ? opts.variant : 0));
    var staff = opts.role === 'staff';
    var kitchen = staff && opts.duty === 'kitchen';
    var sit = opts.pose === 'sit';
    var hold = (opts.hold === 'tray' || opts.hold === 'phone') ? opts.hold : null;
    var plan = {
      role: staff ? 'staff' : 'customer',
      duty: kitchen ? 'kitchen' : (staff ? (opts.duty === 'counter' ? 'counter' : 'floor') : null),
      pose: sit ? 'sit' : 'stand',
      variant: variant,
      hair: kitchen ? 'chefhat' : (staff ? 'cap' : PERSON_HAIRSTYLES[variant % 6]),
      capTail: staff && !kitchen ? (variant % 2 ? 'ponytail' : 'bun') : null,
      collar: staff ? 'shirt' : ['crew', 'vneck', 'shirt'][variant % 3],
      apron: staff ? (kitchen ? 'cream' : 'green') : null,
      badge: staff,
      neckerchief: kitchen,
      glasses: !staff && variant % 5 === 2,
      earrings: !staff && variant % 4 === 1,
      bag: (!staff && variant % 3 !== 1) ? (variant % 2 ? 'shoulder' : 'tote') : null,
      watch: variant % 4 === 0,
      coffee: !staff && !sit && !hold && variant % 4 === 1,
      shoe: staff ? 'work' : ['sneaker', 'loafer', 'sneaker', 'heel'][variant % 4],
      cuff: true,
      belt: !staff && variant % 5 !== 3
    };
    plan.accessories = ['glasses', 'earrings', 'bag', 'watch', 'coffee', 'badge', 'neckerchief']
      .filter(function (k) { return !!plan[k]; }).length;
    return plan;
  }
  function buildPerson(THREE, opts) {
    opts = (opts && typeof opts === 'object') ? opts : {};
    var plan = personDetailPlan(opts);
    var P = palette(THREE);
    var variant = plan.variant;   // 已清洗：无穷/字符串等坏数按普通客人算
    var staff = opts.role === 'staff';
    var sit = opts.pose === 'sit';
    var skin = P.mat(PERSON_SKIN[variant % PERSON_SKIN.length], 0.62);
    var hairM = P.mat(PERSON_HAIR[(variant * 2 + 1) % PERSON_HAIR.length], 0.72);
    var outfit = PERSON_OUTFITS[variant % PERSON_OUTFITS.length];
    var topM = staff ? P.mat(variant % 2 ? 0xf8f1e4 : 0xeef3ee, 0.8) : P.mat(outfit[0], 0.8);
    var bottomM = staff ? P.mat(0x33383d, 0.85) : P.mat(outfit[1], 0.85);
    var shoeM = P.mat(staff ? 0x2b2f33 : [0xf6efe3, 0x8a5a34, 0x2b2f33][variant % 3], 0.6);
    var skirt = !staff && variant % 5 === 3;

    var g = new THREE.Group();
    g.name = 'decor3d_person';
    var hipY = sit ? 0.55 : 0.92;
    var torsoY = sit ? 0.86 : 1.14;
    var shoulderY = sit ? 1.12 : 1.4;
    var headY = sit ? 1.32 : 1.6;

    // 腿与鞋：鞋型随人不同，裤脚有一道收口
    function shoe(lx, zBase) {
      if (plan.shoe === 'heel') {
        B(g, THREE, shoeM, 0.085, 0.035, 0.23, lx, 0.045, zBase + 0.02, 0.16);
        B(g, THREE, shoeM, 0.05, 0.07, 0.045, lx, 0.035, zBase - 0.085);
      } else {
        B(g, THREE, shoeM, 0.09, 0.06, 0.25, lx, 0.03, zBase);
        B(g, THREE, P.white, 0.094, 0.024, 0.254, lx, 0.012, zBase);
        if (plan.shoe === 'sneaker') {
          B(g, THREE, P.mat(0xc25e3a, 0.7), 0.094, 0.018, 0.05, lx, 0.045, zBase + 0.02);
          B(g, THREE, P.white, 0.06, 0.012, 0.09, lx, 0.062, zBase - 0.01);
        } else if (plan.shoe === 'loafer') {
          B(g, THREE, P.brass, 0.05, 0.014, 0.03, lx, 0.062, zBase + 0.03);
        }
      }
    }
    [-1, 1].forEach(function (side) {
      var lx = side * 0.09;
      if (sit) {
        capsule(g, THREE, skirt ? skin : bottomM, 0.065, 0.3, lx, 0.52, 0.19, Math.PI / 2 - 0.08);
        capsule(g, THREE, skirt ? skin : bottomM, 0.052, 0.34, lx, 0.26, 0.38);
        shoe(lx, 0.44);
      } else {
        capsule(g, THREE, skirt ? skin : bottomM, 0.062, 0.62, lx, 0.48, 0);
        if (!skirt) TOR(g, THREE, bottomM, 0.06, 0.014, lx, 0.14, 0, Math.PI / 2); // 裤脚收口
        shoe(lx, 0.045);
      }
    });
    if (skirt) {
      CY(g, THREE, bottomM, 0.165, 0.25, 0.36, 0, sit ? 0.52 : 0.76, sit ? 0.08 : 0, 20);
      var hem = TOR(g, THREE, P.cream, 0.248, 0.012, 0, sit ? 0.36 : 0.6, sit ? 0.08 : 0, Math.PI / 2);
      hem.scale.set(1, 1, 1);
    }
    // 髋与躯干
    var hips = SP(g, THREE, skirt ? bottomM : bottomM, 0.15, 0, hipY, sit ? 0.02 : 0, 1.15, 0.78, 0.82);
    hips.name = 'p_hips';
    var torso = capsule(g, THREE, topM, 0.155, 0.34, 0, torsoY, 0, 0, 0, 0, 1.18, 1, 0.74);
    torso.name = 'p_torso';
    if (plan.collar === 'vneck') {
      B(g, THREE, P.cream, 0.11, 0.16, 0.016, 0, torsoY + 0.24, 0.108, 0.06);    // V 领内搭
      B(g, THREE, topM, 0.03, 0.17, 0.02, -0.055, torsoY + 0.25, 0.112, 0.06, 0, 0.42);
      B(g, THREE, topM, 0.03, 0.17, 0.02, 0.055, torsoY + 0.25, 0.112, 0.06, 0, 0, -0.42);
    } else if (plan.collar === 'shirt') {
      TOR(g, THREE, topM, 0.08, 0.02, 0, torsoY + 0.315, 0.005, Math.PI / 2);    // 衬衫领座
      B(g, THREE, topM, 0.075, 0.1, 0.014, -0.045, torsoY + 0.26, 0.112, 0.1, 0, 0.35); // 领尖
      B(g, THREE, topM, 0.075, 0.1, 0.014, 0.045, torsoY + 0.26, 0.112, 0.1, 0, -0.35);
      if (!staff) {
        for (var bi = 0; bi < 3; bi++) {
          SP(g, THREE, P.cream, 0.011, 0, torsoY + 0.14 - bi * 0.13, 0.12).castShadow = false; // 纽扣
        }
      }
    } else {
      TOR(g, THREE, topM, 0.078, 0.024, 0, torsoY + 0.31, 0.01, Math.PI / 2);    // 圆领罗纹
    }
    if (plan.belt) {
      var belt = TOR(g, THREE, P.mat(0x5a3d24, 0.6), 0.168, 0.02, 0, hipY + 0.14, sit ? 0.02 : 0, Math.PI / 2);
      belt.scale.set(1.08, 0.82, 1);
      B(g, THREE, P.brass, 0.055, 0.04, 0.014, 0, hipY + 0.14, 0.145);           // 皮带扣
    }
    if (staff) {
      // 围裙：店员墨绿、厨师米白，胸兜 + 下摆 + 口袋 + 腰后系带
      var apronM = plan.apron === 'cream' ? P.cream : P.greenDeep;
      var apronTrim = plan.apron === 'cream' ? P.green : P.green;
      B(g, THREE, apronM, 0.25, 0.26, 0.025, 0, torsoY + 0.16, 0.125, 0.05);
      B(g, THREE, apronM, 0.34, 0.52, 0.025, 0, torsoY - 0.24, 0.12, 0.04);
      B(g, THREE, apronTrim, 0.2, 0.13, 0.012, 0, torsoY - 0.3, 0.138, 0.04);
      B(g, THREE, P.brass, 0.07, 0.07, 0.012, 0.07, torsoY + 0.2, 0.14, 0.05);   // 工牌
      B(g, THREE, P.white, 0.045, 0.045, 0.006, 0.07, torsoY + 0.2, 0.148, 0.05);
      CY(g, THREE, P.greenDeep, 0.012, 0.012, 0.2, -0.09, torsoY + 0.32, 0.09, 6, 0.5, 0, 0.45);
      CY(g, THREE, P.greenDeep, 0.012, 0.012, 0.2, 0.09, torsoY + 0.32, 0.09, 6, 0.5, 0, -0.45);
      B(g, THREE, apronTrim, 0.09, 0.05, 0.02, -0.07, hipY + 0.12, -0.15, 0, 0, 0.5); // 腰后蝴蝶结
      B(g, THREE, apronTrim, 0.09, 0.05, 0.02, 0.07, hipY + 0.12, -0.15, 0, 0, -0.5);
    } else if (variant % 3 === 0) {
      B(g, THREE, P.cream, 0.2, 0.42, 0.02, 0, torsoY + 0.02, 0.118, 0.03);     // 内搭
      SP(g, THREE, P.brass, 0.016, -0.12, torsoY + 0.12, 0.115);
      SP(g, THREE, P.brass, 0.016, 0.12, torsoY + 0.12, 0.115);
    }

    // 手臂（肩/肘两段，挂组供动作）
    function arm(side) {
      var sh = new THREE.Group();
      sh.position.set(side * 0.205, shoulderY, 0);
      sh.name = side < 0 ? 'p_armL' : 'p_armR';
      g.add(sh);
      SP(sh, THREE, topM, 0.062, 0, 0.01, 0);                                    // 肩头
      capsule(sh, THREE, topM, 0.048, 0.2, 0, -0.14, 0);                         // 上臂（袖）
      var el = new THREE.Group();
      el.position.set(0, -0.29, 0);
      el.name = side < 0 ? 'p_foreL' : 'p_foreR';
      sh.add(el);
      CY(el, THREE, staff ? P.greenDeep : P.cream, 0.054, 0.05, 0.055, 0, -0.015, 0, 14); // 袖口
      capsule(el, THREE, skin, 0.04, 0.18, 0, -0.12, 0);                         // 前臂
      SP(el, THREE, skin, 0.046, 0, -0.27, 0, 0.9, 1.1, 0.9);                    // 手
      if (plan.watch && side < 0) {
        TOR(el, THREE, P.mat(0x5a3d24, 0.55), 0.045, 0.011, 0, -0.215, 0, Math.PI / 2); // 表带
        CY(el, THREE, P.brass, 0.026, 0.026, 0.012, 0, -0.215, 0.042, 14, Math.PI / 2); // 表盘
      }
      return { sh: sh, el: el };
    }
    var armL = arm(-1), armR = arm(1);
    armL.sh.rotation.z = 0.1; armR.sh.rotation.z = -0.1;
    if (sit) {
      armL.sh.rotation.x = -0.38; armR.sh.rotation.x = -0.38;
      armL.el.rotation.x = -0.85; armR.el.rotation.x = -0.95;
    } else if (opts.hold === 'tray') {
      armL.sh.rotation.x = -0.25; armL.el.rotation.x = -1.32;
      armR.sh.rotation.x = -0.15; armR.el.rotation.x = -0.4;
      var tray = new THREE.Group();
      tray.position.set(0, -0.3, 0.02);
      tray.rotation.x = 1.57;
      armL.el.add(tray);
      CY(tray, THREE, P.woodDark, 0.17, 0.15, 0.018, 0, 0, 0, 24);
      CY(tray, THREE, P.white, 0.04, 0.032, 0.08, -0.06, 0.05, 0.03, 14);
      CY(tray, THREE, P.teal, 0.04, 0.032, 0.08, 0.07, 0.05, -0.04, 14);
      bowlFood(tray, THREE, P, 0.02, 0.01, 0.09, 0xe8a34c, 0.8);
    } else if (opts.hold === 'phone') {
      armR.sh.rotation.x = -0.3; armR.el.rotation.x = -1.15;
      armL.el.rotation.x = -0.25;
      var caseM = P.mat([0xc25e3a, 0x2e8b8b, 0xe0a93e, 0x27435f][variant % 4], 0.5);
      B(armR.el, THREE, caseM, 0.078, 0.152, 0.013, 0, -0.3, 0.045, -0.5);
      B(armR.el, THREE, P.screen, 0.065, 0.135, 0.005, 0, -0.3, 0.053, -0.5).castShadow = false;
      SP(armR.el, THREE, P.black, 0.009, -0.02, -0.245, 0.04).castShadow = false; // 摄像头
    } else if (plan.coffee) {
      armL.sh.rotation.x = -0.3; armL.el.rotation.x = -1.05;
      armR.el.rotation.x = -0.3;
      CY(armL.el, THREE, P.white, 0.038, 0.03, 0.11, 0, -0.32, 0.03, 14, 0.35);  // 咖啡杯
      CY(armL.el, THREE, P.terra, 0.04, 0.037, 0.045, 0, -0.325, 0.032, 14, 0.35); // 杯套
      CY(armL.el, THREE, P.cream, 0.04, 0.04, 0.014, 0, -0.27, 0.012, 14, 0.35);  // 杯盖
    } else if (staff && opts.duty === 'kitchen') {
      armR.sh.rotation.x = -0.72; armR.el.rotation.x = -0.45;
      armL.sh.rotation.x = -0.3; armL.el.rotation.x = -0.6;
    } else if (staff) {
      armL.sh.rotation.x = -0.28; armR.sh.rotation.x = -0.28;
      armL.el.rotation.x = -0.62; armR.el.rotation.x = -0.62;
    } else {
      armL.el.rotation.x = -0.22; armR.el.rotation.x = -0.3;
    }

    if (plan.bag === 'shoulder') {
      var bagM = P.mat([0x8a5a34, 0x27435f, 0xc25e3a][variant % 3], 0.62);
      B(g, THREE, bagM, 0.045, 0.62, 0.014, -0.02, torsoY + 0.02, 0.125, 0.04, 0, 0.62); // 斜挎带
      B(g, THREE, bagM, 0.2, 0.16, 0.07, 0.24, hipY - 0.02, 0.05, 0, 0, -0.06);  // 包身
      B(g, THREE, P.cream, 0.2, 0.055, 0.074, 0.24, hipY + 0.045, 0.05, 0, 0, -0.06); // 包盖
      SP(g, THREE, P.brass, 0.016, 0.24, hipY + 0.01, 0.09).castShadow = false;  // 包扣
    } else if (plan.bag === 'tote') {
      var toteM = P.fabric([0xf0e6d2, 0xe88ca0, 0x6fb3d9][variant % 3], 0.3, 0.35);
      var toteX = sit ? -0.34 : -0.3, toteY = sit ? 0.62 : 0.52;
      B(g, THREE, toteM, 0.26, 0.3, 0.09, toteX, toteY, sit ? 0.12 : 0.02);
      B(g, THREE, P.terra, 0.26, 0.05, 0.094, toteX, toteY + 0.1, sit ? 0.12 : 0.02);
      TOR(g, THREE, P.mat(0x8a5a34, 0.6), 0.075, 0.011, toteX, toteY + 0.2, sit ? 0.12 : 0.02, 0, 0, 0, Math.PI);
    }

    // 头与发型
    CY(g, THREE, skin, 0.045, 0.05, 0.11, 0, headY - 0.145, 0, 12);             // 脖子
    var head = new THREE.Group();
    head.position.set(0, headY, 0);
    head.name = 'p_head';
    g.add(head);
    SP(head, THREE, skin, 0.115, 0, 0, 0, 0.94, 1.06, 0.98);
    SP(head, THREE, skin, 0.026, -0.108, -0.01, 0, 0.5, 0.85, 0.7);              // 耳朵
    SP(head, THREE, skin, 0.026, 0.108, -0.01, 0, 0.5, 0.85, 0.7);
    var eyeM = P.mat(0x2b211c, 0.3);
    [-1, 1].forEach(function (side) {
      SP(head, THREE, P.white, 0.0165, side * 0.04, 0.015, 0.1, 1, 1.15, 0.55).castShadow = false; // 眼白
      SP(head, THREE, eyeM, 0.0088, side * 0.04, 0.016, 0.108).castShadow = false;                  // 瞳孔
      SP(head, THREE, P.white, 0.003, side * 0.037, 0.021, 0.115).castShadow = false;               // 眼神光
    });
    B(head, THREE, hairM, 0.036, 0.008, 0.006, -0.04, 0.048, 0.106, 0, 0, 0.12);
    B(head, THREE, hairM, 0.036, 0.008, 0.006, 0.04, 0.048, 0.106, 0, 0, -0.12);
    SP(head, THREE, skin, 0.016, 0, -0.018, 0.112, 0.8, 1.1, 0.8);               // 鼻子
    var mouth = TOR(head, THREE, P.mat(0xb85c4e, 0.6), 0.022, 0.005, 0, -0.038, 0.102, 0, 0, Math.PI, Math.PI);
    mouth.scale.set(1, 0.72, 1);
    mouth.castShadow = false;
    var blushM = P.mat(0xf0a58e, 0.85);
    SP(head, THREE, blushM, 0.02, -0.068, -0.032, 0.09, 1, 0.6, 0.35).castShadow = false;
    SP(head, THREE, blushM, 0.02, 0.068, -0.032, 0.09, 1, 0.6, 0.35).castShadow = false;
    if (plan.glasses) {
      [-1, 1].forEach(function (side) {
        TOR(head, THREE, P.mat(0x33383d, 0.4, 0.3), 0.027, 0.004, side * 0.041, 0.017, 0.108).castShadow = false;
        B(head, THREE, P.mat(0x33383d, 0.4, 0.3), 0.005, 0.005, 0.1, side * 0.1, 0.03, 0.055).castShadow = false;
      });
      B(head, THREE, P.mat(0x33383d, 0.4, 0.3), 0.03, 0.005, 0.005, 0, 0.024, 0.11).castShadow = false;
    }
    if (plan.earrings) {
      SP(head, THREE, P.brass, 0.011, -0.112, -0.045, 0).castShadow = false;
      SP(head, THREE, P.brass, 0.011, 0.112, -0.045, 0).castShadow = false;
    }

    if (staff && opts.duty === 'kitchen') {
      CY(head, THREE, P.white, 0.118, 0.122, 0.09, 0, 0.1, -0.005, 20);          // 厨师帽
      SP(head, THREE, P.white, 0.13, 0, 0.2, -0.01, 1, 0.78, 1);
      SP(head, THREE, P.white, 0.08, -0.08, 0.16, -0.02);
      SP(head, THREE, P.white, 0.08, 0.08, 0.16, -0.02);
      SP(head, THREE, hairM, 0.115, 0, 0.01, -0.035, 0.96, 1, 0.95);
      TOR(head, THREE, P.mat(0xc25e3a, 0.8), 0.062, 0.02, 0, -0.135, 0.01, Math.PI / 2); // 厨师领巾
      SP(head, THREE, P.mat(0xc25e3a, 0.8), 0.026, 0, -0.16, 0.07);              // 领巾结
    } else if (staff) {
      SP(head, THREE, hairM, 0.117, 0, 0.015, -0.03, 0.96, 1.02, 0.96);          // 帽下头发
      var cap = SP(head, THREE, P.greenDeep, 0.124, 0, 0.062, -0.008, 1, 0.74, 1);
      cap.name = 'p_cap';
      var brim = CY(head, THREE, P.greenDeep, 0.085, 0.085, 0.014, 0, 0.052, 0.13, 18);
      brim.scale.set(1.15, 1, 1.35);
      SP(head, THREE, P.brass, 0.018, 0, 0.085, 0.108).castShadow = false;
      if (plan.capTail === 'ponytail') {
        capsule(head, THREE, hairM, 0.038, 0.24, 0, -0.12, -0.115, 0.18);
        TOR(head, THREE, P.mustard, 0.034, 0.01, 0, 0.015, -0.108, 0.5);
      } else {
        SP(head, THREE, hairM, 0.048, 0, 0.045, -0.11);                          // 帽后丸子头
      }
    } else {
      SP(head, THREE, hairM, 0.121, 0, 0.03, -0.022, 0.98, 1.04, 1);             // 发顶
      if (plan.hair === 'curly') {
        [[0, 0.1, 0.02], [-0.07, 0.07, 0.03], [0.07, 0.07, 0.03], [-0.1, 0.01, -0.02],
         [0.1, 0.01, -0.02], [0, 0.06, -0.08], [-0.05, 0.11, -0.04], [0.05, 0.11, -0.04]
        ].forEach(function (p) { SP(head, THREE, hairM, 0.052, p[0], p[1], p[2]); }); // 卷发团
      } else {
        SP(head, THREE, hairM, 0.09, 0.012, 0.088, 0.028, 1.28, 0.55, 1);        // 刘海
      }
      if (plan.hair === 'crop') {
        B(head, THREE, hairM, 0.02, 0.07, 0.03, -0.105, -0.01, 0.045);           // 鬓角
        B(head, THREE, hairM, 0.02, 0.07, 0.03, 0.105, -0.01, 0.045);
        SP(head, THREE, hairM, 0.1, 0.03, 0.1, 0.01, 1.1, 0.5, 1);               // 侧分发束
      } else if (plan.hair === 'bun') {
        SP(head, THREE, hairM, 0.056, 0, 0.125, -0.095);                         // 丸子头
        TOR(head, THREE, P.mustard, 0.045, 0.012, 0, 0.095, -0.085, 0.7);
        capsule(head, THREE, hairM, 0.026, 0.12, -0.105, -0.07, 0.02);           // 耳边碎发
        capsule(head, THREE, hairM, 0.026, 0.12, 0.105, -0.07, 0.02);
      } else if (plan.hair === 'long') {
        capsule(head, THREE, hairM, 0.095, 0.34, 0, -0.2, -0.088, 0, 0, 0, 1.18, 1, 0.55); // 长发
        capsule(head, THREE, hairM, 0.032, 0.2, -0.108, -0.13, 0.01);
        capsule(head, THREE, hairM, 0.032, 0.2, 0.108, -0.13, 0.01);
        B(head, THREE, P.mat(0xd94f6a, 0.6), 0.05, 0.018, 0.02, 0.075, 0.085, 0.075, 0, 0, -0.3); // 发夹
      } else if (plan.hair === 'bob') {
        SP(head, THREE, hairM, 0.128, 0, -0.005, -0.03, 1.02, 1.14, 1.02);       // 波波头
        var bobHem = TOR(head, THREE, hairM, 0.118, 0.02, 0, -0.115, -0.02, Math.PI / 2);
        bobHem.scale.set(1, 0.92, 1);
      } else if (plan.hair === 'ponytail') {
        capsule(head, THREE, hairM, 0.042, 0.3, 0, -0.13, -0.13, 0.22);          // 马尾
        TOR(head, THREE, P.mat(0x2e8b8b, 0.7), 0.038, 0.011, 0, 0.03, -0.115, 0.55); // 发圈
      }
    }

    var hScale = 0.97 + (variant % 4) * 0.02;
    g.scale.setScalar(hScale);
    g.userData.isPerson = true;
    g.userData.pose = sit ? 'sit' : 'stand';
    g.userData.phase = (variant % 12) * 0.83 + (staff ? 0.4 : 0);
    g.userData.parts = {
      head: head, torso: torso,
      armL: armL.sh, armR: armR.sh, foreL: armL.el, foreR: armR.el,
      armLx: armL.sh.rotation.x, armRx: armR.sh.rotation.x,
      foreLx: armL.el.rotation.x, foreRx: armR.el.rotation.x
    };
    return g;
  }

  // ---------- 房间 ----------
  function buildRoom(THREE, opts) {
    opts = (opts && typeof opts === 'object') ? opts : {};
    // 店堂格数有界：坏数回开局 14×10，超大数封顶，免得格线画到没完
    function dim(v, dft) {
      return (typeof v === 'number' && isFinite(v) && v > 0)
        ? Math.max(1, Math.min(64, Math.floor(v))) : dft;
    }
    var cols = dim(opts.cols, 14), rows = dim(opts.rows, 10);
    var W = cols, D = rows, H = 3.4;
    var sx = W / 14, sz = D / 10;   // 装饰位置随店面大小缩放，标准店为 1
    var kitchenRows = dim(opts.kitchenRows, 2);
    var frontRows = dim(opts.frontRows, 2);
    var tierId = (typeof opts.tier === 'string') ? opts.tier : 'standard';
    var g = new THREE.Group();
    g.name = 'decor3d_room';
    var P = palette(THREE);
    var i, x, z;
    /* 墙面地面风格：不给就是开局样子，建出来的房间与从前一模一样。
     * 门头招牌同理：不给是开局的品牌发光字，店名不给写品牌名。 */
    var plan = roomStylePlan(opts.wallStyle, opts.floorStyle);
    g.userData.wallStyle = plan.wall.id;
    g.userData.floorStyle = plan.floor.id;
    var signPlan = signStylePlan(opts.signStyle, opts.storeName);
    g.userData.signStyle = signPlan.id;
    g.userData.storeName = signPlan.storeName;
    g.userData.tier = tierId;
    g.userData.cols = cols;
    g.userData.rows = rows;
    function wallMat(w, h) { return P.wallStyleTex(plan.wall, w, h); }
    function wainscotMat(w, h) {
      if (plan.wall.wainscot === 'green') return P.leather(0x174a33, w, h);
      if (plan.wall.wainscot === 'woodDark') return P.texMat('wood', 0x8f5c33, w, h);
      return P.woodPanel(w, h);
    }

    // 外部地面（深蓝灰，衬得店里暖光更亮）
    var ground = B(g, THREE, P.mat(0x2c4556, 1, 0, { envMapIntensity: 0.15 }), W + 26, 0.1, D + 26, 0, -0.27, 2);
    ground.castShadow = false;

    // 地面按风格换肌理与光泽：原木/深色木纹走地板纹，石材走大理石纹，
    // 拼砖走黑白格；清漆面带反射感，吊灯和窗光在地上拖出柔亮。
    var fTex = floorTexture(THREE, cols, rows, plan.floor.kind);
    var fBump = fTex ? floorTexture(THREE, cols, rows, plan.floor.kind) : null;
    if (fBump && 'colorSpace' in fBump) fBump.colorSpace = THREE.NoColorSpace || '';
    var floorMat = fTex
      ? (THREE.MeshPhysicalMaterial
        ? new THREE.MeshPhysicalMaterial({
            color: plan.floor.color, map: fTex, bumpMap: fBump, bumpScale: 0.012,
            roughness: plan.floor.roughness, clearcoat: plan.floor.clearcoat,
            clearcoatRoughness: 0.3, envMapIntensity: 0.9
          })
        : new THREE.MeshStandardMaterial({
            color: plan.floor.color, map: fTex, bumpMap: fBump, bumpScale: 0.012,
            roughness: plan.floor.roughness + 0.06, envMapIntensity: 0.8
          }))
      : P.mat(plan.floor.fallback, 0.6, 0, { envMapIntensity: 0.55 });
    var floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.18, D), floorMat);
    floor.position.set(0, -0.09, 0);
    floor.receiveShadow = true;
    g.add(floor);
    if (!fTex && plan.floor.kind === 'floor') { // 无 canvas 时木地板用薄板拼条纹
      for (i = 0; i < rows * 2; i++) {
        var strip = B(g, THREE, i % 2 ? P.wood : P.woodLight, W, 0.012, 0.48,
          0, 0.006, -D / 2 + 0.25 + i * 0.5);
        strip.castShadow = false;
      }
    }
    B(g, THREE, P.woodDeep, W + 0.24, 0.2, D + 0.24, 0, -0.16, 0).castShadow = false; // 地台收边

    // 地面网格线（淡色，1 米一格）
    var pts = [];
    for (i = 0; i <= cols; i++) { x = -W / 2 + i; pts.push(x, 0.012, -D / 2, x, 0.012, D / 2); }
    for (i = 0; i <= rows; i++) { z = -D / 2 + i; pts.push(-W / 2, 0.012, z, W / 2, 0.012, z); }
    var gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    var grid = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.16
    }));
    g.add(grid);

    /* 分区地面（v3.04）：后厨出品区一层浅青瓷砖面、黄铜线
     * 标出出品口，堂食中间一块墨绿边框地毯，等位临街区一
     * 条暖色地垫带；都在地面上，不挡摆家具。包间区另有
     * 地面边框与一圈顶梁，坐在里面像个小包间。 */
    var kitchenBand = B(g, THREE, P.mat(0xa8bfb0, 0.55), W - 0.1, 0.014,
      kitchenRows - 0.08, 0, 0.008, -D / 2 + kitchenRows / 2);
    kitchenBand.castShadow = false;
    var passLine = B(g, THREE, P.brass, W - 0.4, 0.02, 0.07,
      0, 0.014, -D / 2 + kitchenRows);
    passLine.castShadow = false;
    var rugW = Math.max(3, W - 5), rugD = Math.max(2.4, D - kitchenRows - frontRows - 1.6);
    var rugZ = -D / 2 + kitchenRows + (D - kitchenRows - frontRows) / 2;
    var rug = B(g, THREE, P.mat(0x2a6b4c, 0.95), rugW, 0.012, rugD, 0, 0.007, rugZ);
    rug.castShadow = false;
    var rugIn = B(g, THREE, P.mat(0xf0e4cc, 0.95), rugW - 0.36, 0.014, rugD - 0.36,
      0, 0.009, rugZ);
    rugIn.castShadow = false;
    var frontBand = B(g, THREE, P.mat(0xd9b98a, 0.9), W - 0.1, 0.012,
      frontRows - 0.12, 0, 0.007, D / 2 - frontRows / 2);
    frontBand.castShadow = false;
    /* 出品口暖灯（大店与旗舰店）：一排黄铜小吊灯照着出品
     * 台，菜端出来是热的；小店标准店出品口靠吊灯排照亮，
     * 不另加灯，画面不臃肿。 */
    if (tierId === 'large' || tierId === 'flagship') {
      var passLampN = Math.max(3, Math.round(W / 4.5));
      for (i = 0; i < passLampN; i++) {
        x = -W / 2 + (i + 0.5) * (W / passLampN);
        pendantLamp(g, THREE, P, x, -D / 2 + kitchenRows - 0.45, 2.28, H - 0.2, P.brass);
      }
    }
    var pz = (opts.privateZone && typeof opts.privateZone === 'object')
      ? opts.privateZone : null;
    if (pz && pz.w > 0 && pz.d > 0) {
      var pcx = pz.x + pz.w / 2 - W / 2, pcz = pz.z + pz.d / 2 - D / 2;
      var pFloor = B(g, THREE, P.mat(0x8a5a3a, 0.85), pz.w - 0.08, 0.016,
        pz.d - 0.08, pcx, 0.01, pcz);
      pFloor.castShadow = false;
      B(g, THREE, P.brass, pz.w, 0.022, 0.06, pcx, 0.016, pcz - pz.d / 2 + 0.03)
        .castShadow = false;
      B(g, THREE, P.brass, 0.06, 0.022, pz.d, pcx - pz.w / 2 + 0.03, 0.016, pcz)
        .castShadow = false;
      /* 包间顶梁与垂帘边：只在头顶，不挡人进出与摆家具 */
      B(g, THREE, P.woodDark, pz.w, 0.14, 0.12, pcx, H - 0.32, pcz - pz.d / 2);
      B(g, THREE, P.woodDark, 0.12, 0.14, pz.d, pcx - pz.w / 2, H - 0.32, pcz);
      for (i = 0; i < Math.floor(pz.w / 0.45); i++) {
        CY(g, THREE, P.brass, 0.012, 0.012, 0.5,
          pcx - pz.w / 2 + 0.3 + i * 0.45, H - 0.64, pcz - pz.d / 2, 6)
          .castShadow = false;
      }
      pendantLamp(g, THREE, P, pcx, pcz, 2.3, H - 0.25, P.greenDeep);
    }

    // 后墙（-z）：暖白 + 木饰面墙裙 + 菜单牌 + 层架
    B(g, THREE, wallMat(W, H), W + 0.4, H, 0.2, 0, H / 2, -D / 2 - 0.1);
    B(g, THREE, wainscotMat(W, 1.05), W, 1.05, 0.05, 0, 0.525, -D / 2 + 0.025);
    B(g, THREE, P.woodDark, W, 0.06, 0.07, 0, 1.08, -D / 2 + 0.03);
    B(g, THREE, P.woodDark, W, 0.12, 0.06, 0, 0.06, -D / 2 + 0.03);              // 踢脚线
    if (plan.wall.panelTrim) {                                                    // 墨绿墙板黄铜线框
      var trimHalf = Math.min(1.15, W / 10 - 0.25);
      for (i = 0; i < 5; i++) {
        x = -W / 2 + (i + 0.5) * (W / 5);
        B(g, THREE, P.brass, 0.035, 1.7, 0.03, x - trimHalf, 2.25, -D / 2 + 0.02);
        B(g, THREE, P.brass, 0.035, 1.7, 0.03, x + trimHalf, 2.25, -D / 2 + 0.02);
        B(g, THREE, P.brass, trimHalf * 2 + 0.04, 0.035, 0.03, x, 3.1, -D / 2 + 0.02);
        B(g, THREE, P.brass, trimHalf * 2 + 0.04, 0.035, 0.03, x, 1.4, -D / 2 + 0.02);
      }
    }
    if (plan.wall.slats) {                                                        // 原木格栅上后墙
      var slatN = Math.max(12, Math.round(W / 14 * 36));
      for (i = 0; i < slatN; i++) {
        B(g, THREE, i % 2 ? P.woodLight : P.wood, 0.09, 2.25, 0.05,
          -W / 2 + 0.35 + i * ((W - 0.7) / Math.max(1, slatN - 1)),
          2.22, -D / 2 + 0.03);
      }
    }
    var mTex = menuTexture(THREE);
    var menuW = Math.min(1.7, W / 8);
    [-4.4, -2.2, 2.2, 4.4].forEach(function (mx0) {
      var mx = mx0 * sx;
      B(g, THREE, P.woodDark, menuW, 1.15, 0.05, mx, 2.35, -D / 2 + 0.05);
      if (mTex) {
        PLANE(g, THREE, new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.7 }),
          menuW - 0.12, 1.03, mx, 2.35, -D / 2 + 0.082);
      } else {
        B(g, THREE, P.greenDeep, menuW - 0.12, 1.03, 0.02, mx, 2.35, -D / 2 + 0.07);
      }
    });
    // 后墙中央字牌
    B(g, THREE, P.greenDeep, 2.3, 0.85, 0.06, 0, 2.5, -D / 2 + 0.05);
    var sTex = signTexture(THREE, '行无疆', 'XING WU JIANG', '#174f36', '#f6efe3', '#c9a24b', false);
    if (sTex) {
      PLANE(g, THREE, new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.65 }),
        2.2, 0.82, 0, 2.5, -D / 2 + 0.085);
    }
    B(g, THREE, P.woodDark, Math.min(5.6, W - 2), 0.05, 0.3, 0, 1.62, -D / 2 + 0.17); // 后墙层架
    for (i = 0; i < 6; i++) bottle(g, THREE, P, -2.3 + i * 0.42, 1.645, -D / 2 + 0.17,
      [0x2c6e3e, 0xb87347, 0x8a2f3a, 0x2e8b8b, 0xf2b134, 0x27435f][i], 0.95);
    for (i = 0; i < 4; i++) ICO(g, THREE, i % 2 ? P.leaf2 : P.leaf1, 0.13,
      0.9 + i * 0.55, 1.78, -D / 2 + 0.17, 1.15, 0.8, 0.9, i);

    // 左侧墙（-x）：大窗格 + 暖白墙垛
    B(g, THREE, wallMat(D, 0.75), 0.2, 0.75, D + 0.4, -W / 2 - 0.1, 0.375, 0);  // 窗下墙
    B(g, THREE, wallMat(D, 0.55), 0.2, 0.55, D + 0.4, -W / 2 - 0.1, H - 0.275, 0); // 窗上墙
    B(g, THREE, wainscotMat(D, 0.75), 0.06, 0.75, D, -W / 2 + 0.02, 0.375, 0);
    for (i = 0; i <= 4; i++) {
      z = -D / 2 + i * (D / 4);
      B(g, THREE, wallMat(0.4, H), 0.22, H, 0.34, -W / 2 - 0.1, H / 2, z);         // 墙垛
    }
    for (i = 0; i < 4; i++) {
      z = -D / 2 + (i + 0.5) * (D / 4);
      var winL = glassPanel(g, THREE, P, 0.03, 2.05, D / 4 - 0.36, -W / 2 - 0.1, 1.8, z);
      winL.material = P.glassWarm;
      B(g, THREE, P.black, 0.07, 0.06, D / 4 - 0.3, -W / 2 - 0.1, 2.84, z);      // 窗框
      B(g, THREE, P.black, 0.07, 0.06, D / 4 - 0.3, -W / 2 - 0.1, 0.76, z);
      B(g, THREE, P.black, 0.05, 2.05, 0.05, -W / 2 - 0.1, 1.8, z);
      B(g, THREE, P.black, 0.05, 0.05, D / 4 - 0.3, -W / 2 - 0.1, 1.8, z);
    }

    // 右侧墙（+x）：暖白 + 木格栅 + 装饰画 + 壁灯
    B(g, THREE, wallMat(D, H), 0.2, H, D + 0.4, W / 2 + 0.1, H / 2, 0);
    B(g, THREE, wainscotMat(D, 1.05), 0.05, 1.05, D, W / 2 - 0.025, 0.525, 0);
    B(g, THREE, P.woodDark, 0.07, 0.06, D, W / 2 - 0.03, 1.08, 0);
    for (i = 0; i < 16; i++) {
      B(g, THREE, P.woodLight, 0.035, 1.5, 0.07, W / 2 - 0.03, 2.35,
        (-3.4 + i * 0.24) * sz);
    }
    [[-1.6, 0x2a7d57], [0.4, 0xe0a93e], [2.4, 0xc25e3a]].forEach(function (art) {
      B(g, THREE, P.woodDark, 0.05, 1.05, 0.8, W / 2 - 0.06, 2.2, (art[0] + 2.2) * sz);
      B(g, THREE, P.mat(art[1], 0.85), 0.02, 0.92, 0.68, W / 2 - 0.09, 2.2, (art[0] + 2.2) * sz);
      SP(g, THREE, P.cream, 0.16, W / 2 - 0.11, 2.35, (art[0] + 2.2) * sz, 0.25, 1, 1);
    });
    [-3.2, 0, 3.2].forEach(function (lz0) {
      var lz = lz0 * sz;
      CY(g, THREE, P.brass, 0.015, 0.015, 0.24, W / 2 - 0.14, 2.95, lz, 8, 0, 0, Math.PI / 2);
      CY(g, THREE, P.brass, 0.05, 0.1, 0.13, W / 2 - 0.28, 2.88, lz, 16);
      SP(g, THREE, P.bulb, 0.035, W / 2 - 0.28, 2.83, lz).castShadow = false;
    });

    // 玻璃幕墙面（+z 入口）：通高玻璃 + 黑框 + 中央双开门
    var fz = D / 2;
    B(g, THREE, wallMat(W, 0.5), W + 0.4, 0.5, 0.22, 0, H - 0.25, fz + 0.08);    // 门头墙
    /* 门头招牌（v3.02）：板面/边框照选中的样子，店名写在字面
     * 上；字面挂发光记号，原亮度随招牌档次、再乘时段倍率，
     * 夜宵最亮。板宽随店名长短走，长名不挤字。 */
    var signScale = cols <= 10 ? 0.8 : cols <= 14 ? 1 : cols <= 18 ? 1.25 : 1.5;
    var signW = Math.min(signPlan.boardWidth * signScale, W - 1.5);
    var signH = signPlan.boardHeight * (cols > 14 ? 1.12 : 1);
    var signY = H - 0.25, signZ = fz + 0.21;
    if (signPlan.depthPlate) {                                                    // 金属字的立体底板
      B(g, THREE, P.mat(0x8a6d2f, 0.32, 0.85, { envMapIntensity: 1.0 }),
        signW + 0.1, signH + 0.08, 0.05, 0, signY, signZ - 0.035);
    }
    var signBoardMat = signPlan.kind === 'carved'
      ? P.texMat('wood', 0xd9a86c, signW, signH)
      : P.mat(signPlan.board, signPlan.kind === 'metal' ? 0.28 : 0.55,
          signPlan.kind === 'metal' ? 0.55 : 0.05, { envMapIntensity: 0.8 });
    B(g, THREE, signBoardMat, signW, signH, signPlan.kind === 'metal' ? 0.11 : 0.07,
      0, signY, signZ);
    var frameMat = signPlan.frame === 'brass' ? P.brass
      : signPlan.frame === 'woodDark' ? P.woodDark : P.black;
    B(g, THREE, frameMat, signW + 0.06, 0.045, 0.09, 0, signY + signH / 2 + 0.02, signZ);
    B(g, THREE, frameMat, signW + 0.06, 0.045, 0.09, 0, signY - signH / 2 - 0.02, signZ);
    B(g, THREE, frameMat, 0.045, signH + 0.08, 0.09, -signW / 2 - 0.02, signY, signZ);
    B(g, THREE, frameMat, 0.045, signH + 0.08, 0.09, signW / 2 + 0.02, signY, signZ);
    if (signPlan.tubes) {                                                         // 霓虹灯管边框
      var tubeZ = signZ + 0.07;
      CY(g, THREE, P.neonPink, 0.016, 0.016, signW - 0.18, 0, signY + signH / 2 - 0.07, tubeZ, 8, 0, 0, Math.PI / 2).castShadow = false;
      CY(g, THREE, P.neonPink, 0.016, 0.016, signW - 0.18, 0, signY - signH / 2 + 0.07, tubeZ, 8, 0, 0, Math.PI / 2).castShadow = false;
      CY(g, THREE, P.neonTeal, 0.014, 0.014, signH - 0.14, -signW / 2 + 0.09, signY, tubeZ, 8).castShadow = false;
      CY(g, THREE, P.neonTeal, 0.014, 0.014, signH - 0.14, signW / 2 - 0.09, signY, tubeZ, 8).castShadow = false;
    }
    if (signPlan.lamps) {                                                         // 雕刻字上方两盏暖黄小灯
      [-signW / 4, signW / 4].forEach(function (lx) {
        CY(g, THREE, P.brass, 0.014, 0.014, 0.3, lx, signY + signH / 2 + 0.1, signZ + 0.12, 8, Math.PI / 2.4);
        CY(g, THREE, P.brass, 0.035, 0.075, 0.09, lx, signY + signH / 2 + 0.16, signZ + 0.24, 14);
        SP(g, THREE, P.bulb, 0.032, lx, signY + signH / 2 + 0.12, signZ + 0.24).castShadow = false;
      });
    }
    var hTex = storeSignTexture(THREE, signPlan);
    if (hTex) {
      var signFaceMat = new THREE.MeshStandardMaterial({
        map: hTex, transparent: true, depthWrite: false,
        emissive: 0xffffff, emissiveMap: hTex,
        emissiveIntensity: signPlan.glowBase,
        roughness: signPlan.kind === 'metal' ? 0.3 : 0.55,
        metalness: signPlan.kind === 'metal' ? 0.6 : 0,
        envMapIntensity: 0.8
      });
      signFaceMat.userData.d3Glow = 'neon';
      signFaceMat.userData.d3GlowBase = signPlan.glowBase;
      signFaceMat.userData.d3SignStyle = signPlan.id;
      var signFace = PLANE(g, THREE, signFaceMat,
        signW - 0.14, signH - 0.06, 0, signY,
        signZ + (signPlan.kind === 'metal' ? 0.062 : 0.042));
      signFace.renderOrder = 2;
      signFace.name = 'decor3d_store_sign';
    } else {
      /* 没法写字时留一条招牌色的亮带，样子还认得出是哪一种。 */
      var stripMat = P.mat(signPlan.board, 0.4, 0.1,
        { emissive: signPlan.board, emissiveIntensity: signPlan.glowBase });
      stripMat.userData.d3Glow = 'neon';
      stripMat.userData.d3GlowBase = signPlan.glowBase;
      B(g, THREE, stripMat, signW - 0.5, 0.09, 0.02, 0, signY, signZ + 0.05).castShadow = false;
    }
    var doorHalf = 1.0;                                                            // 门洞半宽
    var paneW = (W / 2 - doorHalf) / 3;
    [-1, 1].forEach(function (side) {
      for (i = 0; i < 3; i++) {
        x = side * (doorHalf + paneW * (i + 0.5));
        glassPanel(g, THREE, P, paneW - 0.07, 2.82, 0.03, x, 1.47, fz);
        B(g, THREE, P.black, 0.07, 2.9, 0.09, side * (doorHalf + paneW * i), 1.47, fz);
      }
      B(g, THREE, P.black, 0.07, 2.9, 0.09, side * (W / 2 - 0.02), 1.47, fz);
      B(g, THREE, P.black, W / 2 - doorHalf, 0.07, 0.09,
        side * (doorHalf + (W / 2 - doorHalf) / 2), 2.92, fz);
      B(g, THREE, P.black, W / 2 - doorHalf, 0.09, 0.09,
        side * (doorHalf + (W / 2 - doorHalf) / 2), 0.045, fz);
      B(g, THREE, P.black, W / 2 - doorHalf, 0.05, 0.07,
        side * (doorHalf + (W / 2 - doorHalf) / 2), 1.5, fz);                     // 中横档
    });
    // 双开玻璃门（微开示意）+ 把手
    [-1, 1].forEach(function (side) {
      var door = new THREE.Group();
      door.position.set(side * doorHalf, 0, fz);
      door.rotation.y = side * -0.32;
      g.add(door);
      var dp = glassPanel(door, THREE, P, doorHalf - 0.05, 2.72, 0.03, -side * doorHalf / 2, 1.42, 0);
      dp.material = P.glassWarm;
      B(door, THREE, P.black, doorHalf, 0.07, 0.06, -side * doorHalf / 2, 2.8, 0);
      B(door, THREE, P.black, doorHalf, 0.12, 0.06, -side * doorHalf / 2, 0.1, 0);
      B(door, THREE, P.black, 0.06, 2.72, 0.06, -side * (doorHalf - 0.04), 1.42, 0);
      CY(door, THREE, P.brass, 0.018, 0.018, 0.75, -side * (doorHalf - 0.16), 1.15, 0.07, 10);
    });
    B(g, THREE, P.woodDark, 2.3, 0.04, 0.7, 0, 0.02, fz - 0.45);                  // 入口地垫
    B(g, THREE, P.green, 2.1, 0.045, 0.55, 0, 0.025, fz - 0.45);
    // 玻璃幕墙上的斜射高光：街面天光在玻璃上滑过去的样子
    [[-4.6, 0.1], [-2.4, 0.07], [2.6, 0.09], [4.8, 0.06]].forEach(function (st0) {
      var st = [st0[0] * sx, st0[1]];
      var streakMat = new THREE.MeshBasicMaterial({
        color: 0xeaf7ff, transparent: true, opacity: st[1],
        depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      streakMat.userData.d3Glow = 'streak';
      streakMat.userData.d3GlowBase = st[1];
      var streak = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 3.1), streakMat);
      streak.position.set(st[0], 1.5, fz + 0.035);
      streak.rotation.z = 0.42;
      g.add(streak);
    });

    // 天花梁 + 吊灯排（切角无整顶，梁收细不挡堂食视线）
    for (i = 0; i < 4; i++) {
      x = -W / 2 + 1.75 + i * ((W - 3.5) / 3);
      B(g, THREE, P.wood, 0.13, 0.16, D, x, H - 0.08, 0);
    }
    B(g, THREE, P.wood, W, 0.16, 0.13, 0, H - 0.08, -D / 2 + 0.4);
    for (x = -W / 2 + 2.5; x < W / 2 - 1; x += 3) {
      pendantLamp(g, THREE, P, x, -1.6 * sz, 2.42, H - 0.24, P.greenDeep);
      pendantLamp(g, THREE, P, x + 0.75, 1.8 * sz, 2.5, H - 0.24, P.brass);
    }
    // 轨道射灯
    CY(g, THREE, P.black, 0.02, 0.02, W - 3, 0, H - 0.32, -3.6 * sz, 8, 0, 0, Math.PI / 2);
    var trackN = Math.max(4, Math.round(W / 14 * 6));
    for (i = 0; i < trackN; i++) {
      x = -4.6 * sx + i * (9.2 * sx / Math.max(1, trackN - 1));
      CY(g, THREE, P.black, 0.045, 0.06, 0.16, x, H - 0.42, -3.6 * sz, 12, 0.5);
      SP(g, THREE, P.bulb, 0.032, x, H - 0.5, -3.55 * sz).castShadow = false;
    }

    // 窗外：人行道 + 街道 + 绿植示意
    var walk = B(g, THREE, P.mat(0xcac2b4, 0.95), W + 3, 0.14, 2.4, 0, -0.13, fz + 1.35);
    walk.castShadow = false;
    for (i = 0; i < Math.ceil((W + 2) / 2); i++) {
      B(g, THREE, P.mat(0xb5ab99, 0.95), 0.04, 0.012, 2.3, -W / 2 - 1 + i * 2, -0.055, fz + 1.35).castShadow = false;
    }
    /* 大店与旗舰店门外一片外摆木平台（v3.04）：临街摆桌椅
     * 吹风吃饭的地方，边上花箱围着，串灯挂在头顶 */
    if (tierId === 'large' || tierId === 'flagship') {
      var deck = B(g, THREE, P.wood, W - 3, 0.09, 1.9, 0, -0.1, fz + 1.3);
      deck.castShadow = false;
      for (i = 0; i < Math.floor((W - 3) / 0.95); i++) {
        B(g, THREE, P.woodDark, 0.035, 0.012, 1.84,
          -(W - 3) / 2 + 0.5 + i * 0.95, -0.05, fz + 1.3).castShadow = false;
      }
      [-1, 1].forEach(function (side) {
        CY(g, THREE, P.black, 0.03, 0.035, 2.5, side * (W / 2 - 1.7), 1.2, fz + 2.1, 8);
      });
      var bulbN = Math.floor(W / 1.5);
      for (i = 0; i <= bulbN; i++) {
        var bx = -(W - 3.4) / 2 + i * ((W - 3.4) / Math.max(1, bulbN));
        var sag = Math.sin(i / Math.max(1, bulbN) * Math.PI) * 0.28;
        SP(g, THREE, P.bulb, 0.04, bx, 2.42 - sag, fz + 2.1).castShadow = false;
      }
    }
    var road = B(g, THREE, P.mat(0x4a5058, 0.95), W + 14, 0.1, 3.4, 0, -0.18, fz + 4.3);
    road.castShadow = false;
    for (i = 0; i < 5; i++) {                                                     // 斑马线
      B(g, THREE, P.white, 0.55, 0.012, 2.9, -2.2 + i * 1.1, -0.125, fz + 4.3).castShadow = false;
    }
    B(g, THREE, P.mat(0xf2d13c, 0.8), W + 14, 0.012, 0.12, 0, -0.125, fz + 2.75).castShadow = false;
    // 门口花箱 + 行道树
    [-3.4 * sx, 3.4 * sx].forEach(function (px) {
      B(g, THREE, P.woodDark, 1.7, 0.45, 0.55, px, 0.16, fz + 0.75);
      for (i = 0; i < 4; i++) {
        ICO(g, THREE, i % 2 ? P.leaf2 : P.leaf1, 0.2, px - 0.6 + i * 0.4, 0.52, fz + 0.75, 1.15, 0.8, 1, i);
      }
    });
    [-6.2 * sx, 6.2 * sx].forEach(function (tx) {
      CY(g, THREE, P.terra, 0.42, 0.34, 0.55, tx, 0.2, fz + 1.5, 18);
      CY(g, THREE, P.woodDeep, 0.05, 0.075, 1.5, tx, 1.2, fz + 1.5, 10);
      foliage(g, THREE, P, tx, 2.35, fz + 1.5, 1.5);
    });
    // 街灯
    [-5.2 * sx, 5.2 * sx].forEach(function (lx) {
      CY(g, THREE, P.black, 0.035, 0.045, 3.1, lx, 1.5, fz + 2.35, 10);
      CY(g, THREE, P.black, 0.025, 0.025, 0.8, lx, 3.05, fz + 2.7, 8, Math.PI / 2.6);
      SP(g, THREE, P.bulb, 0.09, lx, 3.18, fz + 3.0).castShadow = false;
    });
    // 左窗外绿化带
    B(g, THREE, P.mat(0x6fae62, 1), 1.6, 0.12, D, -W / 2 - 1.1, -0.14, 0).castShadow = false;
    for (i = 0; i < Math.floor(D / 2); i++) {
      ICO(g, THREE, i % 2 ? P.leaf1 : P.leaf2, 0.42, -W / 2 - 1.1, 0.25, -D / 2 + 1 + i * 2, 1.1, 0.8, 1.1, i);
    }

    return g;
  }

  // ---------- 营业高峰细节层（v3.10） ----------
  // 件数硬上限与装修界面预算同一口径：给多少都只摆到上限，
  // budgetScale 只往下减（画面吃紧时降档），不往上加。
  var DETAIL_CAPS = {
    settings: 16, menuStands: 6, steam: 14, flames: 6,
    streetPeople: 8, streetCars: 5
  };
  function detailCapOf(kind, given, scale) {
    var cap = DETAIL_CAPS[kind] || 0;
    var n = (typeof given === 'number' && isFinite(given)) ? Math.floor(given) : 0;
    var s = (typeof scale === 'number' && isFinite(scale))
      ? Math.max(0, Math.min(1, scale)) : 1;
    return Math.max(0, Math.min(cap, Math.floor(Math.min(cap, n) * s)));
  }
  function cleanPoint(p) {
    if (!p || typeof p !== 'object') return null;
    function num(v, dft) {
      return (typeof v === 'number' && isFinite(v))
        ? Math.max(-40, Math.min(40, v)) : dft;
    }
    return { x: num(p.x, 0), y: num(p.y, 0.8), z: num(p.z, 0), ry: num(p.ry, 0) };
  }
  /* 叫号屏画面：墨绿底、奶油大字叫号、下面一行等位桌数，
   * 离线现画，不贴外部素材。字只认一小段，坏输入回平常话。 */
  function queueScreenTexture(THREE, screen) {
    var call = String((screen && screen.callNumber) || 'A1')
      .replace(/[^\w\u4e00-\u9fa5]/g, '').slice(0, 8) || 'A1';
    var parties = (screen && typeof screen.waitingParties === 'number' &&
      isFinite(screen.waitingParties))
      ? Math.max(0, Math.min(99, Math.round(screen.waitingParties))) : 0;
    var c = auxCanvas('queueScreen|' + call + '|' + parties, 512, 320, function (ctx) {
      ctx.fillStyle = '#123d29'; ctx.fillRect(0, 0, 512, 320);
      ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, 488, 296);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd9b0';
      ctx.font = '700 44px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('正在叫号', 256, 78);
      ctx.fillStyle = '#7ff0c8';
      ctx.font = '800 118px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(call, 256, 205);
      ctx.fillStyle = '#f6efe3';
      ctx.font = '600 40px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(parties > 0 ? '前面还有 ' + parties + ' 桌等位' : '进门就能落座', 256, 282);
    });
    if (!c) return null;
    return toTexture(THREE, c);
  }
  function buildStoreDetails(THREE, opts) {
    opts = (opts && typeof opts === 'object') ? opts : {};
    var g = new THREE.Group();
    g.name = 'decor3d_store_details';
    var P = palette(THREE);
    var scale = opts.budgetScale;
    var cols = (typeof opts.cols === 'number' && isFinite(opts.cols))
      ? Math.max(6, Math.min(30, opts.cols)) : 14;
    var rows = (typeof opts.rows === 'number' && isFinite(opts.rows))
      ? Math.max(6, Math.min(24, opts.rows)) : 10;
    var anim = { steam: [], flames: [], movers: [], counts: {} };

    /* 桌面餐具摆台：盘、菜、杯、餐具补到桌上，热闹又整齐。 */
    var settings = (Array.isArray(opts.settings) ? opts.settings : [])
      .map(cleanPoint).filter(Boolean)
      .slice(0, detailCapOf('settings',
        Array.isArray(opts.settings) ? opts.settings.length : 0, scale));
    settings.forEach(function (p) {
      /* 轻量摆台四件：餐盘、菜品、茶杯、筷子，件数压着走 */
      var s = new THREE.Group();
      s.position.set(p.x, p.y, p.z);
      s.rotation.y = p.ry;
      g.add(s);
      CY(s, THREE, P.white, 0.12, 0.09, 0.02, 0, 0.01, 0, 18);
      SP(s, THREE, P.mat(0xd97b3f, 0.8), 0.07, 0, 0.028, 0, 1, 0.45, 1);
      CY(s, THREE, P.cream, 0.038, 0.03, 0.07, 0.18, 0.035, -0.07, 12);
      B(s, THREE, P.woodDeep, 0.018, 0.008, 0.2, -0.17, 0.012, 0.02, 0, 0.12);
    });
    anim.counts.settings = settings.length;

    /* 菜单立牌：木框 A 字牌，牌面是店里菜单的样子。 */
    var stands = (Array.isArray(opts.menuStands) ? opts.menuStands : [])
      .map(cleanPoint).filter(Boolean)
      .slice(0, detailCapOf('menuStands',
        Array.isArray(opts.menuStands) ? opts.menuStands.length : 0, scale));
    var mTex = stands.length ? menuTexture(THREE) : null;
    stands.forEach(function (p) {
      var s = new THREE.Group();
      s.position.set(p.x, p.y, p.z);
      s.rotation.y = p.ry;
      g.add(s);
      B(s, THREE, P.woodDark, 0.24, 0.32, 0.018, 0, 0.16, 0, -0.16);
      if (mTex) {
        var faceMat = new THREE.MeshStandardMaterial({
          map: mTex, emissiveMap: mTex, emissive: 0xffffff,
          emissiveIntensity: 0.18, roughness: 0.6
        });
        faceMat.userData.d3Glow = 'bulb';
        faceMat.userData.d3GlowBase = 0.18;
        var face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), faceMat);
        face.position.set(0, 0.165, 0.016);
        face.rotation.x = -0.16;
        s.add(face);
      }
      B(s, THREE, P.woodDark, 0.24, 0.3, 0.014, 0, 0.15, -0.055, 0.3);
      B(s, THREE, P.brass, 0.26, 0.02, 0.1, 0, 0.01, -0.01);
    });
    anim.counts.menuStands = stands.length;

    /* 等位叫号屏：立杆 + 墨绿屏面，叫号大字朝着等位区。 */
    anim.counts.queueScreen = 0;
    if (opts.queueScreen && typeof opts.queueScreen === 'object') {
      var qp = cleanPoint(opts.queueScreen);
      if (qp) {
        var q = new THREE.Group();
        q.position.set(qp.x, 0, qp.z);
        q.rotation.y = qp.ry;
        g.add(q);
        CY(q, THREE, P.black, 0.16, 0.2, 0.05, 0, 0.025, 0, 18);
        CY(q, THREE, P.black, 0.028, 0.028, 1.25, 0, 0.66, 0, 10);
        B(q, THREE, P.black, 0.78, 0.52, 0.06, 0, 1.52, 0);
        B(q, THREE, P.brass, 0.82, 0.03, 0.07, 0, 1.8, 0);
        var qTex = queueScreenTexture(THREE, opts.queueScreen);
        if (qTex) {
          var qMat = new THREE.MeshStandardMaterial({
            map: qTex, emissiveMap: qTex, emissive: 0xffffff,
            emissiveIntensity: 0.85, roughness: 0.35
          });
          qMat.userData.d3Glow = 'bulb';
          qMat.userData.d3GlowBase = 0.85;
          var qFace = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.46), qMat);
          qFace.position.set(0, 1.52, 0.035);
          q.add(qFace);
        }
        anim.counts.queueScreen = 1;
      }
    }

    /* 后厨蒸汽：柔光小团往上冒，出餐越忙冒得越多。 */
    var steamPts = (Array.isArray(opts.steam) ? opts.steam : [])
      .map(cleanPoint).filter(Boolean)
      .slice(0, detailCapOf('steam',
        Array.isArray(opts.steam) ? opts.steam.length : 0, scale));
    var sTex = steamPts.length ? glowTexture(THREE) : null;
    steamPts.forEach(function (p, i) {
      var puff;
      if (sTex && THREE.Sprite && THREE.SpriteMaterial) {
        var sm = new THREE.SpriteMaterial({
          map: sTex, color: 0xeaf4ff, transparent: true, opacity: 0.16,
          depthWrite: false
        });
        puff = new THREE.Sprite(sm);
      } else {
        puff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10),
          new THREE.MeshStandardMaterial({
            color: 0xeaf4ff, transparent: true, opacity: 0.16,
            roughness: 1, depthWrite: false
          }));
      }
      puff.position.set(p.x, p.y, p.z);
      puff.scale.set(0.42, 0.42, 1);
      g.add(puff);
      anim.steam.push({
        o: puff, phase: (i * 0.37) % 1, baseY: p.y, baseScale: 0.42
      });
    });
    anim.counts.steam = steamPts.length;

    /* 灶火：蓝芯外包橙焰，火苗轻轻跳。 */
    var flamePts = (Array.isArray(opts.flames) ? opts.flames : [])
      .map(cleanPoint).filter(Boolean)
      .slice(0, detailCapOf('flames',
        Array.isArray(opts.flames) ? opts.flames.length : 0, scale));
    flamePts.forEach(function (p, i) {
      var fMat = new THREE.MeshStandardMaterial({
        color: 0xff8a3a, emissive: 0xe85e12, emissiveIntensity: 1.6,
        transparent: true, opacity: 0.88, roughness: 0.6
      });
      fMat.userData.d3Glow = 'bulb';
      fMat.userData.d3GlowBase = 1.6;
      var flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.3, 14), fMat);
      flame.position.set(p.x, p.y + 0.12, p.z);
      g.add(flame);
      var core = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 12),
        new THREE.MeshStandardMaterial({
          color: 0x7fc4ff, emissive: 0x2f7fd8, emissiveIntensity: 1.4,
          transparent: true, opacity: 0.9, roughness: 0.6
        }));
      core.position.set(p.x, p.y + 0.07, p.z);
      g.add(core);
      anim.flames.push({ o: flame, phase: i * 1.7 });
    });
    anim.counts.flames = flamePts.length;

    /* 玻璃幕墙外街道：行人剪影沿人行道过，车流在车道上
     * 来回，夜里车灯亮起来。都是程序化剪影，不贴实景。 */
    var walkZ = rows / 2 + 1.35;
    var laneZ = [rows / 2 + 3.55, rows / 2 + 5.05];
    var span = cols / 2 + 5;
    var peopleN = detailCapOf('streetPeople', opts.streetPeople, scale);
    var silhouette = P.mat(0x2c3e50, 0.9, 0, { transparent: true, opacity: 0.62 });
    var coatColors = [0x2c3e50, 0x5a3a4a, 0x27435f, 0x3d4a3a, 0x4a3a2c];
    for (var pi = 0; pi < peopleN; pi++) {
      var person = new THREE.Group();
      var coat = P.mat(coatColors[pi % coatColors.length], 0.9, 0,
        { transparent: true, opacity: 0.66 });
      capsule(person, THREE, coat, 0.16, 0.62, 0, 0.92, 0);
      SP(person, THREE, silhouette, 0.13, 0, 1.52, 0);
      B(person, THREE, silhouette, 0.09, 0.52, 0.09, -0.09, 0.28, 0);
      B(person, THREE, silhouette, 0.09, 0.52, 0.09, 0.09, 0.28, 0);
      if (pi % 3 === 0) B(person, THREE, P.mat(0xe0a93e, 0.85), 0.26, 0.34, 0.08, 0.3, 0.78, 0);
      var dirP = pi % 2 ? -1 : 1;
      person.position.set(-span + (pi * 3.7) % (span * 2), 0, walkZ + (pi % 3 - 1) * 0.42);
      person.rotation.y = dirP > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(person);
      anim.movers.push({
        o: person, dir: dirP, speed: 0.55 + (pi % 4) * 0.09,
        phase: pi * 3.7, minX: -span, maxX: span, bob: true
      });
    }
    anim.counts.streetPeople = peopleN;
    var carsN = detailCapOf('streetCars', opts.streetCars, scale);
    var carColors = [0xc25e3a, 0x2e8b8b, 0xe8e2d4, 0x27435f, 0xe0a93e, 0x7a8699];
    for (var ci2 = 0; ci2 < carsN; ci2++) {
      var car = new THREE.Group();
      var paint = P.mat(carColors[ci2 % carColors.length], 0.32, 0.35,
        { envMapIntensity: 0.9 });
      B(car, THREE, paint, 1.9, 0.42, 0.82, 0, 0.42, 0);
      B(car, THREE, P.mat(0x1d2c3a, 0.18, 0.4), 1.0, 0.36, 0.74, -0.08, 0.78, 0);
      [-0.62, 0.62].forEach(function (wx) {
        [-0.4, 0.4].forEach(function (wz) {
          CY(car, THREE, P.black, 0.17, 0.17, 0.09, wx, 0.17, wz, 14, Math.PI / 2);
        });
      });
      if (opts.night) {
        [-0.26, 0.26].forEach(function (hz) {
          var lamp = SP(car, THREE, P.bulb, 0.055, 0.97, 0.46, hz);
          lamp.castShadow = false;
        });
      }
      var lane = ci2 % 2;
      var dirC = lane ? -1 : 1;
      car.position.set(-span + (ci2 * 5.3) % (span * 2), 0, laneZ[lane]);
      car.rotation.y = dirC > 0 ? 0 : Math.PI;
      g.add(car);
      anim.movers.push({
        o: car, dir: dirC, speed: 2.1 + (ci2 % 3) * 0.45,
        phase: ci2 * 5.3, minX: -span, maxX: span, bob: false
      });
    }
    anim.counts.streetCars = carsN;

    g.userData.d3Detail = anim;
    return g;
  }

  return {
    build: build, buildRoom: buildRoom, buildPerson: buildPerson, ids: IDS,
    buildStoreDetails: buildStoreDetails, detailCaps: DETAIL_CAPS,
    materialRecipe: materialRecipe, materialKinds: TEX_KINDS.slice(),
    textureRepeat: textureRepeat, textureCacheKey: textureCacheKey,
    textureCacheInfo: textureCacheInfo, clearTextureCache: clearTextureCache,
    roomStylePlan: roomStylePlan, signStylePlan: signStylePlan,
    personDetailPlan: personDetailPlan
  };
})();

if (typeof window !== 'undefined') window['Decor3DModels'] = Decor3DModels;
