const { test, expect } = require('playwright/test');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(home);
});

test('post search combines titles, topics and summaries without changing task search', async ({ page }) => {
  const draft = page.getByLabel('New task');
  await draft.fill('Flight details');
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox', { name: 'Search task titles' }).fill('redo');

  const toggle = page.getByRole('button', { name: 'Search posts' });
  await toggle.press('Enter');
  const search = page.getByRole('searchbox', { name: 'Search posts' });
  await expect(search).toBeFocused();
  await search.fill('  accent  CAFE development ');
  const titles = page.locator('.preview:visible h3');
  await expect(titles).toHaveText(['Finding café']);
  await expect(page.locator('#post-results')).toHaveText('1 post');
  await search.fill('design moon');
  await expect(titles).toHaveText(['One coast, two skies']);
  await search.fill('redo');
  await expect(titles).toHaveCount(0);
  await expect(page.locator('#post-results')).toContainText('No posts found');
  await search.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(titles).toHaveCount(6);
  await expect(page.locator('#list li')).toHaveText(['Redo the design']);
  await expect(draft).toHaveValue('Flight details');
});

test('bookmarks survive navigation and reload, and search narrows saved posts', async ({ page }) => {
  await page.getByRole('button', { name: 'Bookmark Finding café' }).press('Space');
  await page.getByRole('link', { name: 'One coast, two skies' }).click();
  await page.getByRole('button', { name: 'Bookmark post' }).press('Enter');
  await page.getByRole('link', { name: 'All posts' }).click();
  await page.reload();
  const filter = page.getByRole('button', { name: 'Bookmarks 2' });
  await filter.press('Enter');
  const titles = page.locator('.preview:visible h3');
  await expect(titles).toHaveText(['One coast, two skies', 'Finding café']);
  await page.getByRole('button', { name: 'Search posts' }).click();
  const search = page.getByRole('searchbox');
  await search.fill('midnight');
  await expect(page.locator('#post-results')).toContainText('No bookmarks match');
  await search.fill('cafe');
  await expect(titles).toHaveText(['Finding café']);
  await page.getByRole('button', { name: 'Bookmark Finding café', pressed: true }).press('Space');
  await expect(page.getByRole('button', { name: 'Bookmarks 1' })).toBeFocused();
  await search.press('Escape');
  await expect(titles).toHaveText(['One coast, two skies']);
  await page.getByRole('link', { name: 'One coast, two skies' }).click();
  await page.getByRole('button', { name: 'Bookmark post', pressed: true }).click();
  await page.getByRole('link', { name: 'All posts' }).click();
  await page.getByRole('button', { name: 'Bookmarks 0' }).click();
  await expect(page.locator('#post-results')).toContainText('No bookmarks yet');
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBeNull();
});

test('open articles and the saved view follow bookmark changes in another tab', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(home);
  await other.getByRole('link', { name: 'Finding café' }).click();
  const bookmark = other.getByRole('button', { name: 'Bookmark post' });
  await page.getByRole('button', { name: 'Bookmark Finding café' }).click();
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Bookmarks 1' }).click();
  await page.getByRole('link', { name: 'Finding café' }).focus();
  await bookmark.click();
  await expect(page.locator('.preview:visible')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Bookmarks 0' })).toBeFocused();
});

test('failed writes leave bookmark state unchanged and posts readable', async ({ page }) => {
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  });
  const button = page.getByRole('button', { name: 'Bookmark Finding café' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('alert')).toContainText('Couldn’t update bookmarks');
  await page.getByRole('link', { name: 'Finding café' }).click();
  await expect(page.getByRole('heading', { name: 'Finding café' })).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all links remain visible and clicking the first illustration opens its post', async ({ page }) => {
    await expect(page.locator('#posts button:visible')).toHaveCount(0);
    await expect(page.locator('.preview a:visible')).toHaveCount(6);
    const illustration = page.locator('.preview img').first();
    await illustration.scrollIntoViewIfNeeded();
    // The title link stretches over the image, so click the actual screen position.
    const { x, y, width, height } = await illustration.boundingBox();
    await page.mouse.click(x + width / 2, y + height / 2);
    await expect(page.getByRole('heading', { name: 'One coast, two skies' })).toBeVisible();
  });
});
