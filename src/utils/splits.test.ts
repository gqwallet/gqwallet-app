/**
 * Tests of the split arithmetic (S2).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { describe, expect, it } from 'vitest';
import { computeSplit, convertSplit, type SplitRow } from '@/utils/splits';

const row = (value: string, edited = true, categoryId = 'k'): SplitRow => ({ categoryId, value, edited });

describe('computeSplit', () => {
  it('auto-completes the last part with the remainder until it is edited', () => {
    const result = computeSplit([row('70'), row('', false)], 'AMOUNT', 100);
    expect(result.values).toEqual(['70', '30.00']);
    expect(result.amounts).toEqual([70, 30]);
    expect(result.isExact).toBe(true);
    expect(computeSplit([row('70'), row('20')], 'AMOUNT', 100)).toMatchObject({ difference: 10, isExact: false });
  });
  it('reports excess as a negative difference', () => {
    expect(computeSplit([row('70'), row('20'), row('20')], 'AMOUNT', 100)).toMatchObject({ allocated: 110, difference: -10, isExact: false });
  });
  it('rejects parts that are zero or have more than two decimals', () => {
    expect(computeSplit([row('0'), row('100')], 'AMOUNT', 100).amounts).toEqual([null, 100]);
    expect(computeSplit([row('33.333'), row('66.67')], 'AMOUNT', 100).isExact).toBe(false);
  });
  it('converts percentages to soles with the cent remainder on the last part', () => {
    const result = computeSplit([row('33.33'), row('33.33'), row('', false)], 'PERCENT', 100.01);
    expect(result.values[2]).toBe('33.34');
    expect(result.amounts).toEqual([33.33, 33.33, 33.35]);
    expect(result.isExact).toBe(true);
    expect(computeSplit([row('70'), row('', false)], 'PERCENT', 100)).toMatchObject({ amounts: [70, 30], percent: 100, isExact: true });
  });
  it('is never exact without a valid total', () => {
    expect(computeSplit([row('70'), row('', false)], 'AMOUNT', null).isExact).toBe(false);
  });
});

describe('convertSplit', () => {
  it('converts soles to percentage and back', () => {
    const percent = convertSplit([row('70'), row('', false)], 'AMOUNT', 'PERCENT', 100);
    expect(percent.map((item) => item.value)).toEqual(['70', '30']);
    expect(convertSplit(percent, 'PERCENT', 'AMOUNT', 100).map((item) => item.value)).toEqual(['70.00', '30.00']);
  });
});
