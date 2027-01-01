import { useMemo } from 'react';

export type CodeLanguage = 'sql' | 'typescript' | 'json';

interface CodeViewerProps {
  code: string;
  language: CodeLanguage;
  label: string;
}

type TokenKind = 'plain' | 'keyword' | 'string' | 'number' | 'comment' | 'type';

interface Token {
  text: string;
  kind: TokenKind;
}

interface TokenizerState {
  inBlockComment: boolean;
}

const SQL_KEYWORDS = new Set([
  'add',
  'alter',
  'and',
  'as',
  'asc',
  'begin',
  'between',
  'by',
  'cascade',
  'case',
  'check',
  'column',
  'comment',
  'commit',
  'conflict',
  'constraint',
  'create',
  'default',
  'delete',
  'desc',
  'do',
  'drop',
  'else',
  'enable',
  'end',
  'enum',
  'exists',
  'false',
  'for',
  'force',
  'from',
  'grant',
  'if',
  'in',
  'insert',
  'into',
  'is',
  'key',
  'level',
  'like',
  'limit',
  'not',
  'nothing',
  'null',
  'offset',
  'on',
  'or',
  'order',
  'policy',
  'primary',
  'references',
  'returning',
  'row',
  'schema',
  'security',
  'select',
  'set',
  'table',
  'then',
  'to',
  'true',
  'type',
  'unique',
  'update',
  'using',
  'values',
  'when',
  'where',
  'with',
]);

const SQL_TYPES = new Set([
  'bigint',
  'bigserial',
  'bool',
  'boolean',
  'bytea',
  'character',
  'citext',
  'date',
  'decimal',
  'double',
  'int',
  'integer',
  'json',
  'jsonb',
  'money',
  'numeric',
  'precision',
  'real',
  'serial',
  'smallint',
  'text',
  'time',
  'timestamp',
  'timestamptz',
  'uuid',
  'varchar',
  'varying',
]);

const TS_KEYWORDS = new Set([
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'let',
  'new',
  'null',
  'of',
  'readonly',
  'return',
  'switch',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'var',
  'while',
]);

const TS_TYPES = new Set([
  'any',
  'bigint',
  'boolean',
  'date',
  'never',
  'number',
  'object',
  'string',
  'symbol',
  'unknown',
  'void',
]);

const JSON_KEYWORDS = new Set(['true', 'false', 'null']);

const TOKEN_CLASS: Record<TokenKind, string> = {
  plain: '',
  keyword: 'font-medium text-accent',
  string: 'text-success',
  number: 'text-warn',
  comment: 'italic text-muted',
  type: 'font-medium text-ink',
};

function classifyWord(word: string, language: CodeLanguage): TokenKind {
  const lower = word.toLowerCase();

  if (language === 'sql') {
    if (SQL_KEYWORDS.has(lower)) {
      return 'keyword';
    }
    if (SQL_TYPES.has(lower)) {
      return 'type';
    }
    return 'plain';
  }

  if (language === 'typescript') {
    if (TS_KEYWORDS.has(lower)) {
      return 'keyword';
    }
    if (TS_TYPES.has(lower)) {
      return 'type';
    }
    return 'plain';
  }

  if (JSON_KEYWORDS.has(lower)) {
    return 'keyword';
  }
  return 'plain';
}

function isIdentifierStart(char: string): boolean {
  return /[A-Za-z_$]/.test(char);
}

function isIdentifierPart(char: string): boolean {
  return /[A-Za-z0-9_$]/.test(char);
}

function isDigit(char: string): boolean {
  return char >= '0' && char <= '9';
}

function tokenizeLine(
  line: string,
  language: CodeLanguage,
  state: TokenizerState,
): Token[] {
  const tokens: Token[] = [];

  const push = (text: string, kind: TokenKind): void => {
    if (text.length === 0) {
      return;
    }
    const previous = tokens[tokens.length - 1];
    if (previous !== undefined && previous.kind === kind) {
      previous.text += text;
    } else {
      tokens.push({ text, kind });
    }
  };

  let index = 0;
  while (index < line.length) {
    if (state.inBlockComment) {
      const end = line.indexOf('*/', index);
      if (end === -1) {
        push(line.slice(index), 'comment');
        index = line.length;
      } else {
        push(line.slice(index, end + 2), 'comment');
        index = end + 2;
        state.inBlockComment = false;
      }
      continue;
    }

    const char = line[index]!;

    if (/\s/.test(char)) {
      push(char, 'plain');
      index += 1;
      continue;
    }

    const lineCommentStart =
      (language === 'sql' && line.startsWith('--', index)) ||
      (language !== 'sql' && line.startsWith('//', index));
    if (lineCommentStart) {
      push(line.slice(index), 'comment');
      index = line.length;
      continue;
    }

    if (line.startsWith('/*', index)) {
      const end = line.indexOf('*/', index + 2);
      if (end === -1) {
        push(line.slice(index), 'comment');
        state.inBlockComment = true;
        index = line.length;
      } else {
        push(line.slice(index, end + 2), 'comment');
        index = end + 2;
      }
      continue;
    }

    if (char === "'" || char === '"' || char === '`') {
      const quote = char;
      const start = index;
      const kind: TokenKind =
        language === 'sql' && quote === '"' ? 'type' : 'string';
      index += 1;
      while (index < line.length) {
        const current = line[index]!;
        if (language !== 'sql' && current === '\\') {
          index += 2;
          continue;
        }
        if (current === quote) {
          if (language === 'sql' && quote === "'" && line[index + 1] === "'") {
            index += 2;
            continue;
          }
          index += 1;
          break;
        }
        index += 1;
      }
      push(line.slice(start, Math.min(index, line.length)), kind);
      continue;
    }

    if (isDigit(char)) {
      const start = index;
      index += 1;
      while (index < line.length && isDigit(line[index]!)) {
        index += 1;
      }
      if (line[index] === '.' && isDigit(line[index + 1] ?? '')) {
        index += 1;
        while (index < line.length && isDigit(line[index]!)) {
          index += 1;
        }
      }
      push(line.slice(start, index), 'number');
      continue;
    }

    if (isIdentifierStart(char)) {
      const start = index;
      index += 1;
      while (index < line.length && isIdentifierPart(line[index]!)) {
        index += 1;
      }
      const word = line.slice(start, index);
      push(word, classifyWord(word, language));
      continue;
    }

    push(char, 'plain');
    index += 1;
  }

  return tokens;
}

function tokenizeCode(
  code: string,
  language: CodeLanguage,
): readonly (readonly Token[])[] {
  const source = code.endsWith('\n') ? code.slice(0, -1) : code;
  if (source.length === 0) {
    return [];
  }
  const state: TokenizerState = { inBlockComment: false };
  return source
    .split('\n')
    .map((line) => tokenizeLine(line, language, state));
}

export function CodeViewer({ code, language, label }: CodeViewerProps) {
  const lines = useMemo(
    () => tokenizeCode(code, language),
    [code, language],
  );

  return (
    <pre
      tabIndex={0}
      aria-label={label}
      className="max-h-[32rem] overflow-auto bg-panel font-mono text-xs leading-5 text-ink"
    >
      <code className="block w-max min-w-full py-2">
        {lines.map((tokens, lineIndex) => (
          <span key={lineIndex} className="flex min-h-5">
            <span
              aria-hidden="true"
              className="sticky left-0 w-12 shrink-0 select-none border-r border-rule bg-panel px-2 text-right text-muted"
            >
              {lineIndex + 1}
            </span>
            <span className="whitespace-pre px-4">
              {tokens.length === 0
                ? ' '
                : tokens.map((token, tokenIndex) => (
                    <span
                      key={tokenIndex}
                      className={TOKEN_CLASS[token.kind]}
                    >
                      {token.text}
                    </span>
                  ))}
            </span>
          </span>
        ))}
      </code>
    </pre>
  );
}
