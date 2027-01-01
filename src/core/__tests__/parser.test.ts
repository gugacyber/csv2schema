import { describe, expect, it } from 'vitest';
import {
  decodeCsvBytes,
  detectDelimiter,
  parseCsvBytes,
  parseCsvText,
} from '../parser';

describe('delimiter detection', () => {
  it('detects commas while ignoring quoted commas', () => {
    const csv = 'name,note\n"A, B",ok\nC,"D, E"';
    expect(detectDelimiter(csv)).toBe(',');
    expect(parseCsvText(csv).delimiter).toBe(',');
  });

  it('detects semicolons even when decimal commas are present', () => {
    const csv = 'id;price\n1;R$ 1.234,56\n2;R$ 89,90';
    expect(detectDelimiter(csv)).toBe(';');
    const parsed = parseCsvText(csv);
    expect(parsed.delimiter).toBe(';');
    expect(parsed.headers).toEqual(['id', 'price']);
    expect(parsed.rows[0]?.values).toEqual(['1', 'R$ 1.234,56']);
  });

  it('detects tabs and pipes', () => {
    expect(detectDelimiter('a\tb\n1\t2')).toBe('\t');
    expect(detectDelimiter('a|b\n1|2')).toBe('|');
  });

  it('supports manual delimiter overrides', () => {
    const parsed = parseCsvText('a;b\n1;2', { delimiter: ',' });
    expect(parsed.delimiter).toBe(',');
    expect(parsed.requestedDelimiter).toBe(',');
    expect(parsed.headers).toEqual(['a;b']);
    expect(parsed.rows[0]?.values).toEqual(['1;2']);
  });
});

describe('encoding and BOM handling', () => {
  it('strips a UTF-8 BOM from text input', () => {
    const parsed = parseCsvText('\uFEFFid,name\n1,Ana');
    expect(parsed.hadBom).toBe(true);
    expect(parsed.headers).toEqual(['id', 'name']);
    expect(parsed.rows[0]?.values).toEqual(['1', 'Ana']);
  });

  it('decodes UTF-8 bytes and reports a BOM', () => {
    const bytes = Uint8Array.from([
      0xef, 0xbb, 0xbf, 0x69, 0x64, 0x0a, 0x31,
    ]);
    const decoded = decodeCsvBytes(bytes, 'utf-8');
    expect(decoded.hadBom).toBe(true);
    expect(decoded.text).toBe('id\n1');

    const parsed = parseCsvBytes(bytes, { encoding: 'utf-8' });
    expect(parsed.hadBom).toBe(true);
    expect(parsed.headers).toEqual(['id']);
    expect(parsed.rows[0]?.values).toEqual(['1']);
  });

  it('decodes windows-1252 bytes correctly', () => {
    const bytes = Uint8Array.from([
      0x63, 0x69, 0x64, 0x61, 0x64, 0x65, 0x3b, 0x6e, 0x6f, 0x6d, 0x65, 0x0a, 0x31,
      0x3b, 0x53, 0xe3, 0x6f,
    ]);
    const parsed = parseCsvBytes(bytes, {
      encoding: 'windows-1252',
      delimiter: ';',
    });
    expect(parsed.encoding).toBe('windows-1252');
    expect(parsed.headers).toEqual(['cidade', 'nome']);
    expect(parsed.rows[0]?.values).toEqual(['1', 'São']);
  });
});

describe('parsing structure and row numbers', () => {
  it('preserves duplicate headers for downstream normalization', () => {
    const parsed = parseCsvText('order,user,order\n1,ana,2');
    expect(parsed.headers).toEqual(['order', 'user', 'order']);
    expect(parsed.rows[0]?.values).toEqual(['1', 'ana', '2']);
  });

  it('tracks 1-based CSV row numbers across skipped blank lines', () => {
    const parsed = parseCsvText('id,name\n\n1,Ana\n2,Bia');
    expect(parsed.rows.map((row) => row.rowNumber)).toEqual([3, 4]);
    expect(parsed.rows[0]?.values).toEqual(['1', 'Ana']);
  });

  it('adds deterministic headers for extra cells', () => {
    const parsed = parseCsvText('a,b\n1,2,3');
    expect(parsed.headers).toEqual(['a', 'b', 'column_3']);
    expect(parsed.rows[0]?.values).toEqual(['1', '2', '3']);
  });

  it('pads short rows with empty strings', () => {
    const parsed = parseCsvText('a,b,c\n1');
    expect(parsed.rows[0]?.values).toEqual(['1', '', '']);
  });

  it('rejects empty CSV input with a clear error', () => {
    expect(() => parseCsvText('')).toThrow(/CSV is empty/i);
    expect(() => parseCsvText('\n\n')).toThrow(/CSV is empty/i);
  });

  it('validates options at runtime', () => {
    expect(() =>
      parseCsvText('a\n1', { delimiter: 'x' as never }),
    ).toThrow(/Invalid CSV parse options/i);
  });
});
