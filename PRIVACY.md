# Privacy Policy

**Effective date:** January 1, 2027

csv2schema is designed as a local browser tool. This document explains what that means in practice and how the project approaches transparency under the EU General Data Protection Regulation (GDPR) and Brazil's Lei Geral de Proteção de Dados (LGPD).

## Summary

- csv2schema has **no backend** and **no database**.
- Files and pasted CSV content are processed **entirely in your browser**.
- The application sets **no cookies** and uses **no analytics, telemetry, or third-party scripts**.
- Uploaded CSV content is **never persisted** to browser storage or transmitted over the network.
- The application makes **no external runtime requests**.

## How data is processed

When you select, drop, or paste a CSV file:

1. The browser reads the file into memory through the `File` API.
2. A dedicated same-origin Web Worker receives the CSV bytes or pasted text in memory and parses it with PapaParse.
3. Profiling, type inference, and code generation run locally.
4. Results are displayed in the page and can be copied or downloaded by you.
5. Use **Clear workspace** to release in-memory data immediately; otherwise reloading or closing the tab releases it. The application does not save uploaded data to `localStorage`, `sessionStorage`, `IndexedDB`, or the Cache API.

The light/dark theme choice is held only in memory for the current page session and is not persisted. CSV content is never used as a preference.

## GDPR transparency notes

- **Controller and processor:** The project maintainers do not receive, store, or process personal data from users of the hosted application. No data is transferred to the maintainers or any third party.
- **Legal basis:** Because no personal data is collected by the maintainers, there is no server-side processing requiring a legal basis under Article 6 GDPR. Users remain responsible for the lawfulness of any data they choose to inspect locally.
- **Data subject rights:** Since the maintainers hold no user data, there is no server-side dataset to access, rectify, erase, restrict, port, or object to.
- **International transfers:** None. No data leaves the user's device.
- **Cookies and tracking:** None. The application does not use cookies, local storage for CSV content, fingerprinting, or analytics.

## LGPD transparency notes

- **No treatment by the maintainers:** csv2schema does not collect or process personal data on servers controlled by the maintainers (LGPD Art. 5, II).
- **Local processing only:** Any personal data present in a CSV remains under the user's control on their own device (LGPD Art. 46 security-by-design principles are supported by client-side execution).
- **No communication or sharing:** The application does not share data with third parties, does not perform international transfers, and does not create cookies or tracking profiles.
- **Data subject requests:** Because no server-side data exists, requests for confirmation of processing, access, correction, anonymization, or deletion should be directed to the organization whose CSV you are handling, if applicable.

## Hosting and infrastructure

The static site may be hosted on a platform such as Vercel. Like any web host, the hosting provider may process standard technical request logs (for example IP address, user agent, and timestamp) to deliver and protect the site. Such logs are governed by the hosting provider's policies and are outside the csv2schema application runtime. The application itself does not send file contents, column names, row values, or generated output anywhere.

## Security

See [`SECURITY.md`](./SECURITY.md) for reporting instructions, CSP rationale, and the application threat model. Please do not include real personal data, credentials, or sensitive production CSV contents in public issue reports.

## Changes to this policy

Material changes will be documented in [`CHANGELOG.md`](./CHANGELOG.md) and reflected in this file. Continued use of the application after an update constitutes acceptance of the revised policy as described in this repository.
