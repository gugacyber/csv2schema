export type Delimiter = ',' | ';' | '\t' | '|';

export type Encoding = 'utf-8' | 'windows-1252';

export type LocaleId = 'auto' | 'en-US' | 'pt-BR' | 'eu' | 'iso';

export type ResolvedLocaleId = Exclude<LocaleId, 'auto'>;

export type DateOrder = 'MDY' | 'DMY' | 'YMD';

export type DecimalSeparator = '.' | ',';

export type ThousandsSeparator = ',' | '.' | ' ' | "'";

export interface LocaleSettings {
  id: ResolvedLocaleId;
  decimalSeparator: DecimalSeparator;
  thousandsSeparator: ThousandsSeparator;
  dateOrder: DateOrder;
  currencySymbols: string[];
  confidence: number;
  rationale: string[];
}

export interface ParseOptions {
  delimiter?: Delimiter | 'auto';
  encoding?: Encoding;
  locale?: LocaleId;
}

export interface CsvParseIssue {
  rowNumber: number;
  message: string;
  code: string;
}

export interface ParsedRow {
  rowNumber: number;
  values: string[];
}

export interface ParsedCsv {
  headers: string[];
  rows: ParsedRow[];
  delimiter: Delimiter;
  requestedDelimiter: Delimiter | 'auto';
  encoding: Encoding;
  hadBom: boolean;
  locale: LocaleSettings;
  issues: CsvParseIssue[];
}

export type ColumnTypeKind =
  | 'boolean'
  | 'uuid'
  | 'integer'
  | 'bigint'
  | 'numeric'
  | 'double'
  | 'date'
  | 'timestamptz'
  | 'email'
  | 'url'
  | 'jsonb'
  | 'enum'
  | 'varchar'
  | 'text';

export interface ColumnTypeInfo {
  kind: ColumnTypeKind;
  confidence: number;
  precision?: number;
  scale?: number;
  maxLength?: number;
  enumValues?: string[];
}

export interface ColumnAnomaly {
  rowNumber: number;
  value: string;
  reason: string;
}

export interface ColumnProfile {
  index: number;
  originalHeader: string;
  sqlName: string;
  tsName: string;
  reservedKeyword: boolean;
  type: ColumnTypeInfo;
  nullable: boolean;
  primaryKey: boolean;
  unique: boolean;
  totalRows: number;
  nonNullCount: number;
  nullCount: number;
  nullPercent: number;
  distinctCount: number;
  min: string | null;
  max: string | null;
  minLength: number | null;
  maxLength: number | null;
  anomalies: ColumnAnomaly[];
  anomalyCount: number;
  usedSample: boolean;
  sampledRows: number;
}

export interface ProfileOptions {
  locale?: LocaleId;
  nullTokens?: readonly string[];
  sampleLimit?: number | null;
  enumMaxDistinct?: number;
  enumMaxRatio?: number;
  coverageThreshold?: number;
  maxAnomalies?: number;
  varcharMaxLength?: number;
}

export interface ProfilingResult {
  totalRows: number;
  columns: ColumnProfile[];
  locale: LocaleSettings;
  sampleLimit: number | null;
}

export interface SqlDdlOptions {
  tableName: string;
  schemaName?: string;
  emitEnums?: boolean;
  includeRlsStarter?: boolean;
  includeComments?: boolean;
  includeNotNull?: boolean;
  includePrimaryKeys?: boolean;
  includeUnique?: boolean;
  includeCheckConstraints?: boolean;
}

export interface SqlInsertOptions {
  tableName: string;
  schemaName?: string;
  batchSize?: number;
  includeComments?: boolean;
  nullTokens?: readonly string[];
  locale?: LocaleSettings;
}

export interface ZodGeneratorOptions {
  tableName: string;
  includeComments?: boolean;
  emitEnums?: boolean;
}

export interface TypeScriptGeneratorOptions {
  tableName: string;
  includeComments?: boolean;
  emitEnums?: boolean;
}

export interface ProfileJsonOptions {
  tableName?: string;
  schemaName?: string;
}
