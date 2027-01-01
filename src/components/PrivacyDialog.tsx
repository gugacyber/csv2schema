import { useEffect, useRef } from 'react';
import type { MouseEvent } from 'react';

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
      className="privacy-dialog m-auto max-h-[88dvh] w-[min(92vw,46rem)] max-w-2xl overflow-y-auto border border-rule-strong bg-panel p-0 text-ink shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4 border-b border-rule-strong px-5 py-4 sm:px-7">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            Privacy statement
          </p>
          <h2
            id="privacy-dialog-title"
            className="mt-1 text-xl font-semibold tracking-tight text-ink sm:text-2xl"
          >
            Private by architecture
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 border border-rule-strong bg-paper px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-panel-strong"
        >
          Close
        </button>
      </div>

      <div className="space-y-6 px-5 py-5 text-sm leading-6 text-ink sm:px-7 sm:py-6">
        <p id="privacy-dialog-summary" className="text-base leading-7">
          100% client-side. CSV files and pasted text are decoded, parsed,
          profiled, and converted into schemas inside this browser tab only.
        </p>

        <section aria-labelledby="privacy-architecture-heading">
          <h3
            id="privacy-architecture-heading"
            className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-muted"
          >
            Local-only pipeline
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>No upload endpoints, cloud processing, or server-side storage.</li>
            <li>
              Parsing and profiling run in a dedicated module Web Worker served
              from the same origin.
            </li>
            <li>
              No external CDNs, hosted fonts, analytics, telemetry, cookies, or
              third-party runtime requests.
            </li>
            <li>
              Clipboard copy and downloads happen only when you press those
              buttons.
            </li>
          </ul>
        </section>

        <section aria-labelledby="privacy-lgpd-heading">
          <h3
            id="privacy-lgpd-heading"
            className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-muted"
          >
            LGPD and GDPR transparency
          </h3>
          <p className="mt-2">
            Because CSV content never leaves your device, csv2schema does not
            receive, transfer, sell, or share personal data. You remain in
            control of any personal or sensitive information contained in your
            files. There is no cross-border transfer and no server-side
            retention period to manage. Your browser still applies its own
            security controls, so use a trusted device and browser profile.
          </p>
        </section>

        <section aria-labelledby="privacy-memory-heading">
          <h3
            id="privacy-memory-heading"
            className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-muted"
          >
            Memory-only lifecycle
          </h3>
          <p className="mt-2">
            CSV bytes, parsed rows, profiles, and generated outputs live only in
            JavaScript memory. Uploaded or pasted CSV data is never stored in
            localStorage, sessionStorage, IndexedDB, or cookies. Use Clear
            workspace to release data immediately, or close or reload the tab to
            discard everything. Cancelling or completing an inspection
            terminates and releases the worker.
          </p>
        </section>

        <section aria-labelledby="privacy-csp-heading">
          <h3
            id="privacy-csp-heading"
            className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-muted"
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
