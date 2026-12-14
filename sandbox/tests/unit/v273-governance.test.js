/* twin v2.73 · 董事会改线历次导出与上限提示：
 * 历次复盘账（含最近一次）可下载表格（带防乱码头、
 * 转义妥善）/文字两份文件，文件名带游戏内日子，也可
 * 摆出来整段复制；只读导出不扣钱不改档不落键，存不
 * 了文件明说并有整段复制退路。没改过线/旧档没记下：
 * 表格只有表头、文字明说暂无，不补造；当时没记下的
 * 那一次三笔数标暂无，不拿零冒充。历次账接近/达到
 * 20 次上限时董事会卡明示还剩几次、更早的会被顶掉，
 * 未接近不摆。加载同 v272。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const review = g => J(g, 'governanceMajorLineReview()');
const fmtDay = n => { const d = new Date(Date.UTC(2026, 4, 4) + (n - 1) * 864e5);
  return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档|判定口/;

function fresh(cashYuan = 3000000) {
  const g = createGameWithNewMods();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'founder/founder-ui.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct = { founderPct: 78, investorPct: 10, platformPct: 12 };`);
  return g;
}
function boardWithInd(g) {
  ev(g, `GAME.mut.governance.establishBoard();
         GAME.mut.governance.appointIndependent('chen');`);
}
function seedCandidate(g) {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [],
    relatedWarnings: [], taxHist: [], bonusYears: {}, reputationHit: 0,
    lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满',
            enrolledDay: 100, rotations: [],
            assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null,
        rebalanceHist: [], pilots: [], boardEvals: [],
        familyMeetings: [] } } };`);
  ev(g, `var v = _fdr2Ensure(); v.life.members.forEach(function (m) {
    if (m.id === "child-1") m.ability = 85; });`);
}
function appointBackstage(g) {
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
function changeLine(g, yuan) {
  expect(J(g, `gvProposeMajorLine(${yuan})`).ok).toBe(true);
  const m = J(g, 'gvHoldBoardMeeting()');
  expect(m.decided[0].status).toBe('approved');
  return m;
}
function parseCsv(content) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (quoted) {
      if (ch === '"') {
        if (content[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell); rows.push(row);
  return rows;
}

test('空档：没改过线只有表头/明说暂无，旧档没记下不补造，零变化不落键', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const csv = J(g, `governanceMajorLineReviewExport('csv')`);
  expect(csv).toMatchObject({ ok: true, format: 'csv', count: 0, rowCount: 0 });
  const rows = parseCsv(csv.content);
  expect(rows).toHaveLength(1); // 只有表头
  expect(rows[0]).toHaveLength(29);
  expect(rows[0].slice(0, 8)).toEqual(['第几次改线', '改线日子',
    '记到哪天', '旧线（元）', '新线（元）', '赞成票', '反对票', '记账情形']);
  expect(csv.note).toContain('只有表头');
  const txt = J(g, `governanceMajorLineReviewExport('text')`);
  expect(txt.content).toContain('共 0 次');
  expect(txt.content).toContain('这条线还没调过');
  expect(txt.note).toContain('明说暂无');
  // 存成文件的样子：表格带防乱码头，文件名带日子；文字不带头
  const file = J(g, `governanceMajorLineReviewDownloadFile('csv')`);
  expect(file.filename).toMatch(/^董事会改线复盘-\d{4}-\d{2}-\d{2}\.csv$/);
  expect(file.content.charCodeAt(0)).toBe(0xfeff);
  expect(file.content.slice(1)).toBe(csv.content);
  expect(file.mimeType).toBe('text/csv;charset=utf-8');
  expect(file.note).toContain('只有表头');
  const tfile = J(g, `governanceMajorLineReviewDownloadFile('text', '2026-12-14')`);
  expect(tfile.filename).toBe('董事会改线复盘-2026-12-14.txt');
  expect(tfile.content).toBe(txt.content);
  // 沙箱里存不了文件：明说、请整段复制，内容照样给全
  const fail = J(g, `governanceDownloadMajorLineReview('csv')`);
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('存不了文件');
  expect(fail.reason).toContain('整段复制留底');
  expect(fail.reason).toContain('记录本身不动');
  expect(fail.content.charCodeAt(0)).toBe(0xfeff);
  // 说不清格式：拒绝且明说
  const bad = J(g, `governanceMajorLineReviewExport('pdf')`);
  expect(bad.ok).toBe(false);
  expect(bad.reason).toContain('表格还是文字');
  // 董事会卡有下载/导出按钮并明说空着；未接近上限不摆提示
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('data-gv-review-download="csv"');
  expect(html).toContain('data-gv-review-download="text"');
  expect(html).toContain('data-gv-review-export="csv"');
  expect(html).toContain('下载改线复盘（表格）');
  expect(html).toContain('眼下没有记下的改线复盘可带走');
  expect(html).not.toContain('更早的改线');
  expect(html).not.toContain('会被顶掉');
  expect(html).not.toContain('还能再记');
  expect(html).not.toMatch(ARCH);
  expect(review(g).historyCap).toEqual({ max: 20, kept: 0, slotsLeft: 20,
    nearLimit: false, note: '' });
  expect(ev(g, 'GAME.state.governance')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);

  // 旧档调过线却连哪天调的都没记下：同样只有表头，文字明说暂无
  const g2 = fresh();
  ev(g2, `GAME.state.governance = { majorLineYuan: 800000 };`);
  expect(review(g2)).toMatchObject({ changed: true, history: [] });
  expect(parseCsv(J(g2, `governanceMajorLineReviewExport('csv')`).content))
    .toHaveLength(1);
  expect(J(g2, `governanceMajorLineReviewExport('text')`).content)
    .toContain('暂无记录');

  // 旧档只记下最近一次的日子/两条线/票数：那一行三笔数标暂无，不拿零冒充
  const g3 = fresh();
  boardWithInd(g3);
  changeLine(g3, 800000);
  const saved = JSON.parse(ev(g3, 'JSON.stringify(GAME.state.governance)'));
  delete saved.majorLineReview;
  delete saved.majorLineReviewPast;
  const g4 = fresh();
  ev(g4, `GAME.state.governance = JSON.parse(${JSON.stringify(JSON.stringify(saved))});
    governanceRestore();`);
  const rows4 = parseCsv(J(g4, `governanceMajorLineReviewExport('csv')`).content);
  expect(rows4).toHaveLength(2);
  expect(rows4[1].slice(0, 8)).toEqual(['1', '2026年12月3日', '眼下这条线',
    '500000', '800000', '4', '0', '当时没记下，暂无']);
  expect(rows4[1].slice(8, 28)).toEqual(Array(20).fill('暂无'));
  expect(rows4[1][28]).toContain('当时没记下，暂无');
  expect(J(g4, `governanceMajorLineReviewExport('text')`).content)
    .toContain('当时没记下，暂无');

  // 票数没记下、账是半截才开始记的：导出照实标暂无与起记日子
  const g5 = fresh();
  boardWithInd(g5);
  changeLine(g5, 800000);
  const saved5 = JSON.parse(ev(g5, 'JSON.stringify(GAME.state.governance)'));
  delete saved5.majorLineReview.approve;
  delete saved5.majorLineReview.oppose;
  delete saved5.majorLineHist;
  saved5.majorLineReview.partial = true;
  saved5.majorLineReview.sinceDay = 220;
  const g6 = fresh();
  ev(g6, `GAME.state.governance = JSON.parse(${JSON.stringify(JSON.stringify(saved5))});
    governanceRestore();`);
  const rows6 = parseCsv(J(g6, `governanceMajorLineReviewExport('csv')`).content);
  expect(rows6[1].slice(5, 8)).toEqual(['暂无', '暂无',
    '2026年12月9日才开始记，只算那天起']);
  expect(J(g6, `governanceMajorLineReviewExport('text')`).content)
    .toContain('（票数暂无）');
  expect(J(g6, `governanceMajorLineReviewExport('text')`).content)
    .toContain('这笔账2026年12月9日才开始记，只算那天起的');
});

test('导出对平：历次含最近一次逐格对上复盘账，真存文件与整段复制退路齐全', () => {
  const g = fresh();
  boardWithInd(g);
  seedCandidate(g);
  appointBackstage(g); // 第 228 天退居二线
  changeLine(g, 800000);
  J(g, 'fdr2BackstageMajorGate("invest", 700000)');
  J(g, 'fdr2BackstageMajorGate("invest", 900000)');
  J(g, 'fdr2BackstageMajorGate("acquire", 100)');
  J(g, 'fdr2RecordMajorConfirm("invest", 900000, "投中央厨房，你亲手拍板放行。")');
  ev(g, 'GAME.state.time.day += 10;'); // 第 238 天压线
  changeLine(g, 300000);
  J(g, 'fdr2BackstageMajorGate("invest", 400000)');
  J(g, 'fdr2BackstageMajorGate("invest", 200000)');
  J(g, 'fdr2BackstageMajorGate("dividend", 50000)');
  J(g, 'fdr2RecordMajorConfirm("invest", 400000, "扩冷库，你亲手拍板放行。")');
  ev(g, 'GAME.state.time.day += 10;'); // 第 248 天抬线
  changeLine(g, 600000);

  const r = review(g);
  expect(r.history).toHaveLength(3);
  const snap0 = ev(g, 'JSON.stringify(GAME.state.governance)');
  const cash0 = ev(g, 'GAME.state.money.cash');

  // 表格逐行逐格与复盘账对平（含类别分布与说明）
  const csv = J(g, `governanceMajorLineReviewExport('csv')`);
  expect(csv).toMatchObject({ ok: true, count: 3, rowCount: 3,
    filename: '董事会改线复盘.csv' });
  expect(csv.note).toContain('共 3 次（含最近一次）');
  const rows = parseCsv(csv.content);
  expect(rows).toHaveLength(4);
  r.history.forEach((e, i) => {
    const row = rows[i + 1];
    expect(row).toHaveLength(29);
    expect(row.slice(0, 13)).toEqual([String(i + 1), fmtDay(e.day),
      e.untilDay != null ? fmtDay(e.untilDay) : '眼下这条线',
      String(e.oldLineYuan), String(e.newLineYuan),
      String(e.approve), String(e.oppose), '改线后一直记着',
      String(e.stats.blocked.total), String(e.stats.confirmed.total),
      String(e.stats.passedDaily.total),
      String(e.counterfactual.wouldHaveBlockedUnderOld),
      String(e.counterfactual.wouldNotHaveBlockedUnderOld)]);
    e.stats.byKind.forEach((k, ki) => {
      expect(row.slice(13 + ki * 3, 16 + ki * 3))
        .toEqual([String(k.blocked), String(k.confirmed), String(k.passedDaily)]);
    });
    expect(row[28]).toBe(e.note);
  });
  // 文字逐次念清，三笔数与旧线对照都在
  const txt = J(g, `governanceMajorLineReviewExport('text')`);
  expect(txt.content).toContain('董事会历次改线复盘（共 3 次，含最近一次）');
  expect(txt.content).toContain('第 1 次：2026年12月17日董事会把大事金额线从 ¥500,000 调到 ¥800,000（赞成 4、反对 0），记到2026年12月27日。');
  expect(txt.content).toContain('拦到你面前 2 件（收购 1 件、大额投资 1 件）');
  expect(txt.content).toContain('没到新线当日常事代行 1 件（大额投资 1 件）');
  expect(txt.content).toContain('若还按旧线 ¥500,000，有 1 件本会被拦下。');
  expect(txt.content).toContain('第 3 次：2027年1月6日');
  expect(txt.content).toContain('是眼下这条线。');

  // 存成文件：防乱码头、带日子文件名、内容与抄的那份一字不差
  const file = J(g, `governanceMajorLineReviewDownloadFile('csv', '2026-12-14')`);
  expect(file).toMatchObject({ ok: true, count: 3,
    filename: '董事会改线复盘-2026-12-14.csv',
    mimeType: 'text/csv;charset=utf-8' });
  expect(file.content.charCodeAt(0)).toBe(0xfeff);
  expect(file.content.slice(1)).toBe(csv.content);
  // 真存出去（替身接住）：点下、文件名、内容头都对
  ev(g, `globalThis.__dl = { clicked: 0, appended: 0, link: null,
      blobParts: null, blobType: null };
    globalThis.__opts = {
      date: '2026-12-14',
      document: {
        createElement: function () {
          var el = { href: '', download: '', style: {},
            click: function () { globalThis.__dl.clicked += 1; },
            remove: function () {} };
          globalThis.__dl.link = el;
          return el;
        },
        body: { appendChild: function () {
          globalThis.__dl.appended += 1; } },
      },
      Blob: function (parts, o) {
        globalThis.__dl.blobParts = parts;
        globalThis.__dl.blobType = o && o.type;
      },
      URL: {
        createObjectURL: function () { return 'blob:gv-review'; },
        revokeObjectURL: function () {},
      },
    };`);
  const dl = J(g, `governanceDownloadMajorLineReview('csv', globalThis.__opts)`);
  expect(dl).toMatchObject({ ok: true, count: 3,
    filename: '董事会改线复盘-2026-12-14.csv' });
  expect(dl.note).toContain('存好了');
  expect(dl.note).toContain('记录本身不动');
  expect(J(g, `({ clicked: globalThis.__dl.clicked,
      appended: globalThis.__dl.appended,
      href: globalThis.__dl.link.href,
      download: globalThis.__dl.link.download,
      blobType: globalThis.__dl.blobType,
      head: globalThis.__dl.blobParts[0].charCodeAt(0) })`))
    .toEqual({ clicked: 1, appended: 1, href: 'blob:gv-review',
      download: '董事会改线复盘-2026-12-14.csv',
      blobType: 'text/csv;charset=utf-8', head: 0xfeff });
  // 存不了（替身全给空）：明说、请整段复制，内容给全
  const fail = J(g, `governanceDownloadMajorLineReview('text',
    { document: null, Blob: null, URL: null })`);
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('存不了文件');
  expect(fail.reason).toContain('整段复制留底');
  expect(fail.content).toBe(txt.content);

  // 摆出来整段复制、再收起：卡上有内容，存档不动
  expect(ev(g, 'typeof GAME.sel.governanceMajorLineReviewExport')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.governanceDownloadMajorLineReview')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.governance.showMajorLineReviewExport')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.governance.downloadMajorLineReview')).toBe('function');
  expect(J(g, `GAME.mut.governance.showMajorLineReviewExport('text')`).ok).toBe(true);
  let html = ev(g, 'governanceHTML()');
  expect(html).toContain('历次改线复盘共 3 次（含最近一次）');
  expect(html).toContain('下面这份整段复制就能留底');
  expect(html).toContain('董事会历次改线复盘（共 3 次，含最近一次）');
  expect(html).toContain('data-gv-review-export="hide"');
  expect(html).not.toContain('会被顶掉'); // 3 次远没接近上限，不摆噪音
  expect(html).not.toMatch(ARCH);
  J(g, `GAME.mut.governance.showMajorLineReviewExport('hide')`);
  html = ev(g, 'governanceHTML()');
  expect(html).not.toContain('收起这一份');
  expect(html).toContain('data-gv-review-download="csv"');

  // 只读：导出/下载/摆出来都不扣钱、不改档、不落新键
  expect(ev(g, 'JSON.stringify(GAME.state.governance)')).toBe(snap0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('上限提示：剩 3 次起明示还剩几次与顶掉，记满明说下一次顶掉，未接近不摆', () => {
  // 边界现算：16 次不提醒，17/19 次提醒还剩几次，20 次提醒记满
  const g0 = fresh();
  expect(J(g0, '_gvReviewHistoryCap(16)')).toMatchObject(
    { kept: 16, slotsLeft: 4, nearLimit: false, note: '' });
  expect(J(g0, '_gvReviewHistoryCap(17)').note)
    .toContain('还能再记 3 次');
  expect(J(g0, '_gvReviewHistoryCap(17)').note)
    .toContain('最早那次会被顶掉');
  expect(J(g0, '_gvReviewHistoryCap(19)').note)
    .toContain('还能再记 1 次');
  expect(J(g0, '_gvReviewHistoryCap(20)').note)
    .toContain('已记满 20 次');
  expect(J(g0, '_gvReviewHistoryCap(20)').note)
    .toContain('下一次改线通过时，最早那次会被顶掉');

  const g = fresh(50000000);
  boardWithInd(g);
  for (let i = 0; i < 16; i++) {
    ev(g, 'GAME.state.time.day += 1;');
    changeLine(g, i % 2 === 0 ? 800000 : 900000);
  }
  expect(review(g).historyCap).toMatchObject(
    { kept: 16, slotsLeft: 4, nearLimit: false, note: '' });
  let html = ev(g, 'governanceHTML()');
  expect(html).not.toContain('会被顶掉');
  expect(html).not.toContain('还能再记');

  ev(g, 'GAME.state.time.day += 1;');
  changeLine(g, 800000); // 第 17 次
  expect(review(g).historyCap).toMatchObject(
    { kept: 17, slotsLeft: 3, nearLimit: true });
  html = ev(g, 'governanceHTML()');
  expect(html).toContain('历次改线账已记下 17 次，最多留最近 20 次，还能再记 3 次');
  expect(html).toContain('最早那次会被顶掉，想留底先下载一份');
  expect(html).toContain('data-gv-review-download="csv"');
  expect(html).not.toMatch(ARCH);

  for (let i = 17; i < 20; i++) {
    ev(g, 'GAME.state.time.day += 1;');
    changeLine(g, i % 2 === 0 ? 800000 : 900000);
  }
  expect(review(g).history).toHaveLength(20);
  expect(review(g).historyCap).toMatchObject(
    { kept: 20, slotsLeft: 0, nearLimit: true });
  html = ev(g, 'governanceHTML()');
  expect(html).toContain('历次改线账已记满 20 次，下一次改线通过时，最早那次会被顶掉');

  // 再改一次：最早那次真被顶掉，导出仍是留下的 20 次且与账对平
  ev(g, 'GAME.state.time.day += 1;');
  changeLine(g, 800000);
  const r = review(g);
  expect(r.history).toHaveLength(20);
  const rows = parseCsv(J(g, `governanceMajorLineReviewExport('csv')`).content);
  expect(rows).toHaveLength(21);
  expect(rows[1][1]).toBe(fmtDay(r.history[0].day));
  expect(rows[1][3]).toBe(String(r.history[0].oldLineYuan));
  expect(rows[20][2]).toBe('眼下这条线');
  expect(J(g, `governanceMajorLineReviewExport('csv')`).count).toBe(20);
});

test('转义：逗号、引号、换行都包好，空值不乱列', () => {
  const g = fresh();
  expect(ev(g, `_gvCsvCell('平常一格')`)).toBe('平常一格');
  expect(ev(g, `_gvCsvCell('有,逗号')`)).toBe('"有,逗号"');
  expect(ev(g, `_gvCsvCell('有"引号"')`)).toBe('"有""引号"""');
  expect(ev(g, `_gvCsvCell('两\\n行')`)).toBe('"两\n行"');
  expect(ev(g, `_gvCsvCell(null)`)).toBe('');
  expect(ev(g, `_gvCsvCell(800000)`)).toBe('800000');
  expect(parseCsv('"有,逗号","有""引号""","两\n行",尾'))
    .toEqual([['有,逗号', '有"引号"', '两\n行', '尾']]);
});
