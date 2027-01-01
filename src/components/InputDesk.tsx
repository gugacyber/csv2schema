import { useRef, useState } from 'react';
import type { DragEvent, KeyboardEvent } from 'react';
import type { Delimiter, Encoding, LocaleId } from '../core/types';
import { SAMPLE_DATASETS } from '../data/samples';
import type { SampleDataset } from '../data/samples';
import type { CsvWorkerStatus } from '../hooks/useCsvWorker';
import { formatBytes, formatDuration, formatInteger } from '../utils/format';
import type {
  WorkerErrorPayload,
  WorkerProgressMessage,
} from '../workers/protocol';
import {
  AlertTriangleIcon,
  ClipboardIcon,
  DatabaseIcon,
  FileIcon,
  FileWarningIcon,
  RefreshIcon,
  TableIcon,
  UploadIcon,
  XIcon,
} from './Icons';

interface SourceStats {
  rowCount: number;
  columnCount: number;
  elapsedMs: number;
}

interface InputDeskProps {
  tableName: string;
  onTableNameChange: (value: string) => void;
  encoding: Encoding;
  onEncodingChange: (value: Encoding) => void;
  delimiter: Delimiter | 'auto';
  onDelimiterChange: (value: Delimiter | 'auto') => void;
  locale: LocaleId;
  onLocaleChange: (value: LocaleId) => void;
  onFileSelected: (file: File) => void;
  onPasteSubmit: (text: string) => void;
  onLoadSample: (sample: SampleDataset) => void;
  onReinspect: () => void;
  onCancel: () => void;
  onClear: () => void;
  status: CsvWorkerStatus;
  progress: WorkerProgressMessage | null;
  error: WorkerErrorPayload | null;
  inputError: string | null;
  sourceLabel: string | null;
  sourceBytes: number | null;
  canReinspect: boolean;
  hasSource: boolean;
  largeFileWarning: boolean;
  stats: SourceStats | null;
}

const fieldLabelClass = 'mb-1 block text-xs font-medium text-ink';
const fieldInputClass =
  'w-full rounded-md border border-rule bg-panel px-2.5 py-2 text-sm text-ink placeholder:text-muted transition-colors hover:border-rule-strong focus:border-accent';
const compactControlClass =
  'h-8 rounded-md border border-rule bg-panel px-2 text-xs text-ink transition-colors hover:border-rule-strong focus:border-accent';
const secondaryButtonClass =
  'inline-flex h-8 items-center gap-1.5 rounded-md border border-rule bg-panel px-2.5 text-xs font-medium text-ink transition-colors hover:bg-panel-strong disabled:cursor-not-allowed disabled:opacity-50';
const primaryButtonClass =
  'inline-flex items-center justify-center gap-1.5 rounded-md bg-accent px-3 py-2 text-xs font-medium text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';

const SAMPLE_CHIPS: Record<string, readonly string[]> = {
  'saas-customers': ['en-US', ',', 'UUID', 'USD', 'ISO 8601'],
  'retail-orders': ['pt-BR', ';', 'R$', 'DD/MM/YYYY', 'decimal comma'],
  'messy-legacy': [
    'duplicate headers',
    'leading zeros',
    'SQLi test',
    'invalid date',
  ],
};

function SampleCardIcon({ sampleId }: { sampleId: string }) {
  if (sampleId === 'saas-customers') {
    return <DatabaseIcon className="h-4 w-4" />;
  }
  if (sampleId === 'retail-orders') {
    return <TableIcon className="h-4 w-4" />;
  }
  return <FileWarningIcon className="h-4 w-4" />;
}

export function InputDesk({
  tableName,
  onTableNameChange,
  encoding,
  onEncodingChange,
  delimiter,
  onDelimiterChange,
  locale,
  onLocaleChange,
  onFileSelected,
  onPasteSubmit,
  onLoadSample,
  onReinspect,
  onCancel,
  onClear,
  status,
  progress,
  error,
  inputError,
  sourceLabel,
  sourceBytes,
  canReinspect,
  hasSource,
  largeFileWarning,
  stats,
}: InputDeskProps) {
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [pasteText, setPasteText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const isRunning = status === 'running';

  const handleDragOver = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>): void => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file !== undefined) {
      onFileSelected(file);
    }
  };

  const handleFileChange = (): void => {
    const input = fileInputRef.current;
    const file = input?.files?.[0];
    if (file !== undefined) {
      onFileSelected(file);
    }
    if (input !== null) {
      input.value = '';
    }
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ): void => {
    const modes = ['upload', 'paste'] as const;
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % modes.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + modes.length) % modes.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = modes.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const nextMode = modes[nextIndex];
    if (nextMode === undefined) {
      return;
    }
    setInputMode(nextMode);
    tabRefs.current[nextIndex]?.focus();
  };

  const handlePasteClick = (): void => {
    onPasteSubmit(pasteText);
    setPasteText('');
  };

  const handleClearClick = (): void => {
    setPasteText('');
    setInputMode('upload');
    setIsDragging(false);
    onClear();
  };

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
      onChange={handleFileChange}
      className="hidden"
      aria-label="Choose a CSV file from your device"
    />
  );

  if (!hasSource) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Import CSV
          </h1>
          <p className="mt-1 text-sm leading-6 text-muted">
            Drop a file, paste CSV text, or start from a synthetic sample. Data
            stays in this browser tab.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="overflow-hidden rounded-lg border border-rule bg-panel shadow-sm">
            <div
              role="tablist"
              aria-label="CSV input method"
              className="flex items-center gap-1 border-b border-rule px-3 py-2"
            >
              <button
                ref={(node) => {
                  tabRefs.current[0] = node;
                }}
                id="upload-tab"
                type="button"
                role="tab"
                aria-selected={inputMode === 'upload'}
                aria-controls="upload-panel"
                tabIndex={inputMode === 'upload' ? 0 : -1}
                onClick={() => setInputMode('upload')}
                onKeyDown={(event) => handleTabKeyDown(event, 0)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  inputMode === 'upload'
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:bg-panel-strong hover:text-ink'
                }`}
              >
                <UploadIcon className="h-3.5 w-3.5" />
                Upload file
              </button>
              <button
                ref={(node) => {
                  tabRefs.current[1] = node;
                }}
                id="paste-tab"
                type="button"
                role="tab"
                aria-selected={inputMode === 'paste'}
                aria-controls="paste-panel"
                tabIndex={inputMode === 'paste' ? 0 : -1}
                onClick={() => setInputMode('paste')}
                onKeyDown={(event) => handleTabKeyDown(event, 1)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  inputMode === 'paste'
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:bg-panel-strong hover:text-ink'
                }`}
              >
                <ClipboardIcon className="h-3.5 w-3.5" />
                Paste CSV
              </button>
            </div>

            {inputMode === 'upload' ? (
              <div
                id="upload-panel"
                role="tabpanel"
                aria-labelledby="upload-tab"
                className="p-4"
              >
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center transition-colors ${
                    isDragging
                      ? 'border-accent bg-accent-soft'
                      : 'border-rule-strong bg-panel-strong/50'
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-panel text-muted shadow-sm">
                    <UploadIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Drop a CSV file here
                    </p>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      CSV, TSV, or delimited text. UTF-8 and Windows-1252 are
                      supported.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={primaryButtonClass}
                  >
                    <UploadIcon className="h-3.5 w-3.5" />
                    Choose CSV file
                  </button>
                </div>
              </div>
            ) : (
              <div
                id="paste-panel"
                role="tabpanel"
                aria-labelledby="paste-tab"
                className="space-y-3 p-4"
              >
                <label
                  htmlFor="paste-csv-text"
                  className={fieldLabelClass}
                >
                  CSV text
                </label>
                <textarea
                  id="paste-csv-text"
                  value={pasteText}
                  onChange={(event) => setPasteText(event.target.value)}
                  rows={9}
                  spellCheck={false}
                  placeholder="Paste CSV including the header row..."
                  className="w-full resize-y rounded-md border border-rule bg-panel p-3 font-mono text-xs leading-5 text-ink placeholder:text-muted transition-colors hover:border-rule-strong focus:border-accent"
                />
                <button
                  type="button"
                  disabled={pasteText.trim().length === 0}
                  onClick={handlePasteClick}
                  className={primaryButtonClass}
                >
                  <ClipboardIcon className="h-3.5 w-3.5" />
                  Inspect CSV
                </button>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-rule bg-panel p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-ink">Import settings</h2>
            <p className="mt-0.5 text-xs leading-5 text-muted">
              Applied when you load a file, paste text, or pick a sample.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="table-name-input" className={fieldLabelClass}>
                  Table name
                </label>
                <input
                  id="table-name-input"
                  type="text"
                  value={tableName}
                  onChange={(event) => onTableNameChange(event.target.value)}
                  maxLength={80}
                  spellCheck={false}
                  placeholder="csv_import"
                  className={`${fieldInputClass} font-mono`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="encoding-select" className={fieldLabelClass}>
                    Encoding
                  </label>
                  <select
                    id="encoding-select"
                    value={encoding}
                    onChange={(event) =>
                      onEncodingChange(event.target.value as Encoding)
                    }
                    className={fieldInputClass}
                  >
                    <option value="utf-8">UTF-8</option>
                    <option value="windows-1252">Windows-1252</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="delimiter-select"
                    className={fieldLabelClass}
                  >
                    Delimiter
                  </label>
                  <select
                    id="delimiter-select"
                    value={delimiter}
                    onChange={(event) =>
                      onDelimiterChange(
                        event.target.value as Delimiter | 'auto',
                      )
                    }
                    className={fieldInputClass}
                  >
                    <option value="auto">Auto-detect</option>
                    <option value=",">Comma (,)</option>
                    <option value=";">Semicolon (;)</option>
                    <option value={'\t'}>Tab</option>
                    <option value="|">Pipe (|)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="locale-select" className={fieldLabelClass}>
                  Locale
                </label>
                <select
                  id="locale-select"
                  value={locale}
                  onChange={(event) =>
                    onLocaleChange(event.target.value as LocaleId)
                  }
                  className={fieldInputClass}
                >
                  <option value="auto">Auto-detect</option>
                  <option value="en-US">English (en-US)</option>
                  <option value="pt-BR">Portuguese / Brazil (pt-BR)</option>
                  <option value="eu">European (EU)</option>
                  <option value="iso">ISO 8601</option>
                </select>
                <p className="mt-1.5 text-[11px] leading-4 text-muted">
                  Controls decimal separators, currency parsing, and date order.
                </p>
              </div>
            </div>
          </div>
        </div>

        {largeFileWarning ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-rule bg-warn-bg px-3 py-2.5 text-xs leading-5 text-warn"
          >
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              This file is larger than 25 MB. Processing stays local, but
              parsing may take time and use significant memory. The preview is
              capped at 50 rows while generated outputs cover all rows.
            </p>
          </div>
        ) : null}

        {inputError !== null ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rule bg-danger-bg px-3 py-2.5 text-xs leading-5 text-danger"
          >
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{inputError}</p>
          </div>
        ) : null}

        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Sample datasets</h2>
            <p className="text-xs text-muted">
              Synthetic data for quick checks
            </p>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {SAMPLE_DATASETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onLoadSample(sample)}
                className="group flex h-full flex-col rounded-lg border border-rule bg-panel p-4 text-left shadow-sm transition-colors hover:border-rule-strong hover:bg-panel-strong/60"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-panel-strong text-muted transition-colors group-hover:text-accent">
                  <SampleCardIcon sampleId={sample.id} />
                </span>
                <span className="mt-3 text-sm font-medium text-ink">
                  {sample.name}
                </span>
                <span className="mt-1 flex-1 text-xs leading-5 text-muted">
                  {sample.description}
                </span>
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {(SAMPLE_CHIPS[sample.id] ?? []).map((chip) => (
                    <span
                      key={chip}
                      className="rounded-md bg-panel-strong px-1.5 py-0.5 font-mono text-[10px] text-muted"
                    >
                      {chip}
                    </span>
                  ))}
                </span>
              </button>
            ))}
          </div>
        </div>

        {fileInput}
      </div>
    );
  }

  const statusSummary =
    stats !== null ? (
      <span className="flex flex-wrap items-center gap-x-1.5">
        <span>{formatInteger(stats.rowCount)} rows</span>
        <span aria-hidden="true">·</span>
        <span>{formatInteger(stats.columnCount)} cols</span>
        <span aria-hidden="true">·</span>
        <span>{formatDuration(stats.elapsedMs)}</span>
      </span>
    ) : (
      <span>
        {isRunning
          ? 'Processing...'
          : status === 'error'
            ? 'Inspection failed'
            : status === 'cancelled'
              ? 'Inspection cancelled'
              : 'Ready to inspect'}
      </span>
    );

  return (
    <div className="space-y-3">
      <h1 className="sr-only">Inspect CSV</h1>
      <section
        aria-label="Loaded CSV source"
        className="rounded-lg border border-rule bg-panel shadow-sm"
      >
        <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-1 basis-60 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent">
              <FileIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p
                className="truncate text-sm font-medium text-ink"
                title={sourceLabel ?? undefined}
              >
                {sourceLabel ?? 'Loaded CSV'}
              </p>
              <p className="flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] tabular-nums text-muted">
                {statusSummary}
                {sourceBytes !== null ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(sourceBytes)}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <label htmlFor="table-name-input" className="sr-only">
              Table name
            </label>
            <input
              id="table-name-input"
              type="text"
              value={tableName}
              onChange={(event) => onTableNameChange(event.target.value)}
              maxLength={80}
              spellCheck={false}
              placeholder="csv_import"
              title="Table name"
              className={`${compactControlClass} w-32 font-mono`}
            />

            <select
              aria-label="Encoding"
              value={encoding}
              onChange={(event) =>
                onEncodingChange(event.target.value as Encoding)
              }
              className={`${compactControlClass} w-[7.75rem]`}
            >
              <option value="utf-8">UTF-8</option>
              <option value="windows-1252">Windows-1252</option>
            </select>

            <select
              aria-label="Delimiter"
              value={delimiter}
              onChange={(event) =>
                onDelimiterChange(event.target.value as Delimiter | 'auto')
              }
              className={`${compactControlClass} w-[8.5rem]`}
            >
              <option value="auto">Auto-detect</option>
              <option value=",">Comma (,)</option>
              <option value=";">Semicolon (;)</option>
              <option value={'\t'}>Tab</option>
              <option value="|">Pipe (|)</option>
            </select>

            <select
              aria-label="Locale"
              value={locale}
              onChange={(event) =>
                onLocaleChange(event.target.value as LocaleId)
              }
              className={`${compactControlClass} w-[9.5rem]`}
            >
              <option value="auto">Auto-detect</option>
              <option value="en-US">English (en-US)</option>
              <option value="pt-BR">Portuguese / Brazil (pt-BR)</option>
              <option value="eu">European (EU)</option>
              <option value="iso">ISO 8601</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isRunning ? (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rule bg-panel px-2.5 text-xs font-medium text-danger transition-colors hover:bg-danger-bg"
              >
                <XIcon className="h-3.5 w-3.5" />
                Cancel
              </button>
            ) : null}
            <button
              type="button"
              onClick={onReinspect}
              disabled={!canReinspect || isRunning}
              className={secondaryButtonClass}
            >
              <RefreshIcon className="h-3.5 w-3.5" />
              Re-inspect
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={secondaryButtonClass}
            >
              <UploadIcon className="h-3.5 w-3.5" />
              Replace
            </button>
            <button
              type="button"
              onClick={handleClearClick}
              className={secondaryButtonClass}
            >
              <XIcon className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        {isRunning ? (
          <div className="border-t border-rule px-3 py-2.5 sm:px-4">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span role="status" className="text-muted">
                {progress?.message ?? 'Inspecting CSV locally...'}
              </span>
              <span className="font-mono tabular-nums text-muted">
                {progress?.percent ?? 0}%
              </span>
            </div>
            <progress
              value={progress?.percent ?? 0}
              max={100}
              aria-label="CSV inspection progress"
              className="app-progress mt-2 w-full"
            >
              {progress?.percent ?? 0}%
            </progress>
          </div>
        ) : null}

        {largeFileWarning ? (
          <div
            role="status"
            className="flex items-start gap-2.5 border-t border-rule bg-warn-bg px-3 py-2.5 text-xs leading-5 text-warn sm:px-4"
          >
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              This source is larger than 25 MB. Processing stays local, but
              parsing may take time and use significant memory. The preview is
              capped at 50 rows while generated outputs cover all rows.
            </p>
          </div>
        ) : null}

        {inputError !== null ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 border-t border-rule bg-danger-bg px-3 py-2.5 text-xs leading-5 text-danger sm:px-4"
          >
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{inputError}</p>
          </div>
        ) : null}

        {error !== null ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 border-t border-rule bg-danger-bg px-3 py-2.5 text-xs leading-5 text-danger sm:px-4"
          >
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p>{error.message}</p>
              {error.details !== undefined ? (
                <p className="mt-1">{error.details}</p>
              ) : null}
            </div>
          </div>
        ) : null}

        {status === 'cancelled' ? (
          <div
            role="status"
            className="border-t border-rule px-3 py-2.5 text-xs leading-5 text-muted sm:px-4"
          >
            Inspection cancelled. The local worker stopped; the source remains
            in memory until you clear it or close the tab.
          </div>
        ) : null}
      </section>

      {fileInput}
    </div>
  );
}
