import { normalizeTableIdentifier } from '../core/identifiers';

const WINDOWS_RESERVED_NAME =
  /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

export function sanitizeFilename(input: string, fallback = 'csv2schema-output'): string {
  const leaf = input.split(/[\\/]/).pop() ?? '';
  let cleaned = leaf
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/-+\./g, '.')
    .replace(/\.+/g, '.')
    .replace(/^[._-]+|[._-]+$/g, '');

  if (cleaned.length > 100) {
    cleaned = cleaned.slice(0, 100).replace(/[._-]+$/g, '');
  }

  if (cleaned.length === 0 || WINDOWS_RESERVED_NAME.test(cleaned)) {
    return fallback;
  }

  return cleaned;
}

export function deriveTableNameFromFilename(filename: string): string {
  const safeLeaf = sanitizeFilename(filename, 'csv_import');
  const withoutExtension = safeLeaf.replace(/\.[A-Za-z0-9]{1,8}$/, '');
  return normalizeTableIdentifier(withoutExtension, 'csv_import');
}

export function buildDownloadFilename(
  tableName: string,
  suffix: string,
  extension: string,
): string {
  const base =
    sanitizeFilename(tableName, 'csv_import')
      .replace(/\.+$/g, '')
      .slice(0, 80) || 'csv_import';
  const safeSuffix =
    sanitizeFilename(suffix, 'output')
      .replace(/\.+$/g, '')
      .slice(0, 40) || 'output';
  const safeExtension = extension.replace(/[^A-Za-z0-9]/g, '').toLowerCase() || 'txt';
  return `${base}-${safeSuffix}.${safeExtension}`;
}
