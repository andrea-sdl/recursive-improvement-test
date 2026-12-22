const { test, expect } = require('playwright/test');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(home);
});

async function chooseFile(page, contents) {
  await page.getByLabel('Restore from a backup').setInputFiles({
    name: 'tasks.json',
    mimeType: 'application/json',
    buffer: Buffer.from(contents)
  });
}

async function downloadFile(page, name) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name }).click();
  const download = await pending;
  return download.path();
}

test('a filtered download restores the entire list and can be undone', async ({ page }) => {
  await page.getByRole('button', { name: /^Active/ }).click();
  await page.getByRole('button', { name: 'Backups' }).click();
  const file = await downloadFile(page, 'Download list');
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual([
    { title: 'Redo the design', done: false },
    { title: 'Work on the blog', done: true }
  ]);
  await page.keyboard.press('Escape');
  await page.getByLabel('New task').fill('Write a post');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Backups' }).click();
  await page.getByLabel('Restore from a backup').setInputFiles(file);
  await page.getByText('Replace list').click();
  await expect(page.locator('#count')).toHaveText('1 of 2 done');
  await expect(page.getByText('Undo')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.reload();
  await expect(page.getByText('Write a post', { exact: true })).toBeVisible();
});

test('invalid input cancels a preview and an empty backup survives reload', async ({ page }) => {
  await page.getByText('Backups', { exact: true }).click();
  const replace = page.getByText('Replace list');
  await chooseFile(page, '[]');
  await expect(replace).toBeEnabled();
  await chooseFile(page, '[{"title":"  ","done":false}]');
  await expect(replace).toBeDisabled();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('#count')).toHaveText('1 of 2 done');
  await chooseFile(page, '[]');
  await expect(page.locator('#preview')).toContainText('remove all tasks');
  await replace.click();
  await page.reload();
  await expect(page.locator('#empty')).toBeVisible();
});

test('a change in another tab blocks a pending replacement', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(home);
  await page.getByText('Backups', { exact: true }).click();
  await chooseFile(page, '[]');
  const replace = page.getByText('Replace list');
  await expect(replace).toBeEnabled();
  await other.getByLabel('New task').fill('Keep this task');
  await other.keyboard.press('Enter');
  await expect(replace).toBeDisabled();
  await expect(page.getByRole('alert')).toContainText('another tab');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Keep this task', { exact: true })).toBeVisible();
});

test('editing the fallback list preserves unreadable data for recovery', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('blog.tasks.v1', '{broken'));
  await page.reload();
  await page.getByLabel('New task').fill('Temporary');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBe('{broken');
  const file = await downloadFile(page, 'Download unreadable data');
  expect(await readFile(file, 'utf8')).toBe('{broken');
});

test('large backups keep tasks beyond the first batch available', async ({ page }) => {
  const tasks = Array.from({ length: 101 }, (_, index) => ({
    title: `Task ${index + 1}`,
    done: index === 100
  }));
  await page.getByText('Backups', { exact: true }).click();
  await chooseFile(page, JSON.stringify(tasks));
  await page.getByText('Replace list').click();
  await expect(page.locator('#list li')).toHaveCount(100);
  await expect(page.locator('#count')).toHaveText('1 of 101 done');
  await page.getByText('Show more tasks').click();
  await expect(page.getByRole('checkbox', { name: 'Task 101' })).toBeFocused();
  await page.getByRole('button', { name: /^Completed/ }).click();
  await expect(page.locator('#list li')).toHaveCount(1);
  await page.getByText('Backups', { exact: true }).click();
  const file = await downloadFile(page, 'Download list');
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual(tasks);
});
