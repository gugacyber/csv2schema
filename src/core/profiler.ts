import { normalizeHeaders, type HeaderMapping } from './identifiers';
import {
  inferColumnType,
  valueMatchesType,
  type Observation,
} from './infer';
import { parseLocalizedNumber, parseIsoTimestamp, parseLocalizedDate, resolveLocale } from './locale';
import { DEFAULT_NULL_TOKENS } from './parser';
import type {
  ColumnAnomaly,
  ColumnProfile,
  ColumnTypeInfo,
  LocaleSettings,
  ParsedCsv,
  ProfileOptions,
  ProfilingResult,
} from './types';

const DEFAULT_SAMPLE_LIMIT = 1000;
const DEFAULT_MAX_ANOMALIES = 25;
const MAX_ANOMALY_VALUE_LENGTH = 200;

function isNullValue(raw: string, tokenSet: ReadonlySet<string>): boolean {
  const trimmed = raw.trim();
  return trimmed.length === 0 || tokenSet.has(raw) || tokenSet.has(trimmed);
}

function truncateForAnomaly(value: string): string {
  if (value.length <= MAX_ANOMALY_VALUE_LENGTH) {
    return value;
  }
  return `${value.slice(0, MAX_ANOMALY_VALUE_LENGTH - 3)}...`;
}

function compareKeys(left: string | number, right: string | number): number {
  if (typeof left === 'number' && typeof right === 'number') {
    return left - right;
  }
  const leftString = String(left);
  const rightString = String(right);
  if (leftString < rightString) {
    return -1;
  }
  if (leftString > rightString) {
    return 1;
  }
  return 0;
}

interface ComparableValue {
  key: string | number;
  display: string;
}

function toComparableValue(
  raw: string,
  type: ColumnTypeInfo,
  locale: LocaleSettings,
): ComparableValue | null {
  switch (type.kind) {
    case 'integer':
    case 'bigint':
    case 'numeric':
    case 'double': {
      const parsed = parseLocalizedNumber(raw, locale, {
        allowScientific: type.kind === 'double',
      });
      if (!parsed.ok) {
        return null;
      }
      return { key: parsed.value, display: parsed.canonical };
    }
    case 'date': {
      const iso = parseLocalizedDate(raw, locale.dateOrder);
      return iso === null ? null : { key: iso, display: iso };
    }
    case 'timestamptz': {
      const parsed = parseIsoTimestamp(raw);
      return parsed.ok ? { key: parsed.iso, display: parsed.iso } : null;
    }
    case 'boolean': {
      const normalized = raw.trim().toLowerCase();
      const truthy =
        normalized === 'true' ||
        normalized === 'yes' ||
        normalized === 'sim' ||
        normalized === 'verdadeiro' ||
        normalized === '1';
      return {
        key: truthy ? 1 : 0,
        display: truthy ? 'true' : 'false',
      };
    }
    default:
      return { key: raw, display: raw };
  }
}

function profileColumn(
  index: number,
  header: string,
  mapping: HeaderMapping | undefined,
  parsed: ParsedCsv,
  sampleLimit: number | null,
  tokenSet: ReadonlySet<string>,
  locale: LocaleSettings,
  options: ProfileOptions,
): ColumnProfile {
  const sqlName = mapping?.sqlName ?? `column_${index + 1}`;
  const tsName = mapping?.tsName ?? `column${index + 1}`;

  const totalRows = parsed.rows.length;
  const sampledRowCount =
    sampleLimit === null ? totalRows : Math.min(totalRows, sampleLimit);
  const usedSample = sampleLimit !== null && totalRows > sampleLimit;
  const sampleObservations: Observation[] = [];

  let nonNullCount = 0;
  let nullCount = 0;
  let minLength: number | null = null;
  let maxLength: number | null = null;
  const distinctValues = new Set<string>();

  for (let rowIndex = 0; rowIndex < totalRows; rowIndex += 1) {
    const row = parsed.rows[rowIndex];
    if (row === undefined) {
      continue;
    }
    const raw = row.values[index] ?? '';
    if (isNullValue(raw, tokenSet)) {
      nullCount += 1;
      continue;
    }
    nonNullCount += 1;
    distinctValues.add(raw);
    if (minLength === null || raw.length < minLength) {
      minLength = raw.length;
    }
    if (maxLength === null || raw.length > maxLength) {
      maxLength = raw.length;
    }
    if (rowIndex < sampledRowCount) {
      sampleObservations.push({ value: raw, rowNumber: row.rowNumber });
    }
  }

  const type = inferColumnType(sampleObservations, {
    locale,
    enumMaxDistinct: options.enumMaxDistinct,
    enumMaxRatio: options.enumMaxRatio,
    coverageThreshold: options.coverageThreshold,
    varcharMaxLength: options.varcharMaxLength,
  });

  const maxAnomalies = options.maxAnomalies ?? DEFAULT_MAX_ANOMALIES;
  const anomalies: ColumnAnomaly[] = [];
  let anomalyCount = 0;
  let min: string | null = null;
  let max: string | null = null;
  let minKey: string | number | null = null;
  let maxKey: string | number | null = null;

  for (const row of parsed.rows) {
    const raw = row.values[index] ?? '';
    if (isNullValue(raw, tokenSet)) {
      continue;
    }
    const match = valueMatchesType(raw, type, locale);
    if (!match.matches) {
      anomalyCount += 1;
      if (anomalies.length < maxAnomalies) {
        anomalies.push({
          rowNumber: row.rowNumber,
          value: truncateForAnomaly(raw),
          reason: match.reason ?? 'Value does not match the inferred type.',
        });
      }
      continue;
    }

    const comparable = toComparableValue(raw, type, locale);
    if (comparable !== null) {
      if (minKey === null || compareKeys(comparable.key, minKey) < 0) {
        minKey = comparable.key;
        min = comparable.display;
      }
      if (maxKey === null || compareKeys(comparable.key, maxKey) > 0) {
        maxKey = comparable.key;
        max = comparable.display;
      }
    }
  }

  const nullable = nullCount > 0;
  const nullPercent =
    totalRows === 0 ? 0 : Number(((nullCount / totalRows) * 100).toFixed(2));

  return {
    index,
    originalHeader: header,
    sqlName,
    tsName,
    reservedKeyword: mapping?.wasReserved ?? false,
    type,
    nullable,
    primaryKey: false,
    unique: false,
    totalRows,
    nonNullCount,
    nullCount,
    nullPercent,
    distinctCount: distinctValues.size,
    min,
    max,
    minLength,
    maxLength,
    anomalies,
    anomalyCount,
    usedSample,
    sampledRows: sampledRowCount,
  };
}

export function profileDataset(
  parsed: ParsedCsv,
  options: ProfileOptions = {},
): ProfilingResult {
  const tokenSet = new Set<string>(options.nullTokens ?? DEFAULT_NULL_TOKENS);
  const locale =
    options.locale !== undefined && options.locale !== 'auto'
      ? resolveLocale(options.locale, '')
      : parsed.locale;
  const sampleLimit =
    options.sampleLimit === null
      ? null
      : options.sampleLimit === undefined
        ? DEFAULT_SAMPLE_LIMIT
        : options.sampleLimit;

  const headerMappings = normalizeHeaders(parsed.headers);
  const columns: ColumnProfile[] = parsed.headers.map((header, index) =>
    profileColumn(
      index,
      header,
      headerMappings[index],
      parsed,
      sampleLimit,
      tokenSet,
      locale,
      options,
    ),
  );

  return {
    totalRows: parsed.rows.length,
    columns,
    locale,
    sampleLimit,
  };
}
