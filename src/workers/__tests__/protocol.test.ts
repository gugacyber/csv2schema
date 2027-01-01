import { describe, expect, it } from 'vitest';
import {
  clampPercent,
  createAnalyzeRequest,
  createCancelRequest,
  createProgressMessage,
  createRunId,
  createWorkerErrorResponse,
  formatWorkerError,
  getSourceByteLength,
  isWorkerResponse,
  responseMatchesRun,
  validateWorkerRequest,
} from '../protocol';
import type { WorkerResultMessage } from '../protocol';

const BASE_OPTIONS = {
  delimiter: 'auto' as const,
  encoding: 'utf-8' as const,
  locale: 'auto' as const,
  tableName: 'orders',
};

describe('worker protocol validation', () => {
  it('accepts text, bytes, and cancel requests', () => {
    const textValidation = validateWorkerRequest({
      type: 'analyze',
      runId: 'run-1',
      source: { kind: 'text', text: 'id,name\n1,Ana' },
      options: BASE_OPTIONS,
    });
    expect(textValidation.ok).toBe(true);
    if (textValidation.ok) {
      expect(textValidation.request.type).toBe('analyze');
    }

    const bytes = new ArrayBuffer(4);
    const bytesValidation = validateWorkerRequest({
      type: 'analyze',
      runId: 'run-2',
      source: { kind: 'bytes', bytes },
      options: {
        delimiter: ';',
        encoding: 'windows-1252',
        locale: 'pt-BR',
        tableName: 'pedidos',
        sampleLimit: null,
      },
    });
    expect(bytesValidation.ok).toBe(true);

    const cancel = validateWorkerRequest(createCancelRequest('run-3'));
    expect(cancel.ok).toBe(true);
    if (cancel.ok) {
      expect(cancel.request).toEqual({ type: 'cancel', runId: 'run-3' });
    }
  });

  it('rejects invalid requests with structured details and preserved run IDs', () => {
    const invalid = validateWorkerRequest({
      type: 'analyze',
      runId: 'run-9',
      source: { kind: 'text', text: 'a' },
      options: { ...BASE_OPTIONS, delimiter: 'x' },
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.error.code).toBe('invalid-request');
      expect(invalid.error.message).toMatch(/invalid request/i);
      expect(invalid.error.details).toMatch(/delimiter/);
      expect(invalid.runId).toBe('run-9');
    }

    const blankTable = validateWorkerRequest({
      type: 'analyze',
      runId: 'run-10',
      source: { kind: 'text', text: 'a' },
      options: { ...BASE_OPTIONS, tableName: '   ' },
    });
    expect(blankTable.ok).toBe(false);
    if (!blankTable.ok) {
      expect(blankTable.error.details).toMatch(/Table name is required/i);
    }

    const malformed = validateWorkerRequest(null);
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) {
      expect(malformed.runId).toBeNull();
    }
  });

  it('creates validated analyze requests and unique run IDs', () => {
    const request = createAnalyzeRequest('run-4', { kind: 'text', text: 'a' }, BASE_OPTIONS);
    expect(request.type).toBe('analyze');
    expect(request.source).toEqual({ kind: 'text', text: 'a' });
    expect(() =>
      createAnalyzeRequest('run-5', { kind: 'text', text: 'a' }, {
        ...BASE_OPTIONS,
        tableName: '',
      }),
    ).toThrow(/Table name is required/i);

    const first = createRunId();
    const second = createRunId();
    expect(first).toMatch(/^run-/);
    expect(second).toMatch(/^run-/);
    expect(first).not.toBe(second);
  });
});

describe('worker protocol helpers', () => {
  it('clamps progress percentages into a safe range', () => {
    expect(clampPercent(-10)).toBe(0);
    expect(clampPercent(42.6)).toBe(43);
    expect(clampPercent(500)).toBe(100);
    expect(clampPercent(Number.NaN)).toBe(0);

    const progress = createProgressMessage('run-1', 'parsing', 120, 'Parsing...');
    expect(progress).toEqual({
      type: 'progress',
      runId: 'run-1',
      stage: 'parsing',
      percent: 100,
      message: 'Parsing...',
    });
  });

  it('measures text bytes as UTF-8 and byte buffers directly', () => {
    expect(getSourceByteLength({ kind: 'text', text: 'hé' })).toBe(3);
    expect(
      getSourceByteLength({ kind: 'bytes', bytes: new ArrayBuffer(12) }),
    ).toBe(12);
  });

  it('formats structured errors without leaking stacks', () => {
    expect(formatWorkerError(new Error('CSV is empty: no header row found.'))).toEqual({
      code: 'empty-csv',
      message: 'CSV is empty: no header row found.',
    });
    expect(formatWorkerError(new Error('Invalid CSV parse options: bad delimiter'))).toEqual({
      code: 'invalid-request',
      message: 'Invalid CSV parse options: bad delimiter',
    });
    expect(formatWorkerError('custom failure')).toEqual({
      code: 'unknown',
      message: 'custom failure',
    });

    const response = createWorkerErrorResponse('run-7', new Error('broken'));
    expect(response).toEqual({
      type: 'error',
      runId: 'run-7',
      error: { code: 'unknown', message: 'broken' },
    });
  });

  it('guards worker responses and correlates messages by run ID', () => {
    const result = {
      type: 'result',
      runId: 'run-1',
      parsed: {},
      result: {},
      stats: {},
    } as unknown as WorkerResultMessage;
    expect(isWorkerResponse(result)).toBe(true);
    expect(responseMatchesRun(result, 'run-1')).toBe(true);
    expect(responseMatchesRun(result, 'run-stale')).toBe(false);

    expect(
      isWorkerResponse({
        type: 'progress',
        runId: 'run-1',
        stage: 'parsing',
        percent: 20,
        message: 'Parsing',
      }),
    ).toBe(true);
    expect(
      isWorkerResponse({ type: 'cancelled', runId: 'run-1' }),
    ).toBe(true);
    expect(
      isWorkerResponse({
        type: 'error',
        runId: null,
        error: { code: 'unknown', message: 'failed' },
      }),
    ).toBe(true);
    expect(isWorkerResponse({ type: 'result', runId: 'run-1' })).toBe(false);
    expect(isWorkerResponse({ type: 'nope', runId: 'run-1' })).toBe(false);
    expect(isWorkerResponse(null)).toBe(false);
  });
});
