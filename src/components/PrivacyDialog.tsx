import { useEffect, useRef } from 'react';
import type { MouseEvent } from 'react';

interface PrivacyDialogProps {
  open: boolean;
  onClose: () => void;
}

const CSP_VALUE =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";

const linkClass =
  'underline decoration-rule-strong underline-offset-2 transition-colors hover:text-ink';

export function PrivacyDialog({ open, onClose }: PrivacyDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>): void => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={handleBackdropClick}
      aria-labelledby="privacy-dialog-title"
      aria-describedby="privacy-dialog-summary"
      className="privacy-dialog m-auto max-h-[88dvh] w-[min(92vw,46rem)] max-w-2xl overflow-y-auto border border-rule-strong bg-panel p-0 text-ink shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4 border-b border-rule-strong px-5 py-4 sm:px-7">
        <h2
          id="privacy-dialog-title"
          className="text-xl font-semibold tracking-tight text-ink sm:text-2xl"
        >
          Privacy and local processing
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 border border-rule-strong bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-panel-strong"
        >
          Close
        </button>
      </div>

      <div className="space-y-6 px-5 py-5 text-sm leading-6 text-ink sm:px-7 sm:py-6">
        <p id="privacy-dialog-summary" className="text-base leading-7">
          CSV content is processed locally in your browser. Standard HTTP
          request metadata is handled by Vercel to serve this site.
        </p>

        <section aria-labelledby="privacy-categories-heading">
          <h3
            id="privacy-categories-heading"
            className="font-mono text-xs font-medium text-muted"
          >
            Two categories of data
          </h3>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <span className="font-medium">CSV content and pasted text:</span>{' '}
              read into browser memory through the File API and decoded, parsed,
              profiled, and converted into schemas in a dedicated same-origin
              Web Worker. It is not uploaded, not persisted by the application,
              and discarded on Clear workspace or tab close.
            </li>
            <li>
              <span className="font-medium">
                Hosting and network metadata (Vercel):
              </span>{' '}
              IP address, city and country derived from IP, system
              configuration, and logs or diagnostics processed by Vercel to
              deliver and protect the site. Vercel handles TLS and
              infrastructure security; see the{' '}
              <a
                href="https://vercel.com/legal/privacy-notice"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Vercel Privacy Notice
              </a>
              . No blanket retention period for infrastructure logs is stated
              here. The application never sends CSV content, column names, row
              values, or generated output over the network.
            </li>
          </ul>
        </section>

        <section aria-labelledby="privacy-storage-heading">
          <h3
            id="privacy-storage-heading"
            className="font-mono text-xs font-medium text-muted"
          >
            Cookies and browser storage
          </h3>
          <p className="mt-2">
            The application uses no{' '}
            <code className="font-mono text-xs">localStorage</code>,{' '}
            <code className="font-mono text-xs">sessionStorage</code>,{' '}
            <code className="font-mono text-xs">IndexedDB</code>, or{' '}
            <code className="font-mono text-xs">document.cookie</code>, and no
            analytics or tracking scripts. The theme choice stays in memory for
            the current page session only. No cookie consent banner is shown
            because the application sets no cookies and performs no tracking.
          </p>
        </section>

        <section aria-labelledby="privacy-transparency-heading">
          <h3
            id="privacy-transparency-heading"
            className="font-mono text-xs font-medium text-muted"
          >
            LGPD and GDPR transparency
          </h3>
          <p className="mt-2">
            Under LGPD (Law No. 13.709/2018) Art. 9 and GDPR (Regulation (EU)
            2016/679) Art. 13: the application controller/contact is{' '}
            <code className="font-mono text-xs">gugacyber</code>, Vercel is the
            hosting recipient for request metadata, and no cookies are used.
            Rights include confirmation, access, correction, anonymization,
            blocking, or deletion of unnecessary data, portability, information
            about shared entities, revoking consent where applicable,
            objection, restriction of processing, petitioning the ANPD, and
            lodging a complaint with a supervisory authority. The maintainers
            hold no CSV content or account data; requests about hosting logs go
            to Vercel.
          </p>
        </section>

        <section aria-labelledby="privacy-contact-heading">
          <h3
            id="privacy-contact-heading"
            className="font-mono text-xs font-medium text-muted"
          >
            Maintainer and contact
          </h3>
          <p className="mt-2">
            csv2schema is a personal open-source portfolio project maintained by{' '}
            <code className="font-mono text-xs">gugacyber</code>. For privacy
            questions, open an issue at{' '}
            <a
              href="https://github.com/gugacyber/csv2schema/issues"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              github.com/gugacyber/csv2schema/issues
            </a>{' '}
            (do not include personal data or sensitive CSV contents). Report
            security vulnerabilities privately through GitHub Security
            Advisories. This notice is informational, not legal advice. Last
            updated: 2027-01-01.
          </p>
        </section>

        <section aria-labelledby="privacy-csp-heading">
          <h3
            id="privacy-csp-heading"
            className="font-mono text-xs font-medium text-muted"
          >
            Content Security Policy
          </h3>
          <p className="mt-2">
            Production responses are served with a strict same-origin policy:
          </p>
          <pre className="mt-2 overflow-x-auto border border-rule bg-paper p-3 font-mono text-xs leading-5 whitespace-pre-wrap break-words">
            {CSP_VALUE}
          </pre>
          <p className="mt-2 text-xs leading-5 text-muted">
            Additional headers: X-Content-Type-Options: nosniff, X-Frame-Options:
            DENY, Referrer-Policy: no-referrer, restrictive Permissions-Policy,
            Cross-Origin-Opener-Policy: same-origin, and
            Cross-Origin-Resource-Policy: same-origin.
          </p>
        </section>
      </div>
    </dialog>
  );
}
