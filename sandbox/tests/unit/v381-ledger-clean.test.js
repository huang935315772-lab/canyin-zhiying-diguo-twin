/* 台账清洗防回归：entries 先堆 400 笔假记录、真记录排在后面，
 * 清洗必须全量验真、去重、排序后再截 entryCap，真记录不能被
 * 预截断挤掉。覆盖九本 entries 台账。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) =>
  runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });

const LEDGERS = [
  ['compliance360.js', '_compliance360Clean',
    { docNo: 'CMP-9001', kind: 'foodtest', storeId: 1, day: 200 }],
  ['employee362.js', '_employee362Clean',
    { docNo: 'EMP-9001', kind: 'train', storeId: 1, day: 200 }],
  ['equip359.js', '_equip359Clean',
    { docNo: 'EQ-9001', kind: 'maintain', name: '冷柜', storeId: 1, day: 200 }],
  ['funds363.js', '_funds363Clean',
    { docNo: 'FND-9001', kind: 'settle', storeId: 1, day: 200 }],
  ['inv358.js', '_inv358Clean',
    { docNo: 'INV-9001', kind: 'count', inv: '五花肉（冷鲜）', storeId: 1, day: 200 }],
  ['reg364.js', '_reg364Clean',
    { docNo: 'REG-9001', kind: 'submit', storeId: 1, day: 200 }],
  ['reg366.js', '_reg366Clean',
    { docNo: 'REG-9002', kind: 'submit', storeId: 1, day: 200 }],
  ['tax363.js', '_tax363Clean',
    { docNo: 'TAX-9001', kind: 'submit', returnId: 'VAT-1', day: 200 }],
  ['tax367.js', '_tax367Clean',
    { docNo: 'TAX-9002', kind: 'check', returnId: null, day: 200 }],
];

test('九本台账：400 笔假记录在前，真记录仍被清洗保留', () => {
  const g = createGameWithNewMods();
  for (const [file] of LEDGERS) load(g, file);
  for (const [, cleanFn, valid] of LEDGERS) {
    const entries = [];
    for (let i = 0; i < 400; i++) {
      entries.push(i % 2 ? null : { docNo: '', kind: 'bogus' });
    }
    entries.push(valid);
    /* 同号重复一笔：去重后只留一笔 */
    entries.push({ ...valid });
    put(g, '__st', { v: 1, seq: 0, engagedDay: 200, entries });
    const out = JSON.parse(ev(g,
      `JSON.stringify(${cleanFn}(JSON.parse(JSON.stringify(__st))))`));
    expect(out, cleanFn).not.toBeNull();
    expect(out.entries.map(e => e.docNo), cleanFn).toEqual([valid.docNo]);
  }
});

test('九本台账：真记录超过 entryCap 时按日子留最近的', () => {
  const g = createGameWithNewMods();
  for (const [file] of LEDGERS) load(g, file);
  for (const [, cleanFn, valid] of LEDGERS) {
    const entries = [];
    /* 假记录在前 400 笔，其后 100 笔真记录日子递增 */
    for (let i = 0; i < 400; i++) entries.push(null);
    for (let i = 0; i < 100; i++) {
      entries.push({ ...valid, docNo: valid.docNo + '-' + i, day: 100 + i });
    }
    put(g, '__st', { v: 1, seq: 0, engagedDay: 200, entries });
    const out = JSON.parse(ev(g,
      `JSON.stringify(${cleanFn}(JSON.parse(JSON.stringify(__st))))`));
    expect(out.entries.length, cleanFn).toBe(80);
    expect(out.entries[0].day, cleanFn).toBe(199);
    expect(out.entries[79].day, cleanFn).toBe(120);
  }
});
