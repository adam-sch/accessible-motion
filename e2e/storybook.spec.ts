import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

import { STORYBOOK_URL } from '../playwright.config';
import { scrollThroughPage, unfinishedElements } from './utils';

interface IndexEntry {
  id: string;
  type: 'story' | 'docs';
  title: string;
  name: string;
}

// Every story in the built Storybook, so new stories are covered automatically.
const index = JSON.parse(readFileSync('storybook-static/index.json', 'utf8')) as {
  entries: Record<string, IndexEntry>;
};
const stories = Object.values(index.entries).filter((entry) => entry.type === 'story');

async function openStory(page: import('@playwright/test').Page, id: string) {
  await page.goto(`${STORYBOOK_URL}/iframe.html?id=${id}&viewMode=story`);
  await page.locator('#storybook-root > *').first().waitFor();
}

test('the built Storybook has stories', () => {
  expect(stories.length).toBeGreaterThan(0);
});

test.describe('with prefers-reduced-motion: reduce', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const story of stories) {
    test(`${story.title} › ${story.name} shows its final state without scrolling`, async ({
      page,
    }) => {
      await openStory(page, story.id);
      // Wait for the story's play function, which may highlight or focus
      // things on purpose. Nothing scroll-triggered can play before the
      // page scrolls, so content left hidden below the fold still fails.
      await expect.poll(() => unfinishedElements(page, '#storybook-root')).toEqual([]);

      await scrollThroughPage(page);
      expect(await unfinishedElements(page, '#storybook-root')).toEqual([]);
    });
  }
});

test.describe('with full motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  for (const story of stories) {
    test(`${story.title} › ${story.name} ends in its final state after scrolling`, async ({
      page,
    }) => {
      await openStory(page, story.id);
      await scrollThroughPage(page);
      await expect
        .poll(() => unfinishedElements(page, '#storybook-root'), { timeout: 5000 })
        .toEqual([]);
    });
  }
});
