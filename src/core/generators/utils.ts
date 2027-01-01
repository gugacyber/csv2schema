import type { ColumnProfile, ColumnTypeInfo } from '../types';

export function isColumnNullable(column: ColumnProfile): boolean {
  return column.nullable && !column.primaryKey;
}

export function quoteSqlString(value: string): string {
  const withoutNullBytes = value.replace(/\u0000/g, '');
  return `'${withoutNullBytes.replace(/'/g, "''")}'`;
}

export function jsStringLiteral(value: string): string {
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t')
    .replace(/\u0000/g, '');
  return `'${escaped}'`;
}

export function sanitizeCommentText(value: string): string {
  return value
    .replace(/\r?\n/g, ' ')
    .replace(/\*\//g, '* /')
    .replace(/\u0000/g, '');
}

export function baseSqlType(type: ColumnTypeInfo): string {
  switch (type.kind) {
    case 'boolean':
      return 'boolean';
    case 'uuid':
      return 'uuid';
    case 'integer':
      return 'integer';
    case 'bigint':
      return 'bigint';
    case 'numeric':
      return `numeric(${type.precision ?? 18},${type.scale ?? 0})`;
    case 'double':
      return 'double precision';
    case 'date':
      return 'date';
    case 'timestamptz':
      return 'timestamptz';
    case 'email':
    case 'url':
      return 'text';
    case 'jsonb':
      return 'jsonb';
    case 'enum':
      return 'text';
    case 'varchar':
      return `varchar(${type.maxLength ?? 255})`;
    case 'text':
      return 'text';
  }
}

export function describeColumnType(type: ColumnTypeInfo): string {
  switch (type.kind) {
    case 'numeric':
      return `numeric(${type.precision ?? 18},${type.scale ?? 0})`;
    case 'varchar':
      return `varchar(${type.maxLength ?? 255})`;
    default:
      return type.kind;
  }
}
