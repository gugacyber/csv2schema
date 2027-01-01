import { z } from 'zod';
import type {
  Delimiter,
  Encoding,
  LocaleId,
  ParsedCsv,
  ProfilingResult,
} from '../core/types';

export const WORKER_PROTOCOL_VERSION = 1 as const;

export interface WorkerAnalyzeOptions {
  delimiter: Delimiter | 'auto';
  encoding: Encoding;
  locale: LocaleId;
  tableName: string;
  sampleLimit?: number | null;
}

export type CsvWorkerSource =
  | { kind: 'text'; text: string }
  | { kind: 'bytes'; bytes: ArrayBuffer };

export interface AnalyzeRequest {
  type: 'analyze';
  runId: string;
  source: CsvWorkerSource;
  options: WorkerAnalyzeOptions;
}

export interface CancelRequest {
  type: 'cancel';
  runId: string;
}

export type CsvWorkerRequest = AnalyzeRequest | CancelRequest;

export type WorkerStage =
  | 'queued'
  | 'decoding'
  | 'parsing'
  | 'profiling'
  | 'complete';

export interface WorkerProgressMessage {
  type: 'progress';
  runId: string;
  stage: WorkerStage;
  percent: number;
  message: string;
}

export interface WorkerStats {
  elapsedMs: number;
  sourceBytes: number;
  rowCount: number;
  columnCount: number;
  sampled: boolean;
}

export interface WorkerResultMessage {
  type: 'result';
  runId: string;
  parsed: ParsedCsv;
  result: ProfilingResult;
  stats: WorkerStats;
}

export type WorkerErrorCode =
  | 'invalid-request'
  | 'decode'
  | 'empty-csv'
  | 'parse'
  | 'profiling'
  | 'unknown';

export interface WorkerErrorPayload {
  code: WorkerErrorCode;
  message: string;
  details?: string;
}

export interface WorkerErrorMessage {
  type: 'error';
  runId: string | null;
  error: WorkerErrorPayload;
}

export interface WorkerCancelledMessage {
  type: 'cancelled';
  runId: string;
}

export type CsvWorkerResponse =
  | WorkerProgressMessage
  | WorkerResultMessage
  | WorkerErrorMessage
  | WorkerCancelledMessage;

export type WorkerRequestValidation =
  | { ok: true; request: CsvWorkerRequest }
  | { ok: false; error: WorkerErrorPayload; runId: string | null };

const runIdSchema = z.string().trim().min(1).max(160);

const workerAnalyzeOptionsSchema = z.object({
  delimiter: z.enum([',', ';', '\t', '|', 'auto']),
  encoding: z.enum(['utf-8', 'windows-1252']),
  locale: z.enum(['auto', 'en-US', 'pt-BR', 'eu', 'iso']),
  tableName: z
    .string()
    .refine((value) => value.trim().length > 0, {
      message: 'Table name is required.',
    }),
  sampleLimit: z.number().int().min(1).max(1_000_000).nullable().optional(),
});

const csvWorkerSourceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('text'),
    text: z.string(),
  }),
  z.object({
    kind: z.literal('bytes'),
    bytes: z.instanceof(ArrayBuffer),
  }),
]);

const analyzeRequestSchema = z.object({
  type: z.literal('analyze'),
  runId: runIdSchema,
  source: csvWorkerSourceSchema,
  options: workerAnalyzeOptionsSchema,
});

const cancelRequestSchema = z.object({
  type: z.literal('cancel'),
  runId: runIdSchema,
});

const workerRequestSchema = z.discriminatedUnion('type', [
  analyzeRequestSchema,
  cancelRequestSchema,
]);

function extractRunId(raw: unknown): string | null {
  if (typeof raw !== 'object' || raw === null || !('runId' in raw)) {
    return null;
  }
  const runId = (raw as { runId?: unknown }).runId;
  if (typeof runId !== 'string') {
    return null;
  }
  const trimmed = runId.trim();
  return trimmed.length > 0 && trimmed.length <= 160 ? trimmed : null;
}

function formatIssues(issues: readonly z.ZodIssue[]): string {
  return issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'request';
      return `${path}: ${issue.message}`;
    })
    .join('; ');
}

export function validateWorkerRequest(raw: unknown): WorkerRequestValidation {
  const parsed = workerRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const details = formatIssues(parsed.error.issues);
    return {
      ok: false,
      runId: extractRunId(raw),
      error: {
        code: 'invalid-request',
        message: 'The worker received an invalid request.',
        ...(details.length > 0 ? { details } : {}),
      },
    };
  }
  return { ok: true, request: parsed.data };
}

export function createAnalyzeRequest(
  runId: string,
  source: CsvWorkerSource,
  options: WorkerAnalyzeOptions,
): AnalyzeRequest {
  const request = {
    type: 'analyze' as const,
    runId,
    source,
    options,
  };
  const validation = validateWorkerRequest(request);
  if (!validation.ok || validation.request.type !== 'analyze') {
    const errorMessage = validation.ok
      ? 'The request was not an analyze request.'
      : [validation.error.message, validation.error.details]
          .filter((part): part is string => part !== undefined)
          .join(' ');
    throw new Error(errorMessage);
  }
  return validation.request;
}

export function createCancelRequest(runId: string): CancelRequest {
  return { type: 'cancel', runId };
}

let runSequence = 0;

export function createRunId(): string {
  runSequence += 1;
  return `run-${Date.now().toString(36)}-${runSequence.toString(36)}`;
}

export function getSourceByteLength(source: CsvWorkerSource): number {
  if (source.kind === 'bytes') {
    return source.bytes.byteLength;
  }
  return new TextEncoder().encode(source.text).byteLength;
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function createProgressMessage(
  runId: string,
  stage: WorkerStage,
  percent: number,
  message: string,
): WorkerProgressMessage {
  return {
    type: 'progress',
    runId,
    stage,
    percent: clampPercent(percent),
    message,
  };
}

function inferErrorCode(message: string): WorkerErrorCode | null {
  if (/CSV is empty/i.test(message)) {
    return 'empty-csv';
  }
  if (/Invalid CSV parse options|invalid.*(delimiter|encoding|locale)/i.test(message)) {
    return 'invalid-request';
  }
  if (/decode|encoding|windows-1252|UTF-8/i.test(message)) {
    return 'decode';
  }
  if (/CSV|row|column/i.test(message)) {
    return 'parse';
  }
  return null;
}

export function formatWorkerError(
  error: unknown,
  fallbackCode: WorkerErrorCode = 'unknown',
): WorkerErrorPayload {
  let message = 'Unexpected error while inspecting the CSV in the local worker.';
  if (error instanceof Error && error.message.trim().length > 0) {
    message = error.message.trim();
  } else if (typeof error === 'string' && error.trim().length > 0) {
    message = error.trim();
  }
  const code = inferErrorCode(message) ?? fallbackCode;
  return { code, message };
}

export function createWorkerErrorResponse(
  runId: string | null,
  error: unknown,
  fallbackCode: WorkerErrorCode = 'unknown',
): WorkerErrorMessage {
  return {
    type: 'error',
    runId,
    error: formatWorkerError(error, fallbackCode),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isWorkerResponse(value: unknown): value is CsvWorkerResponse {
  if (!isRecord(value) || typeof value.type !== 'string') {
    return false;
  }

  if (value.type === 'error') {
    if (value.runId !== null && typeof value.runId !== 'string') {
      return false;
    }
    return (
      isRecord(value.error) &&
      typeof value.error.code === 'string' &&
      typeof value.error.message === 'string'
    );
  }

  if (typeof value.runId !== 'string') {
    return false;
  }

  switch (value.type) {
    case 'progress':
      return (
        typeof value.stage === 'string' &&
        typeof value.percent === 'number' &&
        typeof value.message === 'string'
      );
    case 'result':
      return (
        isRecord(value.parsed) &&
        isRecord(value.result) &&
        isRecord(value.stats)
      );
    case 'cancelled':
      return true;
    default:
      return false;
  }
}

export function responseMatchesRun(
  response: CsvWorkerResponse,
  runId: string,
): boolean {
  return response.runId === runId;
}
