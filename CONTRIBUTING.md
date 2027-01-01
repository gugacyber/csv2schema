# Contributing to csv2schema

Thank you for helping improve csv2schema. The project values small, reviewable changes, strong privacy guarantees, and clear English communication.

## Ground rules

- All code, comments, tests, documentation, commit messages, issues, and pull requests must be written in clear, natural English.
- Never add a backend, analytics, telemetry, external CDN assets, remote fonts, or runtime network calls.
- Never persist uploaded CSV content in `localStorage`, `sessionStorage`, `IndexedDB`, or cookies.
- Never use `dangerouslySetInnerHTML`, `eval`, `new Function`, or inline scripts and styles that violate the CSP.
- Do not use PapaParse's `worker: true` option. Use the dedicated module worker imported through Vite's `?worker` suffix.

## Development setup

Requirements: Node.js 22+ and npm 10+.

```bash
git clone https://github.com/gugacyber/csv2schema.git
cd csv2schema
npm ci
npm run dev
```

Run verification before opening a pull request:

```bash
npm run typecheck
npm run test:run
npm run build
```

## Branch naming

Create branches from the latest `main` using a descriptive prefix:

- `feat/<short-scope>` for new features
- `fix/<short-scope>` for bug fixes
- `chore/<short-scope>` for maintenance and tooling
- `docs/<short-scope>` for documentation
- `test/<short-scope>` for test-only work

Never commit or push directly to `main`, and never force-push shared branches.

## Commit discipline

- **One commit per changed file.** Stage files explicitly with `git add -- path/to/file` and commit only that file.
- Do not use `git add .`, `git add -A`, or `git commit -a`.
- When a tool updates multiple files (for example `package.json` and `package-lock.json`), commit each file in its own commit.
- Use Conventional Commits in English: `feat(core): ...`, `fix(worker): ...`, `docs(readme): ...`, `test(core): ...`, `chore(ci): ...`, `refactor(ui): ...`.
- If verification requires a follow-up fix, commit that single-file fix separately rather than amending unrelated changes.

## Pull request checklist

- [ ] Branch is based on updated `main` and follows the naming convention.
- [ ] Every commit on the branch touches exactly one file (`git log --stat main..HEAD`).
- [ ] `npm run typecheck` passes.
- [ ] `npm run test:run` passes, with new tests for new behavior or bug fixes.
- [ ] `npm run build` passes.
- [ ] Production output still complies with the strict CSP in `vercel.json`.
- [ ] No `dangerouslySetInnerHTML`, `eval`, `new Function`, `worker: true`, external URLs, or uploaded-data persistence were introduced.
- [ ] User-facing copy and error messages are entirely in English.
- [ ] Documentation is updated when behavior, configuration, or output changes.

## Testing requirements

- Core parsing, inference, escaping, and generator logic must be covered by Vitest unit tests.
- Include edge cases such as BOM handling, duplicate headers, reserved SQL keywords, prototype-pollution keys, leading-zero values, invalid calendar dates, numeric precision and scale, and SQL injection payloads.
- Tests must be deterministic, offline, and free of real personal data. Use synthetic fixtures only.

## Reporting issues

Use the GitHub issue templates for bugs and feature requests. For security vulnerabilities, follow [`SECURITY.md`](./SECURITY.md) and report privately. Do not include real personal data, credentials, or production CSV contents in public issues.
