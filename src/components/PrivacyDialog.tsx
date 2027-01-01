import { useEffect, useRef } from 'react';
import type { MouseEvent } from 'react';
import { ShieldIcon, XIcon } from './Icons';

interface PrivacyDialogProps {
  open: boolean;
  onClose: () => void;
}

const CSP_VALUE =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";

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
      className="privacy-dialog m-auto max-h-[88dvh] w-[min(92vw,42rem)] max-w-2xl overflow-y-auto rounded-xl border border-rule bg-panel p-0 text-ink shadow-xl"
    >
      <div className="flex items-center justify-between gap-4 border-b border-rule px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent">
            <ShieldIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2
              id="privacy-dialog-title"
              className="text-base font-semibold tracking-tight text-ink"
            >
              Privacy and local processing
            </h2>
            <p className="text-xs text-muted">How csv2schema handles your data</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close privacy dialog"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-panel-strong hover:text-ink"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5 px-5 py-5 text-sm leading-6 text-ink sm:px-6 sm:py-6">
        <p id="privacy-dialog-summary" className="leading-6 text-muted">
          csv2schema processes CSV files and pasted text in your browser. CSV
          content is not uploaded to or stored by the application.
        </p>

        <section aria-labelledby="privacy-architecture-heading">
          <h3
            id="privacy-architecture-heading"
            className="text-sm font-semibold text-ink"
          >
            Local processing pipeline
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-muted">
            <li>Parsing and profiling run in a dedicated same-origin Web Worker.</li>
            <li>
              There is no backend, upload endpoint, server-side storage,
              analytics, telemetry, cookie, external font, or CDN asset.
            </li>
            <li>
              Clipboard copy and downloads happen only when you use those
              buttons.
            </li>
          </ul>
        </section>

        <section aria-labelledby="privacy-lgpd-heading">
          <h3
            id="privacy-lgpd-heading"
            className="text-sm font-semibold text-ink"
          >
            LGPD and GDPR transparency
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted">
            Because CSV content stays on your device, csv2schema does not
            receive, transfer, sell, or share personal data. You remain
            responsible for any personal or sensitive information in the files
            you inspect. There is no cross-border transfer and no server-side
            retention period to manage. Your browser and device security
            settings still apply.
          </p>
        </section>

        <section aria-labelledby="privacy-memory-heading">
          <h3
            id="privacy-memory-heading"
            className="text-sm font-semibold text-ink"
          >
            Memory-only lifecycle
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted">
            CSV bytes, parsed rows, profiles, and generated outputs are held in
            JavaScript memory. Uploaded or pasted CSV data is not saved to
            localStorage, sessionStorage, IndexedDB, or cookies. Clear workspace
            releases the in-memory data immediately, and closing or reloading
            the tab discards it. Completing or cancelling an inspection
            terminates and releases the worker.
          </p>
        </section>

        <section aria-labelledby="privacy-csp-heading">
          <h3
            id="privacy-csp-heading"
            className="text-sm font-semibold text-ink"
          >
            Content Security Policy
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted">
            Production responses are served with a strict same-origin policy:
          </p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-rule bg-panel-strong p-3 font-mono text-xs leading-5 text-ink">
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
