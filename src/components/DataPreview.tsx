import { useMemo, useState } from 'react';
import type { ColumnProfile, ParsedRow } from '../core/types';
import { formatInteger } from '../utils/format';
import { ChevronDownIcon, FlagIcon } from './Icons';

interface DataPreviewProps {
  rows: readonly ParsedRow[];
  totalRows: number;
  columns: readonly ColumnProfile[];
  previewLimit?: number;
}

export function DataPreview({
  rows,
  totalRows,
  columns,
  previewLimit = 50,
}: DataPreviewProps) {
  const [isOpen, setIsOpen] = useState(true);

  const anomalyReasons = useMemo(() => {
    const reasons = new Map<string, string>();
    for (const column of columns) {
      for (const anomaly of column.anomalies) {
        reasons.set(`${anomaly.rowNumber}:${column.index}`, anomaly.reason);
      }
    }
    return reasons;
  }, [columns]);

  const previewRows = rows.slice(0, previewLimit);
  const isCapped = totalRows > previewRows.length;
  let flaggedCellsInPreview = 0;
  for (const row of previewRows) {
    for (const column of columns) {
      if (anomalyReasons.has(`${row.rowNumber}:${column.index}`)) {
        flaggedCellsInPreview += 1;
      }
    }
  }

  return (
    <section
      aria-labelledby="data-preview-heading"
      className="overflow-hidden rounded-lg border border-rule bg-panel shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div>
          <h2
            id="data-preview-heading"
            className="text-base font-semibold tracking-tight text-ink"
          >
            Preview
          </h2>
          <p className="mt-0.5 text-xs leading-5 text-muted">
            Showing{' '}
            <span className="font-mono tabular-nums">
              {formatInteger(previewRows.length)}
            </span>{' '}
            of{' '}
            <span className="font-mono tabular-nums">
              {formatInteger(totalRows)}
            </span>{' '}
            rows.{' '}
            {flaggedCellsInPreview > 0
              ? `${formatInteger(flaggedCellsInPreview)} flagged cell${flaggedCellsInPreview === 1 ? '' : 's'} highlighted.`
              : 'No flagged cells in this preview.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((previous) => !previous)}
          aria-expanded={isOpen}
          aria-controls="data-preview-panel"
          className="inline-flex items-center gap-1.5 rounded-md border border-rule bg-panel px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-panel-strong"
        >
          {isOpen ? 'Hide preview' : 'Show preview'}
          <ChevronDownIcon
            className={`h-3.5 w-3.5 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {isOpen ? (
        <div id="data-preview-panel">
          <div className="border-t border-rule bg-panel-strong px-4 py-2 text-xs leading-5 text-muted sm:px-5">
            {isCapped
              ? `Preview is capped at ${previewLimit} rows. Copy, download, and SQL outputs still include all ${formatInteger(totalRows)} rows.`
              : `Showing all ${formatInteger(totalRows)} data rows.`}{' '}
            Anomaly flags use the original column profiling.
          </div>

          {previewRows.length === 0 ? (
            <p className="border-t border-rule px-4 py-6 text-sm text-muted sm:px-5">
              The CSV has headers but no data rows.
            </p>
          ) : (
            <div className="max-h-[30rem] overflow-auto border-t border-rule">
              <table className="w-full min-w-max border-collapse text-left text-xs">
                <caption className="sr-only">
                  Bounded CSV data preview with anomaly cells highlighted.
                </caption>
                <thead className="sticky top-0 z-10 bg-panel-strong">
                  <tr className="text-muted">
                    <th
                      scope="col"
                      className="border-b border-rule px-3 py-2 font-medium"
                    >
                      CSV row
                    </th>
                    {columns.map((column) => (
                      <th
                        key={column.index}
                        scope="col"
                        className="border-b border-l border-rule px-3 py-2 font-medium"
                      >
                        {column.originalHeader.trim().length > 0
                          ? column.originalHeader
                          : column.sqlName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row) => (
                    <tr key={row.rowNumber} className="border-b border-rule">
                      <th
                        scope="row"
                        className="sticky left-0 bg-panel px-3 py-2 text-left font-mono font-normal tabular-nums text-muted"
                      >
                        {formatInteger(row.rowNumber)}
                      </th>
                      {columns.map((column) => {
                        const rawValue = row.values[column.index] ?? '';
                        const anomalyReason = anomalyReasons.get(
                          `${row.rowNumber}:${column.index}`,
                        );
                        const isAnomaly = anomalyReason !== undefined;
                        return (
                          <td
                            key={column.index}
                            className={`border-l border-rule px-3 py-2 align-top font-mono text-xs ${
                              isAnomaly
                                ? 'bg-danger-bg text-danger'
                                : 'text-ink'
                            }`}
                          >
                            <div className="max-w-[16rem] whitespace-pre-wrap break-words">
                              {rawValue.length > 0 ? (
                                rawValue
                              ) : (
                                <span className="text-muted">(empty)</span>
                              )}
                              {isAnomaly ? (
                                <>
                                  <FlagIcon
                                    className="ml-1 inline h-3.5 w-3.5 align-text-bottom"
                                    aria-hidden="true"
                                  />
                                  <span className="sr-only">
                                    {' '}
                                    Flagged as anomaly: {anomalyReason}
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
