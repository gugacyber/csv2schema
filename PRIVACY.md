# Privacy Notice

**Last updated:** 2027-01-01

csv2schema is a personal open-source portfolio project maintained by `gugacyber`. This informational notice explains which data is handled when you use the hosted application. It is not legal advice.

## Two categories of data

### 1. CSV content and pasted text

- Selected, dropped, or pasted CSV data is read into browser memory through the `File` API and processed locally in a dedicated same-origin Web Worker (parsing with PapaParse, profiling, type inference, and schema generation).
- The application does not upload CSV content or send it over the network, and does not persist it.
- Use **Clear workspace** to release in-memory data immediately; reloading or closing the tab discards it. Cancelling or completing an inspection terminates and releases the worker.
- Clipboard copy and downloads happen only when you press those buttons.

### 2. Hosting and network metadata (Vercel)

- The static site is served by Vercel. Like any web host, Vercel processes standard HTTP request metadata to deliver and protect the site: IP address, city and country derived from IP, system configuration, and logs or diagnostics.
- Vercel handles TLS and infrastructure security. Its handling of this metadata is governed by the [Vercel Privacy Notice](https://vercel.com/legal/privacy-notice); no blanket retention period for infrastructure logs is stated here.
- The csv2schema application never sends file contents, column names, row values, generated output, or theme preferences to Vercel or any other service.

## Cookies and browser storage

The application code uses no `localStorage`, `sessionStorage`, `IndexedDB`, `document.cookie`, or Cache API storage, and no analytics, telemetry, fingerprinting, or third-party scripts. The light/dark theme choice is held only in React memory and a `data-theme` attribute on the root element for the current page session; it is not saved between visits.

Because the application sets no cookies and performs no tracking, no cookie consent banner is displayed. Hosting-level request logs are described in the Vercel section above.

## Maintainer, contact, and scope

- **Maintainer:** `gugacyber` (personal open-source portfolio project).
- **Privacy questions or requests:** open an issue at [gugacyber/csv2schema issues](https://github.com/gugacyber/csv2schema/issues). Please do not include personal data or sensitive CSV contents in public issues.
- **Security vulnerabilities:** report privately through GitHub Security Advisories as described in [`SECURITY.md`](./SECURITY.md).
- **Scope:** this notice covers the csv2schema static application and its build configuration. Vercel's handling of hosting and network metadata is governed by its own privacy notice.
- This document is an informational notice, not legal advice.

## LGPD transparency (Brazil, Law No. 13.709/2018)

Article 9 transparency information:

- **Data and purpose:** CSV content and pasted text are processed only in your browser to inspect columns and generate schemas; Vercel processes standard HTTP request metadata to deliver and protect the site.
- **Form and sharing:** CSV content is kept in browser memory, not persisted by the application, and not shared with the maintainers. Hosting request metadata is handled by Vercel as the hosting provider.
- **Duration and contact:** the application sets no retention period for CSV content (it is released on Clear or tab close); infrastructure log handling is governed by Vercel. Contact the maintainer through the repository issues link above.

Article 18 data-subject rights include confirmation of processing, access, correction, anonymization, blocking, or deletion of unnecessary data, portability, information about entities with which data is shared, revocation of consent where applicable, and petitioning the ANPD. Because the maintainers hold no CSV content or account data, requests about data held by the hosting provider should be directed to Vercel, and data in a CSV you inspect locally remains under your control or the source organization's processes.

## GDPR transparency (Regulation (EU) 2016/679)

Article 13 information:

- **Controller/contact for the application:** `gugacyber` via [repository issues](https://github.com/gugacyber/csv2schema/issues).
- **Hosting recipient:** Vercel processes standard HTTP request metadata as described above and in the [Vercel Privacy Notice](https://vercel.com/legal/privacy-notice).
- **Purposes and cookies:** local CSV inspection and schema generation; site delivery and protection by Vercel. No cookies or tracking scripts are used by the application.
- **Rights:** access, rectification, erasure, restriction of processing, data portability, objection, and withdrawal of consent where applicable. You also have the right to lodge a complaint with a supervisory authority.

CSV content is not received or stored by the maintainers. For hosting request metadata, contact Vercel or your supervisory authority as appropriate.

## Security

See [`SECURITY.md`](./SECURITY.md) for reporting instructions, CSP rationale, and the application threat model. Please do not include real personal data, credentials, or sensitive production CSV contents in public issue reports.

## Changes to this notice

Material changes are documented in [`CHANGELOG.md`](./CHANGELOG.md) and reflected in this file.
