import { describe, expect, it } from 'vitest';
import type { Observation } from '../infer';
import { inferColumnType, valueMatchesType } from '../infer';
import { localePreset } from '../locale';

const enUS = localePreset('en-US');
const ptBR = localePreset('pt-BR');

function observations(values: string[]): Observation[] {
  return values.map((value, index) => ({
    value,
    rowNumber: index + 2,
  }));
}

describe('column type inference', () => {
  it('infers booleans from English, Portuguese, and 1/0 tokens', () => {
    expect(inferColumnType(observations(['true', 'false', 'yes', 'no']), { locale: enUS }).kind).toBe('boolean');
    expect(
      inferColumnType(observations(['sim', 'não', 'verdadeiro', 'falso']), {
        locale: ptBR,
      }).kind,
    ).toBe('boolean');
    const numericBoolean = inferColumnType(observations(['1', '0', '1']), {
      locale: enUS,
    });
    expect(numericBoolean.kind).toBe('boolean');
    expect(numericBoolean.confidence).toBeLessThan(0.9);
  });

  it('infers UUIDs, emails, URLs, JSONB, and timestamps', () => {
    expect(
      inferColumnType(
        observations([
          'a1b2c3d4-1111-4aaa-8bbb-000000000001',
          'a1b2c3d4-1111-4aaa-8bbb-000000000002',
        ]),
        { locale: enUS },
      ).kind,
    ).toBe('uuid');
    expect(
      inferColumnType(observations(['a@example.com', 'b@example.org']), {
        locale: enUS,
      }).kind,
    ).toBe('email');
    expect(
      inferColumnType(observations(['https://example.com/a', 'http://example.org']), {
        locale: enUS,
      }).kind,
    ).toBe('url');
    expect(
      inferColumnType(observations(['{"a":1}', '[1,2,3]']), { locale: enUS }).kind,
    ).toBe('jsonb');
    expect(
      inferColumnType(
        observations([
          '2025-06-01T14:30:00Z',
          '2025-06-02T09:00:00+02:00',
        ]),
        { locale: enUS },
      ).kind,
    ).toBe('timestamptz');
  });

  it('distinguishes int32, bigint, and arbitrary-precision integers', () => {
    const int32 = inferColumnType(
      observations(['2147483647', '-2147483648', '0']),
      { locale: enUS },
    );
    expect(int32.kind).toBe('integer');

    const int64 = inferColumnType(observations(['2147483648', '-2147483649']), {
      locale: enUS,
    });
    expect(int64.kind).toBe('bigint');

    const huge = inferColumnType(observations(['9223372036854775808']), {
      locale: enUS,
    });
    expect(huge.kind).toBe('numeric');
    expect(huge.precision).toBe(19);
    expect(huge.scale).toBe(0);
  });

  it('tracks exact numeric precision and scale without float degradation', () => {
    const brazilian = inferColumnType(
      observations(['R$ 1.234,56', 'R$ 89,90']),
      { locale: ptBR },
    );
    expect(brazilian.kind).toBe('numeric');
    expect(brazilian.precision).toBe(6);
    expect(brazilian.scale).toBe(2);

    const american = inferColumnType(observations(['1,234.56', '12.5']), {
      locale: enUS,
    });
    expect(american.kind).toBe('numeric');
    expect(american.precision).toBe(6);
    expect(american.scale).toBe(2);

    const fractional = inferColumnType(observations(['0,50', '0,75']), {
      locale: ptBR,
    });
    expect(fractional.kind).toBe('numeric');
    expect(fractional.precision).toBe(2);
    expect(fractional.scale).toBe(2);
  });

  it('infers double from scientific notation', () => {
    const result = inferColumnType(observations(['1.2e3', '4.5E-2']), {
      locale: enUS,
    });
    expect(result.kind).toBe('double');
  });

  it('validates calendar dates and tolerates minority outliers', () => {
    const valid = inferColumnType(
      observations(['2025-02-28', '2024-02-29']),
      { locale: ptBR },
    );
    expect(valid.kind).toBe('date');

    const withOutlier = inferColumnType(
      observations([
        '2025-01-10',
        '2025-01-11',
        '2025-01-12',
        '2025-01-13',
        '2026-02-31',
      ]),
      { locale: ptBR },
    );
    expect(withOutlier.kind).toBe('date');
    expect(withOutlier.confidence).toBe(0.8);

    const invalidOnly = inferColumnType(observations(['2026-02-31']), {
      locale: ptBR,
    });
    expect(invalidOnly.kind).not.toBe('date');
  });

  it('suggests enums for low-cardinality clean strings', () => {
    const enumType = inferColumnType(
      observations(['active', 'paused', 'active', 'paused']),
      { locale: enUS },
    );
    expect(enumType.kind).toBe('enum');
    expect(enumType.enumValues).toEqual(['active', 'paused']);

    const highCardinality = inferColumnType(
      observations(['alpha', 'beta', 'gamma', 'delta']),
      { locale: enUS },
    );
    expect(highCardinality.kind).toBe('varchar');
  });

  it('uses varchar for short text and text above the configured length', () => {
    const short = inferColumnType(observations(['alpha', 'beta', 'gamma', 'delta']), {
      locale: enUS,
    });
    expect(short.kind).toBe('varchar');
    expect(short.maxLength).toBe(5);

    const longValue = 'x'.repeat(300);
    const long = inferColumnType(observations([longValue, `${longValue}y`]), {
      locale: enUS,
    });
    expect(long.kind).toBe('text');
    expect(long.maxLength).toBe(301);
  });

  it('keeps leading-zero identifiers as text', () => {
    const zipCodes = inferColumnType(observations(['01234', '0042', '00123']), {
      locale: enUS,
    });
    expect(zipCodes.kind).toBe('text');

    const mixed = inferColumnType(observations(['123', '0042']), {
      locale: enUS,
    });
    expect(mixed.kind).toBe('text');

    const phone = inferColumnType(observations(['04123456789', '04987654321']), {
      locale: ptBR,
    });
    expect(phone.kind).toBe('text');

    const taxId = inferColumnType(
      observations(['012.345.678-90', '098.765.432-10']),
      { locale: ptBR },
    );
    expect(taxId.kind).toBe('text');
  });

  it('checks values against inferred numeric precision and scale', () => {
    const numericType = {
      kind: 'numeric' as const,
      confidence: 1,
      precision: 4,
      scale: 2,
    };
    expect(valueMatchesType('12.34', numericType, enUS).matches).toBe(true);
    expect(valueMatchesType('123.45', numericType, enUS).matches).toBe(false);
    expect(valueMatchesType('12.345', numericType, enUS).matches).toBe(false);
  });
});
