import { parseCsvBytes, parseCsvText } from '../core/parser';
import { profileDataset } from '../core/profiler';
import type { ParseOptions, ProfileOptions } from '../core/types';
import {
  createProgressMessage,
  createWorkerErrorResponse,
  formatWorkerError,
  getSourceByteLength,
  validateWorkerRequest,
} from './protocol';
import type {
  AnalyzeRequest,
  CsvWorkerResponse,
  WorkerStage,
  WorkerStats,
} from './protocol';

interface DedicatedWorkerScope {
  postMessage(message: CsvWorkerResponse): void;
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
}

const workerScope = self as unknown as DedicatedWorkerScope;

const cancelledRunIds = new Set<string>();
let activeRunId: string | null = null;

function post(message: CsvWorkerResponse): void {
  workerScope.postMessage(message);
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function emitProgress(
  runId: string,
  stage: WorkerStage,
  percent: number,
  message: string,
): void {
  post(createProgressMessage(runId, stage, percent, message));
}

function isCancelled(runId: string): boolean {
  return cancelledRunIds.has(runId);
}

function handleCancelRequest(runId: string): void {
  if (activeRunId !== runId) {
    post({ type: 'cancelled', runId });
    return;
  }
  cancelledRunIds.add(runId);
  activeRunId = null;
  post({ type: 'cancelled', runId });
}

function finishRun(runId: string): void {
  cancelledRunIds.delete(runId);
  if (activeRunId === runId) {
    activeRunId = null;
  }
}

async function handleAnalyzeRequest(request: AnalyzeRequest): Promise<void> {
  const { runId, source, options } = request;

  if (activeRunId !== null && activeRunId !== runId) {
    handleCancelRequest(activeRunId);
  }

  activeRunId = runId;
  cancelledRunIds.delete(runId);
  const startedAt = now();

  const stopIfCancelled = (): boolean => {
    if (!isCancelled(runId)) {
      return false;
    }
    finishRun(runId);
    return true;
  };

  try {
    emitProgress(runId, 'queued', 4, 'Preparing local inspection worker...');
    await yieldToEventLoop();
    if (stopIfCancelled()) {
      return;
    }

    emitProgress(runId, 'decoding', 14, 'Reading CSV source in memory...');
    await yieldToEventLoop();
    if (stopIfCancelled()) {
      return;
    }

    const parseOptions: ParseOptions = {
      delimiter: options.delimiter,
      encoding: options.encoding,
      locale: options.locale,
    };

    emitProgress(runId, 'parsing', 34, 'Parsing delimited rows...');
    await yieldToEventLoop();
    if (stopIfCancelled()) {
      return;
    }

    const parsed =
      source.kind === 'text'
        ? parseCsvText(source.text, parseOptions)
        : parseCsvBytes(new Uint8Array(source.bytes), parseOptions);

    if (stopIfCancelled()) {
      return;
    }

    emitProgress(
      runId,
      'profiling',
      68,
      `Profiling ${parsed.rows.length.toLocaleString('en-US')} rows across ${parsed.headers.length} columns...`,
    );
    await yieldToEventLoop();
    if (stopIfCancelled()) {
      return;
    }

    const profileOptions: ProfileOptions = {
      locale: options.locale,
    };
    if (options.sampleLimit !== undefined) {
      profileOptions.sampleLimit = options.sampleLimit;
    }

    const result = profileDataset(parsed, profileOptions);
    if (stopIfCancelled()) {
      return;
    }

    const stats: WorkerStats = {
      elapsedMs: Math.max(0, Math.round(now() - startedAt)),
      sourceBytes: getSourceByteLength(source),
      rowCount: parsed.rows.length,
      columnCount: parsed.headers.length,
      sampled: result.columns.some((column) => column.usedSample),
    };

    emitProgress(runId, 'complete', 100, 'Inspection complete.');
    post({
      type: 'result',
      runId,
      parsed,
      result,
      stats,
    });
  } catch (error) {
    if (!isCancelled(runId)) {
      post(createWorkerErrorResponse(runId, formatWorkerError(error)));
    }
  } finally {
    finishRun(runId);
  }
}

workerScope.onmessage = (event: MessageEvent<unknown>): void => {
  const validation = validateWorkerRequest(event.data);
  if (!validation.ok) {
    post({
      type: 'error',
      runId: validation.runId,
      error: validation.error,
    });
    return;
  }

  const request = validation.request;
  if (request.type === 'cancel') {
    handleCancelRequest(request.runId);
    return;
  }

  void handleAnalyzeRequest(request);
};
