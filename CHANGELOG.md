# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

_No unreleased changes yet._

## [0.1.0] - 2027-01-01

Initial public release. Verified with `npm run typecheck`, `npm run test:run` (15 test files, 98 tests), and `npm run build`; `npm audit --omit=dev` and full `npm audit` both report 0 vulnerabilities.

### Added

- Vite 8, React 19, TypeScript 7 strict mode, Tailwind CSS v4, and Vitest project scaffold with npm scripts for development, type-checking, tests, and production builds.
- Multi-locale CSV parser with UTF-8 (including BOM handling), Windows-1252 decoding, auto delimiter detection for comma, semicolon, tab, and pipe, and locale-aware parsing for US, European, Brazilian, and ISO 8601 conventions.
- Deterministic profiling and type inference with confidence scores, column diagnostics, null and distinct metrics, min/max values, anomaly samples with 1-based CSV row numbers, and sampling disclosure.
- Safety-first normalization and identifier handling, including leading-zero preservation, invalid calendar-date rejection, reserved SQL keyword detection, and prototype-pollution-safe maps and object handling.
- Generators for PostgreSQL/Supabase DDL with enums and optional commented RLS starter, safely escaped batched `INSERT` statements, Zod v4 schemas, strict TypeScript types, and JSON profile reports.
- Dedicated same-origin module Web Worker pipeline in `src/workers/csv.worker.ts` with typed protocol validation, progress updates, cancellation, stale-run protection, and structured error responses, managed by `useCsvWorker`.
- Input Desk with drag/drop and file picker input, paste-CSV tab, three synthetic sample datasets, table name, encoding, delimiter, and locale controls, large-file warning above 25 MB, and cancellation.
- Columns Desk with editable normalized SQL names, type overrides, Nullable/PK/Unique toggles, confidence and diagnostics, sampling disclosure, and expandable Anomaly Inspector.
- Bounded Data Preview drawer capped at the first 50 rows with anomaly cells highlighted as plain React text, while outputs still cover all rows.
- Output Studio tabs for PostgreSQL DDL, INSERT SQL, Zod v4, TypeScript, and Profile JSON with context-aware generator options, `aria-live` copy/download feedback, sanitized download filenames, and object URL revocation.
- Native accessible Privacy Dialog describing the local pipeline, LGPD and GDPR transparency, memory-only lifecycle, and exact production CSP; plus light paper and dark slate themes, keyboard focus styles, responsive layout, and reduced-motion support.
- English documentation, issue templates, pull request template, CI workflow, Dependabot configuration, and strict Vercel CSP and hardening headers.

### Security

- 100% client-side processing: no uploads, backend, cookies, telemetry, analytics, external fonts, CDNs, or runtime third-party requests; CSV data stays in memory and is never persisted to `localStorage`, `sessionStorage`, `IndexedDB`, or the Cache API.
- Strict `vercel.json` Content-Security-Policy with `default-src 'none'`, same-origin scripts/styles/images/fonts/connections, and `worker-src 'self'`; the in-app Privacy Dialog displays the same exact CSP value.
- No `dangerouslySetInnerHTML`, `eval`, `new Function`, inline scripts or styles, `blob:` worker URLs, or PapaParse `worker: true`; generated SQL escapes untrusted values and identifiers, and all preview/anomaly content renders as React text.
- Dedicated worker lifecycle terminates workers on completion, cancellation, replacement runs, and unmount; cancel requests are best-effort with immediate termination fallback.
- Dependency audit is clean (0 vulnerabilities in production and full trees), and the production bundle was inspected against the deployed CSP and external-runtime-URL constraints.
