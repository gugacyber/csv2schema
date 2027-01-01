# Security Policy

## Supported versions

Only the latest release on the `main` branch is supported with security updates.

## Reporting a vulnerability

Please do not open a public issue for security vulnerabilities or include real personal data, credentials, or sensitive CSV contents in reports.

Report vulnerabilities privately using GitHub Security Advisories:

1. Go to the **Security** tab of `gugacyber/csv2schema`.
2. Select **Report a vulnerability**.
3. Include reproduction steps, affected browser and version, impact, and any suggested mitigation.

You can expect an initial acknowledgement within a reasonable timeframe. Please allow time for a fix before public disclosure. This project is maintained on a best-effort basis and does not operate a bug bounty program.

## Content Security Policy rationale

Production headers in [`vercel.json`](./vercel.json) enforce:

```text
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'
```

- `default-src 'none'` denies everything not explicitly allowed.
- `script-src 'self'` and `style-src 'self'` prevent inline scripts, inline styles, `eval`, and third-party bundles. Generated schemas are rendered as React text nodes, never injected as HTML.
- `worker-src 'self'` allows only the bundled same-origin module worker. The application deliberately avoids PapaParse's `worker: true` option, which creates `blob:` worker URLs, and avoids `blob:` in the CSP.
- `connect-src 'self'` prevents exfiltration through `fetch`, `XMLHttpRequest`, WebSockets, or beacons.
- `font-src 'self'` allows only system fonts or self-hosted assets; no Google Fonts CDN is used.
- `img-src 'self' data:` permits bundled images and safe inline data icons without remote tracking pixels.
- `object-src 'none'`, `base-uri 'self'`, `form-action 'none'`, and `frame-ancestors 'none'` close common injection and framing vectors.

Additional hardening headers include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, a restrictive `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, and `Cross-Origin-Resource-Policy: same-origin`. The in-app Privacy Dialog renders the same exact CSP value so users can inspect the effective policy.

## Threat model

### Untrusted CSV content

CSV files are treated as hostile input. The application must not execute content from cells, interpret cell values as HTML, or evaluate generated strings. React renders preview cells and generated code as text nodes. `dangerouslySetInnerHTML`, `eval`, and `new Function` are prohibited.

### CSV formula injection awareness

Generated files may be opened in spreadsheet applications, where cells beginning with `=`, `+`, `-`, or `@` can be interpreted as formulas. csv2schema treats all CSV values as data, never as formulas, and preserves original values faithfully for schema generation. When exporting or previewing values for spreadsheet use, the application should not silently execute formulas, and documentation should remind users that spreadsheet formula injection is a downstream risk of opening untrusted CSV files. Defensive spreadsheet-oriented exports can prefix risky cells only in an explicit, clearly labeled export mode; SQL and schema outputs must remain faithful to the original data.

### SQL injection in generated statements

The SQL generators must safely serialize arbitrary string values:

- Escape single quotes by doubling them (`'` becomes `''`).
- Strip NUL bytes and reject or normalize unsafe control characters.
- Handle newlines, backslashes, and Unicode text as literals.
- Output `NULL` for missing values rather than concatenating raw text.
- Normalize locale decimal separators and strip currency symbols only when emitting numeric literals; never interpolate unvalidated text into numeric positions.
- Format dates as ISO strings and quote all identifiers.
- Never concatenate raw user-provided table, schema, or column names into SQL without identifier normalization and quoting.

Unit tests must include payloads such as `O'Brien`, `'; DROP TABLE users; --`, newlines, NUL bytes, and comment sequences.

### Prototype pollution

CSV headers become dynamic object keys. The core engine uses `Map` or `Object.create(null)` for dynamic maps and rejects or safely renames dangerous keys such as `__proto__`, `constructor`, and `prototype`. Generated identifier names are normalized and reserved SQL keywords are detected and quoted or suffixed. Object literals are never built by assigning untrusted header names onto normal object prototypes.

### Large-file memory guardrails

Parsing happens in a dedicated same-origin Web Worker so the main thread stays responsive. Sources larger than 25 MB trigger an in-UI warning, and the data preview is capped at the first 50 rows while generated outputs still cover every row. Retained anomaly samples are capped, cancellation terminates the worker immediately, and workers are released on completion, cancellation, replacement runs, or unmount. Browser memory limits are still finite; users should split extremely large datasets or use a dedicated data tool when appropriate.

### Supply chain and dependencies

Dependencies are locked with `package-lock.json`, installed with `npm ci` in CI, and monitored weekly with Dependabot. Generated Zod schemas are verified against the installed Zod v4 API. No external runtime scripts, CDNs, or fonts are permitted.

## Scope

This policy covers the csv2schema static application, its build configuration, and its generated code workflows. It does not cover third-party hosting infrastructure except where the application's own headers or configuration apply.
