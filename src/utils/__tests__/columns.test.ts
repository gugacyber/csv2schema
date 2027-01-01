import { describe, expect, it } from 'vitest';
import { generateProfileJson } from '../../core/generators/profile-json';
import { generateSqlDdl } from '../../core/generators/sql-ddl';
import { generateSqlInsert } from '../../core/generators/sql-insert';
import { generateTypeScript } from '../../core/generators/typescript';
import { generateZodSchema } from '../../core/generators/zod';
import { parseCsvText } from '../../core/parser';
import { profileDataset } from '../../core/profiler';
import type { ColumnProfile } from '../../core/types';
import {
  applyColumnOverrides,
  buildTypeForOverride,
  updateColumnOverride,
} from '../columns';
import type { ColumnOverrideMap } from '../columns';

function buildColumns(): { parsed: ReturnType<typeof parseCsvText>; columns: ColumnProfile[] } {
  const parsed = parseCsvText(
    'order,amount,note\n1,12.50,alpha\n2,13.75,beta\n3,14.00,alpha\n4,15.25,beta',
    { locale: 'en-US' },
  );
  const columns = profileDataset(parsed, { sampleLimit: null }).columns.map(
    (column) => ({ ...column }),
  );
  return { parsed, columns };
}

describe('column override projection', () => {
  it('projects renamed, retyped, and constrained columns without mutating originals', () => {
    const { columns } = buildColumns();
    const overrides: ColumnOverrideMap = {
      0: { sqlName: 'Order ID!!', primaryKey: true, nullable: true },
      1: { typeKind: 'varchar' },
      2: { sqlName: 'Notes', typeKind: 'text', nullable: true, unique: true },
    };

    const projected = applyColumnOverrides(columns, overrides);

    expect(projected[0]).toMatchObject({
      sqlName: 'order_id',
      tsName: 'orderId',
      primaryKey: true,
      nullable: false,
      reservedKeyword: false,
      type: { kind: 'integer' },
    });
    expect(projected[1]).toMatchObject({
      sqlName: 'amount',
      tsName: 'amount',
      type: { kind: 'varchar', confidence: 1, maxLength: 5 },
      nullable: false,
    });
    expect(projected[2]).toMatchObject({
      sqlName: 'notes',
      tsName: 'notes',
      type: { kind: 'text', confidence: 1 },
      nullable: true,
      unique: true,
    });

    expect(columns[0]?.sqlName).toBe('order');
    expect(columns[0]?.primaryKey).toBe(false);
    expect(columns[0]?.nullable).toBe(false);
    expect(columns[1]?.type.kind).toBe('numeric');
    expect(columns[2]?.sqlName).toBe('note');
    expect(columns[2]?.type.kind).toBe('enum');
  });

  it('deduplicates edited names deterministically and recalculates reserved keywords', () => {
    const { columns } = buildColumns();
    const projected = applyColumnOverrides(columns, {
      0: { sqlName: 'Same Name' },
      1: { sqlName: 'select' },
      2: { sqlName: 'same-name' },
    });

    expect(projected.map((column) => column.sqlName)).toEqual([
      'same_name',
      'select',
      'same_name_2',
    ]);
    expect(projected.map((column) => column.tsName)).toEqual([
      'sameName',
      'select',
      'sameName2',
    ]);
    expect(projected[1]?.reservedKeyword).toBe(true);
    expect(projected[0]?.reservedKeyword).toBe(false);
  });

  it('builds deterministic type metadata for overrides', () => {
    const { columns } = buildColumns();
    const amountType = columns[1]?.type;
    const noteType = columns[2]?.type;
    if (amountType === undefined || noteType === undefined) {
      throw new Error('Missing profiled columns');
    }

    expect(buildTypeForOverride('numeric', amountType, 5)).toBe(amountType);
    expect(buildTypeForOverride('numeric', noteType, 5)).toEqual({
      kind: 'numeric',
      confidence: 1,
      precision: 18,
      scale: 0,
    });
    expect(buildTypeForOverride('varchar', noteType, null)).toEqual({
      kind: 'varchar',
      confidence: 1,
      maxLength: 255,
    });
    expect(buildTypeForOverride('enum', noteType, 5)).toBe(noteType);
    expect(buildTypeForOverride('enum', amountType, 5)).toEqual({
      kind: 'enum',
      confidence: 1,
      enumValues: [],
    });

    const projected = applyColumnOverrides(columns, {
      0: { typeKind: 'numeric' },
    });
    expect(projected[0]?.type).toMatchObject({
      kind: 'numeric',
      precision: 18,
      scale: 0,
    });
  });

  it('updates override maps immutably by column index', () => {
    const empty: ColumnOverrideMap = {};
    const first = updateColumnOverride(empty, 1, { unique: true });
    const second = updateColumnOverride(first, 1, { sqlName: 'total' });

    expect(empty).toEqual({});
    expect(first[1]).toEqual({ unique: true });
    expect(second[1]).toEqual({ unique: true, sqlName: 'total' });
    expect(Object.prototype.hasOwnProperty.call(second, 'constructor')).toBe(
      false,
    );
  });
});

describe('column overrides feeding generators', () => {
  it('regenerates DDL, INSERT, Zod, TypeScript, and profile JSON from overrides', () => {
    const { parsed, columns } = buildColumns();
    const projected = applyColumnOverrides(columns, {
      0: { sqlName: 'order_id', primaryKey: true },
      1: { typeKind: 'text' },
    });

    const ddl = generateSqlDdl(projected, { tableName: 'orders' });
    expect(ddl).toContain('"order_id" integer NOT NULL');
    expect(ddl).toContain('PRIMARY KEY ("order_id")');
    expect(ddl).not.toContain('"amount" numeric');

    const insert = generateSqlInsert(parsed, projected, {
      tableName: 'orders',
      includeComments: false,
    });
    expect(insert).toContain('"order_id", "amount", "note"');
    expect(insert).toContain("(1, '12.50', 'alpha')");

    const zod = generateZodSchema(projected, { tableName: 'orders' });
    expect(zod).toContain('orderId: z.number().int()');
    expect(zod).toContain('amount: z.string()');

    const typescript = generateTypeScript(projected, { tableName: 'orders' });
    expect(typescript).toContain('orderId: number;');
    expect(typescript).toContain('amount: string;');

    const profile = JSON.parse(
      generateProfileJson(
        { ...profileDataset(parsed, { sampleLimit: null }), columns: projected },
        { tableName: 'orders' },
      ),
    ) as { columns: Array<{ sqlName: string; primaryKey: boolean; type: { kind: string } }> };
    expect(profile.columns[0]).toMatchObject({
      sqlName: 'order_id',
      primaryKey: true,
    });
    expect(profile.columns[1]?.type.kind).toBe('text');
  });
});
