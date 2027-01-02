import { Fragment, useState } from 'react';
import { CaretDown, CaretRight, Warning } from '@phosphor-icons/react';
import type { ColumnProfile, ColumnTypeKind } from '../core/types';
import type { ColumnOverrideMap } from '../utils/columns';
import {
  COLUMN_TYPE_OPTIONS,
  updateColumnOverride,
} from '../utils/columns';
import { formatInteger, formatPercent } from '../utils/format';

interface ColumnsDeskProps {
  columns: readonly ColumnProfile[];
  overrides: ColumnOverrideMap;
  onOverridesChange: (next: ColumnOverrideMap) => void;
  totalRows: number;
}

const checkboxClass = 'h-4 w-4 cursor-pointer';

export function ColumnsDesk({
  columns,
  overrides,
  onOverridesChange,
  totalRows,
}: ColumnsDeskProps) {
  const [expandedIndexes, setExpandedIndexes] = useState<ReadonlySet<number>>(
    new Set(),
  );

  const sampledColumn = columns.find((column) => column.usedSample);
  const sampledRows = sampledColumn?.sampledRows ?? 0;
  const sampledTotalRows = sampledColumn?.totalRows ?? totalRows;

  const toggleExpanded = (columnIndex: number): void => {
    setExpandedIndexes((previous) => {
      const next = new Set(previous);
      if (next.has(columnIndex)) {
        next.delete(columnIndex);
      } else {
        next.add(columnIndex);
      }
      return next;
    });
  };

  const updateOverride = (
    columnIndex: number,
    patch: Parameters<typeof updateColumnOverride>[2],
  ): void => {
    onOverridesChange(
      updateColumnOverride(overrides, columnIndex, patch),
    );
  };

  return (
    <section
      aria-labelledby="columns-desk-heading"
      className="border border-rule-strong bg-panel"
    >
      <div className="border-b border-rule-strong px-4 py-4 sm:px-6">
        <h2
          id="columns-desk-heading"
          className="text-xl font-semibold tracking-tight text-ink sm:text-2xl"
        >
          Columns
        </h2>
      </div>

      {sampledColumn !== undefined ? (
        <div
          role="note"
          className="border-b border-rule-strong bg-warn-bg px-4 py-2 text-xs leading-5 text-warn sm:px-6"
        >
          Sample disclosure: type inference used the first{' '}
          <span className="font-mono tabular-nums">
            {formatInteger(sampledRows)}
          </span>{' '}
          of{' '}
          <span className="font-mono tabular-nums">
            {formatInteger(sampledTotalRows)}
          </span>{' '}
          rows. Diagnostics and generated INSERTS still cover all{' '}
          <span className="font-mono tabular-nums">
            {formatInteger(totalRows)}
          </span>{' '}
          rows.
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[68rem] border-collapse text-left text-sm">
          <caption className="sr-only">
            Column profiles with editable normalized names, inferred types,
            constraint toggles, diagnostics, and anomaly inspector.
          </caption>
          <thead className="bg-panel-strong">
            <tr className="font-mono text-[11px] font-medium text-muted">
              <th scope="col" className="px-4 py-3 font-semibold">
                Original header
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Normalized name
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Type and confidence
              </th>
              <th scope="col" className="px-3 py-3 text-center font-semibold">
                Nullable
              </th>
              <th scope="col" className="px-3 py-3 text-center font-semibold">
                PK
              </th>
              <th scope="col" className="px-3 py-3 text-center font-semibold">
                Unique
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Null %
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Distinct
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Min / Max
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Anomalies
              </th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column) => {
              const override = overrides[column.index];
              const selectedType = override?.typeKind ?? column.type.kind;
              const isExpanded = expandedIndexes.has(column.index);
              const detailsId = `anomaly-details-${column.index}`;
              const columnLabel =
                column.originalHeader.trim().length > 0
                  ? column.originalHeader
                  : `column ${column.index + 1}`;

              return (
                <Fragment key={column.index}>
                  <tr className="border-t border-rule align-top">
                    <td className="px-4 py-3">
                      <span className="block max-w-[12rem] break-words font-medium text-ink">
                        {column.originalHeader.trim().length > 0
                          ? column.originalHeader
                          : '(empty header)'}
                      </span>
                      <span className="mt-1 block font-mono text-[10px] text-muted">
                        Column {column.index + 1}
                      </span>
                      {column.reservedKeyword ? (
                        <span className="mt-1 inline-block border border-rule-strong px-1.5 py-0.5 font-mono text-[10px] text-ink">
                          Reserved SQL / quoted
                        </span>
                      ) : null}
                    </td>

                    <td className="px-4 py-3">
                      <label className="sr-only" htmlFor={`sql-name-${column.index}`}>
                        Normalized SQL name for {columnLabel}
                      </label>
                      <input
                        id={`sql-name-${column.index}`}
                        type="text"
                        value={override?.sqlName ?? column.sqlName}
                        onChange={(event) =>
                          updateOverride(column.index, {
                            sqlName: event.target.value,
                          })
                        }
                        maxLength={80}
                        spellCheck={false}
                        className="w-40 border border-rule-strong bg-paper px-2 py-1 font-mono text-xs text-ink"
                      />
                      <span className="mt-1 block font-mono text-[10px] leading-4 text-muted">
                        SQL: {column.sqlName}
                        <br />
                        TS: {column.tsName}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <label className="sr-only" htmlFor={`type-override-${column.index}`}>
                        Type override for {columnLabel}
                      </label>
                      <select
                        id={`type-override-${column.index}`}
                        value={selectedType}
                        onChange={(event) =>
                          updateOverride(column.index, {
                            typeKind: event.target.value as ColumnTypeKind,
                          })
                        }
                        className="w-36 border border-rule-strong bg-paper px-2 py-1 font-mono text-xs text-ink"
                      >
                        {COLUMN_TYPE_OPTIONS.map((typeKind) => (
                          <option key={typeKind} value={typeKind}>
                            {typeKind}
                          </option>
                        ))}
                      </select>
                      <span className="mt-1 inline-flex items-center gap-1 border border-rule px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-muted">
                        {formatPercent(column.type.confidence * 100, 0)} confidence
                      </span>
                      {column.type.kind === 'numeric' &&
                      column.type.precision !== undefined ? (
                        <span className="mt-1 block font-mono text-[10px] tabular-nums text-muted">
                          numeric({column.type.precision},
                          {column.type.scale ?? 0})
                        </span>
                      ) : null}
                      {column.type.kind === 'varchar' &&
                      column.type.maxLength !== undefined ? (
                        <span className="mt-1 block font-mono text-[10px] tabular-nums text-muted">
                          max length {formatInteger(column.type.maxLength)}
                        </span>
                      ) : null}
                    </td>

                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={column.nullable}
                        disabled={column.primaryKey}
                        onChange={(event) =>
                          updateOverride(column.index, {
                            nullable: event.target.checked,
                          })
                        }
                        aria-label={`Nullable for ${columnLabel}`}
                        className={`${checkboxClass} disabled:cursor-not-allowed disabled:opacity-40`}
                      />
                    </td>

                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={column.primaryKey}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          updateOverride(column.index, {
                            primaryKey: checked,
                            ...(checked ? { nullable: false } : {}),
                          });
                        }}
                        aria-label={`Primary key for ${columnLabel}`}
                        className={checkboxClass}
                      />
                    </td>

                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={column.unique}
                        onChange={(event) =>
                          updateOverride(column.index, {
                            unique: event.target.checked,
                          })
                        }
                        aria-label={`Unique for ${columnLabel}`}
                        className={checkboxClass}
                      />
                    </td>

                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-ink">
                      {formatPercent(column.nullPercent)}
                      <span className="mt-1 block text-[10px] text-muted">
                        {formatInteger(column.nullCount)} null
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-ink">
                      {formatInteger(column.distinctCount)}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className="block max-w-[12rem] truncate font-mono text-xs text-ink"
                        title={column.min ?? undefined}
                      >
                        {column.min ?? '—'}
                      </span>
                      <span
                        className="mt-1 block max-w-[12rem] truncate font-mono text-xs text-muted"
                        title={column.max ?? undefined}
                      >
                        {column.max ?? '—'}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      {column.anomalyCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => toggleExpanded(column.index)}
                          aria-expanded={isExpanded}
                          aria-controls={detailsId}
                          className="inline-flex items-center gap-1 border border-rule-strong bg-paper px-2 py-1 font-mono text-[11px] tabular-nums text-ink transition-colors hover:bg-panel-strong"
                        >
                          <Warning
                            size={15}
                            weight="regular"
                            aria-hidden="true"
                            className="text-danger"
                          />
                          {formatInteger(column.anomalyCount)} flagged
                          {isExpanded ? (
                            <CaretDown
                              size={15}
                              weight="regular"
                              aria-hidden="true"
                            />
                          ) : (
                            <CaretRight
                              size={15}
                              weight="regular"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      ) : (
                        <span className="font-mono text-xs tabular-nums text-muted">
                          0
                        </span>
                      )}
                    </td>
                  </tr>

                  {isExpanded ? (
                    <tr
                      id={detailsId}
                      className="border-t border-rule bg-paper"
                    >
                      <td colSpan={10} className="px-4 py-4 sm:px-6">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-sm font-semibold text-ink">
                            Anomaly inspector — {columnLabel}
                          </h3>
                          <span className="font-mono text-[11px] tabular-nums text-muted">
                            Showing {formatInteger(column.anomalies.length)} of{' '}
                            {formatInteger(column.anomalyCount)} flagged rows
                          </span>
                        </div>

                        {column.anomalies.length > 0 ? (
                          <div className="mt-3 overflow-x-auto border border-rule">
                            <table className="w-full min-w-[36rem] border-collapse text-left text-xs">
                              <thead className="bg-panel-strong">
                                <tr className="font-mono text-[11px] font-medium text-muted">
                                  <th scope="col" className="px-3 py-2 font-semibold">
                                    CSV row
                                  </th>
                                  <th scope="col" className="px-3 py-2 font-semibold">
                                    Raw value
                                  </th>
                                  <th scope="col" className="px-3 py-2 font-semibold">
                                    Reason
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {column.anomalies.map((anomaly, anomalyIndex) => (
                                  <tr
                                    key={`${anomaly.rowNumber}-${anomalyIndex}`}
                                    className="border-t border-rule"
                                  >
                                    <td className="px-3 py-2 font-mono tabular-nums text-ink">
                                      {formatInteger(anomaly.rowNumber)}
                                    </td>
                                    <td className="px-3 py-2">
                                      <code className="whitespace-pre-wrap break-all font-mono text-ink">
                                        {anomaly.value}
                                      </code>
                                    </td>
                                    <td className="px-3 py-2 text-muted">
                                      {anomaly.reason}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="mt-3 text-xs text-muted">
                            No anomaly samples stored for this column.
                          </p>
                        )}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
