import {
  isSqlReservedKeyword,
  sanitizeColumnIdentifier,
  toCamelCase,
} from '../core/identifiers';
import type {
  ColumnProfile,
  ColumnTypeInfo,
  ColumnTypeKind,
} from '../core/types';

export interface ColumnOverride {
  sqlName?: string;
  typeKind?: ColumnTypeKind;
  nullable?: boolean;
  primaryKey?: boolean;
  unique?: boolean;
}

export type ColumnOverrideMap = Readonly<
  Record<number, ColumnOverride | undefined>
>;

export const COLUMN_TYPE_OPTIONS: readonly ColumnTypeKind[] = [
  'boolean',
  'uuid',
  'integer',
  'bigint',
  'numeric',
  'double',
  'date',
  'timestamptz',
  'email',
  'url',
  'jsonb',
  'enum',
  'varchar',
  'text',
];

export function buildTypeForOverride(
  kind: ColumnTypeKind,
  original: ColumnTypeInfo,
  observedMaxLength: number | null,
): ColumnTypeInfo {
  if (kind === original.kind) {
    return original;
  }

  switch (kind) {
    case 'numeric':
      return { kind, confidence: 1, precision: 18, scale: 0 };
    case 'varchar': {
      const inferredLength =
        original.kind === 'varchar' && original.maxLength !== undefined
          ? original.maxLength
          : observedMaxLength;
      const maxLength =
        inferredLength !== null && inferredLength > 0
          ? Math.min(inferredLength, 10_000)
          : 255;
      return { kind, confidence: 1, maxLength };
    }
    case 'enum':
      return original.kind === 'enum'
        ? original
        : { kind, confidence: 1, enumValues: [] };
    default:
      return { kind, confidence: 1 };
  }
}

export function applyColumnOverrides(
  columns: readonly ColumnProfile[],
  overrides: ColumnOverrideMap,
): ColumnProfile[] {
  const usedSqlNames = new Set<string>();
  const usedTsNames = new Set<string>();

  return columns.map((column) => {
    const override = overrides[column.index];
    const requestedSqlName =
      override?.sqlName !== undefined ? override.sqlName : column.sqlName;
    const baseSqlName = sanitizeColumnIdentifier(requestedSqlName, column.index + 1);

    let sqlName = baseSqlName;
    let sqlCounter = 2;
    while (usedSqlNames.has(sqlName)) {
      sqlName = `${baseSqlName}_${sqlCounter}`;
      sqlCounter += 1;
    }
    usedSqlNames.add(sqlName);

    const baseTsName = toCamelCase(sqlName);
    let tsName = baseTsName;
    let tsCounter = 2;
    while (usedTsNames.has(tsName)) {
      tsName = `${baseTsName}${tsCounter}`;
      tsCounter += 1;
    }
    usedTsNames.add(tsName);

    const typeKind = override?.typeKind ?? column.type.kind;
    const type =
      typeKind === column.type.kind
        ? column.type
        : buildTypeForOverride(typeKind, column.type, column.maxLength);

    const primaryKey = override?.primaryKey ?? column.primaryKey;
    const nullable = primaryKey ? false : (override?.nullable ?? column.nullable);
    const unique = override?.unique ?? column.unique;

    return {
      ...column,
      sqlName,
      tsName,
      reservedKeyword: isSqlReservedKeyword(sqlName),
      type,
      nullable,
      primaryKey,
      unique,
    };
  });
}

export function updateColumnOverride(
  overrides: ColumnOverrideMap,
  columnIndex: number,
  patch: Partial<ColumnOverride>,
): Record<number, ColumnOverride | undefined> {
  return {
    ...overrides,
    [columnIndex]: {
      ...(overrides[columnIndex] ?? {}),
      ...patch,
    },
  };
}
