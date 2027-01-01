import { useEffect, useMemo, useState } from 'react';
import { ColumnsDesk } from './components/ColumnsDesk';
import { DataPreview } from './components/DataPreview';
import { Header } from './components/Header';
import type { Theme } from './components/Header';
import { InputDesk } from './components/InputDesk';
import { OutputStudio } from './components/OutputStudio';
import type { OutputSettings, OutputTab } from './components/OutputStudio';
import { PrivacyDialog } from './components/PrivacyDialog';
import { normalizeTableIdentifier } from './core/identifiers';
import { generateProfileJson } from './core/generators/profile-json';
import { generateSqlDdl } from './core/generators/sql-ddl';
import { generateSqlInsert } from './core/generators/sql-insert';
import { generateTypeScript } from './core/generators/typescript';
import { generateZodSchema } from './core/generators/zod';
import type { Delimiter, Encoding, LocaleId } from './core/types';
import type { SampleDataset } from './data/samples';
import { useCsvWorker } from './hooks/useCsvWorker';
import { applyColumnOverrides } from './utils/columns';
import type { ColumnOverrideMap } from './utils/columns';
import { deriveTableNameFromFilename } from './utils/filename';
import { formatDuration, formatInteger, formatPercent } from './utils/format';
import { getSourceByteLength } from './workers/protocol';
import type { CsvWorkerSource } from './workers/protocol';

const LARGE_FILE_THRESHOLD_BYTES = 25 * 1024 * 1024;
const PREVIEW_ROW_LIMIT = 50;
const EMPTY_OVERRIDES: ColumnOverrideMap = {};
const DEFAULT_SETTINGS: OutputSettings = {
  schemaName: 'public',
  batchSize: 100,
  emitEnums: true,
  includeComments: true,
  includeRlsStarter: false,
};

function describeDelimiter(delimiter: Delimiter): string {
  switch (delimiter) {
    case ',':
      return 'Comma';
    case ';':
      return 'Semicolon';
    case '\t':
      return 'Tab';
    case '|':
      return 'Pipe';
  }
}

export default function App() {
  const [theme, setTheme] = useState<Theme>('light');
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const {
    status,
    progress,
    result: analysis,
    error,
    analyze,
    cancel,
    reset,
  } = useCsvWorker();

  const [source, setSource] = useState<CsvWorkerSource | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [tableName, setTableName] = useState('csv_import');
  const [encoding, setEncoding] = useState<Encoding>('utf-8');
  const [delimiter, setDelimiter] = useState<Delimiter | 'auto'>('auto');
  const [locale, setLocale] = useState<LocaleId>('auto');
  const [inputError, setInputError] = useState<string | null>(null);
  const [activeOutput, setActiveOutput] = useState<OutputTab>('ddl');
  const [settings, setSettings] = useState<OutputSettings>(DEFAULT_SETTINGS);
  const [overrideState, setOverrideState] = useState<{
    runId: string | null;
    overrides: ColumnOverrideMap;
  }>({
    runId: null,
    overrides: EMPTY_OVERRIDES,
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const sourceBytes = useMemo(
    () => (source === null ? null : getSourceByteLength(source)),
    [source],
  );
  const largeFileWarning =
    sourceBytes !== null && sourceBytes > LARGE_FILE_THRESHOLD_BYTES;

  const effectiveTableName =
    tableName.trim().length > 0 ? tableName : 'csv_import';
  const downloadBaseName = normalizeTableIdentifier(
    effectiveTableName,
    'csv_import',
  );

  const activeOverrides: ColumnOverrideMap =
    analysis !== null && overrideState.runId === analysis.runId
      ? overrideState.overrides
      : EMPTY_OVERRIDES;

  const projectedColumns = useMemo(
    () =>
      analysis === null
        ? []
        : applyColumnOverrides(analysis.result.columns, activeOverrides),
    [analysis, activeOverrides],
  );

  const generated = useMemo(() => {
    if (analysis === null || projectedColumns.length === 0) {
      return { output: '', error: null as string | null };
    }
    const generationTableName = effectiveTableName;
    const schemaName = settings.schemaName.trim() || 'public';
    try {
      let output = '';
      switch (activeOutput) {
        case 'ddl':
          output = generateSqlDdl(projectedColumns, {
            tableName: generationTableName,
            schemaName,
            emitEnums: settings.emitEnums,
            includeComments: settings.includeComments,
            includeRlsStarter: settings.includeRlsStarter,
          });
          break;
        case 'insert':
          output = generateSqlInsert(analysis.parsed, projectedColumns, {
            tableName: generationTableName,
            schemaName,
            batchSize: settings.batchSize,
            includeComments: settings.includeComments,
          });
          break;
        case 'zod':
          output = generateZodSchema(projectedColumns, {
            tableName: generationTableName,
            emitEnums: settings.emitEnums,
            includeComments: settings.includeComments,
          });
          break;
        case 'typescript':
          output = generateTypeScript(projectedColumns, {
            tableName: generationTableName,
            emitEnums: settings.emitEnums,
            includeComments: settings.includeComments,
          });
          break;
        case 'profile':
          output = generateProfileJson(
            { ...analysis.result, columns: projectedColumns },
            { tableName: generationTableName, schemaName },
          );
          break;
      }
      return { output, error: null as string | null };
    } catch (generationError) {
      return {
        output: '',
        error:
          generationError instanceof Error
            ? generationError.message
            : 'Could not generate output from the current settings.',
      };
    }
  }, [
    analysis,
    projectedColumns,
    activeOutput,
    effectiveTableName,
    settings,
  ]);

  const startAnalysis = (
    nextSource: CsvWorkerSource,
    options: {
      label: string;
      tableName: string;
      encoding: Encoding;
      delimiter: Delimiter | 'auto';
      locale: LocaleId;
    },
  ): void => {
    setInputError(null);
    setSource(nextSource);
    setSourceLabel(options.label);
    setTableName(options.tableName);
    setEncoding(options.encoding);
    setDelimiter(options.delimiter);
    setLocale(options.locale);
    analyze({
      source: nextSource,
      options: {
        encoding: options.encoding,
        delimiter: options.delimiter,
        locale: options.locale,
        tableName: options.tableName.trim() || 'csv_import',
      },
    });
  };

  const handleFileSelected = async (file: File): Promise<void> => {
    setInputError(null);
    try {
      const buffer = await file.arrayBuffer();
      startAnalysis(
        { kind: 'bytes', bytes: buffer },
        {
          label: file.name,
          tableName: deriveTableNameFromFilename(file.name),
          encoding,
          delimiter,
          locale,
        },
      );
    } catch {
      setInputError(
        'Could not read the selected file. Check browser file permissions and try again.',
      );
    }
  };

  const handlePasteSubmit = (text: string): void => {
    startAnalysis(
      { kind: 'text', text },
      {
        label: 'Pasted CSV text',
        tableName: deriveTableNameFromFilename('pasted-data.csv'),
        encoding,
        delimiter,
        locale,
      },
    );
  };

  const handleLoadSample = (sample: SampleDataset): void => {
    startAnalysis(
      { kind: 'text', text: sample.content },
      {
        label: sample.name,
        tableName: deriveTableNameFromFilename(sample.filename),
        encoding: 'utf-8',
        delimiter: sample.delimiterHint,
        locale: sample.localeHint,
      },
    );
  };

  const handleReinspect = (): void => {
    if (source === null) {
      return;
    }
    setInputError(null);
    analyze({
      source,
      options: {
        encoding,
        delimiter,
        locale,
        tableName: effectiveTableName,
      },
    });
  };

  const handleClear = (): void => {
    reset();
    setSource(null);
    setSourceLabel(null);
    setInputError(null);
    setTableName('csv_import');
    setEncoding('utf-8');
    setDelimiter('auto');
    setLocale('auto');
    setSettings(DEFAULT_SETTINGS);
    setActiveOutput('ddl');
    setOverrideState({ runId: null, overrides: EMPTY_OVERRIDES });
  };

  const handleOverridesChange = (nextOverrides: ColumnOverrideMap): void => {
    if (analysis === null) {
      return;
    }
    setOverrideState({
      runId: analysis.runId,
      overrides: nextOverrides,
    });
  };

  const hasWorkspace =
    source !== null || analysis !== null || inputError !== null;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header
        theme={theme}
        onToggleTheme={() =>
          setTheme((previous) => (previous === 'light' ? 'dark' : 'light'))
        }
        onOpenPrivacy={() => setPrivacyOpen(true)}
      />

      <main
        id="workspace"
        className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10"
      >
        <InputDesk
          tableName={tableName}
          onTableNameChange={setTableName}
          encoding={encoding}
          onEncodingChange={setEncoding}
          delimiter={delimiter}
          onDelimiterChange={setDelimiter}
          locale={locale}
          onLocaleChange={setLocale}
          onFileSelected={(file) => {
            void handleFileSelected(file);
          }}
          onPasteSubmit={handlePasteSubmit}
          onLoadSample={handleLoadSample}
          onReinspect={handleReinspect}
          onCancel={cancel}
          onClear={handleClear}
          status={status}
          progress={progress}
          error={error}
          inputError={inputError}
          sourceLabel={sourceLabel}
          sourceBytes={sourceBytes}
          canReinspect={source !== null && status !== 'running'}
          hasWorkspace={hasWorkspace}
          largeFileWarning={largeFileWarning}
        />

        {analysis !== null ? (
          <>
            <section
              aria-label="Inspection summary"
              className="border border-rule-strong bg-panel"
            >
              <div className="grid grid-cols-2 gap-px bg-rule sm:grid-cols-3 lg:grid-cols-6">
                <div className="bg-panel px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Rows
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink">
                    {formatInteger(analysis.parsed.rows.length)}
                  </p>
                </div>
                <div className="bg-panel px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Columns
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink">
                    {formatInteger(analysis.parsed.headers.length)}
                  </p>
                </div>
                <div className="bg-panel px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Delimiter
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-ink">
                    {describeDelimiter(analysis.parsed.delimiter)}
                    {analysis.parsed.requestedDelimiter === 'auto' ? (
                      <span className="ml-1 text-[10px] font-normal text-muted">
                        auto
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className="bg-panel px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Encoding
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-ink">
                    {analysis.parsed.encoding}
                    {analysis.parsed.hadBom ? (
                      <span className="ml-1 text-[10px] font-normal text-muted">
                        BOM
                      </span>
                    ) : null}
                  </p>
                </div>
                <div
                  className="bg-panel px-4 py-3"
                  title={analysis.result.locale.rationale.join(' ')}
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Locale
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-ink">
                    {analysis.result.locale.id}
                    <span className="ml-1 text-[10px] font-normal tabular-nums text-muted">
                      {analysis.result.locale.dateOrder} ·{' '}
                      {formatPercent(analysis.result.locale.confidence * 100, 0)}
                    </span>
                  </p>
                </div>
                <div className="bg-panel px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Worker time
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink">
                    {formatDuration(analysis.stats.elapsedMs)}
                  </p>
                </div>
              </div>
              {analysis.parsed.issues.length > 0 ? (
                <div className="border-t border-rule bg-warn-bg px-4 py-2 text-xs leading-5 text-warn sm:px-6">
                  {formatInteger(analysis.parsed.issues.length)} parser issue
                  {analysis.parsed.issues.length === 1 ? '' : 's'} reported.
                  {analysis.parsed.issues[0] !== undefined
                    ? ` First issue: ${analysis.parsed.issues[0].message}`
                    : ''}
                </div>
              ) : null}
            </section>

            <ColumnsDesk
              columns={projectedColumns}
              overrides={activeOverrides}
              onOverridesChange={handleOverridesChange}
              totalRows={analysis.parsed.rows.length}
            />

            <DataPreview
              rows={analysis.parsed.rows.slice(0, PREVIEW_ROW_LIMIT)}
              totalRows={analysis.parsed.rows.length}
              columns={projectedColumns}
              previewLimit={PREVIEW_ROW_LIMIT}
            />

            <OutputStudio
              activeTab={activeOutput}
              onTabChange={setActiveOutput}
              output={generated.output}
              outputError={generated.error}
              settings={settings}
              onSettingsChange={setSettings}
              downloadBaseName={downloadBaseName}
            />
          </>
        ) : (
          <section
            aria-live="polite"
            className="border border-dashed border-rule-strong bg-panel px-6 py-10 text-center"
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              {status === 'running'
                ? 'Local worker active'
                : status === 'error'
                  ? 'Inspection needs attention'
                  : status === 'cancelled'
                    ? 'Inspection cancelled'
                    : 'Waiting for CSV'}
            </p>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-ink sm:text-xl">
              {status === 'running'
                ? `Inspecting CSV locally — ${progress?.percent ?? 0}%`
                : status === 'error'
                  ? 'Review the error above, then adjust the source or settings.'
                  : status === 'cancelled'
                    ? 'The worker was terminated. Re-inspect or load another source.'
                    : 'Drop a file, paste text, or load a sample to open the inspection desk.'}
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-muted">
              Parsing, profiling, and schema generation stay inside this browser
              tab. Columns, anomaly previews, and generated artifacts appear
              here.
            </p>
          </section>
        )}
      </main>

      <footer className="mt-8 border-t border-rule-strong bg-paper">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted sm:px-6 lg:px-8">
          <p>csv2schema — local-only CSV inspection.</p>
          <p className="font-mono uppercase tracking-[0.08em]">
            No uploads · No storage · No telemetry
          </p>
        </div>
      </footer>

      <PrivacyDialog
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
      />
    </div>
  );
}
