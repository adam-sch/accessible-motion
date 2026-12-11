import { describe, expect, test } from 'vitest';

import { countDecimals, createFormatter } from './format';

const base = { locale: 'en-US', prefix: '', suffix: '' };

describe('countDecimals', () => {
  test('counts digits after the decimal point', () => {
    expect(countDecimals(1200)).toBe(0);
    expect(countDecimals(99.95)).toBe(2);
    expect(countDecimals(0.5)).toBe(1);
    expect(countDecimals(Number.NaN)).toBe(0);
  });
});

describe('createFormatter', () => {
  test('uses the same precision for every frame', () => {
    const format = createFormatter({ ...base, decimals: 2 });
    expect(format(99.95)).toBe('99.95');
    expect(format(41.236911)).toBe('41.24');
    expect(format(0)).toBe('0.00');
  });

  test('adds grouping, prefix and suffix', () => {
    const format = createFormatter({ ...base, decimals: 0, prefix: '~', suffix: '+' });
    expect(format(1200)).toBe('~1,200+');
    expect(format(533.6)).toBe('~534+');
  });

  test('passes Intl options through', () => {
    const currency = createFormatter({
      ...base,
      decimals: 0,
      formatOptions: { style: 'currency', currency: 'USD' },
    });
    expect(currency(2500)).toBe('$2,500');

    // Options that set precision replace the default decimals.
    const compact = createFormatter({
      ...base,
      decimals: 0,
      formatOptions: { notation: 'compact' },
    });
    expect(compact(1_250_000)).toBe('1.3M');
  });

  test('formats for the given locale', () => {
    const format = createFormatter({ ...base, locale: 'de-DE', decimals: 1 });
    expect(format(1234.5)).toBe('1.234,5');
  });
});
