import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { downloadTextFile } from '../utils/download';
import { buildDownloadFilename } from '../utils/filename';
import { formatInteger } from '../utils/format';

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
}

export const OUTPUT_TABS: readonly OutputTabInfo[] = [
  {
    id: 'ddl',
    label: 'PostgreSQL DDL',
    suffix: 'ddl',
    extension: 'sql',
    mimeType: 'text/plain',
  },
  {
    id: 'insert',
    label: 'INSERT SQL',
    suffix: 'insert',
    extension: 'sql',
    mimeType: 'text/plain',
  },
  {
    id: 'zod',
    label: 'Zod v4',
    suffix: 'zod',
    extension: 'ts',
    mimeType: 'text/plain',
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    suffix: 'types',
    extension: 'ts',
    mimeType: 'text/plain',
  },
  {
    id: 'profile',
    label: 'Profile JSON',
    suffix: 'profile',
    extension: 'json',
    mimeType: 'application/json',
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
  'w-full border border-rule-strong bg-panel px-2.5 py-2 text-sm text-ink placeholder:text-muted';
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
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setFeedback('');
  }, [activeTab]);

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
      if (
        typeof navigator.clipboard?.writeText !== 'function'
      ) {
        throw new Error('Clipboard API is unavailable.');
      }
      await navigator.clipboard.writeText(output);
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
      className="border border-rule-strong bg-panel"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule-strong px-4 py-4 sm:px-6">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            03 / Output studio
          </p>
          <h2
            id="output-studio-heading"
            className="mt-1 text-xl font-semibold tracking-tight text-ink sm:text-2xl"
          >
            Generate production-ready artifacts
          </h2>
        </div>
        <p className="max-w-lg text-xs leading-5 text-muted sm:text-right">
          Outputs update immediately from column overrides and generator
          settings. Copy or download when ready.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Generated output formats"
        className="flex overflow-x-auto border-b border-rule-strong bg-paper"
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
              className={`shrink-0 border-r border-rule px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] transition-colors ${
                isActive
                  ? 'bg-ink text-paper'
                  : 'bg-paper text-muted hover:bg-panel-strong hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id={`output-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`output-tab-${activeTab}`}
        tabIndex={0}
        className="space-y-4 p-4 sm:p-6"
      >
        {hasOptions ? (
          <div className="grid gap-3 border border-rule bg-paper p-4 sm:grid-cols-2 lg:grid-cols-4">
            {showSchemaName ? (
              <div>
                <label
                  htmlFor="schema-name-input"
                  className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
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
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] leading-4 text-muted">
                  Normalized and quoted; defaults to public when blank.
                </p>
              </div>
            ) : null}

            {showBatchSize ? (
              <div>
                <label
                  htmlFor="batch-size-input"
                  className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
                >
                  INSERT batch size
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
                <p className="mt-1 text-[11px] leading-4 text-muted">
                  Rows per INSERT statement (1–1000).
                </p>
              </div>
            ) : null}

            {showEmitEnums ? (
              <label className={`${checkboxLabelClass} self-start pt-5`}>
                <input
                  type="checkbox"
                  checked={settings.emitEnums}
                  onChange={(event) =>
                    onSettingsChange({
                      ...settings,
                      emitEnums: event.target.checked,
                    })
                  }
                  className="h-4 w-4"
                />
                Emit enum types
              </label>
            ) : null}

            {showComments ? (
              <label className={`${checkboxLabelClass} self-start pt-5`}>
                <input
                  type="checkbox"
                  checked={settings.includeComments}
                  onChange={(event) =>
                    onSettingsChange({
                      ...settings,
                      includeComments: event.target.checked,
                    })
                  }
                  className="h-4 w-4"
                />
                Include comments
              </label>
            ) : null}

            {showRls ? (
              <label className={`${checkboxLabelClass} self-start pt-5`}>
                <input
                  type="checkbox"
                  checked={settings.includeRlsStarter}
                  onChange={(event) =>
                    onSettingsChange({
                      ...settings,
                      includeRlsStarter: event.target.checked,
                    })
                  }
                  className="h-4 w-4"
                />
                RLS starter (commented)
              </label>
            ) : null}
          </div>
        ) : (
          <p className="border border-rule bg-paper px-4 py-3 text-xs leading-5 text-muted">
            Profile JSON captures locale, column types, constraints, diagnostics,
            and anomalies without generator-specific options.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void handleCopy();
            }}
            disabled={!hasOutput}
            className="border border-rule-strong bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-paper transition-colors hover:bg-accent hover:text-accent-ink disabled:cursor-not-allowed disabled:border-rule disabled:bg-panel-strong disabled:text-muted"
          >
            Copy output
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!hasOutput}
            className="border border-rule-strong bg-paper px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-panel-strong disabled:cursor-not-allowed disabled:border-rule disabled:text-muted"
          >
            Download
          </button>
          <span className="font-mono text-[11px] text-muted">
            {filename}
          </span>
          <span className="ml-auto font-mono text-[11px] tabular-nums text-muted">
            {formatInteger(lineCount)} lines ·{' '}
            {formatInteger(output.length)} chars
          </span>
        </div>

        <p role="status" aria-live="polite" className="min-h-5 text-xs text-muted">
          {feedback}
        </p>

        {outputError !== null ? (
          <div
            role="alert"
            className="border border-rule-strong bg-danger-bg px-3 py-2 text-xs leading-5 text-danger"
          >
            {outputError}
          </div>
        ) : (
          <pre
            tabIndex={0}
            aria-label={`${tabInfo.label} generated output`}
            className="max-h-[32rem] overflow-auto border border-rule-strong bg-paper p-4 font-mono text-xs leading-5 text-ink"
          >
            {output}
          </pre>
        )}
      </div>
    </section>
  );
}
