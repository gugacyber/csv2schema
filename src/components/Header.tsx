import { LogoMark, MoonIcon, ShieldIcon, SunIcon } from './Icons';

export type Theme = 'light' | 'dark';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  onOpenPrivacy: () => void;
}

export function Header({ theme, onToggleTheme, onOpenPrivacy }: HeaderProps) {
  const nextTheme = theme === 'light' ? 'dark' : 'light';

  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-panel/95 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <LogoMark className="h-6 w-6 shrink-0 text-accent" />
          <span className="shrink-0 text-sm font-semibold tracking-tight text-ink">
            csv2schema
          </span>
          <span className="hidden truncate border-l border-rule pl-2.5 text-xs text-muted md:inline">
            CSV to PostgreSQL, Zod, and TypeScript
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            aria-pressed={theme === 'dark'}
            title={`Switch to ${nextTheme} theme`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-panel-strong hover:text-ink"
          >
            {theme === 'light' ? (
              <MoonIcon className="h-4 w-4" />
            ) : (
              <SunIcon className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted transition-colors hover:bg-panel-strong hover:text-ink"
          >
            <ShieldIcon className="h-4 w-4" />
            Privacy
          </button>
        </div>
      </div>
    </header>
  );
}
