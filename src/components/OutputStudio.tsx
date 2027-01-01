import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { downloadTextFile } from '../utils/download';
import { buildDownloadFilename } from '../utils/filename';
import { formatInteger } from '../utils/format';
import { CodeViewer } from './CodeViewer';
import type { CodeLanguage } from './CodeViewer';
import { CheckIcon, CodeIcon, CopyIcon, DownloadIcon } from './Icons';

export type OutputTab = 'ddl' | 'insert' | 'zod' | 'typescript' | 'profile';

export interface OutputSettings {
  schemaName: string;
  batchSize: number;
  emitEnums: boolean;
  includeComments: boolean;
  includeRlsStarter: boolean;
}

interface OutputTabInfo {
  id: OutputTab;
  label: string;
  suffix: string;
  extension: string;
  mimeType: string;
  language: CodeLanguage;
}

export const OUTPUT_TABS: readonly OutputTabInfo[] = [
  {
    id: 'ddl',
    label: 'PostgreSQL DDL',
    suffix: 'ddl',
    extension: 'sql',
    mimeType: 'text/plain',
    language: 'sql',
  },
  {
    id: 'insert',
    label: 'INSERT SQL',
    suffix: 'insert',
    extension: 'sql',
    mimeType: 'text/plain',
    language: 'sql',
  },
  {
    id: 'zod',
    label: 'Zod v4',
    suffix: 'zod',
    extension: 'ts',
    mimeType: 'text/plain',
    language: 'typescript',
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    suffix: 'types',
    extension: 'ts',
    mimeType: 'text/plain',
    language: 'typescript',
  },
  {
    id: 'profile',
    label: 'Profile JSON',
    suffix: 'profile',
    extension: 'json',
    mimeType: 'application/json',
    language: 'json',
  },
];

interface OutputStudioProps {
  activeTab: OutputTab;
  onTabChange: (tab: OutputTab) => void;
  output: string;
  outputError: string | null;
  settings: OutputSettings;
  onSettingsChange: (next: OutputSettings) => void;
  downloadBaseName: string;
}

const inputClass =
  'w-full rounded-md border border-rule bg-panel px-2.5 py-1.5 text-xs text-ink placeholder:text-muted transition-colors hover:border-rule-strong focus:border-accent';
const checkboxLabelClass =
  'flex items-center gap-2 text-xs font-medium leading-5 text-ink';

export function OutputStudio({
  activeTab,
  onTabChange,
  output,
  outputError,
  settings,
  onSettingsChange,
  downloadBaseName,
}: OutputStudioProps) {
  const [feedback, setFeedback] = useState('');
  const [copied, setCopied] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setFeedback('');
    setCopied(false);
  }, [activeTab]);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timeout = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const tabInfo =
    OUTPUT_TABS.find((candidate) => candidate.id === activeTab) ?? OUTPUT_TABS[0]!;

  const filename = buildDownloadFilename(
    downloadBaseName,
    tabInfo.suffix,
    tabInfo.extension,
  );
  const hasOutput = outputError === null && output.length > 0;
  const lineCount = hasOutput
    ? output.replace(/\n$/, '').split('\n').length
    : 0;

  const showSchemaName =
    activeTab === 'ddl' || activeTab === 'insert' || activeTab === 'profile';
  const showBatchSize = activeTab === 'insert';
  const showEmitEnums =
    activeTab === 'ddl' || activeTab === 'zod' || activeTab === 'typescript';
  const showComments =
    activeTab === 'ddl' ||
    activeTab === 'insert' ||
    activeTab === 'zod' ||
    activeTab === 'typescript';
  const showRls = activeTab === 'ddl';
  const hasOptions =
    showSchemaName || showBatchSize || showEmitEnums || showComments || showRls;

  const handleCopy = async (): Promise<void> => {
    if (!hasOutput) {
      return;
    }
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') {
        throw new Error('Clipboard API is unavailable.');
      }
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setFeedback(`Copied ${tabInfo.label} output to the clipboard.`);
    } catch {
      setFeedback(
        'Copy failed in this browser context. Select the code pane and copy manually.',
      );
    }
  };

  const handleDownload = (): void => {
    if (!hasOutput) {
      return;
    }
    try {
      downloadTextFile(filename, output, tabInfo.mimeType);
      setFeedback(`Downloaded ${filename}.`);
    } catch {
      setFeedback('Download failed in this browser context.');
    }
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ): void => {
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % OUTPUT_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + OUTPUT_TABS.length) % OUTPUT_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = OUTPUT_TABS.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const nextTab = OUTPUT_TABS[nextIndex];
    if (nextTab === undefined) {
      return;
    }
    onTabChange(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      aria-labelledby="output-studio-heading"
      className="overflow-hidden rounded-lg border border-rule bg-panel shadow-sm"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 px-4 py-4 sm:px-5">
        <div>
          <h2
            id="output-studio-heading"
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-ink"
          >
            <CodeIcon className="h-4 w-4 text-muted" />
            Output
          </h2>
          <p className="mt-0.5 text-xs leading-5 text-muted">
            Updates immediately from column overrides and settings.
          </p>
        </div>
        <p className="font-mono text-[11px] text-muted">{filename}</p>
      </div>

      <div className="mx-4 mb-4 overflow-hidden rounded-md border border-rule sm:mx-5 sm:mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-panel-strong/60 px-2 py-1.5">
          <div
            role="tablist"
            aria-label="Generated output formats"
            className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto"
          >
            {OUTPUT_TABS.map((tab, index) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  id={`output-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`output-panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => onTabChange(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-panel text-ink shadow-sm'
                      : 'text-muted hover:bg-panel/70 hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                void handleCopy();
              }}
              disabled={!hasOutput}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-rule bg-panel px-2 text-xs font-medium text-ink transition-colors hover:bg-panel-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copied ? (
                <CheckIcon className="h-3.5 w-3.5 text-success" />
              ) : (
                <CopyIcon className="h-3.5 w-3.5" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!hasOutput}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-rule bg-panel px-2 text-xs font-medium text-ink transition-colors hover:bg-panel-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              Download
            </button>
          </div>
        </div>

        {hasOptions ? (
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2 border-b border-rule bg-panel px-3 py-2.5">
            {showSchemaName ? (
              <div className="w-32">
                <label
                  htmlFor="schema-name-input"
                  className="mb-1 block text-[11px] font-medium text-muted"
                >
                  Schema name
                </label>
                <input
                  id="schema-name-input"
                  type="text"
                  value={settings.schemaName}
                  onChange={(event) =>
                    onSettingsChange({
                      ...settings,
                      schemaName: event.target.value,
                    })
                  }
                  maxLength={80}
                  spellCheck={false}
                  placeholder="public"
                  title="Defaults to public when blank"
                  className={`${inputClass} font-mono`}
                />
              </div>
            ) : null}

            {showBatchSize ? (
              <div className="w-28">
                <label
                  htmlFor="batch-size-input"
                  className="mb-1 block text-[11px] font-medium text-muted"
                >
                  Batch size
                </label>
                <input
                  id="batch-size-input"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={settings.batchSize}
                  onChange={(event) => {
                    const parsed = Number(event.target.value);
                    if (!Number.isFinite(parsed)) {
                      return;
                    }
                    onSettingsChange({
                      ...settings,
                      batchSize: Math.min(1000, Math.max(1, Math.trunc(parsed))),
                    });
                  }}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            ) : null}

            {showEmitEnums ? (
              <label className={`${checkboxLabelClass} pb-1.5`}>
                <input
                  type="checkbox"
                  checked={settings.emitEnums}
                  onChange={(event) =>
                    onSettingsChange({
                      ...settings,
                      emitEnums: event.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5"
                />
                Emit enums
              </label>
            ) : null}

            {showComments ? (
              <label className={`${checkboxLabelClass} pb-1.5`}>
                <input
                  type="checkbox"
                  checked={settings.includeComments}
                  onChange={(event) =>
                    onSettingsChange({
                      ...settings,
                      includeComments: event.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5"
                />
                Comments
              </label>
            ) : null}

            {showRls ? (
              <label className={`${checkboxLabelClass} pb-1.5`}>
                <input
                  type="checkbox"
                  checked={settings.includeRlsStarter}
                  onChange={(event) =>
                    onSettingsChange({
                      ...settings,
                      includeRlsStarter: event.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5"
                />
                RLS starter
              </label>
            ) : null}
          </div>
        ) : (
          <p className="border-b border-rule bg-panel px-3 py-2.5 text-xs leading-5 text-muted">
            Profile JSON captures locale, column types, constraints, diagnostics,
            and anomalies.
          </p>
        )}

        <div
          id={`output-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`output-tab-${activeTab}`}
        >
          {outputError !== null ? (
            <div
              role="alert"
              className="bg-danger-bg px-4 py-3 text-xs leading-5 text-danger"
            >
              {outputError}
            </div>
          ) : (
            <CodeViewer
              code={output}
              language={tabInfo.language}
              label={`${tabInfo.label} generated output`}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-rule bg-panel px-3 py-1.5 text-[11px] text-muted">
          <span role="status" aria-live="polite" className="min-w-0 truncate">
            {feedback}
          </span>
          <span className="ml-auto font-mono tabular-nums">
            {formatInteger(lineCount)} lines · {formatInteger(output.length)}{' '}
            chars
          </span>
        </div>
      </div>
    </section>
  );
}
