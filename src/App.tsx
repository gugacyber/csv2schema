export default function App() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-600">
        Digital Schema Desk
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-neutral-950 sm:text-6xl">
        csv2schema
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-neutral-700">
        Inspect CSV files locally and generate production-ready PostgreSQL schemas,
        INSERT statements, Zod v4 validators, and TypeScript types. Nothing leaves
        your browser.
      </p>
      <p className="mt-8 border-t border-neutral-300 pt-4 font-mono text-xs uppercase tracking-wider text-neutral-600">
        Repository foundation ready. The interactive desk ships in the next phases.
      </p>
    </main>
  );
}
