/* twin v3.77 工程组回归：
 * 1) save-cloud.js 首尾标记对齐并纳入 build-twin BLOCKS，
 *    拼版后线上含 v3.17 云存档修复（_cloudErrText 等）；
 * 2) _saveTrimDeep 对 game.cross.*.entries 台账豁免预截断，
 *    20,001 笔假记录 + 1 笔真记录经 twinSaveRestorePayload
 *    恢复后真记录还在（其余数组仍按 20000 封顶）；
 * 3) causal360/362/363/364/366/367 清洗统一 v3.73 模板：
 *    全量筛验真后去重截断、单号序号 3–9 位、单号日期与
 *    记录日子绑定、seq 封顶九位、Peek 深拷贝不改原账。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

/* twin-repo 位置：game-dev 布局在 ../../twin-repo，仓库镜像
 * 布局在上一级（sandbox 的父目录即仓库根）。 */
function repoFile(rel) {
  const cands = [
    path.join(SB, '..', '..', 'twin-repo', rel),
    path.join(SB, '..', rel),
  ];
  for (const c of cands) if (fs.existsSync(c)) return c;
  return null;
}

test('save-cloud 纳入 BLOCKS：标记对齐、拼版含 v3.17 修复、启动尾行只一份', () => {
  const buildPath = repoFile('scripts/build-twin.mjs');
  const twinPath = repoFile('twin.html');
  expect(buildPath, '找不到 twin-repo/scripts/build-twin.mjs').toBeTruthy();
  expect(twinPath, '找不到 twin-repo/twin.html').toBeTruthy();
  const build = fs.readFileSync(buildPath, 'utf8');
  const start = '/* ================= twin 云存档 v1.0 · Supabase 同步（sandbox/save-cloud.js 拼入，务必与源文件同步改） ================= */';
  const end = '/* ================= 七系统 · credit/credit.js（sandbox/credit/credit.js 拼入，务必与源文件同步改） ================= */';
  /* BLOCKS 里有 save-cloud 一块，start 接 save.js 的 end、end 接 credit 的 start */
  expect(build).toContain(`{ file: 'sandbox/save-cloud.js', start: '${start}', end: '${end}' }`);
  expect(build).toContain(`end: '${start}' },`);
  expect(build).not.toContain('可对齐边界后纳入');

  const src = fs.readFileSync(path.join(SB, 'save-cloud.js'), 'utf8').trim();
  /* 首尾对齐：源文件自带 twin.html 原有首注释与启动尾行 */
  expect(src.startsWith('/* 复用 V20 手机游戏的云存档模式')).toBe(true);
  expect(src.endsWith('twinCloudBoot();')).toBe(true);
  expect(src).toContain('function _cloudErrText'); /* v3.17 修复在源文件里 */

  /* 内存里模拟拼版（不写 twin.html）：替换标记间内容后，
   * 区块含 v3.17 修复且启动调用只一份、标记各一份。 */
  const html = fs.readFileSync(twinPath, 'utf8');
  expect(html.split(start)).toHaveLength(2);
  expect(html.split(end)).toHaveLength(2);
  const i0 = html.indexOf(start) + start.length;
  const i1 = html.indexOf(end, i0);
  const spliced = html.slice(0, i0) + '\n' + src + '\n' + html.slice(i1);
  const block = spliced.slice(i0, spliced.indexOf(end, i0));
  expect(block).toContain('function _cloudErrText');
  expect(block).toContain('function _cloudRevClean');
  expect(block.split('\ntwinCloudBoot();')).toHaveLength(2);
});

const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8')
  .split('/* v2.5：以下启动尾行')[0];

test('集成：20,001 假 + 1 真经 twinSaveRestorePayload，真记录不被深裁预截断挤掉', () => {
  const g = createGame();
  load(g, 'sim.js');
  load(g, 'twinsave.js');
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
  load(g, 'causal360.js');
  const mem = {};
  put(g, '__st', {
    getItem: k => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: k => { delete mem[k]; },
  });
  ev(g, 'twinSaveBoot(__st)');
  const payload = JSON.parse(mem['twin_save_v1']);
  const fake = { docNo: 'XX-1', kind: 'hack', storeId: 1, day: 214 };
  const truth = {
    docNo: 'ZJ-20261203-005', kind: 'lock', storeId: 1,
    storeName: '行无疆·广州1店', inv: '五花肉（冷鲜）',
    supId: 'sup-meat', supName: '白云肉联食品', qty: 280,
    unitPrice: 19.12, marketPrice: 19.25, prevPrice: 17.5,
    changePct: 10, orderDocNo: 'CG-20261203-001',
    totalYuan: 5450, day: 214, reviewDay: 244, basis: '提前锁价',
  };
  payload.game.cross = payload.game.cross || {};
  payload.game.cross.causal360 = {
    v: 1, seq: 5, engagedDay: 214,
    entries: Array.from({ length: 20001 }, () => ({ ...fake })).concat([truth]),
    /* 非台账数组仍按深裁上限截断，豁免只给 entries */
    otherArr: Array.from({ length: 20001 }, (_, i) => i),
  };
  put(g, '__raw', JSON.stringify(payload));
  const r = J(g, 'twinSaveRestorePayload(JSON.parse(__raw))');
  expect(r.ok).toBe(true);
  const st = J(g, 'GAME.state.cross.causal360');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe('ZJ-20261203-005');
  /* payload 本体：entries 未被预截断，otherArr 被截到 20000 */
  const lens = J(g, `(function () {
    var p = JSON.parse(__raw);
    _saveTrimDeep(p);
    return { entries: p.game.cross.causal360.entries.length,
      other: p.game.cross.causal360.otherArr.length };
  })()`);
  expect(lens).toEqual({ entries: 20002, other: 20000 });
});

/* 六条因果链台账：日子/单号日期/合法条目样子与各版测试同口径 */
const CAUSAL = [
  { n: 360, pfx: 'ZJ', sfx: '', day: 214, ymd: '20261203',
    entry: { kind: 'lock', inv: '五花肉（冷鲜）', supName: '白云肉联食品', qty: 280, unitPrice: 19.12 } },
  { n: 362, pfx: 'TQ', sfx: '362', day: 302, ymd: '20270301',
    entry: { kind: 'respond', action: 'rider', weather: 'storm', cost: 180 } },
  { n: 363, pfx: 'JF', sfx: '363', day: 311, ymd: '20270310',
    entry: { kind: 'survey', cost: 5800 } },
  { n: 364, pfx: 'KZ', sfx: '364', day: 311, ymd: '20270310',
    entry: { kind: 'recruit', cost: 9000 } },
  { n: 366, pfx: 'JS', sfx: '366', day: 311, ymd: '20270310',
    entry: { kind: 'flow', cost: 3000 } },
  { n: 367, pfx: 'SA', sfx: '', day: 311, ymd: '20270310',
    entry: { kind: 'submit', cost: 0 } },
];

function causalGame(c) {
  const g = createGame();
  load(g, `causal${c.n}.js`);
  ev(g, `GAME.state.time.day = ${c.day}; gDay = ${c.day};`);
  return g;
}
function restore(g, c, saved) {
  put(g, '__saved', saved);
  ev(g, `causal${c.n}Restore(__saved)`);
  return J(g, `GAME.state.cross.causal${c.n}`);
}
function validEntry(c, seqTxt, ymd) {
  return {
    ...c.entry, docNo: `${c.pfx}-${ymd || c.ymd}-${seqTxt}`,
    storeId: 1, storeName: '行无疆·广州1店', day: c.day,
    reviewDay: c.day + 7, forDay: c.day, basis: '真记录',
  };
}

for (const c of CAUSAL) {
  test(`causal${c.n} 清洗统一模板：全量筛、去重后验真、序号 3–9 位、日期绑定、seq 封顶、Peek 深拷贝`, () => {
    /* 全量筛：400 笔假记录（超过旧 slice(0,300)）后排真记录 */
    let g = causalGame(c);
    let st = restore(g, c, {
      v: 1, seq: 5, engagedDay: c.day,
      entries: Array.from({ length: 400 }, () => (
        { docNo: 'XX-1', kind: 'hack', storeId: 1, day: c.day }
      )).concat([validEntry(c, '005')]),
    });
    expect(st.entries.map(e => e.docNo)).toEqual([`${c.pfx}-${c.ymd}-005`]);

    /* 去重在验真之后：同单号假记录先占位，真记录仍留得下 */
    g = causalGame(c);
    st = restore(g, c, {
      v: 1, seq: 5, engagedDay: c.day,
      entries: [
        { ...validEntry(c, '005'), kind: 'hack' },
        validEntry(c, '005'),
        validEntry(c, '005'),
      ],
    });
    expect(st.entries).toHaveLength(1);
    expect(st.entries[0].kind).toBe(c.entry.kind);

    /* 序号 3–9 位：10 位不认、9 位认；seq 塞天文数字封顶九位 */
    g = causalGame(c);
    st = restore(g, c, {
      v: 1, seq: 1e12, engagedDay: c.day,
      entries: [validEntry(c, '1234567890'), validEntry(c, '123456789')],
    });
    expect(st.entries.map(e => e.docNo)).toEqual([`${c.pfx}-${c.ymd}-123456789`]);
    expect(st.seq).toBeLessThanOrEqual(999999999);
    /* 下一序号顶到上限时挑没占用的小序号，单号仍 3–9 位 */
    const next = ev(g, `_causal${c.n}NextSeq${c.sfx}({ seq: 999999999, entries: GAME.state.cross.causal${c.n}.entries })`);
    expect(next).toBe(1);

    /* 日期绑定：单号日期与记录日子对不上不认 */
    g = causalGame(c);
    st = restore(g, c, {
      v: 1, seq: 5, engagedDay: c.day,
      entries: [validEntry(c, '005', '20200101'), validEntry(c, '006')],
    });
    expect(st.entries.map(e => e.docNo)).toEqual([`${c.pfx}-${c.ymd}-006`]);

    /* Peek 深拷贝：改返回副本不动原账 */
    const peekMut = J(g, `(function () {
      var peek = causal${c.n}Restore();
      peek.seq = 999;
      peek.entries[0].basis = '改副本';
      peek.entries.push({ docNo: 'XX-9' });
      var live = GAME.state.cross.causal${c.n};
      return { liveSeq: live.seq, liveBasis: live.entries[0].basis,
        liveLen: live.entries.length };
    })()`);
    expect(peekMut.liveSeq).not.toBe(999);
    expect(peekMut.liveBasis).toBe('真记录');
    expect(peekMut.liveLen).toBe(1);
  });
}
