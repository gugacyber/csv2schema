import type {
  DateOrder,
  LocaleId,
  LocaleSettings,
  ResolvedLocaleId,
} from './types';

export interface ParsedNumber {
  ok: true;
  canonical: string;
  value: number;
  integerDigits: number;
  scale: number;
  precision: number;
  isInteger: boolean;
  isScientific: boolean;
}

export interface NumberParseFailure {
  ok: false;
  reason: string;
}

export type NumberParseResult = ParsedNumber | NumberParseFailure;

export interface ParsedIsoTimestamp {
  ok: true;
  iso: string;
  hasTimezone: boolean;
}

export interface TimestampParseFailure {
  ok: false;
  reason: string;
}

export type TimestampParseResult = ParsedIsoTimestamp | TimestampParseFailure;

const CURRENCY_PREFIX = /^(?:R\$|US\$|[$€£¥])\s*/u;
const CURRENCY_SUFFIX = /\s*(?:R\$|US\$|[$€£¥])$/u;

function createLocale(
  id: ResolvedLocaleId,
  decimalSeparator: LocaleSettings['decimalSeparator'],
  thousandsSeparator: LocaleSettings['thousandsSeparator'],
  dateOrder: DateOrder,
  currencySymbols: string[],
): LocaleSettings {
  return {
    id,
    decimalSeparator,
    thousandsSeparator,
    dateOrder,
    currencySymbols,
    confidence: 1,
    rationale: [],
  };
}

export function localePreset(id: ResolvedLocaleId): LocaleSettings {
  switch (id) {
    case 'en-US':
      return createLocale('en-US', '.', ',', 'MDY', ['$', 'US$']);
    case 'pt-BR':
      return createLocale('pt-BR', ',', '.', 'DMY', ['R$']);
    case 'eu':
      return createLocale('eu', ',', '.', 'DMY', ['€', '£']);
    case 'iso':
      return createLocale('iso', '.', ',', 'YMD', []);
  }
}

export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  const isLeap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    isLeap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  const maxDay = daysInMonth[month - 1] ?? 0;
  return day <= maxDay;
}

function formatIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseIsoDate(raw: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidCalendarDate(year, month, day)) {
    return null;
  }
  return formatIsoDate(year, month, day);
}

export function parseLocalizedDate(raw: string, dateOrder: DateOrder): string | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const iso = parseIsoDate(trimmed);
  if (iso !== null) {
    return iso;
  }

  if (dateOrder === 'YMD') {
    const ymd = /^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/.exec(trimmed);
    if (!ymd) {
      return null;
    }
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    return isValidCalendarDate(year, month, day) ? formatIsoDate(year, month, day) : null;
  }

  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(trimmed);
  if (!match) {
    return null;
  }
  const first = Number(match[1]);
  const second = Number(match[2]);
  const year = Number(match[3]);
  const month = dateOrder === 'MDY' ? first : second;
  const day = dateOrder === 'MDY' ? second : first;
  return isValidCalendarDate(year, month, day)
    ? formatIsoDate(year, month, day)
    : null;
}

export function parseIsoTimestamp(raw: string): TimestampParseResult {
  const trimmed = raw.trim();
  const match =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(
      trimmed,
    );

  if (!match) {
    return { ok: false, reason: 'Not an ISO 8601 timestamp.' };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);
  const fraction = match[7];
  const timezone = match[8];

  if (!isValidCalendarDate(year, month, day)) {
    return { ok: false, reason: 'Invalid calendar date in timestamp.' };
  }
  if (hour > 23 || minute > 59 || second > 59) {
    return { ok: false, reason: 'Invalid time component in timestamp.' };
  }

  let normalizedTimezone = '';
  if (timezone !== undefined) {
    if (timezone === 'Z') {
      normalizedTimezone = 'Z';
    } else {
      const offset = /^([+-])(\d{2}):?(\d{2})$/.exec(timezone);
      if (!offset) {
        return { ok: false, reason: 'Invalid timezone offset in timestamp.' };
      }
      const offsetHour = Number(offset[2]);
      const offsetMinute = Number(offset[3]);
      if (offsetHour > 14 || offsetMinute > 59 || (offsetHour === 14 && offsetMinute !== 0)) {
        return { ok: false, reason: 'Timezone offset is outside the ISO 8601 range.' };
      }
      normalizedTimezone = `${offset[1]}${offset[2]}:${offset[3]}`;
    }
  }

  const secondsPart = match[6] === undefined ? '' : `:${match[6]}`;
  const fractionPart = fraction === undefined ? '' : `.${fraction}`;
  const iso = `${formatIsoDate(year, month, day)}T${match[4]}:${match[5]}${secondsPart}${fractionPart}${normalizedTimezone}`;
  return { ok: true, iso, hasTimezone: timezone !== undefined };
}

export function stripCurrency(raw: string): { value: string; negative: boolean } {
  let value = raw.trim();
  let negative = false;

  if (value.startsWith('-')) {
    negative = true;
    value = value.slice(1).trim();
  } else if (value.startsWith('+')) {
    value = value.slice(1).trim();
  }

  value = value.replace(CURRENCY_PREFIX, '').trim();

  if (value.startsWith('-')) {
    negative = true;
    value = value.slice(1).trim();
  } else if (value.startsWith('+')) {
    value = value.slice(1).trim();
  }

  value = value.replace(CURRENCY_SUFFIX, '').trim();
  return { value, negative };
}

export function hasLeadingZero(raw: string): boolean {
  const { value } = stripCurrency(raw);
  const compact = value.replace(/[\s\u00A0']/g, '');
  return /^0\d/.test(compact);
}

export function parseLocalizedNumber(
  raw: string,
  locale: LocaleSettings,
  options: { allowScientific?: boolean } = {},
): NumberParseResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, reason: 'Empty value.' };
  }

  const { value: withoutCurrency, negative } = stripCurrency(trimmed);
  if (withoutCurrency.length === 0) {
    return { ok: false, reason: 'Missing digits.' };
  }

  if (options.allowScientific === true) {
    const scientific = /^([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+))[eE]([+-]?\d+)$/.exec(
      withoutCurrency,
    );
    if (scientific) {
      const rawMantissa = scientific[1];
      const exponent = scientific[2];
      if (rawMantissa === undefined || exponent === undefined) {
        return { ok: false, reason: 'Malformed scientific notation.' };
      }
      const mantissa = rawMantissa.replace(',', '.');
      const sign = negative || mantissa.startsWith('-') ? '-' : '';
      const unsignedMantissa = mantissa.replace(/^[+-]/, '');
      const canonical = `${sign}${unsignedMantissa}e${Number(exponent)}`;
      const value = Number(canonical);
      if (!Number.isFinite(value)) {
        return { ok: false, reason: 'Number is outside the finite double range.' };
      }
      return {
        ok: true,
        canonical,
        value,
        integerDigits: 0,
        scale: 0,
        precision: 0,
        isInteger: false,
        isScientific: true,
      };
    }
  }

  let normalized = withoutCurrency.replace(/[\s\u00A0']/g, '');
  if (locale.decimalSeparator === '.') {
    if (!/^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)$/.test(normalized)) {
      return { ok: false, reason: 'Invalid US-style number format.' };
    }
    normalized = normalized.replace(/,/g, '');
  } else {
    if (!/^[+-]?(?:(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?|,\d+)$/.test(normalized)) {
      return { ok: false, reason: 'Invalid European-style number format.' };
    }
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  }

  const signed = negative && !normalized.startsWith('-') ? `-${normalized}` : normalized;
  const sign = signed.startsWith('-') ? '-' : '';
  const unsigned = signed.replace(/^[+-]/, '');
  const [integerRaw = '0', fractionRaw = ''] = unsigned.split('.');
  const integerPart = integerRaw.replace(/^0+(?=\d)/, '') || '0';
  const canonicalUnsigned = fractionRaw.length > 0 ? `${integerPart}.${fractionRaw}` : integerPart;
  const canonical = `${sign}${canonicalUnsigned}`;
  const integerDigits = integerPart === '0' ? 0 : integerPart.length;
  const scale = fractionRaw.length;
  const precision = Math.max(1, integerDigits + scale);
  const value = Number(canonical);

  return {
    ok: true,
    canonical,
    value,
    integerDigits,
    scale,
    precision,
    isInteger: scale === 0,
    isScientific: false,
  };
}

export function parseLocalizedNumberString(
  raw: string,
  locale: LocaleSettings,
  allowScientific = false,
): string | null {
  const parsed = parseLocalizedNumber(raw, locale, { allowScientific });
  return parsed.ok ? parsed.canonical : null;
}

export function detectLocale(text: string): LocaleSettings {
  const sample = text.slice(0, 200_000);
  const rationale: string[] = [];

  const withoutBrazilianCurrency = sample.replace(/R\$/g, '');
  const hasReal = /R\$/.test(sample);
  const hasEuro = /€/.test(sample);
  const hasPound = /£/.test(sample);
  const hasDollar = /\$/.test(withoutBrazilianCurrency);

  const dmyTokens = sample.match(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{4}\b/g) ?? [];
  let dmySignals = 0;
  let mdySignals = 0;
  for (const token of dmyTokens) {
    const parts = token.split(/[/.-]/);
    const first = Number(parts[0]);
    const second = Number(parts[1]);
    if (first > 12 && second <= 12) {
      dmySignals += 1;
    } else if (second > 12 && first <= 12) {
      mdySignals += 1;
    }
  }

  const isoDateMatches =
    sample.match(/\b\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?\b/g) ??
    [];
  const isoSignals = isoDateMatches.length;

  const decimalCommaMatches =
    sample.match(/(?:^|[^\d])\d{1,3}(?:\.\d{3})*,\d+(?!\d)/g) ?? [];
  const decimalDotMatches =
    sample.match(/(?:^|[^\d])\d{1,3}(?:,\d{3})*\.\d+(?!\d)/g) ?? [];
  const decimalCommaSignals = decimalCommaMatches.length;
  const decimalDotSignals = decimalDotMatches.length;

  const semicolonLines = sample
    .split(/\r?\n/)
    .filter((line) => line.includes(';')).length;
  const commaLines = sample
    .split(/\r?\n/)
    .filter((line) => line.includes(',')).length;

  const portugueseBooleanSignals =
    sample.match(/\b(?:sim|não|nao|verdadeiro|falso)\b/giu)?.length ?? 0;
  const englishBooleanSignals =
    sample.match(/\b(?:true|false|yes|no)\b/giu)?.length ?? 0;

  const ptBrScore =
    (hasReal ? 4 : 0) +
    (portugueseBooleanSignals > 0 ? 2 : 0) +
    (decimalCommaSignals > 0 ? 1 : 0) +
    (dmySignals > 0 ? 1 : 0) +
    (semicolonLines > 0 && commaLines === 0 ? 1 : 0);
  const euScore =
    (hasEuro ? 4 : 0) +
    (hasPound ? 2 : 0) +
    (decimalCommaSignals > 0 ? 1 : 0) +
    (dmySignals > 0 ? 1 : 0) +
    (semicolonLines > 0 && commaLines === 0 ? 1 : 0);
  const enUsScore =
    (hasDollar ? 3 : 0) +
    (englishBooleanSignals > 0 ? 1 : 0) +
    (decimalDotSignals > 0 ? 2 : 0) +
    (mdySignals > 0 ? 2 : 0);
  const isoScore =
    (isoSignals > 0 ? 2 : 0) +
    (isoSignals > 0 && dmySignals === 0 && mdySignals === 0 ? 1 : 0);

  if (hasReal) {
    rationale.push('Detected Brazilian real currency symbol (R$).');
  }
  if (hasEuro || hasPound) {
    rationale.push('Detected European currency symbol.');
  }
  if (hasDollar) {
    rationale.push('Detected dollar currency symbol.');
  }
  if (dmySignals > 0) {
    rationale.push('Detected day-first dates (DD/MM/YYYY).');
  }
  if (mdySignals > 0) {
    rationale.push('Detected month-first dates (MM/DD/YYYY).');
  }
  if (decimalCommaSignals > 0) {
    rationale.push('Detected decimal comma numbers.');
  }
  if (decimalDotSignals > 0) {
    rationale.push('Detected decimal point numbers.');
  }
  if (isoSignals > 0) {
    rationale.push('Detected ISO 8601 date or timestamp values.');
  }
  if (portugueseBooleanSignals > 0) {
    rationale.push('Detected Portuguese boolean tokens.');
  }

  let id: ResolvedLocaleId = 'en-US';
  const highest = Math.max(ptBrScore, euScore, enUsScore, isoScore);
  if (highest === 0) {
    rationale.push('No strong locale signals found; defaulted to en-US.');
  } else if (ptBrScore === highest && (hasReal || portugueseBooleanSignals > 0 || (hasEuro === false && euScore < ptBrScore))) {
    id = 'pt-BR';
  } else if (euScore === highest && (hasEuro || hasPound || decimalCommaSignals > 0 || dmySignals > 0)) {
    id = 'eu';
  } else if (enUsScore === highest) {
    id = 'en-US';
  } else if (isoScore === highest) {
    id = 'iso';
  } else if (hasReal) {
    id = 'pt-BR';
  } else if (decimalCommaSignals > 0 || dmySignals > 0) {
    id = 'eu';
  }

  const preset = localePreset(id);
  const totalSignals =
    ptBrScore + euScore + enUsScore + isoScore + englishBooleanSignals;
  const confidence =
    totalSignals === 0
      ? 0.4
      : Math.min(0.99, Number((0.55 + (highest / totalSignals) * 0.4).toFixed(2)));

  return {
    ...preset,
    confidence,
    rationale,
  };
}

export function resolveLocale(locale: LocaleId | undefined, text: string): LocaleSettings {
  if (locale === undefined || locale === 'auto') {
    return detectLocale(text);
  }
  const preset = localePreset(locale);
  return {
    ...preset,
    confidence: 1,
    rationale: [`Manual locale preset: ${locale}.`],
  };
}
