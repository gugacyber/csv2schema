import { describe, expect, it } from 'vitest';
import {
  isSqlReservedKeyword,
  normalizeHeaders,
  normalizeTableIdentifier,
  quoteSqlIdentifier,
  sanitizeColumnIdentifier,
  stripDiacritics,
} from '../identifiers';

describe('header normalization', () => {
  it('strips diacritics and converts headers to snake_case and camelCase', () => {
    const mappings = normalizeHeaders(['Ação', 'São Paulo', 'Café']);
    expect(stripDiacritics('Ação')).toBe('Acao');
    expect(mappings.map((mapping) => mapping.sqlName)).toEqual([
      'acao',
      'sao_paulo',
      'cafe',
    ]);
    expect(mappings.map((mapping) => mapping.tsName)).toEqual([
      'acao',
      'saoPaulo',
      'cafe',
    ]);
    expect(mappings.map((mapping) => mapping.originalHeader)).toEqual([
      'Ação',
      'São Paulo',
      'Café',
    ]);
  });

  it('handles punctuation and supports snake_case TypeScript identifiers', () => {
    const mappings = normalizeHeaders(['Order ID', 'unit-price ($)'], {
      tsStyle: 'snake_case',
    });
    expect(mappings[0]?.sqlName).toBe('order_id');
    expect(mappings[1]?.sqlName).toBe('unit_price');
    expect(mappings[0]?.tsName).toBe('order_id');
    expect(mappings[1]?.tsName).toBe('unit_price');
  });

  it('generates deterministic names for empty and digit-leading headers', () => {
    const mappings = normalizeHeaders(['id', '', '2024 sales']);
    expect(mappings[1]?.sqlName).toBe('column_2');
    expect(mappings[1]?.tsName).toBe('column2');
    expect(mappings[1]?.wasEmpty).toBe(true);
    expect(mappings[2]?.sqlName).toBe('column_2024_sales');
    expect(mappings[2]?.tsName).toBe('column2024Sales');
  });

  it('deduplicates identical normalized headers and TypeScript names', () => {
    const mappings = normalizeHeaders(['order', 'order', 'Order ID', 'order-id']);
    expect(mappings.map((mapping) => mapping.sqlName)).toEqual([
      'order',
      'order_2',
      'order_id',
      'order_id_2',
    ]);
    expect(mappings.map((mapping) => mapping.tsName)).toEqual([
      'order',
      'order2',
      'orderId',
      'orderId2',
    ]);
    expect(mappings[1]?.wasDuplicate).toBe(true);
    expect(mappings[3]?.wasDuplicate).toBe(true);
  });

  it('flags reserved SQL keywords without losing the normalized name', () => {
    const mappings = normalizeHeaders(['order', 'user', 'group', 'select']);
    expect(mappings.map((mapping) => mapping.sqlName)).toEqual([
      'order',
      'user',
      'group',
      'select',
    ]);
    expect(mappings.every((mapping) => mapping.wasReserved)).toBe(true);
    expect(isSqlReservedKeyword('ORDER')).toBe(true);
    expect(isSqlReservedKeyword('order_id')).toBe(false);
  });

  it('renames prototype-pollution keys deterministically', () => {
    const mappings = normalizeHeaders([
      '__proto__',
      'constructor',
      'prototype',
      'safe',
    ]);
    expect(mappings.map((mapping) => mapping.sqlName)).toEqual([
      'proto_field',
      'constructor_field',
      'prototype_field',
      'safe',
    ]);
    expect(mappings[0]?.wasUnsafeKey).toBe(true);
    expect(mappings[1]?.wasUnsafeKey).toBe(true);
    expect(mappings[2]?.wasUnsafeKey).toBe(true);
    expect(mappings[3]?.wasUnsafeKey).toBe(false);
    expect(Object.prototype).not.toHaveProperty('proto_field');
  });
});

describe('identifier helpers', () => {
  it('provides safe fallbacks and table normalization', () => {
    expect(sanitizeColumnIdentifier('', 3)).toBe('column_3');
    expect(sanitizeColumnIdentifier('!!!', 4)).toBe('column_4');
    expect(normalizeTableIdentifier('   ')).toBe('csv_import');
    expect(normalizeTableIdentifier('2024 Sales')).toBe('t_2024_sales');
    expect(normalizeTableIdentifier('Orders; DROP TABLE x')).toBe(
      'orders_drop_table_x',
    );
  });

  it('quotes SQL identifiers and escapes embedded quotes', () => {
    expect(quoteSqlIdentifier('order')).toBe('"order"');
    expect(quoteSqlIdentifier('weird"name')).toBe('"weird""name"');
  });
});
