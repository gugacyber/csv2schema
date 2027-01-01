import { describe, expect, it } from 'vitest';
import { parseCsvText } from '../parser';
import { profileDataset } from '../profiler';
import { getSampleDataset } from '../../data/samples';

describe('column profiling', () => {
  it('profiles the messy legacy sample with safe headers and anomalies', () => {
    const sample = getSampleDataset('messy-legacy');
    expect(sample).toBeDefined();
    if (sample === undefined) {
      return;
    }

    const parsed = parseCsvText(sample.content);
    const result = profileDataset(parsed, { sampleLimit: null });
    const bySqlName = new Map(result.columns.map((column) => [column.sqlName, column]));

    expect(bySqlName.get('order')?.reservedKeyword).toBe(true);
    expect(bySqlName.get('user')?.reservedKeyword).toBe(true);
    expect(bySqlName.get('group')?.reservedKeyword).toBe(true);
    expect(bySqlName.get('group')?.type.kind).toBe('enum');
    expect(bySqlName.get('postal_code')?.type.kind).toBe('text');
    expect(bySqlName.get('order_date')?.type.kind).toBe('date');
    expect(bySqlName.get('order_date')?.anomalyCount).toBe(1);
    expect(bySqlName.get('order_date')?.anomalies[0]?.rowNumber).toBe(4);
    expect(bySqlName.get('order_date')?.anomalies[0]?.value).toBe('2026-02-31');
    expect(bySqlName.get('amount')?.type.kind).toBe('numeric');
    expect(bySqlName.get('amount')?.type.precision).toBe(5);
    expect(bySqlName.get('amount')?.type.scale).toBe(2);
    expect(bySqlName.get('order_2')?.originalHeader).toBe('order');

    expect(parsed.rows[1]?.values[4]).toBe("'; DROP TABLE orders;--");
    expect(parsed.rows[1]?.values[7]).toBe('Line one\nLine two');
  });

  it('discloses sample versus full-row inference while profiling full diagnostics', () => {
    const parsed = parseCsvText('id,note\n1,alpha\n2,beta\n3,gamma\n4,');
    const sampled = profileDataset(parsed, { sampleLimit: 2, locale: 'en-US' });
    const noteColumn = sampled.columns.find((column) => column.sqlName === 'note');

    expect(noteColumn?.usedSample).toBe(true);
    expect(noteColumn?.sampledRows).toBe(2);
    expect(noteColumn?.totalRows).toBe(4);
    expect(noteColumn?.nullCount).toBe(1);
    expect(noteColumn?.nullPercent).toBe(25);

    const full = profileDataset(parsed, { sampleLimit: null, locale: 'en-US' });
    const fullNote = full.columns.find((column) => column.sqlName === 'note');
    expect(fullNote?.usedSample).toBe(false);
    expect(fullNote?.sampledRows).toBe(4);
  });

  it('recognizes default and custom null tokens', () => {
    const parsed = parseCsvText(
      'id,note\n1,MISSING\n2,N/A\n3,\n4,null',
    );

    const defaults = profileDataset(parsed, { locale: 'en-US' });
    const defaultNote = defaults.columns.find((column) => column.sqlName === 'note');
    expect(defaultNote?.nullCount).toBe(3);
    expect(defaultNote?.nonNullCount).toBe(1);
    expect(defaultNote?.nullPercent).toBe(75);

    const custom = profileDataset(parsed, {
      locale: 'en-US',
      nullTokens: ['MISSING'],
    });
    const customNote = custom.columns.find((column) => column.sqlName === 'note');
    expect(customNote?.nullCount).toBe(2);
    expect(customNote?.nonNullCount).toBe(2);
    expect(customNote?.nullPercent).toBe(50);
  });

  it('computes distinct counts, min/max, and length diagnostics', () => {
    const parsed = parseCsvText('name,age\nAna,10\nBia,20\n,30\nAna,');
    const result = profileDataset(parsed, { locale: 'en-US', sampleLimit: null });
    const name = result.columns.find((column) => column.sqlName === 'name');
    const age = result.columns.find((column) => column.sqlName === 'age');

    expect(name?.nonNullCount).toBe(3);
    expect(name?.nullCount).toBe(1);
    expect(name?.nullPercent).toBe(25);
    expect(name?.distinctCount).toBe(2);
    expect(name?.min).toBe('Ana');
    expect(name?.max).toBe('Bia');
    expect(name?.minLength).toBe(3);
    expect(name?.maxLength).toBe(3);

    expect(age?.type.kind).toBe('integer');
    expect(age?.distinctCount).toBe(3);
    expect(age?.min).toBe('10');
    expect(age?.max).toBe('30');
  });

  it('caps stored anomalies while preserving the total anomaly count', () => {
    const rows = ['id,event_date'];
    for (let day = 1; day <= 9; day += 1) {
      rows.push(`${day},2025-01-${String(day).padStart(2, '0')}`);
    }
    rows.push('10,not-a-date');
    rows.push('11,also-bad');
    rows.push('12,still-bad');

    const parsed = parseCsvText(rows.join('\n'), { locale: 'iso' });
    const result = profileDataset(parsed, {
      locale: 'iso',
      sampleLimit: null,
      maxAnomalies: 2,
    });
    const dateColumn = result.columns.find(
      (column) => column.sqlName === 'event_date',
    );

    expect(dateColumn?.type.kind).toBe('date');
    expect(dateColumn?.anomalyCount).toBe(3);
    expect(dateColumn?.anomalies).toHaveLength(2);
    expect(dateColumn?.anomalies[0]?.rowNumber).toBe(11);
    expect(dateColumn?.anomalies[1]?.rowNumber).toBe(12);
  });

  it('sanitizes prototype-pollution headers before profiling', () => {
    const parsed = parseCsvText('constructor,__proto__,prototype\n1,2,3');
    const result = profileDataset(parsed, { locale: 'en-US' });
    expect(result.columns.map((column) => column.sqlName)).toEqual([
      'constructor_field',
      'proto_field',
      'prototype_field',
    ]);
    expect(Object.prototype).not.toHaveProperty('proto_field');
  });
});
