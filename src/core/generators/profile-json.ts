import { z } from 'zod';
import { normalizeTableIdentifier } from '../identifiers';
import type {
  ColumnTypeInfo,
  ProfileJsonOptions,
  ProfilingResult,
} from '../types';

const profileJsonOptionsSchema = z.object({
  tableName: z.string().trim().min(1).optional(),
  schemaName: z.string().trim().min(1).optional(),
});

function serializeType(type: ColumnTypeInfo): Record<string, unknown> {
  return {
    kind: type.kind,
    confidence: type.confidence,
    ...(type.precision !== undefined ? { precision: type.precision } : {}),
    ...(type.scale !== undefined ? { scale: type.scale } : {}),
    ...(type.maxLength !== undefined ? { maxLength: type.maxLength } : {}),
    ...(type.enumValues !== undefined ? { enumValues: [...type.enumValues] } : {}),
  };
}

export function generateProfileJson(
  result: ProfilingResult,
  options: ProfileJsonOptions = {},
): string {
  const validated = profileJsonOptionsSchema.safeParse(options);
  if (!validated.success) {
    const details = validated.error.issues.map((issue) => issue.message).join('; ');
    throw new Error(`Invalid profile JSON options: ${details}`);
  }

  const document = {
    generator: 'csv2schema',
    version: '0.1.0',
    tableName:
      validated.data.tableName !== undefined
        ? normalizeTableIdentifier(validated.data.tableName, 'csv_import')
        : null,
    schemaName:
      validated.data.schemaName !== undefined
        ? normalizeTableIdentifier(validated.data.schemaName, 'public')
        : null,
    totalRows: result.totalRows,
    sampleLimit: result.sampleLimit,
    locale: {
      id: result.locale.id,
      decimalSeparator: result.locale.decimalSeparator,
      thousandsSeparator: result.locale.thousandsSeparator,
      dateOrder: result.locale.dateOrder,
      confidence: result.locale.confidence,
      rationale: [...result.locale.rationale],
    },
    columns: result.columns.map((column) => ({
      index: column.index,
      originalHeader: column.originalHeader,
      sqlName: column.sqlName,
      tsName: column.tsName,
      reservedKeyword: column.reservedKeyword,
      type: serializeType(column.type),
      nullable: column.nullable,
      primaryKey: column.primaryKey,
      unique: column.unique,
      diagnostics: {
        totalRows: column.totalRows,
        nonNullCount: column.nonNullCount,
        nullCount: column.nullCount,
        nullPercent: column.nullPercent,
        distinctCount: column.distinctCount,
        min: column.min,
        max: column.max,
        minLength: column.minLength,
        maxLength: column.maxLength,
        anomalyCount: column.anomalyCount,
        anomalies: column.anomalies.map((anomaly) => ({
          rowNumber: anomaly.rowNumber,
          value: anomaly.value,
          reason: anomaly.reason,
        })),
        usedSample: column.usedSample,
        sampledRows: column.sampledRows,
      },
    })),
  };

  return `${JSON.stringify(document, null, 2)}\n`;
}
