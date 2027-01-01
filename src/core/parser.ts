import Papa from 'papaparse';
import { z } from 'zod';
import { resolveLocale } from './locale';
import type {
  CsvParseIssue,
  Delimiter,
  Encoding,
  LocaleId,
  ParseOptions,
  ParsedCsv,
  ParsedRow,
} from './types';

export const DEFAULT_NULL_TOKENS: readonly string[] = Object.freeze([
  '',
  'null',
  'NULL',
  'N/A',
  'n/a',
  'na',
  '-',
]);

export interface DecodedCsv {
  text: string;
  hadBom: boolean;
  encoding: Encoding;
}

const delimiterSchema = z.enum([',', ';', '\t', '|']);

const parseOptionsSchema = z.object({
  delimiter: z.enum([',', ';', '\t', '|', 'auto']).optional(),
  encoding: z.enum(['utf-8', 'windows-1252']).optional(),
  locale: z.enum(['auto', 'en-US', 'pt-BR', 'eu', 'iso']).optional(),
});

const DELIMITER_CANDIDATES: readonly Delimiter[] = [',', ';', '\t', '|'];
const MAX_DETECTION_RECORDS = 40;

export function stripBom(text: string): { text: string; hadBom: boolean } {
  if (text.startsWith('\uFEFF')) {
    return { text: text.slice(1), hadBom: true };
  }
  return { text, hadBom: false };
}

export function decodeCsvBytes(bytes: Uint8Array, encoding: Encoding = 'utf-8'): DecodedCsv {
  let hadBom = false;
  let payload = bytes;
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xef &&
    bytes[1] === 0xbb &&
    bytes[2] === 0xbf
  ) {
    hadBom = true;
    payload = bytes.subarray(3);
  }
  const decoder = new TextDecoder(encoding);
  const decoded = decoder.decode(payload);
  const stripped = stripBom(decoded);
  return {
    text: stripped.text,
    hadBom: hadBom || stripped.hadBom,
    encoding,
  };
}

export function detectDelimiter(text: string): Delimiter {
  const recordCounts: Array<Map<Delimiter, number>> = [];
  let current = new Map<Delimiter, number>();
  let inQuotes = false;
  let hasContent = false;
  let skipNext = false;

  for (let index = 0; index < text.length; index += 1) {
    if (skipNext) {
      skipNext = false;
      continue;
    }

    const character = text[index];
    if (character === undefined) {
      break;
    }

    if (inQuotes) {
      hasContent = true;
      if (character === '"') {
        if (text[index + 1] === '"') {
          skipNext = true;
        } else {
          inQuotes = false;
        }
      }
      continue;
    }

    if (character === '"') {
      inQuotes = true;
      hasContent = true;
      continue;
    }

    if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') {
        skipNext = true;
      }
      if (hasContent) {
        recordCounts.push(current);
        if (recordCounts.length >= MAX_DETECTION_RECORDS) {
          break;
        }
      }
      current = new Map();
      hasContent = false;
      continue;
    }

    if (character === ',' || character === ';' || character === '\t' || character === '|') {
      current.set(character, (current.get(character) ?? 0) + 1);
      if (character !== '\t') {
        hasContent = true;
      }
      continue;
    }

    if (!/\s/.test(character)) {
      hasContent = true;
    }
  }

  if (hasContent && recordCounts.length < MAX_DETECTION_RECORDS) {
    recordCounts.push(current);
  }

  if (recordCounts.length === 0) {
    return ',';
  }

  const headerCounts = recordCounts[0];
  if (headerCounts === undefined) {
    return ',';
  }

  let bestDelimiter: Delimiter = ',';
  let bestScore = -1;

  for (const candidate of DELIMITER_CANDIDATES) {
    const headerCount = headerCounts.get(candidate) ?? 0;
    if (headerCount === 0) {
      continue;
    }

    let consistentRows = 0;
    let presenceRows = 0;
    for (const counts of recordCounts) {
      const count = counts.get(candidate) ?? 0;
      if (count === headerCount) {
        consistentRows += 1;
      }
      if (count > 0) {
        presenceRows += 1;
      }
    }

    const score = consistentRows * 1000 + headerCount * 10 + presenceRows;
    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = candidate;
    }
  }

  return bestDelimiter;
}

function validateParseOptions(options: ParseOptions): ParseOptions {
  const result = parseOptionsSchema.safeParse(options);
  if (!result.success) {
    const details = result.error.issues.map((issue) => issue.message).join('; ');
    throw new Error(`Invalid CSV parse options: ${details}`);
  }
  return result.data;
}

function resolveDelimiter(text: string, requested: Delimiter | 'auto' | undefined): {
  delimiter: Delimiter;
  requestedDelimiter: Delimiter | 'auto';
} {
  if (requested === undefined || requested === 'auto') {
    return { delimiter: detectDelimiter(text), requestedDelimiter: 'auto' };
  }
  const validated = delimiterSchema.parse(requested);
  return { delimiter: validated, requestedDelimiter: validated };
}

function resolveRequestedLocale(locale: LocaleId | undefined): LocaleId {
  return locale ?? 'auto';
}

export function parseCsvText(inputText: string, options: ParseOptions = {}): ParsedCsv {
  const validatedOptions = validateParseOptions(options);
  const encoding = validatedOptions.encoding ?? 'utf-8';
  const { text, hadBom } = stripBom(inputText);
  const { delimiter, requestedDelimiter } = resolveDelimiter(
    text,
    validatedOptions.delimiter,
  );
  const locale = resolveLocale(resolveRequestedLocale(validatedOptions.locale), text);

  const parsed = Papa.parse<string[]>(text, {
    delimiter,
    header: false,
    dynamicTyping: false,
    skipEmptyLines: false,
    comments: false,
    worker: false,
  });

  const issues: CsvParseIssue[] = parsed.errors.map((error) => ({
    rowNumber: typeof error.row === 'number' ? error.row + 1 : 1,
    message: error.message,
    code: error.code,
  }));

  const rawRows = parsed.data;
  if (rawRows.length === 0) {
    throw new Error('CSV is empty: no header row found.');
  }

  const firstRecordIndex = rawRows.findIndex(
    (row) => row.some((cell) => cell.trim().length > 0),
  );
  if (firstRecordIndex === -1) {
    throw new Error('CSV is empty: no header row found.');
  }

  const headerRecord = rawRows[firstRecordIndex] ?? [];
  const headers = [...headerRecord];
  let maxColumns = headers.length;

  for (let index = firstRecordIndex + 1; index < rawRows.length; index += 1) {
    const row = rawRows[index];
    if (row !== undefined && row.length > maxColumns) {
      maxColumns = row.length;
    }
  }

  for (let columnIndex = headers.length; columnIndex < maxColumns; columnIndex += 1) {
    headers.push(`column_${columnIndex + 1}`);
  }

  const rows: ParsedRow[] = [];
  for (let index = firstRecordIndex + 1; index < rawRows.length; index += 1) {
    const rawRow = rawRows[index];
    if (rawRow === undefined) {
      continue;
    }
    const isBlank = rawRow.every((cell) => cell.trim().length === 0);
    if (isBlank) {
      continue;
    }
    const values: string[] = [];
    for (let columnIndex = 0; columnIndex < headers.length; columnIndex += 1) {
      values.push(rawRow[columnIndex] ?? '');
    }
    rows.push({
      rowNumber: index + 1,
      values,
    });
  }

  return {
    headers,
    rows,
    delimiter,
    requestedDelimiter,
    encoding,
    hadBom,
    locale,
    issues,
  };
}

export function parseCsvBytes(bytes: Uint8Array, options: ParseOptions = {}): ParsedCsv {
  const validatedOptions = validateParseOptions(options);
  const encoding = validatedOptions.encoding ?? 'utf-8';
  const decoded = decodeCsvBytes(bytes, encoding);
  const parsed = parseCsvText(decoded.text, validatedOptions);
  return {
    ...parsed,
    encoding,
    hadBom: decoded.hadBom || parsed.hadBom,
  };
}
