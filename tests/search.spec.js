const { test, expect } = require('playwright/test');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(home);
});

test('search combines with filters and keeps the original title and draft', async ({ page }) => {
  const title = page.getByLabel('New task');
  await title.fill('Book Café Luna');
  await title.press('Enter');
  await title.fill('Unfinished draft');

  const toggle = page.getByRole('button', { name: 'Search tasks' });
  await toggle.press('Enter');
  const search = page.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('  CAFE  ');
  await expect(page.locator('#list li')).toHaveText(['Book Café Luna']);
  await expect(page.locator('#count')).toHaveText('1 of 3 done');
  await expect(page.locator('.filters button[value]:visible')).toHaveText(['All 1', 'Active 1', 'Completed 0']);
  await page.getByRole('button', { name: 'Active 1' }).click();
  await page.getByRole('checkbox').press('Space');
  await expect(search).toBeFocused();
  await expect(page.locator('#results')).toHaveText('0 matches');
  await expect(page.getByText('Clear completed matches')).toBeDisabled();
  await page.getByRole('button', { name: 'Completed 1' }).click();
  await expect(page.getByRole('checkbox', { name: 'Book Café Luna' })).toBeChecked();
  await search.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(page.locator('#list li')).toHaveCount(2);
  await expect(title).toHaveValue('Unfinished draft');
});

test('search reaches later batches and clearing matches preserves unrelated tasks', async ({ page }) => {
  const tasks = Array.from({ length: 205 }, (_, index) => {
    let title = `Other ${index}`;
    if (index % 2 === 0) title = `Cafe\u0301 ${index}`;
    return { title, done: index !== 2 };
  });
  await page.getByText('Backups', { exact: true }).click();
  await page.getByLabel('Restore from a backup').setInputFiles({
    name: 'tasks.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(tasks))
  });
  await page.getByText('Replace list').click();
  await page.getByRole('button', { name: 'Search tasks' }).click();
  const search = page.getByRole('searchbox');
  await search.fill('café 204');
  await expect(page.locator('#list li')).toHaveText([tasks[204].title]);
  await search.fill('cafe');
  await expect(page.locator('#results')).toHaveText('103 matches');
  await expect(page.locator('#list li')).toHaveCount(100);
  await page.getByText('Show more tasks').click();
  await expect(page.getByRole('checkbox', { name: tasks[200].title })).toBeFocused();

  await page.getByText('Backups', { exact: true }).click();
  const pending = page.waitForEvent('download');
  await page.getByText('Download list').click();
  const download = await pending;
  expect(JSON.parse(await readFile(await download.path(), 'utf8'))).toEqual(tasks);
  await page.keyboard.press('Escape');

  await search.fill('caf');
  await page.getByText('Clear completed matches').click();
  await expect(page.locator('#list li')).toHaveText([tasks[2].title]);
  await expect(page.locator('#count')).toHaveText('102 of 103 done');
  await page.getByLabel('New task').fill('Keep me');
  await page.keyboard.press('Enter');
  await page.getByText('Undo').click();
  await page.reload();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('blog.tasks.v1')));
  expect(saved).toEqual([...tasks, { title: 'Keep me', done: false }]);
});

test('a search stays current across tabs and edits', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(home);
  await page.getByRole('button', { name: 'Search tasks' }).click();
  const search = page.getByRole('searchbox');
  await search.fill('cafe');
  await expect(page.locator('#results')).toHaveText('0 matches');
  await other.getByLabel('New task').fill('Café Luna');
  await other.keyboard.press('Enter');
  await expect(page.locator('#results')).toHaveText('1 match');
  await expect(search).toHaveValue('cafe');
  await page.getByRole('button', { name: 'Edit Café Luna' }).click();
  await page.getByLabel('Task title', { exact: true }).fill('Luna');
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await expect(page.locator('#results')).toHaveText('0 matches');
  await expect(other.getByRole('checkbox', { name: 'Luna', exact: true })).toBeVisible();
});

test('the sample search is independent of the saved list', async ({ page }) => {
  await page.getByRole('link', { name: 'Finding café' }).click();
  await expect(page.getByRole('status')).toHaveText('Exact text found 1 of 3. Task search found 2 of 3.');
  await page.getByRole('searchbox').fill('PIER');
  await expect(page.getByRole('status')).toHaveText('Exact text found 0 of 3. Task search found 1 of 3.');
  await page.getByRole('navigation').getByRole('link', { name: 'To-do list' }).click();
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBeNull();
});
