import './preview.css';

import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/react-vite';

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  tags: ['autodocs'],
  // Start every story at the top of the page. Stories render one after
  // another in the same document, and a scroll position left by the previous
  // one would put "below the fold" content on screen, where it is
  // deliberately left unanimated.
  beforeEach: () => {
    window.scrollTo(0, 0);
  },
  parameters: {
    layout: 'padded',
    // Any axe violation fails the story's test, locally and in CI.
    a11y: { test: 'error' },
  },
});
