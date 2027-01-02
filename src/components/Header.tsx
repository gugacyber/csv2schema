import { Moon, Sun } from '@phosphor-icons/react';

export type Theme = 'light' | 'dark';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  onOpenPrivacy: () => void;
}

export function Header({ theme, onToggleTheme, onOpenPrivacy }: HeaderProps) {
  const nextTheme = theme === 'light' ? 'dark' : 'light';

  return (
    <header className="border-b border-rule-strong bg-paper">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="font-mono text-lg font-bold tracking-tight text-ink">
            csv2schema
          </span>
          <span className="hidden truncate text-xs text-muted sm:inline">
            CSV to PostgreSQL, Zod v4, and TypeScript
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            aria-pressed={theme === 'dark'}
            title={`Switch to ${nextTheme} theme`}
            className="inline-flex h-8 w-8 items-center justify-center border border-rule-strong bg-panel text-ink transition-colors hover:bg-panel-strong"
          >
            {theme === 'light' ? (
              <Moon size={16} weight="regular" aria-hidden="true" />
            ) : (
              <Sun size={16} weight="regular" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="border border-rule-strong bg-panel px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-panel-strong"
          >
            Privacy
          </button>
        </div>
      </div>
    </header>
  );
}
