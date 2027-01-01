import { describe, expect, it } from 'vitest';
import {
  buildDownloadFilename,
  deriveTableNameFromFilename,
  sanitizeFilename,
} from '../filename';

describe('filename sanitization', () => {
  it('strips directory traversal and unsafe characters', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('C:\\Users\\ana\\Orders 2025!.csv')).toBe(
      'Orders-2025.csv',
    );
    expect(sanitizeFilename('a\u0000b\nc.csv')).toBe('abc.csv');
    expect(sanitizeFilename('Réportação final.csv')).toBe(
      'Reportacao-final.csv',
    );
  });

  it('falls back for empty names, reserved names, and overlong inputs', () => {
    expect(sanitizeFilename('')).toBe('csv2schema-output');
    expect(sanitizeFilename('   ', 'fallback.csv')).toBe('fallback.csv');
    expect(sanitizeFilename('CON')).toBe('csv2schema-output');
    expect(sanitizeFilename('nul.csv', 'safe.csv')).toBe('safe.csv');
    expect(sanitizeFilename('...')).toBe('csv2schema-output');

    const longName = `${'a'.repeat(150)}.csv`;
    const sanitized = sanitizeFilename(longName);
    expect(sanitized.length).toBeLessThanOrEqual(100);
    expect(sanitized).not.toContain('/');
  });

  it('derives deterministic snake_case table names from uploads', () => {
    expect(deriveTableNameFromFilename('My Orders 2025.csv')).toBe(
      'my_orders_2025',
    );
    expect(deriveTableNameFromFilename('2025-sales.csv')).toBe('t_2025_sales');
    expect(deriveTableNameFromFilename('../../orders.csv')).toBe('orders');
    expect(deriveTableNameFromFilename('')).toBe('csv_import');
    expect(deriveTableNameFromFilename('São Paulo.csv')).toBe('sao_paulo');
  });

  it('builds safe download filenames with normalized extensions', () => {
    expect(
      buildDownloadFilename('Orders; DROP TABLE', '../ddl', '.SQL'),
    ).toBe('Orders-DROP-TABLE-ddl.sql');
    expect(buildDownloadFilename('', 'profile', 'json')).toBe(
      'csv_import-profile.json',
    );
    expect(buildDownloadFilename('../../x', '../y', '..ts')).toBe('x-y.ts');

    const longName = buildDownloadFilename('a'.repeat(200), 'ddl', 'sql');
    expect(longName.length).toBeLessThanOrEqual(130);
    expect(longName).toMatch(/^[A-Za-z0-9._-]+$/);
  });
});
