import type { DiagramRegion } from '../src/InteractiveDiagram/InteractiveDiagram';

/** A box with a centered label, for diagram regions. */
function Box({ x, label }: { x: number; label: string }) {
  return (
    <>
      <rect x={x} y="40" width="140" height="80" rx="10" fill="#e8eeea" stroke="#4e6658" />
      <text x={x + 70} y="86" textAnchor="middle" fontSize="16" fill="#222222">
        {label}
      </text>
    </>
  );
}

/** How a request moves through the fictional Acme Cloud. */
export const SAMPLE_REGIONS: DiagramRegion[] = [
  {
    id: 'browser',
    label: 'Browser',
    detail: 'Loads the form and sends each submission over HTTPS.',
    shape: <Box x={10} label="Browser" />,
  },
  {
    id: 'edge',
    label: 'Edge cache',
    detail: 'Serves the form itself from the nearest region.',
    shape: <Box x={210} label="Edge cache" />,
  },
  {
    id: 'app',
    label: 'App server',
    detail: 'Checks each submission against the form’s rules.',
    shape: <Box x={410} label="App server" />,
  },
  {
    id: 'database',
    label: 'Database',
    detail: 'Stores submissions in the workspace’s home region.',
    shape: <Box x={610} label="Database" />,
  },
];

export const SAMPLE_VIEWBOX = '0 0 760 160';

/** Arrows between the boxes. Decorative: the order is in the details list. */
export function SampleConnectors() {
  return (
    <g stroke="#555555" strokeWidth="2">
      <line x1="150" y1="80" x2="210" y2="80" />
      <line x1="350" y1="80" x2="410" y2="80" />
      <line x1="550" y1="80" x2="610" y2="80" />
    </g>
  );
}
