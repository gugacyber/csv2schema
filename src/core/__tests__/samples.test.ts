import { describe, expect, it } from 'vitest';
import { SAMPLE_DATASETS, getSampleDataset } from '../../data/samples';
import { parseCsvText } from '../parser';
import { profileDataset } from '../profiler';
import type { ColumnProfile } from '../types';

function columnByName(columns: readonly ColumnProfile[], sqlName: string): ColumnProfile {
  const column = columns.find((candidate) => candidate.sqlName === sqlName);
  if (column === undefined) {
    throw new Error(`Missing column ${sqlName}`);
  }
  return column;
}

describe('sample datasets', () => {
  it('ships three synthetic English-labeled datasets', () => {
    expect(SAMPLE_DATASETS).toHaveLength(3);
    expect(SAMPLE_DATASETS.every((sample) => /^[\x20-\x7E\n]+$/.test(sample.filename))).toBe(true);
    expect(getSampleDataset('saas-customers')?.name).toBe('SaaS Customers (en-US)');
    expect(getSampleDataset('missing')).toBeUndefined();
  });

  it('profiles SaaS Customers with en-US types and nulls', () => {
    const sample = getSampleDataset('saas-customers');
    expect(sample).toBeDefined();
    if (sample === undefined) {
      return;
    }
    const parsed = parseCsvText(sample.content);
    expect(parsed.delimiter).toBe(',');
    expect(parsed.locale.id).toBe('en-US');
    expect(parsed.rows).toHaveLength(10);

    const result = profileDataset(parsed, { sampleLimit: null });
    expect(columnByName(result.columns, 'customer_id').type.kind).toBe('uuid');
    expect(columnByName(result.columns, 'full_name').type.kind).toBe('varchar');
    expect(columnByName(result.columns, 'email').type.kind).toBe('email');
    expect(columnByName(result.columns, 'is_active').type.kind).toBe('boolean');
    expect(columnByName(result.columns, 'plan').type.kind).toBe('enum');
    expect(columnByName(result.columns, 'signup_date').type.kind).toBe('date');
    expect(columnByName(result.columns, 'last_login_at').type.kind).toBe('timestamptz');
    expect(columnByName(result.columns, 'last_login_at').nullable).toBe(true);

    const spend = columnByName(result.columns, 'monthly_spend');
    expect(spend.type.kind).toBe('numeric');
    expect(spend.type.precision).toBe(6);
    expect(spend.type.scale).toBe(2);
    expect(spend.min).toBe('0.00');
    expect(spend.max).toBe('6200.00');

    expect(columnByName(result.columns, 'seats').type.kind).toBe('integer');
    expect(columnByName(result.columns, 'notes').type.kind).toBe('varchar');
    expect(columnByName(result.columns, 'notes').nullCount).toBe(4);
  });

  it('profiles Retail Orders with semicolons, DMY dates, R$, and decimal commas', () => {
    const sample = getSampleDataset('retail-orders');
    expect(sample).toBeDefined();
    if (sample === undefined) {
      return;
    }
    const parsed = parseCsvText(sample.content);
    expect(parsed.delimiter).toBe(';');
    expect(parsed.locale.id).toBe('pt-BR');
    expect(parsed.rows).toHaveLength(9);

    const result = profileDataset(parsed, { sampleLimit: null });
    expect(columnByName(result.columns, 'order_id').type.kind).toBe('integer');
    expect(columnByName(result.columns, 'customer_name').type.kind).toBe('varchar');
    expect(columnByName(result.columns, 'order_date').type.kind).toBe('date');
    expect(columnByName(result.columns, 'order_date').min).toBe('2025-03-15');
    expect(columnByName(result.columns, 'order_date').max).toBe('2025-06-08');

    const total = columnByName(result.columns, 'total_amount');
    expect(total.type.kind).toBe('numeric');
    expect(total.type.precision).toBe(6);
    expect(total.type.scale).toBe(2);
    expect(total.min).toBe('75.00');
    expect(total.max).toBe('3100.20');

    const shipping = columnByName(result.columns, 'shipping_fee');
    expect(shipping.type.kind).toBe('numeric');
    expect(shipping.type.precision).toBe(4);
    expect(shipping.type.scale).toBe(2);

    expect(columnByName(result.columns, 'is_paid').type.kind).toBe('boolean');
    const status = columnByName(result.columns, 'status');
    expect(status.type.kind).toBe('enum');
    expect(status.type.enumValues).toEqual([
      'Delivered',
      'Shipped',
      'Processing',
      'Cancelled',
    ]);

    const coupon = columnByName(result.columns, 'coupon_code');
    expect(coupon.type.kind).toBe('enum');
    expect(coupon.type.enumValues).toEqual(['WELCOME10', 'FREESHIP']);
    expect(coupon.nullCount).toBe(5);
  });

  it('profiles Messy Legacy Export edge cases', () => {
    const sample = getSampleDataset('messy-legacy');
    expect(sample).toBeDefined();
    if (sample === undefined) {
      return;
    }
    const parsed = parseCsvText(sample.content);
    expect(parsed.delimiter).toBe(',');
    expect(parsed.locale.id).toBe('iso');
    expect(parsed.rows).toHaveLength(6);

    const result = profileDataset(parsed, { sampleLimit: null });
    expect(columnByName(result.columns, 'order').reservedKeyword).toBe(true);
    expect(columnByName(result.columns, 'order_2').originalHeader).toBe('order');
    expect(columnByName(result.columns, 'postal_code').type.kind).toBe('text');
    expect(columnByName(result.columns, 'group').type.kind).toBe('enum');

    const orderDate = columnByName(result.columns, 'order_date');
    expect(orderDate.type.kind).toBe('date');
    expect(orderDate.anomalyCount).toBe(1);
    expect(orderDate.anomalies[0]).toMatchObject({
      rowNumber: 4,
      value: '2026-02-31',
    });
  });
});
