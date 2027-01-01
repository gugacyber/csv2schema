import {
  hasLeadingZero,
  parseIsoTimestamp,
  parseLocalizedDate,
  parseLocalizedNumber,
} from './locale';
import type { ColumnTypeInfo, ColumnTypeKind, LocaleSettings } from './types';

export interface Observation {
  value: string;
  rowNumber: number;
}

export interface InferOptions {
  locale: LocaleSettings;
  enumMaxDistinct?: number;
  enumMaxRatio?: number;
  coverageThreshold?: number;
  varcharMaxLength?: number;
}

export interface ValueMatch {
  matches: boolean;
  reason?: string;
}

interface Candidate {
  type: ColumnTypeInfo;
  coverage: number;
  rank: number;
}

const INT32_MIN = -2147483648n;
const INT32_MAX = 2147483647n;
const INT64_MIN = -9223372036854775808n;
const INT64_MAX = 9223372036854775807n;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseBooleanValue(raw: string): boolean | null {
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'true' ||
    normalized === 'yes' ||
    normalized === 'sim' ||
    normalized === 'verdadeiro' ||
    normalized === '1'
  ) {
    return true;
  }
  if (
    normalized === 'false' ||
    normalized === 'no' ||
    normalized === 'não' ||
    normalized === 'nao' ||
    normalized === 'falso' ||
    normalized === '0'
  ) {
    return false;
  }
  return null;
}

export function isUuidValue(raw: string): boolean {
  return UUID_PATTERN.test(raw.trim());
}

export function isEmailValue(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed.length <= 320 && EMAIL_PATTERN.test(trimmed);
}

export function isUrlValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length === 0 || /\s/.test(trimmed) || !/^https?:\/\//i.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isJsonbValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) {
    return false;
  }
  try {
    const parsed: unknown = JSON.parse(trimmed);
    return parsed !== null && typeof parsed === 'object';
  } catch {
    return false;
  }
}

function isIntegerWithinRange(canonical: string, min: bigint, max: bigint): boolean {
  try {
    const value = BigInt(canonical);
    return value >= min && value <= max;
  } catch {
    return false;
  }
}

function classifyNumeric(raw: string, locale: LocaleSettings): {
  isInteger: boolean;
  isInt32: boolean;
  isInt64: boolean;
  precision: number;
  scale: number;
  integerDigits: number;
  isDouble: boolean;
} | null {
  if (hasLeadingZero(raw)) {
    return null;
  }

  const standard = parseLocalizedNumber(raw, locale);
  const scientific = parseLocalizedNumber(raw, locale, { allowScientific: true });

  if (standard.ok && !standard.isScientific) {
    return {
      isInteger: standard.isInteger,
      isInt32:
        standard.isInteger &&
        isIntegerWithinRange(standard.canonical, INT32_MIN, INT32_MAX),
      isInt64:
        standard.isInteger &&
        isIntegerWithinRange(standard.canonical, INT64_MIN, INT64_MAX),
      precision: standard.precision,
      scale: standard.scale,
      integerDigits: standard.integerDigits,
      isDouble: false,
    };
  }

  if (scientific.ok && Number.isFinite(scientific.value)) {
    return {
      isInteger: false,
      isInt32: false,
      isInt64: false,
      precision: 0,
      scale: 0,
      integerDigits: 0,
      isDouble: true,
    };
  }

  return null;
}

function isCleanEnumValue(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 64 &&
    value === value.trim() &&
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

function roundConfidence(value: number): number {
  return Math.min(1, Math.max(0, Number(value.toFixed(2))));
}

function buildCandidates(
  observations: readonly Observation[],
  locale: LocaleSettings,
): Candidate[] {
  const total = observations.length;
  if (total === 0) {
    return [];
  }

  const candidates: Candidate[] = [];
  const pushCandidate = (type: ColumnTypeInfo, matches: number, rank: number): void => {
    const coverage = matches / total;
    candidates.push({
      type: { ...type, confidence: roundConfidence(coverage) },
      coverage,
      rank,
    });
  };

  let booleanMatches = 0;
  let booleanWordMatches = 0;
  let uuidMatches = 0;
  let int32Matches = 0;
  let int64Matches = 0;
  let integerMatches = 0;
  let numericMatches = 0;
  let doubleMatches = 0;
  let dateMatches = 0;
  let timestampMatches = 0;
  let emailMatches = 0;
  let urlMatches = 0;
  let jsonbMatches = 0;

  let maxIntegerDigits = 0;
  let maxScale = 0;

  for (const observation of observations) {
    const value = observation.value;
    const booleanValue = parseBooleanValue(value);
    if (booleanValue !== null) {
      booleanMatches += 1;
      if (value.trim() !== '0' && value.trim() !== '1') {
        booleanWordMatches += 1;
      }
    }
    if (isUuidValue(value)) {
      uuidMatches += 1;
    }
    if (parseLocalizedDate(value, locale.dateOrder) !== null) {
      dateMatches += 1;
    }
    if (parseIsoTimestamp(value).ok) {
      timestampMatches += 1;
    }
    if (isEmailValue(value)) {
      emailMatches += 1;
    }
    if (isUrlValue(value)) {
      urlMatches += 1;
    }
    if (isJsonbValue(value)) {
      jsonbMatches += 1;
    }

    const numeric = classifyNumeric(value, locale);
    if (numeric !== null) {
      if (numeric.isDouble) {
        doubleMatches += 1;
      } else {
        numericMatches += 1;
        if (numeric.isInteger) {
          integerMatches += 1;
        }
        if (numeric.isInt32) {
          int32Matches += 1;
        }
        if (numeric.isInt64) {
          int64Matches += 1;
        }
        if (numeric.integerDigits > maxIntegerDigits) {
          maxIntegerDigits = numeric.integerDigits;
        }
        if (numeric.scale > maxScale) {
          maxScale = numeric.scale;
        }
      }
    }
  }

  if (uuidMatches > 0) {
    pushCandidate(
      { kind: 'uuid', confidence: uuidMatches / total },
      uuidMatches,
      100,
    );
  }

  if (booleanMatches > 0) {
    const numericBooleanOnly =
      booleanMatches === total && booleanWordMatches === 0;
    const confidenceFactor = numericBooleanOnly ? 0.85 : 0.98;
    const coverage = booleanMatches / total;
    candidates.push({
      type: {
        kind: 'boolean',
        confidence: roundConfidence(coverage * confidenceFactor),
      },
      coverage,
      rank: 95,
    });
  }

  if (timestampMatches > 0) {
    pushCandidate(
      { kind: 'timestamptz', confidence: timestampMatches / total },
      timestampMatches,
      92,
    );
  }

  if (dateMatches > 0) {
    pushCandidate(
      { kind: 'date', confidence: dateMatches / total },
      dateMatches,
      90,
    );
  }

  if (emailMatches > 0) {
    pushCandidate(
      { kind: 'email', confidence: emailMatches / total },
      emailMatches,
      88,
    );
  }

  if (urlMatches > 0) {
    pushCandidate(
      { kind: 'url', confidence: urlMatches / total },
      urlMatches,
      86,
    );
  }

  if (jsonbMatches > 0) {
    pushCandidate(
      { kind: 'jsonb', confidence: jsonbMatches / total },
      jsonbMatches,
      84,
    );
  }

  if (int32Matches > 0) {
    pushCandidate(
      { kind: 'integer', confidence: int32Matches / total },
      int32Matches,
      82,
    );
  }

  if (int64Matches > 0) {
    pushCandidate(
      { kind: 'bigint', confidence: int64Matches / total },
      int64Matches,
      80,
    );
  }

  if (numericMatches > 0) {
    const hasFraction = maxScale > 0;
    if (integerMatches === total && !hasFraction) {
      candidates.push({
        type: {
          kind: 'numeric',
          confidence: roundConfidence(1),
          precision: Math.max(1, maxIntegerDigits),
          scale: 0,
        },
        coverage: 1,
        rank: 76,
      });
    } else {
      candidates.push({
        type: {
          kind: 'numeric',
          confidence: roundConfidence(numericMatches / total),
          precision: Math.max(1, maxIntegerDigits + maxScale),
          scale: maxScale,
        },
        coverage: numericMatches / total,
        rank: 77,
      });
    }
  }

  if (doubleMatches > 0) {
    pushCandidate(
      { kind: 'double', confidence: doubleMatches / total },
      doubleMatches,
      74,
    );
  }

  return candidates;
}

function detectEnum(
  observations: readonly Observation[],
  enumMaxDistinct: number,
  enumMaxRatio: number,
): ColumnTypeInfo | null {
  if (observations.length < 2) {
    return null;
  }

  const values: string[] = [];
  const seen = new Set<string>();
  let clean = true;

  for (const observation of observations) {
    if (!isCleanEnumValue(observation.value)) {
      clean = false;
      break;
    }
    if (!seen.has(observation.value)) {
      seen.add(observation.value);
      values.push(observation.value);
    }
  }

  if (!clean) {
    return null;
  }
  if (values.length < 2 || values.length > enumMaxDistinct) {
    return null;
  }
  if (values.length / observations.length > enumMaxRatio) {
    return null;
  }

  return {
    kind: 'enum',
    confidence: 0.8,
    enumValues: values,
  };
}

export function inferColumnType(
  observations: readonly Observation[],
  options: InferOptions,
): ColumnTypeInfo {
  const locale = options.locale;
  if (observations.length === 0) {
    return { kind: 'text', confidence: 0, maxLength: 0 };
  }

  const coverageThreshold = options.coverageThreshold ?? 0.75;
  const enumMaxDistinct = options.enumMaxDistinct ?? 12;
  const enumMaxRatio = options.enumMaxRatio ?? 0.5;
  const varcharMaxLength = options.varcharMaxLength ?? 255;

  const maxLength = observations.reduce(
    (current, observation) => Math.max(current, observation.value.length),
    0,
  );
  const leadingZeroDetected = observations.some((observation) =>
    hasLeadingZero(observation.value),
  );

  const candidates = buildCandidates(observations, locale);
  const eligible = candidates.filter(
    (candidate) => candidate.coverage >= coverageThreshold,
  );

  const numericKinds: ReadonlySet<ColumnTypeKind> = new Set([
    'integer',
    'bigint',
    'numeric',
    'double',
  ]);

  const eligibleCandidates = leadingZeroDetected
    ? eligible.filter((candidate) => !numericKinds.has(candidate.type.kind))
    : eligible;

  eligibleCandidates.sort((left, right) => {
    if (right.coverage !== left.coverage) {
      return right.coverage - left.coverage;
    }
    return right.rank - left.rank;
  });

  const selected = eligibleCandidates[0];
  if (selected !== undefined) {
    return selected.type;
  }

  if (leadingZeroDetected) {
    return {
      kind: 'text',
      confidence: 0.95,
      maxLength,
    };
  }

  const enumType = detectEnum(observations, enumMaxDistinct, enumMaxRatio);
  if (enumType !== null) {
    return enumType;
  }

  if (maxLength <= varcharMaxLength) {
    return {
      kind: 'varchar',
      confidence: 0.75,
      maxLength,
    };
  }

  return {
    kind: 'text',
    confidence: 0.8,
    maxLength,
  };
}

export function valueMatchesType(
  raw: string,
  type: ColumnTypeInfo,
  locale: LocaleSettings,
): ValueMatch {
  switch (type.kind) {
    case 'boolean':
      return parseBooleanValue(raw) !== null
        ? { matches: true }
        : { matches: false, reason: 'Not a recognized boolean token.' };
    case 'uuid':
      return isUuidValue(raw)
        ? { matches: true }
        : { matches: false, reason: 'Not a valid UUID.' };
    case 'email':
      return isEmailValue(raw)
        ? { matches: true }
        : { matches: false, reason: 'Not a valid email address.' };
    case 'url':
      return isUrlValue(raw)
        ? { matches: true }
        : { matches: false, reason: 'Not a valid HTTP(S) URL.' };
    case 'jsonb':
      return isJsonbValue(raw)
        ? { matches: true }
        : { matches: false, reason: 'Not a valid JSON object or array.' };
    case 'date':
      return parseLocalizedDate(raw, locale.dateOrder) !== null
        ? { matches: true }
        : { matches: false, reason: 'Not a valid calendar date for the selected locale.' };
    case 'timestamptz': {
      const result = parseIsoTimestamp(raw);
      return result.ok
        ? { matches: true }
        : { matches: false, reason: result.reason };
    }
    case 'integer':
    case 'bigint':
    case 'numeric':
    case 'double': {
      if (hasLeadingZero(raw)) {
        return {
          matches: false,
          reason: 'Leading zeros are preserved as text instead of numeric values.',
        };
      }
      if (type.kind === 'integer') {
        const parsed = parseLocalizedNumber(raw, locale);
        if (!parsed.ok || !parsed.isInteger) {
          return { matches: false, reason: 'Not a base-10 integer.' };
        }
        if (!isIntegerWithinRange(parsed.canonical, INT32_MIN, INT32_MAX)) {
          return { matches: false, reason: 'Outside the signed 32-bit integer range.' };
        }
        return { matches: true };
      }
      if (type.kind === 'bigint') {
        const parsed = parseLocalizedNumber(raw, locale);
        if (!parsed.ok || !parsed.isInteger) {
          return { matches: false, reason: 'Not a base-10 integer.' };
        }
        if (!isIntegerWithinRange(parsed.canonical, INT64_MIN, INT64_MAX)) {
          return { matches: false, reason: 'Outside the signed 64-bit integer range.' };
        }
        return { matches: true };
      }
      if (type.kind === 'numeric') {
        const parsed = parseLocalizedNumber(raw, locale);
        if (!parsed.ok || parsed.isScientific) {
          return { matches: false, reason: 'Not a fixed-point decimal number.' };
        }
        if (
          type.scale !== undefined &&
          parsed.scale > type.scale &&
          !(parsed.scale === 0 && type.scale === 0)
        ) {
          return {
            matches: false,
            reason: `Exceeds the inferred numeric(${type.precision ?? parsed.precision},${type.scale}) scale.`,
          };
        }
        if (
          type.precision !== undefined &&
          type.scale !== undefined &&
          parsed.integerDigits > type.precision - type.scale
        ) {
          return {
            matches: false,
            reason: `Exceeds the inferred numeric(${type.precision},${type.scale}) precision.`,
          };
        }
        return { matches: true };
      }
      const parsed = parseLocalizedNumber(raw, locale, { allowScientific: true });
      if (!parsed.ok || !Number.isFinite(parsed.value)) {
        return { matches: false, reason: 'Not a finite floating-point number.' };
      }
      return { matches: true };
    }
    case 'enum': {
      const allowed = type.enumValues ?? [];
      return allowed.includes(raw)
        ? { matches: true }
        : { matches: false, reason: 'Value is not in the inferred enum set.' };
    }
    case 'varchar': {
      if (type.maxLength !== undefined && raw.length > type.maxLength) {
        return {
          matches: false,
          reason: `Value exceeds the inferred varchar(${type.maxLength}) length.`,
        };
      }
      return { matches: true };
    }
    case 'text':
      return { matches: true };
  }
}
