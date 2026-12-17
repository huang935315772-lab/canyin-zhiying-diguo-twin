# 多品牌孵化 · 拼接说明（给集成组）

## 结论先行

- **本轮没有改 twin.html，也没有改任何现有 sandbox 文件**（只新增 `sandbox/brands/brands.js`、本说明与自检 `sandbox/tests/unit/v15-brands.selfcheck.mjs`，自检 47/47 全过）。
- 拼接 = 把 `sandbox/brands/brands.js` **全文**（含顶部 `BRAND_PARAMS` / `BRAND_KIND_POOL` / `BRAND_NAME_POOL` 参数区，只拼函数会报 ReferenceError）拼进 twin.html，再按下文改 5 个现有文件共 **7 处补丁**。
- 模块自带就绪旗 `BRANDS_READY`、`GAME.sel.brand*` / `GAME.mut.brands.*` 加载时自注册、`GAME.on('time')` 日推进订阅，拼入即生效；`GAME.state.brands` 懒种子（只建主品牌一条），不需要额外接线。

## 1. build-twin 块条目（1 条）

在 `ui-framework/prototype/scripts/build-twin.mjs` 的 `BLOCKS` 数组末尾（valuation-report 块之后、geobase 块之前或数组任意末尾均可，起止标记须与 twin.html 新增 banner 逐字一致）加一条：

```js
{ file: 'sandbox/brands/brands.js', start: '/* ================= 七系统 · brands/brands.js（sandbox/brands/brands.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 地理校准表（sandbox/geobase.js 拼入，务必与源文件同步改） ================= */' },
```

twin.html 侧：在「地理校准表」banner 正上方插入上述 start banner + `brands.js` 全文。brands.js 只依赖 store.js 的 `GAME`（在其之前已拼入），其余宿主（EMP / 门店 / 审批 / 项目 / rivals）全部 typeof 守卫 + try/catch，加载顺序不敏感。

## 2. store.js 占位（补丁 1）

在 `GAME.state` 里 `valuation: null,`（含其上方注释块）之后加一行占位（与 credit/bank 同款风格）：

```js
    /* 多品牌域：sandbox/brands/brands.js 懒种子（list/seq/_day）；
     * 存档整体克隆 GAME.state 时自动进 twin_save_v1，恢复见 save.js ②k。 */
    brands: null,
```

不加也能跑（懒种子会直接给 `GAME.state.brands` 赋值），加了符合现有域占位惯例。`GAME.sel.brand*` / `GAME.mut.brands.*` 由 brands.js 自注册，**store.js 的 sel/mut 不要再加同名定义**。

## 3. save.js 恢复行（补丁 2，必须）

在 `twinSaveRestorePayload` 的 **②j SIM V2 恢复块之后**（`if (g && g.sim2 ...)` 块之后）加 ②k：

```js
  /* ②k 多品牌域：game 克隆整体恢复（品牌档案 / 试点记录 / 预算 / 商标）；
   * 恢复后 brandRestore() 走 brandState() 补齐缺失字段并对齐日推进基线。
   * 旧档没有 brands 时保持懒种子值，只建主品牌一条，不凭空造副品牌历史。 */
  if (g && g.brands) {
    try { GAME.state.brands = _saveClone(g.brands); if (typeof brandRestore === 'function') brandRestore(); } catch (e) {}
  }
```

保存侧不用改：`twinSaveBuildPayload` 是 GAME.state 全量克隆，brands 域自动进档，`TWIN_SAVE_FORMAT` 保持 1 不变。

## 4. expand.js：createPlan 加 brandId 字段（补丁 3–4，只加字段、不改管线规则）

### 4.1 createPlan（补丁 3）

锚点原文：

```js
function createPlan(city, count) {
```

改签名与计划对象（其余一字不动）：

```js
function createPlan(city, count, brandId) {
```

锚点原文：

```js
  const p = { id: ++planSeq, city, count, cost, status: 'active', cur: 0, stages, createdDay: gDay, spent: 0 };
```

替换为：

```js
  const p = { id: ++planSeq, city, count, cost, status: 'active', cur: 0, stages, createdDay: gDay, spent: 0, brandId: brandId || 'main' };
```

### 4.2 completePlan 新店落 brandId 与品牌店名（补丁 4）

锚点原文（completePlan 内）：

```js
    const base = { id: 1000 + p.id * 20 + i, name: (typeof BRAND !== 'undefined' ? BRAND : '行无疆') + '·' + area + '店', city: p.city, zone: area, kind: kind, revenue: 5200 + ((p.id * 7 + i * 13) % 2600), profit: 520 + ((i * 37) % 420), rating: 4.3, staff: 12, status: '营业中', lat: coord[0], lng: coord[1] };
```

替换为（品牌名查 brands 域，查不到回退主品牌 BRAND；店名字段与 brandId 一并落门店记录）：

```js
    const _pb = (p.brandId && p.brandId !== 'main' && typeof GAME !== 'undefined' && GAME.sel && GAME.sel.brandById) ? GAME.sel.brandById(p.brandId) : null;
    const base = { id: 1000 + p.id * 20 + i, name: (_pb ? _pb.name : (typeof BRAND !== 'undefined' ? BRAND : '行无疆')) + '·' + area + '店', city: p.city, zone: area, kind: kind, brandId: p.brandId || 'main', revenue: 5200 + ((p.id * 7 + i * 13) % 2600), profit: 520 + ((i * 37) % 420), rating: 4.3, staff: 12, status: '营业中', lat: coord[0], lng: coord[1] };
```

老计划无 brandId 时缺省 `'main'`、店名与现行完全一致；耗时 / 阻塞 / 审批规则一字不改。brands 侧读口 `GAME.sel.brandStoreBrandId(store)` 对无 brandId 的老门店同样缺省 `'main'`，双保险。

## 5. dishes.js：library 加 brandId 字段（补丁 5–6，缺省 'main'）

### 5.1 种子菜（补丁 5）

锚点原文（dishSeedLibrary 内种子对象）：

```js
      onDay: day - 30, hotDay: null,
      projectId: null, source: '自研', imitatedDay: null, limited: false,
```

替换为：

```js
      onDay: day - 30, hotDay: null,
      projectId: null, source: '自研', imitatedDay: null, limited: false, brandId: 'main',
```

### 5.2 研发新菜（补丁 6）

锚点原文（dishCreate 内新菜对象）：

```js
    onDay: null, hotDay: null, projectId: null, source: opts.source === '跟学' ? '跟学' : '自研',
```

替换为：

```js
    onDay: null, hotDay: null, projectId: null, brandId: opts.brandId || 'main', source: opts.source === '跟学' ? '跟学' : '自研',
```

老存档 library 条目无 brandId 时，读口 `GAME.sel.brandDishBrandId(dish)` 缺省 `'main'`，不迁移存档；副品牌菜单位（试点 4 / 独立店 8）二期在菜单校验处接 `BRAND_PARAMS.menuSlots`。

## 6. hq.js：战略数据中心入口挂靠（补丁 7，两处同属一个补丁点）

### 6.1 mods 加一项

战略数据中心（`id:'str'`）的 `mods` 数组末尾加一项：

```js
{ t: '品牌矩阵', sp: 'brands' }
```

锚点：`mods: [{ t: '经营情景模拟', sp: 'sim' }, { t: '市场与预测', rows: [...] }]` 一行，在 `{ t: '市场与预测', ... }` 之后追加。

### 6.2 renderMod 加一支

在 `renderMod(el, d, mod)` 里任一 sp 分支同级处（如 `credit` 分支之后）加：

```js
  if (mod.sp === 'brands') {
    if (typeof brandsCenterHome === 'function') { brandsCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>品牌矩阵</h4><div style="font-size:12px;color:var(--mut);font-weight:700">品牌矩阵还没就绪，稍后再看。</div>';
    return;
  }
```

渲染函数：`brandsCenterHome(el, B, d)`（模块内含品牌矩阵表 + 立项向导：选业态 → 选名当场查重 → 选宿主店 → 定负责人 → 提交立项）。不新增部门、不新增左栏一级项。

## 7. 审批 / 项目挂靠说明（brands 侧已实现，集成期只需核对）

- 立项 `GAME.mut.brands.propose` 在 brands.js 内部直接调宿主 `newAppr('重大投资', '战略数据中心', …)` 建审批单，并回写 `a.brandId` 与品牌档案 `apprId`（appr.js 无需改动；`APPR_TYPES` 已有「重大投资」类型，审批链走现行分级）。
- `approveSeed` 后 brands.js 内部走 proj.js 现行结构建「品牌孵化 · 〈品牌名〉」项目（任务模板：试点筹备 → 试点运营 → 试点评审 → 首店选址），回写 `projId` 与项目对象 `brandId`（proj.js 无需改动）。
- 收购留牌回写：ACQUIRE 二期执行留牌时调 `GAME.mut.brands.acceptHandover(h)`（形状见 PROGRESS 定案①）；其 `storeIds` 清单对应的门店 `brandId` 回写由 ACQUIRE 交接侧在集成期统一落，brands 侧 `brandStoreCount` 在回写前先按接纳清单计。

## 8. 冒烟方法（拼完后浏览器控制台）

```js
BRANDS_READY                                  // true
GAME.sel.brandList().length                   // 1（只有行无疆）
GAME.mut.brands.renameCheck('粤陈家')          // ok:false，原因提及粤陈记
GAME.mut.brands.propose({kind:'茶饮', name:'青禾茶饮', hostStoreId:1, budget:60000})  // ok:true
GAME.mut.brands.approveSeed('b2')             // budget.approved 60000，projId 非空
```

界面冒烟：总部管理 → 战略数据中心 → 「品牌矩阵」页签：矩阵表只有行无疆一行、空态文案在；向导选名点「查这个名字能不能用」有结果；提交立项后审批中心能看到「孵化新品牌」审批单。

## 9. 已知边界（拼时勿误判为 bug）

- 一期只到试点评审：`promoteStage` 只开放 pilot→first 的资格置位，独立首店开店（二期走 §4 补丁后的扩张管线）、复制、品牌 P&L、halo、口碑传导均未实现，品牌档案字段已按契约预留。
- 主品牌门店数：`brandStoreCount('main')` 按详细门店表（GAME.state.stores.list）现算，与顶栏 68 家口径的区别是原型固有设定（store.js 文件头），不是本模块的账。
- 商标查重的对手名优先读 `GAME.state.rivals.brands`，rivals 域未就绪时回退四家既定名（粤陈记 / 味先生 / 老广记 / 点都德式茶楼）。
- 试点日账由 `GAME.mut.brands.pilotRecord` 逐日记入（一期无 SIM 档口单量来源，属预期）；二期接 SIM 后改自动采样，判定口径不变。
