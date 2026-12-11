import { expect } from 'storybook/test';

import preview from '../../.storybook/preview';
import {
  expectSettled,
  prefersReducedMotion,
  ScrollStage,
  scrollingDocs,
} from '../../.storybook/story-helpers';
import { Stagger } from './Stagger';

// Sample content for a fictional company.
const features = [
  { title: 'Deploy previews', body: 'A URL for every pull request.' },
  { title: 'Role-based access', body: 'Scope access to one project.' },
  { title: 'Audit log', body: 'Who changed what, and when.' },
  { title: 'Regional hosting', body: 'Choose where data lives.' },
  { title: 'Single sign-on', body: 'SAML or OIDC, one account list.' },
  { title: 'Usage alerts', body: 'A warning before limits are hit.' },
];

function FeatureItems() {
  return features.map((feature) => (
    <li key={feature.title} className="card">
      <h3>{feature.title}</h3>
      <p>{feature.body}</p>
    </li>
  ));
}

const meta = preview.meta({
  title: 'Components/Stagger',
  component: Stagger,
  args: {
    as: 'ul',
    stagger: 0.08,
    direction: 'up',
    distance: 24,
    duration: 0.5,
    delay: 0,
    threshold: 0.85,
    initiallyVisible: 'show',
  },
  argTypes: {
    as: { control: 'inline-radio', options: ['div', 'section', 'ul', 'ol', 'dl'] },
    direction: { control: 'inline-radio', options: ['up', 'down', 'left', 'right', 'none'] },
    initiallyVisible: { control: 'inline-radio', options: ['show', 'animate'] },
  },
});

/** A feature list whose items animate in one after another on scroll. */
export const OnScroll = meta.story({
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <Stagger {...args} className="card-grid">
        <FeatureItems />
      </Stagger>
    </ScrollStage>
  ),
  play: async ({ canvas, step }) => {
    const items = canvas.getAllByRole('listitem');
    await expect(items).toHaveLength(features.length);

    await step('items start hidden below the fold, unless motion is reduced', async () => {
      for (const item of items) {
        await expect(getComputedStyle(item).opacity).toBe(prefersReducedMotion() ? '1' : '0');
      }
    });

    await step('every item ends fully visible after scrolling into view', async () => {
      canvas.getByRole('list').scrollIntoView({ block: 'center' });
      for (const item of items) await expectSettled(item);
    });
  },
});

/** Cards sliding in from the right, animated on load. */
export const FromTheSide = meta.story({
  args: { direction: 'left', stagger: 0.15, initiallyVisible: 'animate' },
  render: (args) => (
    <Stagger {...args} className="card-grid">
      <FeatureItems />
    </Stagger>
  ),
  play: async ({ canvas }) => {
    for (const item of canvas.getAllByRole('listitem')) await expectSettled(item);
  },
});
