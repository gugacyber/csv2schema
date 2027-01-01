export type Theme = 'light' | 'dark';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  onOpenPrivacy: () => void;
}

export function Header({ theme, onToggleTheme, onOpenPrivacy }: HeaderProps) {
  const nextTheme = theme === 'light' ? 'dark' : 'light';

  return (
    <header className="sticky top-0 z-30 border-b border-rule-strong bg-paper">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-lg font-bold tracking-tight text-ink sm:text-xl">
              csv2schema
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rule-strong px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink">
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rounded-full bg-success"
              />
              100% Client-Side
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted sm:text-sm">
            Editorial CSV inspection desk for PostgreSQL, Zod v4, and TypeScript.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            aria-pressed={theme === 'dark'}
            className="border border-rule-strong bg-panel px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-panel-strong"
          >
            {theme === 'light' ? 'Dark' : 'Light'} theme
          </button>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="border border-rule-strong bg-ink px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-paper transition-colors hover:bg-accent hover:text-accent-ink"
          >
            Privacy
          </button>
        </div>
      </div>
    </header>
  );
}
