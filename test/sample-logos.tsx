import type { ReactElement } from 'react';

/**
 * Placeholder wordmarks. The names are deliberately generic and don't refer
 * to real companies.
 */
export const SAMPLE_COMPANIES = [
  'Sample Freight',
  'Demo Bank',
  'Placeholder Labs',
  'Example Air',
  'Mock Media',
  'Fictional Foods',
];

/** A placeholder wordmark: a rounded box with the company's name, as an image. */
export function SampleLogo({ name }: { name: string }): ReactElement {
  return (
    <svg role="img" aria-label={name} width="160" height="40" viewBox="0 0 160 40">
      <rect x="1" y="1" width="158" height="38" rx="8" fill="none" stroke="currentColor" />
      <text
        x="80"
        y="25"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontSize="14"
        fontWeight="600"
        fill="currentColor"
      >
        {name}
      </text>
    </svg>
  );
}
