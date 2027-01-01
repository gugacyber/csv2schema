import { describe, expect, it } from 'vitest';
import {
  detectLocale,
  hasLeadingZero,
  localePreset,
  parseIsoTimestamp,
  parseLocalizedDate,
  parseLocalizedNumber,
  resolveLocale,
} from '../locale';

describe('locale detection', () => {
  it('detects en-US conventions from currency, booleans, and decimal points', () => {
    const detected = detectLocale(
      'id,name,amount,active,created\n1,Test,"$1,234.56",true,2025-01-15',
    );
    expect(detected.id).toBe('en-US');
    expect(detected.decimalSeparator).toBe('.');
    expect(detected.dateOrder).toBe('MDY');
    expect(detected.confidence).toBeGreaterThan(0.5);
    expect(detected.rationale.length).toBeGreaterThan(0);
  });

  it('detects Brazilian conventions from R$, sim/não, and decimal commas', () => {
    const detected = detectLocale(
      'pedido;valor;data;pago\n1;R$ 1.234,56;15/03/2025;sim\n2;R$ 89,90;25/03/2025;não',
    );
    expect(detected.id).toBe('pt-BR');
    expect(detected.decimalSeparator).toBe(',');
    expect(detected.dateOrder).toBe('DMY');
    expect(detected.currencySymbols).toContain('R$');
  });

  it('detects European conventions from euro symbols and semicolons', () => {
    const detected = detectLocale('id;price;date\n1;€ 1.234,56;15/03/2025');
    expect(detected.id).toBe('eu');
    expect(detected.decimalSeparator).toBe(',');
    expect(detected.dateOrder).toBe('DMY');
  });

  it('detects ISO 8601 datasets without locale-specific signals', () => {
    const detected = detectLocale(
      'id,date,created\n1,2025-01-15,2025-01-15T10:30:00Z',
    );
    expect(detected.id).toBe('iso');
    expect(detected.dateOrder).toBe('YMD');
  });

  it('uses manual presets without running auto-detection', () => {
    const resolved = resolveLocale('pt-BR', 'nothing relevant');
    expect(resolved.id).toBe('pt-BR');
    expect(resolved.confidence).toBe(1);
    expect(resolved.rationale).toEqual(['Manual locale preset: pt-BR.']);
  });
});

describe('localized number parsing', () => {
  const enUS = localePreset('en-US');
  const ptBR = localePreset('pt-BR');

  it('parses US grouping and currency with exact precision and scale', () => {
    const parsed = parseLocalizedNumber('$1,234.56', enUS);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    expect(parsed.canonical).toBe('1234.56');
    expect(parsed.precision).toBe(6);
    expect(parsed.scale).toBe(2);
    expect(parsed.integerDigits).toBe(4);
    expect(parsed.isInteger).toBe(false);
    expect(parsed.isScientific).toBe(false);
  });

  it('parses Brazilian currency and decimal commas', () => {
    const parsed = parseLocalizedNumber('R$ 1.234,56', ptBR);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    expect(parsed.canonical).toBe('1234.56');
    expect(parsed.precision).toBe(6);
    expect(parsed.scale).toBe(2);
    expect(parsed.value).toBe(1234.56);
  });

  it('tracks fractional-only precision accurately', () => {
    const parsed = parseLocalizedNumber('0,50', ptBR);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    expect(parsed.canonical).toBe('0.50');
    expect(parsed.integerDigits).toBe(0);
    expect(parsed.scale).toBe(2);
    expect(parsed.precision).toBe(2);
  });

  it('accepts signed integers and rejects malformed numbers', () => {
    const negative = parseLocalizedNumber('-42', enUS);
    expect(negative.ok).toBe(true);
    if (negative.ok) {
      expect(negative.canonical).toBe('-42');
      expect(negative.isInteger).toBe(true);
    }
    expect(parseLocalizedNumber('1.2.3', enUS).ok).toBe(false);
    expect(parseLocalizedNumber('12,34', enUS).ok).toBe(false);
    expect(parseLocalizedNumber('', enUS).ok).toBe(false);
  });

  it('handles scientific notation only when explicitly allowed', () => {
    expect(parseLocalizedNumber('1.2e3', enUS).ok).toBe(false);
    const scientific = parseLocalizedNumber('1.2e3', enUS, {
      allowScientific: true,
    });
    expect(scientific.ok).toBe(true);
    if (scientific.ok) {
      expect(scientific.canonical).toBe('1.2e3');
      expect(scientific.value).toBe(1200);
      expect(scientific.isScientific).toBe(true);
    }
  });

  it('detects leading-zero strings without flagging valid decimals', () => {
    expect(hasLeadingZero('01234')).toBe(true);
    expect(hasLeadingZero('0042')).toBe(true);
    expect(hasLeadingZero('R$ 012,00')).toBe(true);
    expect(hasLeadingZero('0.50')).toBe(false);
    expect(hasLeadingZero('0,50')).toBe(false);
  });
});

describe('localized and ISO dates', () => {
  it('validates strict calendar dates for DMY and MDY orders', () => {
    expect(parseLocalizedDate('15/03/2025', 'DMY')).toBe('2025-03-15');
    expect(parseLocalizedDate('12/31/2025', 'MDY')).toBe('2025-12-31');
    expect(parseLocalizedDate('29/02/2024', 'DMY')).toBe('2024-02-29');
    expect(parseLocalizedDate('29/02/2025', 'DMY')).toBeNull();
    expect(parseLocalizedDate('31/02/2025', 'DMY')).toBeNull();
    expect(parseLocalizedDate('31/12/2025', 'MDY')).toBeNull();
    expect(parseLocalizedDate('2026-02-31', 'YMD')).toBeNull();
    expect(parseLocalizedDate('2025-12-31', 'DMY')).toBe('2025-12-31');
  });

  it('validates timestamps including calendar, clock, and offset bounds', () => {
    const utc = parseIsoTimestamp('2025-06-01T14:30:00Z');
    expect(utc.ok).toBe(true);
    if (utc.ok) {
      expect(utc.iso).toBe('2025-06-01T14:30:00Z');
      expect(utc.hasTimezone).toBe(true);
    }

    const offset = parseIsoTimestamp('2025-06-01T14:30:00+02:00');
    expect(offset.ok).toBe(true);
    if (offset.ok) {
      expect(offset.iso).toBe('2025-06-01T14:30:00+02:00');
    }

    const noTimezone = parseIsoTimestamp('2025-06-01T14:30');
    expect(noTimezone.ok).toBe(true);
    if (noTimezone.ok) {
      expect(noTimezone.hasTimezone).toBe(false);
    }

    expect(parseIsoTimestamp('2026-02-31T10:00:00Z').ok).toBe(false);
    expect(parseIsoTimestamp('2025-06-01T25:00:00Z').ok).toBe(false);
    expect(parseIsoTimestamp('2025-06-01T10:00:00+15:00').ok).toBe(false);
  });
});
