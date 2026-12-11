import type { PinnedStep } from '../src/PinnedSteps/PinnedSteps';

/** A placeholder illustration: a colored panel with a caption. */
function Panel({ label, color }: { label: string; color: string }) {
  return (
    <figure className="step-panel" style={{ margin: 0, background: color }}>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/** Onboarding steps for the fictional Acme Cloud. */
export const SAMPLE_STEPS: PinnedStep[] = [
  {
    title: 'Connect a data source',
    content: (
      <p>Point Acme Cloud at a database or a spreadsheet. Nothing is copied until you say so.</p>
    ),
    media: <Panel label="Data source settings" color="#e8eeea" />,
  },
  {
    title: 'Build a form',
    content: (
      <p>Drag fields onto a form. Each one maps to a column, with validation you can read.</p>
    ),
    media: <Panel label="Form builder" color="#d5dbd7" />,
  },
  {
    title: 'Share it with your team',
    content: (
      <p>Publish the form to a group. Everyone signs in with the accounts they already have.</p>
    ),
    media: <Panel label="Sharing settings" color="#f3d9c3" />,
  },
];

/** The same steps, with a link in the last step's media. */
export const SAMPLE_STEPS_WITH_LINK: PinnedStep[] = SAMPLE_STEPS.map((step, index) =>
  index === SAMPLE_STEPS.length - 1
    ? {
        ...step,
        media: (
          <figure className="step-panel" style={{ margin: 0, background: '#f3d9c3' }}>
            <figcaption>
              Sharing settings. <a href="#sharing-guide">Read the sharing guide</a>
            </figcaption>
          </figure>
        ),
      }
    : step,
);
