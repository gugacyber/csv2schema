import { useCallback, useEffect, useRef, useState } from 'react';
import CsvWorker from '../workers/csv.worker?worker';
import {
  createAnalyzeRequest,
  createProgressMessage,
  createRunId,
  formatWorkerError,
  isWorkerResponse,
  responseMatchesRun,
} from '../workers/protocol';
import type {
  CsvWorkerSource,
  WorkerAnalyzeOptions,
  WorkerErrorPayload,
  WorkerProgressMessage,
  WorkerResultMessage,
} from '../workers/protocol';

export type CsvWorkerStatus =
  | 'idle'
  | 'running'
  | 'success'
  | 'error'
  | 'cancelled';

export interface CsvWorkerState {
  status: CsvWorkerStatus;
  progress: WorkerProgressMessage | null;
  result: WorkerResultMessage | null;
  error: WorkerErrorPayload | null;
}

export interface CsvAnalysisInput {
  source: CsvWorkerSource;
  options: WorkerAnalyzeOptions;
}

export interface UseCsvWorkerResult extends CsvWorkerState {
  analyze: (input: CsvAnalysisInput) => void;
  cancel: () => void;
  reset: () => void;
}

const INITIAL_STATE: CsvWorkerState = {
  status: 'idle',
  progress: null,
  result: null,
  error: null,
};

export function useCsvWorker(): UseCsvWorkerResult {
  const [state, setState] = useState<CsvWorkerState>(INITIAL_STATE);
  const workerRef = useRef<Worker | null>(null);
  const activeRunRef = useRef<string | null>(null);

  const disposeWorker = useCallback((): void => {
    const worker = workerRef.current;
    workerRef.current = null;
    if (worker === null) {
      return;
    }
    worker.onmessage = null;
    worker.onerror = null;
    worker.onmessageerror = null;
    worker.terminate();
  }, []);

  const analyze = useCallback(
    (input: CsvAnalysisInput): void => {
      disposeWorker();
      const runId = createRunId();

      let request;
      try {
        request = createAnalyzeRequest(runId, input.source, input.options);
      } catch (error) {
        activeRunRef.current = null;
        setState({
          status: 'error',
          progress: null,
          result: null,
          error: formatWorkerError(error, 'invalid-request'),
        });
        return;
      }

      activeRunRef.current = runId;
      setState({
        status: 'running',
        progress: createProgressMessage(
          runId,
          'queued',
          2,
          'Starting local inspection worker...',
        ),
        result: null,
        error: null,
      });

      const worker = new CsvWorker();
      workerRef.current = worker;

      const disposeCurrentWorker = (): void => {
        worker.onmessage = null;
        worker.onerror = null;
        worker.onmessageerror = null;
        worker.terminate();
        if (workerRef.current === worker) {
          workerRef.current = null;
        }
      };

      worker.onmessage = (event: MessageEvent<unknown>): void => {
        if (activeRunRef.current !== runId || workerRef.current !== worker) {
          return;
        }
        if (!isWorkerResponse(event.data)) {
          return;
        }
        const response = event.data;
        if (!responseMatchesRun(response, runId)) {
          return;
        }

        switch (response.type) {
          case 'progress': {
            setState((previous) => ({
              ...previous,
              status: 'running',
              progress: response,
            }));
            break;
          }
          case 'result': {
            activeRunRef.current = null;
            disposeCurrentWorker();
            setState({
              status: 'success',
              progress: createProgressMessage(
                runId,
                'complete',
                100,
                'Inspection complete.',
              ),
              result: response,
              error: null,
            });
            break;
          }
          case 'cancelled': {
            activeRunRef.current = null;
            disposeCurrentWorker();
            setState((previous) => ({
              status: 'cancelled',
              progress: previous.progress,
              result: null,
              error: null,
            }));
            break;
          }
          case 'error': {
            activeRunRef.current = null;
            disposeCurrentWorker();
            setState({
              status: 'error',
              progress: null,
              result: null,
              error: response.error,
            });
            break;
          }
        }
      };

      worker.onerror = (event: ErrorEvent): void => {
        if (activeRunRef.current !== runId || workerRef.current !== worker) {
          return;
        }
        activeRunRef.current = null;
        disposeCurrentWorker();
        setState({
          status: 'error',
          progress: null,
          result: null,
          error: {
            code: 'unknown',
            message:
              event.message.trim().length > 0
                ? event.message
                : 'The local worker failed unexpectedly.',
          },
        });
      };

      worker.onmessageerror = (): void => {
        if (activeRunRef.current !== runId || workerRef.current !== worker) {
          return;
        }
        activeRunRef.current = null;
        disposeCurrentWorker();
        setState({
          status: 'error',
          progress: null,
          result: null,
          error: {
            code: 'unknown',
            message: 'Could not read the response from the local worker.',
          },
        });
      };

      worker.postMessage(request);
    },
    [disposeWorker],
  );

  const cancel = useCallback((): void => {
    const runId = activeRunRef.current;
    const worker = workerRef.current;
    if (runId === null && worker === null) {
      return;
    }

    activeRunRef.current = null;
    if (worker !== null) {
      if (runId !== null) {
        // Best-effort cancel signal; termination guarantees immediate release
        // even while synchronous parsing or profiling is underway.
        worker.postMessage({ type: 'cancel', runId });
      }
      disposeWorker();
    }

    setState((previous) => {
      if (previous.status !== 'running' && previous.status !== 'idle') {
        return previous;
      }
      return {
        status: 'cancelled',
        progress: previous.progress,
        result: null,
        error: null,
      };
    });
  }, [disposeWorker]);

  const reset = useCallback((): void => {
    activeRunRef.current = null;
    disposeWorker();
    setState(INITIAL_STATE);
  }, [disposeWorker]);

  useEffect(() => {
    return () => {
      activeRunRef.current = null;
      disposeWorker();
    };
  }, [disposeWorker]);

  return {
    ...state,
    analyze,
    cancel,
    reset,
  };
}
