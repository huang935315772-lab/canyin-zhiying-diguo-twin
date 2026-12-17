import { test, expect } from 'vitest';
import * as echarts from 'echarts';
test('echarts loads', () => { expect(typeof echarts.init).toBe('function'); expect(echarts.version).toBe('6.1.0'); });
test('math', () => { expect(1 + 1).toBe(2); });
