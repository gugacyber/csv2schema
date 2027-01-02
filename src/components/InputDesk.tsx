import { useRef, useState } from 'react';
import type { DragEvent, KeyboardEvent } from 'react';
import {
  ArrowClockwise,
  FileText,
  Trash,
  UploadSimple,
  Warning,
  X,
} from '@phosphor-icons/react';
import type { Delimiter, Encoding, LocaleId } from '../core/types';
import { SAMPLE_DATASETS } from '../data/samples';
import type { SampleDataset } from '../data/samples';
import type { CsvWorkerStatus } from '../hooks/useCsvWorker';
import type {
  WorkerErrorPayload,
  WorkerProgressMessage,
} from '../workers/protocol';
import { formatBytes } from '../utils/format';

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
  hasWorkspace: boolean;
  largeFileWarning: boolean;
}

const selectClass =
  'w-full border border-rule-strong bg-paper px-2.5 py-2 text-sm text-ink';
const inputClass =
  'w-full border border-rule-strong bg-paper px-2.5 py-2 text-sm text-ink placeholder:text-muted';
const labelClass = 'mb-1 block text-xs font-medium text-muted';
const actionButtonClass =
  'inline-flex items-center gap-1.5 border border-rule-strong bg-paper px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-panel-strong disabled:cursor-not-allowed disabled:border-rule disabled:text-muted';

const INPUT_MODES = ['upload', 'paste'] as const;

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
  hasWorkspace,
  largeFileWarning,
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
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % INPUT_MODES.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex =
        (currentIndex - 1 + INPUT_MODES.length) % INPUT_MODES.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = INPUT_MODES.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const nextMode = INPUT_MODES[nextIndex];
    if (nextMode === undefined) {
      return;
    }
    setInputMode(nextMode);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      aria-labelledby="input-desk-heading"
      className="border border-rule-strong bg-panel"
    >
      <div className="border-b border-rule-strong px-4 py-4 sm:px-6">
        <h2
          id="input-desk-heading"
          className="text-xl font-semibold tracking-tight text-ink sm:text-2xl"
        >
          Import CSV
        </h2>
      </div>

      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-5">
          <div>
            <div
              role="tablist"
              aria-label="CSV input method"
              className="flex border-b border-rule-strong"
            >
              <button
                ref={(node) => {
                  tabRefs.current[0] = node;
                }}
                type="button"
                role="tab"
                id="upload-tab"
                aria-selected={inputMode === 'upload'}
                aria-controls="upload-panel"
                tabIndex={inputMode === 'upload' ? 0 : -1}
                onClick={() => setInputMode('upload')}
                onKeyDown={(event) => handleTabKeyDown(event, 0)}
                className={`-mb-px inline-flex items-center gap-1.5 border border-b-0 px-4 py-2 text-xs font-medium transition-colors ${
                  inputMode === 'upload'
                    ? 'border-rule-strong bg-paper text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                <UploadSimple size={15} weight="regular" aria-hidden="true" />
                Upload file
              </button>
              <button
                ref={(node) => {
                  tabRefs.current[1] = node;
                }}
                type="button"
                role="tab"
                id="paste-tab"
                aria-selected={inputMode === 'paste'}
                aria-controls="paste-panel"
                tabIndex={inputMode === 'paste' ? 0 : -1}
                onClick={() => setInputMode('paste')}
                onKeyDown={(event) => handleTabKeyDown(event, 1)}
                className={`-mb-px inline-flex items-center gap-1.5 border border-b-0 px-4 py-2 text-xs font-medium transition-colors ${
                  inputMode === 'paste'
                    ? 'border-rule-strong bg-paper text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                <FileText size={15} weight="regular" aria-hidden="true" />
                Paste CSV
              </button>
            </div>

            {inputMode === 'upload' ? (
              <div
                id="upload-panel"
                role="tabpanel"
                aria-labelledby="upload-tab"
                className="pt-4"
              >
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center gap-3 border border-dashed px-4 py-8 text-center transition-colors ${
                    isDragging
                      ? 'border-accent bg-panel-strong'
                      : 'border-rule-strong bg-paper'
                  }`}
                >
                  <UploadSimple
                    size={16}
                    weight="regular"
                    aria-hidden="true"
                    className="text-muted"
                  />
                  <p className="text-sm font-medium text-ink">
                    Drop a CSV file here
                  </p>
                  <p className="text-xs leading-5 text-muted">
                    CSV, TSV, or delimited text. Encodings supported: UTF-8 and
                    Windows-1252.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 border border-rule-strong bg-ink px-4 py-2 text-xs font-medium text-paper transition-colors hover:bg-accent hover:text-accent-ink"
                  >
                    <UploadSimple
                      size={15}
                      weight="regular"
                      aria-hidden="true"
                    />
                    Choose CSV file
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
                    onChange={handleFileChange}
                    className="hidden"
                    aria-label="Choose a CSV file from your device"
                  />
                </div>
              </div>
            ) : (
              <div
                id="paste-panel"
                role="tabpanel"
                aria-labelledby="paste-tab"
                className="space-y-3 pt-4"
              >
                <label htmlFor="paste-csv-text" className={labelClass}>
                  CSV text
                </label>
                <textarea
                  id="paste-csv-text"
                  value={pasteText}
                  onChange={(event) => setPasteText(event.target.value)}
                  rows={8}
                  spellCheck={false}
                  placeholder="Paste CSV including the header row..."
                  className="w-full resize-y border border-rule-strong bg-paper p-3 font-mono text-xs leading-5 text-ink placeholder:text-muted"
                />
                <button
                  type="button"
                  disabled={pasteText.trim().length === 0}
                  onClick={() => onPasteSubmit(pasteText)}
                  className="inline-flex items-center gap-1.5 border border-rule-strong bg-ink px-4 py-2 text-xs font-medium text-paper transition-colors hover:bg-accent hover:text-accent-ink disabled:cursor-not-allowed disabled:border-rule disabled:bg-panel-strong disabled:text-muted"
                >
                  <FileText size={15} weight="regular" aria-hidden="true" />
                  Inspect pasted CSV
                </button>
              </div>
            )}
          </div>

          {sourceLabel !== null ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-rule bg-paper px-3 py-2 text-xs">
              <span className="min-w-0 break-all text-ink">
                <span className="font-semibold">Source:</span> {sourceLabel}
              </span>
              {sourceBytes !== null ? (
                <span className="font-mono tabular-nums text-muted">
                  {formatBytes(sourceBytes)}
                </span>
              ) : null}
            </div>
          ) : null}

          {largeFileWarning ? (
            <div
              role="status"
              className="flex items-start gap-2 border border-rule-strong bg-warn-bg px-3 py-2 text-xs leading-5 text-warn"
            >
              <Warning
                size={15}
                weight="regular"
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              <p>
                Large file warning: this source is larger than 25 MB. Processing
                remains local, but parsing may take a while and use significant
                memory. The data preview is capped at 50 rows while outputs
                cover all rows.
              </p>
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-xs font-medium text-muted">
              Synthetic samples
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {SAMPLE_DATASETS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onLoadSample(sample)}
                  className="flex h-full flex-col gap-1 border border-rule-strong bg-paper p-3 text-left transition-colors hover:bg-panel-strong"
                >
                  <span className="text-sm font-semibold text-ink">
                    {sample.name}
                  </span>
                  <span className="text-xs leading-5 text-muted">
                    {sample.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-rule pt-4">
            {sourceLabel !== null ? (
              <button
                type="button"
                onClick={onReinspect}
                disabled={!canReinspect || isRunning}
                className={actionButtonClass}
              >
                <ArrowClockwise
                  size={15}
                  weight="regular"
                  aria-hidden="true"
                />
                Re-inspect CSV
              </button>
            ) : null}
            {isRunning ? (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1.5 border border-rule-strong bg-danger-bg px-3 py-2 text-xs font-medium text-danger transition-colors hover:bg-danger hover:text-paper"
              >
                <X size={15} weight="regular" aria-hidden="true" />
                Cancel
              </button>
            ) : null}
            {hasWorkspace ? (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1.5 border border-rule bg-transparent px-3 py-2 text-xs font-medium text-muted transition-colors hover:border-rule-strong hover:text-ink"
              >
                <Trash size={15} weight="regular" aria-hidden="true" />
                Clear workspace
              </button>
            ) : null}
          </div>

          <div aria-live="polite" className="min-h-0">
            {isRunning ? (
              <div className="space-y-2 border border-rule-strong bg-paper p-3">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span role="status" className="text-ink">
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
                  className="editorial-progress w-full"
                >
                  {progress?.percent ?? 0}%
                </progress>
              </div>
            ) : null}
          </div>

          {inputError !== null ? (
            <div
              role="alert"
              className="border border-rule-strong bg-danger-bg px-3 py-2 text-xs leading-5 text-danger"
            >
              {inputError}
            </div>
          ) : null}

          {error !== null ? (
            <div
              role="alert"
              className="border border-rule-strong bg-danger-bg px-3 py-2 text-xs leading-5 text-danger"
            >
              <span className="font-mono font-semibold">{error.code}:</span>{' '}
              {error.message}
              {error.details !== undefined ? (
                <span className="mt-1 block text-danger">{error.details}</span>
              ) : null}
            </div>
          ) : null}

          {status === 'cancelled' ? (
            <div
              role="status"
              className="border border-rule bg-paper px-3 py-2 text-xs leading-5 text-muted"
            >
              Inspection cancelled. The local worker was terminated; your source
              remains in memory until you clear it or close the tab.
            </div>
          ) : null}
        </div>

        <div className="min-w-0">
          <div className="space-y-3 border border-rule bg-paper p-4">
            <p className="border-b border-rule pb-2 text-xs font-semibold text-ink">
              Inspection settings
            </p>

            <div className="space-y-3">
              <div>
                <label htmlFor="table-name-input" className={labelClass}>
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
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="encoding-select" className={labelClass}>
                    Encoding
                  </label>
                  <select
                    id="encoding-select"
                    value={encoding}
                    onChange={(event) =>
                      onEncodingChange(event.target.value as Encoding)
                    }
                    className={selectClass}
                  >
                    <option value="utf-8">UTF-8</option>
                    <option value="windows-1252">Windows-1252</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="delimiter-select" className={labelClass}>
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
                    className={selectClass}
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
                <label htmlFor="locale-select" className={labelClass}>
                  Locale
                </label>
                <select
                  id="locale-select"
                  value={locale}
                  onChange={(event) =>
                    onLocaleChange(event.target.value as LocaleId)
                  }
                  className={selectClass}
                >
                  <option value="auto">Auto-detect</option>
                  <option value="en-US">English (en-US)</option>
                  <option value="pt-BR">Portuguese / Brazil (pt-BR)</option>
                  <option value="eu">European (EU)</option>
                  <option value="iso">ISO 8601</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
