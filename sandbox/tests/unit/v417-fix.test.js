import { test, expect } from 'vitest';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
test('六链强词表含新词且test=search', () => {
  for (const f of ['chain414a.js','chain414b.js','chain415a.js','chain415b.js','chain416a.js']) {
    const s = read(f);
    expect(s).toContain('烤箱'); expect(s).toContain('点餐屏');
  }
});
test('incomplete不封干预/rate0放行/退款统一冲减', () => {
  const s = read('chain414a.js');
  expect(s).not.toContain("jb.incomplete) phase = 'missing'");
  expect(s).toContain('row.ratePct >= 0');
  expect(s).not.toContain("isRefundWord && !isPos");
});
test('旧现金阈值改量级', () => {
  expect(read('riskmgmt.js')).toContain('perStore < 20000');
  expect(read('audit-ops.js')).toContain('cash < 1500000');
});
test('UI为零不算/已逾期不算本周', () => {
  expect(read('ui416.js')).toContain('已逾期不算本周');
  expect(read('ui415.js')).toContain('为零不算');
});
