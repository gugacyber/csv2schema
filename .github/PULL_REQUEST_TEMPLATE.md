## Summary

Describe the change and why it is needed.

## Related issue

Closes #

## Verification

- [ ] `npm run typecheck` passes.
- [ ] `npm run test:run` passes.
- [ ] `npm run build` passes.
- [ ] `git log --stat main..HEAD` confirms every commit touches exactly one file.

## Security and privacy review

- [ ] No backend, upload, telemetry, analytics, or external runtime request was added.
- [ ] Uploaded CSV content is not persisted in `localStorage`, `sessionStorage`, `IndexedDB`, or cookies.
- [ ] No `dangerouslySetInnerHTML`, `eval`, `new Function`, inline scripts, inline styles, or `Papa.parse` `worker: true` was added.
- [ ] Production output remains compatible with the strict CSP in `vercel.json`, including `worker-src 'self'`.
- [ ] Generated SQL escapes untrusted values and identifiers safely.

## Content and documentation

- [ ] All UI copy, comments, tests, documentation, and commit messages are in English.
- [ ] Documentation and changelog are updated when behavior changes.
- [ ] Sample or test data is synthetic and contains no real personal data.
