import type { ReactNode, SVGProps } from 'react';

export type IconProps = SVGProps<SVGSVGElement>;

interface IconBaseProps extends IconProps {
  children: ReactNode;
}

function IconBase({ children, className, ...props }: IconBaseProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className ?? 'h-4 w-4'}
      {...props}
    >
      {children}
    </svg>
  );
}

export function LogoMark({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className ?? 'h-6 w-6'}
      {...props}
    >
      <rect x="3" y="3" width="18" height="18" rx="4.5" />
      <path d="M7.5 8.25h9M7.5 12h9M7.5 15.75h5.5" />
      <circle cx="16.75" cy="15.75" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
    </IconBase>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
    </IconBase>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 3 5 6v5.2c0 4.2 2.8 7.8 7 9.3 4.2-1.5 7-5.1 7-9.3V6l-7-3Z" />
      <path d="m9.25 12.15 1.85 1.85 3.65-4.1" />
    </IconBase>
  );
}

export function GithubIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9 19c-4.5 1.35-4.5-2.3-6.25-2.75M15 21v-3.4c0-.95-.1-1.4-.55-1.95 3.05-.35 6.05-1.5 6.05-6.6a5.1 5.1 0 0 0-1.35-3.55 4.75 4.75 0 0 0-.1-3.55s-1.15-.35-3.7 1.4a12.7 12.7 0 0 0-6.7 0c-2.55-1.75-3.7-1.4-3.7-1.4a4.75 4.75 0 0 0-.1 3.55A5.1 5.1 0 0 0 3.5 8.05c0 5.05 3 6.25 6.05 6.6-.45.55-.7 1.25-.55 2.35V21" />
    </IconBase>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 15V4m0 0 4 4m-4-4L8 8" />
      <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </IconBase>
  );
}

export function ClipboardIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="8" y="4" width="8" height="4" rx="1" />
      <path d="M8 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2" />
      <path d="M8 12h8M8 16h5" />
    </IconBase>
  );
}

export function FileIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </IconBase>
  );
}

export function FileWarningIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5M12 11.5v4" />
      <circle cx="12" cy="17.75" r="0.65" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function TableIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 9.5h18M3 15h18M9 4v16M15 4v16" />
    </IconBase>
  );
}

export function DatabaseIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <ellipse cx="12" cy="5.5" rx="7.5" ry="2.75" />
      <path d="M4.5 5.5v6c0 1.5 3.35 2.75 7.5 2.75s7.5-1.25 7.5-2.75v-6" />
      <path d="M4.5 11.5v6c0 1.5 3.35 2.75 7.5 2.75s7.5-1.25 7.5-2.75v-6" />
    </IconBase>
  );
}

export function RowsIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="4" width="16" height="5" rx="1.5" />
      <rect x="4" y="12" width="16" height="5" rx="1.5" />
      <path d="M8 21h8" />
    </IconBase>
  );
}

export function CodeIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5l-3 14" />
    </IconBase>
  );
}

export function BracesIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M8 4H7a2 2 0 0 0-2 2v3.2c0 1.4-.7 2.3-1.75 2.8C4.3 12.5 5 13.4 5 14.8V18a2 2 0 0 0 2 2h1M16 4h1a2 2 0 0 1 2 2v3.2c0 1.4.7 2.3 1.75 2.8C19.7 12.5 19 13.4 19 14.8V18a2 2 0 0 1-2 2h-1" />
    </IconBase>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M20 7v5h-5" />
      <path d="M4.5 17a8 8 0 0 0 13.6-2.2M19.5 7A8 8 0 0 0 5.9 9.2" />
      <path d="M4 17v-5h5" />
    </IconBase>
  );
}

export function XIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </IconBase>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </IconBase>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="m5 12.5 4.5 4.5L19 6.5" />
    </IconBase>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 4v11m0 0 4-4m-4 4-4-4" />
      <path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1" />
    </IconBase>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="m6 9 6 6 6-6" />
    </IconBase>
  );
}

export function AlertTriangleIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M10.3 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <circle cx="12" cy="16.5" r="0.65" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function FlagIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 21V4m0 0h11l-2 4 2 4H5" />
    </IconBase>
  );
}
