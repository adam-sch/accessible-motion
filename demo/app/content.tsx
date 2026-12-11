// Sample content for Acme Cloud, a fictional company. None of these names,
// figures or quotes describe a real product or customer.
import type { DiagramRegion, PinnedStep } from 'accessible-motion';
import type { ReactElement } from 'react';

export const FEATURES = [
  {
    title: 'Deploy previews',
    body: 'Every change gets its own URL, so reviewers can click through it before it goes live.',
  },
  {
    title: 'Role-based access',
    body: 'Give a contractor access to one project and nothing else, and revoke it in one place.',
  },
  {
    title: 'Audit log',
    body: 'See who changed what and when, exported as CSV or streamed to your log pipeline.',
  },
  {
    title: 'Regional hosting',
    body: 'Choose where data lives, per workspace, to keep records in their home region.',
  },
  {
    title: 'Single sign-on',
    body: 'Connect your identity provider with SAML or OIDC and keep one source of truth for accounts.',
  },
  {
    title: 'Usage alerts',
    body: 'Get a message before a workspace reaches its limits, not after something stops working.',
  },
];

/** Placeholder company names. They don't refer to real companies. */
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
    <svg role="img" aria-label={name} width="168" height="44" viewBox="0 0 168 44">
      <rect x="1" y="1" width="166" height="42" rx="10" fill="none" stroke="currentColor" />
      <text
        x="84"
        y="27"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontSize="15"
        fontWeight="600"
        fill="currentColor"
      >
        {name}
      </text>
    </svg>
  );
}

/** A mock app screen for one onboarding step: a title bar and a few rows. */
function Screen({ title, rows, accent }: { title: string; rows: string[]; accent: string }) {
  return (
    <svg className="screen" viewBox="0 0 400 260" role="img" aria-label={`${title} screen`}>
      <rect x="1" y="1" width="398" height="258" rx="14" fill="#ffffff" stroke="#c9d2cc" />
      <rect x="1" y="1" width="398" height="44" rx="14" fill={accent} />
      <rect x="1" y="30" width="398" height="15" fill={accent} />
      <text x="24" y="29" fontSize="16" fontWeight="600" fill="#ffffff">
        {title}
      </text>
      {rows.map((row, index) => (
        <g key={row} transform={`translate(24 ${String(70 + index * 52)})`}>
          <rect width="352" height="38" rx="8" fill="#f1f4f2" />
          <text x="16" y="24" fontSize="14" fill="#2b332e">
            {row}
          </text>
        </g>
      ))}
    </svg>
  );
}

export const STEPS: PinnedStep[] = [
  {
    title: 'Connect a data source',
    content: (
      <p>
        Point Acme Cloud at a database or a spreadsheet. It reads the columns, and nothing is copied
        until you say so.
      </p>
    ),
    media: (
      <Screen
        title="Data sources"
        accent="#2f5d46"
        rows={['Orders database: connected', 'Returns sheet: connected', 'Add a source']}
      />
    ),
  },
  {
    title: 'Build a form',
    content: (
      <p>
        Drag fields onto a form. Each field maps to a column, with validation rules written in plain
        language.
      </p>
    ),
    media: (
      <Screen
        title="Return request form"
        accent="#7a4a12"
        rows={['Order number: required', 'Reason: pick one', 'Photo: optional']}
      />
    ),
  },
  {
    title: 'Share it with your team',
    content: (
      <p>
        Publish the form to a group. Everyone signs in with the accounts they already have, and
        every submission lands in the audit log.
      </p>
    ),
    media: (
      <Screen
        title="Sharing"
        accent="#33506e"
        rows={['Support team: can submit', 'Warehouse leads: can approve', 'Copy link']}
      />
    ),
  },
];

/** A box with a centered label, for diagram regions. */
function Box({ x, label }: { x: number; label: string }) {
  return (
    <>
      <rect x={x} y="40" width="140" height="80" rx="12" fill="#e8eeea" stroke="#2f5d46" />
      <text x={x + 70} y="86" textAnchor="middle" fontSize="16" fill="#1d2420">
        {label}
      </text>
    </>
  );
}

export const REGIONS: DiagramRegion[] = [
  {
    id: 'browser',
    label: 'Browser',
    detail: 'Loads the form and sends each submission over HTTPS.',
    shape: <Box x={10} label="Browser" />,
  },
  {
    id: 'edge',
    label: 'Edge cache',
    detail: 'Serves the form itself from the region nearest the person filling it in.',
    shape: <Box x={210} label="Edge cache" />,
  },
  {
    id: 'app',
    label: 'App server',
    detail: 'Checks each submission against the form’s rules before saving it.',
    shape: <Box x={410} label="App server" />,
  },
  {
    id: 'database',
    label: 'Database',
    detail: 'Stores submissions in the workspace’s home region, encrypted at rest.',
    shape: <Box x={610} label="Database" />,
  },
];

/** Arrows between the boxes. Decorative: the order is in the details list. */
export function Connectors() {
  return (
    <g stroke="#56615a" strokeWidth="2">
      <line x1="150" y1="80" x2="210" y2="80" />
      <line x1="350" y1="80" x2="410" y2="80" />
      <line x1="550" y1="80" x2="610" y2="80" />
    </g>
  );
}
