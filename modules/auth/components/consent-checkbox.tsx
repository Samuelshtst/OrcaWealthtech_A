'use client';

import * as React from 'react';
import { AlertCircle } from 'lucide-react';

interface ConsentCheckboxProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  prefix: string;
  documentLabel: string;
  documentHref: string;
  error?: string;
  disabled?: boolean;
}

/** Checkbox persetujuan wajib (area sentuh 48px) + tautan dokumen. */
export function ConsentCheckbox({
  id,
  checked,
  onChange,
  prefix,
  documentLabel,
  documentHref,
  error,
  disabled,
}: ConsentCheckboxProps) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label
        htmlFor={id}
        className="flex min-h-[48px] cursor-pointer items-start gap-3 py-2 text-sm leading-5 text-orca-ink-body"
      >
        <input
          type="checkbox"
          id={id}
          name={id}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded accent-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45 disabled:cursor-not-allowed"
        />
        <span>
          {prefix}{' '}
          <a
            href={documentHref}
            target="_blank"
            rel="noopener noreferrer"
            className="-my-3 inline-block py-3 font-semibold text-orca-secondary underline underline-offset-2"
          >
            {documentLabel}
          </a>{' '}
          <span className="text-orca-status-error" aria-hidden="true">
            *
          </span>
        </span>
      </label>
      {error && (
        <p
          id={errorId}
          className="mt-1 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
