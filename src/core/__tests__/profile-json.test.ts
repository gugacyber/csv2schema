import { describe, expect, it } from 'vitest';
import { getSampleDataset } from '../../data/samples';
import { generateProfileJson } from '../generators/profile-json';
import { parseCsvText } from '../parser';
import { profileDataset } from '../profiler';

interface ProfileDocument {
  generator: string;
  version: string;
  tableName: string | null;
  schemaName: string | null;
  totalRows: number;
  sampleLimit: number | null;
  locale: {
    id: string;
    dateOrder: string;
  };
  columns: Array<{
    originalHeader: string;
    sqlName: string;
    reservedKeyword: boolean;
    type: {
      kind: string;
      precision?: number;
      scale?: number;
    };
    diagnostics: {
      nullCount: number;
      nullPercent: number;
      distinctCount: number;
      anomalyCount: number;
      anomalies: Array<{ rowNumber: number; value: string; reason: string }>;
      usedSample: boolean;
      sampledRows: number;
    };
  }>;
}

describe('profile JSON generator', () => {
  it('serializes locale, columns, types, and diagnostics deterministically', () => {
    const sample = getSampleDataset('retail-orders');
    if (sample === undefined) {
      throw new Error('Missing retail sample');
    }
    const parsed = parseCsvText(sample.content);
    const result = profileDataset(parsed, { sampleLimit: null });
    const json = generateProfileJson(result, {
      tableName: 'Retail Orders',
      schemaName: 'Sales Data',
    });
    const document = JSON.parse(json) as ProfileDocument;

    expect(document.generator).toBe('csv2schema');
    expect(document.version).toBe('0.1.0');
    expect(document.tableName).toBe('retail_orders');
    expect(document.schemaName).toBe('sales_data');
    expect(document.totalRows).toBe(9);
    expect(document.sampleLimit).toBeNull();
    expect(document.locale).toMatchObject({ id: 'pt-BR', dateOrder: 'DMY' });
    expect(document.columns).toHaveLength(8);

    const total = document.columns.find(
      (column) => column.sqlName === 'total_amount',
    );
    expect(total?.type).toMatchObject({
      kind: 'numeric',
      precision: 6,
      scale: 2,
    });

    const coupon = document.columns.find(
      (column) => column.sqlName === 'coupon_code',
    );
    expect(coupon?.diagnostics.nullCount).toBe(5);
    expect(coupon?.diagnostics.distinctCount).toBe(2);
    expect(coupon?.diagnostics.usedSample).toBe(false);
    expect(coupon?.diagnostics.sampledRows).toBe(9);

    expect(generateProfileJson(result, {
      tableName: 'Retail Orders',
      schemaName: 'Sales Data',
    })).toBe(json);
  });

  it('includes anomaly diagnostics and null table metadata by default', () => {
    const sample = getSampleDataset('messy-legacy');
    if (sample === undefined) {
      throw new Error('Missing messy sample');
    }
    const parsed = parseCsvText(sample.content);
    const result = profileDataset(parsed, { sampleLimit: null });
    const document = JSON.parse(generateProfileJson(result)) as ProfileDocument;

    expect(document.tableName).toBeNull();
    expect(document.schemaName).toBeNull();

    const orderDate = document.columns.find(
      (column) => column.sqlName === 'order_date',
    );
    expect(orderDate?.diagnostics.anomalyCount).toBe(1);
    expect(orderDate?.diagnostics.anomalies[0]).toMatchObject({
      rowNumber: 4,
      value: '2026-02-31',
    });
    expect(orderDate?.diagnostics.anomalies[0]?.reason).toMatch(/date/i);

    const reserved = document.columns.find(
      (column) => column.sqlName === 'order',
    );
    expect(reserved?.reservedKeyword).toBe(true);
  });

  it('keeps prototype-pollution header values as data and validates options', () => {
    const parsed = parseCsvText('__proto__,value\n1,2', { locale: 'en-US' });
    const result = profileDataset(parsed, { sampleLimit: null });
    const json = generateProfileJson(result);
    const document = JSON.parse(json) as ProfileDocument;
    expect(json).toContain('"originalHeader": "__proto__"');
    expect(document.columns[0]?.sqlName).toBe('proto_field');
    expect(Object.prototype).not.toHaveProperty('value');

    expect(() =>
      generateProfileJson(result, { tableName: '   ' }),
    ).toThrow(/Invalid profile JSON options/i);
  });
});
