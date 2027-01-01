import { describe, expect, it } from 'vitest';
import {
  formatBytes,
  formatDuration,
  formatInteger,
  formatPercent,
} from '../format';

describe('editorial metrics formatting', () => {
  it('formats integer counts with grouping and safe fallbacks', () => {
    expect(formatInteger(1234567)).toBe('1,234,567');
    expect(formatInteger(42.9)).toBe('42');
    expect(formatInteger(Number.NaN)).toBe('0');
  });

  it('formats percentages for diagnostic cells', () => {
    expect(formatPercent(25)).toBe('25%');
    expect(formatPercent(12.345, 1)).toBe('12.3%');
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe('0%');
  });

  it('formats byte sizes and worker durations', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(25 * 1024 * 1024)).toBe('25 MB');
    expect(formatDuration(420)).toBe('420 ms');
    expect(formatDuration(1234)).toBe('1.23 s');
    expect(formatDuration(-1)).toBe('0 ms');
  });
});
