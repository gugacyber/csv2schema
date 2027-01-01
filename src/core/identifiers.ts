export type TsIdentifierStyle = 'camelCase' | 'snake_case';

export interface HeaderNormalizationOptions {
  tsStyle?: TsIdentifierStyle;
}

export interface HeaderMapping {
  index: number;
  originalHeader: string;
  sqlName: string;
  tsName: string;
  wasReserved: boolean;
  wasDuplicate: boolean;
  wasEmpty: boolean;
  wasUnsafeKey: boolean;
}

const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
]);

const SQL_RESERVED_KEYWORD_LIST: readonly string[] = [
  'all',
  'alter',
  'analyse',
  'analyze',
  'and',
  'any',
  'array',
  'as',
  'asc',
  'asymmetric',
  'authorization',
  'between',
  'binary',
  'both',
  'case',
  'cast',
  'check',
  'collate',
  'collation',
  'column',
  'concurrently',
  'constraint',
  'create',
  'cross',
  'current_catalog',
  'current_date',
  'current_role',
  'current_schema',
  'current_time',
  'current_timestamp',
  'current_user',
  'default',
  'deferrable',
  'desc',
  'distinct',
  'do',
  'else',
  'end',
  'except',
  'false',
  'fetch',
  'for',
  'foreign',
  'freeze',
  'from',
  'full',
  'grant',
  'group',
  'having',
  'ilike',
  'in',
  'initially',
  'inner',
  'insert',
  'intersect',
  'into',
  'is',
  'isnull',
  'join',
  'lateral',
  'leading',
  'left',
  'like',
  'limit',
  'localtime',
  'localtimestamp',
  'natural',
  'not',
  'notnull',
  'null',
  'offset',
  'on',
  'only',
  'or',
  'order',
  'outer',
  'overlaps',
  'placing',
  'primary',
  'references',
  'returning',
  'right',
  'select',
  'session_user',
  'similar',
  'some',
  'symmetric',
  'table',
  'tablesample',
  'then',
  'to',
  'trailing',
  'true',
  'union',
  'unique',
  'user',
  'using',
  'variadic',
  'verbose',
  'when',
  'where',
  'window',
  'with',
];

export const SQL_RESERVED_KEYWORDS: ReadonlySet<string> = new Set(
  SQL_RESERVED_KEYWORD_LIST,
);

const DIACRITIC_REPLACEMENTS: Readonly<Record<string, string>> = {
  ß: 'ss',
  æ: 'ae',
  Æ: 'AE',
  œ: 'oe',
  Œ: 'OE',
  ø: 'o',
  Ø: 'O',
  ł: 'l',
  Ł: 'L',
  đ: 'd',
  Đ: 'D',
  ð: 'd',
  Ð: 'D',
  þ: 'th',
  Þ: 'TH',
};

export function stripDiacritics(value: string): string {
  let replaced = '';
  for (const character of value) {
    replaced += DIACRITIC_REPLACEMENTS[character] ?? character;
  }
  return replaced.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
}

function toSnakeBase(value: string): string {
  return stripDiacritics(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
}

export function isSqlReservedKeyword(identifier: string): boolean {
  return SQL_RESERVED_KEYWORDS.has(identifier.toLowerCase());
}

export function sanitizeColumnIdentifier(value: string, index = 1): string {
  const trimmed = value.trim();
  const rawLower = trimmed.toLowerCase();
  const base = toSnakeBase(trimmed);
  let candidate = base.length > 0 ? base : `column_${index}`;

  if (/^\d/.test(candidate)) {
    candidate = `column_${candidate}`;
  }

  if (FORBIDDEN_KEYS.has(rawLower) || FORBIDDEN_KEYS.has(candidate)) {
    candidate = `${candidate}_field`;
  }

  return candidate;
}

export function normalizeTableIdentifier(value: string, fallback = 'csv_import'): string {
  const base = toSnakeBase(value);
  if (base.length === 0) {
    return fallback;
  }
  let candidate = /^\d/.test(base) ? `t_${base}` : base;
  if (FORBIDDEN_KEYS.has(candidate)) {
    candidate = `${candidate}_table`;
  }
  return candidate;
}

export function toCamelCase(value: string): string {
  const parts = value.split('_').filter((part) => part.length > 0);
  if (parts.length === 0) {
    return 'field';
  }
  const first = parts[0] ?? '';
  const rest = parts.slice(1).map((part) => {
    const head = part.charAt(0).toUpperCase();
    return `${head}${part.slice(1)}`;
  });
  const combined = `${first.toLowerCase()}${rest.join('')}`;
  return /^\d/.test(combined) ? `field${combined}` : combined;
}

export function toPascalCase(value: string): string {
  const camel = toCamelCase(value);
  if (camel.length === 0) {
    return 'GeneratedType';
  }
  return `${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
}

export function quoteSqlIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

export function normalizeHeaders(
  rawHeaders: readonly string[],
  options: HeaderNormalizationOptions = {},
): HeaderMapping[] {
  const tsStyle: TsIdentifierStyle = options.tsStyle ?? 'camelCase';
  const usedSql = new Set<string>();
  const usedTs = new Set<string>();
  const mappings: HeaderMapping[] = [];

  for (let index = 0; index < rawHeaders.length; index += 1) {
    const originalHeader = rawHeaders[index] ?? '';
    const trimmed = originalHeader.trim();
    const wasEmpty = trimmed.length === 0;
    const rawLower = trimmed.toLowerCase();
    const base = sanitizeColumnIdentifier(trimmed, index + 1);
    const wasUnsafeKey =
      FORBIDDEN_KEYS.has(rawLower) || FORBIDDEN_KEYS.has(toSnakeBase(trimmed));

    let sqlName = base;
    let duplicateCounter = 2;
    let wasDuplicate = false;
    while (usedSql.has(sqlName)) {
      wasDuplicate = true;
      sqlName = `${base}_${duplicateCounter}`;
      duplicateCounter += 1;
    }
    usedSql.add(sqlName);

    const tsBase = tsStyle === 'snake_case' ? sqlName : toCamelCase(sqlName);
    let tsName = tsBase;
    let tsCounter = 2;
    while (usedTs.has(tsName)) {
      tsName =
        tsStyle === 'snake_case' ? `${tsBase}_${tsCounter}` : `${tsBase}${tsCounter}`;
      tsCounter += 1;
    }
    usedTs.add(tsName);

    mappings.push({
      index,
      originalHeader,
      sqlName,
      tsName,
      wasReserved: isSqlReservedKeyword(sqlName),
      wasDuplicate,
      wasEmpty,
      wasUnsafeKey,
    });
  }

  return mappings;
}
