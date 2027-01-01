# csv2schema

**Inspect CSV files and generate production-ready schemas directly in your browser.**

csv2schema is a 100% client-side, privacy-first web application for profiling CSV data and generating PostgreSQL DDL, SQL `INSERT` statements, Zod v4 schemas, TypeScript types, and machine-readable profile reports. There is no backend, no upload, and no telemetry.

- [Continuous integration workflow](https://github.com/gugacyber/csv2schema/actions/workflows/ci.yml)
- [MIT License](./LICENSE)

## Why csv2schema

Spreadsheet exports rarely arrive clean. Delimiters change by locale, decimals use commas, dates are ambiguous, postal codes lose leading zeros, and duplicate headers break naive importers. csv2schema turns a messy CSV into a reviewable schema draft without sending a single byte to a server.

### Key features

- **Multi-locale CSV inspection** — auto-detects `,`, `;`, tab, and pipe delimiters; supports UTF-8 (including BOM handling) and Windows-1252; and understands US, European, Brazilian, and ISO 8601 date and number conventions.
- **Type inference with evidence** — classifies booleans, UUIDs, integers, big integers, exact `numeric(precision, scale)` values, doubles, dates, timestamps, emails, URLs, JSONB, enums, and text with confidence scores.
- **Safety-first parsing** — preserves leading-zero identifiers as text, rejects impossible calendar dates, and reports anomalies with original 1-based CSV row numbers.
- **Web Worker pipeline** — parses and profiles in a dedicated same-origin module worker with progress updates, cancellation, stale-run protection, and structured errors; no data leaves the browser tab.
- **Input Desk** — drag/drop or file picker, paste-CSV tab, three synthetic sample datasets, table name, encoding, delimiter, and locale settings, plus a warning for sources above 25 MB.
- **Columns Desk** — editable normalized SQL names, type overrides with confidence, Nullable/PK/Unique toggles, null percentage, distinct count, min/max, sampling disclosure, and an anomaly inspector with 1-based CSV rows and raw values.
- **Data Preview** — bounded drawer showing only the first 50 rows with anomaly cells highlighted as plain React text; generated outputs still cover every row.
- **Output Studio** — PostgreSQL/Supabase DDL, batched `INSERT` SQL, Zod v4 schemas, strict TypeScript types, and JSON profile output with schema name, batch size, enum, comment, and optional RLS starter controls, copy feedback, and sanitized downloads.
- **Privacy Dialog and editorial UI** — native accessible `<dialog>` covering the local pipeline, memory-only lifecycle, LGPD/GDPR notes, and exact CSP; Swiss editorial monochrome layout with light paper and dark slate themes, keyboard focus, reduced motion, and `tabular-nums` metrics.
- **Strict privacy posture** — CSV data stays in memory and is never persisted or transmitted.

## Architecture

```mermaid
flowchart LR
    A[CSV file, paste, or sample] --> B[Input Desk]
    B --> C[Module Web Worker]
    C --> D[PapaParse + locale detection]
    D --> E[Header normalization]
    E --> F[Column profiling and inference]
    F --> G[Columns Inspection Desk]
    G --> H[Generators]
    H --> I[PostgreSQL DDL]
    H --> J[INSERT SQL]
    H --> K[Zod v4]
    H --> L[TypeScript]
    H --> M[Profile JSON]
    I --> N[Output Studio]
    J --> N
    K --> N
    L --> N
    M --> N
```

The core engine in `src/core/` is framework-free and deterministic. The dedicated worker in `src/workers/csv.worker.ts` is bundled through Vite's `?worker` import so the production build uses a same-origin worker file. PapaParse's built-in `worker: true` option is intentionally not used because it relies on inline `blob:` URLs.

## Content Security Policy

Production headers are defined in [`vercel.json`](./vercel.json) and are intentionally strict:

| Directive | Value | Purpose |
| --- | --- | --- |
| `default-src` | `'none'` | Deny every resource type unless explicitly allowed. |
| `script-src` | `'self'` | Only same-origin application bundles; no inline scripts or `eval`. |
| `style-src` | `'self'` | Only bundled stylesheets; no inline styles or external font CSS. |
| `img-src` | `'self' data:` | Local assets and data-URI icons only. |
| `font-src` | `'self'` | System font stacks and self-hosted assets only. |
| `worker-src` | `'self'` | Dedicated module worker only; no `blob:` workers. |
| `connect-src` | `'self'` | No third-party network calls or telemetry. |
| `object-src` | `'none'` | Block plugins and embedded objects. |
| `base-uri` | `'self'` | Prevent base-tag injection. |
| `form-action` | `'none'` | No outbound form submissions. |
| `frame-ancestors` | `'none'` | Prevent clickjacking and framing. |

Additional headers include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, a restrictive `Permissions-Policy`, and same-origin COOP/CORP. The in-app Privacy Dialog displays the same exact CSP value as [`vercel.json`](./vercel.json).

## Privacy guarantee

- **Zero uploads:** Files are read with the browser `File` API and processed locally.
- **Zero persistence:** Uploaded CSV content is never written to `localStorage`, `sessionStorage`, `IndexedDB`, or cookies.
- **Zero telemetry:** No analytics, advertising pixels, error reporting SDKs, or external requests.
- **Zero third-party assets:** No external CDNs or hosted font links.

See [`PRIVACY.md`](./PRIVACY.md) for the LGPD and GDPR transparency notes and [`SECURITY.md`](./SECURITY.md) for the threat model.

## Local setup

Requirements: Node.js 22 or newer and npm 10 or newer.

```bash
git clone https://github.com/gugacyber/csv2schema.git
cd csv2schema
npm ci
npm run dev
```

### Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and build the production bundle into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | Run TypeScript in strict mode without emitting files. |
| `npm test` | Run Vitest in watch mode. |
| `npm run test:run` | Run the full test suite once. |

### Testing

Vitest covers core parsing, locale detection, inference, profiling, identifier safety, all five generators, worker protocol helpers, filename sanitization, formatting helpers, and column override projection. The current `0.1.0` baseline is **15 test files and 98 tests**. Run `npm run test:run` locally; CI runs type-checking, tests, and the production build on every push to `main` and every pull request.

### Verified release checks

- `npm run typecheck` passes in strict TypeScript mode.
- `npm run test:run` passes all 15 test files and 98 tests.
- `npm run build` succeeds and emits a same-origin worker chunk at `dist/assets/csv.worker-*.js`.
- `npm audit --omit=dev` and `npm audit` both report 0 vulnerabilities.

## Deployment (Vercel)

The application is a static SPA and deploys without a backend.

1. Import the repository in Vercel or use the CLI:

   ```bash
   npm install --global vercel
   vercel --prod
   ```

2. Vercel reads [`vercel.json`](./vercel.json) and applies the CSP and hardening headers to all routes.
3. After the first deployment, set the repository homepage:

   ```bash
   gh repo edit gugacyber/csv2schema --homepage "https://your-deployment.vercel.app"
   ```

4. Verify deployed response headers:

   ```bash
   curl -I "https://your-deployment.vercel.app"
   ```

No environment variables or server secrets are required.

## Release phases

- **Phase 1 — Repository health, documentation, and CI foundation:** project scaffold, compliance docs, templates, CI, Dependabot, and Vercel security headers.
- **Phase 2 — Pure core engine:** locale detection, header normalization, profiling and inference, multi-target generators, sample datasets, and unit tests.
- **Phase 3 — Worker pipeline and editorial UI:** dedicated CSV worker, inspection desk, output studio, data preview, and privacy dialog.
- **Phase 4 — Final verification and security audit:** dependency audit, CSP bundle inspection, copy review, and release polish.

All four phases are complete for the `0.1.0` release.

## Contributing

Contributions are welcome. Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before opening a pull request. All project communication, code, tests, and documentation are written in English.

## License

Released under the [MIT License](./LICENSE).
